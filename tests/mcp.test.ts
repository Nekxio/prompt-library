import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  CallToolResult,
  InitializeResult,
  ListToolsResult,
} from '@modelcontextprotocol/server';
import worker from '../src/worker.ts';

const site = 'https://prompts.leohilaire.com';
const endpoint = site + '/mcp';
const protocolVersion = '2025-11-25';
const template = '\uFEFF\r\n  Préparez {{topic}}.\r\n\r\n  \\{{literal\\}}\r\n';
const first = {
  slug: 'example',
  title: 'Préparer un exemple',
  description: 'Exemple de catalogue.',
  url: '/prompts/example/',
  rawUrl: '/prompts/example/prompt.txt',
  fields: [{ name: 'topic', label: 'Sujet', choices: ['Un', 'Deux'] }],
  skills: [{ name: 'review', when: 'Pour relire le résultat.' }],
  recommendedModels: { gpt: { model: 'GPT de test', effort: 'High' } },
};
const second = {
  slug: 'bare',
  title: 'Lire un texte',
  description: 'Exemple sans conseil.',
  url: '/prompts/bare/',
  rawUrl: '/prompts/bare/prompt.txt',
  fields: [],
};

const createEnv = (catalogue: unknown = { prompts: [first, second] }) => {
  const calls: string[] = [];
  const env = {
    ASSETS: {
      fetch: async (request: Request) => {
        assert.equal(new URL(request.url).origin, site);
        assert.equal(request.method, 'GET');
        assert.equal(request.headers.get('authorization'), null);
        assert.equal(request.headers.get('cookie'), null);

        const { pathname } = new URL(request.url);
        calls.push(pathname);
        if (pathname === '/catalog.json') return Response.json(catalogue);
        if (pathname === first.rawUrl || pathname === second.rawUrl) {
          return new Response(template);
        }
        return new Response('Asset not found', { status: 404 });
      },
    },
  };
  return { calls, env };
};

const post = (
  method: string,
  params?: unknown,
  headers: HeadersInit = {},
  url = endpoint,
): Request =>
  new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': protocolVersion,
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });

const readResult = async <T>(
  response: Response,
): Promise<{ result: T; error?: { message: string } }> => {
  assert.equal(response.status, 200);
  const text = await response.text();
  const data = response.headers
    .get('content-type')
    ?.startsWith('text/event-stream')
    ? text
        .split('\n')
        .find((line) => line.startsWith('data: {'))
        ?.slice(6)
    : text;
  assert.ok(data);
  return JSON.parse(data);
};

const readTool = async (response: Response) => {
  const { result } = await readResult<CallToolResult>(response);
  assert.equal(result.isError, undefined);
  const content = result.content![0];
  assert.equal(content?.type, 'text');
  const value: unknown = JSON.parse(content.text);
  assert.deepEqual(result.structuredContent, value);
  return value;
};

test('MCP negotiates stateless Streamable HTTP and lists only the two read-only tools', async () => {
  const { env, calls } = createEnv();
  const init = await worker.fetch(
    post('initialize', {
      protocolVersion,
      capabilities: {},
      clientInfo: { name: 'protocol-test', version: '1.0.0' },
    }),
    env,
  );
  const { result: initialized } = await readResult<InitializeResult>(init);
  assert.equal(initialized.protocolVersion, protocolVersion);
  assert.equal(initialized.serverInfo.name, 'prompt-library');
  assert.equal(init.headers.get('Mcp-Session-Id'), null);
  assert.equal(init.headers.get('Cache-Control'), 'no-store');
  assert.equal(init.headers.get('X-Robots-Tag'), 'noindex');

  const { result: discovery } = await readResult<ListToolsResult>(
    await worker.fetch(post('tools/list'), env),
  );
  assert.deepEqual(
    discovery.tools.map(({ name, annotations }) => [
      name,
      annotations?.readOnlyHint,
    ]),
    [
      ['list_prompts', true],
      ['get_prompt', true],
    ],
  );
  assert.deepEqual(calls, []);
});

test('list_prompts accepts no arguments and reads only the published summaries', async () => {
  const { env, calls } = createEnv();
  const response = await worker.fetch(
    post('tools/call', { name: 'list_prompts' }),
    env,
  );
  assert.deepEqual(await readTool(response), {
    prompts: [first, second].map(({ slug, title, description }) => ({
      slug,
      title,
      description,
    })),
  });
  assert.deepEqual(calls, ['/catalog.json']);
});

