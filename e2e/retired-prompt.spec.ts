import { expect, test } from '@playwright/test';

test('hides shortcuts to a retired prompt and keeps current preferences usable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.goto('/catalogue/');
  await page.evaluate(() => {
    localStorage.setItem('prompt-library:favorite:p-003', 'p-003');
    localStorage.setItem('prompt-library:last-copied', 'p-003');
  });
  await page.reload();

  await page.locator('[data-saved] summary').click();
  const favorites = page.getByRole('region', { name: 'Favoris enregistrés' });
  const lastCopied = page.getByRole('region', { name: 'Dernier prompt copié' });
  await expect(favorites).toBeHidden();
  await expect(lastCopied).toBeHidden();

  const currentTitle = 'Faire une revue de code';
  await page.getByRole('link', { name: currentTitle, exact: true }).click();
  const favorite = page.getByRole('button', { name: 'Favori', exact: true });
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await page.locator('[data-saved]:not([open]) summary').click();

  await expect(favorites.getByRole('link')).toHaveText([currentTitle]);
  await expect(lastCopied).toBeHidden();
  await favorites.getByRole('link', { name: currentTitle }).click();
  await page.locator('[data-copy]').click();
  await expect(page.locator('[data-copy-status]')).toContainText(
    'Prompt copié',
  );
  await page.goBack();
  await page.locator('[data-saved]:not([open]) summary').click();

  await expect(favorites.getByRole('link')).toHaveText([currentTitle]);
  await expect(
    lastCopied.getByRole('link', { name: currentTitle }),
  ).toBeVisible();
});
