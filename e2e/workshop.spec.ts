import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readPromptSource } from '../src/lib/prompt-source.ts';

test('turns two keyboard selections into one reusable field and downloads the blank source', async ({
  page,
}) => {
  await page.goto('/atelier/');
  const source = page.getByLabel('Consigne de départ');
  await expect(source).toBeVisible();
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await source.fill('Julie doit saluer Julie.');
  await source.press('ControlOrMeta+a');
  await source.press('ArrowLeft');
  for (let i = 0; i < 5; i++) await source.press('Shift+ArrowRight');
  await page.getByLabel('Nom du champ').fill('Destinataire');
  await page.getByRole('button', { name: 'Créer le champ' }).click();

  await source.press('ControlOrMeta+a');
  await source.press('ArrowRight');
  await source.press('ArrowLeft');
  for (let i = 0; i < 5; i++) await source.press('Shift+ArrowLeft');
  await page
    .getByLabel('Champ à utiliser')
    .selectOption({ label: 'Destinataire' });
  await page.getByRole('button', { name: 'Réutiliser le champ' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Passage associé' }),
  ).toBeVisible();

  const trial = page.getByRole('region', { name: 'Essayer le modèle' });
  await expect(trial.getByLabel('Destinataire')).toHaveCount(1);
  await trial.getByLabel('Destinataire').fill('Camille <exemple>');
  await expect(trial.locator('pre')).toHaveText(
    'Camille <exemple> doit saluer Camille <exemple>.',
  );
  await page.getByLabel('Titre', { exact: true }).fill('Saluer une personne');
  await page.getByLabel('Description').fill('Un message de bienvenue.');
  await page.getByLabel('Catégorie').selectOption('redaction');
  await expect(
    page.getByRole('group', { name: 'Outils compatibles' }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const downloadButton = page.getByRole('button', {
    name: 'Télécharger le modèle',
  });
  const download = page.waitForEvent('download');
  await downloadButton.press('Enter');
  const file = await download;
  await expect(
    page.getByText('Téléchargement du modèle lancé.'),
  ).toBeInViewport();
  await expect(downloadButton).toBeFocused();
  const toast = (await page.locator('[data-toast-card]').boundingBox())!;
  const button = (await downloadButton.boundingBox())!;
  expect(toast.y + toast.height).toBeLessThanOrEqual(button.y);
  expect(file.suggestedFilename()).toBe('saluer-une-personne.md');
  const result = readPromptSource(await readFile((await file.path())!, 'utf8'));
  expect(result.body).toBe('{{destinataire}} doit saluer {{destinataire}}.');
  expect(result.metadata.fields).toEqual({
    destinataire: { label: 'Destinataire' },
  });
  expect(result.metadata.agents).toEqual(['codex', 'claude', 'copilot']);
  expect(requests.filter((url) => url.startsWith('http'))).toEqual([]);
  expect(page.url()).toMatch(/\/atelier\/$/);
});

test('explains empty selections and keeps unsaved text accessible in a narrow layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/atelier/');
  const source = page.getByLabel('Consigne de départ');
  await source.fill('Écrivez une note.');
  await page.getByRole('button', { name: 'Créer le champ' }).click();
  await expect(
    page.getByText(/sélectionnez le passage à transformer/i),
  ).toBeVisible();
  await expect(source).toHaveValue('Écrivez une note.');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const audit = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(audit.violations).toEqual([]);
  }
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test('uses a mouse selection, undoes it and keeps the draft when the chosen address exists', async ({
  page,
}) => {
  await page.goto('/atelier/');
  const source = page.getByLabel('Consigne de départ');
  await source.fill('Paris comme destination.');
  await source.dblclick({ position: { x: 25, y: 20 } });
  await page.getByLabel('Nom du champ').fill('Ville');
  await page.getByRole('button', { name: 'Créer le champ' }).click();
  const trial = page.getByRole('region', { name: 'Essayer le modèle' });
  await trial.getByLabel('Ville').fill('Lyon');
  await expect(trial.locator('pre')).toHaveText('Lyon comme destination.');
  await page
    .getByRole('button', { name: 'Annuler le dernier passage' })
    .click();
  await expect(trial.locator('pre')).toHaveText('Paris comme destination.');
  await expect(trial.getByLabel('Ville')).toHaveCount(0);
  await page.getByLabel('Titre', { exact: true }).fill('Clarifier un message');
  await page.getByLabel('Description').fill('Organisez le déplacement.');
  await page.getByLabel('Catégorie').selectOption('organisation');
  await page.getByRole('button', { name: 'Télécharger le modèle' }).click();
  await expect(page.getByText(/adresse est déjà utilisée/i)).toBeVisible();
  await expect(page.getByLabel('Adresse dans le catalogue')).toBeFocused();
  await expect(source).toHaveValue('Paris comme destination.');
});

test('keeps the trial answer through temporary syntax errors and restores a released passage on undo', async ({
  page,
}) => {
  await page.goto('/atelier/');
  const source = page.getByLabel('Consigne de départ');
  await source.fill('Julie doit répondre.');
  await source.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(0, 5),
  );
  await page.getByLabel('Nom du champ').fill('Destinataire');
  await page.getByRole('button', { name: 'Créer le champ' }).press('Enter');
  const trial = page.getByLabel('Destinataire', { exact: true });
  await trial.fill('Camille 👋');

  await source.focus();
  await source.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(0, 0),
  );
  await page.keyboard.insertText('{');
  await expect(page.getByText(/une accolade touche/i)).toBeVisible();
  await source.press('Backspace');
  await expect(trial).toHaveValue('Camille 👋');

  await source.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(4, 5),
  );
  await source.press('Backspace');
  await expect(trial).toHaveCount(0);
  await source.press('ControlOrMeta+z');
  await expect(source).toHaveValue('Julie doit répondre.');
  await expect(trial).toHaveValue('Camille 👋');

  await source.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(4, 5),
  );
  await source.press('Backspace');
  await expect(trial).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Annuler la modification de la consigne' })
    .press('Enter');
  await expect(source).toBeFocused();
  await expect(source).toHaveValue('Julie doit répondre.');
  await expect(trial).toHaveValue('Camille 👋');
  await expect(page.locator('#workshop-preview')).toHaveText(
    'Camille 👋 doit répondre.',
  );
});

