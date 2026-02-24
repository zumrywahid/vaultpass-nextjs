import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { VaultEntry } from '@/types'

// Mock next/navigation
const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

// Mock sonner
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

// Mock clipboard
vi.mock('@/lib/clipboard', () => ({
  copyToClipboard: vi.fn().mockResolvedValue(undefined),
}))

// Mock vault context
const mockLoadEntries = vi.fn().mockResolvedValue(undefined)
const mockUpdateEntry = vi.fn().mockResolvedValue(undefined)
const mockDeleteEntry = vi.fn().mockResolvedValue(undefined)

const mockVaultContext = {
  entries: [] as VaultEntry[],
  isLoading: false,
  loadEntries: mockLoadEntries,
  addEntry: vi.fn(),
  updateEntry: mockUpdateEntry,
  deleteEntry: mockDeleteEntry,
  getEntry: vi.fn(),
  searchEntries: vi.fn(),
}

vi.mock('@/contexts/vault-context', () => ({
  useVault: () => mockVaultContext,
}))

// Must import after mocks
import VaultPage from '../page'

function renderWithProviders(ui: React.ReactElement, options?: RenderOptions) {
  return render(ui, {
    wrapper: ({ children }) => <TooltipProvider>{children}</TooltipProvider>,
    ...options,
  })
}

function makeEntry(overrides: Partial<VaultEntry> = {}): VaultEntry {
  return {
    id: 'entry-1',
    title: 'GitHub',
    username: 'octocat@github.com',
    password: 'secret123',
    url: 'https://github.com',
    notes: '',
    category: 'login',
    favorite: false,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-06-01T00:00:00Z',
    ...overrides,
  }
}

describe('VaultPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockVaultContext.entries = []
    mockVaultContext.isLoading = false
  })

  it('renders the page heading', () => {
    renderWithProviders(<VaultPage />)
    expect(screen.getByText('Vault')).toBeInTheDocument()
    expect(
      screen.getByText('Your encrypted passwords and credentials'),
    ).toBeInTheDocument()
  })

  it('calls loadEntries on mount', () => {
    renderWithProviders(<VaultPage />)
    expect(mockLoadEntries).toHaveBeenCalledTimes(1)
  })

  it('shows empty state when there are no entries', () => {
    mockVaultContext.entries = []
    renderWithProviders(<VaultPage />)
    expect(screen.getByText('Your vault is empty')).toBeInTheDocument()
    expect(
      screen.getByText('Add your first password to get started.'),
    ).toBeInTheDocument()
  })

  it('renders vault entries as cards', () => {
    mockVaultContext.entries = [
      makeEntry({ id: '1', title: 'GitHub', username: 'user1' }),
      makeEntry({ id: '2', title: 'Gmail', username: 'user2', category: 'login' }),
    ]
    renderWithProviders(<VaultPage />)
    expect(screen.getByText('GitHub')).toBeInTheDocument()
    expect(screen.getByText('Gmail')).toBeInTheDocument()
    expect(screen.getByText('user1')).toBeInTheDocument()
    expect(screen.getByText('user2')).toBeInTheDocument()
  })

  it('displays the URL without protocol prefix', () => {
    mockVaultContext.entries = [
      makeEntry({ id: '1', url: 'https://example.com/login' }),
    ]
    renderWithProviders(<VaultPage />)
    expect(screen.getByText('example.com/login')).toBeInTheDocument()
  })

  it('shows category badge on entries', () => {
    mockVaultContext.entries = [
      makeEntry({ id: '1', category: 'login' }),
    ]
    renderWithProviders(<VaultPage />)
    expect(screen.getByText('login')).toBeInTheDocument()
  })

  it('filters entries by search query matching title', async () => {
    const user = userEvent.setup()
    mockVaultContext.entries = [
      makeEntry({ id: '1', title: 'GitHub', url: 'https://github.com' }),
      makeEntry({ id: '2', title: 'Gmail', username: 'mail@test.com', url: 'https://mail.google.com' }),
    ]
    renderWithProviders(<VaultPage />)

    const searchInput = screen.getByPlaceholderText('Search vault...')
    await user.type(searchInput, 'git')

    expect(screen.getByText('GitHub')).toBeInTheDocument()
    expect(screen.queryByText('Gmail')).not.toBeInTheDocument()
  })

  it('filters entries by search query matching username', async () => {
    const user = userEvent.setup()
    mockVaultContext.entries = [
      makeEntry({ id: '1', title: 'GitHub', username: 'octocat' }),
      makeEntry({ id: '2', title: 'Gmail', username: 'mailuser' }),
    ]
    renderWithProviders(<VaultPage />)

    const searchInput = screen.getByPlaceholderText('Search vault...')
    await user.type(searchInput, 'mailuser')

    expect(screen.queryByText('GitHub')).not.toBeInTheDocument()
    expect(screen.getByText('Gmail')).toBeInTheDocument()
  })

  it('filters entries by search query matching URL', async () => {
    const user = userEvent.setup()
    mockVaultContext.entries = [
      makeEntry({ id: '1', title: 'GitHub', url: 'https://github.com' }),
      makeEntry({ id: '2', title: 'Gmail', url: 'https://mail.google.com' }),
    ]
    renderWithProviders(<VaultPage />)

    const searchInput = screen.getByPlaceholderText('Search vault...')
    await user.type(searchInput, 'google')

    expect(screen.queryByText('GitHub')).not.toBeInTheDocument()
    expect(screen.getByText('Gmail')).toBeInTheDocument()
  })

  it('shows "No results found" when search matches nothing', async () => {
    const user = userEvent.setup()
    mockVaultContext.entries = [
      makeEntry({ id: '1', title: 'GitHub' }),
    ]
    renderWithProviders(<VaultPage />)

    const searchInput = screen.getByPlaceholderText('Search vault...')
    await user.type(searchInput, 'nonexistent')

    expect(screen.getByText('No results found')).toBeInTheDocument()
  })

  it('shows loading skeletons when isLoading is true', () => {
    mockVaultContext.isLoading = true
    const { container } = renderWithProviders(<VaultPage />)
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]')
    expect(skeletons.length).toBeGreaterThan(0)
  })

  it('has an "Add Entry" link to /vault/new', () => {
    renderWithProviders(<VaultPage />)
    const addLinks = screen.getAllByRole('link', { name: /add entry/i })
    expect(addLinks.length).toBeGreaterThan(0)
    expect(addLinks[0]).toHaveAttribute('href', '/vault/new')
  })

  it('places favorites before non-favorites', () => {
    mockVaultContext.entries = [
      makeEntry({ id: '1', title: 'Alpha', favorite: false }),
      makeEntry({ id: '2', title: 'Beta', favorite: true }),
    ]
    const { container } = renderWithProviders(<VaultPage />)

    const titles = Array.from(
      container.querySelectorAll('h3'),
    ).map((el) => el.textContent)

    expect(titles.indexOf('Beta')).toBeLessThan(titles.indexOf('Alpha')!)
  })

  it('renders search input and sort button', () => {
    renderWithProviders(<VaultPage />)
    expect(screen.getByPlaceholderText('Search vault...')).toBeInTheDocument()
    expect(screen.getByLabelText('Sort entries')).toBeInTheDocument()
  })
})
