import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markdownPreview } from '../src/lib/markdown-preview.ts';
import { parseTemplate, renderTemplate } from '../src/lib/template.ts';

test('skill names retain their visual emphasis without changing the copied text', () => {
  const template = parseTemplate('grilling {{answer}}');
  template.parts.unshift(
    { kind: 'text', text: '- ' },
    { kind: 'text', text: 'grilling', skillName: true },
    { kind: 'text', text: ' — Clarifier la demande\n\n' },
  );
  const rendered = renderTemplate(template, { answer: 'grilling' });
  const preview = markdownPreview(rendered.parts);

  assert.equal(
    rendered.text,
    '- grilling — Clarifier la demande\n\ngrilling grilling',
  );
  assert.equal(preview.map(({ text }) => text).join(''), rendered.text);
  assert.deepEqual(
    preview.filter(({ syntax }) => syntax === 'skill').map(({ text }) => text),
    ['grilling'],
  );
});

test('Markdown accents preserve line breaks and unresolved fields across parts', () => {
  const parts = [
    { text: '\r\n## ', unresolved: false },
    { text: '[À compléter]', unresolved: true },
    { text: '', unresolved: false },
    {
      text: '\r\n2. Détail  \r\n> Citation\n````md\n# Source\n```\n- Source\n`````\n# Suite\n',
      unresolved: false,
    },
  ];
  const preview = markdownPreview(parts);

  assert.equal(
    preview.map(({ text }) => text).join(''),
    parts.map(({ text }) => text).join(''),
  );
  assert.deepEqual(
    preview
      .filter(({ syntax }) => syntax)
      .map(({ text, syntax }) => [text, syntax]),
    [
      ['## ', 'heading'],
      ['[À compléter]', 'heading'],
      ['2.', 'marker'],
      ['>', 'marker'],
      ['````md', 'fence'],
      ['`````', 'fence'],
      ['# Suite', 'heading'],
    ],
  );
  assert.deepEqual(
    preview.filter(({ unresolved }) => unresolved).map(({ text }) => text),
    ['[À compléter]'],
  );
});
