import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chooseRecognitionOptions,
  describeRecognitionError,
} from '../src/utils/recognitionOptions.js';

test('online recognition uses the default (network-capable) recognizer', () => {
  assert.deepEqual(chooseRecognitionOptions({ offline: false }), { requiresOnDeviceRecognition: false });
});

test('offline recognition uses on-device mode when an English model is installed', () => {
  const result = chooseRecognitionOptions({
    offline: true,
    supportsOnDevice: true,
    installedLocales: ['en-US'],
  });
  assert.equal(result.requiresOnDeviceRecognition, true);
  assert.equal(result.unavailable, undefined);
});

test('offline recognition announces a clear error when no English model is installed', () => {
  const result = chooseRecognitionOptions({
    offline: true,
    supportsOnDevice: true,
    installedLocales: ['fr-FR'],
  });
  assert.equal(result.unavailable, true);
  assert.equal(result.code, 'offline');
  assert.match(result.message, /offline/i);
  assert.match(result.message, /on-screen buttons/i);
});

test('offline recognition is blocked when on-device recognition is unsupported', () => {
  const result = chooseRecognitionOptions({
    offline: true,
    supportsOnDevice: false,
    installedLocales: ['en-US'],
  });
  assert.equal(result.code, 'offline');
});

test('missing development build and offline errors give actionable spoken guidance', () => {
  const devMessage = describeRecognitionError('development-build-required');
  assert.match(devMessage, /development build/i);
  assert.match(devMessage, /on-screen buttons/i);

  const networkMessage = describeRecognitionError('network');
  assert.match(networkMessage, /network connection/i);
  assert.match(networkMessage, /on-screen buttons/i);
});
