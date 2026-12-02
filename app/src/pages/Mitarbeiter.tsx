import * as React from 'react'
import { CalendarOff, Copy, FileCheck2, HardHat, Mail, MessageCircle, MessageSquare, Phone, Plus, Save, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useStore, update, apiJson } from '@/core/store'
import { go } from '@/core/router'
import { addDays, dfmt, ROLES, SKILLS, today, type Any } from '@/core/helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, SheetContent } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Avatar, Checkbox } from '@/components/ui/misc'
import { Empty, PageHeader } from '@/components/ui/page'
import { Select } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { useRolle } from '@/components/shell'
import { cn } from '@/lib/utils'

export const telIntl = (t: string) => { const d = String(t || '').replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1); if (d.startsWith('00')) return d.slice(2); if (d.startsWith('0')) return '49' + d.slice(1); return d }
const dtf = (d?: string) => d ? new Date(d).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
const NACHWEISE = ['Unterweisung', 'G-Untersuchung / Vorsorge', 'Führerscheinkontrolle', 'Ersthelfer', 'Staplerschein', 'Hubarbeitsbühne', 'Sonstiges']

/* Fristen: was ist abgelaufen oder läuft in 30 Tagen ab */
export function fristen(m: Any) {
  const T = today(), in30 = addDays(T, 30)
  const n: Any[] = m.nachweise || []
  return { ab: n.filter(x => x.bis && x.bis < T), bald: n.filter(x => x.bis && x.bis >= T && x.bis <= in30) }
}
const abwesend = (m: Any, d = today()) => (m.abw || []).find((a: Any) => a.von <= d && (a.bis || a.von) >= d)

function SkillPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return <div className="flex flex-wrap gap-1.5">{SKILLS.map(s => { const on = value.includes(s)
    return <button type="button" key={s} aria-pressed={on} onClick={() => onChange(on ? value.filter(x => x !== s) : [...value, s])} className={cn('h-8 rounded-full border px-3 text-sm transition-colors cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40', on ? 'border-primary bg-primary/10 font-medium text-primary' : 'bg-card hover:bg-accent')}>{s}</button> })}</div>
}

