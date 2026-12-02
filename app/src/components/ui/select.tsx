import * as React from 'react'
import * as S from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Opt = { value: string; label: React.ReactNode }
/* Einfache Auswahl: value/onChange wie ein natives Select, aber im einheitlichen Stil */
export function Select({ value, onChange, options, placeholder, className, id, 'aria-label': al }: { value: string; onChange: (v: string) => void; options: Opt[]; placeholder?: string; className?: string; id?: string; 'aria-label'?: string }) {
  const EMPTY = '__leer__'
  return (
    <S.Root value={value === '' ? EMPTY : value} onValueChange={v => onChange(v === EMPTY ? '' : v)}>
      <S.Trigger id={id} aria-label={al} className={cn('flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30 data-[placeholder]:text-muted-foreground [&>span]:truncate', className)}>
        <S.Value placeholder={placeholder} />
        <S.Icon asChild><ChevronDown className="size-4 opacity-50" /></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content position="popper" sideOffset={4} className="relative z-50 max-h-80 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95">
          <S.Viewport className="p-1">
            {options.map(o => (
              <S.Item key={o.value || EMPTY} value={o.value === '' ? EMPTY : o.value} className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
                <span className="absolute left-2 flex size-3.5 items-center justify-center"><S.ItemIndicator><Check className="size-4" /></S.ItemIndicator></span>
                <S.ItemText>{o.label}</S.ItemText>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  )
}
