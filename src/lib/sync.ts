import { syncVault } from "./api";
import type { SyncResponse, VaultEntryRequest } from "@/types";

export type SyncStatus = "idle" | "syncing" | "synced" | "error";

let lastSyncedAt: string | null = null;

export function getLastSyncedAt(): string | null {
  return lastSyncedAt;
}

export function setLastSyncedAt(timestamp: string): void {
  lastSyncedAt = timestamp;
}

export async function performSync(
  localEntries: VaultEntryRequest[]
): Promise<SyncResponse> {
  const response = await syncVault({
    last_synced_at: lastSyncedAt,
    entries: localEntries,
  });
  lastSyncedAt = response.synced_at;
  return response;
}
