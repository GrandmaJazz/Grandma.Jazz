const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');

const slug = 'quiz-session-2026-12-12';
const registration = `/events/${slug}/register/`;

function setup({ analytics = true, privacySignal = false } = {}) {
  const events = [];
  const window = {
    location: { origin: 'https://www.grandmajazz.com' },
    navigator: { globalPrivacyControl: privacySignal },
    gjPrivacyChoice: { version: 1, analytics, marketing: false, savedAt: Date.now() },
    gtag: (...args) => events.push(JSON.parse(JSON.stringify(args))),
  };
  function load(name, parent = path.join(__dirname, '../src/lib')) {
    const file = path.resolve(parent, `${name}.ts`);
    const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText;
    const module = { exports: {} };
    vm.runInNewContext(source, { module, exports: module.exports, window, URL, require: name => load(name, path.dirname(file)) });
    return module.exports;
  }
  return { ...load('publicConversionAnalytics'), events, window };
}

test('consented directions and quiz events send only public, canonical context', () => {
  const { trackDirections, trackQuizBooking, events } = setup();
  trackDirections('/visit/', 'visit');
  trackQuizBooking(registration, slug);
  assert.deepEqual(events, [
    ['event', 'directions_click', { placement: 'visit', page_location: 'https://www.grandmajazz.com/visit/', page_referrer: '' }],
    ['event', 'quiz_booking_confirmed', { event_slug: slug, page_location: `https://www.grandmajazz.com/events/${slug}/`, page_referrer: '' }],
  ]);
});

test('declined consent, browser privacy signals and withdrawal suppress both events', () => {
  for (const options of [{ analytics: false }, { privacySignal: true }]) {
    const { trackDirections, trackQuizBooking, events } = setup(options);
    trackDirections('/visit/', 'visit');
    trackQuizBooking(registration, slug);
    assert.deepEqual(events, []);
  }
  const { trackDirections, trackQuizBooking, events, window } = setup();
  window.gjPrivacyChoice.analytics = false;
  trackDirections('/visit/', 'visit');
  trackQuizBooking(registration, slug);
  assert.deepEqual(events, []);
});

test('private and mismatched paths, other events and query strings stay out', () => {
  const { trackDirections, trackQuizBooking, events } = setup();
  for (const privatePath of ['/family/', '/private/example/', '/events/t/example/', '/visit/?email=example']) {
    trackDirections(privatePath, 'footer');
    trackQuizBooking(privatePath, slug);
  }
  trackQuizBooking(registration, 'ferry-christmas');
  trackQuizBooking(registration, 'quiz-session-2026-12-19');
  trackQuizBooking(registration + '?ticket=example', slug);
  assert.deepEqual(events, []);
});

test('analytics tag failure does not interrupt links or registrations', () => {
  const { trackDirections, trackQuizBooking, window } = setup();
  window.gtag = () => { throw Error('blocked'); };
  assert.doesNotThrow(() => trackDirections('/', 'footer'));
  assert.doesNotThrow(() => trackQuizBooking(registration, slug));
});

test('translated Visit directions count with consent on the canonical public path', () => {
  const { trackDirections, events } = setup();
  const urls = ['/visit/ar', '/visit/ru/', '/visit/th/', '/visit/es', '/visit/zh-hans/'];
  for (const url of urls) trackDirections(url, 'visit');
  assert.deepEqual(events, urls.map(url => [
    'event', 'directions_click', {
      placement: 'visit', page_location: 'https://www.grandmajazz.com' + url.replace(/\/?$/, '/'), page_referrer: '',
    },
  ]));
});

test('translated directions preserve consent and block private data paths', () => {
  for (const options of [{ analytics: false }, { privacySignal: true }]) {
    const { trackDirections, events } = setup(options);
    trackDirections('/visit/ar/', 'visit');
    trackDirections('/visit/ru/', 'footer');
    assert.deepEqual(events, []);
  }
  const { trackDirections, events } = setup();
  for (const pathname of ['/visit/ar/?email=example', '/visit/ru/#private', '/visit/ru/extra/', '/visit/other/', '/private/visit/ar/']) {
    trackDirections(pathname, 'visit');
  }
  assert.deepEqual(events, []);
});
