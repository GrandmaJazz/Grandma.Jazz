const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { test } = require("node:test");

function loadCopy(path) {
  const exports = {};
  const { outputText } = ts.transpileModule(fs.readFileSync(path, "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  vm.runInNewContext(outputText, { exports });
  return exports;
}

const { homeCopy, fillCopy } = loadCopy("shared/site/homeLocale.ts");
const { garmentsNewsstandCopy } = loadCopy("shared/site/garmentsNewsstandCopy.ts");
const { homeUiCopy } = loadCopy("src/lib/homeUiLocale.ts");
const languages = ["en", "th", "ru", "zh-Hans", "es"];

function compareCopy(source, localized, path) {
  if (typeof source === "object") {
    assert.equal(Object.keys(localized).sort().join("|"), Object.keys(source).sort().join("|"), path);
    for (const key of Object.keys(source)) compareCopy(source[key], localized[key], path + "/" + key);
    return;
  }
  assert.equal(typeof localized, "string", path);
  assert.ok(localized.trim(), path);
  assert.equal([...localized.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join("|"),
    [...source.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join("|"), path);
}

test("the homepage and GARMENTS newsstand carry complete copy in all supported languages", () => {
  for (const language of languages) {
    const home = homeCopy(language);
    const garments = garmentsNewsstandCopy(language);
    compareCopy(homeCopy("en"), home, language);
    compareCopy(garmentsNewsstandCopy("en"), garments, language);
    compareCopy(homeUiCopy("en"), homeUiCopy(language), language);
    assert.match(home.intro.heading, /\[[^\]]+\]/);
    assert.match(home.intro.pageTitle, /Grandma Jazz/);
    assert.match(home.sessions.quiz, /(?:4|16):20/);
    if (language !== "en") {
      assert.notEqual(home.intro.heading, homeCopy("en").intro.heading);
      assert.notEqual(home.footer.location, homeCopy("en").footer.location);
      assert.notEqual(garments.hookAccent, garmentsNewsstandCopy("en").hookAccent);
    }
    assert.doesNotMatch(fillCopy(home.footer.hoursValue, { opens: "11:00", closes: "20:00" }), /\{/);
  }
  assert.equal(homeUiCopy("en").image, "Image unavailable");
});
