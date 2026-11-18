import {
  parseTemplate,
  renderTemplate,
  type FieldDefinition,
} from '../src/lib/template.ts';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const lessonUrl = '/prompts/construire-une-seance/';
const reviewUrl = '/prompts/faire-une-revue-de-code/';
const entryWithoutFields = '/prompts/relire-avant-envoi/';
const visiblePromptLinks = (page: Page) => page.locator('.prompt-link:visible');
const searchBox = (page: Page) =>
  page.getByLabel('Rechercher un prompt', { exact: true });
const appearance = (page: Page) =>
  page.getByRole('switch', { name: 'Mode sombre' });
const preview = (page: Page) => page.locator('[data-preview]');
const copy = (page: Page) => page.locator('[data-copy]');

const waitForFontLayout = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });

const tabTo = async (page: Page, target: Locator) => {
  for (let index = 0; index < 80; index++) {
    await page.keyboard.press('Tab');
    if (
      await target.evaluate((element) => element === document.activeElement)
    ) {
      await expect(target).toBeInViewport();
      expect(
        await target.evaluate((element) => element.matches(':focus-visible')),
      ).toBe(true);
      return;
    }
  }
  throw new Error('Could not reach the control using Tab.');
};

declare global {
  interface Window {
    clipboardWrites: string[];
  }
}

const simulateClipboard = async (page: Page, denied = false) => {
  await page.addInitScript((denied) => {
    window.clipboardWrites = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          if (denied)
            throw new DOMException('Clipboard unavailable', 'NotAllowedError');
          window.clipboardWrites.push(value);
        },
      },
    });
  }, denied);
};

test('prompt links use the title as their name and open by clicking the description or pressing Enter', async ({
  page,
}) => {
  await page.goto('/catalogue/');
  const link = page.getByRole('link', {
    name: 'Faire une revue de code',
    exact: true,
  });
  await expect(link).toHaveAttribute('href', reviewUrl);
  const description = page.getByText(/Repérez les corrections à apporter/);
  const chatSetup = /collez le diff/i;
  const setup = page
    .getByRole('article')
    .filter({ has: link })
    .getByText(chatSetup);
  await expect(setup).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(setup).toBeHidden();
  await description.scrollIntoViewIfNeeded();
  const bounds = await description.boundingBox();
  if (!bounds) throw new Error('The entry description is not visible.');
  await page.mouse.click(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2,
  );
  await expect(page).toHaveURL(reviewUrl);
  await page.getByText('Conseils d’utilisation', { exact: true }).click();
  await expect(
    page.locator('.prompt-heading').getByText(chatSetup),
  ).toBeVisible();

  await page.goto('/catalogue/');
  await tabTo(page, link);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(reviewUrl);
});

test('an old agent filter no longer hides entries or shows agent labels', async ({
  page,
}) => {
  await page.goto('/catalogue/?agent=codex');
  const main = page.getByRole('main');
  const agentNames = /\b(?:Codex|Claude|Copilot)\b/i;
  await expect(page).toHaveURL('/catalogue/');
  await expect(main.getByLabel('Agent compatible')).toHaveCount(0);
  await expect(main.getByText(agentNames)).toHaveCount(0);
  for (const name of ['Clarifier un message', 'Faire une revue de code']) {
    const link = main.getByRole('link', { name, exact: true });
    await expect(link).toBeVisible();
    await link.click();
    await expect(
      main.getByRole('heading', { name, exact: true }),
    ).toBeVisible();
    await expect(main.getByRole('img', { name: agentNames })).toHaveCount(0);
    await expect(main.getByText(agentNames)).toHaveCount(0);
    await page.goBack();
  }
});

