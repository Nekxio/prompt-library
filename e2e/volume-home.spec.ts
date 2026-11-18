import { expect, test } from '@playwright/test';

test('the public home opens Volume, a prompt and the interactive workshop', async ({
  page,
}) => {
  await page.goto('/');
  const card = page.locator('[data-prompt-id="p-017"]').first();
  await expect(card).toBeVisible();
  await expect(page.locator('[data-symbol="p-017"] img')).toHaveJSProperty(
    'naturalWidth',
    180,
  );
  await card.click();
  await expect(page).toHaveURL(/#studio\/p-017$/);
  await page.goto('/#atelier');
  await page.reload();
  await expect(page.locator('.work-preview')).toBeVisible();
  await page.locator('[data-action="select-sample"]').click();
  await page.locator('#field-label').fill('Équipe');
  await page.locator('[data-action="bind"]').click();
  await expect(page.locator('[data-trial]')).toBeVisible();
});

test('keyboard commands retain focus and describe the copied draft', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const sort = page.locator('#sort');
  await sort.focus();
  await sort.selectOption('title');
  await expect(sort).toBeFocused();
  await sort.press('Tab');
  await expect(page.locator('[data-prompt-id]').first()).toBeFocused();
  await page.locator('[data-prompt-id="p-017"]').click();
  const copy = page.getByRole('button', { name: 'Copier le prompt' });
  await copy.click();
  await expect(page.locator('#copy-status')).toContainText('1 champ');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    '[À compléter]',
  );
  await page.locator('[data-field="request"]').fill('Essai clavier');
  await copy.click();
  await expect(page.locator('#copy-status')).toHaveText('Prompt copié.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    'Essai clavier',
  );
  const mode = page.locator('[data-action="focus"]');
  await mode.click();
  await expect(mode).toHaveAccessibleName(/Quitter/);
  await page.keyboard.press('Escape');
  await expect(mode).toHaveAttribute('aria-pressed', 'false');
  await expect(mode).toBeFocused();
});

for (const width of [320, 412]) {
  test.describe('touch controls at ' + width + ' CSS pixels', () => {
    test.use({
      viewport: { width, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    test('a bookmark stays in the catalogue, and binding creates a usable field without opening the keyboard', async ({
      page,
    }) => {
      await page.goto('/');
      const favorite = page.locator('[data-save="p-017"]');
      const settings = page.locator('[data-action="settings"]');
      for (const control of [favorite, settings]) {
        const bounds = await control.boundingBox();
        expect(bounds?.width).toBeGreaterThanOrEqual(44);
        expect(bounds?.height).toBeGreaterThanOrEqual(44);
      }
      await favorite.tap({ position: { x: 3, y: 3 } });
      await expect(favorite).toHaveAttribute('aria-pressed', 'true');
      await expect(page).toHaveURL('/');
      await page.reload();
      await expect(favorite).toHaveAttribute('aria-pressed', 'true');
      await page.locator('[data-prompt-id="p-017"]').tap();
      const part = page.locator('[data-part="request"]').first();
      await part.tap();
      await expect(page.locator('[data-field="request"]')).toBeFocused();
      await page.locator('[data-reveal="request"]').tap();
      await expect(part).toBeFocused();
      await page.getByRole('button', { name: 'Atelier', exact: true }).tap();
      await page.locator('[data-action="select-sample"]').tap();
      await page.locator('#field-label').fill('Destinataire');
      await page.locator('[data-action="bind"]').tap();
      await expect(page.locator('label[for="trial-0"]')).toBeFocused();
      await expect(page.locator('#trial-0')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#selection-proof')).toContainText(
        'l’équipe produit',
      );
      await expect(page.locator('#work-result mark[data-bound]')).toHaveText(
        'Destinataire',
      );
      await page.locator('[data-trial]').fill('Support');
      await expect(page.locator('#work-result mark')).toHaveText('Support');
      await page.locator('[data-passage="0"]').tap();
      await expect(page.locator('#work-source')).toBeFocused();
      await page.locator('[data-action="undo"]').tap();
      await expect(page.locator('[data-trial]')).toHaveCount(0);
      await expect(page.locator('#work-result mark')).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    });
  });
}

test('a denied draft copy keeps the Markdown selectable and Escape closes the dialog first', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new DOMException('Denied', 'NotAllowedError');
        },
      },
    });
  });
  await page.goto('/#studio/p-017');
  const mode = page.locator('[data-action="focus"]');
  await mode.click();
  await page.locator('[data-action="copy"]').click();
  await expect(page.getByRole('dialog')).toContainText(
    'Le navigateur a refusé la copie',
  );
  expect(
    await page
      .locator('#manual')
      .evaluate((el: HTMLTextAreaElement) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      ),
  ).toContain('[À compléter]');
  await expect(page.locator('#copy-status')).toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(mode).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(mode).toBeFocused();
  await expect(mode).toHaveAttribute('aria-pressed', 'false');
});
