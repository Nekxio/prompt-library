import { markdownPreview } from '../../src/lib/markdown-preview.ts';
import {
  describeMissingFields,
  hasAnswers,
} from '../../src/lib/preparation.ts';
import { promptPreferences } from '../../src/lib/prompt-preferences.ts';
import {
  choiceLabel,
  renderTemplate,
  requiresAnswer,
  type FieldDefinition,
  type FieldValues,
} from '../../src/lib/template.ts';
import { selected } from './catalogue.ts';
import { haptic, signal, transfer } from './motion.ts';
import {
  announce,
  button,
  concept,
  escape,
  get,
  icon,
  material,
  materialStyle,
  task,
} from './ui.ts';

const drafts = new Map<string, FieldValues>();
const retouches = new Map<string, string>();
const freeText = () => retouches.get(selected().id);
const answers = () => {
  const key = selected().id;
  if (!drafts.has(key)) drafts.set(key, {});
  return drafts.get(key)!;
};
let active = '';
let sourceOccurrence: HTMLElement | null = null;
let erasedAnswers: FieldValues | undefined;
let revision = 0;
let copyAttempt = 0;
let feedbackTimer = 0;
const status = (text: string) => {
  get('#copy-status').textContent = text;
};
const draftCopied = 'Brouillon copié';
const copyLabel = (label?: string) =>
  concept === 'compact'
    ? '<span class="copy-label"><span>' +
      (label ?? 'Copier<span class="copy-detail"> le prompt</span>') +
      '</span><span class="copy-sizing" aria-hidden="true">' +
      draftCopied +
      '</span></span>'
    : '<span>' + (label ?? 'Copier le prompt') + '</span>';
const clearCopy = () => {
  revision++;
  window.clearTimeout(feedbackTimer);
  const control = get('[data-action="copy"]');
  control.innerHTML = icon('copy', 18) + copyLabel();
  if (concept === 'compact')
    control.setAttribute('aria-label', 'Copier le prompt');
  control.removeAttribute('data-success');
  control.removeAttribute('aria-busy');
  status('');
};
const fieldText = (value: FieldValues[string] | undefined) =>
  Array.isArray(value)
    ? value.join('\n\n')
    : typeof value === 'string'
      ? value
      : '';
const inputFor = (field: FieldDefinition) => {
  const value = answers()[field.name];
  const attrs =
    ' id="field-' +
    field.name +
    '" data-field="' +
    field.name +
    '" aria-describedby="help-' +
    field.name +
    '"';
  if (field.checkedText !== undefined)
    return (
      '<input type="checkbox"' +
      attrs +
      (value === true ? ' checked' : '') +
      '>'
    );
  if (field.choices)
    return (
      '<select' +
      attrs +
      '>' +
      (!field.commandTabs
        ? '<option value="">' +
          escape(field.emptyChoiceLabel ?? 'Choisissez une valeur') +
          '</option>'
        : '') +
      field.choices
        .map(
          (v) =>
            '<option value="' +
            escape(v) +
            '"' +
            (value === v ? ' selected' : '') +
            '>' +
            escape(choiceLabel(field, v)) +
            '</option>',
        )
        .join('') +
      '</select>'
    );
  return (
    '<textarea rows="' +
    (field.repeatable ? '2' : '3') +
    '"' +
    attrs +
    ' placeholder="' +
    (field.repeatable
      ? 'Une source par paragraphe'
      : 'Saisissez votre réponse') +
    '">' +
    escape(fieldText(value)) +
    '</textarea>'
  );
};
const fieldRow = (field: FieldDefinition, index: number) =>
  '<div class="field" data-name="' +
  field.name +
  '"><label for="field-' +
  field.name +
  '"><span class="port-number">' +
  String(index + 1).padStart(2, '0') +
  '</span>' +
  escape(field.label) +
  '</label>' +
  inputFor(field) +
  '<small id="help-' +
  field.name +
  '">' +
  escape(
    field.help ??
      (requiresAnswer(field) ? 'Champ requis.' : 'Champ facultatif.'),
  ) +
  '</small><button type="button" class="reveal" data-reveal="' +
  field.name +
  '">' +
  icon('crosshair', 14) +
  'Voir dans le document</button></div>';
