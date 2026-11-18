import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const build = new URL('../dist/', import.meta.url);
const asset = (name: string) => new URL('../public/' + name, import.meta.url);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  await page.route('**/*', async (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (
      hostname !== 'catalogue.test' ||
      route.request().resourceType() === 'script'
    )
      return route.abort();
    const path = pathname === '/' ? 'index.html' : pathname.slice(1);
    return route.fulfill({ path: fileURLToPath(new URL(path, build)) });
  });
  await page.goto('http://catalogue.test/');
  await page.evaluate(() => {
    const brand = document.querySelector<HTMLElement>('.brand')!;
    const intro = document.querySelector<HTMLElement>('.catalog-intro')!;
    const heading = intro.querySelector('h1')!;
    const instruction = intro.querySelector('p')!;
    const card = document.createElement('main');
    card.className = 'share-card';
    const header = document.createElement('header');
    header.append(brand.cloneNode(true));
    const text = document.createElement('section');
    text.append(heading.cloneNode(true), instruction.cloneNode(true));
    const illustration = intro.querySelector('.catalog-art')!;
    card.append(header, text, illustration.cloneNode(true));
    document.body.replaceChildren(card);
  });
  await page.addStyleTag({
    content: `
    .share-card { display: grid; grid-template-columns: 1.25fr 1fr; align-content: start; align-items: center; gap: 48px 36px; padding: 54px 70px; background: var(--color-base-100); }
    .share-card header { grid-column: 1 / -1; border-bottom: 1px solid var(--field-border); padding-bottom: 28px; }
    .share-card .brand { gap: 14px; font-size: 30px; }
    .share-card .brand img { width: 42px; height: 42px; }
    .share-card h1 { font-size: 90px; }
    .share-card p { margin-top: 20px; color: var(--color-secondary); font-size: 28px; line-height: 1.4; }
    .share-card .catalog-art { width: 100%; }
  `,
  });
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.ready,
      ...Array.from(document.images, (image) => image.decode()),
    ]);
  });
  await page.screenshot({ path: fileURLToPath(asset('partage.png')) });

  const source = await readFile(asset('favicon.svg'), 'utf8');
  await page.goto('about:blank');
  await page.setContent(source);
  await page.addStyleTag({
    content: `
    html, body { margin: 0; background: transparent; }
    svg { display: block; }
    svg.touch { background: var(--brand); }
  `,
  });
  const icon = page.locator('svg');
  const frames: Buffer[] = [];
  for (const size of [16, 32, 48, 180, 192, 512]) {
    await icon.evaluate((element, dimension) => {
      element.setAttribute('width', String(dimension));
      element.setAttribute('height', String(dimension));
      element.classList.toggle('touch', dimension === 180);
    }, size);
    const png = await icon.screenshot({ omitBackground: true });
    if (size <= 48) frames.push(png);
    else
      await writeFile(
        asset(size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`),
        png,
      );
  }

  // ICO entries point to complete PNG frames by byte offset.
  const directory = Buffer.alloc(6 + 16 * frames.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(frames.length, 4);
  let offset = directory.length;
  frames.forEach((png, index) => {
    const entry = 6 + 16 * index;
    directory[entry] = png.readUInt32BE(16);
    directory[entry + 1] = png.readUInt32BE(20);
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  await writeFile(asset('favicon.ico'), Buffer.concat([directory, ...frames]));
} finally {
  await browser.close();
}
