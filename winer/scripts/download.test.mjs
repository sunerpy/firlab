// Run offline from winer/ with node --experimental-strip-types --test scripts/download.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';

import { downloadInstaller, githubInstaller } from '../src/.vitepress/theme/download.ts';

const cdn = 'https://download.firlab.app/winer';
const github = 'https://github.com/sunerpy/winer/releases';
const githubApi = 'https://api.github.com/repos/sunerpy/winer/releases/latest';
const githubFile = 'winer_0.0.31_x64-setup.exe';
const release = {
  tag_name: 'v0.0.31',
  draft: false,
  prerelease: false,
  assets: [{ name: githubFile, state: 'uploaded', browser_download_url: 'https://example.invalid/' }],
};
const file = 'winer_0.0.30_x64-setup.exe';
const body = new Uint8Array([77, 90, 0, 255, 3]);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const installerUrl = cdn + '/v0.0.30/' + file;
const signature = 'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZQ==';
// The shape download.firlab.app/winer/latest.json has had since 0.0.30: the updater manifest
// with both platform URLs on the mirror and the installer's SHA-256 added at the top level.
const source = {
  version: '0.0.30',
  notes: '## [0.0.30](https://github.com/sunerpy/winer/compare/v0.0.29...v0.0.30)',
  pub_date: '2026-12-20T18:36:11Z',
  platforms: {
    'windows-x86_64': { signature, url: installerUrl },
    'windows-x86_64-nsis': { signature, url: installerUrl },
  },
  sha256: digest(body),
};
const toGitHubApi = github + '/download/v0.0.31/' + githubFile;
const toSameVersion = github + '/download/v0.0.30/' + file;
const flush = () => new Promise((resolve) => setImmediate(resolve));

async function run(
  manifest = Response.json(source),
  installer = new Response(body),
  api = Response.json(release),
) {
  const calls = [];
  const requests = [manifest, installer];
  const result = await downloadInstaller(
    new AbortController().signal,
    () => {},
    async (url, options) => {
      calls.push({ url, options });
      if (url === githubApi) return api;
      const next = requests.shift();
      if (next instanceof Error) throw next;
      return next;
    },
  );
  return { result, calls, urls: calls.map(({ url }) => url) };
}

test('verifies the complete file, using the versioned Cloudflare URL and no credentials', async () => {
  const { result, calls, urls } = await run();
  assert.deepEqual(urls, [cdn + '/latest.json', installerUrl]);
  for (const { options } of calls) {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'manual');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.cache, 'no-store');
  }
  assert.equal(result.kind, 'ready');
  assert.equal(result.name, file);
  assert.deepEqual(new Uint8Array(result.bytes), body);
});

test('resolves GitHub once when Cloudflare cannot be read or lacks the installer', async () => {
  const cases = [
    [new Error('CORS'), 'network'],
    [new Response(null, { status: 503 }), 'network'],
    [new Response(null, { status: 404 }), 'network'],
    [new Response('not JSON'), 'check'],
    [Response.json({}), 'check'],
    [Response.json({ ...source, sha256: undefined }), 'check'],
    [Response.json({ ...source, platforms: { 'windows-x86_64-nsis': source.platforms['windows-x86_64'] } }), 'check'],
  ];
  for (const [missing, reason] of cases) {
    const { result, urls } = await run(missing);
    assert.equal(result.kind, 'fallback');
    assert.equal(result.reason, reason);
    assert.equal(result.url, toGitHubApi);
    assert.deepEqual(urls, [cdn + '/latest.json', githubApi]);
  }
});

test('a lost connection after a valid manifest pins the same version on GitHub', async () => {
  for (const failure of [new Error('connection lost'), new Response(null, { status: 404 })]) {
    const { result, urls } = await run(Response.json(source), failure);
    assert.equal(result.kind, 'fallback');
    assert.equal(result.reason, 'network');
    assert.equal(result.url, toSameVersion);
    assert.deepEqual(urls, [cdn + '/latest.json', installerUrl]);
  }
});

test('choosing GitHub bypasses Cloudflare and never follows an asset URL from the response', async () => {
  const calls = [];
  const result = await githubInstaller(
    new AbortController().signal,
    () => {},
    async (url) => {
      calls.push(url);
      return Response.json(release);
    },
  );
  assert.deepEqual(calls, [githubApi]);
  assert.equal(result.url, toGitHubApi);
  assert.equal(result.reason, 'choice');
});

