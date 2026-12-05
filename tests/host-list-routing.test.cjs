const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hostListEntryRedirect, organizerAttendeesPath, validHostEventId } = require('../src/lib/hostListRoute.cjs');
const id = '2b1145a3-c0ed-441d-8611-550c6deda793';
const href = '/events/manage/events/' + id + '/attendees';

test('old roster email links route to the same exact event with either slash form', () => {
  for (const path of [href, href + '/']) {
    assert.equal(hostListEntryRedirect(path, 'GET', null), '/events/host-list/?event=' + id);
  }
  assert.equal(organizerAttendeesPath(id), href);
  assert.equal(validHostEventId(id.toUpperCase()), id);
});

test('staff fallback, non-read requests, and other surfaces are left alone', () => {
  assert.equal(hostListEntryRedirect(href + '/', 'GET', '1'), null);
  assert.equal(hostListEntryRedirect(href, 'POST', null), null);
  assert.equal(hostListEntryRedirect(href, 'GET', null, true), null);
  for (const path of ['/events/api/v1/auth/me', '/events/manage/login', '/events/manage/team', '/events/host-list/', href + '/export', href.replace('attendees','check-in')]) {
    assert.equal(hostListEntryRedirect(path, 'GET', null), null);
  }
});

test('arbitrary paths, query arrays and malformed event identifiers are rejected', () => {
  for (const value of ['https://elsewhere.invalid', '../orders', 'abc', [id], null, id + '/']) {
    assert.equal(validHostEventId(value), null);
    assert.equal(organizerAttendeesPath(value), null);
  }
  assert.equal(hostListEntryRedirect('/events/manage/events/testing/attendees', 'GET', null), null);
});
