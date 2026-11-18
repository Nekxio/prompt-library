import {
  addPassage,
  buildWorkshopTemplate,
  movePassagesAfterEdit,
  type Passage,
} from '../../src/lib/authoring.ts';
import { renderTemplate } from '../../src/lib/template.ts';
import {
  readWorkshopDraft,
  workshopRetention,
  workshopRetentionFailure,
  writeWorkshopDraft,
} from '../../src/scripts/workshop-draft.ts';
import { clearBindingTrace, traceBinding, signal, transfer } from './motion.ts';
import {
  button,
  concept,
  escape,
  get,
  icon,
  material,
  materialStyle,
  plural,
} from './ui.ts';

const sample = 'Préparez une note pour l’équipe produit.';
const liveSite = document.documentElement.hasAttribute('data-site');
const stored = liveSite ? readWorkshopDraft() : undefined;
let draftAvailable = stored?.available ?? false;
let source = stored?.draft?.source ?? sample;
let passages: Passage[] = stored?.draft?.passages ?? [];
const trial: Record<string, string> = {};
let selection = { start: 0, end: 0 };
let lastBinding = passages.at(-1);
let beforeEdit: number | undefined;
let undo: { source: string; passages: Passage[] } | undefined;
const retention = () =>
  draftAvailable ? workshopRetention : workshopRetentionFailure;
const saveDraft = () => {
  if (!liveSite) return true;
  draftAvailable = writeWorkshopDraft({ source, passages });
  const notice = get('#workshop-retention');
  if (notice.textContent !== retention()) notice.textContent = retention();
  return draftAvailable;
};
export const prepareExport = () => {
  if (saveDraft()) return true;
  get('#workshop-retention').textContent =
    'L’export ne peut pas reprendre le brouillon. Le navigateur a bloqué son enregistrement. Votre texte est toujours disponible ici.';
  return false;
};
window.addEventListener('pageshow', (event) => {
  if (!event.persisted || !draftAvailable) return;
  const { draft } = readWorkshopDraft();
  if (!draft || JSON.stringify(draft) === JSON.stringify({ source, passages }))
    return;
  ({ source, passages } = draft);
  selection = { start: 0, end: 0 };
  beforeEdit = undefined;
  undo = undefined;
  lastBinding = passages.at(-1);
  const field = document.querySelector<HTMLTextAreaElement>('#work-source');
  if (!field) return;
  field.value = source;
  get('#work-status').textContent = '';
  updateWorkshop();
});
const sourcePanel = () =>
  '<section class="work-source"><header class="panel-title">' +
  icon('file-text') +
  '<h2>Consigne source</h2></header><label class="sr-label" for="work-source">Consigne source</label><textarea id="work-source" rows="' +
  (concept === 'compact' ? '3' : '5') +
  '"></textarea>' +
  button(
    'select-sample',
    'Sélectionner « l’équipe produit »',
    'focus',
    'subtle',
  ) +
  (concept === 'compact'
    ? '<p class="selection-proof" id="selection-proof"><span></span></p>'
    : '') +
  '<div class="work-tools"><div><label for="field-label">Nom du champ</label><input id="field-label" class="input" placeholder="Destinataire"></div><button class="btn primary" data-action="bind">' +
  icon('link', 17) +
  '<span>Relier le passage</span></button></div><p id="work-status" role="status"></p></section>';
const exportPanel = () =>
  liveSite
    ? '<div class="work-export"><a class="link" href="/atelier/#exporter" data-workshop-export aria-describedby="workshop-retention">Exporter un modèle</a>' +
      '<p id="workshop-retention" role="status" tabindex="-1">' +
      retention() +
      '</p></div>'
    : '';
const linksPanel = () =>
  '<section class="work-links"><header class="panel-title">' +
  icon('link') +
  '<h2>Champs reliés</h2><span id="link-count"></span></header>' +
  (concept === 'compact'
    ? '<div id="work-links"></div><details id="passage-map" hidden><summary>Repérer les passages dans la consigne</summary><p id="source-proof" class="source-proof" hidden></p></details>'
    : '<p id="source-proof" class="source-proof" hidden></p><div id="work-links"></div>') +
  '</section>';
const outputPanel = () =>
  '<section class="work-preview"><header class="panel-title">' +
  icon('braces') +
  '<h2>Essai du modèle</h2></header><p class="work-result" id="work-result"></p><div id="trial-inputs"></div></section>';
