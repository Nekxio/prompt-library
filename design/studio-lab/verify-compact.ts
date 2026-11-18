import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';

const output = resolve(process.argv[2] ?? '/tmp/prompt-library-studio-review');
const entry = pathToFileURL(resolve(output, 'compact.html')).href;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(entry);
  const cards = page.locator('[data-layout-id]');
  await expect(cards).toHaveCount(8);
  const bounds = await cards.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().bottom),
  );
  assert.ok(
    bounds.every((bottom) => bottom <= 900),
    'All eight prompts fit on a desktop',
  );
  const search = page.getByRole('searchbox');
  await search.fill('Rechercher des informations');
  await expect(cards).toHaveCount(1);
  await page.getByRole('button', { name: 'Effacer la recherche' }).click();
  await expect(search).toBeFocused();
  await expect(cards).toHaveCount(8);
  await page.getByLabel('Ordre des prompts').selectOption('title');
  const titles = await cards.locator('strong').allTextContents();
  assert.deepEqual(
    titles,
    [...titles].sort((a, b) => a.localeCompare(b, 'fr')),
  );
  await page.getByRole('button', { name: 'Préférences' }).click();
  await page.getByLabel('Objets graphiques').uncheck();
  await page.keyboard.press('Escape');
  await expect(cards.first().locator('.material img')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-prompt-id="p-017"]').click();
  const doc = page.locator('#document');
  const fields = page.locator('#fields');
  await expect(doc).toBeVisible();
  await expect(fields).toBeHidden();
  const part = page.locator('[data-part="request"]').first();
  await part.click();
  const field = page.locator('[data-field="request"]');
  await expect(field).toBeFocused();
  await field.fill('Réunir les critères du parcours.');
  await page.locator('[data-reveal="request"]').click();
  await expect(part).toBeFocused();
  await expect(part).toHaveText('Réunir les critères du parcours.');
  await expect(page.locator('[data-action="copy"]')).toBeEnabled();
  const manifest = JSON.parse(
    await readFile(resolve(output, 'materials/manifest.json'), 'utf8'),
  ) as Record<string, { src: string }>;
  assert.ok(manifest['p-017']);
  await Promise.all(
    Object.values(manifest).map(async (item) =>
      assert.ok((await readFile(resolve(output, item.src))).length > 500),
    ),
  );
  const copy = page.locator('[data-action="copy"]');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () =>
          new Promise<void>((resolve) =>
            window.addEventListener('finish-test-copy', () => resolve(), {
              once: true,
            }),
          ),
      },
    }),
  );
  await copy.click();
  await expect(copy).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#copy-status')).toBeEmpty();
  await part.click();
  await field.fill('Révision suivante.');
  await page.evaluate(() =>
    window.dispatchEvent(new Event('finish-test-copy')),
  );
  await expect(copy).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#copy-status')).toBeEmpty();
  const fixture = await mkdtemp(resolve(tmpdir(), 'volume-future-'));
  const content = resolve(fixture, 'content'),
    futureOutput = resolve(fixture, 'review');
  await mkdir(content);
  const source = await readFile(
    new URL(
      '../../src/content/prompts/cadrer-une-fonctionnalite.md',
      import.meta.url,
    ),
    'utf8',
  );
  await writeFile(
    resolve(content, 'organiser-une-seance.md'),
    source
      .replace('id: p-017', 'id: p-021')
      .replace('slug: cadrer-une-fonctionnalite', 'slug: organiser-une-seance')
      .replace(
        'title: Cadrer une fonctionnalité',
        'title: Organiser une séance',
      )
      .replace('category: developpement', 'category: enseignement') +
      '\nPrécision : {{request}}\n',
  );
  execFileSync(process.execPath, [
    fileURLToPath(new URL('./build.ts', import.meta.url)),
    futureOutput,
    content,
  ]);
  await page.goto(pathToFileURL(resolve(futureOutput, 'compact.html')).href);
  await expect(
    page.getByRole('button', { name: 'Enseignement' }),
  ).toBeVisible();
  const future = page.locator('[data-prompt-id="p-021"]');
  await expect(future).toContainText('Organiser une séance');
  assert.equal(
    await future
      .locator('img')
      .evaluate(
        (image: HTMLImageElement) =>
          image.complete && image.naturalWidth === 180,
      ),
    true,
  );
  await future.click();
  await expect(page.locator('h1')).toHaveText('Organiser une séance');
  const repeated = page.locator('[data-part="request"]').nth(1);
  // Safari can dispatch a pointer activation without focusing its button.
  await repeated.evaluate((el: HTMLElement) => el.click());
  await page.locator('[data-reveal="request"]').click();
  await expect(repeated).toBeFocused();
} finally {
  await browser.close();
}
console.log(
  'Compact catalogue, unillustrated mode, sort, mobile document links and generated materials verified.',
);
