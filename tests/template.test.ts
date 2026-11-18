import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  parseTemplate,
  renderTemplate,
  restoreDraft,
  serializeDraft,
} from '../src/lib/template.ts';

test('fields follow first occurrence, sharing values and optional editorial labels', () => {
  const template = parseTemplate(
    '{{lesson_topic}} / {{level_a2}} / {{lesson_topic}}',
    {
      level_a2: {
        label: 'Niveau',
        help: 'Choisissez un niveau.',
        choices: ['B1', 'B2'],
      },
    },
  );
  assert.deepEqual(template.fields, [
    { name: 'lesson_topic', label: 'Lesson topic' },
    {
      name: 'level_a2',
      label: 'Niveau',
      help: 'Choisissez un niveau.',
      choices: ['B1', 'B2'],
    },
  ]);
  const result = renderTemplate(template, {
    lesson_topic: 'Fractions',
    level_a2: 'B1',
  });
  assert.equal(result.text, 'Fractions / B1 / Fractions');
  assert.deepEqual(result.invalidFields, []);
});

test('values are literal multiline text, preserving template punctuation and whitespace', () => {
  const body = '# Review\r\n\r\n```txt\r\n{{source}}\r\n```\r\n{{context}}\r\n';
  const source = '  <b>A</b> & $& {{context}}\n  second line  ';
  const result = renderTemplate(parseTemplate(body), {
    source,
    context: 'done',
  });
  assert.equal(
    result.text,
    '# Review\r\n\r\n```txt\r\n' + source + '\r\n```\r\ndone\r\n',
  );
  assert.equal(result.parts.map((part) => part.text).join(''), result.text);
  assert.ok(result.parts.every((part) => !part.unresolved));
});

test('missing, blank and disallowed choices show labeled completion markers', () => {
  const template = parseTemplate('{{first}} {{level}} {{last}} {{first}}', {
    first: { label: 'Premier champ' },
    level: { label: 'Niveau', choices: ['Élève', 'Prof'] },
    last: { label: 'Dernier champ' },
  });
  const result = renderTemplate(template, { first: ' \n\t', level: 'Élève ' });
  assert.deepEqual(result.invalidFields, ['first', 'level', 'last']);
  assert.deepEqual(
    result.parts.filter((part) => part.unresolved).map((part) => part.text),
    [
      'Premier champ\n[À compléter]',
      'Niveau\n[À compléter]',
      'Dernier champ\n[À compléter]',
      'Premier champ\n[À compléter]',
    ],
  );
  assert.equal(
    result.text,
    'Premier champ\n[À compléter] Niveau\n[À compléter] Dernier champ\n[À compléter] Premier champ\n[À compléter]',
  );
});

test('templates with ordinary prose, Markdown, and single braces are immediately copyable', () => {
  const body = ' Read [this] {code} and `{outer: {inner: 1} }`.  \n';
  const template = parseTemplate(body);
  assert.deepEqual(template.fields, []);
  assert.deepEqual(renderTemplate(template, {}).invalidFields, []);
  assert.equal(renderTemplate(template, {}).text, body);
});

test('optional checkboxes insert their exact blocks independently at every occurrence', () => {
  const research = '\n\n## Research\n  Keep {{literal}}. ';
  const context = '\n\n## Context\n';
  const template = parseTemplate(
    'Request: {{request}}.{{research}}{{context}}\nEnd.{{research}}',
    { research: { checkedText: research }, context: { checkedText: context } },
  );
  assert.deepEqual(renderTemplate(template, {}).invalidFields, ['request']);
  assert.equal(
    renderTemplate(template, { request: 'Ship', research: false }).text,
    'Request: Ship.\nEnd.',
  );
  assert.equal(
    renderTemplate(template, { request: 'Ship', context: true }).text,
    `Request: Ship.${context}\nEnd.`,
  );
  const enabled = renderTemplate(template, {
    request: 'Ship',
    research: true,
    context: true,
  });
  assert.equal(
    enabled.text,
    `Request: Ship.${research}${context}\nEnd.${research}`,
  );
  assert.deepEqual(enabled.invalidFields, []);
});

test('checkbox metadata requires a nonblank block and excludes select choices', () => {
  for (const metadata of [
    { checkedText: ' \n' },
    { checkedText: 'Include this.', choices: ['One', 'Two'] },
  ]) {
    assert.throws(
      () => parseTemplate('{{option}}', { option: metadata }),
      /option/,
    );
  }
});

