import { AlertCircle, ArrowRight, CalendarClock, CheckCheck, Euro, HardHat, Inbox, Receipt, Sparkles, Building2, FileText, MessageCircleQuestion } from 'lucide-react'
import { useStore } from '@/core/store'
import { go, classic } from '@/core/router'
import { useRolle } from '@/components/shell'
import { allowedFor, addDays, dfmt, eur, firmaLuecken, firmaOf, kName, nextText, overdue, sums, today, vorname, type Any } from '@/core/helpers'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Empty, PageHeader, Stat } from '@/components/ui/page'
import { StatusBadge } from './Vorgaenge'

type Todo = { icon: typeof Inbox; text: string; sub?: string; href: string; tone?: 'warn' | 'crit' }

export function Overview() {
  const { S, session } = useStore()
  const rolle = useRolle()
  const T = today(), in7 = addDays(T, 7)
  const F = firmaOf(S)
  const offen = (S.outbox || []).filter((o: Any) => o.status === 'offen').length
  const neu = (S.mails || []).filter((m: Any) => m.status === 'neu').length
  const fragen = (S.baustellen || []).reduce((a: number, b: Any) => a + (b.team || []).filter((x: Any) => x.status === 'frage').length, 0)
  const belegeOffen = (S.belege || []).filter((x: Any) => x.status === 'eingang').length
  const ueberf = (S.vorgaenge || []).filter(overdue)
  const laufend = (S.baustellen || []).filter((b: Any) => b.von && b.von <= in7 && (b.bis || b.von) >= T)
  const monat = T.slice(0, 7)
  const umsatz = (S.vorgaenge || []).filter((v: Any) => v.nr && v.nr.RE && (v.dat?.RE || '').startsWith(monat)).reduce((a: number, v: Any) => a + sums(v, S.settings.mwst).netto, 0)
  const faellig = (S.vorgaenge || []).filter((v: Any) => v.status === 7 && v.dat?.faellig && v.dat.faellig >= T && v.dat.faellig <= in7)

  const todos: Todo[] = []
  if (offen && allowedFor(rolle, 'freigaben')) todos.push({ icon: CheckCheck, text: `${offen} ${offen === 1 ? 'Entwurf wartet' : 'Entwürfe warten'} auf deine Freigabe`, sub: 'Angebote, Rechnungen und Nachrichten vor dem Versand prüfen', href: classic('freigaben'), tone: 'warn' })
  if (neu && allowedFor(rolle, 'post')) todos.push({ icon: Inbox, text: `${neu} neue ${neu === 1 ? 'Anfrage' : 'Anfragen'} im Posteingang`, href: classic('post') })
  if (fragen && allowedFor(rolle, 'planung')) todos.push({ icon: MessageCircleQuestion, text: `${fragen} ${fragen === 1 ? 'Rückfrage' : 'Rückfragen'} vom Team`, sub: 'Mitarbeiter haben zu einem Einsatz gefragt', href: classic('planung'), tone: 'warn' })
  ueberf.forEach((v: Any) => todos.push({ icon: AlertCircle, text: `Rechnung ${v.nr.RE} ist überfällig`, sub: kName(v.kunde) + ' · fällig seit ' + dfmt(v.dat.faellig), href: '#/vorgang/' + encodeURIComponent(v.id), tone: 'crit' }))
  if (belegeOffen && allowedFor(rolle, 'belege')) todos.push({ icon: Receipt, text: `${belegeOffen} ${belegeOffen === 1 ? 'Beleg braucht' : 'Belege brauchen'} deine Hilfe`, sub: 'Konnte nicht automatisch zugeordnet werden', href: '#/belege' })
  const L = rolle === 'Geschäftsführung' ? firmaLuecken(F) : []
  if (L.length) todos.push({ icon: Building2, text: 'Firmendaten vervollständigen', sub: 'Fehlt: ' + L.join(', ') + '. Nötig für Rechnungen und Impressum.', href: '#/einstellungen', tone: 'warn' })

  const aktiv = (S.vorgaenge || []).filter((v: Any) => v.status < 8).slice().sort((a: Any, b: Any) => (b.dat?.V || '').localeCompare(a.dat?.V || '')).slice(0, 6)
  const h = new Date().getHours(), gruss = h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend'
  const wer = session.user ? vorname(session.user) : rolle
  const leer = !(S.vorgaenge || []).length && !(S.mitarbeiter || []).length

  return <>
    <PageHeader title={`${gruss}, ${wer}`} description={new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + (todos.length ? ` · ${todos.length} ${todos.length === 1 ? 'Sache' : 'Sachen'} für heute` : ' · alles erledigt')}
      actions={allowedFor(rolle, 'vorgaenge') && <Button asChild><a href={classic('vorgaenge', 'neu')}><FileText />Neuer Vorgang</a></Button>} />

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Sofort erledigen" value={todos.filter(t => t.tone).length} icon={AlertCircle} tone={todos.some(t => t.tone === 'crit') ? 'destructive' : todos.some(t => t.tone) ? 'warning' : 'success'} hint={todos.filter(t => t.tone).length ? 'Freigaben, Rückfragen, Fristen' : 'Nichts Dringendes'} />
      <Stat label="Bald fällig" value={faellig.length} icon={CalendarClock} tone={faellig.length ? 'warning' : 'default'} hint="Rechnungen in den nächsten 7 Tagen" onClick={() => go('vorgaenge', 'rechnung')} />
      <Stat label="Baustellen" value={laufend.length} icon={HardHat} hint="laufen in den nächsten 7 Tagen" onClick={() => { location.href = classic('planung') }} />
      <Stat label={'Umsatz ' + new Date().toLocaleDateString('de-DE', { month: 'long' })} value={eur(umsatz)} icon={Euro} tone="success" hint="netto aus Rechnungen · zur Auswertung" onClick={allowedFor(rolle, 'auswertung') ? () => go('auswertung') : undefined} />
    </div>

    {leer ? <Card className="mt-6"><CardContent className="p-0"><Empty icon={Sparkles} title="Willkommen! Hier entsteht dein Betrieb." text="Lege zuerst deine Firmendaten und dein Team an. Danach kommen Kunden und Vorgänge dazu." action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => go('einstellungen')}><Building2 />Firmendaten</Button><Button variant="outline" onClick={() => go('mitarbeiter')}><HardHat />Team anlegen</Button></div>} className="border-0" /></CardContent></Card> :
    <div className="mt-6 grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader><CardTitle>Das musst du heute tun</CardTitle><CardDescription>Der Reihe nach abarbeiten. Ein Klick führt direkt hin.</CardDescription></CardHeader>
        <CardContent className="grid gap-2">
          {todos.length ? todos.map((t, i) => <a key={i} href={t.href} className="group flex items-start gap-3 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-accent/40 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
            <span className={'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ' + (t.tone === 'crit' ? 'bg-destructive/10 text-destructive' : t.tone === 'warn' ? 'bg-warning/25 text-warning-foreground' : 'bg-primary/10 text-primary')}><t.icon className="size-4" /></span>
            <span className="grid flex-1 gap-0.5"><span className="text-sm font-medium">{t.text}</span>{t.sub && <span className="text-xs text-muted-foreground">{t.sub}</span>}</span>
            <ArrowRight className="mt-1.5 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </a>) : <Empty icon={CheckCheck} title="Alles erledigt" text="Gerade gibt es nichts, was auf dich wartet." className="border-0 py-8" />}
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-center justify-between"><div className="grid gap-1"><CardTitle>Aktuelle Vorgänge</CardTitle><CardDescription>Zuletzt angelegt</CardDescription></div><Button variant="ghost" size="sm" onClick={() => go('vorgaenge')}>Alle<ArrowRight /></Button></CardHeader>
        <CardContent className="grid gap-1">
          {aktiv.length ? aktiv.map((v: Any) => <a key={v.id} href={'#/vorgang/' + encodeURIComponent(v.id)} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-accent/50 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
            <span className="grid min-w-0 flex-1"><span className="truncate text-sm font-medium">{kName(v.kunde) || 'Ohne Kunde'}</span><span className="truncate text-xs text-muted-foreground">{nextText(S, v) || v.objekt}</span></span>
            <StatusBadge v={v} />
          </a>) : <p className="py-6 text-center text-sm text-muted-foreground">Noch keine Vorgänge.</p>}
        </CardContent>
      </Card>
    </div>}
  </>
}
