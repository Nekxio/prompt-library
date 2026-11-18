import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext } from '@playwright/test';

const legalPages = [
  { path: '/mentions-legales/', title: 'Mentions légales' },
  { path: '/confidentialite/', title: 'Politique de confidentialité' },
];
const missingPage = '/prompts/unknown-entry/';

const cataloguePages = async (request: APIRequestContext) => {
  const response = await request.get('/catalog.json');
  expect(response.ok()).toBe(true);
  const { prompts } = (await response.json()) as {
    prompts: { url: string }[];
  };
  return [
    '/',
    '/catalogue/',
    '/atelier/',
    ...prompts.map(({ url }) => url),
    missingPage,
  ];
};

test('external links open in another tab without referral or tracking attributes', async ({
  page,
  request,
  context,
}) => {
  const paths = [
    ...(await cataloguePages(request)),
    ...legalPages.map(({ path }) => path),
  ];
  for (const path of paths) {
    await page.goto(path);
    const links = await page.locator('a[href]').evaluateAll((elements) =>
      elements.map((element) => ({
        href: (element as HTMLAnchorElement).href,
        target: element.getAttribute('target'),
        rel: [...(element as HTMLAnchorElement).relList],
        ping: element.getAttribute('ping'),
      })),
    );
    for (const { href, target, rel, ping } of links) {
      const destination = new URL(href);
      if (
        !['http:', 'https:'].includes(destination.protocol) ||
        destination.origin === new URL(page.url()).origin
      ) {
        expect(target, href).not.toBe('_blank');
        continue;
      }
      expect(target, href).toBe('_blank');
      expect(rel, href).toEqual(
        expect.arrayContaining(['nofollow', 'noopener', 'noreferrer']),
      );
      expect(ping, href).toBeNull();
    }
  }

  const complaintUrl = 'https://www.cnil.fr/fr/adresser-une-plainte';
  await context.route(complaintUrl, async (route) => {
    expect((await route.request().allHeaders()).referer).toBeUndefined();
    await route.fulfill({ body: 'External destination' });
  });
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page
      .getByRole('link', { name: 'adresser une réclamation à la CNIL' })
      .press('Enter'),
  ]);
  await expect(popup).toHaveURL(complaintUrl);
  expect(await popup.evaluate(() => window.opener === null)).toBe(true);
  await popup.close();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every HTML page links to the legal notices, privacy policy and contact', async ({
    page,
    request,
  }) => {
    const paths = [
      ...(await cataloguePages(request)),
      ...legalPages.map(({ path }) => path),
    ];
    for (const path of paths) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(path === missingPage ? 404 : 200);
      const footer = page.getByRole('contentinfo');
      for (const legal of legalPages) {
        await expect(
          footer.getByRole('link', { name: legal.title, exact: true }),
        ).toHaveAttribute('href', legal.path);
      }
      await expect(
        footer.getByRole('link', { name: 'Contact' }),
      ).toHaveAttribute('href', '/confidentialite/#contact');
    }

    await page
      .getByRole('link', { name: 'Mentions légales', exact: true })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Mentions légales',
    );
    await expect(page.getByRole('main')).toContainText(
      'licences des ressources distribuées avec le catalogue',
    );
    const noticesLink = page.getByRole('link', {
      name: 'Licences des ressources',
    });
    const notices = await request.get(
      (await noticesLink.getAttribute('href'))!,
    );
    expect(notices.ok()).toBe(true);
    expect(await notices.text()).toContain('SIL OPEN FONT LICENSE');

    await page.getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL(/\/confidentialite\/#contact$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Politique de confidentialité',
    );
    await expect(page.getByRole('main')).toContainText(
      'rubrique Contact et exercice des droits',
    );
    await expect(
      page.getByRole('heading', { name: 'Contact et exercice des droits' }),
    ).toBeVisible();
  });
});

