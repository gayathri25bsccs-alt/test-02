/**
 * Pure helpers for storing a local 4-digit PIN as a salted, iterated hash.
 * No plaintext PIN is ever returned, logged or persisted by these helpers.
 *
 * `digest` is injected so the same logic runs with `expo-crypto` on Android/web
 * and with Node's crypto in unit tests (no react-native / Expo imports here).
 */

export const PIN_LENGTH = 4;
export const PIN_ITERATIONS = 1000;
export const SALT_BYTES = 16;

const PIN_FORMAT = new RegExp(`^\\d{${PIN_LENGTH}}$`);

export function isValidPin(pin) {
  return typeof pin === 'string' && PIN_FORMAT.test(pin);
}

export function normalizeName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
}

export function bytesToHex(bytes) {
  return Array.from(bytes || [], (byte) => Number(byte).toString(16).padStart(2, '0')).join('');
}

/** Compare two equal-length hex strings without early exit. */
export function constantTimeEqual(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left.length !== right.length || left.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Derive a salted, iterated SHA-256 hash of a 4-digit PIN.
 * Each round binds the salt, PIN and iteration counter to the previous digest.
 */
export async function derivePinHash({ pin, salt, digest, iterations = PIN_ITERATIONS }) {
  if (!isValidPin(pin)) throw new Error(`PIN must be exactly ${PIN_LENGTH} digits.`);
  if (!salt || typeof salt !== 'string') throw new Error('A random salt is required.');
  if (typeof digest !== 'function') throw new Error('A digest function is required.');
  if (!Number.isInteger(iterations) || iterations < 1) throw new Error('Iterations must be a positive integer.');

  let state = `shopsense-pin-v1|${salt}|${pin}`;
  for (let i = 0; i < iterations; i += 1) {
    state = await digest(`${state}|${i}`);
  }
  return state;
}

export async function verifyPinHash({ pin, salt, expectedHash, digest, iterations = PIN_ITERATIONS }) {
  if (!isValidPin(pin) || !expectedHash) return false;
  const actual = await derivePinHash({ pin, salt, digest, iterations });
  return constantTimeEqual(actual, expectedHash);
}
