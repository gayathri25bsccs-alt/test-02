import test from 'node:test';
import assert from 'node:assert/strict';
import { beepIntervalForDistance, beepZoneForDistance } from '../src/utils/beepCadence.js';

test('beep cadence gets faster as distance decreases', () => {
  const distances = [1, 2, 4, 8, 9];
  const intervals = distances.map(beepIntervalForDistance);
  assert.deepEqual(intervals, [180, 300, 550, 1000, 1800]);
  for (let i = 1; i < intervals.length; i += 1) {
    assert.ok(intervals[i] > intervals[i - 1], 'intervals must increase with distance');
  }
});

test('invalid or missing distances produce no beep interval', () => {
  assert.equal(beepIntervalForDistance(null), null);
  assert.equal(beepIntervalForDistance(undefined), null);
  assert.equal(beepIntervalForDistance(-1), null);
  assert.equal(beepIntervalForDistance(NaN), null);
});

test('beep frequency preference scales cadence while preserving distance ordering', () => {
  const fast = [1, 2, 4, 8, 9].map((d) => beepIntervalForDistance(d, { rate: 1.5 }));
  const slow = [1, 2, 4, 8, 9].map((d) => beepIntervalForDistance(d, { rate: 0.5 }));
  assert.deepEqual(fast, [120, 200, 367, 667, 1200]);
  assert.deepEqual(slow, [360, 600, 1100, 2000, 3600]);
  for (let i = 1; i < fast.length; i += 1) {
    assert.ok(fast[i] > fast[i - 1]);
    assert.ok(slow[i] > slow[i - 1]);
    assert.ok(fast[i] < slow[i]);
  }
});

test('beep zones reflect proximity', () => {
  assert.equal(beepZoneForDistance(0.5), 'arriving');
  assert.equal(beepZoneForDistance(3), 'near');
  assert.equal(beepZoneForDistance(10), 'far');
  assert.equal(beepZoneForDistance(null), 'unknown');
});
