'use client'

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import type { User } from '@/types'
import {
  deriveAuthKey,
  deriveEncryptionKey,
} from '@/lib/crypto'
import { stringToBytes, toBase64 } from '@/lib/crypto-utils'
import {
  login as apiLogin,
  register as apiRegister,
  setAuthToken,
  clearAuthToken,
  setOnUnauthorized,
} from '@/lib/api'

interface AuthState {
  user: User | null
  encryptionKey: CryptoKey | null
  encryptionSalt: Uint8Array | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthContextValue extends AuthState {
  login: (email: string, masterPassword: string) => Promise<void>
  register: (email: string, masterPassword: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const SESSION_SALT_KEY = 'vaultpass_salt'

/**
 * Derive a deterministic 16-byte encryption salt from the user's email.
 * Uses the first 16 bytes of SHA-256(email) so the salt is consistent
 * across devices without needing to store it on the server.
 */
async function deriveEncryptionSalt(email: string): Promise<Uint8Array> {
  const emailBytes = stringToBytes(email.toLowerCase().trim())
  const buffer = emailBytes.buffer.slice(
    emailBytes.byteOffset,
    emailBytes.byteOffset + emailBytes.byteLength
  ) as ArrayBuffer
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  return new Uint8Array(hash.slice(0, 16))
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [state, setState] = useState<AuthState>({
    user: null,
    encryptionKey: null,
    encryptionSalt: null,
    isAuthenticated: false,
    isLoading: false,
  })

  // Wire up the API client's 401 handler to trigger logout
  useEffect(() => {
    setOnUnauthorized(() => {
      setState({
        user: null,
        encryptionKey: null,
        encryptionSalt: null,
        isAuthenticated: false,
        isLoading: false,
      })
      clearAuthToken()
      sessionStorage.removeItem(SESSION_SALT_KEY)
      router.replace('/login')
    })
  }, [router])

  const login = useCallback(
    async (email: string, masterPassword: string) => {
      setState((prev) => ({ ...prev, isLoading: true }))

      try {
        // 1. Derive the auth key (sent to server for authentication)
        const authKey = await deriveAuthKey(masterPassword, email)

        // 2. Authenticate with the backend
        const response = await apiLogin(email, authKey)

        // 3. Store JWT in memory
        setAuthToken(response.token)

        // 4. Derive deterministic encryption salt from email
        const salt = await deriveEncryptionSalt(email)
        sessionStorage.setItem(SESSION_SALT_KEY, toBase64(salt))

        // 5. Derive the local encryption key (never leaves the client)
        const encryptionKey = await deriveEncryptionKey(masterPassword, salt)

        setState({
          user: response.user,
          encryptionKey,
          encryptionSalt: salt,
          isAuthenticated: true,
          isLoading: false,
        })

        router.replace('/vault')
      } catch (error) {
        setState((prev) => ({ ...prev, isLoading: false }))
        throw error
      }
    },
    [router]
  )

  const register = useCallback(
    async (email: string, masterPassword: string) => {
      setState((prev) => ({ ...prev, isLoading: true }))

      try {
        // 1. Derive the auth key (sent to server as password hash)
        const authKey = await deriveAuthKey(masterPassword, email)

        // 2. Register with the backend
        const response = await apiRegister(email, authKey)

        // 3. Store JWT in memory
        setAuthToken(response.token)

        // 4. Derive deterministic encryption salt from email
        const salt = await deriveEncryptionSalt(email)
        sessionStorage.setItem(SESSION_SALT_KEY, toBase64(salt))

        // 5. Derive the local encryption key
        const encryptionKey = await deriveEncryptionKey(masterPassword, salt)

        setState({
          user: response.user,
          encryptionKey,
          encryptionSalt: salt,
          isAuthenticated: true,
          isLoading: false,
        })

        router.replace('/vault')
      } catch (error) {
        setState((prev) => ({ ...prev, isLoading: false }))
        throw error
      }
    },
    [router]
  )

  const logout = useCallback(() => {
    clearAuthToken()
    sessionStorage.removeItem(SESSION_SALT_KEY)
    setState({
      user: null,
      encryptionKey: null,
      encryptionSalt: null,
      isAuthenticated: false,
      isLoading: false,
    })
    router.replace('/login')
  }, [router])

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
