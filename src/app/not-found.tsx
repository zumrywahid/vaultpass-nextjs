import Link from 'next/link'
import { Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <Shield className="size-16 text-muted-foreground/40" />
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">404</h1>
        <p className="text-muted-foreground text-lg">Page not found</p>
      </div>
      <Button asChild>
        <Link href="/vault">Back to Vault</Link>
      </Button>
    </div>
  )
}
