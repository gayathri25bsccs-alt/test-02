import test from 'node:test';
import assert from 'node:assert/strict';
import {
  layoutAgeDays, isLayoutOutdated, layoutFreshnessWarning, LAYOUT_MAX_AGE_DAYS,
} from '../src/utils/layoutFreshness.js';

const now = Date.parse('2026-12-23T12:00:00.000Z');

test('recent layouts are considered fresh', () => {
  assert.equal(layoutAgeDays('2026-12-20T12:00:00.000Z', new Date(now)), 3);
  assert.equal(isLayoutOutdated('2026-12-20T12:00:00.000Z', new Date(now)), false);
  assert.equal(layoutFreshnessWarning('2026-12-20T12:00:00.000Z', new Date(now)), null);
});

test('layouts older than the threshold produce a warning', () => {
  const old = '2026-10-01T12:00:00.000Z';
  assert.equal(layoutAgeDays(old, new Date(now)), 83);
  assert.equal(isLayoutOutdated(old, new Date(now)), true);
  const warning = layoutFreshnessWarning(old, new Date(now));
  assert.match(warning, /83 days ago/);
  assert.ok(warning.includes(`${LAYOUT_MAX_AGE_DAYS} days`));
});

test('invalid timestamps never trigger a false outdated warning', () => {
  assert.equal(layoutAgeDays(null, new Date(now)), null);
  assert.equal(isLayoutOutdated('not-a-date', new Date(now)), false);
  assert.equal(layoutFreshnessWarning(undefined, new Date(now)), null);
});
