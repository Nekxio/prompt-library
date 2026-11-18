import {
  createPromptPreferences,
  promptPreferences,
} from '../../src/lib/prompt-preferences.ts';
import type { Prompt } from '../../src/lib/catalog.ts';
import { categories as taxonomy } from '../../src/lib/taxonomy.ts';
import {
  createCatalogSearch,
  readCatalogCategory,
  writeCatalogCategory,
} from '../../src/lib/discovery.ts';
import { arrange, haptic, positions, signal } from './motion.ts';
import {
  announce,
  button,
  categoryName,
  concept,
  escape,
  get,
  icon,
  ordered,
  material,
  materialStyle,
  shortcut,
  plural,
  task,
} from './ui.ts';

const search = createCatalogSearch(ordered);
const state = {
  query: '',
  category: '',
  savedOnly: false,
  id: ordered[0]?.id ?? '',
  order: 'catalogue',
};
const liveSite = document.documentElement.hasAttribute('data-site');
const preferences = liveSite
  ? promptPreferences
  : createPromptPreferences(() => ({
      getItem: (key) => localStorage.getItem('studio-lab.' + key),
      setItem: (key, value) => localStorage.setItem('studio-lab.' + key, value),
      removeItem: (key) => localStorage.removeItem('studio-lab.' + key),
    }));
const hasSavedTasks = () => ordered.some((p) => preferences.isFavorite(p.id));
export const selected = () => ordered.find((p) => p.id === state.id)!;
export const selectTask = (id: string) => {
  if (ordered.some((p) => p.id === id)) state.id = id;
};
export const savedView = () => state.savedOnly;
export const switchSaved = (value: boolean) => {
  state.savedOnly = value;
};
const matches = () => {
  const values = search({
    query: state.query,
    category: state.category,
  }).filter((p) => !state.savedOnly || preferences.isFavorite(p.id));
  if (state.order === 'title')
    values.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  if (state.order === 'fields')
    values.sort(
      (a, b) =>
        a.fields.length - b.fields.length ||
        a.title.localeCompare(b.title, 'fr'),
    );
  return values;
};
export const changeOrder = (order: string) => {
  state.order = order;
  updateCatalog(true);
};
export const clearSearch = () => {
  get<HTMLInputElement>('#search').value = '';
  setQuery('');
  get('#search').focus();
};
export const selectionMark = (p: Prompt) =>
  '<span class="task-mark ink-' +
  p.id +
  '" data-symbol="' +
  p.id +
  '">' +
  icon(task(p).glyph, 20) +
  '</span>';
const count = (p: Prompt) => plural(p.fields.length, 'champ');
const star = (p: Prompt) =>
  '<button class="save" type="button" data-save="' +
  p.id +
  '" aria-pressed="' +
  preferences.isFavorite(p.id) +
  '" aria-label="' +
  (preferences.isFavorite(p.id)
    ? 'Retirer des favoris'
    : 'Ajouter aux favoris') +
  ' · ' +
  escape(p.title) +
  '">' +
  icon('bookmark', 16) +
  '</button>';
const taskLink = (p: Prompt, content: string) =>
  `<a href="#studio/${p.id}" data-prompt-id="${p.id}" class="open-task">${content}</a>`;
const volumeTile = (p: Prompt, index: number) =>
  '<article class="tile ink-' +
  p.id +
  '" data-layout-id="' +
  p.id +
  '">' +
  taskLink(
    p,
    '<span class="art"><img src="media/' +
      p.id +
      '.webp" width="640" height="426" alt="" ' +
      (index < 3 ? 'fetchpriority="high"' : 'loading="lazy"') +
      '></span><span class="tile-content"><strong>' +
      escape(p.title) +
      '</strong><span class="outcome">' +
      escape(task(p).outcome) +
      '</span><span class="card-foot"><span class="category-dot"></span>' +
      escape(categoryName(p)) +
      '<i></i>' +
      count(p) +
      '<span class="card-arrow">' +
      icon('arrow-up-right', 15) +
      '</span></span></span>',
  ) +
  star(p) +
  '</article>';
const feature = (p: Prompt, image: string) =>
  '<article class="feature ink-' +
  p.id +
  '" data-layout-id="' +
  p.id +
  '">' +
  taskLink(
    p,
    '<img class="feature-art" src="media/cadence-' +
      image +
      '.webp" width="900" height="298" alt=""><span class="feature-copy"><span class="feature-category"><i class="category-dot"></i>' +
      escape(categoryName(p)) +
      '</span><strong>' +
      escape(p.title) +
      '</strong><span class="outcome">' +
      escape(task(p).outcome) +
      '</span><span class="feature-foot">' +
      count(p) +
      ' <i></i> Ouvrir le studio ' +
      icon('arrow-right', 14) +
      '</span></span>',
  ) +
  star(p) +
  '</article>';
