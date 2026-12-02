import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
export const badgeVariants = cva('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3', {
  variants: { variant: {
    default: 'border-transparent bg-primary/12 text-primary dark:bg-primary/20',
    secondary: 'border-transparent bg-secondary text-secondary-foreground',
    outline: 'text-foreground',
    success: 'border-transparent bg-success/15 text-[color:var(--success)]',
    warning: 'border-transparent bg-warning/20 text-warning-foreground',
    destructive: 'border-transparent bg-destructive/12 text-destructive',
    info: 'border-transparent bg-sky-500/12 text-sky-700 dark:text-sky-300',
  } }, defaultVariants: { variant: 'default' } })
export const Badge = ({ className, variant, ...p }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) => <span className={cn(badgeVariants({ variant }), className)} {...p} />