test('public static HTML exposes all entries and downloadable raw text without JavaScript', async ({
  browser,
  request,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    const listing = await request.get('/catalog.json');
    expect(listing.headers()['content-type']).toMatch(/application\/json/);
    expect(listing.headers()['x-robots-tag']).toMatch(/noindex/i);
    const { prompts } = (await listing.json()) as {
      prompts: {
        url: string;
        rawUrl: string;
        title: string;
        fields: FieldDefinition[];
        skills?: { name: string; when: string; includeInPrompt?: boolean }[];
      }[];
    };
    expect(prompts.length).toBeGreaterThan(0);
    const response = await page.goto('/catalogue/');
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toMatch(/noindex/i);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/,
    );
    await expect(
      page.getByRole('heading', { name: 'Catalogue de prompts' }),
    ).toBeVisible();
    await expect(visiblePromptLinks(page)).toHaveCount(prompts.length);
    const links = await visiblePromptLinks(page).evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.getAttribute('href')),
    );
    expect(new Set(links)).toEqual(
      new Set(prompts.map((prompt) => prompt.url)),
    );
    for (const prompt of prompts) {
      const detail = await page.goto(prompt.url);
      expect(detail?.status()).toBe(200);
      expect(detail?.headers()['content-type']).toMatch(/text\/html/);
      expect(detail?.headers()['x-robots-tag']).toMatch(/noindex/i);
      await expect(
        page.getByRole('heading', { name: prompt.title, exact: true }),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        /noindex/,
      );
      const raw = await request.get(prompt.rawUrl);
      expect(raw.status()).toBe(200);
      expect(raw.headers()['content-type']).toMatch(/text\/plain/);
      expect(raw.headers()['x-robots-tag']).toMatch(/noindex/i);
      const body = await raw.text();
      expect(body.trim().length).toBeGreaterThan(0);
      const rules = Object.fromEntries(
        prompt.fields.map(({ name, ...metadata }) => [name, metadata]),
      );
      const expected = renderTemplate(parseTemplate(body, rules), {}).text;
      const prepared = await preview(page).textContent();
      const includedSkills = prompt.skills?.filter(
        ({ includeInPrompt }) => includeInPrompt !== false,
      );
      if (includedSkills?.length) {
        expect(prepared?.endsWith(expected)).toBe(true);
        const instructions = prepared?.slice(0, -expected.length);
        for (const { name, when } of includedSkills)
          expect(instructions).toContain(`- ${name} — ${when}`);
      } else {
        expect(prepared).toBe(expected);
      }
    }
    for (const url of [
      '/prompts/unknown-entry/',
      '/prompts/unknown-entry/prompt.txt',
      '/unknown.json',
    ]) {
      expect((await request.get(url)).status()).toBe(404);
    }
  } finally {
    await context.close();
  }
});

test('search matches accented body text, combines independent filters, and recovers from no results', async ({
  page,
}) => {
  await page.goto('/catalogue/');
  const all = await visiblePromptLinks(page).count();
  const query = searchBox(page);
  const title = page.locator('#results-title');
  const category = page.getByRole('button', { name: /Développement/ });
  await category.click();
  await expect(title).toHaveText('Développement');
  await page
    .getByRole('button', { name: 'Tous les prompts', exact: true })
    .click();
  await query.fill('DEMONTRERAIT');
  await expect.soft(title).toHaveText('Résultats de recherche');
  await expect(visiblePromptLinks(page)).toHaveCount(1);
  await expect(visiblePromptLinks(page)).toHaveAttribute('href', reviewUrl);
  await category.click();
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  await expect(visiblePromptLinks(page)).toHaveCount(1);
  const url = new URL(page.url());
  expect(url.searchParams.has('q')).toBe(false);
  expect(url.searchParams.get('category')).toBe('developpement');
  await page.reload();
  await expect(query).toHaveValue('DEMONTRERAIT');
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Rédaction/ }).click();
  await expect(visiblePromptLinks(page)).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Rechercher dans toutes les catégories' })
    .press('Enter');
  await expect(query).toBeFocused();
  await expect(query).toHaveValue('DEMONTRERAIT');
  await expect(visiblePromptLinks(page)).toHaveAttribute('href', reviewUrl);
  await category.click();
  await query.fill('productions contrastees');
  await expect(visiblePromptLinks(page)).toHaveCount(0);
  const reset = page.getByRole('button', {
    name: 'Effacer les filtres',
    exact: true,
  });
  await expect(reset).toHaveCount(1);
  await reset.click();
  await expect(query).toHaveValue('');
  await expect(visiblePromptLinks(page)).toHaveCount(all);
  await query.fill('PRODUCTIONS CONTRASTEES');
  await expect(visiblePromptLinks(page)).toHaveCount(1);
  await expect(visiblePromptLinks(page)).toHaveAttribute('href', lessonUrl);
});

