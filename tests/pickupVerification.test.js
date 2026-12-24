import test from 'node:test';
import assert from 'node:assert/strict';
import { verifySpokenPickup, normalizeWords } from '../src/utils/pickupVerification.js';

test('normalizeWords strips punctuation and spaces', () => {
  assert.equal(normalizeWords('  Confirm,  Milk  picked up! '), 'confirm milk picked up');
});

test('accepts explicit spoken pickup confirmation for the expected item', () => {
  assert.equal(verifySpokenPickup('Confirm milk picked up', 'Milk').confirmed, true);
  assert.equal(verifySpokenPickup('I have picked up rice', 'Rice').confirmed, true);
  assert.equal(verifySpokenPickup('Collected apples', 'Apples').confirmed, true);
});

test('rejects non-explicit speech and empty transcripts', () => {
  assert.equal(verifySpokenPickup('Milk', 'Milk').confirmed, false);
  assert.equal(verifySpokenPickup('Yes', 'Milk').confirmed, false);
  assert.equal(verifySpokenPickup('Where is milk?', 'Milk').confirmed, false);
  assert.equal(verifySpokenPickup('', 'Milk').confirmed, false);
});

test('accepts explicit generic confirmation of the selected item', () => {
  assert.equal(verifySpokenPickup('Mark item as picked up', 'Milk').confirmed, true);
  assert.equal(verifySpokenPickup('Mark the current item as picked up', 'Milk').confirmed, true);
});

test('rejects confirmation for a different item', () => {
  const result = verifySpokenPickup('Confirm bread picked up', 'Milk');
  assert.equal(result.confirmed, false);
  assert.equal(result.reason, 'item_mismatch');
});
