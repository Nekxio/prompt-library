import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/worker.ts';

const prompt = 'https://example.org/prompts/example/';

test('the Worker passes static requests and responses through unchanged', async () => {
  for (const [url, status] of [
    [prompt, 200],
    [prompt + 'prompt.txt', 200],
    ['https://example.org/catalog.json', 200],
    [prompt, 404],
    [prompt, 307],
  ] as const) {
    const original = new Response('asset', {
      status,
      headers: { 'content-type': 'text/html' },
    });
    const request = new Request(url, {
      headers: { 'If-None-Match': '"static"' },
    });
    const response = await worker.fetch(request, {
      ASSETS: {
        fetch: async (assetRequest: Request) => {
          assert.equal(assetRequest, request);
          return original;
        },
      },
    });
    assert.equal(response, original);
  }
});

test('a conditional HEAD can reuse the static prompt validator', async () => {
  const req = new Request(prompt, {
    method: 'HEAD',
    headers: { 'If-None-Match': '"static"' },
  });
  const res = await worker.fetch(req, {
    ASSETS: {
      fetch: async (assetRequest: Request) => {
        assert.equal(assetRequest, req);
        return new Response(null, {
          status: 304,
          headers: {
            etag: '"static"',
            'x-robots-tag': 'noindex',
          },
        });
      },
    },
  });
  assert.equal(res.body, null);
  assert.equal(res.status, 304);
  assert.equal(res.headers.get('etag'), '"static"');
  assert.equal(res.headers.get('x-robots-tag'), 'noindex');
});
