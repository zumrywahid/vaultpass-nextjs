'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Shield, KeyRound, Settings, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { ThemeToggle } from '@/components/theme-toggle'

const navItems = [
  { href: '/vault', label: 'Vault', icon: Shield },
  { href: '/generator', label: 'Generator', icon: KeyRound },
  { href: '/settings', label: 'Settings', icon: Settings },
]

const pageTitles: Record<string, string> = {
  '/vault': 'Vault',
  '/generator': 'Password Generator',
  '/settings': 'Settings',
}

function getPageTitle(pathname: string): string {
  for (const [path, title] of Object.entries(pageTitles)) {
    if (pathname.startsWith(path)) return title
  }
  return 'VaultPass'
}

export function Header() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const pageTitle = getPageTitle(pathname)

  const userEmail = user?.email ?? ''
  const userInitial = userEmail.charAt(0).toUpperCase() || 'U'

  return (
    <>
      {/* Mobile header */}
      <header className="flex lg:hidden items-center gap-3 h-14 px-4 border-b border-border bg-background sticky top-0 z-40">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
        <div className="flex items-center gap-2">
          <Shield className="size-5 text-emerald-500" />
          <span className="font-semibold">{pageTitle}</span>
        </div>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      {/* Mobile sheet navigation */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="px-4 pt-4 pb-0">
            <div className="flex items-center gap-2">
              <Shield className="size-6 text-emerald-500" />
              <SheetTitle className="text-lg font-semibold tracking-tight">VaultPass</SheetTitle>
            </div>
            <SheetDescription className="sr-only">Navigation menu</SheetDescription>
          </SheetHeader>

          <Separator className="my-2" />

          <nav className="flex flex-col gap-1 px-2 py-2">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <item.icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>

          <div className="mt-auto px-2 pb-4 space-y-2">
            <Separator />
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {userInitial}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium">{userEmail}</p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Sign out"
                onClick={logout}
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop page title bar */}
      <header className="hidden lg:flex items-center h-14 px-6 border-b border-border bg-background sticky top-0 z-40">
        <h1 className="text-lg font-semibold">{pageTitle}</h1>
      </header>
    </>
  )
}