test('checkbox drafts restore booleans without interpreting text answers as checkbox states', () => {
  const { fields } = parseTemplate('{{research}}{{context}}{{request}}', {
    research: { checkedText: 'Research.' },
    context: { checkedText: 'Context.' },
  });
  const answers = { research: true, context: false, request: 'Ship' };
  assert.deepEqual(
    restoreDraft(serializeDraft('v1', answers), 'v1', fields),
    answers,
  );
  const invalid = serializeDraft('v1', { research: 'true', request: true });
  assert.deepEqual(restoreDraft(invalid, 'v1', fields), {});
});

test('both delimiters can be escaped and a doubled backslash can precede a field', () => {
  const body = String.raw`Paths C:\src, \{{unparsed name\}}, \}}, \\{{real}}, and \\ elsewhere.`;
  const template = parseTemplate(body);
  assert.deepEqual(
    template.fields.map((field) => field.name),
    ['real'],
  );
  assert.equal(
    renderTemplate(template, { real: 'Ada' }).text,
    String.raw`Paths C:\src, {{unparsed name}}, }}, \Ada, and \\ elsewhere.`,
  );
});

test('malformed or unmatched delimiters fail before the prompt can be published', () => {
  assert.throws(() => parseTemplate('   \n'), /empty/);
  for (const token of [
    '{{}}',
    '{{missing',
    '}}',
    '{{Bad}}',
    '{{x y}}',
    '{{x-y}}',
    '{{x_}}',
    '{{x__y}}',
    '{{42}}',
    '{{a{{b}}',
    '{{résumé}}',
    '{{a\nb}}',
    '{{ name }}',
  ]) {
    assert.throws(() => parseTemplate('intro\r\n' + token), /line 2/, token);
  }
});

test('field metadata must match a detected field and define meaningful unique choices', () => {
  assert.throws(() => parseTemplate('{{subject}}', { extra: {} }), /extra/);
  assert.throws(
    () => parseTemplate('{{subject}}', { subject: { label: ' ' } }),
    /subject/,
  );
  assert.throws(
    () => parseTemplate('{{subject}}', { subject: { help: '\n' } }),
    /subject/,
  );
  for (const choices of [[], ['  '], ['a', 'a'], ['a', ' a ']]) {
    assert.throws(
      () => parseTemplate('{{subject}}', { subject: { choices } }),
      /subject/,
    );
  }
});

test('a stored draft restores known fields with exact spacing and valid choices only', () => {
  const template = parseTemplate('{{level}} {{text}} {{new_field}}', {
    level: { choices: ['A', 'B'] },
  });
  const stored = serializeDraft('v1', {
    text: '  one\n\ntwo  ',
    level: 'B',
    retired: 'old',
  });
  const restored = restoreDraft(stored, 'v1', template.fields);
  assert.deepEqual({ ...restored }, { level: 'B', text: '  one\n\ntwo  ' });
  assert.deepEqual(renderTemplate(template, restored).invalidFields, [
    'new_field',
  ]);
  const invalid = serializeDraft('v1', { text: '  ', level: 'C' });
  assert.deepEqual(
    { ...restoreDraft(invalid, 'v1', template.fields) },
    { text: '  ' },
  );
});

test('an incompatible version or corrupt storage yields no stale values', () => {
  const { fields } = parseTemplate('{{task}}');
  for (const stored of [
    null,
    '',
    'invalid',
    'null',
    '[]',
    '{}',
    '{"version":"v1","values":null}',
    '{"version":"v1","values":[]}',
    '{"version":"v1","values":{"task":5}}',
    serializeDraft('old', { task: 'different purpose' }),
  ]) {
    assert.deepEqual({ ...restoreDraft(stored, 'v1', fields) }, {});
  }
});

test('prototype names are handled as data, never as field metadata or draft values', () => {
  const template = parseTemplate('{{constructor}}');
  assert.deepEqual(template.fields, [
    { name: 'constructor', label: 'Constructor' },
  ]);
  assert.deepEqual(renderTemplate(template, {}).invalidFields, ['constructor']);
  const restored = restoreDraft(
    '{"version":"v","values":{"constructor":"safe","__proto__":"ignored"}}',
    'v',
    template.fields,
  );
  assert.deepEqual({ ...restored }, { constructor: 'safe' });
  assert.equal(renderTemplate(template, restored).text, 'safe');
});

test('a field with an authored heading does not repeat its label when empty', () => {
  const template = parseTemplate('### Changements à relire\n\n{{scope}}\n', {
    scope: { label: 'Changements à relire' },
  });
  assert.equal(
    renderTemplate(template, {}).text,
    '### Changements à relire\n\n[À compléter]\n',
  );
  assert.equal(
    renderTemplate(template, { scope: 'test' }).text,
    '### Changements à relire\n\ntest\n',
  );
});
