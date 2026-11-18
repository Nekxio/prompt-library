import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, expect, type Page } from '@playwright/test';

const output = resolve(process.argv[2] ?? '/tmp/prompt-library-studio-review');
const base = new URL(process.argv[3] ?? 'http://127.0.0.1:4377/');
const url = (entry: string) => new URL(entry, base).href;
await mkdir(join(output, 'etats'), { recursive: true });
const browser = await chromium.launch();
const record = (p: Page, name: string) =>
  p.screenshot({
    path: join(output, 'etats', name + '.jpg'),
    type: 'jpeg',
    quality: 88,
  });
try {
  const layouts = [];
  for (const [width, height] of [
    [1440, 900],
    [820, 1180],
    [390, 844],
    [320, 740],
  ]) {
    const page = await browser.newPage({
      viewport: { width: width!, height: height! },
      colorScheme: 'dark',
    });
    for (const concept of ['volume', 'cadence', 'compact']) {
      await page.goto(url(concept + '.html'));
      await page.evaluate(() => document.fonts.ready);
      const positions = await page
        .locator('[data-layout-id]')
        .evaluateAll((items) =>
          items.map((item) => {
            const box = item.getBoundingClientRect();
            return { top: box.top, bottom: box.bottom };
          }),
        );
      layouts.push({
        width,
        height,
        concept,
        visible: positions.filter((b) => b.top >= 0 && b.bottom <= height!)
          .length,
        first: Math.round(positions[0]!.top),
        last: Math.round(positions.at(-1)!.bottom),
      });
    }
    await page.close();
  }
  const motion = [];
  for (const width of [390, 1440])
    for (const reduced of [false, true])
      for (const effect of ['direct', 'diaphragme']) {
        const page = await browser.newPage({
          viewport: { width, height: width === 390 ? 844 : 900 },
          colorScheme: 'dark',
          reducedMotion: reduced ? 'reduce' : 'no-preference',
        });
        await page.goto(url('compact.html?transition=' + effect));
        await page.evaluate(() => document.fonts.ready);
        for (const entry of [true, false]) {
          const measurement = await page.evaluate(async (enter) => {
            const target = enter ? 'studio' : 'catalogue';
            const start = performance.now();
            const trigger = document.querySelector<HTMLElement>(
              enter
                ? '[data-prompt-id="p-017"]'
                : '.backline [data-action="catalogue"]',
            )!;
            trigger.click();
            const immediate =
              document.documentElement.dataset.screen === target;
            const samples: {
              time: number;
              screen: string;
              animation: boolean;
              accessible: boolean;
              focus: boolean;
            }[] = [];
            await new Promise<void>((resolve) => {
              const sample = () => {
                const screen = document.documentElement.dataset.screen!;
                const identity = document.querySelector<HTMLElement>(
                  screen === 'studio'
                    ? '.studio-identity'
                    : '[data-layout-id="p-017"] .material',
                )!;
                const button = document.querySelector<HTMLElement>(
                  screen === 'studio'
                    ? '[data-action="copy"]'
                    : '[data-filter="0"]',
                )!;
                const rect = button.getBoundingClientRect();
                const top = document.elementFromPoint(
                  rect.x + rect.width / 2,
                  rect.y + rect.height / 2,
                );
                const focus =
                  screen === 'studio'
                    ? document.activeElement?.tagName === 'H1'
                    : document.activeElement?.getAttribute('data-prompt-id') ===
                      'p-017';
                samples.push({
                  time: performance.now() - start,
                  screen,
                  animation: identity
                    .getAnimations({ subtree: true })
                    .some((a) => a.playState === 'running'),
                  accessible: button.contains(top),
                  focus,
                });
                if (performance.now() - start >= 440) resolve();
                else requestAnimationFrame(sample);
              };
              sample();
            });
            return {
              immediate,
              firstAvailable: Math.round(
                samples.find((i) => i.screen === target && i.focus)!.time,
              ),
              controlsAvailable: samples.every((i) => i.accessible),
              animated: samples.some((i) => i.animation),
              frames: samples.length,
            };
          }, entry);
          assert.equal(measurement.controlsAvailable, true);
          assert.equal(measurement.animated, !reduced);
          assert.equal(measurement.immediate, effect === 'direct' || reduced);
          motion.push({
            width,
            reduced,
            effect,
            way: entry ? 'entrée' : 'retour',
            ...measurement,
          });
        }
        await page.close();
      }
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await ctx.newPage();
  await page.goto(url('compact.html?objets=0'));
  await page.evaluate(() => document.fonts.ready);
  await record(page, 'sans-objets');
  await page.goto(url('compact.html'));
  await page.locator('[data-action="saved"]').click();
  await expect(page.getByText('Vos favoris sont ici')).toBeVisible();
  await record(page, 'favoris-vides');
  await page.locator('[data-action="catalogue"]').click();
  await page.locator('[data-save="p-017"]').click();
  await page.locator('[data-action="saved"]').click();
  await expect(page.locator('[data-layout-id]')).toHaveCount(1);
  await record(page, 'favori');
  await page.locator('[data-action="catalogue"]').click();
  await page.locator('[data-filter="2"]').click();
  await expect(page.locator('[data-layout-id]')).toHaveCount(1);
  await page.waitForTimeout(260);
  await record(page, 'filtre');
  await page.getByRole('searchbox').fill('qzqzqz');
  await expect(page.getByText('Aucun résultat')).toBeVisible();
  await page.waitForTimeout(260);
  await record(page, 'vide');
  await page.locator('[data-action="reset"]').click();
  await page.locator('[data-action="settings"]').click();
  await record(page, 'preferences');
  await page.keyboard.press('Escape');
  await page.locator('[data-prompt-id="p-017"]').click();
  const field = page.locator('[data-field="request"]');
  await field.fill('Inclure les retards dans le CSV.');
  await page.locator('[data-action="copy"]').click();
  await expect(page.locator('#copy-status')).toHaveText('Prompt copié.');
  assert.ok(
    await page.evaluate(async () =>
      (await navigator.clipboard.readText()).includes(
        'Inclure les retards dans le CSV.',
      ),
    ),
  );
  await record(page, 'copie');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('Denied')) },
    }),
  );
  await field.fill('Comparer deux états.');
  await page.locator('[data-action="copy"]').click();
  await expect(page.locator('#manual')).toBeFocused();
  await record(page, 'copie-manuelle');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-part="request"]').first().click();
  await record(page, 'champ-mobile');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-action="atelier"]').click();
  await expect(page.locator('[data-action="bind"]')).toBeDisabled();
  await record(page, 'atelier-initial');
  await page.locator('[data-action="select-sample"]').click();
  await page.getByLabel('Nom du champ').fill('Destinataire');
  await expect(page.locator('[data-action="bind"]')).toBeEnabled();
  await record(page, 'atelier-selection');
  await ctx.close();
  await writeFile(
    join(output, 'mesures.json'),
    JSON.stringify({ layouts, motion }, null, 2),
  );
  console.log(
    '12 catalogue measurements, 16 motion paths and 10 component states captured.',
  );
} finally {
  await browser.close();
}