test('keeps the trial selection when editing fixed text in the workshop source', async ({
  page,
}) => {
  await page.goto('/atelier/');
  const source = page.getByLabel('Consigne de départ');
  await source.fill('Julie doit répondre');
  await source.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(0, 5),
  );
  await page.getByLabel('Nom du champ').fill('Destinataire');
  await page.getByRole('button', { name: 'Créer le champ' }).press('Enter');
  const trial = page.getByLabel('Destinataire', { exact: true });
  await trial.fill('Camille');
  await trial.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(1, 4),
  );

  await source.focus();
  await source.evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(input.value.length, input.value.length),
  );
  await page.keyboard.insertText('.');
  await expect(page.locator('#workshop-preview')).toHaveText(
    'Camille doit répondre.',
  );
  await expect(trial).toHaveValue('Camille');
  expect(
    await trial.evaluate((input: HTMLTextAreaElement) => [
      input.selectionStart,
      input.selectionEnd,
    ]),
  ).toEqual([1, 4]);
});

test('shows workshop export errors beside the focused control on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/atelier/');
  const source = page.getByLabel('Consigne de départ');
  const download = page.getByRole('button', { name: 'Télécharger le modèle' });
  const sourceError = page.getByText('Saisissez une consigne.', {
    exact: true,
  });
  await download.press('Enter');
  await expect(source).toBeFocused();
  await expect(sourceError).toBeInViewport();
  await expect(source).toHaveAccessibleDescription(/saisissez une consigne/i);
  await expect(source).toHaveAttribute('aria-invalid', 'true');
  await source.fill('Écrivez à 東京.');
  await expect(sourceError).toBeHidden();
  await expect(source).not.toHaveAttribute('aria-invalid', 'true');
  await expect(source).toHaveAccessibleDescription(
    /utilisez Maj et les flèches/i,
  );

  const title = page.getByLabel('Titre', { exact: true });
  await download.press('Enter');
  await expect(title).toBeFocused();
  await expect(page.getByText('Donnez un titre au modèle.')).toBeInViewport();
  await expect(title).toHaveAccessibleDescription('Donnez un titre au modèle.');
  await expect(source).toHaveValue('Écrivez à 東京.');
});

test('keeps export close to a long preview that can scroll with the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/atelier/');
  const text = Array.from(
    { length: 150 },
    (_, index) => `Consigne ${index + 1}`,
  ).join('\n');
  await page.getByLabel('Consigne de départ').fill(text);
  const preview = page.getByRole('region', { name: 'Aperçu du prompt' });
  await expect(preview).toHaveText(text);
  expect((await preview.boundingBox())!.height).toBeLessThanOrEqual(320);
  await preview.press('End');
  await expect(preview).toBeFocused();
  await expect
    .poll(() => preview.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
});
test('starts with an editable example and shows how each selected passage maps to a field', async ({
  page,
}) => {
  await page.goto('/atelier/');
  const example = page.getByRole('button', { name: 'Essayer avec un exemple' });
  const source = page.getByLabel('Consigne de départ');
  await example.click();
  await expect(source).toBeFocused();
  expect(
    await source.evaluate((input: HTMLTextAreaElement) =>
      input.value.slice(input.selectionStart, input.selectionEnd),
    ),
  ).toBe('l’équipe produit');
  await expect(example).toBeHidden();
  await page.getByLabel('Nom du champ').fill('Destinataire');
  await page.getByRole('button', { name: 'Créer le champ' }).click();
  const passage = page.getByRole('button', {
    name: /l’équipe produit.*Destinataire/,
  });
  await passage.click();
  await expect(source).toBeFocused();
  expect(
    await source.evaluate((input: HTMLTextAreaElement) =>
      input.value.slice(input.selectionStart, input.selectionEnd),
    ),
  ).toBe('l’équipe produit');
  await page
    .getByRole('button', { name: 'Annuler le dernier passage' })
    .click();
  await expect(passage).toHaveCount(0);
  await source.fill('Mon texte');
  await expect(example).toBeHidden();
});
