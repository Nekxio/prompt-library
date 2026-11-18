import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const action = (page: Page, name: string) =>
  page.locator(`[data-action="${name}"]`);
const card = (page: Page, id: string) =>
  page.locator(`[data-prompt-id="${id}"]`);
const returnToCatalogue = (page: Page) =>
  page.locator('.backline [data-action="catalogue"]').click();
const clipboardText = (page: Page) =>
  page.evaluate(() => navigator.clipboard.readText());
const selectPassage = (page: Page, text: string, last = false) =>
  page.locator('#work-source').evaluate(
    (source: HTMLTextAreaElement, { text, last }) => {
      source.focus();
      const start = last
        ? source.value.lastIndexOf(text)
        : source.value.indexOf(text);
      source.setSelectionRange(start, start + text.length);
    },
    { text, last },
  );

test('retouches stay with their prompt, feed the clipboard, and reset explicitly', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#studio/p-010');
  await page.locator('[data-field="request"]').fill('Livrer un export CSV.');
  const first = 'Retouche 1\n### Une section\n\n  Valeur';
  const second = 'Retouche 2, pour une autre tâche.';
  const free = page.getByRole('textbox', { name: 'Texte libre du prompt' });
  await action(page, 'retouch').click();
  await free.fill(first);
  await returnToCatalogue(page);
  await card(page, 'p-017').click();
  await action(page, 'retouch').click();
  await free.fill(second);
  await returnToCatalogue(page);
  await card(page, 'p-010').click();
  await expect(free).toHaveValue(first, { timeout: 1500 });
  await action(page, 'copy').click();
  await expect(page.locator('#copy-status')).toHaveText('Prompt copié.');
  expect(await clipboardText(page)).toBe(first);
  await page.getByRole('button', { name: 'Réinitialiser la retouche' }).click();
  await expect(free).toHaveCount(0);
  await expect(page.locator('[data-field="request"]')).toHaveValue(
    'Livrer un export CSV.',
  );
  await returnToCatalogue(page);
  await card(page, 'p-017').click();
  await expect(free).toHaveValue(second);
});

test('export resumes the exact linked occurrence and downloads the imported model', async ({
  page,
}) => {
  const source = 'Prévenez l’équipe produit. Puis informez l’équipe produit.';
  await page.goto('/#atelier');
  await page.locator('#work-source').fill(source);
  await selectPassage(page, 'l’équipe produit', true);
  await page.locator('#field-label').fill('Destinataire');
  await action(page, 'bind').click();
  await page
    .getByRole('link', { name: 'Exporter un modèle', exact: true })
    .last()
    .click();
  await expect(page.locator('#workshop-source')).toHaveValue(source, {
    timeout: 1500,
  });
  const passage = page.locator('#workshop-passages button');
  await expect(passage).toHaveCount(1);
  await expect(passage).toContainText('Destinataire');
  await passage.click();
  expect(
    await page
      .locator('#workshop-source')
      .evaluate((field: HTMLTextAreaElement) => field.selectionStart),
  ).toBe(source.lastIndexOf('l’équipe produit'));
  await page.reload();
  await expect(page.locator('#workshop-source')).toHaveValue(source);
  await expect(passage).toHaveCount(1);
  await page.getByLabel('Titre', { exact: true }).fill('Informer une équipe');
  await page.getByLabel('Description').fill('Communiquer une information.');
  await page.getByLabel('Catégorie').selectOption('developpement');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger le modèle' }).click();
  const markdown = await readFile((await (await downloaded).path())!, 'utf8');
  expect(markdown).toContain(
    'Prévenez l’équipe produit. Puis informez {{destinataire}}.',
  );
});

test('the workshop draft survives a refresh, including its source and links', async ({
  page,
}) => {
  const source = '\nPréparez mercredi une note pour l’équipe produit.';
  await page.goto('/#atelier');
  await page.locator('#work-source').fill(source);
  await action(page, 'select-sample').click();
  await page.locator('#field-label').fill('Équipe');
  await action(page, 'bind').click();
  await page.reload();
  await expect(page.locator('#work-source')).toHaveValue(source, {
    timeout: 1500,
  });
  await expect(page.locator('#work-links [data-passage]')).toContainText(
    'Équipe',
  );
  await expect(
    page.getByText(/jusqu’à la fermeture de cet onglet/i),
  ).toBeVisible();
});