const fieldPanel = () =>
  '<section id="fields" class="field-panel"><header class="panel-title">' +
  icon('sliders-horizontal') +
  '<h2>Paramètres</h2></header>' +
  (concept !== 'volume'
    ? '<div class="param-switch">' +
      selected()
        .fields.map(
          (f) =>
            '<button type="button" data-pick-field="' +
            f.name +
            '">' +
            (concept === 'compact'
              ? '<span aria-hidden="true" class="field-marker"></span>'
              : '') +
            escape(f.label.replace(' (facultatif)', '')) +
            '</button>',
        )
        .join('') +
      '</div>'
    : '') +
  '<div class="field-stack">' +
  selected().fields.map(fieldRow).join('') +
  '</div></section>';
const documentTools = () =>
  '<div class="document-tools">' +
  button(
    'focus',
    'Concentration',
    'focus',
    'tool-control',
    'aria-pressed="false" aria-label="Mode concentration"',
  ) +
  (concept === 'compact'
    ? button('reset-fields', 'Effacer les réponses', 'eraser', 'tool-control')
    : '') +
  '</div>';
const docPanel = () =>
  '<section class="document-panel" id="document"><header class="panel-title">' +
  icon('file-text') +
  '<h2 id="document-title" tabindex="-1">Document</h2>' +
  documentTools() +
  '</header><div class="doc-paper"><div class="doc-heading"><span class="file-name">' +
  escape(selected().slug) +
  '.md</span>' +
  button('retouch', 'Retoucher', 'pencil', 'subtle') +
  '</div><div class="document-text" id="output"></div><div class="copy-signal" aria-hidden="true"></div></div></section>';
export const studioView = () => {
  active = selected().fields[0]?.name ?? '';
  sourceOccurrence = null;
  erasedAnswers = undefined;
  revision++;
  copyAttempt++;
  const p = selected();
  const toolbar =
    '<div class="studio-actions"><button type="button" class="tool-control" data-action="read-document">' +
    icon('file-text', 16) +
    '<span>Lire le document</span></button><span id="completion"></span>' +
    button('copy', 'Copier le prompt', 'copy', 'primary') +
    '</div>';
  if (concept === 'compact')
    return (
      '<div class="composition" data-mobile-pane="document" style="' +
      materialStyle(p.id) +
      '"><header class="studio-title"><div class="backline">' +
      button(
        'catalogue',
        'Catalogue',
        'arrow-left',
        'back',
        'data-catalogue-return',
      ) +
      '<span>Studio de composition</span></div><div class="studio-head">' +
      material(p.id, task(p).glyph, true) +
      '<div><h1 tabindex="-1">' +
      escape(p.title) +
      '</h1><p>' +
      escape(task(p).outcome) +
      (document.documentElement.hasAttribute('data-site')
        ? ' <a href="/prompts/' + escape(p.slug) + '/">Fiche détaillée</a>'
        : '') +
      '</p></div></div></header>' +
      '<div class="studio-actions"><div class="pane-switch" role="group" aria-label="Vue du studio"><button type="button" class="tool-control" data-action="pane-document" aria-controls="document" aria-pressed="true">' +
      icon('file-text', 15) +
      'Document</button><button type="button" class="tool-control" data-action="pane-fields" aria-controls="fields" aria-pressed="false">' +
      icon('sliders-horizontal', 15) +
      'Paramètres <span class="pane-progress" aria-hidden="true"></span></button></div><span class="completion-wrap"><span aria-hidden="true" class="completion-track"></span><span id="completion"></span></span>' +
      '<button type="button" class="btn primary" data-action="copy" aria-label="Copier le prompt">' +
      icon('copy', 18) +
      copyLabel() +
      '</button>' +
      '</div><div class="copy-feedback" id="copy-status" role="status"></div><div class="studio-panels">' +
      docPanel() +
      fieldPanel() +
      '</div></div>'
    );
  return (
    '<div class="composition"><header class="studio-title"><div class="backline">' +
    button(
      'catalogue',
      'Catalogue',
      'arrow-left',
      'back',
      'data-catalogue-return',
    ) +
    '<span>Studio</span></div><div class="title-line">' +
    '<span class="studio-identity ink-' +
    p.id +
    '"><img alt="" width="55" height="55" src="media/' +
    (concept === 'cadence' && (p.id === 'p-017' || p.id === 'p-010')
      ? 'cadence-' + (p.id === 'p-017' ? 'blue' : 'coral')
      : p.id) +
    '.webp"></span>' +
    '<h1 tabindex="-1">' +
    escape(p.title) +
    '</h1></div><p>' +
    escape(p.descriptionParagraphs[0]!) +
    '</p></header>' +
    toolbar +
    '<div class="copy-feedback" id="copy-status" role="status"></div>' +
    '<div class="studio-panels">' +
    (concept === 'cadence'
      ? docPanel() + fieldPanel()
      : fieldPanel() + docPanel()) +
    '</div></div>'
  );
};
const sectionPrefix = (field: FieldDefinition) =>
  /^(?:[ \t]*\r?\n)+/.exec(
    field.optionalPrefix ?? field.checkedText ?? '',
  )?.[0];
