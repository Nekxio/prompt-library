import { categories } from '../../src/lib/taxonomy.ts';
import type { Prompt } from '../../src/lib/catalog.ts';

export type Concept = 'volume' | 'cadence' | 'compact';
export type Screen = 'catalogue' | 'studio' | 'atelier';
const data: { catalogue: Prompt[]; icons: Record<string, string> } = JSON.parse(
  document.querySelector('#catalog-data')!.textContent,
);
export const catalogue = data.catalogue;
export const concept = document.documentElement.dataset.concept as Concept;
export const names = {
  volume: 'Volume',
  cadence: 'Cadence',
  compact: 'Volume',
};
export const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]!,
  );
export const icon = (name: string, size = 20) =>
  '<svg aria-hidden="true" focusable="false" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  (data.icons[name] ?? '') +
  '</svg>';
export const brand =
  '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="m2 24 7-14 8 6-7 7-8 1Z" fill="currentColor"/><path d="m11 10 10 4 9-7-7 15-12-12Z" fill="currentColor" opacity=".8"/></svg>';
export const foldedMark =
  '<svg aria-hidden="true" viewBox="0 0 34 32" fill="none"><path d="M1 22.8 12.3 5.2h7.5L8.5 22.8z" fill="#ff754e"/><path d="m8.6 22.8 11.3-17.6 2.8 5-11.2 17.7z" fill="#b83e28"/><path d="M15 22.8 26.3 5.2h6.9L21.9 22.8z" fill="currentColor"/></svg>';
const profiles: Record<string, { accent: string; src: string }> = JSON.parse(
  document.querySelector('#material-profiles')?.textContent ?? '{}',
);
export const materialStyle = (id: string) =>
  '--signature:' +
  profiles[id]!.accent +
  ';--material:url(' +
  profiles[id]!.src +
  ')';
export const material = (id: string, glyph: string, studio = false) =>
  '<span aria-hidden="true" class="material' +
  (studio ? ' studio-identity' : '') +
  '" data-symbol="' +
  escape(id) +
  '"><img src="' +
  escape(profiles[id]!.src) +
  '" width="180" height="180" alt=""><span class="material-gleam"></span><span class="material-glyph">' +
  icon(glyph, 22) +
  '</span></span>';
export const shortcut = /Mac|iPhone|iPad/.test(navigator.platform)
  ? '⌘'
  : 'Ctrl';
const tasks: Record<string, { glyph: string; outcome: string }> = {
  'p-017': {
    glyph: 'scan',
    outcome: 'Définir un besoin et ses critères d’acceptation.',
  },
  'p-010': {
    glyph: 'route',
    outcome: 'Découper une demande en étapes d’implémentation.',
  },
  'p-014': {
    glyph: 'square-terminal',
    outcome: 'Composer une commande de design adaptée à la tâche.',
  },
  'p-011': {
    glyph: 'git-pull-request',
    outcome: 'Repérer les régressions dans un changement de code.',
  },
  'p-013': {
    glyph: 'bug',
    outcome: 'Isoler les conditions qui font apparaître un bug.',
  },
  'p-015': {
    glyph: 'list-checks',
    outcome: 'Vérifier un comportement par des tests observables.',
  },
  'p-016': {
    glyph: 'gauge',
    outcome: 'Mesurer un ralentissement et vérifier le gain obtenu.',
  },
  'p-012': {
    glyph: 'telescope',
    outcome: 'Rassembler et vérifier des informations sourcées.',
  },
};
export const task = (p: Prompt) =>
  tasks[p.id] ?? { glyph: 'braces', outcome: p.descriptionParagraphs[0]! };
const sequence = [
  'p-017',
  'p-010',
  'p-011',
  'p-012',
  'p-013',
  'p-014',
  'p-015',
  'p-016',
];
const catalogPosition = (id: string) => {
  const index = sequence.indexOf(id);
  return index < 0 ? sequence.length : index;
};
export const ordered = [...catalogue].sort(
  (a, b) =>
    catalogPosition(a.id) - catalogPosition(b.id) ||
    a.title.localeCompare(b.title, 'fr'),
);
export const categoryName = (p: Prompt) =>
  categories.find((category) => category.id === p.category)?.label ??
  p.category;
export const plural = (count: number, word: string) =>
  count + ' ' + word + (count > 1 ? 's' : '');
export const button = (
  action: string,
  label: string,
  glyph = '',
  variant = '',
  extras = '',
) =>
  '<button type="button" class="btn ' +
  variant +
  '" data-action="' +
  action +
  '" ' +
  extras +
  '>' +
  (glyph ? icon(glyph, 18) : '') +
  '<span>' +
  escape(label) +
  '</span></button>';
export const announce = (message: string) => {
  document.querySelector('#announce')!.textContent = message;
};
export const get = <T extends HTMLElement = HTMLElement>(
  selector: string,
  parent: ParentNode = document,
) => parent.querySelector<T>(selector)!;