function MaSheet({ m, onClose }: { m: Any; onClose: () => void }) {
  const { S } = useStore()
  const [f, setF] = React.useState<Any>(() => ({ ...m, skills: [...(m.skills || [])] }))
  const [nw, setNw] = React.useState({ art: NACHWEISE[0], bis: '', notiz: '' })
  const [ab, setAb] = React.useState({ von: '', bis: '', grund: 'Urlaub' })
  const set = (k: string, v: unknown) => setF((x: Any) => ({ ...x, [k]: v }))
  const einsaetze = (S.baustellen || []).filter((b: Any) => (b.team || []).some((t: Any) => t.mid === m.id) && (b.bis || b.von) >= today()).sort((a: Any, b: Any) => a.von < b.von ? -1 : 1)
  const belege = (S.belege || []).filter((x: Any) => x.mid === m.id).length
  const save = () => { if (!String(f.name || '').trim()) { toast.error('Bitte den Namen angeben.'); return }
    update(S => { const x = (S.mitarbeiter || []).find((y: Any) => y.id === m.id); if (x) Object.assign(x, { name: f.name.trim(), tel: f.tel, mail: f.mail, ort: f.ort, skills: f.skills, lang: f.lang, whatsappOk: !!f.whatsappOk, kanal: f.kanal }) })
    toast.success('Gespeichert'); onClose() }
  const addNw = () => { if (!nw.bis) { toast.error('Bitte „Gültig bis“ angeben.'); return }
    update(S => { const x = (S.mitarbeiter || []).find((y: Any) => y.id === m.id); if (x) { x.nachweise = x.nachweise || []; x.nachweise.push({ ...nw, eingetragen: today() }) } }); setNw({ art: NACHWEISE[0], bis: '', notiz: '' }); toast.success('Nachweis eingetragen') }
  const delNw = (i: number) => update(S => { const x = (S.mitarbeiter || []).find((y: Any) => y.id === m.id); if (x?.nachweise) x.nachweise.splice(i, 1) })
  const addAb = () => { if (!ab.von) { toast.error('Bitte „Von“ angeben.'); return }
    update(S => { const x = (S.mitarbeiter || []).find((y: Any) => y.id === m.id); if (x) { x.abw = x.abw || []; x.abw.push({ von: ab.von, bis: ab.bis || ab.von, grund: ab.grund }) } }); setAb({ von: '', bis: '', grund: 'Urlaub' }); toast.success('Abwesenheit eingetragen') }
  const delAb = (i: number) => update(S => { const x = (S.mitarbeiter || []).find((y: Any) => y.id === m.id); if (x?.abw) x.abw.splice(i, 1) })
  const cur = (S.mitarbeiter || []).find((y: Any) => y.id === m.id) || m
  const T = today()
  return <SheetContent title={m.name} description={[m.ort, m.datenschutz ? 'Datenschutz bestätigt' : 'noch nicht bestätigt'].filter(Boolean).join(' · ')} className="max-w-xl">
    <div className="grid grid-cols-3 gap-3 rounded-lg bg-muted/60 p-3 text-sm">
      <div><div className="text-xs text-muted-foreground">Nächste Einsätze</div><div className="font-semibold tabular">{einsaetze.length}</div></div>
      <div><div className="text-xs text-muted-foreground">Belege</div><div className="font-semibold tabular">{belege}</div></div>
      <div><div className="text-xs text-muted-foreground">Nachweise</div><div className="font-semibold tabular">{(cur.nachweise || []).length}</div></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name" htmlFor="m-n"><Input id="m-n" value={f.name || ''} onChange={e => set('name', e.target.value)} /></Field>
      <Field label="Wohnort" htmlFor="m-o"><Input id="m-o" value={f.ort || ''} onChange={e => set('ort', e.target.value)} /></Field>
      <Field label="Handy" htmlFor="m-t"><Input id="m-t" type="tel" inputMode="tel" value={f.tel || ''} onChange={e => set('tel', e.target.value)} /></Field>
      <Field label="E-Mail" htmlFor="m-m"><Input id="m-m" type="email" value={f.mail || ''} onChange={e => set('mail', e.target.value)} /></Field>
      <Field label="Bevorzugter Kanal"><Select value={f.kanal || ''} onChange={v => set('kanal', v)} options={[{ value: '', label: 'Automatisch' }, { value: 'App', label: 'App' }, { value: 'WhatsApp', label: 'WhatsApp' }, { value: 'SMS', label: 'SMS' }]} aria-label="Kanal" /></Field>
      <Field label="Sprache"><Select value={f.lang || 'de'} onChange={v => set('lang', v)} options={[['de', 'Deutsch'], ['tr', 'Türkçe'], ['pl', 'Polski'], ['ro', 'Română'], ['ru', 'Русский'], ['en', 'English']].map(([value, label]) => ({ value, label }))} aria-label="Sprache" /></Field>
    </div>
    <Field label="Kann"><SkillPicker value={f.skills} onChange={v => set('skills', v)} /></Field>
    <label className="flex items-start gap-3 rounded-lg border p-3 text-sm"><Checkbox checked={!!f.whatsappOk} onCheckedChange={c => set('whatsappOk', !!c)} className="mt-0.5" /><span><span className="font-medium">Einverstanden mit WhatsApp</span><br /><span className="text-muted-foreground">Nur wenn der Mitarbeiter das ausdrücklich will. Sonst SMS oder App.</span></span></label>
    <div className="flex justify-end gap-2"><Button onClick={save}><Save />Speichern</Button></div>

    <section className="grid gap-2 border-t pt-4">
      <h3 className="text-sm font-semibold">Nachweise und Fristen</h3>
      {(cur.nachweise || []).map((x: Any, i: number) => <div key={i} className="flex items-center gap-2 rounded-md border p-2.5 text-sm">
        <FileCheck2 className={cn('size-4 shrink-0', x.bis < T ? 'text-destructive' : x.bis <= addDays(T, 30) ? 'text-warning-foreground' : 'text-primary')} />
        <span className="flex-1"><span className="font-medium">{x.art}</span>{x.notiz && <span className="text-muted-foreground"> · {x.notiz}</span>}</span>
        <Badge variant={x.bis < T ? 'destructive' : x.bis <= addDays(T, 30) ? 'warning' : 'secondary'}>{x.bis < T ? 'abgelaufen ' : 'bis '}{dfmt(x.bis)}</Badge>
        <Button size="icon" variant="ghost" aria-label="Nachweis löschen" onClick={() => delNw(i)}><Trash2 /></Button>
      </div>)}
      <div className="grid gap-2 sm:grid-cols-[1.2fr_140px_1fr_auto] sm:items-end">
        <Field label="Art"><Select value={nw.art} onChange={v => setNw(x => ({ ...x, art: v }))} options={NACHWEISE.map(v => ({ value: v, label: v }))} aria-label="Art des Nachweises" /></Field>
        <Field label="Gültig bis" htmlFor="nw-b"><Input id="nw-b" type="date" value={nw.bis} onChange={e => setNw(x => ({ ...x, bis: e.target.value }))} /></Field>
        <Field label="Notiz" htmlFor="nw-n"><Input id="nw-n" value={nw.notiz} onChange={e => setNw(x => ({ ...x, notiz: e.target.value }))} /></Field>
        <Button variant="outline" onClick={addNw}><Plus />Eintragen</Button>
      </div>
    </section>

    <section className="grid gap-2 border-t pt-4">
      <h3 className="text-sm font-semibold">Abwesenheiten</h3>
      {(cur.abw || []).map((a: Any, i: number) => <div key={i} className="flex items-center gap-2 rounded-md border p-2.5 text-sm">
        <CalendarOff className="size-4 shrink-0 text-muted-foreground" /><span className="flex-1"><span className="font-medium">{a.grund}</span> <span className="text-muted-foreground">{dfmt(a.von)}{a.bis && a.bis !== a.von ? ' – ' + dfmt(a.bis) : ''}</span></span>
        <Button size="icon" variant="ghost" aria-label="Abwesenheit löschen" onClick={() => delAb(i)}><Trash2 /></Button>
      </div>)}
      <div className="grid gap-2 sm:grid-cols-[140px_140px_1fr_auto] sm:items-end">
        <Field label="Von" htmlFor="ab-v"><Input id="ab-v" type="date" value={ab.von} onChange={e => setAb(x => ({ ...x, von: e.target.value }))} /></Field>
        <Field label="Bis" htmlFor="ab-b"><Input id="ab-b" type="date" value={ab.bis} onChange={e => setAb(x => ({ ...x, bis: e.target.value }))} /></Field>
        <Field label="Grund"><Select value={ab.grund} onChange={v => setAb(x => ({ ...x, grund: v }))} options={['Urlaub', 'Krank', 'Schule / Lehrgang', 'Sonstiges'].map(v => ({ value: v, label: v }))} aria-label="Grund" /></Field>
        <Button variant="outline" onClick={addAb}><Plus />Eintragen</Button>
      </div>
    </section>

    {einsaetze.length > 0 && <section className="grid gap-2 border-t pt-4"><h3 className="text-sm font-semibold">Kommende Einsätze</h3>
      {einsaetze.slice(0, 6).map((b: Any) => <div key={b.id} className="flex items-center gap-2 rounded-md border p-2.5 text-sm"><HardHat className="size-4 text-primary" /><span className="flex-1 font-medium">{b.name}</span><span className="font-mono text-xs text-muted-foreground">{dfmt(b.von)} – {dfmt(b.bis)}</span></div>)}
    </section>}
  </SheetContent>
}

function NeuDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [f, setF] = React.useState<Any>({ name: '', tel: '', mail: '', ort: '', skills: [] as string[], whatsappOk: false })
  const set = (k: string, v: unknown) => setF((x: Any) => ({ ...x, [k]: v }))
  const save = () => { if (!f.name.trim()) { toast.error('Bitte den Namen angeben.'); return }
    const m = { id: 'm' + Date.now().toString(36), name: f.name.trim(), tel: f.tel, kanal: '', ort: f.ort, skills: f.skills, abw: [], lang: 'de', whatsappOk: f.whatsappOk, mail: f.mail, unterweisung: '', vorsorge: '', fsKontrolle: '', ersthelfer: false }
    update(S => { S.mitarbeiter = S.mitarbeiter || []; S.mitarbeiter.push(m) }); toast.success(m.name + ' angelegt'); onOpenChange(false); setF({ name: '', tel: '', mail: '', ort: '', skills: [], whatsappOk: false }) }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent title="Mitarbeiter eintragen" description="Nur für die Planung. Soll die Person die App benutzen, schick ihr lieber eine Einladung: dann bestätigt sie auch Datenschutz und Unterweisung.">
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name *" htmlFor="nm-n"><Input id="nm-n" value={f.name} onChange={e => set('name', e.target.value)} autoFocus /></Field>
      <Field label="Wohnort" htmlFor="nm-o"><Input id="nm-o" value={f.ort} onChange={e => set('ort', e.target.value)} /></Field>
      <Field label="Handy" htmlFor="nm-t"><Input id="nm-t" type="tel" value={f.tel} onChange={e => set('tel', e.target.value)} /></Field>
      <Field label="E-Mail" htmlFor="nm-m"><Input id="nm-m" type="email" value={f.mail} onChange={e => set('mail', e.target.value)} /></Field>
    </div>
    <Field label="Kann"><SkillPicker value={f.skills} onChange={v => set('skills', v)} /></Field>
    <label className="flex items-center gap-3 text-sm"><Checkbox checked={f.whatsappOk} onCheckedChange={c => set('whatsappOk', !!c)} />Einverstanden mit WhatsApp</label>
    <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button><Button onClick={save}><Save />Eintragen</Button></div>
  </DialogContent></Dialog>
}

