import { describe, it, expect } from "vitest";
import {
  generatePassword,
  calculateEntropy,
  getStrengthLevel,
  getCharType,
  type PasswordOptions,
} from "../password-generator";

const ALL_OPTIONS: PasswordOptions = {
  length: 16,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

describe("generatePassword", () => {
  it("returns a password of the requested length", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 24 });
    expect(result.password).toHaveLength(24);
  });

  it("respects minimum length of 8", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 8 });
    expect(result.password).toHaveLength(8);
  });

  it("respects maximum length of 128", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 128 });
    expect(result.password).toHaveLength(128);
  });

  it("includes at least one uppercase letter when enabled", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 20 });
    expect(result.password).toMatch(/[A-Z]/);
  });

  it("includes at least one lowercase letter when enabled", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 20 });
    expect(result.password).toMatch(/[a-z]/);
  });

  it("includes at least one number when enabled", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 20 });
    expect(result.password).toMatch(/[0-9]/);
  });

  it("includes at least one symbol when enabled", () => {
    const result = generatePassword({ ...ALL_OPTIONS, length: 20 });
    expect(result.password).toMatch(/[^A-Za-z0-9]/);
  });

  it("only contains uppercase when other types are disabled", () => {
    const result = generatePassword({
      length: 16,
      uppercase: true,
      lowercase: false,
      numbers: false,
      symbols: false,
    });
    expect(result.password).toMatch(/^[A-Z]+$/);
  });

  it("only contains lowercase when other types are disabled", () => {
    const result = generatePassword({
      length: 16,
      uppercase: false,
      lowercase: true,
      numbers: false,
      symbols: false,
    });
    expect(result.password).toMatch(/^[a-z]+$/);
  });

  it("only contains numbers when other types are disabled", () => {
    const result = generatePassword({
      length: 16,
      uppercase: false,
      lowercase: false,
      numbers: true,
      symbols: false,
    });
    expect(result.password).toMatch(/^[0-9]+$/);
  });

  it("returns empty password when no types are selected", () => {
    const result = generatePassword({
      length: 16,
      uppercase: false,
      lowercase: false,
      numbers: false,
      symbols: false,
    });
    expect(result.password).toBe("");
    expect(result.entropy).toBe(0);
    expect(result.strength).toBe("weak");
  });

  it("returns entropy and strength alongside the password", () => {
    const result = generatePassword(ALL_OPTIONS);
    expect(result.entropy).toBeGreaterThan(0);
    expect(["weak", "fair", "strong", "very-strong"]).toContain(result.strength);
  });

  it("generates different passwords on successive calls", () => {
    const results = new Set<string>();
    for (let i = 0; i < 10; i++) {
      results.add(generatePassword(ALL_OPTIONS).password);
    }
    // With 94^16 possible passwords, collisions are practically impossible
    expect(results.size).toBeGreaterThan(1);
  });
});

describe("calculateEntropy", () => {
  it("returns 0 when no character types are enabled", () => {
    const entropy = calculateEntropy({
      length: 16,
      uppercase: false,
      lowercase: false,
      numbers: false,
      symbols: false,
    });
    expect(entropy).toBe(0);
  });

  it("calculates entropy for lowercase only (pool=26)", () => {
    const entropy = calculateEntropy({
      length: 10,
      uppercase: false,
      lowercase: true,
      numbers: false,
      symbols: false,
    });
    expect(entropy).toBeCloseTo(Math.log2(26) * 10, 5);
  });

  it("calculates entropy for all types (pool=94)", () => {
    const entropy = calculateEntropy({
      length: 16,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    });
    // pool = 26 + 26 + 10 + 32 = 94
    expect(entropy).toBeCloseTo(Math.log2(94) * 16, 5);
  });

  it("scales linearly with length", () => {
    const base = calculateEntropy({ ...ALL_OPTIONS, length: 10 });
    const doubled = calculateEntropy({ ...ALL_OPTIONS, length: 20 });
    expect(doubled).toBeCloseTo(base * 2, 5);
  });

  it("increases with more character types", () => {
    const lowercaseOnly = calculateEntropy({
      length: 16,
      uppercase: false,
      lowercase: true,
      numbers: false,
      symbols: false,
    });
    const withNumbers = calculateEntropy({
      length: 16,
      uppercase: false,
      lowercase: true,
      numbers: true,
      symbols: false,
    });
    expect(withNumbers).toBeGreaterThan(lowercaseOnly);
  });
});

describe("getStrengthLevel", () => {
  it("returns 'weak' for entropy < 40", () => {
    expect(getStrengthLevel(0)).toBe("weak");
    expect(getStrengthLevel(39.9)).toBe("weak");
  });

  it("returns 'fair' for entropy 40-59", () => {
    expect(getStrengthLevel(40)).toBe("fair");
    expect(getStrengthLevel(59.9)).toBe("fair");
  });

  it("returns 'strong' for entropy 60-79", () => {
    expect(getStrengthLevel(60)).toBe("strong");
    expect(getStrengthLevel(79.9)).toBe("strong");
  });

  it("returns 'very-strong' for entropy >= 80", () => {
    expect(getStrengthLevel(80)).toBe("very-strong");
    expect(getStrengthLevel(200)).toBe("very-strong");
  });
});

describe("getCharType", () => {
  it("identifies uppercase letters", () => {
    expect(getCharType("A")).toBe("uppercase");
    expect(getCharType("Z")).toBe("uppercase");
  });

  it("identifies lowercase letters", () => {
    expect(getCharType("a")).toBe("lowercase");
    expect(getCharType("z")).toBe("lowercase");
  });

  it("identifies numbers", () => {
    expect(getCharType("0")).toBe("number");
    expect(getCharType("9")).toBe("number");
  });

  it("identifies symbols", () => {
    expect(getCharType("!")).toBe("symbol");
    expect(getCharType("@")).toBe("symbol");
    expect(getCharType("#")).toBe("symbol");
  });
});
