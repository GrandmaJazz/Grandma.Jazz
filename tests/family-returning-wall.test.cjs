const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const read = path => readFileSync(`apps/grandmajazz-platform/client/src/family-original/${path}`, 'utf8');
const home = read('pages/home.tsx');
const join = read('components/JoinForm.tsx');
const dialog = read('components/ReturningFamilyDialog.tsx');

test('the public Wall is the initial view; returning recognition comes from a session or verified link', () => {
  assert.match(home, /\[showWallOnly, setShowWallOnly\] = useState\(true\)/);
  assert.match(home, /currentFamilySession\(\)\.then\(result => \{[\s\S]*?if \(!hasLink && result\.member\) handleExistingMember\(result\.member\)/);
  assert.match(dialog, /onOpened\(\(await verifyFamilyAccessLink\(mode.token, remember\)\)\.member\)/);
});

test('duplicate signup clears its draft, returns to the Wall and skips private access and the welcome offer', () => {
  assert.match(join, /error\.code === 'family_return_required'\)\{\s*clearSession\(T\.draftKey\);\s*onDuplicateSignup\(\);/);
  assert.match(home, /const handleDuplicateSignup = \(\) => \{\s*setJoinAttempt[^\n]*\n\s*setAccessStatus\("No new brick was added\.[^\n]*\n\s*returnToWall\(\);\s*\}/);
  assert.match(home, /<JoinForm key=\{joinAttempt\}[^\n]*onDuplicateSignup=\{handleDuplicateSignup\}/);
  assert.match(home, /className="family-wall-intro"[^\n]*role="status"\>\{accessStatus/);
});

test('private recovery starts with a blank email and sends only on explicit submission', () => {
  assert.match(home, /onClick=\{recoverExisting\}>Open my brick privately/);
  assert.match(dialog, /\| \{ kind: "request" \}/);
  assert.match(dialog, /const \[email, setEmail\] = useState\(""\)/);
  assert.equal((dialog.match(/sendFamilyAccessLink\(/g) || []).length, 1);
  assert.match(dialog, /async function submit\([\s\S]*?if \(mode.kind === "request"\) \{ await sendFamilyAccessLink\(email.trim\(\)\)/);
  assert.match(home, /onChangeTitle=\{isExistingMember \? \(\) => setDialog\(\{kind: "title", member: latestMember\}\) : undefined\}/);
});
