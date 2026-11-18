import { expect, test } from '@playwright/test';

for (const colorScheme of ['light', 'dark'] as const) {
  test(`incomplete prompts remain copyable in ${colorScheme} appearance`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 860 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => {
            (window as Window & { copiedPrompt?: string }).copiedPrompt = text;
          },
        },
      });
    });
    await page.goto('/prompts/faire-une-revue-de-code/');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    const preview = page.locator('[data-preview]');
    await expect(page.getByText('Markdown', { exact: true })).toBeVisible();
    await expect(
      preview.locator('.markdown-heading', {
        hasText: '### Changements à relire',
      }),
    ).toBeVisible();
    await expect(preview).toContainText(
      '### Changements à relire\n\n[À compléter]',
    );
    await expect(preview).toContainText('### Attendus\n\n[À compléter]');
    await expect(preview).not.toContainText('{{review_scope}}');
    await expect(preview).not.toContainText('<review_scope>');
    await expect(preview).not.toContainText('</review_scope>');
    const copy = page.locator('[data-copy]');
    await expect(copy).toHaveAccessibleDescription(
      '2 champs à compléter dans le texte.',
    );
    await copy.focus();
    await page.keyboard.press('Enter');
    await expect(copy).toHaveText('Prompt copié');
    await expect(copy).toBeFocused();
    await expect(page.locator('[data-copy-status]')).toHaveText(
      'Prompt copié. 2 champs à compléter dans le texte.',
    );
    expect(
      await page.evaluate(
        () => (window as Window & { copiedPrompt?: string }).copiedPrompt,
      ),
    ).toBe(await preview.textContent());
    const original = (await preview.textContent())!;
    const answer =
      '  <b>diff</b> {{literal}}  \n\n## Contexte\n\n- Détail\n\n```text\n## Texte littéral\n```';
    await page.getByLabel('Changements à relire', { exact: true }).fill(answer);
    await expect(preview).not.toContainText(
      '### Changements à relire\n\n[À compléter]',
    );
    await expect(copy).toHaveText('Copier le prompt');
    const expected = original.replace(
      '### Changements à relire\n\n[À compléter]',
      `### Changements à relire\n\n${answer}`,
    );
    expect(await preview.textContent()).toBe(expected);
    await expect(
      preview.locator('.markdown-heading', { hasText: '## Contexte' }),
    ).toBeVisible();
    await expect(
      preview.locator('.markdown-heading', { hasText: '## Texte littéral' }),
    ).toHaveCount(0);
    await expect(preview.locator('.markdown-marker').first()).toBeVisible();
    await expect(preview.locator('b')).toHaveCount(0);
    await expect(copy).toHaveAccessibleDescription(
      '1 champ à compléter dans le texte.',
    );
    await copy.press('Enter');
    await expect(copy).toHaveText('Prompt copié');
    expect(
      await page.evaluate(
        () => (window as Window & { copiedPrompt?: string }).copiedPrompt,
      ),
    ).toBe(expected);
    await page
      .getByRole('button', { name: 'Modifier le texte' })
      .press('Enter');
    await expect(copy).toHaveAccessibleDescription('');
    await page
      .getByRole('button', { name: 'Annuler la modification' })
      .press('Enter');
    await expect(copy).toHaveAccessibleDescription(
      '1 champ à compléter dans le texte.',
    );
    await page.getByLabel('Changements à relire', { exact: true }).fill(' \n ');
    await expect(preview).toContainText(
      '### Changements à relire\n\n[À compléter]',
    );
  });
}