const row = (p: Prompt) =>
  '<article class="cadence-row ink-' +
  p.id +
  '" data-layout-id="' +
  p.id +
  '">' +
  taskLink(
    p,
    selectionMark(p) +
      '<span class="row-title"><strong>' +
      escape(p.title) +
      '</strong><span class="outcome">' +
      escape(task(p).outcome) +
      '</span></span><span class="row-meta">' +
      count(p) +
      '</span><span class="card-arrow">' +
      icon('arrow-up-right', 15) +
      '</span>',
  ) +
  star(p) +
  '</article>';
const compactTile = (p: Prompt) =>
  '<article class="specimen" style="' +
  materialStyle(p.id) +
  '" data-layout-id="' +
  p.id +
  '">' +
  taskLink(
    p,
    material(p.id, task(p).glyph) +
      '<span class="entry-copy"><strong>' +
      escape(p.title) +
      '</strong><span class="outcome">' +
      escape(task(p).outcome) +
      '</span><span class="entry-meta">' +
      icon('braces', 14) +
      count(p) +
      '<i></i>' +
      escape(categoryName(p)) +
      '</span></span>',
  ) +
  star(p) +
  '</article>';
const categoryOptions = taxonomy.filter(({ id }) =>
  ordered.some((p) => p.category === id),
);
const categories = ['', ...categoryOptions.map((c) => c.id)];
const syncCategory = () => {
  if (!liveSite) return;
  const url = writeCatalogCategory(new URL(location.href), state.category);
  if (url.href !== location.href) {
    try {
      history.replaceState(history.state, '', url);
    } catch {
      /* History can be unavailable. */
    }
  }
};
export const restoreCategory = () => {
  if (!liveSite) return;
  const category = readCatalogCategory(new URL(location.href));
  state.category = categories.includes(category) ? category : '';
  syncCategory();
};

const filters = [
  'Tous les prompts',
  ...categoryOptions.map((c) => (c.id === 'recherche' ? 'Recherche' : c.label)),
];
const picks = () =>
  filters
    .map((name, i) => {
      const total = ordered.filter(
        (p) =>
          (!state.savedOnly || preferences.isFavorite(p.id)) &&
          (!categories[i] || p.category === categories[i]),
      ).length;
      return (
        '<button type="button" class="filter" data-filter="' +
        i +
        '" aria-pressed="' +
        (state.category === categories[i]) +
        '">' +
        (concept === 'compact' && i === 0 ? 'Tous' : escape(name)) +
        (concept === 'compact'
          ? '<span class="filter-count" aria-hidden="true">' + total + '</span>'
          : '') +
        '</button>'
      );
    })
    .join('');
const compactCatalogue = () =>
  '<div class="discovery"><header class="collection-title"><div><h1 tabindex="-1">' +
  (state.savedOnly ? 'Vos favoris' : 'Catalogue <span>de prompts</span>') +
  '</h1><p>' +
  (state.savedOnly
    ? 'Retrouvez les tâches que vous avez enregistrées.'
    : 'Choisissez une tâche, ajustez ses paramètres et copiez le prompt.') +
  '</p></div><div class="search-wrap">' +
  icon('search', 21) +
  '<input class="input" type="search" id="search" aria-label="Rechercher un prompt" placeholder="Rechercher un prompt…" value="' +
  escape(state.query) +
  '"><button type="button" class="clear-search" aria-label="Effacer la recherche" data-action="clear-search" hidden>' +
  icon('x', 15) +
  '</button><kbd class="kbd" aria-hidden="true">' +
  shortcut +
  ' K</kbd></div></header>' +
  '<div class="find-tools"><div class="filters" role="group" aria-label="Catégories">' +
  picks() +
  '</div><label class="catalog-order">' +
  icon('chevrons-up-down', 15) +
  '<span class="sort-word" aria-hidden="true">Trier</span><select id="sort" aria-label="Trier · Ordre des prompts">' +
  [
    ['catalogue', 'Ordre du catalogue'],
    ['title', 'Titre de A à Z'],
    ['fields', 'Nombre de champs'],
  ]
    .map(
      ([value, label]) =>
        '<option value="' +
        value +
        '"' +
        (state.order === value ? ' selected' : '') +
        '>' +
        label +
        '</option>',
    )
    .join('') +
  '</select></label></div><div class="results" id="results"></div><footer class="collection-foot"><span id="result-count"></span><span class="key-guide"><kbd>↑</kbd><kbd>↓</kbd> Parcourir <i></i><kbd>↵</kbd> Ouvrir</span></footer></div>';
