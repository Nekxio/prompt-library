import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('a prompt shows its authored example and configured suggestion link without JavaScript', async ({
  page,
  request,
}) => {
  const path = '/prompts/clarifier-un-message/';
  const response = await page.goto(path + '?q=private');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['cache-control']).toContain('must-revalidate');
  expect(response?.headers()['etag']).toBeTruthy();

  const example = page
    .locator('details')
    .filter({ hasText: 'Voir un exemple' });
  const summary = example.locator('summary');
  await expect(summary).toBeVisible();
  await summary.focus();
  await summary.press('Enter');
  await expect(example.getByText('Résultat possible')).toBeVisible();

  const suggestion = page.getByRole('link', {
    name: 'Suggérer une modification sur GitHub',
  });
  await expect(suggestion).toBeVisible();
  const url = new URL((await suggestion.getAttribute('href'))!);
  expect(url.origin + url.pathname).toBe(
    'https://github.com/example/library/issues/new',
  );
  expect([...url.searchParams]).toEqual([
    ['title', 'Clarifier un message'],
    ['body', 'https://library.example' + path],
  ]);
  await expect(suggestion).toHaveAttribute('rel', /noreferrer/);

  const raw = await request.get(path + 'prompt.txt');
  expect(raw.headers()['cache-control']).toContain('must-revalidate');
  expect(await raw.text()).toContain('{{destinataire}}');
  expect((await request.get('/prompts/missing/')).status()).toBe(404);
});

test('a prompt without an authored example omits the disclosure', async ({
  page,
}) => {
  await page.goto('/prompts/relire-avant-envoi/');
  await expect(page.getByText('Voir un exemple', { exact: true })).toHaveCount(
    0,
  );
});
