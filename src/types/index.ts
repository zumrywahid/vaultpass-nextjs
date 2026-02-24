export interface User {
  id: number;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface VaultEntryResponse {
  entry_id: string;
  encrypted_data: string;
  version: number;
  updated_at: string;
  deleted: boolean;
}

export interface VaultEntryRequest {
  entry_id: string;
  encrypted_data: string;
  version?: number;
  deleted?: boolean;
}

export interface VaultEntry {
  id: string;
  title: string;
  username: string;
  password: string;
  url: string;
  notes: string;
  category: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SyncRequest {
  last_synced_at: string | null;
  entries: VaultEntryRequest[];
}

export interface SyncResponse {
  synced_at: string;
  entries: VaultEntryResponse[];
  skipped: number;
}

export interface GenerateRequest {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export interface GenerateResponse {
  password: string;
  length: number;
}

export interface ApiError {
  error: string;
}
