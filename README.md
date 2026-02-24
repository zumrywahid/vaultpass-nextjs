# VaultPass Web

A zero-knowledge encrypted password manager built as a modern web dashboard.

**Next.js 16** | **TypeScript** | **Tailwind CSS** | **WebCrypto API** | **React 19**

Part of the [VaultPass](#related-repositories) multi-platform project — same product, built natively per platform.

---

## Screenshots

<p align="center">
  <img src="screenshot/login.png" alt="Login" width="400"/>
  &nbsp;&nbsp;
  <img src="screenshot/vault-list.png" alt="Vault" width="400"/>
</p>
<p align="center">
  <img src="screenshot/generator.png" alt="Password Generator" width="400"/>
  &nbsp;&nbsp;
  <img src="screenshot/settings.png" alt="Settings" width="400"/>
</p>

---

## Table of Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Security Design](#security-design)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Running Tests](#running-tests)
- [Environment Variables](#environment-variables)
- [Related Repositories](#related-repositories)
- [Author](#author)
- [License](#license)

## Features

- **Master password authentication** — PBKDF2-derived auth key for server; Argon2id-derived encryption key for vault. Server never sees the master password.
- **AES-256-GCM client-side encryption** — all vault data encrypted/decrypted in the browser via WebCrypto API before any network transmission
- **Argon2id key derivation** — 64 MB memory, 3 iterations, parallelism 2; matching the native client parameters
- **Password generator** — configurable length (8–128), character classes, entropy-based strength indicator, client-side and server-side generation modes
- **Vault management** — create, view, edit, delete entries with search, sort, favorites, and category filtering
- **Encrypted cloud sync** — delta sync protocol with last-write-wins conflict resolution, offline-first architecture
- **CSV import/export** — export decrypted vault as CSV, import from CSV with preview
- **Secure clipboard** — auto-clears copied passwords after 30 seconds
- **Dark/light theme** — system-aware theme toggle with teal/emerald accent palette
- **Responsive design** — desktop sidebar navigation, mobile-optimized sheet menu
- **Zero-knowledge architecture** — server stores only opaque encrypted blobs; no plaintext ever leaves the browser

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (Client)                         │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Master Pass  │  │  AES-256-GCM │  │  Argon2id (WASM)  │  │
│  │  + PBKDF2    │  │  WebCrypto   │  │  Key Derivation   │  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────────┘  │
│         │                 │                   │              │
│         │    Encrypted Blob (opaque base64)   │              │
│         │                 │                   │              │
│  ┌──────┴─────────────────┴───────────────────┴───────────┐  │
│  │             Next.js App Router (React 19)              │  │
│  │                                                        │  │
│  │  Auth Context ──▶ Vault Context ──▶ UI Pages           │  │
│  │       │                │                               │  │
│  │   JWT Token        Decrypted                           │  │
│  │   (memory)         Entries                             │  │
│  │                    (memory)                            │  │
│  └────────────────────────┬───────────────────────────────┘  │
└───────────────────────────┼──────────────────────────────────┘
                            │  HTTPS + Bearer JWT
                            ▼
┌───────────────────────────────────────────────────────────────┐
│                    Go Backend (vaultpass-go)                   │
│                                                               │
│  ┌──────────┐  ┌──────────────┐  ┌─────────────────────────┐ │
│  │  Auth    │  │   Vault      │  │   Password Generator    │ │
│  │  Service │  │  Sync Engine │  │     (crypto/rand)       │ │
│  └────┬─────┘  └──────┬───────┘  └─────────────────────────┘ │
│       │               │                                       │
│  ┌────┴───────────────┴──────────────────────────────────┐    │
│  │              MySQL (encrypted blobs only)              │    │
│  └────────────────────────────────────────────────────────┘    │
└───────────────────────────────────────────────────────────────┘
```

### State Management

| Layer | Storage | Lifecycle |
|-------|---------|-----------|
| JWT token | In-memory variable | Cleared on logout / 401 |
| Encryption key | CryptoKey in memory | Cleared on logout / tab close |
| Decrypted entries | React context state | Cleared on logout |
| User preferences | localStorage | Persists across sessions |
| Encryption salt | Derived from email | Deterministic, no storage needed |

## Security Design

| Layer | Algorithm | Parameters | Purpose |
|-------|-----------|------------|---------|
| Auth key derivation | PBKDF2-SHA256 | 100,000 iterations, email as salt | Derive auth key sent to server (zero-knowledge) |
| Encryption key derivation | Argon2id | 64 MB memory, 3 iterations, 2 parallelism | Derive AES key from master password |
| Vault encryption | AES-256-GCM | 12-byte random IV per operation | Encrypt/decrypt vault entries client-side |
| Password generation | `crypto.getRandomValues()` | CSPRNG + Fisher-Yates shuffle | Cryptographically secure password generation |
| Token signing | HS256 (server) | 24-hour expiry | JWT-based session authentication |

**Key security properties:**

- The master password never leaves the browser — only a derived auth key is sent to the server
- Encryption keys are held only in memory (CryptoKey objects); never written to disk or storage
- Each encryption operation uses a unique random IV
- Clipboard auto-clears after 30 seconds to prevent accidental exposure
- 401 responses automatically clear all sensitive state and redirect to login

## Tech Stack

| Component | Technology |
|-----------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict mode) |
| UI Library | React 19 |
| Styling | Tailwind CSS 4 |
| Component System | shadcn/ui (20 components) |
| Icons | Lucide React |
| Theme | next-themes (dark/light/system) |
| Encryption | WebCrypto API (AES-256-GCM) |
| Key Derivation | hash-wasm (Argon2id) + WebCrypto (PBKDF2) |
| Testing | Vitest + React Testing Library |
| Linting | ESLint (Next.js config) |

## Project Structure

```
vaultpass-nextjs/
├── src/
│   ├── app/
│   │   ├── (auth)/               ← Auth pages (no sidebar)
│   │   │   ├── login/            ← Login page
│   │   │   └── register/         ← Registration page
│   │   ├── (dashboard)/          ← Protected pages (sidebar layout)
│   │   │   ├── vault/            ← Vault list, detail, add entry
│   │   │   ├── generator/        ← Password generator
│   │   │   └── settings/         ← Sync, import/export, preferences
│   │   ├── layout.tsx            ← Root layout (theme, auth providers)
│   │   ├── error.tsx             ← Error boundary
│   │   ├── loading.tsx           ← Loading state
│   │   └── not-found.tsx         ← 404 page
│   ├── components/
│   │   ├── ui/                   ← shadcn/ui primitives (20 components)
│   │   ├── sidebar.tsx           ← Desktop sidebar navigation
│   │   ├── header.tsx            ← Mobile header + sheet nav
│   │   ├── theme-toggle.tsx      ← Dark/light mode toggle
│   │   ├── protected-route.tsx   ← Auth guard wrapper
│   │   └── password-strength-bar.tsx ← Reusable entropy indicator
│   ├── contexts/
│   │   ├── auth-context.tsx      ← Auth state, login/register/logout
│   │   └── vault-context.tsx     ← Vault entries CRUD, encrypt/decrypt
│   ├── hooks/
│   │   └── use-settings.ts      ← localStorage-backed preferences
│   ├── lib/
│   │   ├── crypto.ts            ← AES-256-GCM + Argon2id + PBKDF2
│   │   ├── crypto-utils.ts      ← Base64, byte conversion helpers
│   │   ├── api.ts               ← Typed API client + JWT management
│   │   ├── password-generator.ts ← CSPRNG password generation
│   │   ├── sync.ts              ← Delta sync protocol
│   │   ├── csv.ts               ← CSV import/export
│   │   ├── clipboard.ts         ← Secure clipboard with auto-clear
│   │   └── utils.ts             ← Tailwind class merging
│   └── types/
│       └── index.ts             ← Shared TypeScript interfaces
├── vitest.config.ts             ← Test configuration
└── package.json
```

## Getting Started

### Prerequisites

- **Node.js** 18.17+ (LTS recommended)
- **npm** 9+
- **VaultPass Go backend** running at `http://localhost:8080` (optional — app works offline)

### Setup

```bash
# Clone the repository
git clone https://github.com/zumrywahid/vaultpass-nextjs.git
cd vaultpass-nextjs

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local if your backend runs on a different URL

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

```bash
# Production build
npm run build

# Start production server
npm start
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests once (CI mode)
npm run test:run

# Run with coverage
npm run test:coverage
```

**Test coverage:** 12 test suites, 161 tests (159 passing, 2 skipped for WASM-dependent Argon2id in jsdom)

| Test Suite | Tests | Coverage |
|------------|-------|----------|
| Crypto utils | 16 | Base64, byte conversion, constant-time comparison |
| Crypto module | 20 | AES-256-GCM encrypt/decrypt, key generation, vault entry roundtrip |
| API client | 20 | All endpoints, auth headers, error handling (401/429/500) |
| Password generator | 26 | Length, character types, entropy, strength classification |
| CSV utility | 18 | Import/export, roundtrip, special characters, edge cases |
| Sync service | 7 | Delta sync, timestamp management, API integration |
| Settings hook | 7 | Defaults, localStorage persistence, SSR safety |
| Clipboard | 7 | Copy, auto-clear timeout, error handling |
| Vault page | 14 | Rendering, search, sort, empty state, favorites |
| Login page | 9 | Form validation, submission, error states |
| Register page | 12 | Validation, password strength, matching |
| Protected route | 5 | Auth guard, redirect, loading state |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080` | VaultPass Go backend URL |

## Related Repositories

| Repository | Stack | Description |
|------------|-------|-------------|
| [vaultpass-go](https://github.com/zumrywahid/vaultpass-go) | Go | Backend API — sync service, E2E encryption, zero-knowledge architecture |
| [vaultpass-ios](https://github.com/zumrywahid/vaultpass-ios) | Swift / SwiftUI | Native iOS client — Keychain, FaceID, AutoFill |
| [vaultpass-android](https://github.com/zumrywahid/vaultpass-android) | Kotlin / Jetpack Compose | Native Android client — Keystore, Biometrics, Autofill |

## Author

**Zumry Wahid** — [github.com/zumrywahid](https://github.com/zumrywahid)

VaultPass is a portfolio project demonstrating modern web security, E2E encryption with WebCrypto API, and full-stack development with Next.js and Go. Each platform — iOS, Android, and web — is built natively to showcase deep platform integration rather than cross-platform abstraction.

## License

This is a portfolio project.
