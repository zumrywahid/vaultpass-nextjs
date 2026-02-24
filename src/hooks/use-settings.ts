"use client";

import { useState, useCallback } from "react";

export type LockTimeout = "5" | "15" | "30" | "60" | "never";

interface AppSettings {
  autoLockTimeout: LockTimeout;
  clearClipboard: boolean;
  autoSync: boolean;
  showPasswords: boolean;
}

const STORAGE_KEY = "vaultpass_settings";

const DEFAULTS: AppSettings = {
  autoLockTimeout: "15",
  clearClipboard: true,
  autoSync: false,
  showPasswords: false,
};

function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return DEFAULTS;
  }
}

export function useSettings() {
  const [settings, setSettingsState] = useState<AppSettings>(() => loadSettings());
  const loaded = typeof window !== "undefined";

  const updateSettings = useCallback(
    (updates: Partial<AppSettings>) => {
      setSettingsState((prev) => {
        const next = { ...prev, ...updates };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // localStorage may be unavailable
        }
        return next;
      });
    },
    []
  );

  return { settings, updateSettings, loaded };
}