test('falls back to the release page when the GitHub API has no usable stable installer', async () => {
  for (const api of [
    new Response(null, { status: 403 }),
    new Response(null, { status: 429 }),
    new Response('not JSON'),
    Response.redirect('https://example.invalid/'),
    Response.json({ ...release, draft: true }),
    Response.json({ ...release, prerelease: true }),
    Response.json({ ...release, tag_name: 'v0.0.31-beta.1' }),
    Response.json({ ...release, tag_name: '0.0.31' }),
    Response.json({ ...release, assets: [{ name: githubFile, state: 'starter' }] }),
    Response.json({ ...release, assets: [{ name: file, state: 'uploaded' }] }),
  ]) {
    const { result, urls } = await run(new Error('offline'), null, api);
    assert.equal(result.url, github + '/latest');
    assert.deepEqual(urls, [cdn + '/latest.json', githubApi]);
  }
});

test('limits the GitHub API wait and returns the native release link on timeout', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = githubInstaller(
    new AbortController().signal,
    () => {},
    async (_, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  );
  t.mock.timers.tick(8_000);
  assert.equal((await pending).url, github + '/latest');
});

test('never requests a URL from an inconsistent manifest, and asks GitHub afresh', async () => {
  for (const url of [
    installerUrl + '?download=1',
    installerUrl + '#x',
    installerUrl.replace('/v0.0.30/', '/v1.0.0/'),
    installerUrl.replace('download.', 'elsewhere.'),
    installerUrl.replace('https:', 'http:'),
    installerUrl + '/..',
    'https://github.com/sunerpy/winer/releases/download/v0.0.30/' + file,
  ]) {
    const platforms = { ...source.platforms, 'windows-x86_64': { signature, url } };
    const { result, urls } = await run(Response.json({ ...source, platforms }));
    assert.equal(result.kind, 'fallback');
    assert.equal(result.reason, 'check');
    assert.equal(result.url, toGitHubApi);
    assert.deepEqual(urls, [cdn + '/latest.json', githubApi]);
  }
  for (const bad of [
    { version: 'v0.0.30' },
    { version: '0.0.30/../../' },
    { version: 300 },
    { sha256: source.sha256.toUpperCase() },
    { sha256: 'xyz' },
    { sha256: null },
  ]) {
    const { result, urls } = await run(Response.json({ ...source, ...bad }));
    assert.equal(result.reason, 'check');
    assert.equal(result.url, toGitHubApi);
    assert.deepEqual(urls, [cdn + '/latest.json', githubApi]);
  }
});

test('never saves a file with the wrong checksum, and follows no redirect', async () => {
  const wrong = await run(Response.json(source), new Response('wrong'));
  assert.equal(wrong.result.kind, 'fallback');
  assert.equal(wrong.result.reason, 'check');
  assert.equal(wrong.result.url, toGitHubApi);
  assert.deepEqual(wrong.urls, [cdn + '/latest.json', installerUrl, githubApi]);

  const manifest = await run(Response.redirect('https://example.invalid/'));
  assert.equal(manifest.result.reason, 'check');
  assert.deepEqual(manifest.urls, [cdn + '/latest.json', githubApi]);

  const installer = await run(Response.json(source), Response.redirect('https://example.invalid/'));
  assert.equal(installer.result.reason, 'check');
  assert.deepEqual(installer.urls, [cdn + '/latest.json', installerUrl, githubApi]);
});

test('treats an opaque redirect as a redirect, not as Cloudflare being down', async () => {
  // Under redirect: 'manual' a browser reports a redirect as type 'opaqueredirect' with status 0,
  // which Node's fetch never returns, so the test sets that type on an error response (status 0).
  const opaque = () => Object.defineProperty(Response.error(), 'type', { value: 'opaqueredirect' });
  assert.equal(opaque().status, 0);

  const manifest = await run(opaque());
  assert.equal(manifest.result.reason, 'check');
  assert.equal(manifest.result.url, toGitHubApi);
  assert.deepEqual(manifest.urls, [cdn + '/latest.json', githubApi]);

  const installer = await run(Response.json(source), opaque());
  assert.equal(installer.result.reason, 'check');
  assert.equal(installer.result.url, toGitHubApi);
  assert.deepEqual(installer.urls, [cdn + '/latest.json', installerUrl, githubApi]);
});

