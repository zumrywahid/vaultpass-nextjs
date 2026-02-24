import { Shield } from 'lucide-react'

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Shield className="size-12 text-emerald-500 animate-pulse" />
      <p className="text-sm text-muted-foreground animate-pulse">Loading...</p>
    </div>
  )
}
