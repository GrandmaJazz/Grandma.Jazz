const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const read = path => readFileSync(path, "utf8");

test("Journal index and article are accessible directly without a compulsory music gate", () => {
  for (const path of ["src/app/blogs/page.tsx", "src/app/blogs/[slug]/page.tsx"]) {
    const source = read(path);
    assert.doesNotMatch(source, /MusicProtectedRoute/);
  }
  assert.match(read("src/components/blog/JournalIndex.tsx"), /<JournalListening\s*\/>/);
  assert.match(read("src/app/blogs/[slug]/page.tsx"), /<JournalListening\s*\/>/);
});

test("Journal listens only after an explicit record choice and has a quiet exit", () => {
  const source = read("src/components/blog/JournalListening.tsx");
  assert.match(source, /useState\(false\)/);
  assert.match(source, /onClick=\{choose\}/);
  assert.match(source, /onCardClick=\{card => \{ playCard\(card\); close\(\); \}\}/);
  assert.match(source, /continue reading quietly/);
  assert.match(source, /showModal\(\)/);
  assert.match(source, /onClose=/);
});

test("Approved optional Journal and Counter music preserve booking and ticket music gates", () => {
  for (const path of ["src/app/my-tickets/page.tsx", "src/app/booking/[eventId]/page.tsx"]) {
    assert.match(read(path), /<MusicProtectedRoute>/);
  }
  assert.doesNotMatch(read("src/app/products/page.tsx"), /MusicProtectedRoute/);
  assert.match(read("src/app/products/page.tsx"), /<CounterMusicInvitation\s*\/>/);
});
