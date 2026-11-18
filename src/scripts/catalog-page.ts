import {
  createCatalogSearch,
  formatCount,
  readCatalogCategory,
  writeCatalogCategory,
  type CatalogFilters,
  type SearchablePrompt,
} from '../lib/discovery';
import { promptPreferences } from '../lib/prompt-preferences';
import { activateFavoriteButtons } from './favorite-buttons';

type CatalogPosition = {
  url: string;
  promptPath: string;
  query: string;
  top: number;
};

const positionKey = 'prompt-library:catalog-position';

const search = document.querySelector<HTMLInputElement>('#search')!;
const mobileCategory =
  document.querySelector<HTMLSelectElement>('#mobile-category')!;
const categories = Array.from(
  document.querySelectorAll<HTMLButtonElement>('button[data-category]'),
);
const entries = Array.from(
  document.querySelectorAll<HTMLElement>('[data-entry]'),
  (card) => ({
    ...(JSON.parse(card.dataset.entry!) as SearchablePrompt & { id: string }),
    card,
    link: card.querySelector<HTMLAnchorElement>('.prompt-link')!,
    categoryIcon: card.querySelector<SVGElement>('.entry-category svg')!,
  }),
);
const grid = document.querySelector<HTMLElement>('.prompt-index')!;
const searchCatalog = createCatalogSearch(entries);
const byId = new Map(entries.map((entry) => [entry.id, entry]));
const count = document.querySelector<HTMLElement>('#result-count')!;
const title = document.querySelector<HTMLElement>('#results-title')!;
const status = document.querySelector<HTMLElement>('#search-status')!;
const emptyState = document.querySelector<HTMLElement>('#empty-state')!;
const emptyMessage = document.querySelector<HTMLElement>('#empty-message')!;
const broaden = document.querySelector<HTMLButtonElement>('#broaden-search')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-top')!;
const allPromptsTitle = title.textContent;

const shortcuts = document.querySelector<HTMLElement>('[data-shortcuts]')!;
const favorites = shortcuts.querySelector<HTMLElement>('[data-favorites]')!;
const favoriteLinks = favorites.querySelector<HTMLUListElement>(
  '[data-favorite-links]',
)!;
const favoriteItems = new Map<string, HTMLLIElement>();
const lastCopied = shortcuts.querySelector<HTMLElement>('[data-last-copied]')!;
const lastCopiedLink = lastCopied.querySelector<HTMLAnchorElement>(
  '[data-last-copied-link]',
)!;

const saved = document.querySelector<HTMLDetailsElement>('[data-saved]')!;
const summary = saved.querySelector('summary')!;
const emptyShortcuts = shortcuts.querySelector<HTMLElement>(
  '[data-shortcuts-empty]',
)!;

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && saved.open) {
    saved.open = false;
    summary.focus();
  }
});
document.addEventListener('click', ({ target }) => {
  if (saved.open && target instanceof Node && !saved.contains(target))
    saved.open = false;
});
saved.addEventListener('focusout', ({ relatedTarget }) => {
  if (relatedTarget instanceof Node && !saved.contains(relatedTarget))
    saved.open = false;
});

const fillShortcut = (
  link: HTMLAnchorElement,
  entry: (typeof entries)[number],
) => {
  link.href = entry.link.href;
  link.replaceChildren(entry.categoryIcon.cloneNode(true), entry.title);
};

const refreshShortcuts = () => {
  for (const entry of entries) {
    const previous = favoriteItems.get(entry.id);
    if (!promptPreferences.isFavorite(entry.id)) {
      previous?.remove();
      favoriteItems.delete(entry.id);
      continue;
    }
    if (previous) continue;
    const item = document.createElement('li');
    const link = document.createElement('a');
    fillShortcut(link, entry);
    item.append(link);
    favoriteLinks.append(item);
    favoriteItems.set(entry.id, item);
  }
  const copied = byId.get(promptPreferences.lastCopied() ?? '');
  if (copied && lastCopiedLink.href !== copied.link.href)
    fillShortcut(lastCopiedLink, copied);
  favorites.hidden = favoriteItems.size === 0;
  lastCopied.hidden = !copied;
  emptyShortcuts.hidden = !favorites.hidden || !lastCopied.hidden;
};

const renderMatches = (filters: CatalogFilters) => {
  const matches = new Set(searchCatalog(filters));
  for (const entry of entries) entry.card.hidden = !matches.has(entry);
  let nextCard = grid.firstElementChild;
  for (const { card } of matches) {
    if (card !== nextCard) grid.insertBefore(card, nextCard);
    nextCard = card.nextElementSibling;
  }
  return matches.size;
};

const resultsTitle = (filters: CatalogFilters) => {
  if (filters.query.trim()) return 'Résultats de recherche';
  if (filters.category) return mobileCategory.selectedOptions[0]!.label;
  return allPromptsTitle;
};

