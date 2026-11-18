import { expect, test } from '@playwright/test';

const promptUrl = '/prompts/rechercher-des-informations/';

test('a source section preserves the tab draft and copies only the completed sources in order', async ({
  page,
  context,
  request,
}) => {
  await page.addInitScript(() => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          copied = value;
        },
        readText: async () => copied,
      },
    });
  });
  await page.goto(promptUrl);
  const group = page.getByRole('group', { name: /^Sources/ });
  const rows = group.getByRole('textbox');
  const add = group.getByRole('button', { name: 'Ajouter une source' });
  const reset = page.getByRole('button', { name: 'Effacer les réponses' });
  const preview = page.locator('[data-preview]');
  await expect(rows).toHaveCount(1);
  await expect(reset).toBeDisabled();
  const original = (await preview.textContent())!;
  expect(original).not.toContain('### Sources\n');
  await add.press('Enter');
  await expect(rows.nth(1)).toBeFocused();
  await expect(reset).toBeEnabled();
  await page.reload();
  await expect(rows).toHaveCount(2);
  await expect(reset).toBeEnabled();

  const reference = '  docs/private-note.md  ';
  const excerpt = '  <private> {{request}}\nune deuxième ligne  ';
  const requests: string[] = [];
  page.on('request', (request) =>
    requests.push(request.url() + (request.postData() ?? '')),
  );
  await rows.first().fill(reference);
  await add.press('Enter');
  await rows.nth(2).fill(excerpt);
  const section = '### Sources\n\n' + reference + '\n\n' + excerpt;
  const prepared = (await preview.textContent())!;
  expect(prepared).toContain(section);
  await page.reload();
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toHaveValue('');
  await expect(rows.nth(2)).toHaveValue(excerpt);
  await expect(rows.first()).toHaveValue(reference);
  expect(await preview.textContent()).toBe(prepared);
  await page.getByRole('button', { name: 'Modifier le texte' }).click();
  await expect(add).toBeDisabled();
  await expect(rows.nth(2)).toBeDisabled();
  await expect(
    page.getByRole('textbox', { name: 'Texte à copier' }),
  ).toHaveValue(prepared);
  await page.getByRole('button', { name: 'Annuler la modification' }).click();
  await reset.press('Enter');
  await expect(rows).toHaveCount(1);
  expect(await preview.textContent()).toBe(original);
  await page
    .getByRole('button', { name: 'Annuler l’effacement' })
    .press('Enter');
  await expect(rows).toHaveCount(3);
  await group
    .getByRole('button', { name: 'Retirer la source 2' })
    .press('Enter');
  await expect(rows).toHaveCount(2);
  await expect(
    group.getByRole('textbox', { name: 'Source 2', exact: true }),
  ).toBeFocused();
  await expect(rows.nth(1)).toHaveValue(excerpt);
  await page.getByRole('button', { name: 'Copier le prompt' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    prepared,
  );
  await group
    .getByRole('button', { name: 'Retirer la source 2' })
    .press('Enter');
  await expect(rows.first()).toBeFocused();
  await expect(rows).toHaveCount(1);
  await expect(group.getByRole('button', { name: /Retirer/ })).toHaveCount(0);
  expect(page.url()).not.toContain('private-note');
  expect(requests.join('\n')).not.toContain('private-note');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    'private-note',
  );
  for (const url of [promptUrl + 'prompt.txt', '/catalog.json']) {
    const published = await request.get(url);
    expect(await published.text()).not.toContain('private-note');
  }
  const other = await context.newPage();
  await other.goto(promptUrl);
  await expect(
    other.getByRole('textbox', { name: 'Source 1', exact: true }),
  ).toHaveValue('');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`source controls remain usable at 320px with enlarged text in ${colorScheme} appearance`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get: () => {
          throw new Error('Blocked');
        },
      });
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
    });
    await page.goto(promptUrl);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const group = page.getByRole('group', { name: /^Sources/ });
    const first = group.getByRole('textbox', { name: 'Source 1', exact: true });
    const add = group.getByRole('button', { name: 'Ajouter une source' });
    await expect(first).toBeEnabled();
    await first.focus();
    await page.keyboard.press('Tab');
    await expect(add).toBeFocused();
    await page.keyboard.press('Enter');
    const second = group.getByRole('textbox', {
      name: 'Source 2',
      exact: true,
    });
    await expect(second).toBeFocused();
    await second.fill('notes.md');
    for (const control of [
      first,
      second,
      add,
      group.getByRole('button', { name: 'Retirer la source 2' }),
    ]) {
      const bounds = (await control.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    }
    await page.getByRole('button', { name: 'Copier le prompt' }).click();
    await page
      .getByRole('button', { name: 'Sélectionner le texte de l’aperçu' })
      .click();
    expect(await page.evaluate(() => getSelection()?.toString())).toContain(
      '### Sources\n\nnotes.md',
    );
  });
}