test('a syntax error in the workshop draft does not lose the source or links on refresh', async ({
  page,
}) => {
  await page.goto('/#atelier');
  const source = page.locator('#work-source');
  await source.fill('Julie doit répondre.');
  await selectPassage(page, 'Julie');
  await page.locator('#field-label').fill('Destinataire');
  await action(page, 'bind').click();
  await source.press('Home');
  await page.keyboard.insertText('{');
  await expect(page.locator('#work-result')).toContainText('Une accolade');

  await page.reload();
  await expect(source).toHaveValue('{Julie doit répondre.', { timeout: 1500 });
  await expect(page.locator('#work-links [data-passage]')).toContainText(
    'Destinataire',
  );
  await expect(page.locator('#work-result')).toContainText('Une accolade');
  await source.press('Home');
  await source.press('Delete');
  await expect(page.locator('#work-result mark')).toHaveText('Destinataire');
});

for (const withCategory of [false, true]) {
  test(`favorites restore after reload and both kinds of return ${withCategory ? 'with' : 'without'} a category`, async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('[data-save="p-017"]').click();
    await action(page, 'saved').click();
    const category = page.getByRole('button', {
      name: withCategory ? 'Développement' : 'Tous',
      exact: true,
    });
    if (withCategory) await category.click();
    const savedHeading = page.getByRole('heading', { name: 'Vos favoris' });
    await page.reload();
    await expect(savedHeading).toBeVisible({ timeout: 1500 });
    await expect(category).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#results [data-prompt-id]')).toHaveCount(1);
    await page.goBack();
    await expect(
      page.getByRole('heading', { name: 'Catalogue de prompts' }),
    ).toBeVisible();
    await page.goForward();
    await expect(savedHeading).toBeVisible();
    await page.locator('#search').fill('fonctionnalité');
    await card(page, 'p-017').click();
    await page.goBack();
    await expect(savedHeading).toBeVisible();
    await expect(category).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#search')).toHaveValue('fonctionnalité');
    await expect(card(page, 'p-017')).toBeFocused();
    await card(page, 'p-017').press('Enter');
    await returnToCatalogue(page);
    await expect(savedHeading).toBeVisible();
    await expect(category).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page, 'p-017')).toBeFocused();
  });
}

test('keyboard binding leaves the trial input ready for immediate typing', async ({
  page,
}) => {
  await page.goto('/#atelier');
  await action(page, 'select-sample').click();
  await page.locator('#field-label').fill('Destinataire');
  const bind = action(page, 'bind');
  await bind.focus();
  await page.keyboard.press('Enter');
  const trial = page.getByRole('textbox', { name: 'Essayer Destinataire' });
  await expect(trial).toBeFocused({ timeout: 1500 });
  await page.keyboard.type('Support');
  await expect(page.locator('#work-result mark')).toHaveText('Support');
  await expect(page.locator('#selection-proof')).toContainText(
    'l’équipe produit',
  );
});

test('the document preview exposes headings without rewriting clipboard Markdown', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#studio/p-017');
  const section = page
    .locator('#output')
    .getByRole('heading', { name: 'Demande', exact: true });
  await expect(section).toBeVisible({ timeout: 1500 });
  await action(page, 'copy').click();
  await expect(page.locator('#copy-status')).toContainText('Brouillon copié');
  const markdown = await clipboardText(page);
  const raw = await page.request.get(
    '/prompts/cadrer-une-fonctionnalite/prompt.txt',
  );
  expect(raw.ok()).toBe(true);
  expect(markdown).toBe(
    (await raw.text()).replace('{{request}}{{sources}}', '[À compléter]'),
  );
});

