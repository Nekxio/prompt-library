import {
  catalogueView,
  changeOrder,
  clearSearch,
  filter,
  firstResult,
  moveSelection,
  resetQuery,
  restoreCategory,
  save,
  savedView,
  selected,
  selectTask,
  setQuery,
  switchSaved,
  updateCatalog,
} from './catalogue.ts';
import {
  closeMaterial,
  hapticAvailable,
  hapticEnabled,
  join,
  prefs,
  readPreference,
  setHaptics,
  storePreference,
} from './motion.ts';
import {
  activate,
  copyDocument,
  editField,
  editFree,
  focusMode,
  readDocument,
  retouchDocument,
  revealPart,
  resetFields,
  studioView,
  selectPane,
  updateDocument,
} from './studio.ts';
type Workshop = typeof import('./workshop.ts');
declare global {
  interface Window {
    PromptStudioWorkshop?: Workshop;
    loadVolumeWorkshop?: () => Promise<Workshop>;
  }
}
import {
  brand,
  foldedMark,
  button,
  catalogue,
  concept,
  get,
  icon,
  names,
  type Screen,
} from './ui.ts';

const shell = get('#shell');
let loading: Promise<Workshop> | undefined;
const loadWorkshop = () => {
  if (window.loadVolumeWorkshop) return window.loadVolumeWorkshop();
  if (loading) return loading;
  loading = new Promise<Workshop>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'workshop.js';
    script.onload = () =>
      window.PromptStudioWorkshop
        ? resolve(window.PromptStudioWorkshop)
        : reject(new Error('Workshop module missing'));
    script.onerror = () => reject(new Error('Workshop unavailable'));
    document.head.append(script);
  }).catch((error: Error) => {
    loading = undefined;
    throw error;
  });
  return loading;
};
const workshopPlaceholder = () =>
  '<div class="authoring"><h1 tabindex="-1">Composer un modèle</h1><p role="status">Ouverture de l’atelier…</p></div>';
const mountWorkshop = (takeFocus: boolean) => {
  void loadWorkshop()
    .then((workshop) => {
      if (screen !== 'atelier') return;
      get('#workspace').innerHTML = workshop.workshopView();
      workshop.mountWorkshop();
      if (takeFocus) get('h1').focus({ preventScroll: true });
    })
    .catch(() => {
      if (screen !== 'atelier') return;
      get('#workspace').innerHTML =
        '<div class="authoring"><h1 tabindex="-1">Composer un modèle</h1><p role="alert">L’atelier n’a pas pu être chargé.</p>' +
        button('atelier', 'Réessayer') +
        '</div>';
    });
};

const compact = concept === 'compact';
const systemLight = matchMedia('(prefers-color-scheme: light)');
const presentation = new URLSearchParams(location.search).get('apparence');
const fixedAppearance = presentation === 'sombre' || presentation === 'clair';
const defaultTheme =
  compact &&
  (presentation === 'clair' || (!fixedAppearance && systemLight.matches))
    ? 'light'
    : 'dark';
if (compact) {
  const override = new URLSearchParams(location.search).get('objets');
  document.documentElement.dataset.objects =
    override === '0'
      ? 'off'
      : override === '1'
        ? 'on'
        : (readPreference('objects') ?? 'on');
}
let theme = readPreference('theme-' + concept) ?? defaultTheme;
if (compact && !fixedAppearance)
  systemLight.addEventListener('change', () => {
    if (!readPreference('theme-' + concept)) {
      theme = systemLight.matches ? 'light' : 'dark';
      document.documentElement.dataset.theme = theme;
    }
  });
let screen: Screen = 'catalogue';
let discoveryScroll = 0;
const nav = (action: string, label: string, glyph = '') =>
  '<button class="nav-item" data-action="' +
  action +
  '" aria-label="' +
  label +
  '" ' +
  ((screen === 'catalogue' && savedView() ? 'saved' : screen) === action
    ? 'aria-current="page"'
    : '') +
  '>' +
  (glyph ? icon(glyph, 16) : '') +
  '<span>' +
  label +
  '</span></button>';
