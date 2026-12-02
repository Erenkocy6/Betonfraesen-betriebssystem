import * as React from 'react'
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, ClipboardCheck, Download, HardHat, List, Plane, Receipt, ShieldAlert, UserRound, Wrench, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '@/core/store'
import { addDays, dfmt, firmaOf, isoOf, saveBlob, today } from '@/core/helpers'
import { ereignisse, ics, TYPEN, type Ereignis, type Typ } from '@/core/auswertung'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, PageHeader } from '@/components/ui/page'
import { cn } from '@/lib/utils'

/* Farbe + Symbol je Art: Erkennbar auch ohne Farbe */
const STIL: Record<Typ, { icon: LucideIcon; dot: string; chip: string }> = {
  einsatz: { icon: HardHat, dot: 'bg-primary', chip: 'bg-primary/12 text-primary dark:bg-primary/20' },
  besichtigung: { icon: ClipboardCheck, dot: 'bg-sky-500', chip: 'bg-sky-500/12 text-sky-700 dark:text-sky-300' },
  termin: { icon: UserRound, dot: 'bg-violet-500', chip: 'bg-violet-500/12 text-violet-700 dark:text-violet-300' },
  werkstatt: { icon: Wrench, dot: 'bg-amber-500', chip: 'bg-amber-500/15 text-amber-800 dark:text-amber-300' },
  abwesend: { icon: Plane, dot: 'bg-muted-foreground/60', chip: 'bg-muted text-muted-foreground' },
  rechnung: { icon: Receipt, dot: 'bg-rose-500', chip: 'bg-rose-500/12 text-rose-700 dark:text-rose-300' },
  frist: { icon: ShieldAlert, dot: 'bg-orange-500', chip: 'bg-orange-500/12 text-orange-700 dark:text-orange-300' },
}
const WT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const wtag = (iso: string) => ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][new Date(iso + 'T12:00:00').getDay()]
const onDay = (e: Ereignis, d: string) => e.von <= d && e.bis >= d

function Chip({ e, compact }: { e: Ereignis; compact?: boolean }) {
  const s = STIL[e.typ], I = s.icon
  const inner = <><I className="size-3 shrink-0" /><span className="truncate">{e.zeit && !compact ? e.zeit + ' ' : ''}{e.titel}</span></>
  const cls = cn('flex min-w-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium leading-4', s.chip, e.warn && 'ring-1 ring-destructive/60')
  return e.href ? <a href={e.href} className={cn(cls, 'hover:brightness-95 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40')} title={e.titel + (e.sub ? ' · ' + e.sub : '')}>{inner}</a> : <span className={cls} title={e.titel}>{inner}</span>
}

function Zeile({ e }: { e: Ereignis }) {
  const s = STIL[e.typ], I = s.icon
  const C = e.href ? 'a' : 'div'
  return <C {...(e.href ? { href: e.href } : {})} className={cn('flex items-start gap-3 rounded-lg border bg-card p-3 text-sm outline-none', e.href && 'hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/40')}>
    <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md', s.chip)}><I className="size-4" /></span>
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="flex min-w-0 items-center gap-2"><span className="truncate font-medium">{e.titel}</span>{e.warn && <span className="shrink-0 rounded bg-destructive/12 px-1.5 text-[11px] font-medium text-destructive">{e.typ === 'einsatz' ? 'Rückfrage' : 'überfällig'}</span>}</span>
      {e.sub && <span className="truncate text-muted-foreground">{e.sub}</span>}
    </span>
    <span className="shrink-0 text-right text-xs text-muted-foreground tabular">{e.zeit || (e.von !== e.bis ? 'bis ' + dfmt(e.bis).slice(0, 6) : 'ganztags')}</span>
  </C>
}

