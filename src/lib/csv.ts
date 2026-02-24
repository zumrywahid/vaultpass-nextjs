import type { VaultEntry } from "@/types";

const CSV_HEADERS = ["title", "username", "password", "url", "notes"] as const;

function escapeField(value: string): string {
  if (
    value.includes(",") ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseField(field: string): string {
  const trimmed = field.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/""/g, '"');
  }
  return trimmed;
}

export function entriesToCsv(entries: VaultEntry[]): string {
  const header = CSV_HEADERS.join(",");
  const rows = entries.map((entry) =>
    CSV_HEADERS.map((key) => escapeField(entry[key] ?? "")).join(",")
  );
  return [header, ...rows].join("\n");
}

export function csvToEntries(csv: string): Partial<VaultEntry>[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headerLine = lines[0].toLowerCase();
  const headers = headerLine.split(",").map((h) => h.trim());

  const titleIdx = headers.indexOf("title");
  const usernameIdx = headers.indexOf("username");
  const passwordIdx = headers.indexOf("password");
  const urlIdx = headers.indexOf("url");
  const notesIdx = headers.indexOf("notes");

  return lines.slice(1).map((line) => {
    const fields = splitCsvLine(line);
    const entry: Partial<VaultEntry> = {};

    if (titleIdx >= 0 && fields[titleIdx])
      entry.title = parseField(fields[titleIdx]);
    if (usernameIdx >= 0 && fields[usernameIdx])
      entry.username = parseField(fields[usernameIdx]);
    if (passwordIdx >= 0 && fields[passwordIdx])
      entry.password = parseField(fields[passwordIdx]);
    if (urlIdx >= 0 && fields[urlIdx])
      entry.url = parseField(fields[urlIdx]);
    if (notesIdx >= 0 && fields[notesIdx])
      entry.notes = parseField(fields[notesIdx]);

    return entry;
  });
}

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        fields.push(current);
        current = "";
      } else {
        current += char;
      }
    }
  }
  fields.push(current);
  return fields;
}

export function downloadCsv(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}
