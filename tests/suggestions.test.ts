import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSuggestionUrl } from '../src/lib/suggestions.ts';

const settings = {
  site: 'https://catalogue.example/',
  repository: 'https://github.com/example/library/',
};
const path = '/prompts/example/';

test('a GitHub issue draft contains only the authored title and canonical prompt URL', () => {
  const title = 'Une idée & une autre ?';
  const url = new URL(buildSuggestionUrl(title, path, settings)!);
  assert.equal(
    url.origin + url.pathname,
    'https://github.com/example/library/issues/new',
  );
  assert.deepEqual(
    [...url.searchParams],
    [
      ['title', title],
      ['body', 'https://catalogue.example/prompts/example/'],
    ],
  );
});

test('suggestions need a configured public repository, site origin and a canonical prompt path', () => {
  for (const repository of [
    undefined,
    '',
    'https://gitlab.com/example/library',
    'https://github.com/example',
    'https://github.com/example/repo/issues',
    'https://user@github.com/example/repo',
    'https://github.com/example/repo?x=1',
  ]) {
    assert.equal(
      buildSuggestionUrl('Example', path, { ...settings, repository }),
      undefined,
    );
  }
  for (const site of [
    undefined,
    '/catalogue',
    'http://catalogue.example',
    'https://catalogue.example/?private',
    'https://user@catalogue.example',
  ]) {
    assert.equal(
      buildSuggestionUrl('Example', path, { ...settings, site }),
      undefined,
    );
  }
  for (const invalid of [
    '//other.example/',
    path + '?draft=secret',
    path + '#answer',
    '/other/',
    '/prompts/../',
  ]) {
    assert.equal(buildSuggestionUrl('Example', invalid, settings), undefined);
  }
});
