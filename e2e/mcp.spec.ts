import assert from 'node:assert/strict';
import { expect, test } from '@playwright/test';
import type { Prompt } from '../src/lib/catalog.ts';

type CatalogueEntry = Pick<Prompt, 'slug' | 'title' | 'fields' | 'skills'>;

test('the published prompts that accept references expose an optional source list', async ({
  request,
}) => {
  const response = await request.get('/catalog.json');
  const { prompts }: { prompts: CatalogueEntry[] } = await response.json();
  for (const slug of [
    'cadrer-une-fonctionnalite',
    'concevoir-un-plan-d-implementation',
    'faire-une-revue-de-code',
    'rechercher-des-informations',
    'couvrir-un-comportement-par-des-tests',
    'isoler-les-conditions-d-un-bug-intermittent',
    'mesurer-et-ameliorer-les-performances',
  ]) {
    expect(
      prompts.find((entry) => entry.slug === slug)?.fields,
      slug,
    ).toContainEqual(
      expect.objectContaining({
        name: 'sources',
        repeatable: true,
        optionalPrefix: '\n\n### Sources\n\n',
      }),
    );
  }
  const command = prompts.find(
    (entry) => entry.slug === 'preparer-une-commande-impeccable',
  );
  assert.ok(command);
  expect(command.fields.some(({ name }) => name === 'sources')).toBe(false);
});

for (const slug of [
  'concevoir-un-plan-d-implementation',
  'faire-une-revue-de-code',
]) {
  test(`MCP retrieves the published fields and exact plain-text template for ${slug}`, async ({
    request,
  }) => {
    const url = '/prompts/' + slug + '/';
    const [catalogue, raw, call] = await Promise.all([
      request.get('/catalog.json'),
      request.get(url + 'prompt.txt'),
      request.post('/mcp', {
        headers: {
          Accept: 'application/json, text/event-stream',
          'MCP-Protocol-Version': '2025-11-25',
        },
        data: {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'get_prompt', arguments: { slug } },
        },
      }),
    ]);

    expect(catalogue.ok()).toBe(true);
    expect(raw.ok()).toBe(true);
    expect(call.ok()).toBe(true);
    expect(call.headers()['x-robots-tag']).toBe('noindex');
    const { prompts }: { prompts: CatalogueEntry[] } = await catalogue.json();
    const prompt = prompts.find((entry) => entry.slug === slug);
    assert.ok(prompt);

    const text = await call.text();
    const data = call.headers()['content-type'].startsWith('text/event-stream')
      ? text
          .split('\n')
          .find((line) => line.startsWith('data: {'))
          ?.slice(6)
      : text;
    assert.ok(data);
    const { result } = JSON.parse(data);
    expect(result.structuredContent).toMatchObject({
      slug,
      title: prompt.title,
      fields: prompt.fields,
      ...(prompt.skills && { skills: prompt.skills }),
      url: new URL(url, 'https://prompts.leohilaire.com').href,
      template: (await raw.body()).toString('utf8'),
    });
  });
}