test('tablet browsing keeps entries in reading order and category remains usable on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 850, height: 768 });
  await page.goto('/catalogue/');
  const category = page.getByRole('combobox', {
    name: 'Catégorie',
    exact: true,
  });
  await expect(category).toBeVisible();
  const cards = page.getByRole('article');
  const first = (await cards.nth(0).boundingBox())!;
  const second = (await cards.nth(1).boundingBox())!;
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1);

  await page.setViewportSize({ width: 320, height: 700 });
  await category.selectOption({ label: 'Rédaction' });
  await expect(cards).toHaveCount(1);
  await expect(cards.getByRole('link')).toHaveText('Clarifier un message');
  await expect(category).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test('both the return link and browser Back restore catalogue filters and scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 500 });
  await page.goto('/catalogue/?category=developpement');
  const category = page.getByRole('combobox', { name: 'Catégorie' });
  await expect(category).toHaveValue('developpement');
  const query = searchBox(page);
  await query.fill('projet');
  const card = page.locator('[data-entry]:visible').last();
  for (const returnMethod of ['link', 'back'] as const) {
    await card.scrollIntoViewIfNeeded();
    const position = await page.evaluate(() => window.scrollY);
    expect(position).toBeGreaterThan(100);
    await card.getByRole('link').click();
    const back = page.locator('[data-catalog-return]');
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute('href', /\/\?category=developpement$/);
    if (returnMethod === 'link') {
      await page.reload();
      await expect(back).toHaveAttribute('href', /\/\?category=developpement$/);
      await back.click();
    } else {
      await page.goBack();
    }
    await expect(category).toHaveValue('developpement');
    await expect(query).toHaveValue('projet');
    await expect
      .poll(() =>
        page.evaluate(
          (position) => Math.abs(window.scrollY - position),
          position,
        ),
      )
      .toBeLessThan(8);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.reload();
  await waitForFontLayout(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  await expect(query).toHaveValue('');
  await expect(query).toBeFocused();
  await page.reload();
  await expect(query).toHaveValue('');
  await expect(page).toHaveURL('/catalogue/');
  await page.goForward();
  await page.getByRole('link', { name: 'Retour au catalogue' }).click();
  await expect(category).toHaveValue('developpement');
  await expect(query).toHaveValue('');
});

test('keeps a reader’s new scroll position when fonts finish loading after browser Back', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 500 });
  await page.goto('/catalogue/');
  const card = page.locator('[data-entry]:visible').last();
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('link').click();

  const releaseFonts = Promise.withResolvers<void>();
  await page.route('**/*.woff2', async (route) => {
    await releaseFonts.promise;
    await route.continue();
  });
  try {
    await Promise.all([
      page.waitForRequest((request) => request.resourceType() === 'font'),
      page.goBack({ waitUntil: 'domcontentloaded' }),
    ]);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(100);
    const height = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    await page.mouse.wheel(0, -height);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  } finally {
    releaseFonts.resolve();
  }
  await waitForFontLayout(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.reload();
  await waitForFontLayout(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('keyboard copying accepts incomplete prompts and preserves the exact completed text', async ({
  page,
  request,
}) => {
  await simulateClipboard(page);
  await page.goto(reviewUrl);
  await tabTo(page, copy(page));
  await page.keyboard.press('Enter');
  const objective = page.getByLabel('Attendus (facultatif)', { exact: true });
  const diff = page.getByLabel('Changements à relire', { exact: true });
  const incomplete = await preview(page).textContent();
  expect(await page.evaluate(() => window.clipboardWrites)).toEqual([
    incomplete,
  ]);
  await diff.focus();
  await page.keyboard.insertText('- section A\n+ section B\n  + retour');
  await tabTo(page, objective);
  await page.keyboard.insertText(
    '  Une sortie <b>exacte</b> et {{review_scope}}  ',
  );
  await expect(objective).not.toHaveAttribute('aria-invalid', 'true');
  const values = {
    expected_behavior: '\n\n### Attendus\n\n' + (await objective.inputValue()),
    review_scope: await diff.inputValue(),
    review_mode: '',
    sources: '',
    run_checks: '',
  };
  const source = await (await request.get(reviewUrl + 'prompt.txt')).text();
  const expected = source.replace(
    /{{(expected_behavior|review_scope|review_mode|sources|run_checks)}}/g,
    (_, name: keyof typeof values) => values[name],
  );
  expect(await preview(page).textContent()).toBe(expected);
  await expect(preview(page).locator('b,mark')).toHaveCount(0);
  await tabTo(page, copy(page));
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-copy-status]')).toHaveText('Prompt copié.');
  expect(await page.evaluate(() => window.clipboardWrites)).toEqual([
    incomplete,
    expected,
  ]);
  expect(new URL(page.url()).search).toBe('');
  expect(await (await request.get(reviewUrl + 'prompt.txt')).text()).toBe(
    source,
  );
});

test('a lesson draft survives a reload, another prompt, and a reversible reset', async ({
  page,
}) => {
  await page.goto(lessonUrl);
  const duration = page.getByLabel('Durée de la séance', { exact: true });
  const group = page.getByLabel('Public et acquis', { exact: true });
  await duration.selectOption('45 minutes');
  await group.fill('Élèves de seconde');
  await page.reload();
  await expect(duration).toHaveValue('45 minutes');
  await expect(group).toHaveValue('Élèves de seconde');
  await page.goto(reviewUrl);
  await expect(
    page.getByLabel('Attendus (facultatif)', { exact: true }),
  ).toHaveValue('');
  await page.goto(lessonUrl);
  await expect(group).toHaveValue('Élèves de seconde');
  await page.locator('[data-reset]').click();
  await expect(duration).toHaveValue('');
  await expect(group).toHaveValue('');
  await page.locator('[data-undo]').click();
  await expect(duration).toHaveValue('45 minutes');
  await expect(group).toHaveValue('Élèves de seconde');
});

test('a refused draft deletion keeps undo and lets the reader retry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/prompts/clarifier-un-message/');
  const message = page.getByLabel('Message à retravailler');
  const reset = page.getByRole('button', { name: 'Effacer les réponses' });
  const undo = page.getByRole('button', { name: 'Annuler l’effacement' });
  const status = page.locator('[data-draft-status]');
  const sample = 'La réunion fictive aura lieu jeudi.';
  const draftKey = 'prompt-library:draft:test-clarify-message';
  const stored = () =>
    page.evaluate((key) => sessionStorage.getItem(key), draftKey);
  await message.fill(sample);
  await page.reload();
  await expect(message).toHaveValue(sample);
  await page.evaluate((draftKey) => {
    const { setItem, removeItem } = Storage.prototype;
    const denyOnce = (storage: Storage, key: string) => {
      if (storage === sessionStorage && key === draftKey) {
        Object.assign(Storage.prototype, { setItem, removeItem });
        throw new DOMException('Storage unavailable', 'SecurityError');
      }
    };
    Storage.prototype.setItem = function (key, value) {
      denyOnce(this, key);
      setItem.call(this, key, value);
    };
    Storage.prototype.removeItem = function (key) {
      denyOnce(this, key);
      removeItem.call(this, key);
    };
  }, draftKey);

  await tabTo(page, reset);
  await page.keyboard.press('Enter');
  await expect(message).toHaveValue('');
  expect(await stored()).toContain(sample);
  await expect(status).toContainText('réapparaître');
  await expect(undo).toBeFocused();
  await expect(reset).toBeEnabled();
  await reset.press('Enter');
  await expect(page.getByText(/brouillon supprimé/i)).toBeInViewport();
  expect(await stored()).toBeNull();
  await expect(undo).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(message).toHaveValue(sample);
  await expect(reset).toBeFocused();
  await page.reload();
  await expect(message).toHaveValue(sample);
  await reset.click();
  await page.reload();
  await expect(message).toHaveValue('');
  expect(await stored()).toBeNull();
});

