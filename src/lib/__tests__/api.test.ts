import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  register,
  login,
  getMe,
  listVaultEntries,
  createVaultEntry,
  updateVaultEntry,
  deleteVaultEntry,
  syncVault,
  generatePassword,
  setAuthToken,
  getAuthToken,
  clearAuthToken,
  setOnUnauthorized,
  ApiRequestError,
} from '../api';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function jsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
  };
}

function emptyResponse(status = 204) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(null),
  };
}

beforeEach(() => {
  mockFetch.mockReset();
  clearAuthToken();
  setOnUnauthorized(() => {});
});

// ---------------------------------------------------------------------------
// Token management
// ---------------------------------------------------------------------------

describe('token management', () => {
  it('starts with no token', () => {
    expect(getAuthToken()).toBeNull();
  });

  it('setAuthToken stores the token', () => {
    setAuthToken('jwt-token-123');
    expect(getAuthToken()).toBe('jwt-token-123');
  });

  it('clearAuthToken removes the token', () => {
    setAuthToken('jwt-token-123');
    clearAuthToken();
    expect(getAuthToken()).toBeNull();
  });

  it('overwrites previous token', () => {
    setAuthToken('token-1');
    setAuthToken('token-2');
    expect(getAuthToken()).toBe('token-2');
  });
});

// ---------------------------------------------------------------------------
// Auth endpoints
// ---------------------------------------------------------------------------

describe('register', () => {
  it('sends POST to /api/v1/auth/register with email and password', async () => {
    const mockResponse = {
      token: 'jwt-token',
      user: { id: 1, email: 'test@example.com', created_at: '2024-01-01T00:00:00Z' },
    };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockResponse));

    const result = await register('test@example.com', 'password123');

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/auth/register');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({
      email: 'test@example.com',
      password: 'password123',
    });
    expect(result).toEqual(mockResponse);
  });
});

describe('login', () => {
  it('sends POST to /api/v1/auth/login with email and password', async () => {
    const mockResponse = {
      token: 'jwt-token',
      user: { id: 1, email: 'test@example.com', created_at: '2024-01-01T00:00:00Z' },
    };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockResponse));

    const result = await login('test@example.com', 'authkey123');

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/auth/login');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({
      email: 'test@example.com',
      password: 'authkey123',
    });
    expect(result).toEqual(mockResponse);
  });
});

describe('getMe', () => {
  it('sends GET to /api/v1/auth/me', async () => {
    const mockUser = { id: 1, email: 'test@example.com', created_at: '2024-01-01T00:00:00Z' };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockUser));

    const result = await getMe();

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/auth/me');
    expect(options.method).toBe('GET');
    expect(result).toEqual(mockUser);
  });
});

// ---------------------------------------------------------------------------
// Vault endpoints
// ---------------------------------------------------------------------------

describe('listVaultEntries', () => {
  it('sends GET to /api/v1/vault', async () => {
    const mockEntries = [
      { entry_id: 'id-1', encrypted_data: 'enc1', version: 1, updated_at: '2024-01-01', deleted: false },
    ];
    mockFetch.mockResolvedValueOnce(jsonResponse(mockEntries));

    const result = await listVaultEntries();

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/vault');
    expect(options.method).toBe('GET');
    expect(result).toEqual(mockEntries);
  });

  it('includes Authorization header when token is set', async () => {
    setAuthToken('my-jwt-token');
    mockFetch.mockResolvedValueOnce(jsonResponse([]));

    await listVaultEntries();

    const [, options] = mockFetch.mock.calls[0];
    const headers = new Headers(options.headers);
    expect(headers.get('Authorization')).toBe('Bearer my-jwt-token');
  });

  it('does not include Authorization header when no token', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([]));

    await listVaultEntries();

    const [, options] = mockFetch.mock.calls[0];
    const headers = new Headers(options.headers);
    expect(headers.get('Authorization')).toBeNull();
  });
});