/* Einladung: persönlicher Link, Mitarbeiter bestätigt Datenschutz + Unterweisung und wählt sein Passwort */
function EinladenDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const { S, session } = useStore()
  const ohne: Any[] = (S.mitarbeiter || []).filter((m: Any) => !m.datenschutz)
  const leer = { name: '', funktion: '', tel: '', mail: '', rolle: 'Mitarbeiter', mid: '' }
  const [f, setF] = React.useState(leer)
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')
  const [last, setLast] = React.useState<Any>(null)
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }))
  const pickMa = (id: string) => { const m = ohne.find(x => x.id === id); setF(x => ({ ...x, mid: id, ...(m ? { name: x.name || m.name, tel: x.tel || m.tel || '', mail: x.mail || m.mail || '' } : {}) })) }
  const send = async () => { setErr(''); setBusy(true)
    try { const j = await apiJson('einladungen', { tenant: session.tenants[0] || 'bf', ...f }); setLast({ ...j, name: f.name, tel: f.tel, mail: f.mail }); onDone() } catch (e) { setErr((e as Error).message) }
    setBusy(false) }
  const close = (o: boolean) => { onOpenChange(o); if (!o) { setLast(null); setF(leer); setErr('') } }
  const open_ = (url: string) => window.open(url, '_blank', 'noopener')
  return <Dialog open={open} onOpenChange={close}><DialogContent title={last ? 'Einladung für ' + last.name + ' erstellt' : 'Mitarbeiter einladen'} description={last ? undefined : 'Die Person bekommt einen persönlichen Link. Dort liest sie Datenschutz, Vertraulichkeit und Arbeitsschutz, unterschreibt mit dem Finger und wählt ihr Passwort. Erst dann wird der Zugang angelegt.'} className="max-w-xl">
    {last ? <div className="grid gap-3">
      {last.gemailt ? <p className="flex items-center gap-2 rounded-md bg-success/15 p-2.5 text-sm"><Mail className="size-4" />Per E-Mail an {last.mail} verschickt.</p>
        : last.mailFehler ? <p className="rounded-md bg-destructive/10 p-2.5 text-sm text-destructive">E-Mail ging nicht raus: {last.mailFehler}</p> : null}
      <p className="text-sm text-muted-foreground">Schick den Link jetzt noch per WhatsApp oder SMS. Du drückst dort selbst auf Senden. Gültig bis {dtf(last.gueltigBis)}.</p>
      <div className="flex flex-wrap gap-2">
        {last.tel && <><Button onClick={() => open_('https://wa.me/' + telIntl(last.tel) + '?text=' + encodeURIComponent(last.text))}><MessageCircle />WhatsApp öffnen</Button><Button variant="outline" onClick={() => { location.href = 'sms:+' + telIntl(last.tel) + '?&body=' + encodeURIComponent(last.text) }}><MessageSquare />SMS öffnen</Button></>}
        {last.mail && !last.gemailt && <Button variant="outline" onClick={() => { location.href = 'mailto:' + last.mail + '?subject=' + encodeURIComponent('Deine Einladung zur Firmen-App') + '&body=' + encodeURIComponent(last.text) }}><Mail />E-Mail-Programm</Button>}
        <Button variant="outline" onClick={() => navigator.clipboard.writeText(last.link).then(() => toast.success('Link kopiert'))}><Copy />Link kopieren</Button>
      </div>
      <Textarea readOnly value={last.text} className="min-h-36 text-sm" aria-label="Einladungstext" />
      <div className="flex justify-end"><Button variant="outline" onClick={() => close(false)}>Fertig</Button></div>
    </div> : <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {ohne.length > 0 && <div className="sm:col-span-2"><Field label="Schon als Mitarbeiter eingetragen?"><Select value={f.mid} onChange={pickMa} options={[{ value: '', label: 'Nein, neu anlegen' }, ...ohne.map(m => ({ value: m.id, label: m.name }))]} aria-label="Vorhandener Mitarbeiter" /></Field></div>}
        <Field label="Vor- und Nachname *" htmlFor="ei-n"><Input id="ei-n" placeholder="z. B. Max Mustermann" value={f.name} onChange={e => set('name', e.target.value)} autoComplete="off" /></Field>
        <Field label="Tätigkeit" htmlFor="ei-f"><Input id="ei-f" placeholder="z. B. Maschinenführer Fräse" value={f.funktion} onChange={e => set('funktion', e.target.value)} /></Field>
        <Field label="Handynummer" htmlFor="ei-t"><Input id="ei-t" type="tel" inputMode="tel" placeholder="0170 …" value={f.tel} onChange={e => set('tel', e.target.value)} /></Field>
        <Field label="E-Mail" htmlFor="ei-m"><Input id="ei-m" type="email" placeholder="name@…" value={f.mail} onChange={e => set('mail', e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Rolle in der App"><Select value={f.rolle} onChange={v => set('rolle', v)} options={Object.keys(ROLES).map(r => ({ value: r, label: r }))} aria-label="Rolle" /></Field></div>
      </div>
      <p className="text-xs text-muted-foreground">Handynummer und E-Mail nutzen wir nur für die Einladung und die Einsatzplanung. {session.smtp ? 'Mit E-Mail geht die Einladung sofort raus.' : 'Der E-Mail-Versand ist noch nicht eingerichtet, du schickst den Link selbst.'}</p>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => close(false)}>Abbrechen</Button><Button onClick={send} disabled={busy}><UserPlus />{busy ? 'Wird erstellt …' : 'Einladung erstellen'}</Button></div>
    </div>}
  </DialogContent></Dialog>
}

