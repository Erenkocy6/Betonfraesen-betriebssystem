import * as React from 'react'
import * as D from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
export const Dialog = D.Root
export const DialogTrigger = D.Trigger
export const DialogClose = D.Close
const Overlay = () => <D.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
export function DialogContent({ className, children, title, description, ...p }: React.ComponentProps<typeof D.Content> & { title: React.ReactNode; description?: React.ReactNode }) {
  return <D.Portal><Overlay /><D.Content className={cn('fixed left-1/2 top-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border bg-card p-6 shadow-xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95', className)} {...p}>
    <div className="grid gap-1 pr-6"><D.Title className="font-display text-lg font-semibold">{title}</D.Title>{description ? <D.Description className="text-sm text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">{String(title)}</D.Description>}</div>
    {children}
    <D.Close className="absolute right-4 top-4 rounded-sm opacity-60 transition-opacity hover:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/40 outline-none cursor-pointer"><X className="size-4" /><span className="sr-only">Schließen</span></D.Close>
  </D.Content></D.Portal>
}
/* Seitenleiste (Sheet) für Details und mobile Navigation */
export function SheetContent({ className, children, title, description, side = 'right', ...p }: React.ComponentProps<typeof D.Content> & { title: React.ReactNode; description?: React.ReactNode; side?: 'left' | 'right' }) {
  return <D.Portal><Overlay /><D.Content className={cn('fixed inset-y-0 z-50 flex w-full max-w-md flex-col gap-4 overflow-y-auto border bg-card p-6 shadow-xl data-[state=open]:animate-in data-[state=open]:duration-300', side === 'right' ? 'right-0 data-[state=open]:slide-in-from-right' : 'left-0 data-[state=open]:slide-in-from-left', className)} {...p}>
    <div className="grid gap-1 pr-6"><D.Title className="font-display text-lg font-semibold">{title}</D.Title>{description ? <D.Description className="text-sm text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">{String(title)}</D.Description>}</div>
    {children}
    <D.Close className="absolute right-4 top-4 rounded-sm opacity-60 hover:opacity-100 outline-none cursor-pointer"><X className="size-4" /><span className="sr-only">Schließen</span></D.Close>
  </D.Content></D.Portal>
}
