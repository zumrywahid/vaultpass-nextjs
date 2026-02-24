/**
 * E2E encryption module for VaultPass.
 *
 * Key derivation: Argon2id (via hash-wasm) for vault encryption key.
 * Encryption: AES-256-GCM via WebCrypto API.
 * Auth key: PBKDF2 derivation for server-side authentication (zero-knowledge).
 */

import { argon2id } from 'hash-wasm';
import { v4 as uuidv4 } from 'uuid';
import type { VaultEntry } from '@/types';
import { toBase64, fromBase64, stringToBytes, bytesToString } from './crypto-utils';

/**
 * Convert a Uint8Array to a strict ArrayBuffer for WebCrypto compatibility.
 * TypeScript's strict mode requires ArrayBuffer (not ArrayBufferLike) for
 * SubtleCrypto methods, but TextEncoder and hash-wasm return ArrayBufferLike.
 */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

// Argon2id parameters matching the Go backend
const ARGON2_MEMORY = 65536; // 64 MB
const ARGON2_ITERATIONS = 3;
const ARGON2_PARALLELISM = 2;
const ARGON2_HASH_LENGTH = 32;

// AES-GCM constants
const IV_LENGTH = 12;
const SALT_LENGTH = 16;

// PBKDF2 constants for auth key derivation
const PBKDF2_ITERATIONS = 100000;
const PBKDF2_HASH_LENGTH = 32;

/** Generate a random 16-byte salt. */
export function generateSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
}

/** Generate a UUID v4 for vault entry IDs. */
export function generateEntryId(): string {
  return uuidv4();
}

/**
 * Derive an AES-256 encryption key from the master password using Argon2id.
 * The resulting CryptoKey is used for encrypt/decrypt operations.
 */
export async function deriveEncryptionKey(
  masterPassword: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const hash = await argon2id({
    password: masterPassword,
    salt,
    parallelism: ARGON2_PARALLELISM,
    iterations: ARGON2_ITERATIONS,
    memorySize: ARGON2_MEMORY,
    hashLength: ARGON2_HASH_LENGTH,
    outputType: 'binary',
  });

  return crypto.subtle.importKey(
    'raw',
    toArrayBuffer(hash),
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  );
}

/**
 * Derive an authentication key for server login.
 * Uses PBKDF2 with the user's email as salt so the server never sees
 * the master password or the vault encryption key.
 */
export async function deriveAuthKey(
  masterPassword: string,
  email: string,
): Promise<string> {
  const passwordBytes = stringToBytes(masterPassword);
  const saltBytes = stringToBytes(email.toLowerCase().trim());

  const baseKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(passwordBytes),
    'PBKDF2',
    false,
    ['deriveBits'],
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(saltBytes),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    PBKDF2_HASH_LENGTH * 8,
  );

  return toBase64(new Uint8Array(derivedBits));
}

/**
 * Encrypt a plaintext string using AES-256-GCM.
 * Returns a base64 string of: IV (12 bytes) || ciphertext || auth tag.
 */
export async function encrypt(
  plaintext: string,
  key: CryptoKey,
): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const plaintextBytes = stringToBytes(plaintext);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(plaintextBytes),
  );

  // Combine IV + ciphertext (which includes the auth tag in WebCrypto)
  const combined = new Uint8Array(IV_LENGTH + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), IV_LENGTH);

  return toBase64(combined);
}

/**
 * Decrypt a base64-encoded AES-256-GCM encrypted payload.
 * Expects format: base64(IV || ciphertext || auth tag).
 */
export async function decrypt(
  encryptedData: string,
  key: CryptoKey,
): Promise<string> {
  const combined = fromBase64(encryptedData);

  const iv = combined.slice(0, IV_LENGTH);
  const ciphertext = combined.slice(IV_LENGTH);

  const plaintextBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    toArrayBuffer(ciphertext),
  );

  return bytesToString(new Uint8Array(plaintextBuffer));
}

/** Encrypt a VaultEntry object to a base64 string for storage/sync. */
export async function encryptVaultEntry(
  entry: VaultEntry,
  key: CryptoKey,
): Promise<string> {
  const json = JSON.stringify(entry);
  return encrypt(json, key);
}

/** Decrypt a base64 encrypted payload back to a VaultEntry object. */
export async function decryptVaultEntry(
  encryptedData: string,
  key: CryptoKey,
): Promise<VaultEntry> {
  const json = await decrypt(encryptedData, key);
  return JSON.parse(json) as VaultEntry;
}