test('a denied clipboard leaves the whole prompt selectable for manual copying', async ({
  page,
  request,
}) => {
  await simulateClipboard(page, true);
  await page.goto(entryWithoutFields);
  await expect(page.locator('[data-field]')).toHaveCount(0);
  await copy(page).click();
  await expect(page.locator('[data-copy-status]')).toContainText(
    'Copie automatique indisponible',
  );
  await page.locator('[data-select-preview]').click();
  const raw = await (
    await request.get(entryWithoutFields + 'prompt.txt')
  ).text();
  expect(
    await page.evaluate(() => getSelection()?.getRangeAt(0).toString()),
  ).toBe(raw);
  await page.evaluate(() => {
    document.addEventListener(
      'copy',
      (event) => {
        window.clipboardWrites.push(
          event.clipboardData?.getData('text/plain') ?? '',
        );
      },
      { once: true },
    );
  });
  await page.keyboard.press('ControlOrMeta+c');
  expect(await page.evaluate(() => window.clipboardWrites)).toEqual([raw]);
});

test('a long desktop preview scrolls with the keyboard and still copies the entire prompt', async ({
  page,
}) => {
  await simulateClipboard(page);
  await page.goto(reviewUrl);
  const preview = page.locator('[data-preview]');
  await page.getByRole('button', { name: 'Modifier le texte' }).focus();
  await page.keyboard.press('Tab');
  await expect(preview).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect
    .poll(() => preview.evaluate((node) => node.scrollTop))
    .toBeGreaterThan(0);
  const fullPrompt = await preview.textContent();
  await copy(page).click();
  expect(await page.evaluate(() => window.clipboardWrites)).toEqual([
    fullPrompt,
  ]);
});

