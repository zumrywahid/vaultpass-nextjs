'use client'

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { VaultEntry } from '@/types'
import { useAuth } from '@/contexts/auth-context'
import {
  encryptVaultEntry,
  decryptVaultEntry,
  generateEntryId,
} from '@/lib/crypto'
import {
  listVaultEntries,
  createVaultEntry as apiCreateEntry,
  updateVaultEntry as apiUpdateEntry,
  deleteVaultEntry as apiDeleteEntry,
} from '@/lib/api'

interface VaultContextValue {
  entries: VaultEntry[]
  isLoading: boolean
  loadEntries: () => Promise<void>
  addEntry: (entry: Omit<VaultEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<VaultEntry>
  updateEntry: (id: string, updates: Partial<VaultEntry>) => Promise<void>
  deleteEntry: (id: string) => Promise<void>
  getEntry: (id: string) => VaultEntry | undefined
  searchEntries: (query: string) => VaultEntry[]
}

const VaultContext = createContext<VaultContextValue | null>(null)

export function VaultProvider({ children }: { children: ReactNode }) {
  const { encryptionKey } = useAuth()
  const [entries, setEntries] = useState<VaultEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const loadEntries = useCallback(async () => {
    if (!encryptionKey) return
    setIsLoading(true)
    try {
      const responses = await listVaultEntries()
      const decrypted = await Promise.all(
        responses
          .filter((r) => !r.deleted)
          .map((r) => decryptVaultEntry(r.encrypted_data, encryptionKey)),
      )
      setEntries(decrypted)
    } catch (error) {
      console.error('Failed to load vault entries:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [encryptionKey])

  const addEntry = useCallback(
    async (data: Omit<VaultEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (!encryptionKey) throw new Error('Not authenticated')

      const now = new Date().toISOString()
      const entry: VaultEntry = {
        ...data,
        id: generateEntryId(),
        createdAt: now,
        updatedAt: now,
      }

      const encrypted = await encryptVaultEntry(entry, encryptionKey)
      await apiCreateEntry({
        entry_id: entry.id,
        encrypted_data: encrypted,
      })

      setEntries((prev) => [entry, ...prev])
      return entry
    },
    [encryptionKey],
  )

  const updateEntry = useCallback(
    async (id: string, updates: Partial<VaultEntry>) => {
      if (!encryptionKey) throw new Error('Not authenticated')

      setEntries((prev) => {
        const updated = prev.map((e) => {
          if (e.id !== id) return e
          return { ...e, ...updates, updatedAt: new Date().toISOString() }
        })
        // Fire the API call with the updated entry
        const entry = updated.find((e) => e.id === id)
        if (entry) {
          encryptVaultEntry(entry, encryptionKey).then((encrypted) =>
            apiUpdateEntry(id, encrypted),
          )
        }
        return updated
      })
    },
    [encryptionKey],
  )

  const deleteEntry = useCallback(
    async (id: string) => {
      await apiDeleteEntry(id)
      setEntries((prev) => prev.filter((e) => e.id !== id))
    },
    [],
  )

  const getEntry = useCallback(
    (id: string) => entries.find((e) => e.id === id),
    [entries],
  )

  const searchEntries = useCallback(
    (query: string) => {
      if (!query.trim()) return entries
      const q = query.toLowerCase()
      return entries.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.username.toLowerCase().includes(q) ||
          e.url.toLowerCase().includes(q),
      )
    },
    [entries],
  )

  return (
    <VaultContext.Provider
      value={{
        entries,
        isLoading,
        loadEntries,
        addEntry,
        updateEntry,
        deleteEntry,
        getEntry,
        searchEntries,
      }}
    >
      {children}
    </VaultContext.Provider>
  )
}

export function useVault(): VaultContextValue {
  const context = useContext(VaultContext)
  if (!context) {
    throw new Error('useVault must be used within a VaultProvider')
  }
  return context
}
