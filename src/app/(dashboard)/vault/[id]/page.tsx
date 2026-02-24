'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Copy,
  Pencil,
  Trash2,
  ExternalLink,
  RefreshCw,
  Save,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useVault } from '@/contexts/vault-context'
import { copyToClipboard } from '@/lib/clipboard'
import {
  generatePassword,
  calculateEntropy,
} from '@/lib/password-generator'
import { PasswordStrengthBar } from '@/components/password-strength-bar'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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

const CATEGORIES = [
  { value: 'login', label: 'Login' },
  { value: 'credit-card', label: 'Credit Card' },
  { value: 'secure-note', label: 'Secure Note' },
  { value: 'identity', label: 'Identity' },
  { value: 'other', label: 'Other' },
]

const CATEGORY_COLORS: Record<string, string> = {
  login: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  'credit-card': 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  'secure-note': 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
  identity: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  other: 'bg-gray-500/10 text-gray-700 dark:text-gray-400',
}

export default function VaultDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const { entries, isLoading, loadEntries, updateEntry, deleteEntry } =
    useVault()

  const [editing, setEditing] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Edit form state
  const [title, setTitle] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [url, setUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [category, setCategory] = useState('')
  const [favorite, setFavorite] = useState(false)

  const entry = entries.find((e) => e.id === id)

  useEffect(() => {
    if (entries.length === 0) {
      loadEntries().catch(() => toast.error('Failed to load vault'))
    }
  }, [entries.length, loadEntries])

  // Populate form when entry loads
  useEffect(() => {
    if (entry) {
      setTitle(entry.title)
      setUsername(entry.username)
      setPassword(entry.password)
      setUrl(entry.url)
      setNotes(entry.notes)
      setCategory(entry.category)
      setFavorite(entry.favorite)
    }
  }, [entry])

  const handleCopy = async (text: string, label: string, clearAfterMs?: number) => {
    try {
      await copyToClipboard(text, clearAfterMs)
      const msg =
        label === 'Password'
          ? 'Password copied (clipboard clears in 30s)'
          : `${label} copied`
      toast.success(msg)
    } catch {
      toast.error(`Failed to copy ${label.toLowerCase()}`)
    }
  }

  const handleGeneratePassword = () => {
    const result = generatePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    })
    setPassword(result.password)
  }

  const handleStartEditing = () => {
    if (!entry) return
    setTitle(entry.title)
    setUsername(entry.username)
    setPassword(entry.password)
    setUrl(entry.url)
    setNotes(entry.notes)
    setCategory(entry.category)
    setFavorite(entry.favorite)
    setEditing(true)
  }

  const handleCancelEdit = () => {
    if (!entry) return
    setTitle(entry.title)
    setUsername(entry.username)
    setPassword(entry.password)
    setUrl(entry.url)
    setNotes(entry.notes)
    setCategory(entry.category)
    setFavorite(entry.favorite)
    setEditing(false)
  }

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('Title is required')
      return
    }
    setIsSaving(true)
    try {
      await updateEntry(id, {
        title: title.trim(),
        username: username.trim(),
        password,
        url: url.trim(),
        notes: notes.trim(),
        category,
        favorite,
      })
      toast.success('Entry updated')
      setEditing(false)
    } catch {
      toast.error('Failed to update entry')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deleteEntry(id)
      toast.success('Entry deleted')
      router.push('/vault')
    } catch {
      toast.error('Failed to delete entry')
    } finally {
      setIsDeleting(false)
    }
  }

  // Loading state
  if (isLoading && !entry) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Card>
          <CardContent className="space-y-4">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-5 w-2/3" />
          </CardContent>
        </Card>
      </div>
    )
  }

  // Not found
  if (!isLoading && !entry) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.push('/vault')}>
          <ArrowLeft className="size-4" />
          Back to Vault
        </Button>
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
          <h2 className="text-lg font-medium">Entry not found</h2>
          <p className="text-sm text-muted-foreground mt-1">
            This vault entry does not exist or has been deleted.
          </p>
        </div>
      </div>
    )
  }

  const passwordEntropy = calculateEntropy({
    length: password.length,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    numbers: /[0-9]/.test(password),
    symbols: /[^A-Za-z0-9]/.test(password),
  })

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-4">
        <Button variant="ghost" onClick={() => router.push('/vault')}>
          <ArrowLeft className="size-4" />
          Back to Vault
        </Button>
        <div className="flex gap-2">
          {!editing ? (
            <>
              <Button variant="outline" onClick={handleStartEditing}>
                <Pencil className="size-4" />
                Edit
              </Button>
              <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="size-4" />
                Delete
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={handleCancelEdit}
                disabled={isSaving}
              >
                <X className="size-4" />
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                <Save className="size-4" />
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            {editing ? (
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Entry title"
                className="text-lg font-semibold"
              />
            ) : (
              <>
                <span>{entry!.title}</span>
                {entry!.category && (
                  <Badge
                    variant="ghost"
                    className={cn(
                      'text-xs',
                      CATEGORY_COLORS[entry!.category.toLowerCase()] ??
                        CATEGORY_COLORS.other,
                    )}
                  >
                    {entry!.category}
                  </Badge>
                )}
              </>
            )}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Username */}
          <FieldRow label="Username" editing={editing}>
            {editing ? (
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username or email"
              />
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm truncate">
                  {entry!.username || '\u2014'}
                </span>
                {entry!.username && (
                  <CopyButton
                    onClick={() =>
                      handleCopy(entry!.username, 'Username', 0)
                    }
                    label="Copy username"
                  />
                )}
              </div>
            )}
          </FieldRow>

          {/* Password */}
          <FieldRow label="Password" editing={editing}>
            {editing ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="pr-10 font-mono"
                    />
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                      onClick={() => setShowPassword((p) => !p)}
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </Button>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleGeneratePassword}
                        type="button"
                        aria-label="Generate password"
                      >
                        <RefreshCw className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Generate password</TooltipContent>
                  </Tooltip>
                </div>
                {password && (
                  <PasswordStrengthBar entropy={passwordEntropy} />
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-mono truncate">
                  {showPassword
                    ? entry!.password
                    : '\u2022'.repeat(
                        Math.min(entry!.password.length, 24),
                      )}
                </span>
                <div className="flex gap-1 shrink-0">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {showPassword ? 'Hide' : 'Reveal'}
                    </TooltipContent>
                  </Tooltip>
                  <CopyButton
                    onClick={() =>
                      handleCopy(entry!.password, 'Password')
                    }
                    label="Copy password"
                  />
                </div>
              </div>
            )}
          </FieldRow>

          {/* URL */}
          <FieldRow label="URL" editing={editing}>
            {editing ? (
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                type="url"
              />
            ) : (
              <div className="flex items-center justify-between gap-2">
                {entry!.url ? (
                  <a
                    href={entry!.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline truncate flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {entry!.url.replace(/^https?:\/\//, '')}
                    <ExternalLink className="size-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {'\u2014'}
                  </span>
                )}
                {entry!.url && (
                  <CopyButton
                    onClick={() => handleCopy(entry!.url, 'URL', 0)}
                    label="Copy URL"
                  />
                )}
              </div>
            )}
          </FieldRow>

          {/* Category */}
          <FieldRow label="Category" editing={editing}>
            {editing ? (
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span className="text-sm">
                {CATEGORIES.find((c) => c.value === entry!.category)
                  ?.label || entry!.category || '\u2014'}
              </span>
            )}
          </FieldRow>

          {/* Notes */}
          <FieldRow label="Notes" editing={editing}>
            {editing ? (
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes..."
                rows={4}
              />
            ) : (
              <p className="text-sm whitespace-pre-wrap">
                {entry!.notes || '\u2014'}
              </p>
            )}
          </FieldRow>

          {/* Metadata */}
          {!editing && (
            <div className="flex gap-6 pt-2 text-xs text-muted-foreground border-t">
              <span>
                Created{' '}
                {new Date(entry!.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
              <span>
                Modified{' '}
                {new Date(entry!.updatedAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete entry</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{entry?.title}&rdquo;?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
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

function FieldRow({
  label,
  children,
}: {
  label: string
  editing?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground uppercase tracking-wider">
        {label}
      </Label>
      {children}
    </div>
  )
}

function CopyButton({
  onClick,
  label,
}: {
  onClick: () => void
  label: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onClick}
          aria-label={label}
        >
          <Copy className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