function Einladungen({ list, reload }: { list: Any[] | null; reload: () => void }) {
  const zurueck = async (id: number) => { try { await apiJson('einladungen/' + id + '/zurueck', {}); toast.success('Einladung zurückgezogen'); reload() } catch (e) { toast.error((e as Error).message) } }
  if (list === null) return <p className="p-6 text-sm text-muted-foreground">Lädt …</p>
  if (!list.length) return <CardContent><Empty icon={ShieldCheck} title="Noch keine Einladungen" text="Lade dein Team ein. So sind Datenschutz und Unterweisung sauber nachgewiesen." className="border-0" /></CardContent>
  return <Table><THead><TR><TH>Name</TH><TH>Rolle</TH><TH>Status</TH><TH className="hidden md:table-cell">Freiwillig</TH><TH></TH></TR></THead><TBody>{list.map(x => <TR key={x.id}>
    <TD><div className="font-medium">{x.name}</div>{x.funktion && <div className="text-xs text-muted-foreground">{x.funktion}</div>}</TD>
    <TD>{x.rolle}</TD>
    <TD>{x.status === 'bestaetigt' ? <Badge variant="success">bestätigt {dtf(x.bestaetigt_am).slice(0, 10)}</Badge> : x.status === 'offen' && !x.abgelaufen ? <Badge variant="warning">offen bis {dtf(x.gueltig_bis).slice(0, 10)}</Badge> : <Badge variant="secondary">{x.abgelaufen ? 'abgelaufen' : 'zurückgezogen'}</Badge>}</TD>
    <TD className="hidden text-xs text-muted-foreground md:table-cell">{x.status === 'bestaetigt' ? [x.bestaetigungen?.whatsapp ? 'WhatsApp ✓' : 'WhatsApp ✗', x.bestaetigungen?.fotos ? 'Fotos ✓' : 'Fotos ✗'].join(' · ') : ''}</TD>
    <TD className="text-right">{x.status === 'bestaetigt' && <Button size="sm" variant="outline" asChild><a href={'/api/einladungen/' + x.id + '/nachweis'} target="_blank" rel="noopener">Nachweis</a></Button>}{x.status === 'offen' && !x.abgelaufen && <Button size="sm" variant="ghost" onClick={() => zurueck(x.id)}>Zurückziehen</Button>}</TD>
  </TR>)}</TBody></Table>
}