const documentParts = () => {
  const { fields, template } = selected();
  const sections = new Set(
    fields.filter(sectionPrefix).map((field) => field.name),
  );
  const blockField = (name: string, index: number) => {
    if (sections.has(name)) return true;
    const previous = template.parts[index - 1];
    const next = template.parts[index + 1];
    return (
      (!previous ||
        (previous.kind === 'text' && /\n[ \t]*$/.test(previous.text))) &&
      (!next ||
        (next.kind === 'text'
          ? /^[ \t]*\r?\n/.test(next.text)
          : sections.has(next.name)))
    );
  };
  const parts = markdownPreview(
    template.parts.map((part, index) =>
      part.kind === 'text'
        ? {
            text:
              concept === 'compact' && index === 0
                ? part.text.replace(/^\r?\n/, '')
                : part.text,
            unresolved: false,
          }
        : { text: '\ufffc', unresolved: false, field: part.name, index },
    ),
  );
  let html = '';
  let section = '';
  for (const { text, field, index, syntax } of parts) {
    if (section && syntax !== 'heading') {
      html += '</' + section + '>';
      section = '';
    }
    if (field) {
      html +=
        '<button type="button" class="variable" data-part="' +
        field +
        '" data-part-index="' +
        index +
        '"' +
        (concept === 'compact' && blockField(field, index)
          ? ' data-block'
          : '') +
        '></button>';
    } else if (syntax === 'heading' && !section) {
      const marker = /^ {0,3}#{1,6}[ \t]*/.exec(text)?.[0] ?? '';
      section = 'h' + Math.max(3, marker.trim().length);
      html +=
        '<' +
        section +
        ' class="markdown-heading"><span class="markdown-marker" aria-hidden="true">' +
        escape(marker) +
        '</span>' +
        escape(text.slice(marker.length));
    } else html += escape(text);
  }
  return html + (section ? '</' + section + '>' : '');
};
export const updateDocument = (rebuild = false) => {
  const p = selected(),
    rendered = renderTemplate(p.template, answers());
  const out = get('#output');
  const retouch = freeText();
  if (rebuild || !out.childNodes.length) {
    if (retouch === undefined) out.innerHTML = documentParts();
    else showRetouch(retouch);
  }
  for (const element of out.querySelectorAll<HTMLButtonElement>(
    '[data-part-index]',
  )) {
    const value = rendered.parts[Number(element.dataset.partIndex)]!;
    const field = p.fields.find((f) => f.name === element.dataset.part)!;
    const label = field.label.replace(' (facultatif)', '');
    const prefix = element.hasAttribute('data-block') && sectionPrefix(field);
    const content =
      prefix && value.text.startsWith(prefix)
        ? value.text.slice(prefix.length)
        : value.text;
    const text = value.unresolved
      ? label + ' · à compléter'
      : content || '+ ' + label;
    if (element.textContent !== text) element.textContent = text;
    element.dataset.state = value.unresolved
      ? 'missing'
      : value.text
        ? 'filled'
        : 'optional';
    element.setAttribute('aria-label', text + ' · Modifier ' + field.label);
  }
  if (concept === 'compact') {
    updateResetControl();
    for (const chip of document.querySelectorAll<HTMLElement>(
      '[data-pick-field]',
    )) {
      const field = p.fields.find((f) => f.name === chip.dataset.pickField)!;
      const filled = Boolean(answers()[field.name]?.toString().trim());
      chip.toggleAttribute('data-filled', filled);
      chip.setAttribute(
        'aria-label',
        field.label + (filled ? ' · renseigné' : ''),
      );
    }
  }
  if (rebuild) activate(active, false);
  const required = p.fields.filter(requiresAnswer);
  if (concept === 'compact')
    get('.completion-track').style.setProperty(
      '--progress',
      required.length
        ? String(
            (required.length - rendered.invalidFields.length) / required.length,
          )
        : '1',
    );
  get('#completion').textContent = required.length
    ? required.length -
      rendered.invalidFields.length +
      '/' +
      required.length +
      ' requis'
    : 'Prêt à copier';
  if (concept === 'compact') {
    const filled = required.length - rendered.invalidFields.length;
    get('.pane-progress').textContent = required.length
      ? filled + '/' + required.length
      : '';
    get('[data-action="pane-fields"]').setAttribute(
      'aria-label',
      'Paramètres ' +
        (required.length
          ? filled + '/' + required.length + ' · champs requis renseignés'
          : '· prêt à copier'),
    );
  }
};
const updateResetControl = () => {
  if (concept !== 'compact') return;
  const control = get<HTMLButtonElement>('[data-action="reset-fields"]');
  const label = erasedAnswers
    ? 'Restaurer les réponses'
    : 'Effacer les réponses';
  if (control.textContent !== label)
    control.innerHTML =
      icon(erasedAnswers ? 'undo-2' : 'eraser', 18) +
      '<span>' +
      label +
      '</span>';
  control.setAttribute(
    'aria-disabled',
    String(
      freeText() !== undefined || (!erasedAnswers && !hasAnswers(answers())),
    ),
  );
};
export const resetFields = () => {
  if (
    get('[data-action="reset-fields"]').getAttribute('aria-disabled') === 'true'
  )
    return;
  const restored = Boolean(erasedAnswers);
  const previous = answers();
  const values = erasedAnswers ?? {};
  erasedAnswers = restored ? undefined : previous;
  drafts.set(selected().id, values);
  for (const field of selected().fields) {
    const control = get<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >('[data-field="' + field.name + '"]');
    if (control instanceof HTMLInputElement)
      control.checked = values[field.name] === true;
    else
      control.value = field.commandTabs
        ? String(values[field.name] ?? field.choices![0])
        : fieldText(values[field.name]);
  }
  clearCopy();
  updateDocument();
  announce(restored ? 'Réponses restaurées.' : 'Réponses effacées.');
};
export const selectPane = (pane: 'document' | 'fields', focus = false) => {
  if (concept !== 'compact') return;
  const studio = get('.composition');
  studio.dataset.mobilePane = pane;
  if (pane === 'fields') {
    setConcentration(false);
  }
  for (const entry of ['document', 'fields'])
    get('[data-action="pane-' + entry + '"]').setAttribute(
      'aria-pressed',
      String(entry === pane),
    );
  if (focus) {
    const target =
      pane === 'fields'
        ? document.querySelector<HTMLElement>('[data-field="' + active + '"]')
        : get('#document-title');
    if (target) transfer(target);
  }
};
export const activate = (
  name: string,
  fromDocument: boolean,
  occurrence?: HTMLElement,
) => {
  if (fromDocument) {
    const current = occurrence ?? document.activeElement;
    if (current instanceof HTMLElement && current.dataset.part === name)
      sourceOccurrence = current;
    selectPane('fields');
    setConcentration(false);
  }
  const changed = name !== active;
  active = name;
  for (const chip of document.querySelectorAll<HTMLElement>(
    '[data-pick-field]',
  ))
    chip.setAttribute('aria-pressed', String(chip.dataset.pickField === name));
  for (const field of document.querySelectorAll<HTMLElement>('[data-name]'))
    field.toggleAttribute('data-linked', field.dataset.name === name);
  for (const part of document.querySelectorAll<HTMLElement>('[data-part]')) {
    const linked = part.dataset.part === name;
    part.toggleAttribute('data-linked', linked);
    if (linked && changed) signal(part, 'link');
  }
  if (fromDocument) transfer(get('[data-field="' + name + '"]'));
};
export const editField = (
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
) => {
  erasedAnswers = undefined;
  const field = selected().fields.find((f) => f.name === el.dataset.field)!;
  const values = answers();
  values[field.name] =
    el instanceof HTMLInputElement && el.type === 'checkbox'
      ? el.checked
      : field.repeatable
        ? el.value.split(/\n\s*\n/)
        : el.value;
  clearCopy();
  updateDocument();
  activate(field.name, false);
};
export const revealPart = (name: string) => {
  activate(name, false);
  selectPane('document');
  const part =
    sourceOccurrence?.isConnected && sourceOccurrence.dataset.part === name
      ? sourceOccurrence
      : get<HTMLElement>('[data-part="' + name + '"]');
  if (part) transfer(part);
};
const setConcentration = (on: boolean) => {
  get('.composition').toggleAttribute('data-focused', on);
  const control = get('[data-action="focus"]');
  control.setAttribute('aria-pressed', String(on));
  control.setAttribute(
    'aria-label',
    on ? 'Quitter la concentration' : 'Mode concentration',
  );
  control.querySelector('span')!.textContent = on
    ? 'Quitter la concentration'
    : 'Concentration';
};
export const focusMode = () => {
  const on = !get('.composition').hasAttribute('data-focused');
  setConcentration(on);
  const current = document.activeElement;
  if (!on && !(current instanceof HTMLElement && current.closest('#output'))) {
    transfer(get('[data-action="focus"]'));
  }
  announce(
    on
      ? 'Mode concentration activé. Échap pour quitter.'
      : 'Mode concentration quitté.',
  );
};
export const readDocument = () => {
  const heading = get('#document-title');
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: 'start', behavior: 'instant' });
};
const setRetouchMode = (editing: boolean) => {
  const control = get('[data-action="retouch"]');
  get('#fields').toggleAttribute('inert', editing);
  if (concept === 'compact')
    get<HTMLButtonElement>('[data-action="pane-fields"]').disabled = editing;
  control.innerHTML = editing
    ? icon('undo-2', 16) + '<span>Réinitialiser la retouche</span>'
    : icon('pencil', 16) + '<span>Retoucher</span>';
  if (editing) control.title = 'Revenir au document des paramètres';
  else control.removeAttribute('title');
  updateResetControl();
};
const showRetouch = (text: string, focus = false) => {
  get('#output').innerHTML =
    '<textarea class="textarea" aria-label="Texte libre du prompt" id="free-text" rows="16"></textarea>';
  const field = get<HTMLTextAreaElement>('#free-text');
  field.value = text;
  setRetouchMode(true);
  if (focus) field.focus();
};
export const retouchDocument = () => {
  clearCopy();
  if (freeText() === undefined) {
    const text = renderTemplate(selected().template, answers()).text;
    retouches.set(selected().id, text);
    showRetouch(text, true);
  } else {
    retouches.delete(selected().id);
    setRetouchMode(false);
    updateDocument(true);
    get('[data-action="retouch"]').focus();
    announce(
      'Retouche réinitialisée. Les réponses aux paramètres sont conservées.',
    );
  }
};
export const editFree = (value: string) => {
  retouches.set(selected().id, value);
  clearCopy();
};
export const copyDocument = async () => {
  const rendered = renderTemplate(selected().template, answers());
  const retouch = freeText();
  const value = retouch ?? rendered.text;
  const missing =
    retouch === undefined
      ? describeMissingFields(rendered.invalidFields.length)
      : value.includes('[À compléter]')
        ? 'Le texte contient encore la mention [À compléter].'
        : '';
  const control = get('[data-action="copy"]');
  if (control.hasAttribute('aria-busy')) return;
  if (control.hasAttribute('data-success')) clearCopy();
  const request = ++copyAttempt,
    version = revision;
  if (concept === 'compact') control.setAttribute('aria-busy', 'true');
  try {
    await navigator.clipboard.writeText(value);
    if (request !== copyAttempt || version !== revision || !control.isConnected)
      return;
    control.removeAttribute('aria-busy');
    control.dataset.success = 'true';
    const confirmation =
      missing && concept === 'compact' ? draftCopied : 'Copié';
    if (concept === 'compact') control.setAttribute('aria-label', confirmation);
    control.innerHTML = icon('check', 18) + copyLabel(confirmation);
    if (document.documentElement.hasAttribute('data-site'))
      promptPreferences.recordCopy(selected().id);
    status(missing ? draftCopied + '. ' + missing : 'Prompt copié.');
    signal(control, 'copy');
    haptic('success');
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(
      () => {
        if (control.isConnected) clearCopy();
      },
      missing ? 5000 : 1900,
    );
  } catch {
    if (request !== copyAttempt || version !== revision || !control.isConnected)
      return;
    control.removeAttribute('aria-busy');
    const dialog = get<HTMLDialogElement>('#settings');
    dialog.innerHTML =
      '<h2 id="prefs-title">Copier manuellement</h2><p>Le navigateur a refusé la copie. Le texte est sélectionné. Utilisez la commande Copier de votre appareil.</p><textarea id="manual" aria-label="Prompt à copier" rows="8"></textarea>' +
      button('close-settings', 'Fermer', 'x');
    get<HTMLTextAreaElement>('#manual').value = value;
    dialog.showModal();
    get<HTMLTextAreaElement>('#manual').select();
  }
};
