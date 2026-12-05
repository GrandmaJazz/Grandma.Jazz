const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { test } = require("node:test");

const translations = {};
vm.runInNewContext(ts.transpileModule(
  fs.readFileSync("shared/site/garmentsText.ts", "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText, { exports: translations });

test("GARMENTS retail controls have five complete translations without changing checkout policy", () => {
  const keys = ["fit","fitHow","measurements","ask","profile","studio","edition","care","give","giveTo","askPickup","available","sold","soldNotice","pickupDetails","confirmAvailability","happy","happyDetails","shipping","payIn","add","adding","open","added","unavailable"];
  for (const language of ["en", "th", "ru", "zh-Hans", "es"]) {
    for (const key of keys) assert.ok(translations.garmentsText(language, key).trim(), language + "/" + key);
    assert.match(translations.garmentsText(language,"shipping"), /฿50/);
    assert.match(translations.garmentsText(language,"give"), /25/);
    assert.notEqual(translations.garmentsText(language,"available"), translations.garmentsText(language,"sold"));
    assert.match(translations.garmentsEditionLabel(language,"013"), /013/);
    for (const currency of ["THB","USD","GBP","AUD","HKD","AED"]) assert.ok(translations.garmentsCurrencyLabel(language,currency).trim());
  }
  assert.equal(translations.GARMENTS_INSTAGRAM_MESSAGE, "https://ig.me/m/garments_grandmajazz");
});
