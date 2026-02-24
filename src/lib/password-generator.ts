export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export interface PasswordResult {
  password: string;
  entropy: number;
  strength: "weak" | "fair" | "strong" | "very-strong";
}

const CHAR_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:',.<>?/`~",
} as const;

const POOL_SIZES = {
  uppercase: 26,
  lowercase: 26,
  numbers: 10,
  symbols: 32,
} as const;

export function calculateEntropy(options: PasswordOptions): number {
  let poolSize = 0;
  if (options.uppercase) poolSize += POOL_SIZES.uppercase;
  if (options.lowercase) poolSize += POOL_SIZES.lowercase;
  if (options.numbers) poolSize += POOL_SIZES.numbers;
  if (options.symbols) poolSize += POOL_SIZES.symbols;

  if (poolSize === 0) return 0;
  return Math.log2(poolSize) * options.length;
}

export function getStrengthLevel(
  entropy: number
): "weak" | "fair" | "strong" | "very-strong" {
  if (entropy < 40) return "weak";
  if (entropy < 60) return "fair";
  if (entropy < 80) return "strong";
  return "very-strong";
}

function getSecureRandomIndex(max: number): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

function fisherYatesShuffle(array: string[]): string[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = getSecureRandomIndex(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function generatePassword(options: PasswordOptions): PasswordResult {
  const { length, uppercase, lowercase, numbers, symbols } = options;

  const enabledSets: string[] = [];
  if (uppercase) enabledSets.push(CHAR_SETS.uppercase);
  if (lowercase) enabledSets.push(CHAR_SETS.lowercase);
  if (numbers) enabledSets.push(CHAR_SETS.numbers);
  if (symbols) enabledSets.push(CHAR_SETS.symbols);

  if (enabledSets.length === 0) {
    return { password: "", entropy: 0, strength: "weak" };
  }

  const pool = enabledSets.join("");
  const result: string[] = [];

  // Guarantee at least one character from each enabled set
  for (const set of enabledSets) {
    result.push(set[getSecureRandomIndex(set.length)]);
  }

  // Fill remaining characters from the full pool
  for (let i = result.length; i < length; i++) {
    result.push(pool[getSecureRandomIndex(pool.length)]);
  }

  // Shuffle to avoid predictable positions of guaranteed characters
  const shuffled = fisherYatesShuffle(result);

  const entropy = calculateEntropy(options);
  const strength = getStrengthLevel(entropy);

  return {
    password: shuffled.join(""),
    entropy,
    strength,
  };
}

export type CharType = "uppercase" | "lowercase" | "number" | "symbol";

export function getCharType(char: string): CharType {
  if (/[A-Z]/.test(char)) return "uppercase";
  if (/[a-z]/.test(char)) return "lowercase";
  if (/[0-9]/.test(char)) return "number";
  return "symbol";
}
