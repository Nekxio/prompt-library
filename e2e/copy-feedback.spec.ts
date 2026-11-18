import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    pendingCopies: { text: string; finish: () => void; deny: () => void }[];
  }
}

const delayClipboard = async (page: Page) => {
  await page.addInitScript(() => {
    window.pendingCopies = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (text: string) =>
          new Promise<void>((finish, reject) => {
            window.pendingCopies.push({
              text,
              finish,
              deny: () => reject(new DOMException('Denied', 'NotAllowedError')),
            });
          }),
      },
    });
  });
};

test('a pending copy stays focused, ignores repeat activation and never confirms an outdated draft', async ({
  page,
}) => {
  await delayClipboard(page);
  await page.goto('/prompts/faire-une-revue-de-code/');
  const objective = page.getByLabel('Attendus (facultatif)', { exact: true });
  await objective.fill('Première version.');
  await page
    .getByLabel('Changements à relire', { exact: true })
    .fill('Extrait.');
  const copy = page.getByRole('button', { name: 'Copier le prompt' });
  const status = page.locator('[data-copy-status]');

  await copy.dblclick();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.pendingCopies.length)).toBe(1);
  await expect(copy).toBeFocused();
  await expect(copy).toBeDisabled();
  await expect(copy).toHaveCSS('cursor', 'progress');
  await expect(status).toHaveText('Copie en cours…');

  await objective.fill('Version suivante.');
  await expect(status).toHaveText('Copie en cours…');
  await page.evaluate(() => window.pendingCopies[0]!.finish());
  await expect(status).toContainText('Copiez la version actuelle');
  await expect(copy).toBeEnabled();

  await copy.click();
  const fullText = await page.locator('[data-preview]').textContent();
  expect(await page.evaluate(() => window.pendingCopies[1]!.text)).toBe(
    fullText,
  );
  await page.evaluate(() => window.pendingCopies[1]!.finish());
  await expect(status).toHaveText('Prompt copié.');
});

test('a rejected pending copy restores the manual fallback and allows a successful retry', async ({
  page,
}) => {
  await delayClipboard(page);
  await page.goto('/prompts/relire-avant-envoi/');
  const copy = page.getByRole('button', { name: 'Copier le prompt' });
  const manual = page.getByRole('button', {
    name: 'Sélectionner le texte de l’aperçu',
  });
  const status = page.locator('[data-copy-status]');
  await copy.click();
  await expect(status).toHaveText('Copie en cours…');
  await page.evaluate(() => window.pendingCopies[0]!.deny());
  await expect(manual).toBeVisible();
  await expect(copy).toBeEnabled();
  await copy.click();
  await expect(manual).toBeHidden();
  await page.evaluate(() => window.pendingCopies[1]!.finish());
  await expect(status).toHaveText('Prompt copié.');
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });
  test('all prompts explain manual copying and only prompts with fields suggest enabling JavaScript', async ({
    page,
  }) => {
    for (const [slug, hasFields] of [
      ['faire-une-revue-de-code', true],
      ['relire-avant-envoi', false],
    ] as const) {
      await page.goto(`/prompts/${slug}/`);
      const notice = page.locator('main noscript p');
      await expect(notice).toContainText('Sélectionnez le texte de l’aperçu');
      await expect(notice).toContainText('Copier');
      if (hasFields) await expect(notice).toContainText('JavaScript');
      else await expect(notice).not.toContainText('JavaScript');
      await expect(
        page.getByRole('link', { name: 'Ouvrir le modèle en texte brut' }),
      ).toBeVisible();
    }
  });
});
