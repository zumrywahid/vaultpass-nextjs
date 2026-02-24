import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '../register/page';
import { ApiRequestError } from '@/lib/api';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn() }),
  usePathname: () => '/register',
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

// Mock auth context
const mockRegister = vi.fn();

vi.mock('@/contexts/auth-context', () => ({
  useAuth: () => ({
    login: vi.fn(),
    register: mockRegister,
    logout: vi.fn(),
    user: null,
    encryptionKey: null,
    encryptionSalt: null,
    isAuthenticated: false,
    isLoading: false,
  }),
}));

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the register form with all fields', () => {
    render(<RegisterPage />);

    expect(screen.getByText('VaultPass')).toBeInTheDocument();
    expect(screen.getByText('Create account')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Master Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm Master Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument();
  });

  it('shows link to login page', () => {
    render(<RegisterPage />);

    const link = screen.getByText('Sign in');
    expect(link).toBeInTheDocument();
    expect(link.closest('a')).toHaveAttribute('href', '/login');
  });

  it('shows recovery warning text', () => {
    render(<RegisterPage />);

    expect(
      screen.getByText(/Your master password cannot be recovered/)
    ).toBeInTheDocument();
  });

  it('shows password strength indicator when typing a password', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const passwordInput = screen.getByLabelText('Master Password');
    await user.type(passwordInput, 'abcdefgh');

    // Should show strength label (weak for 8 lowercase chars)
    await waitFor(() => {
      expect(screen.getByText('Weak')).toBeInTheDocument();
    });
  });

  it('shows stronger indicator for complex passwords', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const passwordInput = screen.getByLabelText('Master Password');
    await user.type(passwordInput, 'AbCd1234!@#$XyZw');

    await waitFor(() => {
      // Long password with all character types should be strong or very strong
      const strengthEl = screen.queryByText('Strong') || screen.queryByText('Very Strong');
      expect(strengthEl).toBeInTheDocument();
    });
  });

  it('validates password length (minimum 8 characters)', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'short');
    await user.type(screen.getByLabelText('Confirm Master Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByText('Master password must be at least 8 characters.')).toBeInTheDocument();
    });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('validates passwords match', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'password123!');
    await user.type(screen.getByLabelText('Confirm Master Password'), 'differentpassword');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('calls register on valid submit', async () => {
    mockRegister.mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'StrongPass123!');
    await user.type(screen.getByLabelText('Confirm Master Password'), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith('new@example.com', 'StrongPass123!');
    });
  });

  it('shows error for 409 (duplicate email)', async () => {
    mockRegister.mockRejectedValueOnce(new ApiRequestError('Conflict', 409, 'CONFLICT'));
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'existing@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'password123!');
    await user.type(screen.getByLabelText('Confirm Master Password'), 'password123!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByText('An account with this email already exists.')).toBeInTheDocument();
    });
  });

  it('shows error for 429 (rate limiting)', async () => {
    mockRegister.mockRejectedValueOnce(new ApiRequestError('Rate limited', 429, 'RATE_LIMITED'));
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Master Password'), 'password123!');
    await user.type(screen.getByLabelText('Confirm Master Password'), 'password123!');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByText('Too many attempts. Please wait and try again.')).toBeInTheDocument();
    });
  });

  it('toggles password visibility for master password', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const passwordInput = screen.getByLabelText('Master Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    // There are two show password buttons; the first one is for master password
    const toggleButtons = screen.getAllByRole('button', { name: 'Show password' });
    await user.click(toggleButtons[0]);

    expect(passwordInput).toHaveAttribute('type', 'text');
  });

  it('toggles password visibility for confirm password', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    const confirmInput = screen.getByLabelText('Confirm Master Password');
    expect(confirmInput).toHaveAttribute('type', 'password');

    const toggleButtons = screen.getAllByRole('button', { name: 'Show password' });
    await user.click(toggleButtons[1]);

    expect(confirmInput).toHaveAttribute('type', 'text');
  });
});
