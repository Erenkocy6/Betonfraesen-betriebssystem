import * as React from 'react'
import { Command } from 'cmdk'
import * as D from '@radix-ui/react-dialog'
import { Menu as MenuIcon, Search, Moon, Sun, LogOut, ExternalLink, Cloud, CloudOff, Loader2, Check, AlertTriangle, Scale, ShieldCheck, LayoutGrid, ChevronsUpDown } from 'lucide-react'
import { NAV, ALL, type NavItem } from '@/core/nav'
import { go, classic, useRoute } from '@/core/router'
import { useStore, logout } from '@/core/store'
import { allowedFor, kName, firmaOf } from '@/core/helpers'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Avatar, Kbd, Tooltip } from './ui/misc'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from './ui/dropdown'

export function useRolle() {
  const { S, session } = useStore()
  if (session.on) return session.rolle || 'Geschäftsführung'
  return ((S.users || [])[0] || {}).rolle || 'Geschäftsführung'
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  const Icon = item.icon
  const cls = cn('group flex h-9 items-center gap-3 rounded-md px-2.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
    active ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground')
  const inner = <><Icon className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} /><span className="truncate">{item.label}</span>
    {!item.native && <ExternalLink className="ml-auto size-3 opacity-0 transition-opacity group-hover:opacity-60" aria-label="öffnet die klassische Ansicht" />}</>
  return item.native
    ? <a href={'#/' + item.key} onClick={onNavigate} className={cls} aria-current={active ? 'page' : undefined}>{inner}</a>
    : <a href={classic(item.key)} className={cls} title={item.desc + ' (klassische Ansicht)'}>{inner}</a>
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { page } = useRoute()
  const rolle = useRolle()
  const { S } = useStore()
  const F = firmaOf(S)
  const cur = page === 'vorgang' ? 'vorgaenge' : page
  return <div className="flex h-full flex-col">
    <a href="#/uebersicht" onClick={onNavigate} className="flex h-14 items-center gap-2.5 px-4 outline-none">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"><LayoutGrid className="size-4" /></span>
      <span className="grid leading-tight"><span className="font-display text-sm font-semibold">{String(F.name).replace(/ GmbH.*/, '')}</span><span className="text-[11px] text-muted-foreground">Betriebssystem</span></span>
    </a>
    <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Hauptmenü">
      {NAV.map(g => {
        const items = g.items.filter(i => allowedFor(rolle, i.key))
        if (!items.length) return null
        return <div key={g.group} className="mt-4 first:mt-1">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">{g.group}</div>
          <div className="grid gap-0.5">{items.map(i => <NavLink key={i.key} item={i} active={cur === i.key} onNavigate={onNavigate} />)}</div>
        </div>
      })}
    </nav>
    <div className="border-t border-sidebar-border p-3 text-[11px] text-muted-foreground">
      <a className="hover:text-foreground" href="/impressum">Impressum</a> · <a className="hover:text-foreground" href="/datenschutz">Datenschutz</a> · <a className="hover:text-foreground" href={classic()}>Klassische Ansicht</a>
    </div>
  </div>
}

function SyncIndicator() {
  const { sync, session } = useStore()
  if (!session.on) return <Tooltip content="Ohne Server: Daten bleiben nur in diesem Browser."><span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"><CloudOff className="size-4" />Nur lokal</span></Tooltip>
  const map = {
    idle: [Cloud, 'Bereit', 'text-muted-foreground'], loading: [Loader2, 'Lädt …', 'text-muted-foreground animate-spin-icon'], saving: [Loader2, 'Speichert …', 'text-muted-foreground animate-spin-icon'],
    saved: [Check, 'Gespeichert', 'text-[color:var(--success)]'], merged: [Check, 'Zusammengeführt', 'text-[color:var(--success)]'], offline: [CloudOff, 'Offline – speichert im Browser', 'text-warning-foreground'], error: [AlertTriangle, 'Fehler beim Speichern', 'text-destructive'],
  } as const
  const [Icon, text, cls] = map[sync.status]
  const zeit = sync.at ? ' um ' + new Date(sync.at).toTimeString().slice(0, 5) : ''
  return <Tooltip content={sync.msg || text + zeit}><span role="status" className={cn('flex items-center gap-1.5 text-xs', cls.replace(' animate-spin-icon', ''))}><Icon className={cn('size-4', cls.includes('animate-spin-icon') && 'animate-spin')} /><span className="hidden sm:inline">{text}</span></span></Tooltip>
}

function useTheme() {
  const [dark, setDark] = React.useState(() => document.documentElement.classList.contains('dark'))
  const toggle = () => { const d = !dark; setDark(d); document.documentElement.classList.toggle('dark', d); try { localStorage.setItem('bf-theme', d ? 'dark' : 'light') } catch { /* egal */ } }
  return { dark, toggle }
}

function UserMenu() {
  const { session, S } = useStore()
  const rolle = useRolle()
  const name = session.user || ((S.users || [])[0] || {}).name || 'Büro'
  return <Menu>
    <MenuTrigger asChild><button className="flex items-center gap-2 rounded-md p-1 pr-2 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40 cursor-pointer">
      <Avatar name={name} /><span className="hidden leading-tight md:grid"><span className="text-sm font-medium">{name}</span><span className="text-[11px] text-muted-foreground">{rolle}</span></span><ChevronsUpDown className="hidden size-3.5 text-muted-foreground md:block" />
    </button></MenuTrigger>
    <MenuContent className="w-60">
      <MenuLabel>Angemeldet als {name}</MenuLabel>
      <MenuSeparator />
      <MenuItem onSelect={() => { location.href = classic() }}><ExternalLink />Klassische Ansicht</MenuItem>
      <MenuItem onSelect={() => { location.href = '/impressum' }}><Scale />Impressum</MenuItem>
      <MenuItem onSelect={() => { location.href = '/datenschutz' }}><ShieldCheck />Datenschutz</MenuItem>
      {session.on && session.user && <><MenuSeparator /><MenuItem onSelect={() => logout()} className="text-destructive data-[highlighted]:text-destructive"><LogOut className="!text-destructive" />Abmelden</MenuItem></>}
    </MenuContent>
  </Menu>
}

