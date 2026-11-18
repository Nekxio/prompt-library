import assert from 'node:assert/strict';
import { expect, test } from '@playwright/test';
import type { Prompt } from '../src/lib/catalog.ts';

type CatalogueEntry = Pick<Prompt, 'slug' | 'title' | 'fields' | 'skills'>;

test('MCP retrieves the published catalogue and its unchanged plain-text template', async ({
  request,
}) => {
  const slug = 'concevoir-un-plan-d-implementation';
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
    skills: prompt.skills,
    url: new URL(url, 'https://prompts.leohilaire.com').href,
    template: (await raw.body()).toString('utf8'),
  });
});
