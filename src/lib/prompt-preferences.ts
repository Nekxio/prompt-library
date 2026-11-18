const favoriteKey = (id: string) => `prompt-library:favorite:${id}`;
const lastCopiedKey = 'prompt-library:last-copied';

export const createPromptPreferences = (
  getStorage: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = () =>
    window.localStorage,
) => {
  const unsaved = new Map<string, string | null>();
  const read = (key: string) => {
    if (unsaved.has(key)) return unsaved.get(key) ?? null;
    try {
      return getStorage().getItem(key);
    } catch {
      return null;
    }
  };
  const write = (key: string, value: string | null) => {
    try {
      if (value === null) getStorage().removeItem(key);
      else getStorage().setItem(key, value);
      unsaved.delete(key);
    } catch {
      unsaved.set(key, value);
    }
  };
  const isFavorite = (id: string) => read(favoriteKey(id)) === id;
  return {
    isFavorite,
    toggleFavorite: (id: string) => {
      const selected = !isFavorite(id);
      write(favoriteKey(id), selected ? id : null);
      return selected;
    },
    recordCopy: (id: string) => write(lastCopiedKey, id),
    lastCopied: () => read(lastCopiedKey),
  };
};

export const promptPreferences = createPromptPreferences();
