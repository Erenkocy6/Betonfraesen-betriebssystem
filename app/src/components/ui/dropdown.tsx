import * as React from 'react'
import * as M from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'
export const Menu = M.Root
export const MenuTrigger = M.Trigger
export const MenuContent = ({ className, align = 'end', ...p }: React.ComponentProps<typeof M.Content>) => <M.Portal><M.Content align={align} sideOffset={6} className={cn('z-50 min-w-48 overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95', className)} {...p} /></M.Portal>
export const MenuItem = ({ className, ...p }: React.ComponentProps<typeof M.Item>) => <M.Item className={cn('relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:opacity-50 [&_svg]:size-4 [&_svg]:text-muted-foreground', className)} {...p} />
export const MenuLabel = ({ className, ...p }: React.ComponentProps<typeof M.Label>) => <M.Label className={cn('px-2 py-1.5 text-xs font-medium text-muted-foreground', className)} {...p} />
export const MenuSeparator = () => <M.Separator className="-mx-1 my-1 h-px bg-border" />
