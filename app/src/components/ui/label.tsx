import * as React from 'react'
import * as L from '@radix-ui/react-label'
import { cn } from '@/lib/utils'
export const Label = ({ className, ...p }: React.ComponentProps<typeof L.Root>) => <L.Root className={cn('text-sm font-medium leading-none select-none', className)} {...p} />
export function Field({ label, hint, error, htmlFor, children, className }: { label: React.ReactNode; hint?: React.ReactNode; error?: React.ReactNode; htmlFor?: string; children: React.ReactNode; className?: string }) {
  return <div className={cn('grid gap-1.5', className)}><Label htmlFor={htmlFor}>{label}</Label>{children}{error ? <p className="text-xs text-destructive" role="alert">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}</div>
}
