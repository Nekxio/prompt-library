import {
  restoreDraft,
  serializeDraft,
  type FieldDefinition,
  type FieldValues,
} from './template.ts';

export const describeMissingFields = (count: number): string => {
  if (count === 0) return '';
  if (count === 1) return '1 champ à compléter dans le texte.';
  return `${count} champs à compléter dans le texte.`;
};

export const hasAnswers = (answers: FieldValues) =>
  Object.values(answers).some((value) =>
    Array.isArray(value)
      ? value.length > 1 || value.some(Boolean)
      : Boolean(value),
  );

export const promptDraft = (
  id: string,
  version: string,
  fields: FieldDefinition[],
  getStorage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = () =>
    window.sessionStorage,
) => {
  const key = `prompt-library:draft:${id}`;
  const clear = (): boolean => {
    try {
      getStorage().removeItem(key);
      return true;
    } catch {
      return false;
    }
  };
  return {
    clear,
    read: (): { values: FieldValues; removalFailed: boolean } => {
      try {
        const stored = getStorage().getItem(key);
        const values = restoreDraft(stored, version, fields);
        // Discard an unusable draft so a rollback cannot restore its contents.
        const removalFailed =
          stored !== null && Object.keys(values).length === 0 && !clear();
        return { values, removalFailed };
      } catch {
        return { values: {}, removalFailed: false };
      }
    },
    write: (values: FieldValues): boolean => {
      try {
        getStorage().setItem(key, serializeDraft(version, values));
        return true;
      } catch {
        return false;
      }
    },
  };
};

type CopyResult = { state: 'manual' } | { state: 'copied' };

export const copyPreparedPrompt = async (
  text: string,
  writeText?: (text: string) => Promise<void>,
): Promise<CopyResult> => {
  if (!writeText) return { state: 'manual' };
  try {
    await writeText(text);
    return { state: 'copied' };
  } catch {
    return { state: 'manual' };
  }
};
