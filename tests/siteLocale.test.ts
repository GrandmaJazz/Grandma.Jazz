import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSiteLanguage, navigationLabels, suggestLanguage } from '../shared/site/siteLocale';

test('suggests a supported visitor language without overriding a preferred English browser', () => {
  assert.equal(suggestLanguage(['th-TH', 'en-US']), 'th');
  assert.equal(suggestLanguage(['de-DE', 'ru-RU']), 'ru');
  assert.equal(suggestLanguage(['en-US', 'th-TH']), null);
  assert.equal(suggestLanguage(['fr-CA']), null);
  assert.equal(suggestLanguage([]), null);
  assert.equal(isSiteLanguage('th-TH'), false);
  assert.equal(isSiteLanguage('ru'), true);
  assert.equal(navigationLabels('en').shop, 'Shop All');
});
