import { expect, test } from '@playwright/test';

const lessonUrl = '/prompts/construire-une-seance/';

test.describe('published prompt guidance without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('skills and model recommendations appear before the fields', async ({
    page,
  }) => {
    await page.goto(lessonUrl);
    const skills = page.getByRole('region', { name: 'Skills utiles' });
    const models = page.getByRole('region', { name: 'Modèles conseillés' });

    await expect(skills).not.toContainText(
      'Pour décliner une activité selon les acquis du groupe.',
    );
    await expect(skills).toContainText('varier-activites-test');
    await expect(skills.getByRole('listitem')).toHaveCount(6);
    await expect(skills.getByRole('link')).toHaveCount(4);
    await expect(skills.getByRole('button')).toHaveCount(0);
    await expect(
      skills.getByRole('link', { name: 'Voir plan-seance-test sur skills.sh' }),
    ).toHaveAttribute(
      'href',
      'https://skills.sh/example/education/plan-seance-test',
    );
    await expect(
      skills.getByRole('link', {
        name: 'Voir relire-les-consignes-test sur GitHub',
      }),
    ).toHaveAttribute(
      'href',
      'https://github.com/example/education/blob/main/skills/relire-les-consignes-test/SKILL.md',
    );
    await expect(models).toContainText(/GPT Test.*Effort Medium/);
    await expect(models).toContainText(/Claude Test.*Effort High/);
    await expect(page.locator('[data-preview]')).toContainText(
      'plan-seance-test — Pour décliner une activité selon les acquis du groupe.',
    );
    await expect(
      page.locator('[data-preview] .markdown-skill').first(),
    ).toHaveText('plan-seance-test');

    const headings = await page.locator('main :is(h1, h2)').allTextContents();
    expect(headings.slice(0, 4).map((heading) => heading.trim())).toEqual([
      'Construire une séance',
      'Skills utiles',
      'Modèles conseillés',
      'Champs à remplir',
    ]);
  });

  test('a single model is visible and empty groups are omitted', async ({
    page,
  }) => {
    await page.goto('/prompts/relire-avant-envoi/');
    const models = page.getByRole('region', { name: 'Modèles conseillés' });
    await expect(models).toContainText(/Claude Relecture Test.*Effort Low/);
    await expect(models).not.toContainText('GPT');
    await expect(
      page.getByRole('heading', { name: 'Skills utiles' }),
    ).toHaveCount(0);

    await page.goto('/prompts/clarifier-un-message/');
    await expect(
      page.getByRole('heading', { name: /Skills utiles|Modèles conseillés/ }),
    ).toHaveCount(0);
  });
});

test('copies a single installation command from an icon and confirms it in a toast', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let clipboardText = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          clipboardText = text;
        },
        readText: async () => clipboardText,
      },
    });
  });
  await page.goto(lessonUrl);
  const skills = page.getByRole('region', { name: 'Skills utiles' });
  await expect(skills.getByRole('button')).toHaveCount(3);
  const copy = skills.getByRole('button', {
    name: 'Copier la commande pour plan-seance-test',
  });
  await expect(copy).toHaveText('');
  expect(await copy.boundingBox()).toMatchObject({ width: 24, height: 24 });
  expect(
    await copy.evaluate((button) => {
      const { left, top, width, height } = button.getBoundingClientRect();
      return [-10, width + 9].every(
        (offset) =>
          document.elementFromPoint(left + offset, top + height / 2) === button,
      );
    }),
  ).toBe(true);
  await copy.press('Enter');
  await expect(copy).toBeFocused();
  await expect(page.getByText('Commande d’installation copiée.')).toBeVisible();
  await expect(
    skills.getByRole('button', {
      name: 'Copier la commande pour anticiper-le-bilan-test',
    }),
  ).toBeEnabled();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'npx skills add https://github.com/example/education --skill plan-seance-test',
  );
});

test('offers selectable installation text when the clipboard is blocked', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto(lessonUrl);
  const row = page
    .getByRole('listitem')
    .filter({ hasText: 'relire-les-consignes-test' });
  await row.getByRole('button', { name: /Copier la commande/ }).click();
  await expect(row.getByRole('status')).toContainText(
    'Sélectionnez la commande',
  );
  await expect(row.locator('code')).toBeVisible();
  await expect(row.locator('code')).toHaveText(
    'npx skills add https://github.com/example/education/tree/main/skills/relire-les-consignes-test --skill relire-les-consignes-test',
  );
});

