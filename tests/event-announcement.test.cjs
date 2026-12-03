const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(filename) {
  if (!fs.existsSync(filename) && filename.endsWith('.ts') && fs.existsSync(`${filename}x`)) filename += 'x';
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(source, { module, exports: module.exports, URL, URLSearchParams, Response, require: name => {
    if (name === 'next/link') return ({ children, ...props }) => React.createElement('a', props, children);
    if (name === '@/lib/structuredData' || name === './structuredData') return {
      SITE_URL: 'https://www.grandmajazz.com', serializeJsonLd: value => JSON.stringify(value),
    };
    if (name === './publishedEvents') return { publishedQuiz: () => undefined };
    if (name === './recurringEvents') return {};
    if (name === './quizSeo') return {};
    if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`);
    if (name.startsWith('.')) return load(path.join(path.dirname(filename), `${name}.ts`));
    return require(name);
  } });
  return module.exports;
}

const { analogAnnouncement, withEventAnnouncements, isEventAnnouncementPath } = load('src/lib/eventAnnouncements.ts');
const { buildEventListing } = load('src/lib/eventListing.ts');

test('only the standalone announcement uses website chrome; platform and booking routes keep their own', () => {
  for (const path of ['/events/analog-by-beycan-001', '/events/analog-by-beycan-001/']) assert.equal(isEventAnnouncementPath(path), true);
  for (const path of ['/events/', '/events/quiz-session-2026-12-12/', '/events/analog-by-beycan-001/register/', '/events/manage/preview/analog-by-beycan-001/', '/garments/']) assert.equal(isEventAnnouncementPath(path), false);
});

test('announcement lists the approved price without a date without presenting booking as open', () => {
  const result = buildEventListing(withEventAnnouncements([]), [], new Date('2026-11-27T00:00:00Z'));
  assert.equal(result.upcoming.length, 1);
  const card = result.upcoming[0];
  assert.equal(card.price, 420);
  assert.equal(card.badge, 'Coming soon');
  assert.equal(card.start, null);
  assert.equal(card.end, null);
  assert.equal(card.when, undefined);
  assert.equal(card.time, undefined);
  assert.equal(buildEventListing(withEventAnnouncements([]), [], new Date('2027-01-01')).upcoming.length, 1);
  assert.equal(analogAnnouncement.registration.state, 'closed');
});

test('native event release supersedes the announcement listing without duplicates', () => {
  const native = { ...analogAnnouncement, announcement: false, startsAt: '2026-12-19T11:30:00Z', endsAt: '2026-12-19T13:30:00Z', timezone: 'Asia/Bangkok', registration: { state: 'open' } };
  const other = { ...native, slug: 'another-session' };
  const events = withEventAnnouncements([other, native]);
  assert.equal(events.length, 2);
  assert.equal(events.find(event => event.slug === native.slug), native);
});

test('scheduled events stay ahead of the undated teaser and archive as before', () => {
  const scheduled = { slug: 'quiz-session-2026-12-05', title: 'Quiz Session',
    startsAt: '2026-12-05T09:20:00Z', endsAt: '2026-12-05T11:20:00Z',
    timezone: 'Asia/Bangkok', registration: { state: 'open' } };
  const entries = withEventAnnouncements([scheduled]);
  const before = buildEventListing(entries, [], new Date('2026-12-05T00:00:00Z'));
  assert.equal(before.upcoming[0].time, '16:20');
  assert.equal(before.upcoming[1].badge, 'Coming soon');
  const after = buildEventListing(entries, [], new Date('2026-12-06T00:00:00Z'));
  assert.equal(after.past[0].title, 'Quiz Session');
  assert.equal(after.upcoming[0].badge, 'Coming soon');
});

test('public announcement renders details, closed notice and artwork with no booking or payment controls', () => {
  const page = load('src/app/events/analog-by-beycan-001/page.tsx');
  const html = renderToStaticMarkup(React.createElement(page.default));
  assert.match(html, /Reservations are not open yet/);
  assert.match(html, /Coming soon/);
  assert.match(html, /฿420/);
  assert.match(html, /Limited to 20 guests/);
  assert.match(html, /Family membership will be required/);
  assert.match(html, /analog-cover\.jpg/);
  assert.doesNotMatch(html, /href="[^"]*(?:register|booking|luma|promptpay)|<form|type="submit"|"offers"|"isAccessibleForFree":true/i);
  assert.match(html, /Hosted by/);
  assert.match(html, /instagram.com\/beycanmusic/);
  assert.match(html, /Get directions/);
  assert.match(html, /Share event/);
  assert.doesNotMatch(html, /12 December|18:30|21:30|Save the date|calendar\.ics|calendar\.google|startDate|endDate/i);
  assert.doesNotMatch(JSON.stringify(page.metadata), /12 December|18:30|21:30/i);
  assert.equal(page.metadata.alternates.canonical, '/events/analog-by-beycan-001/');
});

const tools = load('src/lib/eventAnnouncementTools.ts');

test('old calendar URLs no longer serve the provisional date', async () => {
  const route = load('src/app/events/analog-by-beycan-001/calendar.ics/route.ts');
  const response = route.GET();
  assert.equal(response.status, 410);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await response.text(), /DTSTART|DTEND|BEGIN:VCALENDAR/);
});

test('sharing only offers the public announcement URL and never copies after cancellation', async () => {
  let shared;
  let copied = false;
  const result = await tools.shareAnalogEvent({ share: async value => { shared = value; }, clipboard: { writeText: async () => { copied = true; } } });
  assert.equal(result, 'shared');
  assert.equal(shared.url, 'https://www.grandmajazz.com/events/analog-by-beycan-001/');
  assert.doesNotMatch(shared.text, /12 December|18:30|21:30/i);
  assert.equal(copied, false);
  assert.equal(await tools.shareAnalogEvent({ share: async () => { throw { name: 'AbortError' }; }, clipboard: { writeText: async () => { copied = true; } } }), 'cancelled');
  assert.equal(copied, false);
});

test('unsupported sharing copies the canonical link; denied clipboard exposes a manual fallback', async () => {
  let copied;
  assert.equal(await tools.shareAnalogEvent({ clipboard: { writeText: async value => { copied = value; } } }), 'copied');
  assert.equal(copied, tools.analogEventUrl);
  assert.equal(await tools.shareAnalogEvent({ share: async () => { throw new Error('unsupported'); }, clipboard: { writeText: async () => { throw new Error('denied'); } } }), 'unavailable');
  assert.equal(await tools.shareAnalogEvent({}), 'unavailable');
});