const update = (filters: CatalogFilters, announce = true) => {
  search.value = filters.query;
  mobileCategory.value = filters.category;
  if (mobileCategory.selectedIndex === -1) mobileCategory.value = '';
  saved.open = false;
  const valid = {
    query: search.value,
    category: mobileCategory.value,
  };
  const visible = renderMatches(valid);
  for (const button of categories)
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.category === valid.category),
    );
  title.textContent = resultsTitle(valid);
  count.textContent = formatCount(visible);
  clear.hidden = visible === 0 || !(valid.query || valid.category);
  emptyState.hidden = visible > 0;
  broaden.hidden = !(valid.query.trim() && valid.category);
  emptyMessage.textContent = valid.query.trim()
    ? 'Essayez une recherche avec un seul mot.'
    : 'Essayez une autre catégorie.';
  if (announce)
    status.textContent = `${formatCount(visible)} dans les résultats.`;
  const url = writeCatalogCategory(new URL(location.href), valid.category);
  try {
    if (
      url.href !== location.href ||
      history.state?.catalogQuery !== valid.query
    )
      history.replaceState(
        { ...history.state, catalogQuery: valid.query },
        '',
        url,
      );
  } catch {
    // The active page can still filter results when the browser refuses to save state.
  }
};
const fromInputs = () =>
  update({
    query: search.value,
    category: mobileCategory.value,
  });
const clearPosition = () => {
  try {
    sessionStorage.removeItem(positionKey);
  } catch {
    // Session storage can be unavailable.
  }
};
const reset = () => {
  clearPosition();
  update({ query: '', category: '' });
  search.focus();
};
search.addEventListener('input', fromInputs);
mobileCategory.addEventListener('change', fromInputs);
for (const button of categories)
  button.addEventListener('click', () => {
    mobileCategory.value = button.dataset.category!;
    fromInputs();
  });
clear.addEventListener('click', reset);
document.querySelector('#clear-empty')!.addEventListener('click', reset);
broaden.addEventListener('click', () => {
  clearPosition();
  update({ query: search.value, category: '' });
  search.focus();
});
if (!navigator.platform.toLowerCase().includes('mac'))
  document.querySelector('[data-shortcut]')!.textContent = 'Ctrl K';
document.addEventListener('keydown', (event) => {
  if (
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    event.key.toLowerCase() === 'k'
  ) {
    event.preventDefault();
    search.focus();
  }
});
for (const element of document.querySelectorAll<HTMLElement>(
  '[data-filter-ui]',
))
  element.hidden = false;
const rememberPosition = (event: MouseEvent) => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    !(event.target instanceof Element)
  )
    return;
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  if (!link) return;
  const url = writeCatalogCategory(
    new URL(location.href),
    mobileCategory.value,
  );
  const position: CatalogPosition = {
    url: url.pathname + url.search,
    promptPath: link.pathname,
    query: search.value,
    top: scrollY,
  };
  try {
    sessionStorage.setItem(positionKey, JSON.stringify(position));
  } catch {
    /* The browser also tracks history scroll positions. */
  }
};
grid.addEventListener('click', rememberPosition);
shortcuts.addEventListener('click', rememberPosition);

const readReturnPosition = (): CatalogPosition | undefined => {
  const [navigation] = performance.getEntriesByType(
    'navigation',
  ) as PerformanceNavigationTiming[];
  // The browser restores its own history entries. Only the return link creates a new one.
  if (navigation?.type !== 'navigate' || !document.referrer) return;
  const source = new URL(document.referrer);
  if (
    source.origin !== location.origin ||
    !source.pathname.startsWith('/prompts/')
  )
    return;
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(positionKey) ?? 'null',
    ) as CatalogPosition | null;
    if (
      saved?.promptPath !== source.pathname ||
      saved.url !== location.pathname + location.search ||
      typeof saved.query !== 'string' ||
      !Number.isFinite(saved.top)
    )
      return;
    return saved;
  } catch {
    /* Start at the top when this tab has no readable return position. */
  }
};

const readHistoryQuery = () => {
  const query: unknown = history.state?.catalogQuery;
  return typeof query === 'string' ? query : undefined;
};
const restore = (query: string) => {
  update(
    { query, category: readCatalogCategory(new URL(location.href)) },
    false,
  );
};
const returned = readReturnPosition();
activateFavoriteButtons(grid, refreshShortcuts);
restore(readHistoryQuery() ?? returned?.query ?? '');
if (returned) {
  clearPosition();
  void document.fonts.ready.then(() => window.scrollTo(0, returned.top));
}
window.addEventListener('popstate', () =>
  restore(readHistoryQuery() ?? search.value),
);
