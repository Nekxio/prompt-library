import assert from 'node:assert/strict';
import test from 'node:test';
import { compileCatalog } from '../src/lib/catalog.ts';
import { promptMetadataSchema } from '../src/lib/prompt-metadata.ts';

const metadata = {
  id: 'p-one',
  slug: 'one',
  title: 'One',
  description: 'A sample.',
  category: 'redaction',
  agents: ['claude'],
};

test('examples and search aliases are optional editorial metadata and preserve compatible drafts', () => {
  const original = promptMetadataSchema.parse(metadata);
  const enhanced = promptMetadataSchema.parse({
    ...metadata,
    aliases: ['reformuler un mail'],
    example: { input: 'A draft.', output: 'A revision.' },
  });
  const compile = (data: typeof original) =>
    compileCatalog([{ data, body: 'Write.', file: 'one.md' }])[0]!;
  assert.deepEqual(compile(enhanced).example, enhanced.example);
  assert.equal(compile(enhanced).version, compile(original).version);
  assert.equal(compile(enhanced).body, compile(original).body);
});

test('publishing rejects empty editorial values, incomplete examples and unknown keys', () => {
  for (const extra of [
    { aliases: [' '] },
    { example: { input: 'A draft.' } },
    { example: { input: 'A draft.', output: ' ' } },
    { example: { input: 'a', output: 'b', private: 'c' } },
    { alias: 'a' },
  ]) {
    assert.equal(
      promptMetadataSchema.safeParse({ ...metadata, ...extra }).success,
      false,
    );
  }
});

test('the catalogue publishes source lists and select defaults and expires only incompatible drafts', () => {
  const compile = (topic: object) =>
    compileCatalog([
      {
        data: promptMetadataSchema.parse({ ...metadata, fields: { topic } }),
        body: '{{topic}}',
        file: 'one.md',
      },
    ])[0]!;
  const optional = { optionalPrefix: '' };
  const plain = compile(optional);
  const repeated = compile({ ...optional, repeatable: true });
  assert.equal(repeated.fields[0]?.repeatable, true);
  assert.notEqual(repeated.version, plain.version);
  const choices = { ...optional, choices: ['Technique'] };
  const named = compile({ ...choices, emptyChoiceLabel: 'Globale' });
  assert.equal(named.fields[0]?.emptyChoiceLabel, 'Globale');
  assert.equal(named.version, compile(choices).version);
});

test('prompt guidance is optional and does not change the raw template or draft version', () => {
  const guidance = {
    skills: [
      { name: 'sample-skill', when: 'Resolve an open decision.' },
      {
        name: 'review-skill',
        when: 'Check the proposed changes.',
        url: 'https://github.com/example/review-skill#readme',
      },
    ],
    recommendedModels: {
      gpt: { model: 'Example GPT', effort: 'High' },
      claude: { model: 'Example Claude', effort: 'Low' },
    },
  };
  const body = '\n  {{topic}}\r\n\r\n';
  const compile = (source: unknown) =>
    compileCatalog([
      { data: promptMetadataSchema.parse(source), body, file: 'one.md' },
    ])[0]!;
  const original = compile(metadata);
  const enhanced = compile({ ...metadata, ...guidance });
  assert.equal(original.skills, undefined);
  assert.equal(original.recommendedModels, undefined);
  assert.deepEqual(enhanced.skills, guidance.skills);
  assert.deepEqual(enhanced.recommendedModels, guidance.recommendedModels);
  assert.equal(enhanced.body, body);
  assert.equal(enhanced.version, original.version);
  assert.deepEqual(enhanced.fields, original.fields);

  for (const family of ['gpt', 'claude'] as const) {
    const recommendedModels = { [family]: guidance.recommendedModels[family] };
    assert.deepEqual(
      compile({ ...metadata, recommendedModels }).recommendedModels,
      recommendedModels,
    );
  }
});

test('publishing requires complete skill and model guidance with public HTTPS links', () => {
  const skill = { name: 'sample-skill', when: 'Resolve an open decision.' };
  const gpt = { model: 'Example GPT', effort: 'High' };
  for (const extra of [
    { skills: [{ ...skill, name: ' ' }] },
    { skills: [{ name: skill.name }] },
    { skills: [{ ...skill, alias: 'sample' }] },
    ...[
      ' ',
      'http://example.com/skill',
      'https:example.com/skill',
      '/relative/path',
      'https://reader@example.com/skill',
      'https://127.0.0.1/skill',
      'https://host.local/skill',
    ].map((url) => ({ skills: [{ ...skill, url }] })),
    { recommendedModels: { gemini: gpt } },
    { recommendedModels: { gpt: { model: gpt.model } } },
    { recommendedModels: { gpt: { ...gpt, effort: ' ' } } },
    { recommendedModels: { claude: { ...gpt, note: 'Unexpected' } } },
  ]) {
    assert.equal(
      promptMetadataSchema.safeParse({ ...metadata, ...extra }).success,
      false,
      JSON.stringify(extra),
    );
  }
});
