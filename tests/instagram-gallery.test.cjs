const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { test } = require('node:test');
const config = require('../next.config.js');

const lib = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/instagramGallery.ts','utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: lib, URL });

const account = lib.INSTAGRAM_ACCOUNT;
const image = "https://behold.pictures/" + "a".repeat(64) + "/example.jpg?size=medium";
const fresh = (code, timestamp, cover = image) => ({
  permalink: `https://www.instagram.com/p/${code}/?utm_source=social`,
  visibility: "visible", sizes: { medium: { mediaUrl: cover } }, timestamp, caption: code,
});

test('exact public routes override the legacy rewrite, not its other assets', async () => {
  const paths = (await config.rewrites()).beforeFiles.map(r => r.source);
  assert.ok(paths.indexOf('/instagram/instagram-gallery/gallery.json') >= 0);
  assert.ok(paths.indexOf('/instagram/instagram-gallery/gallery.json') < paths.indexOf('/instagram/:path*'));
  assert.ok(paths.findIndex(s => s.startsWith('/instagram/instagram-gallery/recent/')) < paths.indexOf('/instagram/:path*'));
});

test('recent posts follow the pinned row without replacing or duplicating the archive', () => {
  const archive = { username: account, capturedAt: "2026-10-31T10:02:29Z", posts: [
    { url: "https://www.instagram.com/grandmajazzphuket/reel/pinnedCode/", pinned: true, image: "images/pinned.jpg" },
    { url: "https://www.instagram.com/grandmajazzphuket/reel/existingCode/", image: "images/existing.jpg" },
    { url: "https://www.instagram.com/p/archiveCode/", image: "images/archived.jpg" },
  ] };
  const feed = lib.recentInstagramPosts({ username: account, posts: [
    fresh("existingCode", "2026-12-09T01:00:00Z"),
    fresh("newerCode", "2026-12-08T01:00:00Z"),
    fresh("newerCode", "2026-12-06T01:00:00Z"),
    fresh("pastCode", "2026-10-30T01:00:00Z"),
    { ...fresh("newReelCode", "2026-12-07T01:00:00Z"), mediaType: "VIDEO" },
  ] });
  const next = lib.addRecentInstagramPosts(archive, feed);
  assert.equal(Array.from(next.posts, x => x.image).join(' '),
    'images/pinned.jpg recent/newerCode.jpg recent/newReelCode.jpg images/existing.jpg images/archived.jpg');
  assert.equal(next.posts[3], archive.posts[1]);
  assert.equal(next.posts[1].url, 'https://www.instagram.com/p/newerCode/');
  assert.equal(next.posts[2].kind, 'reel');
  assert.equal(next.capturedAt, archive.capturedAt);
  assert.equal(lib.addRecentInstagramPosts(archive, []), archive);
});

test('only visible, dated posts and images from the linked public account are admitted', () => {
  const accepted = fresh("realCode", "2026-12-08T01:00:00Z");
  const candidates = [
    { ...accepted, permalink: 'https://www.instagram.com.example/p/fakeCode/' },
    fresh("wrongHost", "2026-12-08T01:00:00Z", image.replace('behold.pictures', 'behold.pictures.example')),
    fresh("nonimage", "2026-12-08T01:00:00Z", image.replace('.jpg', '.mp4')),
    fresh("oldFormat", "???"),
    { ...accepted, visibility: 'hidden' },
    accepted,
  ];
  assert.equal(lib.recentInstagramPosts({ username: 'someoneelse', posts: candidates }).length, 0);
  const verified = lib.recentInstagramPosts({ username: account, posts: candidates });
  assert.equal(verified.length, 1);
  assert.equal(verified[0].cover, image);
});