test('review sections stack at full width and keep their text and field navigation', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#studio/p-011');
  const sections = page.locator(
    '#output :is([data-part="review_scope"], [data-part="expected_behavior"], [data-part="sources"])',
  );
  await expect(sections).toHaveCount(3);
  const assertLayout = async () => {
    const [scope, expected, sources] = await Promise.all(
      [0, 1, 2].map((index) => sections.nth(index).boundingBox()),
    );
    const width = await page.locator('#output').evaluate((node) => {
      const style = getComputedStyle(node);
      return (
        node.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight)
      );
    });
    expect(expected!.y).toBeGreaterThanOrEqual(scope!.y + scope!.height);
    expect(sources!.y).toBeGreaterThanOrEqual(expected!.y + expected!.height);
    for (const box of [scope!, expected!, sources!]) {
      expect(box.x).toBe(scope!.x);
      expect(Math.abs(box.width - width)).toBeLessThan(1);
    }
  };
  await assertLayout();
  await sections.nth(1).press('Enter');
  const expected = page.locator('[data-field="expected_behavior"]');
  await expect(expected).toBeFocused();
  await expected.fill('Le résultat reste stable.');
  const diff = '+ ' + 'change'.repeat(60) + '\n- previous line';
  await page.locator('[data-pick-field="review_scope"]').click();
  await page.locator('[data-field="review_scope"]').fill(diff);
  await action(page, 'copy').click();
  await expect(page.locator('#copy-status')).toHaveText('Prompt copié.');
  expect(await clipboardText(page)).toContain(
    diff + '\n\n### Attendus\n\nLe résultat reste stable.',
  );
  await page.setViewportSize({ width: 320, height: 844 });
  await action(page, 'pane-document').click();
  await assertLayout();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test('the document toolbar clears only this prompt’s answers and can restore them', async ({
  page,
}) => {
  await page.goto('/#studio/p-010');
  await page.locator('[data-field="request"]').fill('Plan à conserver.');
  await returnToCatalogue(page);
  await card(page, 'p-011').click();
  const scope = page.locator('[data-field="review_scope"]');
  const mode = page.locator('[data-field="review_mode"]');
  const checks = page.locator('[data-field="run_checks"]');
  const reset = page.locator('#document').getByRole('button', {
    name: 'Effacer les réponses',
  });
  await expect(reset).toBeDisabled();
  await mode.selectOption('Technique');
  await page.locator('[data-pick-field="review_scope"]').click();
  await scope.fill('Diff à relire.');
  await page.locator('[data-pick-field="run_checks"]').click();
  await checks.check();
  await expect(reset).toBeEnabled();
  await reset.press('Enter');
  const restore = page.getByRole('button', { name: 'Restaurer les réponses' });
  await expect(restore).toBeFocused();
  await expect(scope).toHaveValue('');
  await expect(mode).toHaveValue('');
  await expect(checks).not.toBeChecked();
  await expect(
    page.locator('#output [data-part="review_scope"]'),
  ).toContainText('à compléter');
  await restore.press('Enter');
  await expect(reset).toBeFocused();
  await expect(scope).toHaveValue('Diff à relire.');
  await expect(mode).toHaveValue('Technique');
  await expect(checks).toBeChecked();
  await reset.click();
  await returnToCatalogue(page);
  await card(page, 'p-010').click();
  await expect(page.locator('[data-field="request"]')).toHaveValue(
    'Plan à conserver.',
  );
  await returnToCatalogue(page);
  await card(page, 'p-011').click();
  await expect(scope).toHaveValue('');
});

test('a blocked workshop save keeps the work in the tab when export is requested', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'prompt-library:workshop-draft')
        throw new DOMException('Denied', 'SecurityError');
      setItem.call(this, key, value);
    };
  });
  await page.goto('/#atelier');
  await action(page, 'select-sample').click();
  await page.locator('#field-label').fill('Destinataire');
  await action(page, 'bind').click();
  await page
    .getByRole('link', { name: 'Exporter un modèle', exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/#atelier$/);
  await expect(page.locator('#workshop-retention')).toBeFocused();
  await expect(page.locator('#workshop-retention')).toContainText('a bloqué');
  await expect(page.locator('#work-result mark')).toHaveText('Destinataire');
});

for (const [width, reducedMotion] of [
  [1280, 'no-preference'],
  [320, 'no-preference'],
  [412, 'reduce'],
] as const) {
  test.describe(`copy at ${width} px (${reducedMotion})`, () => {
    test.use({ viewport: { width, height: 860 }, reducedMotion });
    test('distinguishes draft and complete copies without moving the document', async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto('/#studio/p-017');
      const copy = action(page, 'copy');
      const doc = page.locator('#document');
      await expect(doc).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const top = () =>
        doc.evaluate((node) => node.getBoundingClientRect().top + scrollY);
      const before = await top();
      await copy.click();
      await expect(page.locator('#copy-status')).toContainText(
        '1 champ à compléter',
      );
      expect(await top()).toBe(before);
      await expect(copy).toHaveText('Brouillon copié', { useInnerText: true });
      expect(await clipboardText(page)).toContain('[À compléter]');
      if (width < 760) await action(page, 'pane-fields').click();
      await page
        .locator('[data-field="request"]')
        .fill('Ajouter un export CSV.');
      if (width < 760) await action(page, 'pane-document').click();
      await copy.click();
      await expect(page.locator('#copy-status')).toHaveText('Prompt copié.');
      await expect(copy).toHaveText('Copié', { useInnerText: true });
      expect(await top()).toBe(before);
      const complete = await clipboardText(page);
      expect(complete).toContain('Ajouter un export CSV.');
      expect(complete).not.toContain('[À compléter]');
    });
  });
}
