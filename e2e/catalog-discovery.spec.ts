import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const openSaved = async (page: Page) => {
  const panel = page.locator('[data-saved]');
  if (!(await panel.evaluate((element: HTMLDetailsElement) => element.open)))
    await panel.locator('summary').click();
};

test('the index displays the complete authored summary at all reading sizes', async ({
  page,
  request,
}) => {
  const { prompts } = (await (await request.get('/catalog.json')).json()) as {
    prompts: { title: string; description: string }[];
  };
  await page.goto('/catalogue/');
  for (const width of [1360, 850, 320]) {
    await page.setViewportSize({ width, height: 720 });
    if (width === 320)
      await page.addStyleTag({
        content: 'html { font-size: 200% !important; }',
      });
    for (const { title, description } of prompts) {
      const row = page
        .getByRole('article')
        .filter({ has: page.getByRole('link', { name: title, exact: true }) });
      const summary = row.locator('p');
      await expect(summary).toHaveText(description.split(/\n\s*\n/)[0]!);
      const clipped = await summary.evaluate(
        (element) => element.scrollHeight - element.clientHeight,
      );
      expect(clipped, title).toBeLessThanOrEqual(1);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test('finds published prompts by words in any order and by their aliases', async ({
  page,
}) => {
  await page.goto('/catalogue/');
  const search = page.getByRole('searchbox', { name: 'Rechercher un prompt' });
  const results = page.locator('.prompt-index .prompt-link:visible');
  const initialTitles = await results.allTextContents();
  await search.fill('cadrage fonctionnel');
  await expect(results.first()).toHaveText('Cadrer une fonctionnalité');
  await search.fill('code REVUE');
  await expect(results.first()).toHaveText('Faire une revue de code');
  await search.fill('planification de fonctionnalité');
  await expect(results.first()).toHaveText(
    'Concevoir un plan d’implémentation',
  );
  await search.fill('reformuler un mail');
  await expect(results.first()).toHaveText('Clarifier un message');
  await results.first().press('Enter');
  await page.getByRole('link', { name: 'Retour au catalogue' }).click();
  await expect(search).toHaveValue('reformuler un mail');
  await search.fill('');
  await expect(results).toHaveText(initialTitles.map((title) => title.trim()));
});

test('opens the category and removes all old search terms from the address', async ({
  page,
}) => {
  await page.goto('/catalogue/?q=revue&category=redaction&q=code#main-content');
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page).toHaveURL('/catalogue/?category=redaction#main-content');
  await expect(page.locator('.prompt-link:visible')).toHaveText([
    'Clarifier un message',
  ]);
  await page.getByRole('link', { name: 'Clarifier un message' }).click();
  await expect(
    page.getByRole('link', { name: 'Retour au catalogue' }),
  ).toHaveAttribute('href', /\/\?category=redaction$/);
});

test('removes old search terms from the return link saved on a prompt', async ({
  page,
}) => {
  await page.addInitScript(() => {
    history.replaceState(
      {
        catalogReturn: new URL('/?q=revue&category=redaction', location.href)
          .href,
      },
      '',
    );
  });
  await page.goto('/prompts/clarifier-un-message/');
  await expect(
    page.getByRole('link', { name: 'Retour au catalogue' }),
  ).toHaveAttribute('href', /\/\?category=redaction$/);
});

test('search and return remain usable when the browser refuses to save state', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const denied = () => {
      throw new DOMException('Storage unavailable', 'SecurityError');
    };
    Object.defineProperty(window, 'sessionStorage', { get: denied });
    Object.defineProperty(history, 'replaceState', { value: denied });
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/catalogue/');
  const search = page.getByRole('searchbox');
  await search.fill('reformuler un mail');
  await expect(search).toHaveValue('reformuler un mail');
  await expect(page.locator('.prompt-link:visible')).toHaveText([
    'Clarifier un message',
  ]);
  await expect(page).toHaveURL('/catalogue/');
  await page.getByRole('link', { name: 'Clarifier un message' }).click();
  await page.getByRole('link', { name: 'Retour au catalogue' }).click();
  await expect(search).toHaveValue('');
  expect(errors).toEqual([]);
});

test('favorite buttons synchronize the catalogue and the prompt page', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/catalogue/');
  const title = 'Clarifier un message';
  const favorites = page.getByRole('region', { name: 'Favoris enregistrés' });
  const favorite = page.getByRole('button', { name: `Favori « ${title} »` });
  await expect(favorite).toHaveAttribute('aria-pressed', 'false');
  await favorite.press('Space');
  await expect(page).toHaveURL('/catalogue/');
  await expect(favorite).toBeFocused();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await openSaved(page);
  await expect(favorites.getByRole('link', { name: title })).toBeVisible();

  const detail = await context.newPage();
  await detail.goto('/prompts/clarifier-un-message/');
  const detailFavorite = detail.getByRole('button', {
    name: 'Favori',
    exact: true,
  });
  await expect(detailFavorite).toHaveAttribute('aria-pressed', 'true');
  await detailFavorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'false');
  await expect(favorites).toBeHidden();

  await favorite.click();
  await expect(page).toHaveURL('/catalogue/');
  await expect(detailFavorite).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
});