const navigation = () =>
  '<header class="app-nav"><div class="nav-inner"><a class="brand" href="#catalogue" data-home aria-label="Prompt Library, catalogue">' +
  (compact ? foldedMark : brand) +
  '<strong>Prompt Library</strong></a><nav aria-label="Espaces">' +
  nav('catalogue', 'Catalogue', compact ? 'panels-top-left' : '') +
  nav('atelier', 'Atelier', compact ? 'square-pen' : '') +
  '</nav><div class="nav-end">' +
  nav('saved', 'Favoris', 'bookmark') +
  '<i></i>' +
  button('settings', 'Préférences', 'sliders-horizontal', 'icon-only') +
  '</div></div></header>';
const readRoute = () => {
  const [route, id] = location.hash.slice(1).split('/');
  if (id && catalogue.some((p) => p.id === id)) selectTask(id);
  const next =
    route === 'atelier' || (route === 'studio' && selected())
      ? route
      : 'catalogue';
  switchSaved(
    next === 'catalogue'
      ? route === 'favoris'
      : history.state?.volumeSaved === true,
  );
  return next;
};
let transition = 0;
const show = (next: Screen, push = false, focus = false, ready = false) => {
  const request = ++transition;
  const prior = screen;
  const selectedId = selected()?.id;
  const fromCard = '[data-layout-id="' + selectedId + '"] ';
  const identity = compact
    ? fromCard + '.material'
    : ['.art', '.task-mark', '.feature-art']
        .map((selector) => fromCard + selector)
        .join(',');
  const old = document.querySelector<HTMLElement>(
    prior === 'catalogue' ? identity : '.studio-identity',
  );
  const origin = old?.getBoundingClientRect();
  const acrossDocument =
    (prior === 'catalogue' && next === 'studio') ||
    (prior === 'studio' && next === 'catalogue');
  if (push) {
    const route = next === 'catalogue' && savedView() ? 'favoris' : next;
    const hash = '#' + route + (next === 'studio' ? '/' + selected().id : '');
    if (location.hash !== hash)
      history.pushState({ volumeSaved: savedView() }, '', hash);
  }
  if (acrossDocument && focus && !ready) {
    const close = closeMaterial(old);
    if (close) {
      void close.finished
        .catch(() => undefined)
        .then(() => {
          if (request === transition) show(next, false, focus, true);
        });
      return;
    }
  }
  if (prior === 'catalogue' && next !== 'catalogue') discoveryScroll = scrollY;
  screen = next;
  document.documentElement.dataset.screen = next;
  document.documentElement.dataset.theme = theme;
  shell.innerHTML =
    navigation() +
    '<main id="workspace" tabindex="-1">' +
    (next === 'catalogue'
      ? catalogueView()
      : next === 'studio'
        ? studioView()
        : (window.PromptStudioWorkshop?.workshopView() ??
          workshopPlaceholder())) +
    '</main>';
  if (next === 'catalogue') updateCatalog();
  else if (next === 'studio') updateDocument(true);
  else if (window.PromptStudioWorkshop)
    window.PromptStudioWorkshop.mountWorkshop();
  else mountWorkshop(focus);
  document.title =
    (next === 'studio'
      ? selected().title
      : next === 'atelier'
        ? 'Atelier'
        : 'Catalogue') +
    ' · ' +
    names[concept] +
    ' · Prompt Library';
  if (focus) {
    const returnTarget =
      next === 'catalogue' && prior === 'studio'
        ? document.querySelector<HTMLElement>(
            '[data-prompt-id="' + selected().id + '"]',
          )
        : null;
    (returnTarget ?? get('h1')).focus({ preventScroll: true });
    window.scrollTo({
      top: next === 'catalogue' ? discoveryScroll : 0,
      behavior: 'instant',
    });
    if (acrossDocument) {
      const target = next === 'studio' ? '.studio-identity' : identity;
      join(document.querySelector(target), origin);
      document.documentElement.dataset.arrival = next;
    }
  }
};
const settings = () => {
  const dialog = prefs();
  dialog.innerHTML =
    '<h2 id="prefs-title">Préférences</h2><div class="setting-row"><div><b>Apparence</b><p>Choisissez le fond du studio.</p></div>' +
    button(
      'theme',
      theme === 'dark' ? 'Passer au clair' : 'Passer au sombre',
      theme === 'dark' ? 'sun' : 'moon',
    ) +
    '</div>' +
    (compact
      ? '<div class="setting-row"><div><b>Objets graphiques</b><p>Afficher la matière associée à chaque tâche.</p></div><input id="objects" type="checkbox" aria-label="Objets graphiques" ' +
        (document.documentElement.dataset.objects === 'off' ? '' : 'checked') +
        '></div>'
      : '') +
    '<div class="setting-row"><div><b>Retour tactile</b><p>' +
    (hapticAvailable()
      ? 'Une brève vibration pour le favori ou la copie réussie.'
      : 'Indisponible sur cet appareil ou avec ce pointeur.') +
    '</p></div><input id="haptics" type="checkbox" aria-label="Activer le retour tactile" ' +
    (hapticEnabled() ? 'checked ' : '') +
    (!hapticAvailable() ? 'disabled' : '') +
    '></div><p class="settings-help">' +
    icon('keyboard', 16) +
    ' ⌘ / Ctrl K ouvre la recherche. Les flèches parcourent les résultats.</p><p class="prototype-return">' +
    (window.loadVolumeWorkshop
      ? '<a href="/catalogue/">Catalogue avec fiches détaillées</a> · <a href="/atelier/" data-workshop-export>Exporter un modèle Markdown</a>'
      : compact
        ? '<a href="volume-review.html">Comparer les versions de Volume</a>'
        : '<a href="etudes-initiales.html">Comparer les deux propositions</a>') +
    '</p>' +
    button('close-settings', 'Fermer', 'x', 'primary');
  if (!dialog.open) dialog.showModal();
};
const route = (next: Screen) => show(next, true, true);
const actions: Record<string, () => void> = {
  catalogue: () => {
    switchSaved(false);
    route('catalogue');
  },
  saved: () => {
    switchSaved(true);
    route('catalogue');
  },
  studio: () => route('studio'),
  atelier: () => route('atelier'),
  reset: () => {
    resetQuery();
    route('catalogue');
    get('#search').focus();
  },
  copy: () => {
    void copyDocument();
  },
  focus: focusMode,
  'reset-fields': resetFields,
  'read-document': readDocument,
  retouch: retouchDocument,
  'select-sample': () => window.PromptStudioWorkshop?.exampleRange(),
  undo: () => window.PromptStudioWorkshop?.undoWorkshop(),
  'pane-fields': () => selectPane('fields', true),
  'pane-document': () => selectPane('document', true),
  'clear-search': clearSearch,
  settings,
  'close-settings': () => prefs().close(),
  theme: () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    storePreference('theme-' + concept, theme);
    settings();
    get('[data-action="theme"]').focus();
  },
};
document.addEventListener('click', (event) => {
  const el =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>(
          'button, a[data-prompt-id], a[data-home], a[data-workshop-export], .skip',
        )
      : null;
  if (!el) return;
  if (el instanceof HTMLAnchorElement) {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    if (el.hasAttribute('data-workshop-export')) {
      if (
        screen === 'atelier' &&
        window.PromptStudioWorkshop &&
        !window.PromptStudioWorkshop.prepareExport()
      ) {
        event.preventDefault();
        if (prefs().open) prefs().close();
        get('#workshop-retention').focus();
      }
      return;
    }
    event.preventDefault();
    if (el.classList.contains('skip')) {
      get('#workspace').focus();
      return;
    }
    if (el.hasAttribute('data-home')) {
      actions.catalogue!();
      return;
    }
  }
  if (el.dataset.promptId) {
    selectTask(el.dataset.promptId);
    route('studio');
  } else if (el.dataset.save) save(el.dataset.save);
  else if (el.dataset.reveal) revealPart(el.dataset.reveal);
  else if (el.dataset.pickField) activate(el.dataset.pickField, true);
  else if (el.dataset.filter !== undefined) filter(Number(el.dataset.filter));
  else if (el.dataset.part) activate(el.dataset.part, true, el);
  else if (el.dataset.locate !== undefined)
    window.PromptStudioWorkshop?.restorePassage(Number(el.dataset.locate));
  else if (el.dataset.passage !== undefined)
    window.PromptStudioWorkshop?.restorePassage(Number(el.dataset.passage));
  else if (el.dataset.action === 'bind')
    window.PromptStudioWorkshop?.bind(event.detail === 0);
  else if (el.hasAttribute('data-catalogue-return')) route('catalogue');
  else actions[el.dataset.action ?? '']?.();
});
document.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLElement && event.target.dataset.field)
    activate(event.target.dataset.field, false);
});
document.addEventListener('input', (event) => {
  const el = event.target;
  if (!(
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ))
    return;
  if (el.id === 'search') setQuery(el.value);
  else if (el.dataset.field) editField(el);
  else if (el.id === 'free-text') editFree(el.value);
  else if (el.id === 'work-source')
    window.PromptStudioWorkshop?.editSource(el.value);
  else if (el.dataset.trial)
    window.PromptStudioWorkshop?.updateTrial(el.dataset.trial, el.value);
  else if (el.id === 'objects' && el instanceof HTMLInputElement) {
    document.documentElement.dataset.objects = el.checked ? 'on' : 'off';
    storePreference('objects', document.documentElement.dataset.objects);
  } else if (el.id === 'sort') changeOrder(el.value);
  else if (el.id === 'field-label')
    window.PromptStudioWorkshop?.updateSelection();
  else if (el.id === 'haptics' && el instanceof HTMLInputElement)
    setHaptics(el.checked);
});
document.addEventListener('beforeinput', (event) => {
  if (event.target instanceof HTMLElement && event.target.id === 'work-source')
    window.PromptStudioWorkshop?.beforeSourceEdit();
});
document.addEventListener(
  'select',
  (event) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.id === 'work-source'
    )
      window.PromptStudioWorkshop?.rememberSelection();
  },
  true,
);
document.addEventListener('keydown', (event) => {
  if (event.isComposing || prefs().open) return;
  if (
    event.key === 'Escape' &&
    document.querySelector('.composition[data-focused]')
  ) {
    event.preventDefault();
    focusMode();
    return;
  }
  if (
    event.key === 'Enter' &&
    (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
  )
    return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (screen !== 'catalogue') show('catalogue', true, true, true);
    get('#search').focus();
    return;
  }
  if (screen !== 'catalogue' || !(event.target instanceof HTMLElement)) return;
  const target = event.target;
  if (target.id !== 'search' && !target.dataset.promptId) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    moveSelection(event.key === 'ArrowDown' ? 1 : -1, target.dataset.promptId);
  }
  if (event.key === 'Enter' && document.querySelector('[data-prompt-id]')) {
    event.preventDefault();
    const id = target.dataset.promptId ?? firstResult()?.id;
    if (id) {
      selectTask(id);
      route('studio');
    }
  }
  if (event.key === 'Escape') {
    if (target.id === 'search') {
      get<HTMLInputElement>('#search').value = '';
      setQuery('');
    } else get('#search').focus();
  }
});
if (compact) {
  const fine = matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  );
  let last: HTMLElement | null = null,
    frame = 0,
    clientX = 0,
    clientY = 0;
  const clearLight = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last?.removeAttribute('data-lit');
    last = null;
  };
  document.addEventListener(
    'pointermove',
    (event) => {
      const next =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('.material')
          : null;
      if (next !== last) clearLight();
      if (
        !next ||
        !fine.matches ||
        document.documentElement.dataset.objects === 'off'
      )
        return;
      last = next;
      clientX = event.clientX;
      clientY = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!last?.isConnected) return;
        const rect = last.getBoundingClientRect();
        last.style.setProperty(
          '--beam-x',
          ((clientX - rect.x) / rect.width) * 100 + '%',
        );
        last.style.setProperty(
          '--beam-y',
          ((clientY - rect.y) / rect.height) * 100 + '%',
        );
        last.setAttribute('data-lit', '');
      });
    },
    { passive: true },
  );
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) clearLight();
  });
  fine.addEventListener('change', clearLight);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearLight();
  });
  document.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLImageElement)
        event.target.closest('.material')?.setAttribute('data-failed', '');
    },
    true,
  );
}
window.addEventListener('popstate', () => {
  restoreCategory();
  show(readRoute(), false, true);
});
restoreCategory();
show(readRoute());
