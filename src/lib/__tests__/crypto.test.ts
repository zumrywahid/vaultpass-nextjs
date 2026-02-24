import { describe, it, expect } from 'vitest';
import type { VaultEntry } from '@/types';
import {
  generateSalt,
  generateEntryId,
  encrypt,
  decrypt,
  encryptVaultEntry,
  decryptVaultEntry,
  deriveEncryptionKey,
  deriveAuthKey,
} from '../crypto';

// Helper: generate an AES-256-GCM key directly via WebCrypto for testing
// (avoids Argon2id/WASM dependency in jsdom)
async function createTestKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
}

describe('generateSalt', () => {
  it('returns a 16-byte Uint8Array', () => {
    const salt = generateSalt();
    expect(salt).toBeInstanceOf(Uint8Array);
    expect(salt.length).toBe(16);
  });

  it('returns different values on each call', () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    // Extremely unlikely to be equal with 128 bits of randomness
    expect(salt1).not.toEqual(salt2);
  });
});

describe('generateEntryId', () => {
  it('returns a valid UUID v4 format', () => {
    const id = generateEntryId();
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(id).toMatch(uuidRegex);
  });

  it('returns unique values on each call', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateEntryId()));
    expect(ids.size).toBe(100);
  });
});

describe('encrypt / decrypt', () => {
  it('roundtrips a plaintext string', async () => {
    const key = await createTestKey();
    const plaintext = 'Hello, VaultPass!';

    const encrypted = await encrypt(plaintext, key);
    const decrypted = await decrypt(encrypted, key);

    expect(decrypted).toBe(plaintext);
  });

  it('roundtrips an empty string', async () => {
    const key = await createTestKey();
    const encrypted = await encrypt('', key);
    const decrypted = await decrypt(encrypted, key);
    expect(decrypted).toBe('');
  });

  it('roundtrips unicode and emoji', async () => {
    const key = await createTestKey();
    const plaintext = 'Пароль: 🔐 密码';

    const encrypted = await encrypt(plaintext, key);
    const decrypted = await decrypt(encrypted, key);

    expect(decrypted).toBe(plaintext);
  });

  it('produces different ciphertext each time due to random IV', async () => {
    const key = await createTestKey();
    const plaintext = 'same input';

    const encrypted1 = await encrypt(plaintext, key);
    const encrypted2 = await encrypt(plaintext, key);

    expect(encrypted1).not.toBe(encrypted2);

    // Both should still decrypt to the same plaintext
    expect(await decrypt(encrypted1, key)).toBe(plaintext);
    expect(await decrypt(encrypted2, key)).toBe(plaintext);
  });

  it('fails to decrypt with a different key', async () => {
    const key1 = await createTestKey();
    const key2 = await createTestKey();
    const plaintext = 'secret data';

    const encrypted = await encrypt(plaintext, key1);

    await expect(decrypt(encrypted, key2)).rejects.toThrow();
  });

  it('fails to decrypt tampered ciphertext', async () => {
    const key = await createTestKey();
    const encrypted = await encrypt('test', key);

    // Flip a character in the middle of the base64 string
    const tampered =
      encrypted.slice(0, 20) +
      (encrypted[20] === 'A' ? 'B' : 'A') +
      encrypted.slice(21);

    await expect(decrypt(tampered, key)).rejects.toThrow();
  });
});

describe('encryptVaultEntry / decryptVaultEntry', () => {
  const mockEntry: VaultEntry = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    title: 'GitHub',
    username: 'user@example.com',
    password: 'SuperSecret123!',
    url: 'https://github.com',
    notes: 'Personal account',
    category: 'Development',
    favorite: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-15T12:30:00Z',
  };

  it('roundtrips a VaultEntry object', async () => {
    const key = await createTestKey();

    const encrypted = await encryptVaultEntry(mockEntry, key);
    expect(typeof encrypted).toBe('string');
    expect(encrypted.length).toBeGreaterThan(0);

    const decrypted = await decryptVaultEntry(encrypted, key);
    expect(decrypted).toEqual(mockEntry);
  });

  it('preserves all VaultEntry fields', async () => {
    const key = await createTestKey();

    const encrypted = await encryptVaultEntry(mockEntry, key);
    const decrypted = await decryptVaultEntry(encrypted, key);

    expect(decrypted.id).toBe(mockEntry.id);
    expect(decrypted.title).toBe(mockEntry.title);
    expect(decrypted.username).toBe(mockEntry.username);
    expect(decrypted.password).toBe(mockEntry.password);
    expect(decrypted.url).toBe(mockEntry.url);
    expect(decrypted.notes).toBe(mockEntry.notes);
    expect(decrypted.category).toBe(mockEntry.category);
    expect(decrypted.favorite).toBe(mockEntry.favorite);
    expect(decrypted.createdAt).toBe(mockEntry.createdAt);
    expect(decrypted.updatedAt).toBe(mockEntry.updatedAt);
  });

  it('fails to decrypt with wrong key', async () => {
    const key1 = await createTestKey();
    const key2 = await createTestKey();

    const encrypted = await encryptVaultEntry(mockEntry, key1);
    await expect(decryptVaultEntry(encrypted, key2)).rejects.toThrow();
  });
});

describe('deriveAuthKey', () => {
  it('produces a base64 string', async () => {
    const result = await deriveAuthKey('password123', 'user@example.com');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
    // Should be valid base64
    expect(result).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  it('produces consistent output for same inputs', async () => {
    const result1 = await deriveAuthKey('password', 'test@example.com');
    const result2 = await deriveAuthKey('password', 'test@example.com');
    expect(result1).toBe(result2);
  });

  it('produces different output for different passwords', async () => {
    const result1 = await deriveAuthKey('password1', 'test@example.com');
    const result2 = await deriveAuthKey('password2', 'test@example.com');
    expect(result1).not.toBe(result2);
  });

  it('produces different output for different emails', async () => {
    const result1 = await deriveAuthKey('password', 'user1@example.com');
    const result2 = await deriveAuthKey('password', 'user2@example.com');
    expect(result1).not.toBe(result2);
  });

  it('normalizes email case', async () => {
    const result1 = await deriveAuthKey('password', 'User@Example.COM');
    const result2 = await deriveAuthKey('password', 'user@example.com');
    expect(result1).toBe(result2);
  });
});

describe('deriveEncryptionKey', () => {
  // Argon2id uses WASM which may not be available in jsdom test environment.
  // These tests are skipped to avoid WASM-related failures.
  it.skip('derives a CryptoKey from master password and salt', async () => {
    const salt = generateSalt();
    const key = await deriveEncryptionKey('masterPassword123', salt);
    expect(key).toBeDefined();
    expect(key.type).toBe('secret');
    expect(key.algorithm).toMatchObject({ name: 'AES-GCM' });
  });

  it.skip('produces consistent key for same inputs', async () => {
    const salt = new Uint8Array(16).fill(42);
    const key1 = await deriveEncryptionKey('password', salt);
    const key2 = await deriveEncryptionKey('password', salt);

    // Export keys to compare raw bytes
    const raw1 = await crypto.subtle.exportKey('raw', key1);
    const raw2 = await crypto.subtle.exportKey('raw', key2);
    expect(new Uint8Array(raw1)).toEqual(new Uint8Array(raw2));
  });
});