test('unavailable storage does not interrupt editing or copying on the current page', async ({
  page,
}) => {
  await simulateClipboard(page);
  await page.addInitScript(() => {
    for (const name of ['sessionStorage', 'localStorage']) {
      Object.defineProperty(window, name, {
        get: () => {
          throw new DOMException('Unavailable', 'SecurityError');
        },
      });
    }
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(reviewUrl);
  await page
    .getByLabel('Attendus (facultatif)', { exact: true })
    .fill('Sortie précise');
  await page.getByLabel('Changements à relire', { exact: true }).fill('A\nB');
  await copy(page).click();
  await expect(page.locator('[data-copy-status]')).toHaveText('Prompt copié.');
  expect(await page.evaluate(() => window.clipboardWrites.length)).toBe(1);
  expect(errors).toEqual([]);
});

test('the appearance switch stays usable with enlarged text and forced colors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/catalogue/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await expect(appearance(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Système' })).toHaveCount(0);
  for (const [colorScheme, forcedColors] of [
    ['light', 'none'],
    ['dark', 'none'],
    ['light', 'active'],
  ] as const) {
    await page.emulateMedia({ colorScheme, forcedColors });
    await expect(appearance(page)).toBeChecked({
      checked: colorScheme === 'dark',
    });
    await appearance(page).press('Space');
    await expect(appearance(page)).toBeFocused();
    await expect(appearance(page)).toBeChecked({
      checked: colorScheme !== 'dark',
    });
    await expect(page.locator('.theme-swap')).toHaveCSS(
      'outline-style',
      'solid',
    );
    await page.keyboard.press('Tab');
    await expect(searchBox(page)).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
});