test('shows saved favorites and the last successful copy as catalogue shortcuts', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.goto('/catalogue/');
  const favorites = page.getByRole('region', { name: 'Favoris enregistrés' });
  const lastCopied = page.getByRole('region', { name: 'Dernier prompt copié' });
  await expect(favorites).toBeHidden();
  await expect(lastCopied).toBeHidden();
  const title = 'Clarifier un message';
  await page.getByRole('link', { name: title }).click();
  const favorite = page.getByRole('button', { name: 'Favori', exact: true });
  await favorite.focus();
  await page.keyboard.press('Space');
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-copy]').click();
  await expect(page.locator('[data-copy-status]')).toHaveText(
    'Prompt copié. 2 champs à compléter dans le texte.',
  );
  await page.goBack();
  await openSaved(page);
  const categoryIcon = await page
    .getByRole('article')
    .filter({ has: page.getByRole('link', { name: title, exact: true }) })
    .locator('.entry-category svg')
    .getAttribute('class');
  for (const shortcut of [favorites, lastCopied]) {
    const link = shortcut.getByRole('link', { name: title });
    await expect(link).toHaveText(title);
    await expect(link.locator('svg')).toHaveAttribute('class', categoryIcon!);
    await expect(link.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(link).toHaveCSS('border-top-style', 'solid');
    const bounds = (await link.boundingBox())!;
    expect(bounds.width).toBeGreaterThan(bounds.height);
  }
  const search = page.getByRole('searchbox');
  await search.fill('revue de code');
  await expect(favorites).toBeHidden();
  await expect(lastCopied).toBeHidden();
  await openSaved(page);
  await expect(favorites.getByRole('link', { name: title })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  await openSaved(page);
  await expect(favorites.getByRole('link', { name: title })).toBeVisible();
  await expect(lastCopied.getByRole('link', { name: title })).toBeVisible();
  await page.reload();
  await openSaved(page);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 720 });
    const audit = await new AxeBuilder({ page })
      .include('[data-shortcuts]')
      .analyze();
    expect(
      audit.violations.flatMap(({ id, nodes }) =>
        nodes.map(({ target, failureSummary }) => ({
          colorScheme,
          id,
          target,
          failureSummary,
        })),
      ),
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
  await page.setViewportSize({ width: 640, height: 720 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    640,
  );
  await page.getByRole('combobox', { name: 'Catégorie' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-saved] summary')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(favorites.getByRole('link', { name: title })).toBeFocused();
  await page.keyboard.press('Enter');
  await favorite.click();
  await page.goBack();
  await openSaved(page);
  await expect(favorites).toBeHidden();
  await expect(lastCopied.getByRole('link', { name: title })).toBeVisible();
});

test('desktop and mobile show only published categories and clean obsolete links', async ({
  page,
  request,
}) => {
  const catalogue = (await (await request.get('/catalog.json')).json()) as {
    categories: { id: string; label: string }[];
    prompts: { category: string }[];
  };
  const published = new Set(catalogue.prompts.map(({ category }) => category));
  const obsolete =
    catalogue.categories.find(({ id }) => !published.has(id))?.id ?? 'retiree';
  await page.goto('/catalogue/?category=' + obsolete + '&q=revue&agent=codex');
  const main = page.getByRole('main');
  await expect(main.getByRole('searchbox')).toHaveValue('');
  await expect(main.locator('#mobile-category')).toHaveValue('');
  expect(new URL(page.url()).searchParams.has('category')).toBe(false);
  await expect(page).toHaveURL('/catalogue/');
  await expect(
    main.getByRole('link', { name: 'Faire une revue de code', exact: true }),
  ).toBeVisible();
  const categoryValues = await main
    .locator('#mobile-category option')
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  expect(new Set(categoryValues)).toEqual(new Set(['', ...published]));
  expect(
    new Set(
      await main
        .locator('button[data-category]')
        .evaluateAll((buttons) =>
          buttons.map((button) => button.getAttribute('data-category')),
        ),
    ),
  ).toEqual(new Set(['', ...published]));
  await expect(
    main.getByRole('heading', { name: 'Catalogue de prompts' }),
  ).toBeVisible();
  const workshop = page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Atelier' });
  await expect(workshop).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    main.getByRole('heading', { name: 'Catalogue de prompts' }),
  ).toBeVisible();
  await expect(workshop).toBeInViewport();
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => document.fonts.ready);
  const theme = page.getByRole('switch', { name: 'Mode sombre' });
  const navBounds = (await workshop.boundingBox())!;
  const themeBounds = (await theme.boundingBox())!;
  const themeCenter = themeBounds.y + themeBounds.height / 2;
  expect(themeCenter).toBeGreaterThan(navBounds.y);
  expect(themeCenter).toBeLessThan(navBounds.y + navBounds.height);
  await workshop.click();
  const workshopValues = await page
    .getByLabel('Catégorie', { exact: true })
    .locator('option')
    .allTextContents();
  expect(workshopValues.slice(1)).toEqual(
    catalogue.categories.map(({ label }) => label),
  );
});

test('shows preparation effort in the index and keeps the selected bookmark in place', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/catalogue/');
  const entry = page.getByRole('article').filter({
    has: page.getByRole('link', { name: 'Cadrer une fonctionnalité' }),
  });
  await expect(entry.getByText('2 champs', { exact: true })).toBeVisible();
  const bookmark = entry.getByRole('button', { name: /Favori/ });
  await bookmark.scrollIntoViewIfNeeded();
  const top = (await bookmark.boundingBox())!.y;
  await bookmark.click();
  expect(Math.abs((await bookmark.boundingBox())!.y - top)).toBeLessThan(2);
  const saved = page.locator('[data-saved] summary');
  await saved.click();
  await expect(
    page
      .getByRole('region', { name: 'Favoris enregistrés' })
      .getByRole('link', { name: 'Cadrer une fonctionnalité' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(saved).toBeFocused();
});
