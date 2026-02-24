'use client'

import { useState, useMemo, type FormEvent } from 'react'
import Link from 'next/link'
import { Shield, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { ApiRequestError } from '@/lib/api'
import { calculateEntropy, getStrengthLevel } from '@/lib/password-generator'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

const STRENGTH_CONFIG = {
  weak: {
    label: 'Weak',
    color: 'bg-red-500',
    textColor: 'text-red-600 dark:text-red-400',
    percentage: 25,
  },
  fair: {
    label: 'Fair',
    color: 'bg-orange-500',
    textColor: 'text-orange-600 dark:text-orange-400',
    percentage: 50,
  },
  strong: {
    label: 'Strong',
    color: 'bg-green-500',
    textColor: 'text-green-600 dark:text-green-400',
    percentage: 75,
  },
  'very-strong': {
    label: 'Very Strong',
    color: 'bg-emerald-600',
    textColor: 'text-emerald-700 dark:text-emerald-400',
    percentage: 100,
  },
} as const

function analyzePassword(password: string) {
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasNumbers = /[0-9]/.test(password)
  const hasSymbols = /[^A-Za-z0-9]/.test(password)

  const entropy = calculateEntropy({
    length: password.length,
    uppercase: hasUpper,
    lowercase: hasLower,
    numbers: hasNumbers,
    symbols: hasSymbols,
  })

  return { entropy, strength: getStrengthLevel(entropy) }
}

export default function RegisterPage() {
  const { register, isLoading } = useAuth()

  const [email, setEmail] = useState('')
  const [masterPassword, setMasterPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const passwordAnalysis = useMemo(
    () => (masterPassword ? analyzePassword(masterPassword) : null),
    [masterPassword]
  )

  const strengthConfig = passwordAnalysis
    ? STRENGTH_CONFIG[passwordAnalysis.strength]
    : null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!email.trim()) {
      setError('Email is required.')
      return
    }
    if (!masterPassword) {
      setError('Master password is required.')
      return
    }
    if (masterPassword.length < 8) {
      setError('Master password must be at least 8 characters.')
      return
    }
    if (masterPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      await register(email.trim(), masterPassword)
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setError('An account with this email already exists.')
        } else if (err.status === 429) {
          setError('Too many attempts. Please wait and try again.')
        } else {
          setError(err.message)
        }
      } else {
        setError('An unexpected error occurred. Please try again.')
      }
    }
  }

  return (
    <>
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-2">
        <Shield className="size-10 text-emerald-500" />
        <h1 className="text-2xl font-bold tracking-tight">VaultPass</h1>
        <p className="text-sm text-muted-foreground">
          Create your secure vault
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create account</CardTitle>
          <CardDescription>
            Choose a strong master password. It cannot be recovered if lost.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                autoFocus
                disabled={isLoading}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="master-password">Master Password</Label>
              <div className="relative">
                <Input
                  id="master-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Choose a strong master password"
                  value={masterPassword}
                  onChange={(e) => setMasterPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={isLoading}
                  className="pr-10"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </Button>
              </div>

              {/* Password strength indicator */}
              {passwordAnalysis && strengthConfig && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={cn('font-medium', strengthConfig.textColor)}>
                      {strengthConfig.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {passwordAnalysis.entropy.toFixed(0)} bits
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        strengthConfig.color
                      )}
                      style={{ width: `${strengthConfig.percentage}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Master Password</Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Re-enter your master password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={isLoading}
                  className="pr-10"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showConfirm ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating vault...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Your master password cannot be recovered. Make sure to remember it.
        All encryption happens locally in your browser.
      </p>
    </>
  )
}