test('system appearance reacts until the reader chooses a theme that survives navigation', async ({
  page,
}) => {
  const renderedColor = () =>
    page.locator('h1').evaluate((node) => getComputedStyle(node).color);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/catalogue/');
  await expect(appearance(page)).not.toBeChecked();
  const light = await renderedColor();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(renderedColor).not.toBe(light);
  await expect(appearance(page)).toBeChecked();
  await appearance(page).press('Space');
  await expect.poll(renderedColor).toBe(light);
  await page.goto(reviewUrl);
  await expect(appearance(page)).not.toBeChecked();
  await expect.poll(renderedColor).toBe(light);
  await page.emulateMedia({ colorScheme: 'light' });
  await appearance(page).press('Space');
  await expect.poll(renderedColor).not.toBe(light);
  await expect(appearance(page)).toBeChecked();
});

test('the keyboard skip link stays inside the viewport with enlarged text', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/catalogue/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Aller au contenu' });
  await expect(skipLink).toBeFocused();
  const focusBounds = await skipLink.evaluate((link) => {
    const rect = link.getBoundingClientRect();
    const style = getComputedStyle(link);
    const outline =
      parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    return {
      left: rect.left - outline,
      right: innerWidth - rect.right - outline,
    };
  });
  expect(focusBounds.left).toBeGreaterThanOrEqual(0);
  expect(focusBounds.right).toBeGreaterThanOrEqual(0);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

for (const theme of ['light', 'dark'] as const) {
  test(`catalogue, preparation and workshop reflow and pass automated accessibility checks in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    for (const path of ['/catalogue/', lessonUrl, '/atelier/']) {
      await page.setViewportSize({ width: 1280, height: 820 });
      await page.goto(path);
      if (path === lessonUrl) await copy(page).click();
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect
        .soft(
          audit.violations.map((issue) => ({
            id: issue.id,
            targets: issue.nodes.map((node) => node.target),
          })),
          `Accessibility of ${path} in ${theme} mode`,
        )
        .toEqual([]);
      await page.setViewportSize({ width: 320, height: 700 });
      if (path === lessonUrl) {
        await page
          .getByLabel('Public et acquis', { exact: true })
          .fill('É'.repeat(250) + '\n'.repeat(4));
        await expect(copy(page)).toBeVisible();
      }
      const overflow = () =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
      await expect.poll(overflow).toBeLessThanOrEqual(1);
      await page.addStyleTag({
        content: 'html { font-size: 200% !important; }',
      });
      if (path === lessonUrl)
        await page.getByRole('button', { name: 'Modifier le texte' }).click();
      await expect.poll(overflow).toBeLessThanOrEqual(1);
      if (
        path === '/atelier/' &&
        (await page.evaluate(() => CSS.supports('appearance', 'base-select')))
      ) {
        const category = page.getByRole('combobox', { name: 'Catégorie' });
        await category.selectOption({ label: 'Recherche et analyse' });
        await expect
          .poll(() =>
            category.evaluate((field) => field.scrollWidth - field.clientWidth),
          )
          .toBeLessThanOrEqual(1);
      }
      if (path === '/catalogue/') {
        const titleLines = await page
          .getByRole('heading', { name: 'Catalogue de prompts' })
          .evaluate((heading) => {
            const word = document.createRange();
            word.setStart(heading.firstChild!, 0);
            word.setEnd(heading.firstChild!, 'Catalogue'.length);
            return word.getClientRects().length;
          });
        expect(titleLines, 'The word Catalogue fits on one line').toBe(1);
      }
      await page.setViewportSize({ width: 640, height: 700 });
      await expect.poll(overflow).toBeLessThanOrEqual(1);
    }
  });
}