export function Kalender() {
  const { S } = useStore()
  const T = today()
  const alle = React.useMemo(() => ereignisse(S), [S])
  const [aus, setAus] = React.useState<Set<Typ>>(() => { try { return new Set(JSON.parse(localStorage.getItem('bf-kal-aus') || '[]')) } catch { return new Set() } })
  const [monat, setMonat] = React.useState(T.slice(0, 7))
  const [ansicht, setAnsicht] = React.useState<'monat' | 'liste'>(() => matchMedia('(max-width: 767px)').matches ? 'liste' : 'monat')
  const [tag, setTag] = React.useState(T)
  const E = alle.filter(e => !aus.has(e.typ))
  const toggle = (t: Typ) => { const n = new Set(aus); if (n.has(t)) n.delete(t); else n.add(t); setAus(n); try { localStorage.setItem('bf-kal-aus', JSON.stringify([...n])) } catch { /* egal */ } }
  const shift = (n: number) => { const d = new Date(monat + '-15T12:00:00'); d.setMonth(d.getMonth() + n); setMonat(isoOf(d).slice(0, 7)) }

  // Monatsraster: Montag bis Sonntag, 6 Wochen
  const first = monat + '-01', wd = (new Date(first + 'T12:00:00').getDay() + 6) % 7, start = addDays(first, -wd)
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const weeks = days.slice(35).every(d => !d.startsWith(monat)) ? days.slice(0, 35) : days
  const [y, m] = monat.split('-')
  // Liste: ab dem gewählten Monat (aktueller Monat: ab heute), 60 Tage
  const listVon = monat === T.slice(0, 7) ? T : first
  const listDays = Array.from({ length: 60 }, (_, i) => addDays(listVon, i)).filter(d => E.some(e => onDay(e, d)))
  const dayList = E.filter(e => onDay(e, tag))

  const exportIcs = () => {
    const von = addDays(T, -30), L = E.filter(e => e.bis >= von)
    if (!L.length) { toast.info('Keine Termine zum Exportieren.'); return }
    saveBlob('kalender-' + T + '.ics', new Blob([ics(L, String(firmaOf(S).name))], { type: 'text/calendar;charset=utf-8' }))
    toast.success(`${L.length} Termine exportiert`, { description: 'Datei öffnen oder im Kalender (iPhone, Android, Outlook, Google) importieren.' })
  }

  return <>
    <PageHeader title="Kalender" description="Einsätze, Besichtigungen, Termine, Abwesenheiten und alle Fristen an einem Ort."
      actions={<Button variant="outline" onClick={exportIcs}><Download />In Handy-Kalender übernehmen</Button>} />

    <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Was angezeigt wird">
      {(Object.keys(TYPEN) as Typ[]).map(t => { const s = STIL[t], I = s.icon, on = !aus.has(t), n = alle.filter(e => e.typ === t && e.bis >= T).length
        return <button key={t} onClick={() => toggle(t)} aria-pressed={on} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 cursor-pointer', on ? 'bg-card text-foreground shadow-xs' : 'border-dashed text-muted-foreground opacity-70')}>
          <span className={cn('size-2 rounded-full', on ? s.dot : 'bg-muted-foreground/40')} /><I className="size-3.5" />{TYPEN[t]}{n > 0 && <span className="text-muted-foreground tabular">{n}</span>}
        </button> })}
    </div>

    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => shift(-1)} aria-label="Vorheriger Monat"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" onClick={() => shift(1)} aria-label="Nächster Monat"><ChevronRight /></Button>
        </div>
        <h2 className="min-w-0 flex-1 truncate font-display text-lg font-semibold">{['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][+m - 1]} {y}</h2>
        <Button variant="outline" size="sm" onClick={() => { setMonat(T.slice(0, 7)); setTag(T) }}>Heute</Button>
        <div className="inline-flex rounded-lg bg-muted p-1" role="group" aria-label="Ansicht">
          <button onClick={() => setAnsicht('monat')} aria-pressed={ansicht === 'monat'} className={cn('inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium cursor-pointer', ansicht === 'monat' ? 'bg-card shadow-sm' : 'text-muted-foreground')}><CalendarDays className="size-3.5" />Monat</button>
          <button onClick={() => setAnsicht('liste')} aria-pressed={ansicht === 'liste'} className={cn('inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium cursor-pointer', ansicht === 'liste' ? 'bg-card shadow-sm' : 'text-muted-foreground')}><List className="size-3.5" />Liste</button>
        </div>
      </div>

      {ansicht === 'monat' ? <>
        <div className="grid grid-cols-7 border-b bg-muted/40 text-center text-xs font-medium text-muted-foreground">{WT.map(w => <div key={w} className="py-2">{w}</div>)}</div>
        <div className="grid grid-cols-7">
          {weeks.map((d, i) => {
            const L = E.filter(e => onDay(e, d)), out = !d.startsWith(monat), we = i % 7 >= 5
            return <div key={d} role="button" tabIndex={0} onClick={() => setTag(d)} onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setTag(d) } }} aria-label={dfmt(d) + ', ' + L.length + ' Einträge'} aria-pressed={tag === d}
              className={cn('flex min-h-16 min-w-0 flex-col gap-1 border-b border-r p-1 text-left align-top outline-none transition-colors cursor-pointer md:min-h-28 md:p-1.5 [&:nth-child(7n)]:border-r-0',
                out && 'bg-muted/30 text-muted-foreground', we && !out && 'bg-muted/15', tag === d && 'bg-accent/60 ring-2 ring-inset ring-primary/40', 'hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring')}>
              <span className={cn('flex size-6 items-center justify-center rounded-full text-xs tabular', d === T && 'bg-primary font-semibold text-primary-foreground')}>{+d.slice(8)}</span>
              <span className="hidden min-w-0 flex-col gap-0.5 md:flex">{L.slice(0, 3).map(e => <Chip key={e.id} e={e} compact />)}{L.length > 3 && <span className="px-1 text-[11px] text-muted-foreground">+{L.length - 3} weitere</span>}</span>
              <span className="flex flex-wrap gap-0.5 md:hidden">{L.slice(0, 4).map(e => <span key={e.id} className={cn('size-1.5 rounded-full', STIL[e.typ].dot)} />)}</span>
            </div>
          })}
        </div>
        <div className="border-t p-4">
          <div className="mb-3 flex items-baseline justify-between gap-2"><h3 className="font-semibold">{wtag(tag)}, {dfmt(tag)}</h3><span className="text-xs text-muted-foreground">{dayList.length} {dayList.length === 1 ? 'Eintrag' : 'Einträge'}</span></div>
          {dayList.length ? <div className="grid grid-cols-[minmax(0,1fr)] gap-2 lg:grid-cols-2">{dayList.map(e => <Zeile key={e.id} e={e} />)}</div> : <p className="text-sm text-muted-foreground">Nichts geplant.</p>}
        </div>
      </> : <div className="p-4">
        {listDays.length ? <ol className="grid grid-cols-[minmax(0,1fr)] gap-5">{listDays.map(d => <li key={d}>
          <h3 className={cn('mb-2 flex items-baseline gap-2 text-sm font-semibold', d === T && 'text-primary')}>{d === T ? 'Heute' : d === addDays(T, 1) ? 'Morgen' : wtag(d)}<span className="font-normal text-muted-foreground">{dfmt(d)}</span></h3>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2 lg:grid-cols-2">{E.filter(e => onDay(e, d)).map(e => <Zeile key={e.id + d} e={e} />)}</div>
        </li>)}</ol> : <Empty icon={CalendarPlus} title="Nichts in den nächsten 60 Tagen" text="Einsätze legst du in der Einsatzplanung an, Fristen kommen aus Fuhrpark, Maschinen und Mitarbeitern." />}
      </div>}
    </Card>
    <p className="mt-3 text-xs text-muted-foreground">Rot umrandet: Rückfrage vom Team oder überfällige Frist. Der Export enthält alle sichtbaren Einträge ab dem {dfmt(addDays(T, -30))}; einfach die Datei auf dem Handy öffnen.</p>
  </>
}