test('search terms and prompt answers stay in the current tab', async ({
  page,
  context,
}) => {
  const words = 'reformuler un mail';
  const draft = 'Draft entered only in the browser';
  const requestsContainingText: string[] = [];
  page.on('request', (request) => {
    const sent = [
      request.url(),
      request.headers().referer ?? '',
      request.postData() ?? '',
    ].map((value) => decodeURIComponent(value.replaceAll('+', ' ')));
    if (sent.some((value) => value.includes(words) || value.includes(draft))) {
      requestsContainingText.push(request.url());
    }
  });
  await page.goto('/catalogue/');
  const search = page.getByRole('searchbox', { name: 'Rechercher un prompt' });
  await expect(
    page.getByText('Vos mots de recherche restent dans cet onglet.'),
  ).toHaveCount(0);
  await search.fill(words);
  await expect(page).toHaveURL('/catalogue/');
  await page.reload();
  await expect(search).toHaveValue(words);

  const otherTab = await context.newPage();
  await otherTab.goto(page.url());
  await expect(otherTab.getByRole('searchbox')).toHaveValue('');
  await otherTab.close();

  await page.getByRole('link', { name: 'Clarifier un message' }).click();
  await expect(
    page.getByRole('group', { name: 'Champs à remplir' }),
  ).toHaveAccessibleDescription(/restent dans cet onglet/);
  await expect(page.locator('#draft-privacy')).toContainText(
    'restent dans cet onglet. Politique de confidentialité',
  );
  const input = page.getByLabel('Message à retravailler');
  await input.fill(draft);
  await page.reload();
  await expect(input).toHaveValue(draft);
  await expect(
    page
      .getByRole('main')
      .getByRole('link', { name: 'Politique de confidentialité' }),
  ).toHaveAttribute('href', '/confidentialite/#stockage-local');
  await page.getByRole('link', { name: 'Retour au catalogue' }).click();
  await expect(search).toHaveValue(words);
  expect(requestsContainingText).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`public pages support focused keyboard navigation, contrast and reflow in ${colorScheme} mode`, async ({
    page,
    request,
    baseURL,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const origin = new URL(baseURL!).origin;
    const externalRequests = new Set<string>();
    page.on('request', (request) => {
      const requestOrigin = new URL(request.url()).origin;
      if (requestOrigin !== origin) externalRequests.add(requestOrigin);
    });
    const paths = [
      ...(await cataloguePages(request)),
      ...legalPages.map(({ path }) => path),
    ];
    for (const path of paths) {
      await test.step(path, async () => {
        await page.setViewportSize({ width: 1280, height: 820 });
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
        const main = page.getByRole('main');
        await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);

        const skipLink = page.getByRole('link', { name: 'Aller au contenu' });
        await page.keyboard.press('Tab');
        await expect(skipLink).toBeFocused();
        await expect(skipLink).toBeInViewport();
        expect(
          await skipLink.evaluate((link) => link.matches(':focus-visible')),
        ).toBe(true);
        await page.keyboard.press('Enter');
        await expect(main).toBeFocused();

        const audit = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect
          .soft(
            audit.violations.map(({ id, nodes }) => ({
              id,
              targets: nodes.map(({ target }) => target),
            })),
          )
          .toEqual([]);

        const overflow = () =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          );
        await page.setViewportSize({ width: 320, height: 700 });
        await expect.poll(overflow).toBeLessThanOrEqual(1);
        await page.addStyleTag({
          content: 'html { font-size: 200% !important; }',
        });
        await expect.poll(overflow).toBeLessThanOrEqual(1);
      });
    }
    expect([...externalRequests]).toEqual([]);
  });
}

test('published pages identify their canonical share URL and image without a search query', async ({
  page,
  request,
}) => {
  const origin = 'https://prompts.leohilaire.com';
  const pages = [
    ...(await cataloguePages(request)),
    ...legalPages.map(({ path }) => path),
  ];
  const descriptions = new Set<string>();
  for (const path of pages) {
    await page.goto(path + '?q=private');
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute('content');
    expect(description?.trim()).toBeTruthy();
    descriptions.add(description!);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      await page.title(),
    );
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute('content', description!);
    if (path === missingPage) continue;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      origin + path,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      origin + path,
    );
  }
  expect(descriptions.size).toBe(pages.length);
  const social = new URL(
    (await page.locator('meta[property="og:image"]').getAttribute('content'))!,
  );
  expect(social.origin).toBe(origin);
  const raster = await request.get(social.pathname);
  expect(raster.headers()['content-type']).toContain('image/png');
  const png = await raster.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  for (const icon of await page
    .locator('link[rel~="icon"],link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')!))) {
    expect((await request.get(icon)).headers()['content-type']).toMatch(
      /^image\//,
    );
  }
});

test('sets framing and referrer policies on published and missing pages', async ({
  request,
}) => {
  for (const [path, status] of [
    ['/', 200],
    ['/prompts/clarifier-un-message/', 200],
    [missingPage, 404],
    ['/unknown-page/', 404],
  ] as const) {
    for (const method of ['GET', 'HEAD']) {
      const response = await request.fetch(path, { method });
      const route = `${method} ${path}`;
      expect(response.status(), route).toBe(status);
      const headers = response.headers();
      const directives = headers['content-security-policy']
        ?.split(';')
        .map((part) => part.trim());
      expect(directives, route).toContain("frame-ancestors 'none'");
      expect(headers['referrer-policy'], route).toBe('same-origin');
      expect(headers['x-content-type-options'], route).toBe('nosniff');
      expect(headers['x-robots-tag'], route).toBe('noindex');
    }
  }
});
