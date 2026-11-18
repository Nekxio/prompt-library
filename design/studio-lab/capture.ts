import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const output = resolve(
  process.argv[2] ?? join(tmpdir(), 'prompt-library-studio-review'),
);
const sizes = [
  { name: 'desktop', width: 1440, height: 900, theme: 'dark' },
  { name: 'clair', width: 1440, height: 900, theme: 'light' },
  { name: 'mobile', width: 390, height: 844, theme: 'dark' },
  { name: 'mobile-clair', width: 390, height: 844, theme: 'light' },
  { name: 'tablette', width: 820, height: 1180, theme: 'dark' },
];
const surfaces = {
  catalogue: '',
  studio: '#studio/p-017',
  atelier: '#atelier',
};
await mkdir(join(output, 'vues'), { recursive: true });
const browser = await chromium.launch();
try {
  for (const concept of ['volume', 'cadence', 'compact'])
    for (const { name, width, height, theme } of sizes) {
      const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: 'reduce',
      });
      await context.addInitScript(
        ({ concept, theme }) =>
          localStorage.setItem('studio-lab.theme-' + concept, theme),
        { concept, theme },
      );
      const page = await context.newPage();
      for (const [screen, hash] of Object.entries(surfaces)) {
        await page.goto(
          pathToFileURL(join(output, concept + '.html')).href + hash,
        );
        await page.locator('h1').waitFor();
        if (screen === 'studio') {
          if (concept === 'compact' && width <= 760)
            await page.locator('[data-action="pane-fields"]').click();
          await page
            .locator('[data-field="request"]')
            .fill('Inclure l’indicateur de retard dans l’export CSV.');
          if (concept === 'compact' && width <= 760)
            await page.locator('[data-action="pane-document"]').click();
        }
        if (screen === 'atelier') {
          await page.locator('[data-action="select-sample"]').click();
          await page.getByLabel('Nom du champ').fill('Destinataire');
          await page.locator('[data-action="bind"]').click();
          await page.locator('[data-trial]').fill('le support');
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
          window.scrollTo(0, 0);
        });
        await page.screenshot({
          path: join(output, 'vues', `${concept}-${screen}-${name}.jpg`),
          quality: 88,
          type: 'jpeg',
        });
      }
      await context.close();
    }
} finally {
  await browser.close();
}
