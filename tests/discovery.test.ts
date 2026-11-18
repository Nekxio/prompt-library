import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createCatalogSearch,
  matchesFilters,
  readCatalogCategory,
  writeCatalogCategory,
} from '../src/lib/discovery.ts';

const prompt = {
  title: 'Préparer un atelier',
  description: 'Construire le déroulé',
  body: 'Adapter les exercices au public.',
  category: 'enseignement',
};
const defaults = { query: '', category: '' };

test('searches the title, description and full template regardless of accents and case', () => {
  for (const query of ['  preparer ', 'DEROULE', 'exercices']) {
    assert.equal(matchesFilters(prompt, { ...defaults, query }), true);
  }
  assert.equal(
    matchesFilters(prompt, { ...defaults, query: 'introuvable' }),
    false,
  );
});

test('requires the search and category to match', () => {
  const filters = {
    query: 'adapter',
    category: 'enseignement',
  };
  assert.equal(matchesFilters(prompt, filters), true);
  assert.equal(
    matchesFilters(prompt, { ...filters, category: 'redaction' }),
    false,
  );
});

test('finds every search word across the fields, in any order, including author aliases', () => {
  const entry = {
    ...prompt,
    aliases: ['préparer un cours', 'séquence pédagogique'],
  };
  const search = createCatalogSearch([entry]);
  for (const query of [
    'cours preparer',
    'PEDAGOGIQUE atelier',
    'public cours',
  ]) {
    assert.deepEqual(search({ ...defaults, query }), [entry]);
  }
  assert.deepEqual(search({ ...defaults, query: 'atelier inconnu' }), []);
});

test('ranks titles and aliases before descriptions and bodies, keeping catalogue order for ties', () => {
  const inBody = { ...prompt, body: 'Relire un mail.' };
  const inDescription = { ...prompt, description: 'Relire un mail.' };
  const inTitle = { ...prompt, title: 'Relire un mail' };
  const inAlias = { ...prompt, aliases: ['relire un mail'] };
  const alsoInTitle = { ...prompt, title: 'Relire un mail de relance' };
  const entries = [inBody, inDescription, inTitle, inAlias, alsoInTitle];
  const search = createCatalogSearch(entries);
  const ranked = search({ ...defaults, query: 'mail relire' });
  assert.deepEqual(
    new Set(ranked.slice(0, 3)),
    new Set([inTitle, inAlias, alsoInTitle]),
  );
  assert.ok(ranked.indexOf(inTitle) < ranked.indexOf(alsoInTitle));
  assert.deepEqual(ranked.slice(3), [inDescription, inBody]);
  assert.deepEqual(search(defaults), entries);
});

test('ignores old search terms and keeps the public category and other URL parts', () => {
  const url = new URL(
    'https://example.org/?q=le+r%C3%B4le&category=enseignement&agent=claude&source=catalogue#results',
  );
  assert.equal(readCatalogCategory(url), 'enseignement');
  const updated = writeCatalogCategory(url);
  assert.equal(
    updated.href,
    'https://example.org/?category=enseignement&source=catalogue#results',
  );
  assert.equal(writeCatalogCategory(updated, '').search, '?source=catalogue');
});
