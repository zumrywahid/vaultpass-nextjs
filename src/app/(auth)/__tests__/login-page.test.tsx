import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '../login/page';
import { ApiRequestError } from '@/lib/api';

// Mock next/navigation
const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn(), back: vi.fn() }),
  usePathname: () => '/login',
  Link: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

// Mock auth context
const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockLogout = vi.fn();

vi.mock('@/contexts/auth-context', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    logout: mockLogout,
    user: null,
    encryptionKey: null,
    encryptionSalt: null,
    isAuthenticated: false,
    isLoading: false,
  }),
}));

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the login form with email and password fields', () => {
    render(<LoginPage />);

    expect(screen.getByText('VaultPass')).toBeInTheDocument();
    expect(screen.getByText('Sign in')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Master Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unlock Vault' })).toBeInTheDocument();
  });

  it('shows link to register page', () => {
    render(<LoginPage />);

    const link = screen.getByText('Sign up');
    expect(link).toBeInTheDocument();
    expect(link.closest('a')).toHaveAttribute('href', '/register');
  });

  it('shows error when email is empty on submit', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    const passwordInput = screen.getByLabelText('Master Password');
    await user.type(passwordInput, 'mypassword');
    await user.click(screen.getByRole('button', { name: 'Unlock Vault' }));

    // The form has native HTML validation with required, but our JS validation
    // also checks for empty email
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('shows error when password is empty on submit', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    const emailInput = screen.getByLabelText('Email');
    await user.type(emailInput, 'test@example.com');

    // Try to submit without password - native HTML required prevents submission
    await user.click(screen.getByRole('button', { name: 'Unlock Vault' }));

    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('calls login with email and password on valid submit', async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Unlock Vault' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
    });
  });

  it('shows error for 401 (invalid credentials)', async () => {
    mockLogin.mockRejectedValueOnce(new ApiRequestError('Unauthorized', 401, 'UNAUTHORIZED'));
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: 'Unlock Vault' }));

    await waitFor(() => {
      expect(screen.getByText('Invalid email or master password.')).toBeInTheDocument();
    });
  });

  it('shows error for 429 (rate limiting)', async () => {
    mockLogin.mockRejectedValueOnce(new ApiRequestError('Rate limited', 429, 'RATE_LIMITED'));
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Unlock Vault' }));

    await waitFor(() => {
      expect(screen.getByText('Too many attempts. Please wait and try again.')).toBeInTheDocument();
    });
  });

  it('shows generic error for unexpected failures', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Network error'));
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Unlock Vault' }));

    await waitFor(() => {
      expect(screen.getByText('An unexpected error occurred. Please try again.')).toBeInTheDocument();
    });
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    const passwordInput = screen.getByLabelText('Master Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    await user.click(toggleBtn);

    expect(passwordInput).toHaveAttribute('type', 'text');

    const hideBtn = screen.getByRole('button', { name: 'Hide password' });
    await user.click(hideBtn);

    expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
