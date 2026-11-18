import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';

const directory = resolve(
  process.argv[2] ?? resolve(tmpdir(), 'prompt-library-studio-review'),
);
const browser = await chromium.launch();
try {
  for (const concept of ['volume', 'cadence', 'compact']) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      colorScheme: 'dark',
    });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(directory, concept + '.html')).href);
    await expect(page.locator('[data-prompt-id]')).toHaveCount(8);
    await page.getByRole('searchbox').fill('Rechercher des informations');
    await expect(page.locator('[data-prompt-id]')).toHaveCount(1);
    await page.getByRole('searchbox').fill('');
    const bookmark = page.locator('[data-save="p-017"]');
    await bookmark.click();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-action="saved"]').click();
    await expect(page.locator('[data-prompt-id]')).toHaveCount(1);
    await page.locator('[data-action="catalogue"]').click();
    await page.getByRole('searchbox').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-prompt-id="p-017"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-field="request"]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-prompt-id="p-017"]')).toBeFocused();
    await page.locator('[data-prompt-id="p-017"]').click();
    const demand = page.locator('[data-field="request"]');
    await demand.fill('Inclure les retards dans le CSV.');
    const passage = page.locator('[data-part="request"]').first();
    await expect(passage).toHaveText('Inclure les retards dans le CSV.');
    await passage.click();
    await expect(demand).toBeFocused();
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('Unavailable')) },
      }),
    );
    await page.locator('[data-action="copy"]').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('#manual')).toHaveValue(
      /Inclure les retards dans le CSV/,
    );
    assert.equal(
      await page
        .locator('#manual')
        .evaluate(
          (el: HTMLTextAreaElement) =>
            el.selectionEnd - el.selectionStart === el.value.length,
        ),
      true,
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-action="copy"]')).toBeFocused();
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.resolve() },
      }),
    );
    await page.locator('[data-action="copy"]').click();
    await expect(page.locator('#copy-status')).toHaveText('Prompt copié.');
    await page.locator('[data-action="retouch"]').click();
    await page.locator('#free-text').fill('Texte retouché.');
    await page.locator('[data-action="retouch"]').click();
    await expect(passage).toHaveText('Inclure les retards dans le CSV.');
    await page.locator('[data-action="focus"]').click();
    await expect(page.locator('#fields')).toBeHidden();
    await passage.click();
    await expect(demand).toBeFocused();
    await page.getByRole('button', { name: 'Atelier', exact: true }).click();
    const source = page.locator('#work-source');
    await source.focus();
    await source.evaluate((element: HTMLTextAreaElement) => {
      element.setSelectionRange(
        element.value.indexOf('l’équipe produit'),
        element.value.indexOf('l’équipe produit') + 'l’équipe produit'.length,
      );
    });
    await page.getByLabel('Nom du champ').fill('Destinataire');
    await page.getByRole('button', { name: 'Relier le passage' }).click();
    await expect(page.locator('[data-passage]')).toHaveCount(1);
    await page.locator('[data-trial]').fill('le support');
    await expect(page.locator('#work-result')).toContainText('le support');
    await page.locator('[data-passage]').click();
    assert.equal(
      await source.evaluate((el: HTMLTextAreaElement) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      ),
      'l’équipe produit',
    );
    await page.setViewportSize({ width: 320, height: 720 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      concept,
    );
    await page.locator('[data-action="undo"]').click();
    await expect(page.locator('[data-passage]')).toHaveCount(0);
    await page.locator('[data-action="settings"]').click();
    await page.locator('[data-action="theme"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-action="settings"]')).toBeFocused();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      concept + ' — discovery, live document, authoring, focus, narrow layout',
    );
  }
} finally {
  await browser.close();
}
