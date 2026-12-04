import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowPublicLanguageTools, isSiteLanguage, navigationLabels, suggestLanguage } from '../shared/site/siteLocale';

test('suggests a supported visitor language without overriding a preferred English browser', () => {
  assert.equal(suggestLanguage(['th-TH', 'en-US']), 'th');
  assert.equal(suggestLanguage(['de-DE', 'ru-RU']), 'ru');
  assert.equal(suggestLanguage(['en-US', 'th-TH']), null);
  assert.equal(suggestLanguage(['fr-CA']), null);
  assert.equal(suggestLanguage([]), null);
  assert.equal(suggestLanguage(['es-MX']), 'es');
  assert.equal(suggestLanguage(['zh-CN']), 'zh-Hans');
  assert.equal(suggestLanguage(['zh-Hant-TW']), null);
  assert.equal(suggestLanguage(['zh-HK', 'th-TH']), 'th');
  assert.equal(isSiteLanguage('th-TH'), false);
  assert.equal(isSiteLanguage('ru'), true);
  assert.equal(navigationLabels('en').shop, 'Shop All');
});

test('the translation guide is offered on public pages, not private flows', () => {
  for (const path of ['/', '/visit/', '/events/', '/blogs/']) assert.equal(allowPublicLanguageTools(path), true);
  for (const path of ['/admin/orders/', '/private/event/', '/profile/', '/checkout/', '/orders/', '/login/']) assert.equal(allowPublicLanguageTools(path), false);
});