export const workshopView = () =>
  '<div class="authoring" ' +
  (concept === 'compact' ? 'style="' + materialStyle('atelier') + '"' : '') +
  '><header class="studio-title"><div class="backline">' +
  button(
    'catalogue',
    'Catalogue',
    'arrow-left',
    'back',
    'data-catalogue-return',
  ) +
  '<span>Atelier</span></div>' +
  (concept === 'compact'
    ? '<div class="studio-head">' + material('atelier', 'link', true) + '<div>'
    : '') +
  '<h1 tabindex="-1">Composer un modèle</h1><p>Sélectionnez un passage de la consigne et reliez-le à un champ réutilisable.</p>' +
  (concept === 'compact' ? '</div></div>' : '') +
  '</header>' +
  '<div class="work-panels">' +
  sourcePanel() +
  (concept === 'compact'
    ? '<div class="work-review">' +
      outputPanel() +
      linksPanel() +
      exportPanel() +
      '</div>'
    : concept === 'cadence'
      ? outputPanel() + linksPanel()
      : linksPanel() + outputPanel()) +
  '</div></div>';
const preview = (rebuild = true) => {
  const panel = get('#work-result');
  if (!source.trim()) {
    panel.textContent = 'Saisissez une consigne pour voir son aperçu.';
    return;
  }
  try {
    const model = buildWorkshopTemplate(source, passages);
    const rendered = renderTemplate(model.template, trial);
    const ordered = passages.toSorted((a, b) => a.start - b.start);
    const marks = panel.querySelectorAll('mark');
    let occurrence = 0;
    const fragment = rebuild ? document.createDocumentFragment() : null;
    for (const [index, part] of rendered.parts.entries()) {
      const field = model.template.parts[index];
      if (field?.kind !== 'field') {
        fragment?.append(part.text);
        continue;
      }
      const mark = rebuild
        ? document.createElement('mark')
        : marks[occurrence]!;
      const passage = ordered[occurrence++]!;
      mark.toggleAttribute('data-bound', passage === lastBinding);
      const text = part.unresolved ? passage.label : part.text;
      if (mark.textContent !== text) mark.textContent = text;
      fragment?.append(mark);
    }
    if (fragment) panel.replaceChildren(fragment);
  } catch (error) {
    panel.textContent =
      error instanceof Error ? error.message : 'Vérifiez la consigne.';
  }
};
const updateWorkshop = () => {
  const definitions = Array.from(
    new Map(passages.map((p) => [p.name, p])).values(),
  );
  const proof = get('#source-proof');
  proof.hidden = !passages.length;
  if (concept === 'compact') get('#passage-map').hidden = !passages.length;
  let end = 0;
  const fragments: Node[] = [];
  for (const passage of passages.toSorted((a, b) => a.start - b.start)) {
    const index = passages.indexOf(passage);
    fragments.push(document.createTextNode(source.slice(end, passage.start)));
    const link = document.createElement('button');
    link.type = 'button';
    link.className = 'linked-phrase';
    link.dataset.locate = String(index);
    link.textContent = source.slice(passage.start, passage.end);
    fragments.push(link);
    end = passage.end;
  }
  proof.replaceChildren(
    ...fragments,
    document.createTextNode(source.slice(end)),
  );
  get('#link-count').textContent = plural(passages.length, 'passage');
  get('#work-links').innerHTML = passages.length
    ? passages
        .map(
          (p, i) =>
            '<button class="passage-link" data-passage="' +
            i +
            '">' +
            icon('circle-dot', 17) +
            '<span><b>' +
            escape(p.label) +
            '</b><small>« ' +
            escape(source.slice(p.start, p.end)) +
            ' »</small></span>' +
            icon('arrow-up-right', 15) +
            '</button>',
        )
        .join('')
    : '<p class="work-empty">Les passages apparaîtront ici après leur association.</p>';
  if (undo)
    get('#work-links').insertAdjacentHTML(
      'beforeend',
      button('undo', 'Annuler la dernière modification', 'undo-2', 'subtle'),
    );
  get('#trial-inputs').innerHTML = definitions
    .map(
      (f, i) =>
        '<label tabindex="-1" for="trial-' +
        i +
        '"><span' +
        (f.name === lastBinding?.name ? ' data-bound' : '') +
        '>Essayer ' +
        escape(f.label) +
        '</span></label><input class="input" id="trial-' +
        i +
        '" data-trial="' +
        f.name +
        '" value="' +
        escape(trial[f.name] ?? '') +
        '" placeholder="Valeur d’essai">',
    )
    .join('');
  get<HTMLButtonElement>('[data-action="select-sample"]').hidden =
    !source.includes('l’équipe produit') ||
    passages.some((p) => source.slice(p.start, p.end) === 'l’équipe produit');
  preview();
  updateSelection();
};
export const mountWorkshop = () => {
  get<HTMLTextAreaElement>('#work-source').value = source;
  updateWorkshop();
};
export const updateSelection = () => {
  if (concept !== 'compact') return;
  const proof = get('#selection-proof span');
  const passage = source.slice(selection.start, selection.end);
  const linked = !passage && lastBinding && passages.includes(lastBinding);
  proof.toggleAttribute('data-bound', Boolean(linked));
  proof.textContent = passage
    ? 'Sélection : « ' + passage + ' »'
    : lastBinding && passages.includes(lastBinding)
      ? '« ' +
        source.slice(lastBinding.start, lastBinding.end) +
        ' » → ' +
        lastBinding.label
      : 'Sélectionnez le texte à transformer en champ.';
  const bind = get<HTMLButtonElement>('[data-action="bind"]');
  bind.disabled =
    !passage.trim() || !get<HTMLInputElement>('#field-label').value.trim();
};
export const rememberSelection = () => {
  const el = get<HTMLTextAreaElement>('#work-source');
  selection = { start: el.selectionStart, end: el.selectionEnd };
  updateSelection();
};
export const beforeSourceEdit = () => {
  beforeEdit = get<HTMLTextAreaElement>('#work-source').selectionStart;
};
export const editSource = (value: string) => {
  clearBindingTrace();
  const moved = movePassagesAfterEdit(source, value, passages, beforeEdit);
  if (moved.length < passages.length) {
    undo = { source, passages };
    get('#work-status').textContent =
      'Le passage modifié a été libéré. Vous pouvez annuler.';
  }
  beforeEdit = undefined;
  source = value;
  passages = moved;
  updateWorkshop();
  saveDraft();
};
export const selectRange = (start: number, end: number) => {
  const control = get<HTMLTextAreaElement>('#work-source');
  transfer(control);
  control.setSelectionRange(start, end);
  rememberSelection();
  signal(control, 'link');
};
export const exampleRange = () => {
  const start = source.indexOf('l’équipe produit');
  if (start >= 0) selectRange(start, start + 'l’équipe produit'.length);
};
export const restorePassage = (index: number) => {
  const p = passages[index];
  if (p) selectRange(p.start, p.end);
};
export const bind = (keyboard: boolean) => {
  const label = get<HTMLInputElement>('#field-label'),
    el = get<HTMLTextAreaElement>('#work-source');
  if (el.selectionEnd > el.selectionStart) rememberSelection();
  try {
    const existing = passages.find((p) => p.label === label.value.trim());
    const next = addPassage(
      source,
      passages,
      selection.start,
      selection.end,
      existing ? { reuse: existing.name } : { label: label.value },
    );
    undo = { source, passages };
    passages = next;
    label.value = '';
    const linked = next.find((item) => item.start === selection.start)!;
    lastBinding = linked;
    if (concept === 'compact') {
      el.setSelectionRange(selection.end, selection.end);
      selection = { start: selection.end, end: selection.end };
    }
    updateWorkshop();
    saveDraft();
    const status = get('#work-status');
    status.textContent = 'Passage relié à « ' + linked.label + ' ».';
    if (concept === 'compact') {
      const field = get<HTMLInputElement>('[data-trial="' + linked.name + '"]');
      const caption = field.labels![0]!;
      transfer(keyboard ? field : caption, field);
      traceBinding([
        get('#selection-proof span'),
        get('#work-result [data-bound]'),
        caption.querySelector<HTMLElement>('span')!,
      ]);
    } else signal(get('#work-links'), 'link');
  } catch (error) {
    get('#work-status').textContent =
      error instanceof Error ? error.message : 'Vérifiez la sélection.';
  }
};
export const undoWorkshop = () => {
  if (!undo) return;
  clearBindingTrace();
  source = undo.source;
  passages = undo.passages;
  lastBinding = undefined;
  undo = undefined;
  get<HTMLTextAreaElement>('#work-source').value = source;
  updateWorkshop();
  saveDraft();
  get('#work-status').textContent = 'Modification annulée.';
  get('#work-source').focus();
};
export const updateTrial = (name: string, value: string) => {
  trial[name] = value;
  preview(false);
};