test('copying and retouching include the skills and the filled template', async ({
  page,
  request,
}) => {
  await page.addInitScript(() => {
    let clipboardText = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          clipboardText = text;
        },
        readText: async () => clipboardText,
      },
    });
  });
  await page.goto(lessonUrl);
  await page.getByLabel('Public et acquis', { exact: true }).fill('Élèves');
  await page
    .getByLabel('Durée de la séance', { exact: true })
    .selectOption('45 minutes');
  const preview = await page.locator('[data-preview]').textContent();

  await page.getByRole('button', { name: 'Copier le prompt' }).click();
  await expect(page.locator('[data-copy-status]')).toHaveText('Prompt copié.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(preview);
  expect(copied).toContain('Utilise les skills suivants');
  expect(copied).toContain('utilise un équivalent disponible');
  expect(copied).toContain(
    'plan-seance-test — Pour décliner une activité selon les acquis du groupe.',
  );
  expect(copied).toContain(
    'varier-activites-test — Pour proposer des variantes à partir des mêmes productions.',
  );

  const raw = await (await request.get(lessonUrl + 'prompt.txt')).text();
  expect(raw).not.toContain('plan-seance-test');
  expect(
    copied.endsWith(
      raw.replace('{{public}}', 'Élèves').replace('{{duree}}', '45 minutes'),
    ),
  ).toBe(true);

  await page.locator('[data-retouch]').click();
  await expect(page.locator('[data-retouch-text]')).toHaveValue(copied);
});

test('the public catalogue includes available guidance', async ({
  request,
}) => {
  const response = await request.get('/catalog.json');
  expect(response.ok()).toBe(true);
  const { prompts } = (await response.json()) as {
    prompts: { slug: string }[];
  };
  const promptBySlug = (slug: string) =>
    prompts.find((prompt) => prompt.slug === slug);

  expect(promptBySlug('construire-une-seance')).toMatchObject({
    skills: expect.arrayContaining([
      {
        name: 'plan-seance-test',
        when: 'Pour décliner une activité selon les acquis du groupe.',
        url: 'https://skills.sh/example/education/plan-seance-test',
      },
      {
        name: 'varier-activites-test',
        when: 'Pour proposer des variantes à partir des mêmes productions.',
      },
    ]),
    recommendedModels: {
      gpt: { model: 'GPT Test', effort: 'Medium' },
      claude: { model: 'Claude Test', effort: 'High' },
    },
  });
  const partial = promptBySlug('relire-avant-envoi');
  expect(partial).toHaveProperty('recommendedModels', {
    claude: { model: 'Claude Relecture Test', effort: 'Low' },
  });
  expect(partial).not.toHaveProperty('skills');

  const withoutGuidance = promptBySlug('clarifier-un-message');
  expect(withoutGuidance).toBeDefined();
  expect(withoutGuidance).not.toHaveProperty('skills');
  expect(withoutGuidance).not.toHaveProperty('recommendedModels');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`guidance reflows and keeps keyboard focus visible in ${colorScheme} appearance`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 860 });
    await page.goto(lessonUrl);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });

    const skillName = page
      .locator('[data-preview] .markdown-skill')
      .filter({ hasText: /^plan-seance-test$/ });
    const primaryColor = await page
      .locator('[data-copy]')
      .evaluate((button) => getComputedStyle(button).backgroundColor);
    await expect(skillName).toHaveCSS('color', primaryColor);

    const preparation = page.getByRole('navigation', {
      name: 'Préparer le prompt',
    });
    const fields = preparation.getByRole('link', { name: 'Aller aux champs' });
    await expect(fields).toBeInViewport();
    await fields.press('Enter');
    await expect(
      page.getByRole('heading', { name: 'Champs à remplir' }),
    ).toBeFocused();

    const favorite = page.getByRole('button', { name: 'Favori' });
    await favorite.focus();
    await page.keyboard.press('Tab');
    const guidance = page.locator('.guidance-disclosure summary');
    await expect(guidance).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    const skill = page.getByRole('link', {
      name: 'Voir plan-seance-test sur skills.sh',
    });
    await expect(skill).toBeFocused();
    await expect(skill).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('button', {
        name: 'Copier la commande pour plan-seance-test',
      }),
    ).toBeFocused();

    await page.getByLabel('Public et acquis', { exact: true }).fill('Élèves');
    await expect(skillName).toHaveCSS('color', primaryColor);

    const horizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(horizontalOverflow).toBeLessThanOrEqual(1);
  });
}

test('mobile preparation jumps lead directly to the first field and the copy action', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/prompts/cadrer-une-fonctionnalite/');
  const jumps = page.getByRole('navigation', { name: 'Préparer le prompt' });
  await jumps.getByRole('link', { name: 'Aller aux champs' }).press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('textarea[data-field]').first()).toBeFocused();
  await jumps.getByRole('link', { name: 'Aller à l’aperçu' }).press('Enter');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Copier le prompt' }),
  ).toBeFocused();
});
