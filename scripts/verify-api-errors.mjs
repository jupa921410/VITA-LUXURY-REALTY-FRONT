import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const apiModuleUrl = pathToFileURL(resolve('node_modules/.tmp/api-tests/api.js')).href;
let moduleId = 0;
const loadApi = () => import(apiModuleUrl + '?case=' + ++moduleId);

before(async () => {
  await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      ssr: 'src/lib/api.ts',
      outDir: 'node_modules/.tmp/api-tests',
      emptyOutDir: true,
      rolldownOptions: { output: { entryFileNames: 'api.js' } },
    },
  });
});

// Exercise the production API client, including runtime config and HTTP parsing.
// Only a confirmed missing/gone response should permit a page to emit noindex.
test('only HTTP 404 and 410 identify missing content', async t => {
  for (const status of [404, 410, 403, 422, 429, 500, 503]) {
    await t.test('HTTP ' + status, async t => {
      const { apiRequest, ApiError, isMissingContentError } = await loadApi();
      t.mock.method(globalThis, 'fetch', async url => {
        if (url === '/config.json') return Response.json({ apiUrl: 'https://api.example.test/api' });
        assert.equal(url, 'https://api.example.test/api/posts/example');
        // Laravel may return HTML for a missing route instead of a JSON body.
        if (status === 404) return new Response('<h1>Not Found</h1>', { status });
        return Response.json(status === 410 ? null : { message: 'Request failed' }, { status });
      });
      await assert.rejects(apiRequest('/posts/example'), error => {
        assert(error instanceof ApiError);
        assert.equal(error.status, status);
        assert.equal(isMissingContentError(error), status === 404 || status === 410);
        return true;
      });
    });
  }
});

test('a network failure does not identify missing content', async t => {
  const { apiRequest, isMissingContentError } = await loadApi();
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === '/config.json') return Response.json({ apiUrl: 'https://api.example.test/api' });
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(apiRequest('/properties/example'), error => {
    assert.equal(isMissingContentError(error), false);
    return true;
  });
});

test('a missing runtime config does not mark every page as missing', async t => {
  const { apiRequest, isMissingContentError } = await loadApi();
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, '/config.json');
    return new Response('', { status: 404 });
  });
  await assert.rejects(apiRequest('/posts/example'), error => {
    assert.equal(isMissingContentError(error), false);
    return true;
  });
});

test('successful content and validation messages keep their existing API contract', async t => {
  const { apiRequest, isMissingContentError } = await loadApi();
  const post = { title: 'Published article', slug: 'example' };
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === '/config.json') return Response.json({ apiUrl: 'https://api.example.test/api' });
    if (url.endsWith('/posts/example')) return Response.json(post);
    return Response.json({ errors: { email: ['Enter a valid email.'] } }, { status: 422 });
  });
  assert.deepEqual(await apiRequest('/posts/example'), post);
  await assert.rejects(apiRequest('/contact'), error => {
    assert.equal(error.message, 'Enter a valid email.');
    assert.equal(isMissingContentError(error), false);
    return true;
  });
});

test('GET requests stay simple for cross-origin browsers while JSON writes declare their body', async t => {
  const { apiRequest } = await loadApi();
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    if (url === '/config.json') return Response.json({ apiUrl: 'https://api.example.test/api' });
    const headers = new Headers(options.headers);
    assert.equal(headers.get('Accept'), 'application/json');
    if (url.endsWith('/properties')) {
      assert.equal(headers.has('Content-Type'), false);
      return Response.json([]);
    }
    assert.equal(headers.get('Content-Type'), 'application/json');
    return Response.json({ ok: true });
  });
  assert.deepEqual(await apiRequest('/properties'), []);
  assert.deepEqual(await apiRequest('/contact', { method: 'POST', body: JSON.stringify({ name: 'Test' }) }), { ok: true });
});
