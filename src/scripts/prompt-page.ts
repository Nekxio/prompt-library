import { writeCatalogCategory } from '../lib/discovery.ts';
import {
  copyPreparedPrompt,
  describeMissingFields,
  promptDraft,
} from '../lib/preparation.ts';
import { promptPreferences } from '../lib/prompt-preferences.ts';
import type { FieldValues, ParsedTemplate } from '../lib/template.ts';
import { activateFavoriteButtons } from './favorite-buttons';
import { feedbackToast } from './feedback-toast';
import { renderPreview } from './render-preview';

type PromptData = { id: string; version: string; template: ParsedTemplate };
type Input = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const hasAnswers = (answers: FieldValues) =>
  Object.values(answers).some(Boolean);
const removalWarning =
  'Les champs sont vides. Le navigateur n’a pas pu supprimer le brouillon. Il peut réapparaître au rechargement. Réessayez de l’effacer.';

const restoreCatalogLink = (link: HTMLAnchorElement | null) => {
  if (!link) return;
  const source: unknown = history.state?.catalogReturn ?? document.referrer;
  if (typeof source !== 'string' || !source) return;
  try {
    const url = new URL(source, location.href);
    if (url.origin !== location.origin || url.pathname !== '/') return;
    const catalogReturn = writeCatalogCategory(url).href;
    link.href = catalogReturn;
    history.replaceState({ ...history.state, catalogReturn }, '');
  } catch {
    // Keep a working link if the saved address or browser history is unavailable.
  }
};

