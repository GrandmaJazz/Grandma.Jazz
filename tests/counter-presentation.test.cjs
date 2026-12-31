const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const read = file => readFileSync(file, 'utf8');

test('the Counter immediately renders the public catalogue and keeps its editorial links and structured data', () => {
  const page = read('src/app/products/page.tsx');
  assert.doesNotMatch(page, /MusicProtectedRoute/);
  assert.match(page, /<CounterMusicInvitation \/>/);
  assert.ok(page.indexOf('<ProductsBrowser products={products} />') < page.indexOf('Everything here is'));
  assert.match(page, /itemListJsonLd\(products\)/);
  for (const path of ['/shipping/', '/blogs/visiting-grandma-jazz-a-guide-to-finding-us/', '/events/', '/blogs/']) {
    assert.ok(page.includes('href="' + path + '"'));
  }
});

test('the optional Counter music dialog starts closed and loads the established picker only after opening', () => {
  const invitation = read('src/components/CounterMusicInvitation.tsx');
  assert.match(invitation, /useState\(false\)/);
  assert.match(invitation, /<Dialog\.Trigger asChild>/);
  assert.match(invitation, /\{open && <AlbumPicker/);
  assert.match(invitation, /onCardClick=\{card => \{ playCard\(card\); close\(\); \}\}/);
  assert.match(invitation, /aria-label="Return to shopping"/);
});

test('only the Counter grid opts in to the below-image purchase layout, reusing established option and cart routing', () => {
  const browser = read('src/components/ProductsBrowser.tsx');
  const grid = read('src/components/ProductGrid.tsx');
  const card = read('src/components/ProductCard.tsx');
  assert.match(browser, /<ProductGrid products=\{visible\} counter \/>/);
  assert.match(grid, /counter = false/);
  assert.match(card, /counter = false/);
  assert.match(card, /addItem\(_id, 1, \{ name, price, image: images\[0\] \}\)/);
  assert.match(card, /requiresOptions && !isOutOfStock/);
  assert.match(card, /disabled=\{isOutOfStock\}/);
  assert.match(card, /!counter && isOutOfStock/);
  assert.match(card, /\{counter && <div className="gj-counter-purchase">\{purchaseAction\}/);
});
