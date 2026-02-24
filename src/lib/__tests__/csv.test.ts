import { describe, it, expect } from "vitest";
import { entriesToCsv, csvToEntries } from "../csv";
import type { VaultEntry } from "@/types";

function makeEntry(overrides: Partial<VaultEntry> = {}): VaultEntry {
  return {
    id: "1",
    title: "Test Entry",
    username: "user@example.com",
    password: "s3cure!Pass",
    url: "https://example.com",
    notes: "Some notes",
    category: "login",
    favorite: false,
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("entriesToCsv", () => {
  it("produces a header row with the correct columns", () => {
    const csv = entriesToCsv([]);
    expect(csv).toBe("title,username,password,url,notes");
  });

  it("formats a single entry correctly", () => {
    const csv = entriesToCsv([makeEntry()]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe("title,username,password,url,notes");
    expect(lines[1]).toBe(
      "Test Entry,user@example.com,s3cure!Pass,https://example.com,Some notes"
    );
  });

  it("formats multiple entries", () => {
    const csv = entriesToCsv([
      makeEntry({ title: "Entry 1" }),
      makeEntry({ title: "Entry 2" }),
    ]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(3);
  });

  it("escapes fields containing commas", () => {
    const csv = entriesToCsv([makeEntry({ title: "Hello, World" })]);
    const dataLine = csv.split("\n")[1];
    expect(dataLine).toContain('"Hello, World"');
  });

  it("escapes fields containing double quotes", () => {
    const csv = entriesToCsv([makeEntry({ notes: 'He said "hello"' })]);
    const dataLine = csv.split("\n")[1];
    expect(dataLine).toContain('"He said ""hello"""');
  });

  it("escapes fields containing newlines", () => {
    const csv = entriesToCsv([makeEntry({ notes: "Line 1\nLine 2" })]);
    const dataLine = csv.split("\n").slice(1).join("\n");
    expect(dataLine).toContain('"Line 1\nLine 2"');
  });
});

describe("csvToEntries", () => {
  it("parses a valid CSV with header row", () => {
    const csv = "title,username,password,url,notes\nGmail,user,pass123,https://gmail.com,My email";
    const entries = csvToEntries(csv);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toEqual({
      title: "Gmail",
      username: "user",
      password: "pass123",
      url: "https://gmail.com",
      notes: "My email",
    });
  });

  it("parses multiple rows", () => {
    const csv =
      "title,username,password,url,notes\nGmail,u1,p1,https://a.com,n1\nGitHub,u2,p2,https://b.com,n2";
    const entries = csvToEntries(csv);
    expect(entries).toHaveLength(2);
    expect(entries[0].title).toBe("Gmail");
    expect(entries[1].title).toBe("GitHub");
  });

  it("handles case-insensitive headers", () => {
    const csv = "Title,Username,Password,URL,Notes\nTest,user,pass,https://x.com,note";
    const entries = csvToEntries(csv);
    expect(entries).toHaveLength(1);
    expect(entries[0].title).toBe("Test");
  });

  it("returns empty array for empty input", () => {
    expect(csvToEntries("")).toEqual([]);
  });

  it("returns empty array for header-only CSV", () => {
    expect(csvToEntries("title,username,password,url,notes")).toEqual([]);
  });

  it("handles quoted fields with commas", () => {
    const csv = 'title,username,password,url,notes\n"Hello, World",user,pass,https://x.com,notes';
    const entries = csvToEntries(csv);
    expect(entries[0].title).toBe("Hello, World");
  });

  it("handles quoted fields with escaped double quotes", () => {
    const csv = 'title,username,password,url,notes\nTest,user,pass,https://x.com,"He said ""hi"""';
    const entries = csvToEntries(csv);
    expect(entries[0].notes).toBe('He said "hi"');
  });

  it("handles Windows-style line endings (CRLF)", () => {
    const csv = "title,username,password,url,notes\r\nTest,user,pass,https://x.com,note";
    const entries = csvToEntries(csv);
    expect(entries).toHaveLength(1);
    expect(entries[0].title).toBe("Test");
  });

  it("skips empty lines", () => {
    const csv = "title,username,password,url,notes\n\nTest,user,pass,https://x.com,note\n\n";
    const entries = csvToEntries(csv);
    expect(entries).toHaveLength(1);
  });

  it("handles missing optional fields gracefully", () => {
    const csv = "title,username,password,url,notes\nTest,user,pass,,";
    const entries = csvToEntries(csv);
    expect(entries).toHaveLength(1);
    expect(entries[0].title).toBe("Test");
    expect(entries[0].url).toBeUndefined();
    expect(entries[0].notes).toBeUndefined();
  });
});

describe("CSV roundtrip", () => {
  it("preserves data through export then import", () => {
    const original = [
      makeEntry({ title: "Gmail", username: "user1", password: "p@ss1" }),
      makeEntry({ title: "GitHub", username: "user2", password: "p@ss2" }),
    ];
    const csv = entriesToCsv(original);
    const parsed = csvToEntries(csv);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].title).toBe("Gmail");
    expect(parsed[0].username).toBe("user1");
    expect(parsed[0].password).toBe("p@ss1");
    expect(parsed[1].title).toBe("GitHub");
    expect(parsed[1].username).toBe("user2");
    expect(parsed[1].password).toBe("p@ss2");
  });

  it("preserves commas and quotes through roundtrip", () => {
    const original = [
      makeEntry({
        title: "Site, Inc.",
        password: 'p@ss"word',
        notes: "Just a note",
      }),
    ];
    const csv = entriesToCsv(original);
    const parsed = csvToEntries(csv);

    expect(parsed[0].title).toBe("Site, Inc.");
    expect(parsed[0].password).toBe('p@ss"word');
    expect(parsed[0].notes).toBe("Just a note");
  });
});