const activateCopy = (
  root: HTMLElement,
  id: string,
  preview: HTMLElement,
  editor: HTMLTextAreaElement,
) => {
  const status = root.querySelector<HTMLElement>('[data-copy-status]')!;
  const copy = root.querySelector<HTMLButtonElement>('[data-copy]')!;
  const copyLabel = copy.querySelector<HTMLElement>('[data-copy-label]')!;
  const copyIcon = copy.querySelector<HTMLElement>('[data-copy-icon]')!;
  const copiedIcon = copy.querySelector<HTMLElement>('[data-copied-icon]')!;
  const notice = root.querySelector<HTMLElement>('#copy-remaining')!;
  const manual = root.querySelector<HTMLButtonElement>(
    '[data-select-preview]',
  )!;
  let revision = 0;
  let copiedTimer: number | undefined;
  copy.hidden = false;

  const resetCopyLabel = () => {
    window.clearTimeout(copiedTimer);
    copy.removeAttribute('data-copied');
    copyLabel.textContent = 'Copier le prompt';
    copyIcon.hidden = false;
    copiedIcon.hidden = true;
  };

  const confirmCopy = () => {
    promptPreferences.recordCopy(id);
    window.clearTimeout(copiedTimer);
    copy.setAttribute('data-copied', '');
    copyLabel.textContent = 'Prompt copié';
    copyIcon.hidden = true;
    copiedIcon.hidden = false;
    copiedTimer = window.setTimeout(resetCopyLabel, 2400);
    status.classList.add('sr-only');
    status.textContent = notice.textContent
      ? `Prompt copié. ${notice.textContent}`
      : 'Prompt copié.';
  };

  copy.addEventListener('click', async () => {
    if (copy.hasAttribute('aria-disabled')) return;
    resetCopyLabel();
    status.classList.remove('sr-only');
    const startedAt = revision;
    const text = preview.hidden ? editor.value : preview.textContent;
    copy.setAttribute('aria-disabled', 'true');
    status.textContent = 'Copie en cours…';
    manual.hidden = true;
    const result = await copyPreparedPrompt(text, (text) =>
      navigator.clipboard.writeText(text),
    );
    copy.removeAttribute('aria-disabled');
    if (startedAt !== revision) {
      status.textContent = 'Le prompt a changé. Copiez la version actuelle.';
      return;
    }
    if (result.state === 'copied') {
      confirmCopy();
      return;
    }
    const selection = preview.hidden
      ? 'le texte retouché'
      : 'le texte de l’aperçu';
    status.textContent = `Copie automatique indisponible. Sélectionnez ${selection}, puis utilisez la commande Copier de votre appareil.`;
    manual.textContent = `Sélectionner ${selection}`;
    manual.hidden = false;
  });

  manual.addEventListener('click', () => {
    if (preview.hidden) {
      editor.focus();
      editor.select();
    } else {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(preview);
      preview.focus();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    status.textContent =
      'Texte sélectionné. Utilisez la commande Copier de votre appareil.';
  });

  const copySelection = (event: ClipboardEvent, text: string) => {
    if (!text || !event.clipboardData) return;
    // Native selection serialization can omit the final newline.
    event.clipboardData.setData('text/plain', text);
    event.preventDefault();
    if (event.isTrusted) confirmCopy();
  };
  preview.addEventListener('copy', (event) => {
    const selection = window.getSelection();
    if (selection?.rangeCount !== 1) return;
    const range = selection.getRangeAt(0);
    const text = preview.textContent;
    if (
      preview.contains(range.commonAncestorContainer) &&
      range.toString() === text
    )
      copySelection(event, text);
  });
  editor.addEventListener('copy', (event) => {
    if (
      editor.selectionStart === 0 &&
      editor.selectionEnd === editor.value.length
    )
      copySelection(event, editor.value);
  });

  return {
    invalidateCopy: () => {
      revision++;
      resetCopyLabel();
      status.classList.remove('sr-only');
      manual.hidden = true;
      if (!copy.hasAttribute('aria-disabled')) status.textContent = '';
    },
    showMissingFields: (count: number) => {
      const message = describeMissingFields(count);
      if (notice.textContent !== message) notice.textContent = message;
      notice.hidden = !message;
      if (message) copy.setAttribute('aria-describedby', notice.id);
      else copy.removeAttribute('aria-describedby');
    },
  };
};

const activatePrompt = (root: HTMLElement) => {
  const { id, version, template } = JSON.parse(
    root.dataset.prompt!,
  ) as PromptData;
  const draft = promptDraft(id, version, template.fields);
  const controls = [...root.querySelectorAll<Input>('[data-field]')];
  const preview = root.querySelector<HTMLElement>('[data-preview]')!;
  const editor = root.querySelector<HTMLTextAreaElement>(
    '[data-retouch-text]',
  )!;
  const editPanel = root.querySelector<HTMLElement>('[data-retouch-panel]')!;
  const edit = root.querySelector<HTMLButtonElement>('[data-retouch]')!;
  const cancel = root.querySelector<HTMLButtonElement>(
    '[data-cancel-retouch]',
  )!;
  const reset = root.querySelector<HTMLButtonElement>('[data-reset]');
  const undo = root.querySelector<HTMLButtonElement>('[data-undo]');
  const draftStatus = root.querySelector<HTMLElement>('[data-draft-status]');
  const progressLabel = root.querySelector<HTMLElement>('[data-progress]');
  const responseCount = template.fields.filter(
    ({ checkedText }) => checkedText === undefined,
  ).length;
  const fieldset = root.querySelector<HTMLFieldSetElement>('fieldset');
  const toast = root.querySelector('[data-toast-card]')
    ? feedbackToast(root)
    : undefined;
  let previousAnswers: FieldValues | null = null;
  let missingFields = 0;
  const { invalidateCopy, showMissingFields } = activateCopy(
    root,
    id,
    preview,
    editor,
  );
  activateFavoriteButtons(root);

  const values = (): FieldValues =>
    Object.fromEntries(
      controls.map((control) => [
        control.name,
        control instanceof HTMLInputElement ? control.checked : control.value,
      ]),
    );
  const fill = (answers: FieldValues) => {
    for (const control of controls) {
      const answer = Object.hasOwn(answers, control.name)
        ? answers[control.name]
        : undefined;
      if (control instanceof HTMLInputElement)
        control.checked = answer === true;
      else control.value = typeof answer === 'string' ? answer : '';
    }
  };
  const refresh = (answers: FieldValues, retryRemoval = false) => {
    const result = renderPreview(preview, template, answers);
    missingFields = result.invalidFields.length;
    showMissingFields(missingFields);
    if (progressLabel) {
      const completed = responseCount - missingFields;
      progressLabel.textContent =
        responseCount === 1
          ? `${completed} sur 1 champ rempli`
          : `${completed} sur ${responseCount} champs remplis`;
    }
    if (reset) reset.disabled = !hasAnswers(answers) && !retryRemoval;
  };
  const change = () => {
    invalidateCopy();
    toast?.clear();
    previousAnswers = null;
    if (undo) undo.hidden = true;
    const answers = values();
    const filled = hasAnswers(answers);
    const saved = filled ? draft.write(answers) : draft.clear();
    refresh(answers, !filled && !saved);
    if (draftStatus) {
      const message = saved
        ? ''
        : filled
          ? 'Vos réponses restent affichées. Le navigateur n’a pas pu enregistrer le brouillon.'
          : removalWarning;
      if (draftStatus.textContent !== message)
        draftStatus.textContent = message;
    }
    return saved;
  };
  const setEditing = (editing: boolean) => {
    invalidateCopy();
    toast?.clear();
    editor.value = editing ? preview.textContent : '';
    preview.hidden = editing;
    editPanel.hidden = !editing;
    edit.hidden = editing;
    cancel.hidden = !editing;
    showMissingFields(editing ? 0 : missingFields);
    if (fieldset) fieldset.disabled = editing;
    if (editing) {
      editor.setSelectionRange(0, 0);
      editor.focus();
    } else edit.focus();
  };

  const restored = draft.read();
  fill(restored.values);
  refresh(values(), restored.removalFailed);
  if (restored.removalFailed && draftStatus)
    draftStatus.textContent = removalWarning;
  if (fieldset) fieldset.disabled = false;
  edit.hidden = false;
  if (reset) reset.hidden = false;
  edit.addEventListener('click', () => setEditing(true));
  cancel.addEventListener('click', () => setEditing(false));
  editor.addEventListener('input', invalidateCopy);
  for (const control of controls) {
    control.addEventListener(
      control instanceof HTMLTextAreaElement ? 'input' : 'change',
      change,
    );
  }
  reset?.addEventListener('click', () => {
    const snapshot = previousAnswers ?? values();
    fill({});
    const removed = change();
    previousAnswers = hasAnswers(snapshot) ? snapshot : null;
    if (undo) undo.hidden = !previousAnswers;
    if (removed)
      toast?.show('Réponses effacées. Brouillon supprimé de cet onglet.');
    if (previousAnswers) undo?.focus();
    else if (removed) controls[0]?.focus();
  });
  undo?.addEventListener('click', () => {
    if (!previousAnswers) return;
    fill(previousAnswers);
    const saved = change();
    if (saved) toast?.show('Réponses restaurées.');
    reset?.focus();
  });
  if (toast) activateSkillCopy(root, toast);
};

const activateSkillCopy = (
  root: HTMLElement,
  toast: ReturnType<typeof feedbackToast>,
) => {
  for (const button of root.querySelectorAll<HTMLButtonElement>(
    '[data-copy-skill]',
  )) {
    const status = button
      .closest('li')!
      .querySelector<HTMLElement>('[data-skill-status]')!;
    const message = status.querySelector<HTMLElement>('[data-skill-message]')!;
    const command = status.querySelector<HTMLElement>('[data-skill-command]')!;
    button.hidden = false;

    button.addEventListener('click', async () => {
      if (button.hasAttribute('aria-disabled')) return;
      status.classList.add('sr-only');
      command.hidden = true;
      message.textContent = 'Copie en cours…';
      button.setAttribute('aria-disabled', 'true');

      const result = await copyPreparedPrompt(command.textContent, (text) =>
        navigator.clipboard.writeText(text),
      );

      button.removeAttribute('aria-disabled');
      if (result.state === 'copied') {
        message.textContent = '';
        toast.show('Commande d’installation copiée.');
      } else {
        message.textContent =
          'Copie indisponible. Sélectionnez la commande pour la copier.';
        command.hidden = false;
        status.classList.remove('sr-only');
      }
    });
  }
};

restoreCatalogLink(document.querySelector('[data-catalog-return]'));
const root = document.querySelector<HTMLElement>('[data-prompt]');
if (root) activatePrompt(root);
