import * as React from 'react'
import * as Sep from '@radix-ui/react-separator'
import * as Tip from '@radix-ui/react-tooltip'
import * as Av from '@radix-ui/react-avatar'
import * as Cb from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Separator = ({ className, orientation = 'horizontal', ...p }: React.ComponentProps<typeof Sep.Root>) => <Sep.Root orientation={orientation} className={cn('shrink-0 bg-border', orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px', className)} {...p} />
export const Skeleton = ({ className, ...p }: React.ComponentProps<'div'>) => <div className={cn('animate-pulse rounded-md bg-muted', className)} {...p} />
export const TooltipProvider = Tip.Provider
export function Tooltip({ content, children, side = 'top' }: { content: React.ReactNode; children: React.ReactNode; side?: 'top' | 'right' | 'bottom' | 'left' }) {
  return <Tip.Root delayDuration={250}><Tip.Trigger asChild>{children}</Tip.Trigger><Tip.Portal><Tip.Content side={side} sideOffset={6} className="z-50 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md animate-in fade-in-0 zoom-in-95">{content}</Tip.Content></Tip.Portal></Tip.Root>
}
export function Avatar({ name, className }: { name: string; className?: string }) {
  const ini = String(name || '?').replace(/\(.*\)/, '').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
  return <Av.Root className={cn('relative flex size-8 shrink-0 overflow-hidden rounded-full', className)}><Av.Fallback className="flex size-full items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">{ini || '?'}</Av.Fallback></Av.Root>
}
export const Checkbox = ({ className, ...p }: React.ComponentProps<typeof Cb.Root>) => (
  <Cb.Root className={cn('peer size-4 shrink-0 rounded-[4px] border border-input bg-card shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground', className)} {...p}>
    <Cb.Indicator className="flex items-center justify-center"><Check className="size-3.5" /></Cb.Indicator>
  </Cb.Root>)
export function Kbd({ children }: { children: React.ReactNode }) { return <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">{children}</kbd> }
