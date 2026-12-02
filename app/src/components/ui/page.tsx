import * as React from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/* Einheitlicher Seitenkopf: Titel, kurzer Satz, was man hier tut, rechts die Hauptaktion */
export function PageHeader({ title, description, actions }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }) {
  return <div className="flex flex-col gap-3 pb-6 sm:flex-row sm:items-end sm:justify-between">
    <div className="grid gap-1"><h1 className="text-2xl font-semibold sm:text-[1.7rem]">{title}</h1>{description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}</div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
}
/* Leerer Zustand mit klarer nächster Handlung */
export function Empty({ icon: Icon, title, text, action, className }: { icon: LucideIcon; title: string; text?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center', className)}>
    <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary"><Icon className="size-5" /></div>
    <p className="font-medium">{title}</p>{text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}{action && <div className="mt-2">{action}</div>}
  </div>
}
/* Kennzahl-Kachel */
export function Stat({ label, value, hint, icon: Icon, tone = 'default', onClick }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon: LucideIcon; tone?: 'default' | 'warning' | 'destructive' | 'success'; onClick?: () => void }) {
  const t = { default: 'text-primary bg-primary/10', warning: 'text-warning-foreground bg-warning/25', destructive: 'text-destructive bg-destructive/10', success: 'text-[color:var(--success)] bg-success/15' }[tone]
  const C = onClick ? 'button' : 'div'
  return <C onClick={onClick} className={cn('flex flex-col gap-3 rounded-xl border bg-card p-4 text-left shadow-xs transition-colors', onClick && 'cursor-pointer hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/40 outline-none')}>
    <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className={cn('flex size-8 items-center justify-center rounded-lg', t)}><Icon className="size-4" /></span></div>
    <div className="font-display text-2xl font-semibold tabular">{value}</div>{hint && <div className="text-xs text-muted-foreground">{hint}</div>}
  </C>
}
