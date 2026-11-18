import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPromptPreferences } from '../src/lib/prompt-preferences.ts';

const memoryStorage = () => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
};

test('keeps only favorite IDs and the last copied ID across visits', () => {
  const storage = memoryStorage();
  const preferences = createPromptPreferences(() => storage);
  assert.equal(preferences.lastCopied(), null);
  assert.equal(preferences.isFavorite('review'), false);
  assert.equal(preferences.toggleFavorite('review'), true);
  preferences.toggleFavorite('lesson');
  preferences.recordCopy('lesson');
  preferences.recordCopy('review');
  const reopened = createPromptPreferences(() => storage);
  assert.equal(reopened.lastCopied(), 'review');
  assert.equal(reopened.isFavorite('review'), true);
  assert.equal(reopened.toggleFavorite('lesson'), false);
  assert.equal(preferences.isFavorite('lesson'), false);
  assert.equal(preferences.isFavorite('review'), true);
  assert.deepEqual([...storage.values.values()], ['review', 'review']);
});

test('keeps both favorites when two tabs add different prompts at the same time', () => {
  const storage = memoryStorage();
  const first = createPromptPreferences(() => storage);
  const second = createPromptPreferences(() => storage);
  const save = storage.setItem;
  storage.setItem = (key, value) => {
    storage.setItem = save;
    second.toggleFavorite('lesson');
    save(key, value);
  };
  first.toggleFavorite('review');
  assert.equal(first.isFavorite('lesson'), true);
  assert.equal(first.isFavorite('review'), true);
});

test('keeps working for the current page when the browser blocks access to storage', () => {
  const preferences = createPromptPreferences(() => {
    throw new Error('Storage access denied');
  });
  assert.equal(preferences.toggleFavorite('lesson'), true);
  preferences.recordCopy('review');
  assert.equal(preferences.isFavorite('lesson'), true);
  assert.equal(preferences.lastCopied(), 'review');
});

test('retains an edit in memory when reading works but saving fails', () => {
  const storage = memoryStorage();
  const preferences = createPromptPreferences(() => storage);
  preferences.toggleFavorite('review');
  preferences.recordCopy('review');
  storage.setItem = storage.removeItem = () => {
    throw new Error('Storage full');
  };
  assert.equal(preferences.toggleFavorite('review'), false);
  assert.equal(preferences.isFavorite('review'), false);
  assert.equal(preferences.lastCopied(), 'review');
  preferences.recordCopy('lesson');
  assert.equal(preferences.lastCopied(), 'lesson');
});

test('can recover favorites from malformed local data', () => {
  const storage = memoryStorage();
  const preferences = createPromptPreferences(() => storage);
  preferences.toggleFavorite('lesson');
  const [favoriteKey] = storage.values.keys();
  for (const invalid of ['{', '{"unexpected":true}', '[null, 12]']) {
    storage.setItem(favoriteKey!, invalid);
    assert.equal(preferences.isFavorite('lesson'), false);
    assert.equal(preferences.toggleFavorite('lesson'), true);
  }
});