/* Schnellsuche über Seiten, Vorgänge, Kunden und Mitarbeiter (⌘K / Strg+K) */
function CommandMenu({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  const { S } = useStore()
  const rolle = useRolle()
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(!open) } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [open, setOpen])
  const run = (f: () => void) => { setOpen(false); f() }
  const item = 'flex cursor-default select-none items-center gap-3 rounded-md px-3 py-2 text-sm outline-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground'
  return <D.Root open={open} onOpenChange={setOpen}>
    <D.Portal><D.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
      <D.Content className="fixed left-1/2 top-[14vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-popover shadow-2xl animate-in fade-in-0 zoom-in-95" aria-describedby={undefined}>
        <D.Title className="sr-only">Suchen</D.Title>
        <Command label="Suchen" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
          <div className="flex items-center gap-2 border-b px-3"><Search className="size-4 text-muted-foreground" /><Command.Input autoFocus placeholder="Seite, Kunde, Vorgang oder Mitarbeiter suchen …" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" /></div>
          <Command.List className="max-h-[60vh] overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-sm text-muted-foreground">Nichts gefunden.</Command.Empty>
            <Command.Group heading="Seiten">
              {ALL.filter(i => allowedFor(rolle, i.key)).map(i => <Command.Item key={i.key} value={'seite ' + i.label + ' ' + i.desc} className={item} onSelect={() => run(() => i.native ? go(i.key) : (location.href = classic(i.key)))}><i.icon />{i.label}<span className="ml-auto text-xs text-muted-foreground">{i.native ? i.desc : 'klassisch'}</span></Command.Item>)}
            </Command.Group>
            {allowedFor(rolle, 'vorgaenge') && (S.vorgaenge || []).length > 0 && <Command.Group heading="Vorgänge">
              {(S.vorgaenge || []).slice(-60).reverse().map((v: any) => <Command.Item key={v.id} value={'vorgang ' + v.id + ' ' + kName(v.kunde) + ' ' + (v.titel || '')} className={item} onSelect={() => run(() => go('vorgang', v.id))}><span className="font-mono text-xs text-muted-foreground">{v.id}</span><span className="truncate">{kName(v.kunde)}{v.titel ? ' · ' + v.titel : ''}</span></Command.Item>)}
            </Command.Group>}
            {allowedFor(rolle, 'kunden') && (S.kunden || []).length > 0 && <Command.Group heading="Kunden">
              {(S.kunden || []).slice(0, 80).map((k: any) => <Command.Item key={k.id || kName(k)} value={'kunde ' + kName(k) + ' ' + (k.ort || '')} className={item} onSelect={() => run(() => go('kunden', k.id || kName(k)))}>{kName(k)}<span className="ml-auto text-xs text-muted-foreground">{k.ort}</span></Command.Item>)}
            </Command.Group>}
            {allowedFor(rolle, 'mitarbeiter') && (S.mitarbeiter || []).length > 0 && <Command.Group heading="Mitarbeiter">
              {(S.mitarbeiter || []).map((m: any) => <Command.Item key={m.id} value={'mitarbeiter ' + m.name} className={item} onSelect={() => run(() => go('mitarbeiter', m.id))}>{m.name}<span className="ml-auto text-xs text-muted-foreground">{(m.skills || []).slice(0, 2).join(', ')}</span></Command.Item>)}
            </Command.Group>}
          </Command.List>
        </Command>
      </D.Content></D.Portal>
  </D.Root>
}

export function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const [mobile, setMobile] = React.useState(false)
  const [cmd, setCmd] = React.useState(false)
  const { dark, toggle } = useTheme()
  return <div className="flex min-h-dvh">
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block"><Sidebar /></aside>
    <D.Root open={mobile} onOpenChange={setMobile}>
      <D.Portal><D.Overlay className="fixed inset-0 z-50 bg-black/40 lg:hidden" /><D.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-72 border-r bg-sidebar shadow-xl data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden"><D.Title className="sr-only">Menü</D.Title><Sidebar onNavigate={() => setMobile(false)} /></D.Content></D.Portal>
    </D.Root>
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-5">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobile(true)} aria-label="Menü öffnen"><MenuIcon /></Button>
        <span className="hidden truncate text-sm font-medium sm:block lg:hidden">{title}</span>
        <button onClick={() => setCmd(true)} className="flex h-9 min-w-0 flex-1 max-w-72 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground shadow-xs outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/40 cursor-pointer lg:ml-0">
          <Search className="size-4" /><span className="flex-1 text-left">Suchen …</span><span className="hidden sm:flex"><Kbd>⌘</Kbd><Kbd>K</Kbd></span>
        </button>
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <SyncIndicator />
          <Tooltip content={dark ? 'Helle Ansicht' : 'Dunkle Ansicht'}><Button variant="ghost" size="icon" onClick={toggle} aria-label="Hell oder dunkel umschalten">{dark ? <Sun /> : <Moon />}</Button></Tooltip>
          <UserMenu />
        </div>
      </header>
      <main id="inhalt" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
    <CommandMenu open={cmd} setOpen={setCmd} />
  </div>
}
