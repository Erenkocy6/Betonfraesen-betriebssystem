import * as React from 'react'
import { AlertTriangle, CalendarClock, ChevronDown, ChevronLeft, ChevronRight, Clock, Download, FileWarning, Users } from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '@/core/store'
import { dfmt, firmaOf, isoOf, saveBlob, today, type Any } from '@/core/helpers'
import { fmtH, monthLabel, stundenImMonat } from '@/core/auswertung'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, PageHeader, Stat } from '@/components/ui/page'
import { Avatar } from '@/components/ui/misc'
import { cn } from '@/lib/utils'

const h2 = (n: number) => (Math.round(n * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function Stunden() {
  const { S } = useStore()
  const [monat, setMonat] = React.useState(today().slice(0, 7))
  const [offen, setOffen] = React.useState<string | null>(null)
  const R = React.useMemo(() => stundenImMonat(S, monat), [S, monat])
  const shift = (n: number) => { const d = new Date(monat + '-15T12:00:00'); d.setMonth(d.getMonth() + n); setMonat(isoOf(d).slice(0, 7)) }
  const summe = R.personen.reduce((a: number, p: Any) => a + p.stunden, 0)
  const fehlen = R.personen.reduce((a: number, p: Any) => a + p.fehlen.length, 0)
  const aktiv = R.personen.filter((p: Any) => p.stunden || p.fehlen.length || p.abw)

  const csv = () => {
    if (!R.zeilen.length) { toast.info('In diesem Monat gibt es noch keine Stunden.'); return }
    const q = (s: unknown) => '"' + String(s ?? '').replace(/"/g, '""') + '"'
    const L = [['Mitarbeiter', 'Datum', 'Baustelle', 'Stunden', 'Rapport-Status'].map(q).join(';')]
    R.personen.forEach((p: Any) => {
      p.zeilen.forEach((z: Any) => L.push([q(p.name), q(dfmt(z.datum)), q(z.baustelle), h2(z.stunden), q(z.status)].join(';')))
      if (p.zeilen.length) L.push([q(p.name + ' gesamt'), '', '', h2(p.stunden), ''].join(';'))
    })
    L.push([q('Summe ' + monthLabel(monat, true)), '', '', h2(summe), ''].join(';'))
    saveBlob(`stunden-${monat}-${String(firmaOf(S).name).replace(/\W+/g, '-').toLowerCase()}.csv`, new Blob(['﻿' + L.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    toast.success('Stundenliste gespeichert', { description: 'Öffnet sich in Excel. Für das Lohnbüro oder den Steuerberater.' })
  }

  return <>
    <PageHeader title="Stunden" description="Arbeitsstunden je Mitarbeiter aus den Tagesrapporten der Baustellen. Fehlende Rapporte siehst du sofort."
      actions={<Button onClick={csv}><Download />Für Lohnbüro exportieren</Button>} />

    <div className="mb-4 flex items-center gap-2">
      <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Vorheriger Monat"><ChevronLeft /></Button>
      <div className="min-w-40 text-center font-display text-lg font-semibold">{monthLabel(monat, true)}</div>
      <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Nächster Monat" disabled={monat >= today().slice(0, 7)}><ChevronRight /></Button>
    </div>

    <div className="grid gap-4 sm:grid-cols-3">
      <Stat label="Stunden gesamt" value={fmtH(summe)} icon={Clock} hint={`${R.zeilen.length} ${R.zeilen.length === 1 ? 'Eintrag' : 'Einträge'} aus Tagesrapporten`} />
      <Stat label="Im Einsatz" value={aktiv.filter((p: Any) => p.stunden).length} icon={Users} hint={`von ${R.personen.length} Mitarbeitern`} />
      <Stat label="Fehlende Rapporte" value={fehlen} icon={FileWarning} tone={fehlen ? 'warning' : 'success'} hint={fehlen ? 'Tage, an denen jemand eingeplant war, aber kein Rapport kam' : 'Alles vollständig'} />
    </div>

    <Card className="mt-6">
      <CardHeader><CardTitle>Je Mitarbeiter</CardTitle><CardDescription>{R.tage} Werktage im Monat. Antippen für die einzelnen Tage.</CardDescription></CardHeader>
      <CardContent className="grid gap-2">
        {!R.personen.length ? <Empty icon={Users} title="Noch keine Mitarbeiter" /> : R.personen.map((p: Any) => {
          const open = offen === p.id
          return <div key={p.id} className="rounded-lg border">
            <button onClick={() => setOffen(open ? null : p.id)} aria-expanded={open} className="flex w-full items-center gap-3 p-3 text-left outline-none hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/40 cursor-pointer rounded-lg">
              <Avatar name={p.name} />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate font-medium">{p.name}</span>
                <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground"><span>{p.tage} {p.tage === 1 ? 'Tag' : 'Tage'} mit Rapport</span>{p.abw > 0 && <span>{p.abw} Tage abwesend</span>}{p.tage > 0 && <span>Ø {fmtH(p.stunden / p.tage)} pro Tag</span>}</span>
              </span>
              {p.fehlen.length > 0 && <Badge variant="warning" className="hidden sm:inline-flex"><AlertTriangle />{p.fehlen.length} fehlt</Badge>}
              <span className="w-20 text-right font-semibold tabular">{fmtH(p.stunden)}</span>
              <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
            </button>
            {open && <div className="border-t p-3">
              {p.fehlen.length > 0 && <div className="mb-3 flex items-start gap-2 rounded-md bg-warning/15 p-2.5 text-sm"><CalendarClock className="mt-0.5 size-4 shrink-0 text-warning-foreground" /><span>Eingeplant, aber kein Rapport: {p.fehlen.map(dfmt).join(', ')}. Der Truppleiter kann ihn in der Mitarbeiter-App nachtragen.</span></div>}
              {p.zeilen.length ? <ul className="divide-y text-sm">{p.zeilen.map((z: Any, i: number) => <li key={z.rid + i} className="flex items-center gap-3 py-2">
                <span className="w-24 shrink-0 tabular text-muted-foreground">{dfmt(z.datum)}</span>
                <a href={'#/baustelle/' + encodeURIComponent(z.bid)} className="min-w-0 flex-1 truncate hover:text-primary">{z.baustelle}</a>
                {z.status && z.status !== 'geprüft' && <Badge variant="secondary" className="hidden sm:inline-flex">{z.status}</Badge>}
                <span className="w-16 text-right tabular">{fmtH(z.stunden)}</span>
              </li>)}</ul> : <p className="text-sm text-muted-foreground">Keine Stunden in diesem Monat.</p>}
            </div>}
          </div>
        })}
      </CardContent>
    </Card>
    <p className="mt-3 text-xs text-muted-foreground">Die Stunden stammen aus den Tagesrapporten: Der Truppleiter trägt sie für das ganze Team ein, sie gelten für jede eingetragene Person. Korrekturen im Projekt-Ordner am Rapport.</p>
  </>
}
