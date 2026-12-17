const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const vm = require('node:vm');

const modules = new Map();
function load(name) {
  if (modules.has(name)) return modules.get(name);
  const filename = path.join(__dirname, '../src/lib', name + '.ts');
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(source, {
    module, exports: module.exports, URL, Date, Set, Number,
    require: value => value === 'react' ? { cache: fn => fn } : load(value.replace('./', '')),
  }, { filename });
  modules.set(name, module.exports);
  return module.exports;
}
const { productSchema } = load('productSeo');
const { quizForDate, quizPath, quizSchema } = load('quizSeo');
const { serializeJsonLd } = load('structuredData');

test('product offers match actual price, currency and both stock states', () => {
  const product = { _id: '6aaa3a0faf0110889be25f00', name: 'Coffee beans', description: 'Coffee', price: 17, images: ['/coffee.jpg'], isOutOfStock: false };
  const schema = productSchema(product);
  assert.equal(schema.offers.price, 17);
  assert.equal(schema.offers.priceCurrency, 'USD');
  assert.equal(schema.offers.availability, 'https://schema.org/InStock');
  assert.equal(schema.offers.url, 'https://www.grandmajazz.com/products/6aaa3a0faf0110889be25f00/');
  assert.equal(productSchema({ ...product, isOutOfStock: true }).offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(productSchema({ ...product, price: NaN }), null);
  assert.equal(productSchema({ ...product, images: [] }), null);
  assert.equal(productSchema({ ...product, _id: '6929665bbe2f425d5baed3f0' }), null);
});

test('quiz dates have distinct URLs, Bangkok dates, free admission and full address', () => {
  const first = quizForDate('2026-10-10');
  const second = quizForDate('2026-10-17');
  assert.ok(first && second);
  assert.notEqual(quizPath(first), quizPath(second));
  const event = { slug: 'saturday-quiz', title: 'Quiz Session', startsAt: first.start.toISOString(), registration: { state: 'open' } };
  const schema = quizSchema(first, event);
  assert.equal(schema.startDate, '2026-10-10T16:20:00+07:00');
  assert.equal(schema.offers.price, 0);
  assert.equal(schema.offers.priceCurrency, 'THB');
  assert.equal(schema.location.address.streetAddress, '13/20 Moo 6');
  assert.equal(schema.offers.url, 'https://www.grandmajazz.com/events/saturday-quiz/register/');
  assert.equal(schema.offers.availability, 'https://schema.org/InStock');
  assert.equal(quizSchema(first, { ...event, registration: { state: 'full' } }).offers.availability, 'https://schema.org/SoldOut');
  assert.equal(quizSchema(first).offers.url, 'https://www.grandmajazz.com/quiz-sessions/2026-10-10/');
  assert.equal(quizSchema(first).offers.availability, undefined);
  assert.equal(quizSchema(first, { ...event, registration: { state: 'closed' } }).offers.url, 'https://www.grandmajazz.com/quiz-sessions/2026-10-10/');
  assert.equal(quizSchema(first, { ...event, registration: { state: 'closed' } }).offers.availability, undefined);
  for (const invalid of ['2026-10-11', '2026-02-30', 'not-a-date', '2026-13-01']) assert.equal(quizForDate(invalid), null);
});

test('database text cannot escape its JSON-LD script', () => {
  const value = { name: '</script><script>alert(1)</script>' };
  const json = serializeJsonLd(value);
  assert.ok(!json.includes('</script>'));
  assert.equal(JSON.parse(json).name, value.name);
});

const { publishedQuiz, registrationIsOpen } = load('publishedEvents');
test('quiz links select the matching date and include limited registrations', () => {
  const quiz = quizForDate('2026-10-10');
  const wrongDate = { slug: 'other-week', title: 'Quiz Session', startsAt: '2026-10-17T16:20:00+07:00', registration: { state: 'open' } };
  const otherEvent = { ...wrongDate, title: 'DJ set', startsAt: quiz.start.toISOString() };
  const correct = { ...otherEvent, slug: 'this-week', title: 'Saturday Quiz & a Giggle', registration: { state: 'limited' } };
  assert.equal(publishedQuiz(quiz, [wrongDate, otherEvent, correct]), correct);
  assert.equal(publishedQuiz(quiz, [wrongDate, otherEvent]), undefined);
  assert.equal(registrationIsOpen(correct), true);
});

const { buildEventListing } = load('eventListing');
const { upcomingOccurrences } = load('recurringEvents');
test('events merge chronologically, keep ongoing dates, and archive newest first', () => {
  const now = new Date('2026-10-31T10:00:00Z');
  const event = (slug, start, end) => ({slug,title:slug,startsAt:start,endsAt:end,timezone:'Asia/Bangkok',registration:{state:'open'}});
  const published = [
    event('older','2026-10-01T09:20:00Z','2026-10-01T12:20:00Z'),
    event('later','2026-11-10T09:20:00Z','2026-11-10T12:20:00Z'),
    {...event('quiz','2026-10-31T09:20:00Z','2026-10-31T12:20:00Z'),title:'Quiz Sessions'},
    event('recent','2026-10-30T09:20:00Z','2026-10-30T12:20:00Z'),
  ];
  const result=buildEventListing(published,upcomingOccurrences(3,now),now);
  assert.equal(result.upcoming.length,4);
  assert.equal(result.upcoming[0].href,'/events/quiz/');
  assert.equal(result.upcoming[1].href,'/quiz-sessions/2026-11-07/');
  assert.equal(result.upcoming[2].href,'/events/later/');
  assert.equal(result.past.map(e=>e.title).join(','),'recent,older');
  assert.equal(buildEventListing(published,[],new Date('2026-10-31T12:20:00Z')).past[0].title,'Quiz Sessions');
});

const { eventShareImage, publishedEventSchema, quizDiscovery } = load('eventSeo');
test('published event schema retains real duration and cancellation without invented availability', () => {
  const event = {slug:'quiz-session-2026-11-07',title:'Quiz Session',startsAt:'2026-11-07T09:20:00.000Z',endsAt:'2026-11-07T11:20:00.000Z',status:'published',registration:{state:'full'},venue:{name:'Grandma Jazz',addressLine1:'W7VH+67R, Kamala Beach',city:'Kamala',country:'TH'}};
  const schema = publishedEventSchema(event);
  assert.equal(schema.endDate, event.endsAt);
  assert.equal(schema.url, 'https://www.grandmajazz.com/events/quiz-session-2026-11-07/');
  assert.equal(schema.offers, undefined);
  assert.equal(schema.location.address.streetAddress, '13/20 Moo 6');
  assert.equal(schema.location.address.postalCode, '83150');
  assert.equal(publishedEventSchema({...event,slug:'live-music'}).location.address.streetAddress, 'W7VH+67R, Kamala Beach');
  assert.equal(publishedEventSchema({...event,venue:{name:'Other Venue',addressLine1:'Different road'}}).location.address.streetAddress, 'Different road');
  assert.equal(publishedEventSchema({...event,status:'cancelled'}).eventStatus,'https://schema.org/EventCancelled');
});

test('only upcoming public quiz links get the café photo as the share fallback', () => {
  const event = {slug:'quiz-session-2026-12-19',startsAt:'2026-12-19T09:20:00Z',endsAt:'2026-12-19T11:20:00Z',status:'published',registration:{state:'open'}};
  const upcoming = quizDiscovery(event, Date.parse('2026-12-17T05:30:00Z'));
  const past = quizDiscovery(event, Date.parse(event.endsAt));
  const card = eventShareImage(event, upcoming);
  assert.equal(card.url, '/images/events/saturday-quiz-share.jpg');
  assert.equal(card.width, 1280);
  assert.match(upcoming.description, /Come solo or with friends.*Join the Family/);
  assert.equal(eventShareImage({ ...event, heroImagePath: '/original.jpg' }, upcoming).url, '/original.jpg');
  assert.equal(eventShareImage(event, past).url, '/images/og-image.jpg');
  assert.equal(eventShareImage(event, null).url, '/images/og-image.jpg');
});
