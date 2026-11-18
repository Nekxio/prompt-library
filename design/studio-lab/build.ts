import { readVolumeIcons } from './icons.ts';
import {
  access,
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { buildMaterials, sampleIds } from './materials.ts';
import { compileCatalog } from '../../src/lib/catalog.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const output = resolve(
  process.argv[2] ?? join(tmpdir(), 'prompt-library-studio-review'),
);
const load = createRequire(import.meta.url);
const vite = createRequire(load.resolve('astro')).resolve('vite');
const build = createRequire(vite)('esbuild').build;
const content = process.argv[3]
  ? resolve(process.argv[3])
  : join(root, 'src/content/prompts');
const sources = await Promise.all(
  (await readdir(content))
    .filter((file) => file.endsWith('.md') && file !== 'README.md')
    .map(async (file) => {
      const markdown = await readFile(join(content, file), 'utf8');
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(markdown);
      if (!frontmatter) throw new Error('Missing frontmatter in ' + file);
      return {
        file,
        data: parse(frontmatter[1]!),
        body: markdown.slice(frontmatter[0].length),
      };
    }),
);
const catalogue = compileCatalog(sources);

const css = await readFile(join(here, 'studio.css'), 'utf8');
const primitives = await Promise.all(
  ['button', 'kbd', 'input'].map((name) =>
    readFile(
      join(root, 'node_modules/daisyui/components', name + '.css'),
      'utf8',
    ),
  ),
);
const icons = await readVolumeIcons();
const browserBundle = async (entry: string, globalName?: string) => {
  const result = await build({
    entryPoints: [join(here, entry + '.ts')],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    globalName,
    target: ['es2023'],
    legalComments: 'none',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  return result.outputFiles[0].text as string;
};
const [js, workshop] = await Promise.all([
  browserBundle('app'),
  browserBundle('workshop', 'PromptStudioWorkshop'),
]);
const shell = await readFile(join(here, 'shell.html'), 'utf8');
const materialProfiles = await buildMaterials(output, [
  ...catalogue.map((p) => p.id),
  ...sampleIds,
  'atelier',
]);
const embedded = JSON.stringify({
  catalogue: catalogue.map(
    ({
      id,
      title,
      slug,
      description,
      aliases,
      category,
      fields,
      body,
      template,
      descriptionParagraphs,
    }) => ({
      id,
      title,
      slug,
      description,
      aliases,
      category,
      fields,
      body,
      template,
      descriptionParagraphs,
    }),
  ),
  icons,
}).replaceAll('<', '\\u003c');
await mkdir(join(output, 'media'), { recursive: true });
await Promise.all(
  (await readdir(join(here, 'assets')))
    .filter((name) => /\.(webp|woff2|txt)$/.test(name))
    .map((name) =>
      copyFile(join(here, 'assets', name), join(output, 'media', name)),
    ),
);
await writeFile(
  join(output, 'studio.css'),
  [...primitives, css.replaceAll('url(./assets/', 'url(media/')].join('\n'),
);
await writeFile(join(output, 'studio.js'), js);
await writeFile(join(output, 'workshop.js'), workshop);
await copyFile(join(here, 'compact.css'), join(output, 'compact.css'));
for (const concept of ['volume', 'cadence', 'compact']) {
  await writeFile(
    join(output, concept + '.html'),
    shell
      .replaceAll('@@CONCEPT@@', concept)
      .replace(
        '<!-- compact-styles -->',
        concept === 'compact'
          ? '<link rel="stylesheet" href="compact.css">'
          : '',
      )
      .replace(
        '<!-- material-profiles -->',
        concept === 'compact'
          ? '<script id="material-profiles" type="application/json">' +
              JSON.stringify(materialProfiles).replaceAll('<', '\\u003c') +
              '</script>'
          : '',
      )
      .replace('"@@DATA@@"', () => embedded),
  );
}
const present = (file: string) =>
  access(join(output, file)).then(
    () => true,
    () => false,
  );
const gallery = await readFile(join(here, 'review.html'), 'utf8');
const reference = (await present('moodboard.html'))
  ? 'moodboard.html'
  : 'https://ray.so/prompts/code';
const evidence = (await present('carnet.html'))
  ? '<a href="carnet.html">Comparaison, mesures et mouvement</a>'
  : '';
await writeFile(
  join(output, 'etudes-initiales.html'),
  gallery
    .replaceAll('@@MOODBOARD@@', reference)
    .replace('@@EVIDENCE@@', evidence),
);
const familyLabels = {
  fins: 'Ailettes',
  ribbon: 'Ruban torsadé',
  lens: 'Lentille',
  split: 'Cadre fendu',
  coil: 'Boucle lobée',
  layers: 'Plaques étagées',
  rotor: 'Rotor',
  frame: 'Cadre usiné',
};
const finishLabels = {
  anodized: 'surface anodisée',
  polished: 'surface polie',
  satin: 'surface satinée',
};
const examples = sampleIds.map((id) => {
  const item = materialProfiles[id]!;
  return {
    id,
    src: item.src,
    name: familyLabels[item.family] + ' · ' + finishLabels[item.finish],
  };
});
type LayoutMeasure = {
  width: number;
  height: number;
  concept: string;
  visible: number;
};
const measures: { layouts: LayoutMeasure[] } | null = (await present(
  'mesures.json',
))
  ? JSON.parse(await readFile(join(output, 'mesures.json'), 'utf8'))
  : null;
const density = measures
  ? [1440, 820, 390, 320]
      .map((width) => {
        const rows = measures.layouts.filter((row) => row.width === width);
        return (
          '<tr><th scope="row">' +
          width +
          ' × ' +
          rows[0]!.height +
          '</th>' +
          ['volume', 'cadence', 'compact']
            .map(
              (key) =>
                '<td>' +
                rows.find((row) => row.concept === key)!.visible +
                '</td>',
            )
            .join('') +
          '</tr>'
        );
      })
      .join('')
  : '<tr><td colspan="4">Les mesures sont produites par le parcours de vérification du prototype.</td></tr>';
const clips = [
  ['parcours', 'Du favori à la copie confirmée'],
  ['atelier', 'Sélection, liaison et essai dans l’Atelier'],
];
const videos = (
  await Promise.all(
    clips.map(async ([file, caption]) =>
      (await present('films/' + file + '.webm'))
        ? '<figure><video controls playsinline preload="none" poster="etats/' +
          (file === 'atelier' ? 'atelier-selection' : 'favori') +
          '.jpg" aria-label="' +
          caption +
          '" src="films/' +
          file +
          '.webm"></video><figcaption>' +
          caption +
          '</figcaption></figure>'
        : '',
    ),
  )
).join('');
const proofLinks = [
  ['resultats.html', 'Résultats des essais et limites'],
  ['mesures.json', 'Mesures brutes de densité et de transition'],
  ['gestes/entrer-normal/index.html', 'Entrée dans le studio'],
  ['gestes/retour-normal/index.html', 'Retour au catalogue'],
  ['gestes/entrer-reduit/index.html', 'Entrée avec mouvement réduit'],
  ['gestes/retour-reduit/index.html', 'Retour avec mouvement réduit'],
];
const proof = (
  await Promise.all(
    proofLinks.map(async ([url, label]) =>
      (await present(url!))
        ? '<li><a href="' + url + '">' + label + '</a></li>'
        : '',
    ),
  )
).join('');
await writeFile(
  join(output, 'volume-review.html'),
  (await readFile(join(here, 'volume-review.html'), 'utf8'))
    .replace('@@MOODBOARD@@', reference)
    .replace('@@DENSITY@@', density)
    .replace(
      '@@VIDEOS@@',
      videos ? '<div class="clips">' + videos + '</div>' : '',
    )
    .replace(
      '@@EVIDENCE@@',
      proof
        ? '<details><summary>Consulter les mesures et les séquences Impeccable</summary><ul>' +
            proof +
            '</ul></details>'
        : '',
    )
    .replace(/["']@@SAMPLES@@["']/, () => JSON.stringify(examples)),
);

await copyFile(join(output, 'volume-review.html'), join(output, 'index.html'));
console.log(
  catalogue.length + ' published templates in three offline prototypes',
);
