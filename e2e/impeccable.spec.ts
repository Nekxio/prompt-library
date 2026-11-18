import { expect, test } from '@playwright/test';

const impeccableUrl = '/prompts/preparer-une-commande-impeccable/';

test('shows the official installer and copies the terminal command alone', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          copied = text;
        },
        readText: async () => copied,
      },
    });
  });
  await page.goto(impeccableUrl);
  const skills = page.getByRole('region', { name: 'Skills utiles' });
  await expect(
    skills.getByText('npx impeccable install', { exact: true }),
  ).toBeVisible();
  await expect(
    skills.getByText(/\/impeccable init.*\$impeccable init/),
  ).toBeVisible();
  await expect(
    skills.getByText(/\/impeccable hooks on.*\$impeccable hooks on/),
  ).toBeVisible();
  await expect(skills.getByText(/PostToolUse.*Stop/)).toBeVisible();
  await skills
    .getByRole('button', { name: 'Copier la commande pour impeccable' })
    .click();
  await expect(page.getByText('Commande d’installation copiée.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'npx impeccable install',
  );
  await expect(page.getByRole('tabpanel')).toHaveText('/impeccable');
});

test('keeps the installer selectable when clipboard access fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto(impeccableUrl);
  const skills = page.getByRole('region', { name: 'Skills utiles' });
  await skills
    .getByRole('button', { name: 'Copier la commande pour impeccable' })
    .click();
  await expect(skills.getByRole('status')).toContainText(
    'Sélectionnez la commande',
  );
  await expect(
    skills.getByText('npx impeccable install', { exact: true }),
  ).toBeVisible();
});

test('copies a native Impeccable invocation for each client with only the selected arguments', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          copied = text;
        },
        readText: async () => copied,
      },
    });
  });
  await page.goto(impeccableUrl);
  const block = page.locator('.mockup-code');
  const claude = block.getByRole('tab', { name: 'Claude Code' });
  const codex = block.getByRole('tab', { name: 'Codex' });
  const command = page.getByRole('combobox', { name: /Commande Impeccable/ });
  const details = page.getByRole('textbox', { name: /Précisions/ });
  const confirm = page.getByRole('checkbox', {
    name: /Valider les changements/,
  });
  const preview = block.getByRole('tabpanel');
  const copy = block.getByRole('button', { name: 'Copier la commande' });
  const copyAndRead = async () => {
    await copy.click();
    await expect(page.locator('[data-copy-status]')).toHaveText(
      'Prompt copié.',
    );
    return page.evaluate(() => navigator.clipboard.readText());
  };

  await expect(
    page.getByRole('link', { name: /Voir le skill impeccable/ }),
  ).toBeVisible();
  await expect(claude).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('combobox', { name: 'Outil' })).toHaveCount(0);
  await expect(preview).toHaveAccessibleName('Claude Code');
  await expect(
    page.getByRole('button', { name: 'Effacer les réponses' }),
  ).toBeDisabled();
  expect(await copyAndRead()).toBe('/impeccable\n');
  await details.fill('Propose une page de réservation.');
  expect(await copyAndRead()).toBe(
    '/impeccable Propose une page de réservation.\n',
  );
  await command.selectOption('distill');
  await details.fill('le panneau de filtres. Garde le tri.');
  expect(await copyAndRead()).toBe(
    '/impeccable distill le panneau de filtres. Garde le tri.\n',
  );
  await codex.click();
  await expect(preview).toHaveAccessibleName('Codex');
  expect(await copyAndRead()).toBe(
    '$impeccable distill le panneau de filtres. Garde le tri.\n',
  );
  await command.selectOption('polish');
  expect(await copyAndRead()).toBe(
    '$impeccable polish le panneau de filtres. Garde le tri.\n',
  );
  await command.selectOption('generate');
  await details.fill('2 variantes du sélecteur de tri\nGarde {{client}}.');
  await confirm.focus();
  await page.keyboard.press('Space');
  await expect(confirm).toBeChecked();
  const withConfirmation = await copyAndRead();
  expect(withConfirmation).toContain(
    '$impeccable generate 2 variantes du sélecteur de tri\nGarde {{client}}.',
  );
  expect(withConfirmation).toContain('attends mon accord');
  await page.reload();
  await expect(codex).toHaveAttribute('aria-selected', 'true');
  await expect(confirm).toBeChecked();
  expect(await preview.textContent()).toBe(withConfirmation);
  await confirm.uncheck();
  await command.selectOption('live');
  await details.fill('');
  expect(await copyAndRead()).toBe('$impeccable live\n');
  await page.getByRole('button', { name: 'Effacer les réponses' }).click();
  await expect(claude).toHaveAttribute('aria-selected', 'true');
  expect(await preview.textContent()).toBe('/impeccable\n');
  await page.getByRole('button', { name: 'Annuler l’effacement' }).click();
  expect(await preview.textContent()).toBe('$impeccable live\n');
  await page.getByRole('button', { name: 'Modifier le texte' }).click();
  await expect(codex).toBeDisabled();
  await page
    .getByRole('textbox', { name: 'Texte à copier' })
    .fill('Commande retouchée');
  expect(await copyAndRead()).toBe('Commande retouchée');
  await page.getByRole('button', { name: 'Annuler la modification' }).click();
  await expect(codex).toBeEnabled();
  expect(await preview.textContent()).toBe('$impeccable live\n');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`command descriptions fit narrow screens in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(impeccableUrl);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.locator('.guidance-disclosure summary').click();
    const skills = page.getByRole('region', { name: 'Skills utiles' });
    await skills.getByRole('link').focus();
    await page.keyboard.press('Tab');
    const installCopy = skills.getByRole('button', {
      name: 'Copier la commande pour impeccable',
    });
    await expect(installCopy).toBeFocused();
    await expect(installCopy).toHaveCSS('outline-style', 'solid');
    await expect(
      skills.getByText('npx impeccable install', { exact: true }),
    ).toBeVisible();
    const claude = page.getByRole('tab', { name: 'Claude Code' });
    const codex = page.getByRole('tab', { name: 'Codex' });
    const command = page.getByRole('combobox', { name: /Commande Impeccable/ });
    await command.selectOption('audit');
    await expect(command.locator('option:checked')).toContainText(
      'accessibilité',
    );
    await claude.focus();
    await page.keyboard.press('ArrowRight');
    await expect(codex).toBeFocused();
    await expect(codex).toHaveCSS('outline-style', 'solid');
    expect(
      await codex.evaluate((tab) => {
        const indicator = getComputedStyle(tab, '::before');
        return parseFloat(indicator.width) / tab.getBoundingClientRect().width;
      }),
    ).toBeGreaterThan(0.9);
    await expect(page.getByRole('tabpanel', { name: 'Codex' })).toHaveText(
      '$impeccable audit',
    );
    await page.keyboard.press('Home');
    await expect(claude).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(codex).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', { name: 'Copier la commande', exact: true }),
    ).toBeFocused();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
