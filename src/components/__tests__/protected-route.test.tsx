import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProtectedRoute } from '../protected-route';

// Mock next/navigation
const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn(), back: vi.fn() }),
}));

// Default mock values for useAuth
let mockAuthState = {
  isAuthenticated: false,
  isLoading: false,
  user: null,
  encryptionKey: null,
  encryptionSalt: null,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
};

vi.mock('@/contexts/auth-context', () => ({
  useAuth: () => mockAuthState,
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      encryptionKey: null,
      encryptionSalt: null,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    };
  });

  it('renders children when authenticated', () => {
    mockAuthState.isAuthenticated = true;

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('shows loading state when not authenticated', () => {
    mockAuthState.isAuthenticated = false;
    mockAuthState.isLoading = false;

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('redirects to /login when not authenticated and not loading', () => {
    mockAuthState.isAuthenticated = false;
    mockAuthState.isLoading = false;

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
    );

    expect(mockReplace).toHaveBeenCalledWith('/login');
  });

  it('does not redirect while loading', () => {
    mockAuthState.isAuthenticated = false;
    mockAuthState.isLoading = true;

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
    );

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect when authenticated', () => {
    mockAuthState.isAuthenticated = true;
    mockAuthState.isLoading = false;

    render(
      <ProtectedRoute>
        <div>Protected Content</div>
      </ProtectedRoute>,
    );

    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
});
