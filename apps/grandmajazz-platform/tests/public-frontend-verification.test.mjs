import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyPublicFrontend } from '../script/verify-public-frontend.mjs';

const release = '6d102bdf4bab3b57f38bae8e75d3d72fa6c6dba0';
const entry = '/assets/index-new.js';
const html = `<script type="module" src="${entry}"></script>`;
const opts = { release, entry, attempts: 3, delayMs: 0 };
const response = (body = html, status = 200) => new Response(body, { status });

test('checks both embedded routes, exact script asset and Family without writes', async () => {
  const calls = [];
  const result = await verifyPublicFrontend(opts, { fetcher: async (url, init) => {
    calls.push(url); assert.equal(init.method, undefined); assert.ok(init.signal); return response();
  }, report() {} });
  assert.equal(result.attempts, 1);
  assert.deepEqual(calls.map(url => url.pathname), ['/api/platform-page/events/', '/garments/', entry, '/family-wall/']);
  assert.equal(calls[0].searchParams.get('release'), release);
});

test('retries a stale successful HTML response and waits for both routes', async () => {
  let events = 0, waits = 0;
  const result = await verifyPublicFrontend(opts, { fetcher: async url => {
    if (url.pathname === '/api/platform-page/events/' && ++events === 1) return response('<script src="/assets/index-old.js"></script>');
    return response();
  }, wait: async () => { waits++; }, report() {} });
  assert.equal(result.attempts, 2); assert.equal(waits, 1);
});

test('does not accept an entry mentioned only as ordinary text', async () => {
  let waits = 0;
  await assert.rejects(verifyPublicFrontend(opts, { fetcher: async () => response(`<p>${entry}</p>`), wait: async () => { waits++; }, report() {} }), /did not pass/);
  assert.equal(waits, 2);
});

test('fails with a useful mismatch after bounded attempts, with no deployment', async () => {
  let calls = 0;
  await assert.rejects(verifyPublicFrontend(opts, { fetcher: async () => { calls++; return response('<script src="/assets/index-old.js"></script>'); }, wait: async () => {}, report() {} }), /expected .*index-new.*observed .*index-old/);
  assert.equal(calls, 3);
});

test('retries HTTP failure and unavailable asset instead of falsely passing', async () => {
  let asset = 0;
  const result = await verifyPublicFrontend(opts, { fetcher: async url => url.pathname === entry && ++asset === 1 ? response('not ready', 503) : response(), wait: async () => {}, report() {} });
  assert.equal(result.attempts, 2);
});

test('keeps Family failure blocking the verification', async () => {
  await assert.rejects(verifyPublicFrontend(opts, { fetcher: async url => response(html, url.pathname === '/family-wall/' ? 404 : 200), wait: async () => {}, report() {} }), /family-wall.*HTTP 404/);
});

test('rejects missing, multiple or malformed entries before network access', async () => {
  for (const invalid of ['', `${entry}\n${entry}`, 'https://other.example/entry.js']) {
    await assert.rejects(verifyPublicFrontend({ ...opts, entry: invalid }, { fetcher: async () => { assert.fail('unexpected request'); } }), /exactly one built platform entry/);
  }
});

test('bounds retries and requires exact release identity', async () => {
  await assert.rejects(verifyPublicFrontend({ ...opts, release: 'main' }), /exact release commit/);
  await assert.rejects(verifyPublicFrontend({ ...opts, attempts: 100 }), /bounds/);
});
