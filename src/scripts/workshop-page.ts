import {
  addPassage,
  buildWorkshopTemplate,
  downloadSource,
  MetadataError,
  movePassagesAfterEdit,
  PassageError,
  suggestSlug,
  type CatalogueAddress,
  type Passage,
} from '../lib/authoring';
import { agents } from '../lib/taxonomy';
import type { FieldDefinition } from '../lib/template';
import { feedbackToast } from './feedback-toast';
import { renderPreview } from './render-preview';
import {
  readWorkshopDraft,
  workshopRetention,
  workshopRetentionFailure,
  writeWorkshopDraft,
} from './workshop-draft';

type SourceSelection = { start: number; end: number };
type SourceEdit = {
  before: string;
  after: string;
  passages: Passage[];
  selection: SourceSelection;
};

const saveMarkdown = (text: string, slug: string) => {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/markdown;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = slug + '.md';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const activateWorkshop = (root: HTMLElement) => {
  const element = <T extends HTMLElement = HTMLElement>(id: string) =>
    root.querySelector<T>('#workshop-' + id)!;
  const catalogue = JSON.parse(root.dataset.addresses!) as CatalogueAddress[];
  const source = element<HTMLTextAreaElement>('source');
  const choice = element<HTMLSelectElement>('choice');
  const fieldName = element<HTMLInputElement>('name');
  const add = element<HTMLButtonElement>('add');
  const addLabel = element('add-label');
  const undo = element<HTMLButtonElement>('undo');
  const undoLabel = element('undo-label');
  const fieldStatus = element('field-status');
  const example = element<HTMLButtonElement>('example');
  const specimen = element('specimen');
  const sample = element('sample');
  const associations = element('associations');
  const passageList = element('passages');
  const passageTemplate = element<HTMLTemplateElement>('passage');
  const errorMessage = element('error');
  const answers = element('answers');
  const preview = element('preview');
  const empty = element('empty');
  const form = element<HTMLFormElement>('export-form');
  const toast = feedbackToast(root);
  const title = element<HTMLInputElement>('title');
  const slug = element<HTMLInputElement>('slug');
  const description = element<HTMLTextAreaElement>('description');
  const category = element<HTMLSelectElement>('category');
  const id = 'modele-' + crypto.randomUUID();
  const stored = readWorkshopDraft();
  let draftAvailable = stored.available;
  if (stored.draft) source.value = stored.draft.source;
  let original = source.value;
  let selectionBeforeEdit: SourceSelection | undefined;
  let releasedEdit: SourceEdit | undefined;
  let suggestedSlug = '';
  let passages = stored.draft?.passages ?? [];
  let model: ReturnType<typeof buildWorkshopTemplate> | undefined;
  let displayedFields: FieldDefinition[] = [];
  let invalid: { control: HTMLElement; description: string | null } | undefined;
  const trialAnswers = new Map<string, string>();
  const showRetention = () => {
    const notice = element('retention');
    const text = draftAvailable ? workshopRetention : workshopRetentionFailure;
    if (notice.textContent !== text) notice.textContent = text;
  };
  const saveDraft = () => {
    draftAvailable = writeWorkshopDraft({ source: source.value, passages });
    showRetention();
  };

  const showPreview = () => {
    if (!model) return;
    renderPreview(preview, model.template, Object.fromEntries(trialAnswers));
  };

  const syncChoice = () => {
    element('name-field').hidden = !!choice.value;
    addLabel.textContent = choice.value
      ? 'Réutiliser le champ'
      : 'Créer le champ';
  };

  const showFields = (fields: FieldDefinition[]) => {
    if (
      fields.length === displayedFields.length &&
      fields.every(({ name, label }, index) => {
        const displayed = displayedFields[index];
        return displayed.name === name && displayed.label === label;
      })
    )
      return;

    displayedFields = fields;
    const selected = choice.value;
    const answerTemplate = element<HTMLTemplateElement>('answer');
    answers.replaceChildren();
    choice.replaceChildren(new Option('Nouveau champ', ''));
    for (const { name, label } of fields) {
      const row = answerTemplate.content.cloneNode(true) as DocumentFragment;
      const input = row.querySelector('textarea')!;
      const caption = row.querySelector('label')!;
      input.name = name;
      input.id = 'essai-' + name;
      input.value = trialAnswers.get(name) ?? '';
      caption.htmlFor = input.id;
      caption.textContent = label;
      answers.append(row);
      choice.add(new Option(label, name));
    }
    choice.value = fields.some(({ name }) => name === selected) ? selected : '';
    element('reuse').hidden = answers.hidden = !fields.length;
    syncChoice();
  };

  const selectPassage = (start: number, end: number) => {
    source.focus();
    source.setSelectionRange(start, end);
  };

  const showPassages = () => {
    associations.hidden = !passages.length;
    const items = passages.map(({ start, end, label }, index) => {
      const row = passageTemplate.content.cloneNode(true) as DocumentFragment;
      const button = row.querySelector('button')!;
      button.dataset.passage = String(index);
      button.querySelector('q')!.textContent = source.value.slice(start, end);
      button.querySelector('span')!.textContent = label;
      return row;
    });
    passageList.replaceChildren(...items);
  };

  passageList.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('button[data-passage]');
    if (!button) return;
    const passage = passages[Number(button.dataset.passage)];
    if (passage) selectPassage(passage.start, passage.end);
  });

  const refresh = () => {
    example.hidden = specimen.hidden = source.value.length > 0;
    showPassages();
    const retainedNames = new Set(
      [...passages, ...(releasedEdit?.passages ?? [])].map(({ name }) => name),
    );
    for (const name of trialAnswers.keys())
      if (!retainedNames.has(name)) trialAnswers.delete(name);
    model = undefined;
    empty.textContent =
      'L’aperçu apparaîtra dès que vous aurez saisi votre consigne.';
    if (source.value.trim()) {
      try {
        model = buildWorkshopTemplate(source.value, passages);
      } catch (error) {
        empty.textContent = (error as Error).message;
      }
    }
    showFields(model?.template.fields ?? []);
    preview.hidden = !model;
    empty.hidden = !!model;
    const hasSourceUndo = releasedEdit?.after === source.value;
    undoLabel.textContent = hasSourceUndo
      ? 'Annuler la modification de la consigne'
      : 'Annuler le dernier passage';
    undo.hidden = !passages.length && !hasSourceUndo;
    showPreview();
  };

  const clearError = () => {
    if (!invalid) return;
    const { control, description } = invalid;
    control.removeAttribute('aria-invalid');
    if (description) control.setAttribute('aria-describedby', description);
    else control.removeAttribute('aria-describedby');
    errorMessage.hidden = true;
    errorMessage.textContent = '';
    invalid = undefined;
  };

  const showError = (control: HTMLElement, message: string) => {
    clearError();
    toast.clear();
    const description = control.getAttribute('aria-describedby');
    invalid = { control, description };
    control.setAttribute('aria-invalid', 'true');
    control.setAttribute(
      'aria-describedby',
      description ? `${description} ${errorMessage.id}` : errorMessage.id,
    );
    control.before(errorMessage);
    errorMessage.hidden = false;
    errorMessage.textContent = message;
    control.focus();
    errorMessage.scrollIntoView({ block: 'nearest' });
  };

  const clearFeedback = () => {
    clearError();
    toast.clear();
  };

  const restoreSourceEdit = ({
    before,
    passages: previous,
    selection,
  }: SourceEdit) => {
    if (source.value !== before) source.value = before;
    original = before;
    releasedEdit = undefined;
    selectionBeforeEdit = undefined;
    passages = previous;
    fieldStatus.textContent = '';
    clearFeedback();
    refresh();
    saveDraft();
    source.focus();
    source.setSelectionRange(selection.start, selection.end);
    toast.show('Consigne et champs restaurés.');
  };

  example.addEventListener('click', () => {
    if (source.value) return;
    source.value = sample.textContent.trim();
    original = source.value;
    const passage = sample.querySelector('mark')!.textContent;
    const start = source.value.indexOf(passage);
    clearFeedback();
    refresh();
    saveDraft();
    selectPassage(start, start + passage.length);
  });
  source.addEventListener('beforeinput', () => {
    selectionBeforeEdit = {
      start: source.selectionStart,
      end: source.selectionEnd,
    };
  });
  source.addEventListener('input', () => {
    if (releasedEdit?.before === source.value) {
      restoreSourceEdit(releasedEdit);
      return;
    }
    const moved = movePassagesAfterEdit(
      original,
      source.value,
      passages,
      Math.min(selectionBeforeEdit?.start ?? Infinity, source.selectionStart),
    );
    const releasedCount = passages.length - moved.length;
    if (releasedCount) {
      releasedEdit = {
        before: original,
        after: source.value,
        passages,
        selection: selectionBeforeEdit ?? {
          start: source.selectionStart,
          end: source.selectionEnd,
        },
      };
    }
    passages = moved;
    original = source.value;
    selectionBeforeEdit = undefined;
    fieldStatus.textContent =
      releasedCount === 1
        ? 'Le passage modifié est redevenu du texte fixe.'
        : releasedCount > 1
          ? 'Les passages modifiés sont redevenus du texte fixe.'
          : '';
    clearFeedback();
    refresh();
    saveDraft();
  });
  choice.addEventListener('change', () => {
    clearError();
    syncChoice();
  });
  fieldName.addEventListener('input', () => {
    if (invalid?.control === fieldName) clearError();
  });
  add.addEventListener('click', () => {
    const selection = choice.value
      ? { reuse: choice.value }
      : { label: fieldName.value };
    try {
      passages = addPassage(
        source.value,
        passages,
        source.selectionStart,
        source.selectionEnd,
        selection,
      );
    } catch (error) {
      fieldStatus.textContent = '';
      const controls = { source, name: fieldName, choice };
      const control =
        error instanceof PassageError ? controls[error.field] : source;
      showError(control, (error as Error).message);
      return;
    }
    releasedEdit = undefined;
    fieldName.value = '';
    fieldStatus.textContent = '';
    clearFeedback();
    refresh();
    saveDraft();
    source.focus();
    source.setSelectionRange(source.selectionEnd, source.selectionEnd);
    toast.show('Passage associé au champ.');
  });
  undo.addEventListener('click', () => {
    if (releasedEdit?.after === source.value) {
      restoreSourceEdit(releasedEdit);
      return;
    }
    const last = passages.at(-1);
    if (!last) return;
    releasedEdit = undefined;
    passages = passages.slice(0, -1);
    refresh();
    saveDraft();
    clearFeedback();
    fieldStatus.textContent = '';
    source.focus();
    source.setSelectionRange(last.start, last.end);
    toast.show('Le passage est redevenu du texte fixe.');
  });
  answers.addEventListener('input', ({ target }) => {
    if (!(target instanceof HTMLTextAreaElement)) return;
    trialAnswers.set(target.name, target.value);
    showPreview();
  });
  title.addEventListener('input', () => {
    const followingTitle = !slug.value || slug.value === suggestedSlug;
    suggestedSlug = suggestSlug(title.value);
    if (followingTitle) slug.value = suggestedSlug;
  });
  form.addEventListener('input', clearFeedback);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFeedback();
    try {
      const content = downloadSource(
        buildWorkshopTemplate(source.value, passages),
        {
          id,
          slug: slug.value,
          title: title.value,
          description: description.value,
          category: category.value,
          agents: agents.map(({ id }) => id),
        },
        catalogue,
      );
      saveMarkdown(content, slug.value);
      toast.show('Téléchargement du modèle lancé.');
    } catch (error) {
      const controls = {
        id: source,
        title,
        slug,
        description,
        category,
        agents: source,
      };
      const control =
        error instanceof MetadataError ? controls[error.field] : source;
      showError(control, (error as Error).message);
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || !draftAvailable) return;
    const { draft } = readWorkshopDraft();
    if (
      !draft ||
      JSON.stringify(draft) ===
        JSON.stringify({ source: source.value, passages })
    )
      return;
    original = source.value = draft.source;
    passages = draft.passages;
    releasedEdit = undefined;
    selectionBeforeEdit = undefined;
    fieldStatus.textContent = '';
    clearFeedback();
    refresh();
  });
  showRetention();
  refresh();
  root.hidden = false;
  if (location.hash === '#exporter') {
    const heading = document.getElementById('exporter');
    heading?.focus();
    heading?.scrollIntoView();
  }
};

const workshop = document.getElementById('workshop');
if (workshop) activateWorkshop(workshop);
