import { describe, it, expect } from 'vitest';
import {
  toBase64,
  fromBase64,
  stringToBytes,
  bytesToString,
  constantTimeEqual,
} from '../crypto-utils';

describe('toBase64 / fromBase64', () => {
  it('roundtrips a simple byte array', () => {
    const original = new Uint8Array([72, 101, 108, 108, 111]);
    const encoded = toBase64(original);
    const decoded = fromBase64(encoded);
    expect(decoded).toEqual(original);
  });

  it('roundtrips an empty array', () => {
    const original = new Uint8Array([]);
    const encoded = toBase64(original);
    expect(encoded).toBe('');
    const decoded = fromBase64(encoded);
    expect(decoded).toEqual(original);
  });

  it('roundtrips all byte values 0-255', () => {
    const original = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      original[i] = i;
    }
    const encoded = toBase64(original);
    const decoded = fromBase64(encoded);
    expect(decoded).toEqual(original);
  });

  it('produces valid base64 output', () => {
    const data = new Uint8Array([1, 2, 3]);
    const encoded = toBase64(data);
    expect(encoded).toMatch(/^[A-Za-z0-9+/]*=*$/);
  });
});

describe('stringToBytes / bytesToString', () => {
  it('roundtrips a simple ASCII string', () => {
    const original = 'Hello, World!';
    const bytes = stringToBytes(original);
    const result = bytesToString(bytes);
    expect(result).toBe(original);
  });

  it('roundtrips an empty string', () => {
    const bytes = stringToBytes('');
    expect(bytes.length).toBe(0);
    expect(bytesToString(bytes)).toBe('');
  });

  it('roundtrips unicode characters', () => {
    const original = 'Hallo Welt! Привет мир! 你好世界!';
    const bytes = stringToBytes(original);
    const result = bytesToString(bytes);
    expect(result).toBe(original);
  });

  it('roundtrips emoji', () => {
    const original = '🔐🔑🛡️';
    const bytes = stringToBytes(original);
    const result = bytesToString(bytes);
    expect(result).toBe(original);
  });

  it('handles special characters', () => {
    const original = '<script>alert("xss")</script>\n\t\r\0';
    const bytes = stringToBytes(original);
    const result = bytesToString(bytes);
    expect(result).toBe(original);
  });
});

describe('constantTimeEqual', () => {
  it('returns true for equal strings', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
  });

  it('returns true for equal empty strings', () => {
    expect(constantTimeEqual('', '')).toBe(true);
  });

  it('returns false for different strings of same length', () => {
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
  });

  it('returns false for strings of different lengths', () => {
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
  });

  it('returns false when one string is empty', () => {
    expect(constantTimeEqual('', 'a')).toBe(false);
  });

  it('works with long strings', () => {
    const a = 'a'.repeat(10000);
    const b = 'a'.repeat(10000);
    expect(constantTimeEqual(a, b)).toBe(true);
  });

  it('detects single character difference in long strings', () => {
    const a = 'a'.repeat(9999) + 'b';
    const b = 'a'.repeat(10000);
    expect(constantTimeEqual(a, b)).toBe(false);
  });
});
