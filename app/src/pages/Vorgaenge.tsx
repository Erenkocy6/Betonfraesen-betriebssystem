import * as React from 'react'
import { ArrowLeft, Building, Check, ChevronRight, Pencil, FileText, Mail, MapPin, Phone, Search, User, FilePlus2, History } from 'lucide-react'
import { useStore } from '@/core/store'
import { go, classic } from '@/core/router'
import { STEPS, STEP_TONE, dfmt, eur, kName, line2, nextText, overdue, sums, taxMode, maOf, type Any } from '@/core/helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Empty, PageHeader } from '@/components/ui/page'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { cn } from '@/lib/utils'

export function StatusBadge({ v }: { v: Any }) {
  if (overdue(v)) return <Badge variant="destructive">Überfällig</Badge>
  return <Badge variant={STEP_TONE[v.status] || 'secondary'}>{STEPS[v.status] || '–'}</Badge>
}
const FILTER: Record<string, { label: string; f: (v: Any) => boolean }> = {
  alle: { label: 'Alle', f: () => true },
  anfrage: { label: 'Anfragen', f: v => v.status <= 2 },
  angebot: { label: 'Angebote', f: v => v.status === 3 },
  auftrag: { label: 'In Arbeit', f: v => v.status >= 4 && v.status <= 6 },
  rechnung: { label: 'Offene Rechnungen', f: v => v.status === 7 },
  bezahlt: { label: 'Bezahlt', f: v => v.status === 8 },
}

export function Vorgaenge({ param }: { param: string }) {
  const { S } = useStore()
  const [tab, setTab] = React.useState(FILTER[param] ? param : 'alle')
  const [q, setQ] = React.useState('')
  const all: Any[] = S.vorgaenge || []
  const ql = q.trim().toLowerCase()
  const list = all.filter(FILTER[tab].f).filter(v => !ql || [v.id, kName(v.kunde), v.objekt, v.leistung, v.kunde?.ort, ...Object.values(v.nr || {})].join(' ').toLowerCase().includes(ql))
    .slice().sort((a, b) => (b.dat?.V || '').localeCompare(a.dat?.V || ''))
  const n = (k: string) => all.filter(FILTER[k].f).length
  return <>
    <PageHeader title="Vorgänge" description="Jede Anfrage wird ein Vorgang: von der Anfrage über Angebot und Auftrag bis zur bezahlten Rechnung."
      actions={<Button asChild><a href={classic('vorgaenge', 'neu')}><FilePlus2 />Neuer Vorgang</a></Button>} />
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Tabs value={tab} onValueChange={setTab}><TabsList className="h-auto flex-wrap">{Object.entries(FILTER).map(([k, x]) => <TabsTrigger key={k} value={k}>{x.label}<span className="text-xs text-muted-foreground tabular">{n(k)}</span></TabsTrigger>)}</TabsList></Tabs>
      <div className="relative md:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Kunde, Nummer, Objekt …" value={q} onChange={e => setQ(e.target.value)} aria-label="Vorgänge durchsuchen" /></div>
    </div>
    {list.length ? <Card className="overflow-hidden"><Table>
      <THead><TR><TH className="hidden sm:table-cell">Nummer</TH><TH>Kunde</TH><TH className="hidden md:table-cell">Objekt</TH><TH>Status</TH><TH className="hidden lg:table-cell">Nächster Schritt</TH><TH className="text-right">Betrag</TH></TR></THead>
      <TBody>{list.map(v => <TR key={v.id} className="cursor-pointer" onClick={() => go('vorgang', v.id)}>
        <TD className="hidden font-mono text-xs text-muted-foreground sm:table-cell"><a href={'#/vorgang/' + encodeURIComponent(v.id)} className="outline-none focus-visible:underline" onClick={e => e.stopPropagation()}>{v.nr?.RE || v.nr?.AU || v.nr?.AN || v.id}</a></TD>
        <TD><div className="font-medium">{kName(v.kunde) || 'Ohne Kunde'}</div><div className="text-xs text-muted-foreground"><span className="font-mono sm:hidden">{v.nr?.RE || v.nr?.AU || v.nr?.AN || v.id} · </span>{v.kunde?.ort}</div></TD>
        <TD className="hidden max-w-64 truncate md:table-cell">{v.objekt}</TD>
        <TD><StatusBadge v={v} /></TD>
        <TD className="hidden text-muted-foreground lg:table-cell">{nextText(S, v)}</TD>
        <TD className="text-right tabular">{(v.pos || []).length ? eur(sums(v, S.settings.mwst).brutto) : '–'}</TD>
      </TR>)}</TBody></Table></Card>
      : <Empty icon={FileText} title={all.length ? 'Keine Vorgänge für diesen Filter' : 'Noch keine Vorgänge'} text={all.length ? 'Anderen Reiter wählen oder Suche leeren.' : 'Vorgänge entstehen aus Anfragen im Posteingang oder lassen sich direkt anlegen.'} />}
  </>
}

