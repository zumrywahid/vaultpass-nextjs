/**
 * Typed API client for the VaultPass Go backend.
 *
 * Handles authentication token management, request/response typing,
 * and error handling for all backend endpoints.
 */

import type {
  AuthResponse,
  User,
  VaultEntryResponse,
  VaultEntryRequest,
  SyncRequest,
  SyncResponse,
  GenerateRequest,
  GenerateResponse,
} from '@/types';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

// ---------------------------------------------------------------------------
// Custom Error
// ---------------------------------------------------------------------------

export class ApiRequestError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code ?? 'UNKNOWN';
  }
}

// ---------------------------------------------------------------------------
// Token management (in-memory only — never persisted to disk/localStorage)
// ---------------------------------------------------------------------------

let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function clearAuthToken(): void {
  authToken = null;
}

export function setOnUnauthorized(callback: () => void): void {
  onUnauthorizedCallback = callback;
}

// ---------------------------------------------------------------------------
// Internal fetch wrapper
// ---------------------------------------------------------------------------

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  // 401 — trigger unauthorized callback before throwing
  if (response.status === 401) {
    onUnauthorizedCallback?.();
    throw new ApiRequestError('Unauthorized', 401, 'UNAUTHORIZED');
  }

  // 429 — rate limited
  if (response.status === 429) {
    throw new ApiRequestError(
      'Too many requests. Please try again later.',
      429,
      'RATE_LIMITED',
    );
  }

  // 204 No Content — nothing to parse
  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json();

  if (!response.ok) {
    throw new ApiRequestError(
      body?.error ?? 'An unexpected error occurred',
      response.status,
      body?.code,
    );
  }

  return body as T;
}

// ---------------------------------------------------------------------------
// Auth endpoints
// ---------------------------------------------------------------------------

export async function register(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getMe(): Promise<User> {
  return apiFetch<User>('/api/v1/auth/me', { method: 'GET' });
}

// ---------------------------------------------------------------------------
// Vault endpoints
// ---------------------------------------------------------------------------

export async function listVaultEntries(): Promise<VaultEntryResponse[]> {
  return apiFetch<VaultEntryResponse[]>('/api/v1/vault', {
    method: 'GET',
  });
}

export async function createVaultEntry(
  entry: VaultEntryRequest,
): Promise<VaultEntryResponse> {
  return apiFetch<VaultEntryResponse>('/api/v1/vault', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export async function updateVaultEntry(
  entryId: string,
  encryptedData: string,
): Promise<VaultEntryResponse> {
  return apiFetch<VaultEntryResponse>(`/api/v1/vault/${entryId}`, {
    method: 'PUT',
    body: JSON.stringify({ encrypted_data: encryptedData }),
  });
}

export async function deleteVaultEntry(entryId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/vault/${entryId}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// Sync endpoint
// ---------------------------------------------------------------------------

export async function syncVault(
  request: SyncRequest,
): Promise<SyncResponse> {
  return apiFetch<SyncResponse>('/api/v1/vault/sync', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

// ---------------------------------------------------------------------------
// Generator endpoint
// ---------------------------------------------------------------------------

export async function generatePassword(
  request: GenerateRequest,
): Promise<GenerateResponse> {
  return apiFetch<GenerateResponse>('/api/v1/generate', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}