test('get_prompt preserves the entire raw template and only includes authored guidance', async () => {
  const { calls, env } = createEnv();
  for (const entry of [first, second]) {
    const response = await worker.fetch(
      post(
        'tools/call',
        { name: 'get_prompt', arguments: { slug: entry.slug } },
        { authorization: 'Bearer fixture', cookie: 'fixture=1' },
      ),
      env,
    );
    const { slug, title, url, fields, skills, recommendedModels } = {
      skills: undefined,
      recommendedModels: undefined,
      ...entry,
    };
    assert.deepEqual(await readTool(response), {
      slug,
      title,
      url: site + url,
      template,
      fields,
      ...(skills && { skills }),
      ...(recommendedModels && { recommendedModels }),
    });
  }
  assert.deepEqual(calls, [
    '/catalog.json',
    first.rawUrl,
    '/catalog.json',
    second.rawUrl,
  ]);
});

test('unknown slugs produce a tool error without reading a raw asset', async () => {
  const { calls, env } = createEnv();
  const response = await worker.fetch(
    post('tools/call', { name: 'get_prompt', arguments: { slug: 'unknown' } }),
    env,
  );
  const { result } = await readResult<CallToolResult>(response);
  assert.equal(result.isError, true);
  assert.deepEqual(result.content, [
    { type: 'text', text: 'Prompt introuvable.' },
  ]);
  assert.deepEqual(calls, ['/catalog.json']);
});

test('tool inputs cannot supply prompt answers or override the raw asset path', async () => {
  const { calls, env } = createEnv();
  for (const params of [
    { name: 'list_prompts', arguments: { topic: 'fixture' } },
    { name: 'get_prompt', arguments: { slug: '../atelier' } },
    {
      name: 'get_prompt',
      arguments: { slug: first.slug, topic: 'fixture' },
    },
  ]) {
    const { result, error } = await readResult<CallToolResult>(
      await worker.fetch(post('tools/call', params), env),
    );
    assert.ok(result?.isError || error);
  }
  assert.deepEqual(calls, []);
});

test('an unsafe rawUrl or an unavailable asset produces a generic tool error', async () => {
  for (const rawUrl of ['https://example.org/raw.txt', '/atelier/']) {
    const { calls, env } = createEnv({ prompts: [{ ...first, rawUrl }] });
    const response = await worker.fetch(
      post('tools/call', {
        name: 'get_prompt',
        arguments: { slug: first.slug },
      }),
      env,
    );
    const { result } = await readResult<CallToolResult>(response);
    assert.equal(result.isError, true);
    assert.deepEqual(result.content, [
      { type: 'text', text: 'Le catalogue de prompts est indisponible.' },
    ]);
    assert.deepEqual(calls, ['/catalog.json']);
  }

  const { env } = createEnv();
  const unavailable = {
    ASSETS: {
      fetch: async (request: Request) =>
        new URL(request.url).pathname === '/catalog.json'
          ? env.ASSETS.fetch(request)
          : new Response('<p>Unavailable</p>', {
              headers: { 'content-type': 'text/html' },
            }),
    },
  };
  const { result } = await readResult<CallToolResult>(
    await worker.fetch(
      post('tools/call', {
        name: 'get_prompt',
        arguments: { slug: first.slug },
      }),
      unavailable,
    ),
  );
  assert.equal(result.isError, true);
  assert.deepEqual(result.content, [
    { type: 'text', text: 'Le catalogue de prompts est indisponible.' },
  ]);
});

test('MCP accepts same-origin requests and rejects other origins before reading assets', async () => {
  const { calls, env } = createEnv();
  for (const origin of ['https://example.org', site + ':8787', 'null']) {
    const response = await worker.fetch(
      post('tools/call', { name: 'list_prompts' }, { origin }),
      env,
    );
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex');
  }
  const otherHost = 'http://other-host.test';
  const rebound = await worker.fetch(
    post('tools/list', undefined, { origin: otherHost }, otherHost + '/mcp'),
    env,
  );
  assert.equal(rebound.status, 403);
  assert.deepEqual(calls, []);
  const response = await worker.fetch(
    post('tools/call', { name: 'list_prompts' }, { origin: site }),
    env,
  );
  assert.ok(await readTool(response));

  const loopback = 'http://127.0.0.1:8787';
  const local = await worker.fetch(
    post('tools/list', undefined, { origin: loopback }, loopback + '/mcp'),
    env,
  );
  assert.equal(local.status, 200);
});

test('GET does not open a session and other paths keep the static asset routing', async () => {
  const { calls, env } = createEnv();
  assert.equal(
    (
      await worker.fetch(
        new Request(endpoint, { headers: { accept: 'text/event-stream' } }),
        env,
      )
    ).status,
    405,
  );
  assert.equal(
    (await worker.fetch(new Request(endpoint + '/'), env)).status,
    404,
  );
  assert.deepEqual(calls, ['/mcp/']);
});
