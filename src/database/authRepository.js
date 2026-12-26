import * as Crypto from 'expo-crypto';

import { getDatabase, LOCAL_USER_ID } from './db';
import {
  PIN_ITERATIONS, SALT_BYTES, bytesToHex, derivePinHash,
  isValidPin, normalizeName, verifyPinHash,
} from '../utils/pinHash';

/** SHA-256 digest via expo-crypto (works offline on Android, iOS and web). */
const digest = (data) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, data);

/** Return only safe display fields; salt and hash never leave the database layer. */
export async function getLocalAccount() {
  const db = await getDatabase();
  const row = await db.getFirstAsync(
    'SELECT id, name, created_at FROM local_accounts WHERE id = ?',
    [LOCAL_USER_ID]
  );
  return row ? { id: row.id, name: row.name, createdAt: row.created_at } : null;
}

export async function createLocalAccount({ name, pin }) {
  const cleanName = normalizeName(name);
  if (!cleanName) throw new Error('Enter your name.');
  if (!isValidPin(pin)) throw new Error('Choose a 4-digit PIN.');

  const db = await getDatabase();
  const existing = await db.getFirstAsync('SELECT id FROM local_accounts WHERE id = ?', [LOCAL_USER_ID]);
  if (existing) throw new Error('An account already exists on this device.');

  const salt = bytesToHex(await Crypto.getRandomBytesAsync(SALT_BYTES));
  const pinHash = await derivePinHash({ pin, salt, digest, iterations: PIN_ITERATIONS });
  await db.runAsync(
    'INSERT INTO local_accounts (id, name, pin_salt, pin_hash, pin_iterations, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [LOCAL_USER_ID, cleanName, salt, pinHash, PIN_ITERATIONS, new Date().toISOString()]
  );
  return getLocalAccount();
}

/** Verify a PIN against the stored salted hash. Never returns the PIN or hash. */
export async function verifyLocalPin(pin) {
  const db = await getDatabase();
  const row = await db.getFirstAsync(
    'SELECT name, pin_salt, pin_hash, pin_iterations FROM local_accounts WHERE id = ?',
    [LOCAL_USER_ID]
  );
  if (!row) return { ok: false, reason: 'no-account' };

  const ok = await verifyPinHash({
    pin,
    salt: row.pin_salt,
    expectedHash: row.pin_hash,
    digest,
    iterations: row.pin_iterations || PIN_ITERATIONS,
  });
  return ok ? { ok: true, name: row.name } : { ok: false };
}
