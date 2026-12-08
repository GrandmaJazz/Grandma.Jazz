const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const read = path => readFileSync(`apps/grandmajazz-platform/client/src/family-original/${path}`, 'utf8');
const home = read('pages/home.tsx');
const join = read('components/JoinForm.tsx');
const dialog = read('components/ReturningFamilyDialog.tsx');
const finder = read('components/FindFamilyBrick.tsx');
const theme = read('family-theme.css');

test('the public Wall is the initial view; returning recognition comes from a session or verified link', () => {
  assert.match(home, /\[showWallOnly, setShowWallOnly\] = useState\(true\)/);
  assert.match(home, /currentFamilySession\(\)\.then\(result => \{[\s\S]*?if \(!hasLink && result\.member\) handleExistingMember\(result\.member\)/);
  assert.match(dialog, /onOpened\(\(await verifyFamilyAccessLink\(mode.token, remember\)\)\.member\)/);
});

test('duplicate signup clears its draft, returns to the Wall and skips private access and the welcome offer', () => {
  assert.match(join, /error\.code === 'family_return_required'\)\{\s*clearSession\(T\.draftKey\);\s*onDuplicateSignup\(\);/);
  assert.match(home, /const handleDuplicateSignup = \(\) => \{\s*setJoinAttempt[^\n]*\n\s*setAccessStatus\("No new brick was added\.[^\n]*\n\s*setFinderOpen\(true\);\s*returnToWall\(\);\s*\}/);
  assert.match(home, /<JoinForm key=\{joinAttempt\}[^\n]*onDuplicateSignup=\{handleDuplicateSignup\}/);
  assert.match(home, /className="family-wall-intro"[^\n]*role="status"\>\{accessStatus/);
});

test('private recovery starts with a blank email and sends only on explicit submission', () => {
  assert.match(home, /foundBrick\?\.id === latestMember\.id\) setDialog\(\{ kind: "title", member: latestMember \}\);\s*else recoverExisting\(\)/);
  assert.match(dialog, /\| \{ kind: "request" \}/);
  assert.match(dialog, /const \[email, setEmail\] = useState\(""\)/);
  assert.equal((dialog.match(/sendFamilyAccessLink\(/g) || []).length, 1);
  assert.match(dialog, /async function submit\([\s\S]*?if \(mode.kind === "request"\) \{ await sendFamilyAccessLink\(email.trim\(\)\)/);
  assert.match(home, /onChangeTitle=\{isExistingMember \? \(\) => setDialog\(\{kind: "title", member: latestMember\}\) : undefined\}/);
});

test('public brick search stays on the Wall and matches only public data', () => {
  assert.match(home, /<FindFamilyBrick members=\{wallMembers\} selected=\{foundBrick\}/);
  assert.match(finder, /members\.filter\(\(\{ title, name \}\)/);
  assert.doesNotMatch(finder, /fetch\(|sendFamilyAccessLink|memberAccess/);
  assert.match(home, /arrivalMember=\{foundBrick \?\?/);
  assert.match(home, /handleExportAndSaveTile\(foundBrick\)/);
});

test('the Wall footer reserves space for its controls within the iframe', () => {
  assert.match(theme, /\[data-view="wall"\] \.family-foreground \{ grid-template-rows: minmax\(0, 1fr\) auto; \}/);
  assert.match(theme, /padding: 8px 16px max\(16px, env\(safe-area-inset-bottom\)\)/);
  assert.match(home, /family-wall-intro[\s\S]*?family-finder-trigger[\s\S]*?<\/header>/);
});