test('refuses an installer far larger than winer ships', async () => {
  const huge = new Response(body, { headers: { 'content-length': String(129 * 1024 * 1024) } });
  const { result, urls } = await run(Response.json(source), huge);
  assert.equal(result.reason, 'check');
  assert.deepEqual(urls, [cdn + '/latest.json', installerUrl, githubApi]);
});

test('stops reading a streamed installer without a content-length once it passes the limit', async () => {
  // 20 chunks of 8 MiB (160 MiB, over the 128 MiB limit) whose hash the manifest carries, so only
  // the size limit keeps this file from being saved.
  const chunk = new Uint8Array(8 * 1024 * 1024).fill(1);
  const parts = 20;
  const hash = createHash('sha256');
  for (let part = 0; part < parts; part++) hash.update(chunk);
  let sent = 0;
  let cancelled = false;
  const streamed = new Response(
    new ReadableStream({
      pull(controller) {
        controller.enqueue(chunk);
        if (++sent === parts) controller.close();
      },
      cancel() {
        cancelled = true;
      },
    }),
  );
  assert.equal(streamed.headers.get('content-length'), null);
  const { result, urls } = await run(Response.json({ ...source, sha256: hash.digest('hex') }), streamed);
  assert.equal(result.kind, 'fallback');
  assert.equal(result.reason, 'check');
  assert.equal(result.url, toGitHubApi);
  assert.deepEqual(urls, [cdn + '/latest.json', installerUrl, githubApi]);
  assert.ok(cancelled);
  assert.ok(sent < parts);
});

test('without Web Crypto nothing is read from Cloudflare', async (t) => {
  const crypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
  t.after(() => Object.defineProperty(globalThis, 'crypto', crypto));
  const { result, urls } = await run();
  assert.equal(result.reason, 'check');
  assert.deepEqual(urls, [githubApi]);
});

test('cancelling a pending request never starts a fallback', async () => {
  const controller = new AbortController();
  const result = await downloadInstaller(
    controller.signal,
    () => {},
    async (_, { signal }) => {
      controller.abort();
      signal.throwIfAborted();
      throw new Error('The request should have been aborted');
    },
  );
  assert.equal(result.kind, 'cancelled');
});

/** An installer response that sends `parts` one by one, each after `every` ms (mocked); with
 * `every` null it sends the first part at once and then nothing. */
function trickle(bytes, parts, every, signal) {
  let sent = 0;
  const size = Math.ceil(bytes.byteLength / parts);
  const stream = new ReadableStream({
    start(controller) {
      signal.addEventListener('abort', () => controller.error(signal.reason));
    },
    pull(controller) {
      if (every === null) {
        if (sent === 0) {
          controller.enqueue(bytes.slice(0, size));
          sent = size;
          return;
        }
        return new Promise(() => {});
      }
      return new Promise((resolve) =>
        setTimeout(() => {
          controller.enqueue(bytes.slice(sent, sent + size));
          sent += size;
          if (sent >= bytes.byteLength) controller.close();
          resolve();
        }, every),
      );
    },
  });
  return new Response(stream, { headers: { 'content-length': String(bytes.byteLength) } });
}

test('a slow download that keeps moving is never cut off, and reports its progress', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const slow = new Uint8Array(8).fill(7);
  const shares = [];
  const pending = downloadInstaller(
    new AbortController().signal,
    (phase, done) => {
      if (phase === 'installer') shares.push(done);
    },
    async (url, { signal }) =>
      url.endsWith('/latest.json')
        ? Response.json({ ...source, sha256: digest(slow) })
        : trickle(slow, 8, 15_000, signal),
  );
  // 8 parts 15 s apart: two minutes in all, each gap inside the 20 s allowed without a byte.
  for (let part = 0; part < 8; part++) {
    await flush();
    t.mock.timers.tick(15_000);
  }
  const result = await pending;
  assert.equal(result.kind, 'ready');
  assert.deepEqual(new Uint8Array(result.bytes), slow);
  assert.deepEqual(shares, [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]);
});

test('a stalled body times out on the same version even after the response headers arrive', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = downloadInstaller(
    new AbortController().signal,
    () => {},
    async (url, { signal }) =>
      url.endsWith('/latest.json') ? Response.json(source) : trickle(body, 5, null, signal),
  );
  await flush();
  t.mock.timers.tick(20_000);
  const result = await pending;
  assert.equal(result.kind, 'fallback');
  assert.equal(result.reason, 'network');
  assert.equal(result.url, toSameVersion);
});
