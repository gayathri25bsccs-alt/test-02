import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
  PIN_ITERATIONS, bytesToHex, constantTimeEqual, derivePinHash,
  isValidPin, normalizeName, verifyPinHash,
} from '../src/utils/pinHash.js';

const sha256 = (data) => createHash('sha256').update(data, 'utf8').digest('hex');
const SALT = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

test('PIN validation accepts exactly four digits', () => {
  assert.equal(isValidPin('0000'), true);
  assert.equal(isValidPin('1234'), true);
  assert.equal(isValidPin('123'), false);
  assert.equal(isValidPin('12345'), false);
  assert.equal(isValidPin('12ab'), false);
  assert.equal(isValidPin(' 1234'), false);
  assert.equal(isValidPin(null), false);
  assert.equal(isValidPin(1234), false);
});

test('normalizeName trims and bounds the display name', () => {
  assert.equal(normalizeName('  Alex   Rivera  '), 'Alex Rivera');
  assert.equal(normalizeName(''), '');
  assert.equal(normalizeName('x'.repeat(100)).length, 60);
});

test('bytesToHex encodes salt bytes as lowercase hex', () => {
  assert.equal(bytesToHex([0, 1, 15, 16, 255]), '00010f10ff');
  assert.equal(bytesToHex(new Uint8Array([171, 205])), 'abcd');
});

test('constantTimeEqual compares hex strings without leaking length', () => {
  assert.equal(constantTimeEqual('abc123', 'abc123'), true);
  assert.equal(constantTimeEqual('abc123', 'abc124'), false);
  assert.equal(constantTimeEqual('abc123', 'abc12'), false);
  assert.equal(constantTimeEqual('', ''), false);
});

test('derivePinHash is deterministic, salted, and never returns plaintext', async () => {
  const hash = await derivePinHash({ pin: '1234', salt: SALT, digest: sha256, iterations: 20 });
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.notEqual(hash, '1234');
  assert.equal(hash, await derivePinHash({ pin: '1234', salt: SALT, digest: sha256, iterations: 20 }));
  assert.notEqual(hash, await derivePinHash({ pin: '1234', salt: 'different-salt', digest: sha256, iterations: 20 }));
  assert.notEqual(hash, await derivePinHash({ pin: '1235', salt: SALT, digest: sha256, iterations: 20 }));
  assert.notEqual(hash, await derivePinHash({ pin: '1234', salt: SALT, digest: sha256, iterations: 21 }));
  assert.equal(PIN_ITERATIONS >= 100, true);
});

test('derivePinHash rejects invalid PINs and missing salt/digest', async () => {
  await assert.rejects(() => derivePinHash({ pin: '12', salt: SALT, digest: sha256 }), /4 digits/);
  await assert.rejects(() => derivePinHash({ pin: '1234', salt: '', digest: sha256 }), /salt/);
  await assert.rejects(() => derivePinHash({ pin: '1234', salt: SALT }), /digest/);
  await assert.rejects(() => derivePinHash({ pin: '1234', salt: SALT, digest: sha256, iterations: 0 }), /Iterations/);
});

test('verifyPinHash accepts only the matching PIN', async () => {
  const expectedHash = await derivePinHash({ pin: '4321', salt: SALT, digest: sha256, iterations: 15 });
  assert.equal(await verifyPinHash({ pin: '4321', salt: SALT, expectedHash, digest: sha256, iterations: 15 }), true);
  assert.equal(await verifyPinHash({ pin: '0000', salt: SALT, expectedHash, digest: sha256, iterations: 15 }), false);
  assert.equal(await verifyPinHash({ pin: '1234', salt: 'wrong', expectedHash, digest: sha256, iterations: 15 }), false);
  assert.equal(await verifyPinHash({ pin: 'bad', salt: SALT, expectedHash, digest: sha256, iterations: 15 }), false);
});
