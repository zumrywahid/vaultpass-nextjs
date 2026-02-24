'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Shield,
  Search,
  Plus,
  Copy,
  Star,
  ExternalLink,
  Pencil,
  Trash2,
  ArrowUpDown,
} from 'lucide-react'
import { toast } from 'sonner'
import type { VaultEntry } from '@/types'
import { useVault } from '@/contexts/vault-context'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type SortMode = 'name-asc' | 'name-desc' | 'date-desc' | 'date-asc'

const SORT_LABELS: Record<SortMode, string> = {
  'name-asc': 'Name A\u2013Z',
  'name-desc': 'Name Z\u2013A',
  'date-desc': 'Newest first',
  'date-asc': 'Oldest first',
}

const CATEGORY_COLORS: Record<string, string> = {
  login: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  'credit-card': 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  'secure-note': 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
  identity: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  other: 'bg-gray-500/10 text-gray-700 dark:text-gray-400',
}

function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category.toLowerCase()] ?? CATEGORY_COLORS.other
}

function sortEntries(entries: VaultEntry[], mode: SortMode): VaultEntry[] {
  const sorted = [...entries]
  switch (mode) {
    case 'name-asc':
      return sorted.sort((a, b) => a.title.localeCompare(b.title))
    case 'name-desc':
      return sorted.sort((a, b) => b.title.localeCompare(a.title))
    case 'date-desc':
      return sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    case 'date-asc':
      return sorted.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
  }
}

export default function VaultPage() {
  const router = useRouter()
  const { entries, isLoading, loadEntries, updateEntry, deleteEntry } =
    useVault()
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState<SortMode>('name-asc')
  const [deleteTarget, setDeleteTarget] = useState<VaultEntry | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    loadEntries().catch(() => toast.error('Failed to load vault entries'))
  }, [loadEntries])

  const filtered = useMemo(() => {
    let list = entries
    if (query.trim()) {
      const q = query.toLowerCase()
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.username.toLowerCase().includes(q) ||
          e.url.toLowerCase().includes(q),
      )
    }
    const favorites = sortEntries(
      list.filter((e) => e.favorite),
      sortMode,
    )
    const rest = sortEntries(
      list.filter((e) => !e.favorite),
      sortMode,
    )
    return [...favorites, ...rest]
  }, [entries, query, sortMode])

  const handleCopyPassword = async (entry: VaultEntry) => {
    try {
      await copyToClipboard(entry.password)
      toast.success('Password copied', {
        description: 'Clipboard will be cleared in 30 seconds',
      })
    } catch {
      toast.error('Failed to copy password')
    }
  }

  const handleCopyUsername = async (entry: VaultEntry) => {
    try {
      await copyToClipboard(entry.username, 0)
      toast.success('Username copied')
    } catch {
      toast.error('Failed to copy username')
    }
  }

  const handleToggleFavorite = async (entry: VaultEntry) => {
    try {
      await updateEntry(entry.id, { favorite: !entry.favorite })
    } catch {
      toast.error('Failed to update entry')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deleteEntry(deleteTarget.id)
      toast.success('Entry deleted')
      setDeleteTarget(null)
    } catch {
      toast.error('Failed to delete entry')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vault</h1>
          <p className="text-muted-foreground">
            Your encrypted passwords and credentials
          </p>
        </div>
        <Button asChild>
          <Link href="/vault/new">
            <Plus className="size-4" />
            Add Entry
          </Link>
        </Button>
      </div>

      {/* Search and Sort */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search vault..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Sort entries">
              <ArrowUpDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {(Object.entries(SORT_LABELS) as [SortMode, string][]).map(
              ([mode, label]) => (
                <DropdownMenuItem
                  key={mode}
                  onClick={() => setSortMode(mode)}
                  className={cn(sortMode === mode && 'font-semibold')}
                >
                  {label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <Shield className="size-12 text-muted-foreground/40 mb-4" />
          {query ? (
            <>
              <h2 className="text-lg font-medium">No results found</h2>
              <p className="text-sm text-muted-foreground mt-1">
                No entries match &ldquo;{query}&rdquo;. Try a different search.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-medium">Your vault is empty</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Add your first password to get started.
              </p>
              <Button asChild className="mt-4">
                <Link href="/vault/new">
                  <Plus className="size-4" />
                  Add Entry
                </Link>
              </Button>
            </>
          )}
        </div>
      )}

      {/* Entry grid */}
      {!isLoading && filtered.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((entry) => (
            <Card
              key={entry.id}
              className="group cursor-pointer transition-colors hover:bg-accent/50"
              onClick={() => router.push(`/vault/${entry.id}`)}
            >
              <CardContent className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold truncate">{entry.title}</h3>
                      {entry.category && (
                        <Badge
                          variant="ghost"
                          className={cn(
                            'text-[10px] px-1.5 py-0',
                            getCategoryColor(entry.category),
                          )}
                        >
                          {entry.category}
                        </Badge>
                      )}
                    </div>
                    {entry.username && (
                      <p className="text-sm text-muted-foreground truncate">
                        {entry.username}
                      </p>
                    )}
                    {entry.url && (
                      <p className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                        <ExternalLink className="size-3 shrink-0" />
                        {entry.url.replace(/^https?:\/\//, '')}
                      </p>
                    )}
                  </div>

                  {/* Quick actions */}
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleToggleFavorite(entry)}
                          aria-label={
                            entry.favorite
                              ? 'Remove from favorites'
                              : 'Add to favorites'
                          }
                        >
                          <Star
                            className={cn(
                              'size-3.5',
                              entry.favorite
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-muted-foreground',
                            )}
                          />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {entry.favorite ? 'Unfavorite' : 'Favorite'}
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleCopyUsername(entry)}
                          aria-label="Copy username"
                        >
                          <Copy className="size-3.5 text-muted-foreground" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Copy username</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleCopyPassword(entry)}
                          aria-label="Copy password"
                        >
                          <Shield className="size-3.5 text-muted-foreground" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Copy password</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => router.push(`/vault/${entry.id}`)}
                          aria-label="Edit"
                        >
                          <Pencil className="size-3.5 text-muted-foreground" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Edit</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setDeleteTarget(entry)}
                          aria-label="Delete"
                        >
                          <Trash2 className="size-3.5 text-muted-foreground" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete entry</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.title}
              &rdquo;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
