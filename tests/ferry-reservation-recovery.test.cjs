const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const invite = 'fixture-only-invite-not-production';
const routePath = path.resolve(__dirname, '../src/app/private/ferry-christmas/[invite]/route.ts');
async function loadRoute() {
  const source = fs.readFileSync(routePath, 'utf8').replace("import { ferryChristmasArtworkBase64 } from './artwork';", "const ferryChristmasArtworkBase64 = '';");
  let code;
  try {
    const ts = require('typescript');
    code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' || !require('node:module').stripTypeScriptTypes) throw error;
    code = require('node:module').stripTypeScriptTypes(source);
  }
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
}
async function fixture(t, response, overrides = {}, origin = 'https://www.grandmajazz.com') {
  const keys = { PRIVATE_FERRY_INVITE_CODE: invite, PRIVATE_FERRY_BOOKINGS_ENABLED: 'true', PRIVATE_FERRY_BACKEND_KEY: 'fixture-only-key-not-production-value', EVENTS_PLATFORM_ORIGIN: 'https://example.invalid' };
  const prior = Object.fromEntries(Object.keys(keys).map(key => [key, process.env[key]]));
  Object.assign(process.env, keys);
  t.after(() => { for (const [key, value] of Object.entries(prior)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } });
  t.mock.method(Date, 'now', () => Date.parse('2026-12-18T12:00:00Z'));
  const fetch = t.mock.method(globalThis, 'fetch', async () => response);
  const { POST, GET } = await loadRoute();
  const payload = { family: 'Sister Sena', email: 'sena@example.invalid', phone: '+66 (81) 234-5678', termsAccepted: true, ageConfirmed: true, ...overrides };
  const request = new Request('https://www.grandmajazz.com/private/ferry-christmas/' + invite, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  const params = { params: Promise.resolve({ invite }) };
  return { result: await POST(request, params), fetch, GET, params };
}
test('Ferry rejects malformed phone locally with a correctable error, not a generic outage', async t => {
  const { result, fetch } = await fixture(t, null, { phone: 'not a mobile' });
  assert.equal(result.status, 400);
  assert.match((await result.json()).error, /valid mobile number/);
  assert.equal(fetch.mock.callCount(), 0);
  assert.match(result.headers.get('cache-control'), /no-store/);
});
test('Ferry still rejects a foreign origin before calling the backend', async t => {
  const { result, fetch } = await fixture(t, null, {}, 'https://example.invalid');
  assert.equal(result.status, 403);
  assert.equal(fetch.mock.callCount(), 0);
});
test('Ferry keeps private identity and duplicate-seat conflicts actionable', async t => {
  const { result } = await fixture(t, Response.json({ error: 'There is already a seat under that Family name.' }, { status: 409 }));
  assert.equal(result.status, 409);
  assert.match((await result.json()).error, /already a seat/);
});
test('Ferry shows a rate-limit recovery message and does not make a second request', async t => {
  const { result, fetch } = await fixture(t, Response.json({}, { status: 429 }));
  assert.equal(result.status, 429);
  assert.match((await result.json()).error, /wait a few minutes/);
  assert.equal(fetch.mock.callCount(), 1);
});
test('Ferry recognizes a confirmed duplicate without issuing a second request or revealing a ticket token', async t => {
  const { result, fetch } = await fixture(t, Response.json({ ok: true, duplicate: true, ticketToken: 'must-not-be-exposed' }, { status: 201 }));
  assert.equal(result.status, 201);
  assert.deepEqual(await result.json(), { ok: true, duplicate: true });
  assert.equal(fetch.mock.callCount(), 1);
});
test('Ferry invitation explains the full brick name, browser fallback and private help without changing payment terms', async t => {
  const { GET, params } = await fixture(t, Response.json({ ok: true }, { status: 201 }));
  const page = await GET(new Request('https://www.grandmajazz.com/private/ferry-christmas/' + invite), params);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /full name exactly as it appears on your Family brick/);
  assert.match(html, /Do not join again/);
  assert.match(html, /Message AC privately/);
  assert.match(html, /Safari or Chrome/);
  assert.match(html, /฿2,000 per person/);
  assert.match(page.headers.get('x-robots-tag'), /noindex/);
});