const render = (items: Prompt[]) => {
  if (!items.length)
    return (
      '<div class="empty">' +
      icon(state.savedOnly ? 'bookmark' : 'search', 28) +
      '<h2>' +
      (state.savedOnly && !hasSavedTasks()
        ? 'Vos favoris sont ici'
        : 'Aucun résultat') +
      '</h2><p>' +
      (state.savedOnly && !hasSavedTasks()
        ? 'Utilisez le signet sur une tâche pour la retrouver ici.'
        : 'Essayez un autre terme ou affichez toutes les tâches.') +
      '</p>' +
      button('reset', 'Afficher le catalogue', 'arrow-left') +
      '</div>'
    );
  if (concept === 'compact')
    return (
      '<div class="specimen-grid">' + items.map(compactTile).join('') + '</div>'
    );
  if (concept === 'volume')
    return (
      '<div class="volume-grid">' + items.map(volumeTile).join('') + '</div>'
    );
  const featured =
    !state.query && !state.category && !state.savedOnly
      ? items.filter((p) => ['p-017', 'p-010'].includes(p.id))
      : [];
  const rest = items.filter((p) => !featured.includes(p));
  return (
    (featured.length
      ? '<div class="featured-pair">' +
        featured.map((p, i) => feature(p, i ? 'coral' : 'blue')).join('') +
        '</div>'
      : '') +
    '<div class="cadence-list">' +
    rest.map(row).join('') +
    '</div>'
  );
};
export const catalogueView = () =>
  concept === 'compact'
    ? compactCatalogue()
    : '<div class="discovery"><header class="collection-title"><h1 tabindex="-1">' +
      (state.savedOnly ? 'Vos favoris' : 'Catalogue de prompts') +
      '</h1><p>' +
      (state.savedOnly
        ? 'Retrouvez les tâches que vous avez enregistrées.'
        : 'Choisissez une tâche, ajustez ses paramètres et copiez le prompt.') +
      '</p></header><div class="find-tools"><div class="filters" aria-label="Catégories">' +
      picks() +
      '</div><div class="search-wrap">' +
      icon('search', 17) +
      '<input class="input" type="search" id="search" aria-label="Rechercher un prompt" placeholder="Rechercher un prompt…" value="' +
      escape(state.query) +
      '"><kbd class="kbd">⌘ K</kbd></div></div><div class="results" id="results"></div><footer class="collection-foot"><span id="result-count"></span><span>Prompt Library</span></footer></div>';
export const updateCatalog = (move = false) => {
  const parent = get('#results');
  const before = move ? positions(parent) : new Map();
  const items = matches();
  parent.innerHTML = render(items);
  get('#result-count').textContent = plural(items.length, 'prompt');
  get('.filters').innerHTML = picks();
  if (concept === 'compact')
    get<HTMLButtonElement>('.clear-search').hidden = !state.query;
  if (move) {
    arrange(parent, before);
    announce(plural(items.length, 'résultat'));
  }
};
export const save = (id: string) => {
  const on = preferences.toggleFavorite(id);
  const control = get<HTMLButtonElement>('[data-save="' + id + '"]');
  if (state.savedOnly && !on) {
    updateCatalog(true);
    (
      document.querySelector<HTMLElement>('[data-save]') ?? get('#search')
    ).focus();
  } else {
    control.setAttribute('aria-pressed', String(on));
    control.setAttribute(
      'aria-label',
      (on ? 'Retirer des favoris' : 'Ajouter aux favoris') +
        ' · ' +
        ordered.find((p) => p.id === id)!.title,
    );
    signal(control, 'save');
  }
  if (on) haptic('save');
  announce(on ? 'Prompt ajouté aux favoris.' : 'Prompt retiré des favoris.');
};
export const filter = (value: number) => {
  state.category = categories[value] ?? '';
  syncCategory();
  updateCatalog(true);
  get('[data-filter="' + value + '"]').focus({ preventScroll: true });
};
export const setQuery = (value: string) => {
  state.query = value;
  updateCatalog(true);
};
export const resetQuery = () => {
  Object.assign(state, { query: '', category: '', savedOnly: false });
  syncCategory();
};
export const moveSelection = (step: number, id?: string) => {
  const items = matches();
  if (!items.length) return;
  const index = id
    ? (items.findIndex((p) => p.id === id) + step + items.length) % items.length
    : step > 0
      ? 0
      : items.length - 1;
  get('[data-prompt-id="' + items[index]!.id + '"]').focus();
};
export const firstResult = () => matches()[0];
