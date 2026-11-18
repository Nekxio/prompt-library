import { expect, test, type Page } from '@playwright/test';

type Theme = 'light' | 'dark';

const readPalette = (page: Page, nestedThemes: Theme[] = []) =>
  page.evaluate((themes) => {
    const fixture = document.createElement('div');
    document.body.append(fixture);
    let scope = fixture;
    for (const theme of themes) {
      const section = document.createElement('div');
      section.dataset.theme = theme;
      scope.append(section);
      scope = section;
    }
    const swatch = document.createElement('span');
    scope.append(swatch);
    const styles = getComputedStyle(scope);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const readColor = (role: string) => {
      const property = `--color-${role}`;
      if (!styles.getPropertyValue(property).trim()) return null;
      swatch.style.color = `var(${property})`;
      // Read sRGB channels for both hex and OKLCH theme colors.
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(swatch).color;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
    };
    const pairs = [
      'base-100',
      'base-200',
      'base-300',
      'primary',
      'secondary',
      'accent',
      'neutral',
      'info',
      'success',
      'warning',
      'error',
    ].map((role) => ({
      role,
      surface: readColor(role),
      content: readColor(
        role.startsWith('base-') ? 'base-content' : `${role}-content`,
      ),
    }));
    const scheme = styles.colorScheme;
    fixture.remove();
    return { scheme, pairs };
  }, nestedThemes);

const luminance = (rgb: number[]) => {
  const [red, green, blue] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
};

test('all daisyUI semantic surfaces have readable content in each system theme', async ({
  page,
}) => {
  await page.goto('/catalogue/');
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    const { scheme, pairs } = await readPalette(page);
    for (const { role, surface, content } of pairs) {
      if (!surface || !content) {
        throw new Error(
          `Missing ${theme} color for ${role} ${!surface ? 'surface' : 'content'}.`,
        );
      }
      const foreground = luminance(content);
      const background = luminance(surface);
      const ratio =
        (Math.max(foreground, background) + 0.05) /
        (Math.min(foreground, background) + 0.05);
      expect(ratio, `${theme} text on ${role}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(scheme).toBe(theme);
  }
});

test('explicit and nested daisyUI themes use the same palette as the matching system preference', async ({
  page,
}) => {
  await page.goto('/catalogue/');
  const appearance = page.getByRole('switch', { name: 'Mode sombre' });
  await page.emulateMedia({ colorScheme: 'light' });
  const light = await readPalette(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await readPalette(page);
  expect(light.pairs).not.toEqual(dark.pairs);

  await expect(appearance).toBeChecked();
  await appearance.press('Space');
  expect((await readPalette(page)).pairs).toEqual(light.pairs);
  expect((await readPalette(page, ['dark'])).pairs).toEqual(dark.pairs);
  expect((await readPalette(page, ['dark', 'light'])).pairs).toEqual(
    light.pairs,
  );

  await page.emulateMedia({ colorScheme: 'light' });
  await appearance.press('Space');
  expect((await readPalette(page)).pairs).toEqual(dark.pairs);
  expect((await readPalette(page, ['light'])).pairs).toEqual(light.pairs);
  await appearance.press('Space');
  expect((await readPalette(page)).pairs).toEqual(light.pairs);
});