function Stepper({ status }: { status: number }) {
  return <ol className="flex w-full items-center gap-1 overflow-x-auto pb-1" aria-label="Ablauf">
    {STEPS.map((s, i) => <li key={s} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      <div className="flex w-full items-center"><div className={cn('h-0.5 flex-1', i === 0 ? 'opacity-0' : i <= status ? 'bg-primary' : 'bg-border')} />
        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold', i < status ? 'border-primary bg-primary text-primary-foreground' : i === status ? 'border-primary text-primary ring-4 ring-primary/15' : 'text-muted-foreground')} aria-current={i === status ? 'step' : undefined}>{i < status ? <Check className="size-3.5" /> : i + 1}</span>
        <div className={cn('h-0.5 flex-1', i === STEPS.length - 1 ? 'opacity-0' : i < status ? 'bg-primary' : 'bg-border')} /></div>
      <span className={cn('truncate text-[11px]', i === status ? 'font-medium text-foreground' : 'text-muted-foreground')}>{s}</span>
    </li>)}
  </ol>
}

const DOC = { AN: 'Angebot', AU: 'Auftragsbestätigung', LS: 'Lieferschein', RE: 'Rechnung' } as const

export function Vorgang({ id }: { id: string }) {
  const { S } = useStore()
  const v: Any = (S.vorgaenge || []).find((x: Any) => x.id === id)
  if (!v) return <Empty icon={FileText} title="Vorgang nicht gefunden" text="Vielleicht wurde er gelöscht oder die Nummer stimmt nicht." action={<Button variant="outline" onClick={() => go('vorgaenge')}><ArrowLeft />Zur Liste</Button>} />
  const s = sums(v, S.settings.mwst), k = v.kunde || {}
  const edit = classic('vorgang', v.id)
  return <>
    <Button variant="ghost" size="sm" className="-ml-2 mb-3 text-muted-foreground" onClick={() => go('vorgaenge')}><ArrowLeft />Alle Vorgänge</Button>
    <PageHeader title={<span className="flex flex-wrap items-center gap-3">{kName(k) || 'Ohne Kunde'}<StatusBadge v={v} /></span>}
      description={<>{v.objekt}{v.leistung ? ' · ' + v.leistung : ''} · <span className="font-mono">{v.id}</span></>}
      actions={<Button asChild><a href={edit}><Pencil />Bearbeiten und Dokumente</a></Button>} />
    <Card className="mb-6"><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
      <Stepper status={v.status} />
      <div className="rounded-lg bg-accent/60 px-4 py-3 text-sm md:max-w-64"><div className="text-xs text-muted-foreground">Nächster Schritt</div><div className="font-medium">{nextText(S, v) || '–'}</div></div>
    </CardContent></Card>
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="grid gap-6 lg:col-span-2">
        <Card><CardHeader><CardTitle>Leistungen</CardTitle><CardDescription>{taxMode(v) === '13b' ? 'Ohne Umsatzsteuer: Steuerschuldnerschaft des Leistungsempfängers (§ 13b UStG)' : `Zzgl. ${S.settings.mwst} % Umsatzsteuer`}</CardDescription></CardHeader>
          <CardContent className="p-0">{(v.pos || []).length ? <Table><THead><TR><TH>Position</TH><TH className="text-right">Menge</TH><TH className="text-right">Preis</TH><TH className="text-right">Summe</TH></TR></THead>
            <TBody>{v.pos.map((p: Any, i: number) => <TR key={i}><TD>{p.text}</TD><TD className="text-right tabular whitespace-nowrap">{p.menge} {p.einheit}</TD><TD className="text-right tabular">{eur(p.preis)}</TD><TD className="text-right tabular">{eur(line2(p))}</TD></TR>)}
              <TR className="hover:bg-transparent"><TD colSpan={3} className="text-right text-muted-foreground">Netto</TD><TD className="text-right tabular">{eur(s.netto)}</TD></TR>
              <TR className="hover:bg-transparent"><TD colSpan={3} className="text-right text-muted-foreground">Umsatzsteuer</TD><TD className="text-right tabular">{eur(s.mwst)}</TD></TR>
              <TR className="hover:bg-transparent"><TD colSpan={3} className="text-right font-semibold">Gesamt</TD><TD className="text-right font-semibold tabular">{eur(s.brutto)}</TD></TR>
            </TBody></Table> : <Empty icon={FileText} title="Noch keine Positionen" text="Positionen entstehen beim Angebot." className="m-5 mt-0" />}</CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><History className="size-4 text-muted-foreground" />Verlauf</CardTitle></CardHeader>
          <CardContent>{(v.log || []).length ? <ol className="relative grid gap-4 border-l pl-5">{v.log.slice().reverse().map((l: Any, i: number) => <li key={i} className="relative"><span className="absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-card bg-primary" /><div className="text-sm">{l.x}</div><div className="text-xs text-muted-foreground">{dfmt(l.t)}</div></li>)}</ol> : <p className="text-sm text-muted-foreground">Noch keine Einträge.</p>}</CardContent></Card>
      </div>
      <div className="grid content-start gap-6">
        <Card><CardHeader><CardTitle>Kunde</CardTitle><CardDescription>{k.typ === 'Firma' ? 'Firmenkunde' : 'Privatkunde'}{k.bau13b ? ' · § 13b' : ''}</CardDescription></CardHeader>
          <CardContent className="grid gap-2.5 text-sm">
            {k.firma && <div className="flex gap-2.5"><Building className="mt-0.5 size-4 text-muted-foreground" />{k.firma}</div>}
            {k.name && <div className="flex gap-2.5"><User className="mt-0.5 size-4 text-muted-foreground" />{k.name}</div>}
            {(k.strasse || k.ort) && <div className="flex gap-2.5"><MapPin className="mt-0.5 size-4 text-muted-foreground" /><span>{k.strasse}{k.strasse && <br />}{k.plz} {k.ort}</span></div>}
            {k.tel && <a className="flex gap-2.5 hover:text-primary" href={'tel:' + k.tel}><Phone className="mt-0.5 size-4 text-muted-foreground" />{k.tel}</a>}
            {k.mail && <a className="flex gap-2.5 break-all hover:text-primary" href={'mailto:' + k.mail}><Mail className="mt-0.5 size-4 text-muted-foreground" />{k.mail}</a>}
          </CardContent></Card>
        <Card><CardHeader><CardTitle>Dokumente</CardTitle></CardHeader>
          <CardContent className="grid gap-2">{(Object.keys(DOC) as (keyof typeof DOC)[]).filter(d => v.nr?.[d]).map(d => <a key={d} href={edit} className="flex items-center gap-3 rounded-md border p-2.5 text-sm hover:bg-accent/50"><FileText className="size-4 text-primary" /><span className="grid flex-1"><span className="font-medium">{DOC[d]}</span><span className="font-mono text-xs text-muted-foreground">{v.nr[d]} · {dfmt(v.dat?.[d])}</span></span><ChevronRight className="size-4 text-muted-foreground" /></a>)}
            {!Object.keys(DOC).some(d => v.nr?.[d]) && <p className="text-sm text-muted-foreground">Noch kein Dokument erstellt.</p>}
            {(v.storniert || []).length > 0 && <p className="text-xs text-muted-foreground">{v.storniert.length} stornierte Rechnung(en) bleiben gespeichert.</p>}
          </CardContent></Card>
        {(v.objekt || v.untergrund || v.flaeche || v.bes) && <Card><CardHeader><CardTitle>Objekt</CardTitle></CardHeader><CardContent className="grid gap-1.5 text-sm">
          {[['Objekt', v.objekt], ['Leistung', v.leistung], ['Untergrund', v.untergrund], ['Fläche', v.flaeche ? v.flaeche + ' m²' : ''], ['Menge', v.menge], ['Wunschtermin', v.termin], ['Besichtigung', v.bes ? dfmt(v.bes.datum) + ' · ' + maOf(S, v.bes.mid).name : ''], ['Hinweise', v.notiz]].filter(x => x[1]).map(([a, b]) => <div key={a} className="grid grid-cols-[110px_1fr] gap-2"><span className="text-muted-foreground">{a}</span><span>{b}</span></div>)}
        </CardContent></Card>}
      </div>
    </div>
  </>
}
