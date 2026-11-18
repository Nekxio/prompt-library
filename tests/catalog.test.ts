import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compileCatalog } from '../src/lib/catalog.ts';
import { readPromptSource } from '../src/lib/prompt-source.ts';

const article = {
  file: 'example.md',
  body: '\n  {{topic}}\r\n\r\n',
  data: {
    id: 'example',
    slug: 'example-prompt',
    title: 'Example prompt',
    description: 'A reusable prompt for an example.',
    category: 'redaction' as const,
    agents: ['claude' as const],
  },
};

test('publishes exact source bytes after frontmatter, including leading and trailing whitespace', () => {
  const { body, metadata } = readPromptSource(
    '---\nid: example\n---\n' + article.body,
  );
  assert.equal(metadata.id, 'example');
  const [prompt] = compileCatalog([{ ...article, body }]);
  assert.equal(prompt.body, '\n  {{topic}}\r\n\r\n');
  assert.equal(prompt.fields[0]?.name, 'topic');
  assert.equal(prompt.url, '/prompts/example-prompt/');
  assert.equal(prompt.rawUrl, '/prompts/example-prompt/prompt.txt');
  const windows = readPromptSource(
    '---\r\nid: example\r\n---\r\n\r\n![A](./missing.png)\r\n',
  );
  assert.equal(windows.body, '\r\n![A](./missing.png)\r\n');
});

test('title edits preserve URLs and compatible drafts, but a change in meaning expires a draft', () => {
  const [before] = compileCatalog([article]);
  const [renamed] = compileCatalog([
    { ...article, data: { ...article.data, title: 'New title' } },
  ]);
  assert.equal(renamed.url, before.url);
  assert.equal(renamed.version, before.version);
  const [changed] = compileCatalog([
    { ...article, body: article.body + 'Different instructions.' },
  ]);
  assert.notEqual(changed.version, before.version);
  const [choices] = compileCatalog([
    {
      ...article,
      data: {
        ...article.data,
        fields: { topic: { choices: ['One', 'Two'] } },
      },
    },
  ]);
  assert.notEqual(choices.version, before.version);
});

test('rejects duplicate public slugs and immutable identifiers even across different files', () => {
  const duplicate = { ...article, file: 'second.md' };
  assert.throws(
    () =>
      compileCatalog([
        article,
        { ...duplicate, data: { ...article.data, slug: 'other' } },
      ]),
    /duplicate.*id/i,
  );
  assert.throws(
    () =>
      compileCatalog([
        article,
        { ...duplicate, data: { ...article.data, id: 'other' } },
      ]),
    /duplicate.*slug/i,
  );
});

test('field wording and choice order can change without discarding a compatible draft', () => {
  const promptWithChoices = (label: string, help: string, choices: string[]) =>
    compileCatalog([
      {
        ...article,
        data: { ...article.data, fields: { topic: { label, help, choices } } },
      },
    ])[0];
  const before = promptWithChoices('Topic', 'Select a topic.', ['One', 'Two']);
  const restyled = promptWithChoices('Subject', 'Choose a subject.', [
    'Two',
    'One',
  ]);
  assert.equal(restyled.version, before.version);
  assert.deepEqual(restyled.fields[0]?.choices, ['Two', 'One']);
  assert.notEqual(
    promptWithChoices('Subject', 'Pick one.', ['One']).version,
    before.version,
  );
});

test('stops publication and names the invalid source file', () => {
  assert.throws(() => readPromptSource('No frontmatter'), /frontmatter/);
  for (const body of ['\n', '{{bad token}}']) {
    assert.throws(() => compileCatalog([{ ...article, body }]), /example\.md/);
  }
});

test('choice descriptions preserve drafts while optional argument behavior changes their version', () => {
  const version = (description: string, prefix?: string) =>
    compileCatalog([
      {
        ...article,
        data: {
          ...article.data,
          fields: {
            topic: { choiceLabels: { a: description }, optionalPrefix: prefix },
          },
        },
      },
    ])[0]!.version;
  assert.equal(version('First', ' '), version('Renamed', ' '));
  assert.notEqual(version('First'), version('First', ''));
  assert.notEqual(version('First', ' '), version('First', '\n'));
});

test('a checkbox exposes its literal YAML block and changes draft compatibility when its text changes', () => {
  const { body, metadata } = readPromptSource(
    '---\nfields:\n  topic:\n    checkedText: |-\n\n      ## Topic\n      Details\n---\n' +
      article.body,
  );
  const fields = { topic: { checkedText: '\n## Topic\nDetails' } };
  assert.deepEqual(metadata.fields, fields);
  const [prompt] = compileCatalog([
    { ...article, body, data: { ...article.data, fields } },
  ]);
  assert.equal(prompt.fields[0]?.checkedText, '\n## Topic\nDetails');
  assert.equal(prompt.body, article.body);
  const [changed] = compileCatalog([
    {
      ...article,
      data: {
        ...article.data,
        fields: { topic: { checkedText: 'Different.' } },
      },
    },
  ]);
  assert.notEqual(changed.version, prompt.version);
});
