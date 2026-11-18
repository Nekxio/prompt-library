import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addPassage,
  buildWorkshopTemplate,
  downloadSource,
  movePassagesAfterEdit,
  suggestSlug,
} from '../src/lib/authoring.ts';
import { compileCatalog } from '../src/lib/catalog.ts';
import { promptMetadataSchema } from '../src/lib/prompt-metadata.ts';
import { readPromptSource } from '../src/lib/prompt-source.ts';
import { renderTemplate } from '../src/lib/template.ts';

const metadata = {
  id: 'modele-essai',
  slug: 'preparer-un-message',
  title: 'Préparer un message',
  description: 'Écrivez « bonjour » avec # et : dans la description.',
  category: 'redaction',
  agents: ['claude'],
};

test('exports a catalogue-ready blank model with one field for repeated passages', () => {
  const original = '\n  Écrivez à Zoé.\r\n\r\nPuis remerciez Léa.  \r\n';
  const start = original.indexOf('Zoé');
  const first = addPassage(original, [], start, start + 3, {
    label: 'Destinataire',
  });
  const secondStart = original.indexOf('Léa');
  const repeated = addPassage(original, first, secondStart, secondStart + 3, {
    reuse: 'destinataire',
  });
  const model = buildWorkshopTemplate(original, repeated);
  const trial = renderTemplate(model.template, {
    destinataire: '<Alice> {{bonjour}}',
  });
  assert.equal(
    trial.text,
    original
      .replace('Zoé', '<Alice> {{bonjour}}')
      .replace('Léa', '<Alice> {{bonjour}}'),
  );
  const exported = downloadSource(model, metadata, []);
  assert.doesNotMatch(exported, /Zoé|Léa|Alice|bonjour\}\}/);
  const { body, metadata: raw } = readPromptSource(exported);
  const data = promptMetadataSchema.parse(raw);
  assert.deepEqual(data, {
    ...metadata,
    fields: { destinataire: { label: 'Destinataire' } },
  });
  const [published] = compileCatalog([{ file: 'example.md', body, data }]);
  assert.equal(
    published.body,
    original
      .replace('Zoé', '{{destinataire}}')
      .replace('Léa', '{{destinataire}}'),
  );
  assert.deepEqual(published.template, model.template);
});

test('keeps literal code, escapes, whitespace and trailing line endings intact', () => {
  const original =
    '\r\n```text\r\n{{literal}} \\{{literal}} \\\\}}\r\n```\r\nPath: \\NAME  \r\n';
  const start = original.indexOf('NAME');
  const passages = addPassage(original, [], start, start + 4, {
    label: 'Élément',
  });
  const model = buildWorkshopTemplate(original, passages);
  assert.deepEqual(
    model.template.fields.map(({ name }) => name),
    ['element'],
  );
  assert.equal(
    renderTemplate(model.template, { element: 'NAME' }).text,
    original,
  );
  assert.equal(
    renderTemplate(buildWorkshopTemplate(original, []).template, {}).text,
    original,
  );
});

test('keeps field names valid and rejects ambiguous, overlapping or empty selections', () => {
  const source = 'ab ab';
  const first = addPassage(source, [], 0, 2, { label: '2 élèves' });
  assert.equal(
    buildWorkshopTemplate(source, first).template.fields[0]?.name,
    'champ_2_eleves',
  );
  assert.throws(
    () => addPassage(source, first, 0, 1, { label: 'Autre' }),
    /déjà/i,
  );
  assert.throws(
    () => addPassage(source, first, 3, 5, { label: '2 élèves' }),
    /réutilis/i,
  );
  assert.throws(
    () => addPassage(source, [], 0, 0, { label: 'Nom' }),
    /sélectionnez/i,
  );
  assert.throws(() => addPassage(source, [], 0, 2, { label: ' ' }), /nom/i);
  assert.throws(
    () => addPassage(source, [], 0, 2, { reuse: 'unknown' }),
    /champ/i,
  );
});

test('keeps fields outside edited text and releases only the passage that changed', () => {
  const source = 'Salut Jo et Léa !';
  const first = addPassage(source, [], 6, 8, { label: 'Prénom' });
  const both = addPassage(source, first, 12, 15, { reuse: 'prenom' });
  const revised = 'Bonjour Jo et Léa !';
  const moved = movePassagesAfterEdit(source, revised, both);
  assert.equal(
    buildWorkshopTemplate(revised, moved).body,
    'Bonjour {{prenom}} et {{prenom}} !',
  );
  const changed = revised.replace('Léa', 'Luc');
  const kept = movePassagesAfterEdit(revised, changed, moved);
  assert.equal(
    buildWorkshopTemplate(changed, kept).body,
    'Bonjour {{prenom}} et Luc !',
  );
});

test('checks public metadata and duplicate catalogue identifiers before export', () => {
  const model = buildWorkshopTemplate('Utilisez ceci.\n', []);
  assert.equal(suggestSlug('Œuvres à réécrire !'), 'oeuvres-a-reecrire');
  assert.equal(suggestSlug('123 conseils'), 'modele-123-conseils');
  assert.throws(
    () => downloadSource(model, { ...metadata, agents: [] }, []),
    /outil/i,
  );
  assert.throws(
    () => downloadSource(model, { ...metadata, category: 'inconnue' }, []),
    /catégorie/i,
  );
  assert.throws(
    () => downloadSource(model, { ...metadata, slug: '../fiche' }, []),
    /adresse/i,
  );
  assert.throws(
    () =>
      downloadSource(model, metadata, [{ id: 'autre', slug: metadata.slug }]),
    /déjà/i,
  );
  assert.throws(
    () => downloadSource(model, metadata, [{ id: metadata.id, slug: 'autre' }]),
    /déjà/i,
  );
  assert.throws(() => buildWorkshopTemplate(' \r\n', []), /consigne/i);
});

test('date-like labels and titles stay strings when Astro reads the YAML', () => {
  const source = 'Le 24 novembre.';
  const passages = addPassage(source, [], 3, 14, { label: '2026-11-24' });
  const model = buildWorkshopTemplate(source, passages);
  const file = downloadSource(model, { ...metadata, title: '2026-11-24' }, []);
  const data = promptMetadataSchema.parse(readPromptSource(file).metadata);
  assert.equal(data.title, '2026-11-24');
  assert.equal(data.fields?.champ_2026_11_24?.label, '2026-11-24');
});
