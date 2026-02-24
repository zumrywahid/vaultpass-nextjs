import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSettings } from "../use-settings";

const STORAGE_KEY = "vaultpass_settings";

describe("useSettings", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("returns default settings when localStorage is empty", () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual({
      autoLockTimeout: "15",
      clearClipboard: true,
      autoSync: false,
      showPasswords: false,
    });
  });

  it("loads saved settings from localStorage", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        autoLockTimeout: "30",
        clearClipboard: false,
        autoSync: true,
        showPasswords: true,
      })
    );

    const { result } = renderHook(() => useSettings());

    // After the useEffect fires, settings should reflect stored values
    expect(result.current.settings.autoLockTimeout).toBe("30");
    expect(result.current.settings.clearClipboard).toBe(false);
    expect(result.current.settings.autoSync).toBe(true);
    expect(result.current.settings.showPasswords).toBe(true);
  });

  it("merges partial saved settings with defaults", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ autoLockTimeout: "60" })
    );

    const { result } = renderHook(() => useSettings());

    expect(result.current.settings.autoLockTimeout).toBe("60");
    expect(result.current.settings.clearClipboard).toBe(true);
    expect(result.current.settings.autoSync).toBe(false);
    expect(result.current.settings.showPasswords).toBe(false);
  });

  it("persists settings to localStorage when updated", () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      result.current.updateSettings({ autoLockTimeout: "5" });
    });

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(stored.autoLockTimeout).toBe("5");
  });

  it("updates multiple settings at once", () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      result.current.updateSettings({
        autoSync: true,
        clearClipboard: false,
      });
    });

    expect(result.current.settings.autoSync).toBe(true);
    expect(result.current.settings.clearClipboard).toBe(false);
  });

  it("returns defaults when localStorage contains invalid JSON", () => {
    localStorage.setItem(STORAGE_KEY, "not-valid-json{{{");

    const { result } = renderHook(() => useSettings());

    expect(result.current.settings.autoLockTimeout).toBe("15");
    expect(result.current.settings.clearClipboard).toBe(true);
  });

  it("sets loaded to true after initialization", () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.loaded).toBe(true);
  });
});
