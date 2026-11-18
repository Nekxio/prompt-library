import { expect, test } from '@playwright/test';

test('a diff and its sources can be copied in each review mode without filling the expected behavior', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/prompts/faire-une-revue-de-code/');
  const mode = page.getByRole('combobox', { name: 'Type de revue' });
  const scope = page.getByLabel('Changements à relire', { exact: true });
  const preview = page.locator('[data-preview]');
  const checks = page.getByLabel('Exécuter les tests ciblés');
  const copy = page.locator('[data-copy]');

  await expect(mode.locator('option:checked')).toHaveText('Globale');
  await scope.fill('Comparer feature/ABC-123 à main.');
  await page.getByLabel('Source 1', { exact: true }).fill('docs/panier.md');
  await expect(preview).toContainText('### Sources\n\ndocs/panier.md');
  await expect(preview).not.toContainText('[À compléter]');
  await expect(checks).not.toBeChecked();
  for (const choice of ['Fonctionnelle', 'Technique', 'Globale']) {
    await mode.selectOption({ label: choice });
    await expect(mode.locator('option:checked')).toHaveText(choice);
    if (choice === 'Globale') {
      await expect(preview).not.toContainText('### Type de revue');
      await expect(preview).toContainText('globale par défaut');
    } else {
      await expect(preview).toContainText(`### Type de revue\n\n${choice}`);
    }
    await copy.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await preview.textContent(),
    );
  }
  await checks.check();
  await expect(preview).toContainText('### Exécuter les tests ciblés');
  await checks.uncheck();
  await expect(preview).not.toContainText('### Exécuter les tests ciblés');
});

test('the framing brief and the implementation handoff fit the next prompt in the workflow', async ({
  page,
}) => {
  const request = 'Afficher le sous-total du panier.';
  const source = 'docs/regle-du-panier.md';
  const criterion = 'Deux unités à 12 € donnent un sous-total de 24 €.';
  const preview = page.locator('[data-preview]');
  await page.goto('/prompts/cadrer-une-fonctionnalite/');
  await page.getByLabel('Demande', { exact: true }).fill(request);
  await page.getByLabel('Source 1', { exact: true }).fill(source);
  await expect(preview).toContainText(request + '\n\n### Sources\n\n' + source);

  const brief = [request, criterion, source].join('\n');
  await page.goto('/prompts/concevoir-un-plan-d-implementation/');
  await page.getByLabel('Demande', { exact: true }).fill(brief);
  await expect(preview).toContainText(brief);
  await expect(preview).toContainText('Sous « Changements à relire »');
  await expect(preview).toContainText('Sous « Attendus »');

  const changes = 'Comparer panier-v2 à main dans src/panier.ts.';
  const expected = [criterion, source].join('\n');
  await page.goto('/prompts/faire-une-revue-de-code/');
  await page.getByLabel('Changements à relire', { exact: true }).fill(changes);
  await page
    .getByLabel('Attendus (facultatif)', { exact: true })
    .fill(expected);
  await expect(preview).toContainText(
    changes + '\n\n### Attendus\n\n' + expected,
  );
  await expect(preview).not.toContainText('[À compléter]');
  await expect(preview).not.toContainText('### Sources');
});