export function Mitarbeiter({ param }: { param: string }) {
  const { S, session } = useStore()
  const rolle = useRolle()
  const gf = session.on && !!session.user && rolle === 'Geschäftsführung'
  const [tab, setTab] = React.useState('team')
  const [q, setQ] = React.useState('')
  const [neu, setNeu] = React.useState(false)
  const [ein, setEin] = React.useState(false)
  const [einl, setEinl] = React.useState<Any[] | null>(null)
  const load = React.useCallback(() => { if (gf) apiJson('einladungen').then(setEinl).catch(() => setEinl([])) }, [gf])
  React.useEffect(load, [load])
  const all: Any[] = S.mitarbeiter || []
  const sel = param ? all.find(m => m.id === param) : null
  const ql = q.trim().toLowerCase()
  const list = all.filter(m => !ql || [m.name, m.ort, (m.skills || []).join(' ')].join(' ').toLowerCase().includes(ql)).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const ohne = all.filter(m => !m.datenschutz).length
  const fristenN = all.reduce((a, m) => { const f = fristen(m); return a + f.ab.length + f.bald.length }, 0)
  const offenEin = (einl || []).filter(x => x.status === 'offen' && !x.abgelaufen).length
  return <>
    <PageHeader title="Mitarbeiter" description="Dein Team mit Fähigkeiten, Fristen und Abwesenheiten. Neue Leute lädst du ein, dann bestätigen sie Datenschutz und Unterweisung selbst auf dem Handy."
      actions={<><Button variant="outline" onClick={() => setNeu(true)}><Plus />Nur eintragen</Button>{gf && <Button onClick={() => setEin(true)}><UserPlus />Einladen</Button>}</>} />
    {(ohne > 0 || fristenN > 0) && <div className="mb-4 grid gap-2 sm:grid-cols-2">
      {ohne > 0 && gf && <button onClick={() => setEin(true)} className="flex items-start gap-3 rounded-lg border border-warning/60 bg-warning/10 p-3 text-left text-sm cursor-pointer hover:bg-warning/20"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><span><span className="font-medium">{ohne} {ohne === 1 ? 'Mitarbeiter hat' : 'Mitarbeiter haben'} Datenschutz und Unterweisung noch nicht bestätigt.</span><br /><span className="text-muted-foreground">Jetzt einladen, dann ist es nachgewiesen.</span></span></button>}
      {fristenN > 0 && <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm"><FileCheck2 className="mt-0.5 size-4 shrink-0 text-destructive" /><span><span className="font-medium">{fristenN} {fristenN === 1 ? 'Nachweis ist' : 'Nachweise sind'} abgelaufen oder laufen in 30 Tagen ab.</span><br /><span className="text-muted-foreground">In der Liste rot oder gelb markiert.</span></span></div>}
    </div>}
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Tabs value={tab} onValueChange={setTab}><TabsList>
        <TabsTrigger value="team">Team <span className="text-xs text-muted-foreground">{all.length}</span></TabsTrigger>
        {gf && <TabsTrigger value="einladungen">Einladungen {offenEin > 0 && <span className="text-xs text-muted-foreground">{offenEin} offen</span>}</TabsTrigger>}
      </TabsList></Tabs>
      {tab === 'team' && <div className="relative md:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Name, Ort, Fähigkeit …" value={q} onChange={e => setQ(e.target.value)} aria-label="Mitarbeiter durchsuchen" /></div>}
    </div>
    {tab === 'einladungen' ? <Card className="overflow-hidden"><CardHeader><CardTitle>Einladungen</CardTitle><CardDescription>Wer eingeladen wurde und wer bestätigt hat. Den Nachweis kannst du ausdrucken.</CardDescription></CardHeader><Einladungen list={einl} reload={load} /></Card>
    : list.length ? <Card className="overflow-hidden"><Table>
      <THead><TR><TH>Name</TH><TH className="hidden md:table-cell">Kann</TH><TH className="hidden sm:table-cell">Kontakt</TH><TH>Status</TH></TR></THead>
      <TBody>{list.map(m => { const fr = fristen(m), abw = abwesend(m)
        return <TR key={m.id} className="cursor-pointer" onClick={() => go('mitarbeiter', m.id)}>
          <TD><div className="flex items-center gap-3"><Avatar name={m.name} /><div><div className="font-medium">{m.name}</div><div className="text-xs text-muted-foreground">{m.ort}</div></div></div></TD>
          <TD className="hidden md:table-cell"><div className="flex flex-wrap gap-1">{(m.skills || []).map((s: string) => <Badge key={s} variant="outline">{s}</Badge>)}</div></TD>
          <TD className="hidden text-muted-foreground sm:table-cell">{m.tel && <a href={'tel:' + m.tel} onClick={e => e.stopPropagation()} className="flex items-center gap-1.5 hover:text-foreground"><Phone className="size-3.5" />{m.tel}</a>}</TD>
          <TD><div className="flex flex-wrap gap-1">
            {abw && <Badge variant="info">{abw.grund} bis {dfmt(abw.bis)}</Badge>}
            {fr.ab.length > 0 && <Badge variant="destructive">{fr.ab.length} abgelaufen</Badge>}
            {fr.bald.length > 0 && <Badge variant="warning">{fr.bald.length} läuft ab</Badge>}
            {m.datenschutz ? <Badge variant="success">bestätigt</Badge> : <Badge variant="secondary">nicht bestätigt</Badge>}
          </div></TD>
        </TR> })}</TBody></Table></Card>
      : <Empty icon={HardHat} title={all.length ? 'Keine Treffer' : 'Noch kein Team'} text={all.length ? undefined : 'Lade die erste Person ein oder trag sie für die Planung ein.'} action={!all.length && <Button onClick={() => gf ? setEin(true) : setNeu(true)}><UserPlus />Erste Person hinzufügen</Button>} />}
    <Dialog open={!!sel} onOpenChange={o => { if (!o) go('mitarbeiter') }}>{sel && <MaSheet key={sel.id} m={sel} onClose={() => go('mitarbeiter')} />}</Dialog>
    <NeuDialog open={neu} onOpenChange={setNeu} />
    <EinladenDialog open={ein} onOpenChange={setEin} onDone={load} />
  </>
}