describe('createVaultEntry', () => {
  it('sends POST to /api/v1/vault with entry data', async () => {
    const entry = { entry_id: 'id-1', encrypted_data: 'encrypted' };
    const mockResponse = { entry_id: 'id-1', encrypted_data: 'encrypted', version: 1, updated_at: '2024-01-01', deleted: false };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockResponse));

    const result = await createVaultEntry(entry);

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/vault');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual(entry);
    expect(result).toEqual(mockResponse);
  });
});

describe('updateVaultEntry', () => {
  it('sends PUT to /api/v1/vault/{entryId}', async () => {
    const mockResponse = { entry_id: 'id-1', encrypted_data: 'updated', version: 2, updated_at: '2024-01-02', deleted: false };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockResponse));

    const result = await updateVaultEntry('id-1', 'updated-encrypted-data');

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/vault/id-1');
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body)).toEqual({ encrypted_data: 'updated-encrypted-data' });
    expect(result).toEqual(mockResponse);
  });
});

describe('deleteVaultEntry', () => {
  it('sends DELETE to /api/v1/vault/{entryId}', async () => {
    mockFetch.mockResolvedValueOnce(emptyResponse(204));

    const result = await deleteVaultEntry('id-1');

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/vault/id-1');
    expect(options.method).toBe('DELETE');
    expect(result).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Sync endpoint
// ---------------------------------------------------------------------------

describe('syncVault', () => {
  it('sends POST to /api/v1/vault/sync', async () => {
    const request = { last_synced_at: '2024-01-01T00:00:00Z', entries: [] };
    const mockResponse = { synced_at: '2024-01-02T00:00:00Z', entries: [], skipped: 0 };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockResponse));

    const result = await syncVault(request);

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/vault/sync');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual(request);
    expect(result).toEqual(mockResponse);
  });
});

// ---------------------------------------------------------------------------
// Generator endpoint
// ---------------------------------------------------------------------------

describe('generatePassword', () => {
  it('sends POST to /api/v1/generate', async () => {
    const request = { length: 16, uppercase: true, lowercase: true, numbers: true, symbols: false };
    const mockResponse = { password: 'AbCdEf123456GHIJ', length: 16 };
    mockFetch.mockResolvedValueOnce(jsonResponse(mockResponse));

    const result = await generatePassword(request);

    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/generate');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual(request);
    expect(result).toEqual(mockResponse);
  });
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

describe('error handling', () => {
  it('throws ApiRequestError with status 401 and triggers onUnauthorized', async () => {
    const onUnauthorized = vi.fn();
    setOnUnauthorized(onUnauthorized);

    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ error: 'Unauthorized' }),
    });

    await expect(listVaultEntries()).rejects.toThrow(ApiRequestError);
    await expect(listVaultEntries()).rejects.toThrow(); // will throw again due to new fetch call

    // The first call should have triggered the callback
    expect(onUnauthorized).toHaveBeenCalled();
  });

  it('throws ApiRequestError with status 429 for rate limiting', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: () => Promise.resolve({ error: 'Rate limited' }),
    });

    try {
      await listVaultEntries();
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiRequestError);
      const apiErr = err as ApiRequestError;
      expect(apiErr.status).toBe(429);
      expect(apiErr.code).toBe('RATE_LIMITED');
    }
  });

  it('throws ApiRequestError for 500 server error', async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ error: 'Internal server error' }, 500),
    );

    try {
      await listVaultEntries();
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiRequestError);
      const apiErr = err as ApiRequestError;
      expect(apiErr.status).toBe(500);
      expect(apiErr.message).toBe('Internal server error');
    }
  });

  it('throws ApiRequestError for 404 not found', async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ error: 'Not found' }, 404),
    );

    try {
      await getMe();
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiRequestError);
      const apiErr = err as ApiRequestError;
      expect(apiErr.status).toBe(404);
    }
  });

  it('sets Content-Type header on all requests', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse([]));

    await listVaultEntries();

    const [, options] = mockFetch.mock.calls[0];
    const headers = new Headers(options.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
  });
});
