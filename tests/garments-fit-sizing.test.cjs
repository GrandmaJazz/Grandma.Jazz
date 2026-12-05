const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

test('GARMENTS fit guidance takes readers to Joy’s Instagram and preserves profile fallback', () => {
  const filename = 'shared/site/GarmentsFitSizingNote.tsx';
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    fileName: filename, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS }
  });
  const compiled = { exports: {} };
  const copyModule = { exports: {} };
  const copySource = fs.readFileSync('shared/site/garmentsText.ts', 'utf8');
  const copy = ts.transpileModule(copySource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function('module', 'exports', 'require', copy)(copyModule, copyModule.exports, require);
  let language = 'en';
  const loadShared = name => name === './garmentsText' ? copyModule.exports :
    name === './useSiteLanguage' ? { useSiteLanguage: () => ({ language }) } : require(name);
  new Function('module', 'exports', 'require', outputText)(compiled, compiled.exports, loadShared);
  const html = renderToStaticMarkup(React.createElement(compiled.exports.FitSizingNote));
  assert.match(html, /fits on Joy in the edition/);
  assert.match(html, /come from around the world/);
  assert.match(html, /Asian sizing/);
  assert.match(html, /no longer have a label/);
  assert.match(html, /href="https:\/\/ig\.me\/m\/garments_grandmajazz"[^>]+>Ask Joy on Instagram/);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/garments_grandmajazz\/"[^>]+>Open the GARMENTS profile instead/);
  assert.doesNotMatch(html, /wa\.me|WhatsApp|checkout|Buy now/i);
  for (language of ['th', 'ru', 'zh-Hans', 'es']) {
    const localized = renderToStaticMarkup(React.createElement(compiled.exports.FitSizingNote));
    assert.ok(localized.includes('lang="' + language + '"'));
    assert.ok(localized.includes(copyModule.exports.garmentsText(language, 'ask')));
    assert.match(localized, /href="https:\/\/ig\.me\/m\/garments_grandmajazz"/);
  }
});

test('GARMENTS shelf, continuous reader and accessible document use the same fit note', () => {
  const visual = fs.readFileSync('apps/grandmajazz-platform/client/src/garments/GarmentsPage.tsx', 'utf8');
  const document = fs.readFileSync('src/app/garments/[[...path]]/page.tsx', 'utf8');
  assert.match(visual, /garments-reader-top[\s\S]*?<FitSizingDisclosure inReader \/>/);
  assert.match(visual, /garments-discovery-actions[\s\S]*?<FitSizingDisclosure \/>/);
  assert.match(document, /Garments publication details[\s\S]*?<FitSizingNote /);
});
