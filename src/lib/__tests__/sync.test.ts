import { describe, it, expect, vi, beforeEach } from "vitest";
import type { SyncResponse } from "@/types";

vi.mock("../api", () => ({
  syncVault: vi.fn(),
}));

import { performSync, getLastSyncedAt, setLastSyncedAt } from "../sync";
import { syncVault } from "../api";

const mockedSyncVault = vi.mocked(syncVault);

describe("sync service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset module-level state
    setLastSyncedAt(null as unknown as string);
  });

  describe("getLastSyncedAt / setLastSyncedAt", () => {
    it("returns null initially", () => {
      expect(getLastSyncedAt()).toBeNull();
    });

    it("stores and returns a timestamp", () => {
      setLastSyncedAt("2024-06-15T10:30:00Z");
      expect(getLastSyncedAt()).toBe("2024-06-15T10:30:00Z");
    });
  });

  describe("performSync", () => {
    const mockResponse: SyncResponse = {
      synced_at: "2024-06-15T12:00:00Z",
      entries: [],
      skipped: 0,
    };

    it("calls syncVault with last_synced_at and local entries", async () => {
      mockedSyncVault.mockResolvedValue(mockResponse);

      const entries = [
        {
          entry_id: "e1",
          encrypted_data: "enc_data_1",
          version: 1,
        },
      ];

      await performSync(entries);

      expect(mockedSyncVault).toHaveBeenCalledWith({
        last_synced_at: null,
        entries,
      });
    });

    it("passes previous last_synced_at on subsequent syncs", async () => {
      mockedSyncVault.mockResolvedValue(mockResponse);
      setLastSyncedAt("2024-06-15T10:00:00Z");

      await performSync([]);

      expect(mockedSyncVault).toHaveBeenCalledWith({
        last_synced_at: "2024-06-15T10:00:00Z",
        entries: [],
      });
    });

    it("updates lastSyncedAt from the response", async () => {
      mockedSyncVault.mockResolvedValue(mockResponse);

      await performSync([]);

      expect(getLastSyncedAt()).toBe("2024-06-15T12:00:00Z");
    });

    it("returns the sync response", async () => {
      const responseWithEntries: SyncResponse = {
        synced_at: "2024-06-15T12:00:00Z",
        entries: [
          {
            entry_id: "e1",
            encrypted_data: "server_enc_data",
            version: 2,
            updated_at: "2024-06-15T12:00:00Z",
            deleted: false,
          },
        ],
        skipped: 1,
      };
      mockedSyncVault.mockResolvedValue(responseWithEntries);

      const result = await performSync([]);

      expect(result.entries).toHaveLength(1);
      expect(result.skipped).toBe(1);
    });

    it("propagates API errors", async () => {
      mockedSyncVault.mockRejectedValue(new Error("Network error"));

      await expect(performSync([])).rejects.toThrow("Network error");
    });
  });
});
