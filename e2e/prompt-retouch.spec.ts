import { expect, test, type Page } from '@playwright/test';

const promptUrl = '/prompts/clarifier-un-message/';
const editCopy = (page: Page) =>
  page.getByRole('button', { name: 'Modifier le texte' });
const editor = (page: Page) =>
  page.getByRole('textbox', { name: 'Texte à copier', exact: true });

declare global {
  interface Window {
    writePreparedText: (text: string) => Promise<void>;
  }
}

const useClipboard = async (
  page: Page,
  writeText: Window['writePreparedText'],
) => {
  await page.exposeFunction('writePreparedText', writeText);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => window.writePreparedText(text) },
    });
  });
};

test('a temporary edit copies the visible text and returns to the original field values', async ({
  page,
}) => {
  const writes: string[] = [];
  const pending = Promise.withResolvers<void>();
  await useClipboard(page, async (text) => {
    writes.push(text);
    await pending.promise;
  });
  await page.goto(promptUrl);

  const message = page.getByLabel('Message à retravailler', { exact: true });
  await message.fill('Brouillon original');
  const preview = page.locator('[data-preview]');
  const original = (await preview.textContent())!;
  await editCopy(page).focus();
  await page.keyboard.press('Enter');
  await expect(editor(page)).toBeFocused();
  await expect(editor(page)).toHaveValue(original);
  await expect(preview).toBeHidden();
  await expect(message).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Effacer les réponses' }),
  ).toBeDisabled();

  const edited = '  Version retouchée\n{{message}} <texte privé>  \n';
  await editor(page).fill(edited);
  const copy = page.getByRole('button', { name: 'Copier le prompt' });
  await copy.dblclick();
  await expect.poll(() => writes).toEqual([edited]);
  await expect(copy).toBeDisabled();
  await editor(page).fill(edited + 'Encore une ligne.');
  pending.resolve();
  await expect(
    page.getByText('Le prompt a changé. Copiez la version actuelle.'),
  ).toBeVisible();
  await copy.click();
  await expect(page.getByText('Prompt copié.')).toBeVisible();
  expect(writes).toEqual([edited, edited + 'Encore une ligne.']);
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain('texte privé');

  await page
    .getByRole('button', { name: 'Annuler la modification' })
    .press('Enter');
  await expect(editCopy(page)).toBeFocused();
  await expect(message).toBeEnabled();
  await expect(message).toHaveValue('Brouillon original');
  expect(await preview.textContent()).toBe(original);
  await editCopy(page).click();
  await expect(editor(page)).toHaveValue(original);
  await editor(page).fill('Retouche temporaire');
  await page.reload();
  await expect(editCopy(page)).toBeVisible();
  await expect(editor(page)).toBeHidden();
  expect(await preview.textContent()).toBe(original);
});

test('a refused write leaves edited text selectable and only a full copy records the prompt', async ({
  page,
  context,
}) => {
  await useClipboard(page, async () => {
    throw new Error('Clipboard unavailable');
  });
  await page.goto(promptUrl);
  await editCopy(page).click();
  const edited = '\nTexte retouché {{littéral}}\n\n';
  await editor(page).fill(edited);
  await page.getByRole('button', { name: 'Copier le prompt' }).click();
  await page
    .getByRole('button', { name: 'Sélectionner le texte retouché' })
    .click();
  await expect(editor(page)).toBeFocused();
  expect(
    await editor(page).evaluate((input: HTMLTextAreaElement) =>
      input.value.slice(input.selectionStart, input.selectionEnd),
    ),
  ).toBe(edited);
  const home = await context.newPage();
  await home.goto('/catalogue/');
  await home.locator('[data-saved] summary').click();
  const lastCopied = home.getByRole('region', { name: 'Dernier prompt copié' });
  await expect(lastCopied).toBeHidden();
  await editor(page).evaluate((input: HTMLTextAreaElement) =>
    input.setSelectionRange(1, 4),
  );
  await editor(page).press('ControlOrMeta+c');
  await home.reload();
  await home.locator('[data-saved] summary').click();
  await expect(lastCopied).toBeHidden();

  await editor(page).press('ControlOrMeta+a');
  const eventText = page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener(
          'copy',
          (event) => resolve(event.clipboardData?.getData('text/plain') ?? ''),
          { once: true },
        );
      }),
  );
  await editor(page).press('ControlOrMeta+c');
  expect(await eventText).toBe(edited);
  await home.reload();
  await home.locator('[data-saved] summary').click();
  await expect(
    lastCopied.getByRole('link', { name: 'Clarifier un message' }),
  ).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('reading the preview and raw model stays available on the preparation page', async ({
    page,
  }) => {
    await page.goto(promptUrl);
    await expect(page.getByText('Markdown', { exact: true })).toBeVisible();
    await expect(page.locator('[data-preview]')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Ouvrir le modèle en texte brut' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Favori' })).toBeHidden();
    await expect(editCopy(page)).toBeHidden();
    await expect(editor(page)).toBeHidden();
  });
});

test('copy and edit precede even the longest preview on desktop and mobile', async ({
  page,
}) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/prompts/faire-une-revue-de-code/');
    const preview = page.locator('[data-preview]');
    const copy = page.getByRole('button', { name: 'Copier le prompt' });
    await expect(copy).toBeVisible();
    const previewTop = (await preview.boundingBox())!.y;
    expect((await copy.boundingBox())!.y).toBeLessThan(previewTop);
    expect((await editCopy(page).boundingBox())!.y).toBeLessThan(previewTop);
    if (width === 320) {
      await page.addStyleTag({
        content: 'html { font-size: 200% !important; }',
      });
      const jump = page.getByRole('link', { name: 'Aller à l’aperçu' });
      await expect(jump).toBeInViewport();
      await jump.press('Enter');
      await expect(copy).toBeInViewport();
    }
  }
});
