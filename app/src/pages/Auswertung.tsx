import * as React from 'react'
import { BarChart3, Calculator, Clock, Euro, Hourglass, Percent, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useStore } from '@/core/store'
import { go } from '@/core/router'
import { dfmt, eur, type Any } from '@/core/helpers'
import { auslastung, fmtH, fmtProz, kennzahlen, monthKey, nachkalkulation, offenePostenAlter, pipelineStufen, topKunden, umsatzProMonat } from '@/core/auswertung'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, PageHeader, Stat } from '@/components/ui/page'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { Bars, Columns } from '@/components/chart'
import { cn } from '@/lib/utils'

const eur0 = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n || 0)

function MargeBadge({ q, vorl }: { q: number | null; vorl?: boolean }) {
  if (q == null) return <span className="text-muted-foreground">–</span>
  if (vorl) return <Badge variant="secondary" title="Noch nicht abgerechnet, weitere Kosten können kommen">vorläufig {fmtProz(q)}</Badge>
  const v = q >= 0.3 ? 'success' : q >= 0.1 ? 'warning' : 'destructive'
  return <Badge variant={v}>{q < 0.1 && <TrendingDown />}{fmtProz(q)}</Badge>
}

export function Auswertung() {
  const { S } = useStore()
  const k = React.useMemo(() => kennzahlen(S), [S])
  const monate = React.useMemo(() => umsatzProMonat(S, 12), [S])
  const stufen = React.useMemo(() => pipelineStufen(S), [S])
  const alter = React.useMemo(() => offenePostenAlter(S), [S])
  const nk = React.useMemo(() => nachkalkulation(S), [S])
  const team = React.useMemo(() => auslastung(S, 4), [S])
  const top = React.useMemo(() => topKunden(S, 5), [S])
  const [tabelle, setTabelle] = React.useState(false)
  const satz = +S.settings.stundensatz || 42

  if (!(S.vorgaenge || []).length) return <>
    <PageHeader title="Auswertung" description="Umsatz, offene Posten, Nachkalkulation und Auslastung auf einen Blick." />
    <Empty icon={BarChart3} title="Noch keine Zahlen" text="Sobald die ersten Vorgänge, Rechnungen und Tagesrapporte da sind, rechnet das Programm hier alles automatisch aus." />
  </>

  const nkSumme = nk.reduce((a, x) => ({ erloes: a.erloes + x.erloes, ist: a.ist + x.ist }), { erloes: 0, ist: 0 })
  return <>
    <PageHeader title="Auswertung" description="Alles aus Vorgängen, Rechnungen, Tagesrapporten und Belegen gerechnet. Nichts geschätzt, nichts doppelt eingegeben." />

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label={'Umsatz ' + k.jahr} value={eur0(k.umsatzJahr)} icon={Euro}
        hint={k.delta == null ? 'netto, aus geschriebenen Rechnungen' : <span className={cn('inline-flex items-center gap-1', k.delta >= 0 ? 'text-[color:var(--success)]' : 'text-destructive')}>{k.delta >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}{(k.delta >= 0 ? '+' : '') + Math.round(k.delta * 100)} % zum Vorjahr bis heute</span>} />
      <Stat label="Offene Posten" value={eur0(k.offenSumme)} icon={Wallet} tone={k.ueberN ? 'destructive' : 'default'} onClick={() => go('vorgaenge')}
        hint={k.ueberN ? `${k.ueberN} überfällig: ${eur0(k.ueberSumme)}` : `${k.offenN} ${k.offenN === 1 ? 'Rechnung' : 'Rechnungen'} offen, keine überfällig`} />
      <Stat label="In Aussicht" value={eur0(k.pipelineSumme)} icon={Hourglass} onClick={() => go('vorgaenge')} hint={`${k.pipelineN} Angebote und Aufträge, netto`} />
      <Stat label="Angebotsquote" value={fmtProz(k.quote)} icon={Percent} tone={k.quote != null && k.quote < 0.25 ? 'warning' : 'success'} hint={k.angeboteN ? `${k.zusagenN} von ${k.angeboteN} Angeboten der letzten 12 Monate zugesagt` : 'noch keine Angebote in 12 Monaten'} />
    </div>

    <Card className="mt-6">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="grid gap-1"><CardTitle>Umsatz pro Monat</CardTitle><CardDescription>Netto, nach Rechnungsdatum, letzte 12 Monate</CardDescription></div>
        <Button variant="outline" size="sm" onClick={() => setTabelle(!tabelle)} aria-pressed={tabelle}>{tabelle ? 'Diagramm' : 'Tabelle'}</Button>
      </CardHeader>
      <CardContent>
        {tabelle ? <Table><THead><TR><TH>Monat</TH><TH className="text-right">Umsatz netto</TH></TR></THead>
          <TBody>{monate.slice().reverse().map(m => <TR key={m.key}><TD>{m.label}</TD><TD className="text-right tabular">{eur(m.wert)}</TD></TR>)}</TBody></Table>
          : <Columns data={monate} format={eur} label="Umsatz pro Monat" highlight={monthKey(new Date().toISOString())} />}
        <div className="mt-4 grid gap-3 border-t pt-4 text-sm sm:grid-cols-3">
          <div className="flex items-center gap-2.5"><Clock className="size-4 text-muted-foreground" /><span>Anfrage bis Rechnung: <b className="tabular">{k.durchlauf == null ? '–' : k.durchlauf + ' Tage'}</b></span></div>
          <div className="flex items-center gap-2.5"><Wallet className="size-4 text-muted-foreground" /><span>Kunden zahlen nach: <b className="tabular">{k.zahlungsdauer == null ? '–' : k.zahlungsdauer + ' Tagen'}</b></span></div>
          <div className="flex items-center gap-2.5"><Euro className="size-4 text-muted-foreground" /><span>Summe 12 Monate: <b className="tabular">{eur0(monate.reduce((a, m) => a + m.wert, 0))}</b></span></div>
        </div>
      </CardContent>
    </Card>

    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Wo die Vorgänge stehen</CardTitle><CardDescription>Anzahl und Wert je Schritt, netto</CardDescription></CardHeader>
        <CardContent><Bars rows={stufen.map(s => ({ key: String(s.status), label: <>{s.name} <span className="text-muted-foreground">· {s.n}</span></>, wert: s.wert }))} format={eur0} onClick={() => go('vorgaenge')} /></CardContent></Card>
      <Card><CardHeader><CardTitle>Offene Rechnungen nach Alter</CardTitle><CardDescription>Brutto. Je älter, desto dringender die Mahnung.</CardDescription></CardHeader>
        <CardContent>{k.offenN ? <Bars rows={alter.map(a => ({ key: a.name, label: <>{a.name} <span className="text-muted-foreground">· {a.n}</span></>, wert: a.wert, sub: a.vs.slice(0, 3).map((v: Any) => v.nr?.RE).filter(Boolean).join(', ') || undefined }))} format={eur0} />
          : <Empty icon={Wallet} title="Alles bezahlt" text="Keine offene Rechnung." className="py-8" />}</CardContent></Card>
    </div>

    <Card className="mt-6">
      <CardHeader><CardTitle className="flex items-center gap-2"><Calculator className="size-4 text-muted-foreground" />Nachkalkulation je Projekt</CardTitle>
        <CardDescription>Erlös (abgerechnet, sonst Angebot) gegen echte Kosten: Lohn aus den Tagesrapporten × {eur(satz)} pro Stunde, Belege, Eingangsrechnungen und Hotels, alles netto. Den Stundensatz änderst du unter <a className="text-primary hover:underline" href="#/einstellungen/preise">Einstellungen → Preise</a>.</CardDescription></CardHeader>
      <CardContent className="p-0">
        {!nk.length ? <Empty icon={Calculator} title="Noch nichts zu rechnen" text="Sobald ein Einsatz Tagesrapporte oder zugeordnete Belege hat, steht er hier." className="m-5 mt-0" /> : <>
          <div className="hidden md:block"><Table><THead><TR><TH>Projekt</TH><TH className="text-right">Erlös</TH><TH className="text-right">Lohn</TH><TH className="text-right">Belege & Rechnungen</TH><TH className="text-right">Hotels</TH><TH className="text-right">Kosten</TH><TH className="text-right">Ergebnis</TH><TH className="text-right">Marge</TH></TR></THead>
            <TBody>{nk.map(x => <TR key={x.id}>
              <TD><div className="font-medium">{x.name}</div><div className="text-xs text-muted-foreground">{x.von ? dfmt(x.von) + ' – ' + dfmt(x.bis) : ''}{x.offen ? ' · noch nicht abgerechnet' : ''}</div></TD>
              <TD className="text-right tabular">{eur0(x.erloes)}</TD>
              <TD className="text-right tabular">{eur0(x.lohn)}<div className="text-xs text-muted-foreground">{fmtH(x.lohnH)}</div></TD>
              <TD className="text-right tabular">{eur0(x.bel + x.er)}</TD>
              <TD className="text-right tabular">{eur0(x.hot)}</TD>
              <TD className="text-right tabular">{eur0(x.ist)}</TD>
              <TD className={cn('text-right font-medium tabular', x.db < 0 && 'text-destructive')}>{eur0(x.db)}</TD>
              <TD className="text-right"><MargeBadge q={x.marge} vorl={x.offen} /></TD></TR>)}
              <TR className="hover:bg-transparent"><TD className="font-semibold">Summe</TD><TD className="text-right font-semibold tabular">{eur0(nkSumme.erloes)}</TD><TD colSpan={3} /><TD className="text-right font-semibold tabular">{eur0(nkSumme.ist)}</TD><TD className="text-right font-semibold tabular">{eur0(nkSumme.erloes - nkSumme.ist)}</TD><TD className="text-right"><MargeBadge q={nkSumme.erloes ? (nkSumme.erloes - nkSumme.ist) / nkSumme.erloes : null} /></TD></TR>
            </TBody></Table></div>
          <ul className="grid gap-3 p-4 pt-0 md:hidden">{nk.map(x => <li key={x.id} className="rounded-lg border p-3">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate font-medium">{x.name}</div><div className="text-xs text-muted-foreground">{x.von ? dfmt(x.von) + ' – ' + dfmt(x.bis) : ''}</div></div><MargeBadge q={x.marge} vorl={x.offen} /></div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Erlös</dt><dd className="text-right tabular">{eur0(x.erloes)}</dd>
              <dt className="text-muted-foreground">Kosten</dt><dd className="text-right tabular">{eur0(x.ist)}</dd>
              <dt className="text-muted-foreground">davon Lohn</dt><dd className="text-right tabular">{eur0(x.lohn)} · {fmtH(x.lohnH)}</dd>
              <dt className="font-medium">Ergebnis</dt><dd className={cn('text-right font-medium tabular', x.db < 0 && 'text-destructive')}>{eur0(x.db)}</dd>
            </dl></li>)}</ul>
        </>}
      </CardContent>
    </Card>

    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Auslastung nächste 4 Wochen</CardTitle><CardDescription>Eingeplante Werktage, ohne Urlaub und Krankheit</CardDescription></CardHeader>
        <CardContent>{team.length ? <Bars max={1} rows={team.map((m: Any) => ({ key: m.id, label: m.name, wert: m.quote, sub: `${m.belegt} von ${m.tage - m.abw} Tagen eingeplant${m.abw ? ` · ${m.abw} Tage abwesend` : ''}` }))} format={n => fmtProz(n)} onClick={id => go('mitarbeiter', id)} />
          : <Empty icon={Clock} title="Noch kein Team" className="py-8" />}</CardContent></Card>
      <Card><CardHeader><CardTitle>Beste Kunden</CardTitle><CardDescription>Abgerechneter Umsatz netto, gesamt</CardDescription></CardHeader>
        <CardContent>{top.length ? <Bars rows={top.map(t => ({ key: t.name, label: t.name, wert: t.wert, sub: `${t.n} ${t.n === 1 ? 'Rechnung' : 'Rechnungen'}` }))} format={eur0} />
          : <Empty icon={Euro} title="Noch keine Rechnungen" className="py-8" />}</CardContent></Card>
    </div>
  </>
}
