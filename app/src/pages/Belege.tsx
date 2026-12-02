import * as React from 'react'
import { AlertTriangle, Camera, Download, FolderOpen, ImageOff, Receipt, RotateCcw, Search, Sparkles, Upload, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import { useStore, update } from '@/core/store'
import { addDays, dfmt, eur, f2, KAT, KONTO, maOf, ordner, ordnerName, parseGeld, saveBlob, shrink, suggestBaustelle, today, uid, type Any } from '@/core/helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Empty, PageHeader, Stat } from '@/components/ui/page'
import { Select } from '@/components/ui/select'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { cn } from '@/lib/utils'

type Filter = { kat: string; mid: string; von: string; bis: string; q: string; ordner: string }
const DEF: Filter = { kat: 'alle', mid: '', von: '', bis: '', q: '', ordner: '' }
const bewirtungOffen = (x: Any) => x.kat === 'Restaurant' && !String(x.text || '').trim()
const katOpts = KAT.map(k => ({ value: k, label: k }))

function Thumb({ x, className }: { x: Any; className?: string }) {
  const [big, setBig] = React.useState(false)
  if (!x.img) return <span className={cn('flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground', className)} title="Kein Foto"><ImageOff className="size-4" /></span>
  return <>
    <button onClick={e => { e.stopPropagation(); setBig(true) }} className={cn('size-10 overflow-hidden rounded-md border cursor-zoom-in outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40', className)} aria-label={'Beleg ' + x.haendler + ' groß anzeigen'}><img src={x.img} alt="" className="size-full object-cover" /></button>
    <Dialog open={big} onOpenChange={setBig}><DialogContent title={x.haendler || x.kat} description={dfmt(x.datum) + ' · ' + eur(x.betrag)} className="max-w-2xl"><img src={x.img} alt={'Beleg ' + x.haendler} className="max-h-[70dvh] w-full rounded-lg object-contain" /></DialogContent></Dialog>
  </>
}

/* Beleg, den das Programm nicht sicher zuordnen konnte: Vorschlag ansehen, bestätigen */
function OffenKarte({ x }: { x: Any }) {
  const { S } = useStore()
  const sug = suggestBaustelle(S, x)
  const [kat, setKat] = React.useState<string>(x.kat || 'Sonstiges')
  const [ord, setOrd] = React.useState<string>(x.baustelle || sug.b)
  const [betrag, setBetrag] = React.useState(x.betrag ? f2(x.betrag).replace('.', ',') : '')
  const ok = () => {
    const b = parseGeld(betrag)
    if (!(b > 0)) { toast.error('Bitte den Betrag vom Beleg eintragen.'); return }
    update(S => { const y = (S.belege || []).find((z: Any) => z.id === x.id); if (y) Object.assign(y, { kat, baustelle: ord, betrag: b, status: 'zugeordnet' }) })
    toast.success('Beleg zugeordnet: ' + ordnerName(S, ord))
  }
  return <div className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-[auto_1fr]">
    <Thumb x={x} className="size-16" />
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><div><span className="font-medium">{x.haendler || 'Unbekannter Händler'}</span> <span className="text-sm text-muted-foreground">· {maOf(S, x.mid).name} · {dfmt(x.datum)}</span></div>{x.hinweis && <Badge variant="warning">{x.hinweis}</Badge>}</div>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground"><Wand2 className="mt-px size-3.5 shrink-0 text-primary" />Vorschlag: {ordnerName(S, sug.b)}. {sug.why}.</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_120px_auto] sm:items-end">
        <Field label="Kategorie"><Select value={kat} onChange={setKat} options={katOpts} aria-label="Kategorie" /></Field>
        <Field label="Ordner"><Select value={ord} onChange={setOrd} options={ordner(S).map(([v, l]) => ({ value: v, label: l }))} aria-label="Ordner" /></Field>
        <Field label="Betrag €"><Input inputMode="decimal" value={betrag} onChange={e => setBetrag(e.target.value)} placeholder="0,00" className="tabular" /></Field>
        <Button onClick={ok}>Zuordnen</Button>
      </div>
    </div>
  </div>
}

function Hochladen({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { S } = useStore()
  const ma: Any[] = S.mitarbeiter || []
  const [f, setF] = React.useState({ mid: ma[0]?.id || '', datum: today(), kat: 'Diesel', haendler: '', betrag: '' })
  const [img, setImg] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }))
  const pick = async (file?: File) => { if (!file) return; setBusy(true); try { setImg(await shrink(file)) } catch { toast.error('Das Foto konnte nicht gelesen werden.') } setBusy(false) }
  const save = () => {
    if (!f.mid) { toast.error('Bitte einen Mitarbeiter wählen.'); return }
    const betrag = parseGeld(f.betrag)
    const bl: Any = { id: uid('BL'), mid: f.mid, datum: f.datum || today(), kat: f.kat, haendler: f.haendler.trim() || f.kat, betrag, baustelle: '', status: 'eingang', quelle: 'Büro', img }
    let msg = 'Beleg gespeichert. Er wartet auf die Zuordnung.'
    if (betrag > 0 && S.settings.autoBuchen !== false) { const s = suggestBaustelle(S, bl); Object.assign(bl, { baustelle: s.b, status: 'zugeordnet', auto: true, autoWhy: s.why }); msg = 'Automatisch gebucht auf ' + ordnerName(S, s.b) }
    update(S => { S.belege = S.belege || []; S.belege.unshift(bl) })
    toast.success(msg); onOpenChange(false); setImg(''); setF(x => ({ ...x, haendler: '', betrag: '' }))
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent title="Beleg hinzufügen" description="Foto vom Kassenbon und die wichtigsten Angaben. Hat der Beleg einen Betrag, ordnet das Programm ihn selbst der passenden Baustelle zu.">
    <label className={cn('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-5 text-center text-sm transition-colors hover:bg-accent/40', img && 'p-2')}>
      {img ? <img src={img} alt="Vorschau" className="max-h-56 rounded-md object-contain" /> : <><Camera className="size-6 text-primary" /><span className="font-medium">{busy ? 'Wird verkleinert …' : 'Foto aufnehmen oder auswählen'}</span><span className="text-xs text-muted-foreground">JPG oder PNG, wird automatisch verkleinert</span></>}
      <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => pick(e.target.files?.[0])} />
    </label>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Mitarbeiter"><Select value={f.mid} onChange={v => set('mid', v)} options={ma.map(m => ({ value: m.id, label: m.name }))} placeholder="Bitte wählen" aria-label="Mitarbeiter" /></Field>
      <Field label="Datum" htmlFor="bl-d"><Input id="bl-d" type="date" value={f.datum} onChange={e => set('datum', e.target.value)} /></Field>
      <Field label="Kategorie"><Select value={f.kat} onChange={v => set('kat', v)} options={katOpts} aria-label="Kategorie" /></Field>
      <Field label="Betrag (brutto) €" htmlFor="bl-b"><Input id="bl-b" inputMode="decimal" placeholder="0,00" value={f.betrag} onChange={e => set('betrag', e.target.value)} className="tabular" /></Field>
      <div className="sm:col-span-2"><Field label="Händler" htmlFor="bl-h"><Input id="bl-h" placeholder="z. B. Aral Musterstadt" value={f.haendler} onChange={e => set('haendler', e.target.value)} /></Field></div>
    </div>
    {f.kat === 'Restaurant' && <p className="flex items-start gap-2 rounded-md bg-warning/20 p-2.5 text-xs"><AlertTriangle className="mt-px size-3.5 shrink-0" />Bewirtung: Trage danach in der Liste Anlass und Teilnehmer ein. Ohne diese Angaben erkennt das Finanzamt die Kosten nicht an.</p>}
    <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button><Button onClick={save} disabled={busy}><Upload />Speichern</Button></div>
  </DialogContent></Dialog>
}

export function Belege() {
  const { S } = useStore()
  const all: Any[] = S.belege || []
  const [f, setF] = React.useState<Filter>(DEF)
  const [neu, setNeu] = React.useState(false)
  const set = (p: Partial<Filter>) => setF(x => ({ ...x, ...p }))
  const offen = all.filter(x => x.status === 'eingang')
  const fertig = all.filter(x => x.status !== 'eingang')
  const q = f.q.trim().toLowerCase()
  const base = fertig.filter(x => (!f.ordner || x.baustelle === f.ordner) && (!f.mid || x.mid === f.mid) && (!f.von || x.datum >= f.von) && (!f.bis || x.datum <= f.bis)
    && (!q || [x.haendler, x.text, x.kat, ordnerName(S, x.baustelle)].join(' ').toLowerCase().includes(q)))
  const list = base.filter(x => f.kat === 'alle' || x.kat === f.kat).sort((a, b) => (b.datum || '').localeCompare(a.datum || ''))
  const summe = list.reduce((a, x) => a + (+x.betrag || 0), 0)
  const aktiv = JSON.stringify(f) !== JSON.stringify(DEF)
  const bewirt = list.filter(bewirtungOffen).length
  const T = today(), monat = T.slice(0, 7)
  const monatSumme = fertig.filter(x => (x.datum || '').startsWith(monat)).reduce((a, x) => a + (+x.betrag || 0), 0)
  const ordnerMit = ordner(S).map(([id, name]) => ({ id, name, n: fertig.filter(x => x.baustelle === id).length })).filter(o => o.n)

  const zeit = (k: 'monat' | 'vormonat' | '30') => {
    const d = new Date()
    if (k === '30') return set({ von: addDays(T, -30), bis: T })
    if (k === 'monat') return set({ von: monat + '-01', bis: T })
    const v = new Date(d.getFullYear(), d.getMonth() - 1, 1), e = new Date(d.getFullYear(), d.getMonth(), 0)
    const iso = (x: Date) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
    set({ von: iso(v), bis: iso(e) })
  }
  const csv = () => {
    const esc = (s: unknown) => '"' + String(s ?? '').replace(/"/g, '""') + '"'
    const rows = [['Datum', 'Händler', 'Kategorie', 'Konto (SKR03)', 'Mitarbeiter', 'Ordner', 'Notiz', 'Betrag'].map(esc).join(';'),
      ...list.map(x => [dfmt(x.datum), x.haendler, x.kat, KONTO[x.kat] || '', maOf(S, x.mid).name, ordnerName(S, x.baustelle), x.text || '', f2(x.betrag).replace('.', ',')].map(esc).join(';')),
      ['', '', '', '', '', '', 'Summe', f2(summe).replace('.', ',')].map(esc).join(';')]
    saveBlob('belege-' + (f.kat === 'alle' ? 'alle' : f.kat.toLowerCase().replace(/\W+/g, '-')) + '-' + T + '.csv', new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    toast.success(list.length + ' Belege als CSV exportiert')
  }
  const setFeld = (id: string, k: string, v: string) => update(S => { const y = (S.belege || []).find((z: Any) => z.id === id); if (y) y[k] = v })

  return <>
    <PageHeader title="Belege" description="Kassenbons vom Team. Das Programm ordnet sie selbst der richtigen Baustelle zu. Du kümmerst dich nur um die, bei denen es unsicher ist."
      actions={<><Button variant="outline" onClick={csv} disabled={!list.length}><Download />CSV für die Steuerberatung</Button><Button onClick={() => setNeu(true)}><Camera />Beleg hinzufügen</Button></>} />

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="Braucht deine Hilfe" value={offen.length} icon={Sparkles} tone={offen.length ? 'warning' : 'success'} hint={offen.length ? 'nicht sicher zugeordnet' : 'alles zugeordnet'} />
      <Stat label="Belege gesamt" value={fertig.length} icon={Receipt} hint={ordnerMit.length + ' Ordner'} />
      <Stat label={'Ausgaben ' + new Date().toLocaleDateString('de-DE', { month: 'long' })} value={eur(monatSumme)} icon={FolderOpen} hint="brutto, alle Kategorien" onClick={() => zeit('monat')} />
      <Stat label="Bewirtung ohne Angaben" value={fertig.filter(bewirtungOffen).length} icon={AlertTriangle} tone={fertig.some(bewirtungOffen) ? 'destructive' : 'default'} hint="Anlass und Teilnehmer fehlen" onClick={() => set({ ...DEF, kat: 'Restaurant' })} />
    </div>

    {offen.length > 0 && <Card className="mt-6 border-warning/60">
      <CardHeader><CardTitle>Braucht deine Hilfe</CardTitle><CardDescription>Prüfe den Vorschlag, trag fehlende Beträge ein und klick auf „Zuordnen“.</CardDescription></CardHeader>
      <CardContent className="grid gap-3">{offen.map(x => <OffenKarte key={x.id} x={x} />)}</CardContent>
    </Card>}

    <Card className="mt-6">
      <CardHeader className="gap-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kategorie filtern">
          {['alle', ...KAT].map(k => { const n = k === 'alle' ? base.length : base.filter(x => x.kat === k).length; if (k !== 'alle' && !n && f.kat !== k) return null
            return <button key={k} onClick={() => set({ kat: k })} aria-pressed={f.kat === k} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40', f.kat === k ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')}>{k === 'alle' ? 'Alle' : k}<span className={cn('text-xs tabular', f.kat === k ? 'opacity-80' : 'text-muted-foreground')}>{n}</span></button> })}
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-[1.3fr_1fr_1fr_150px_150px]">
          <div className="relative col-span-2 lg:col-span-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Händler, Notiz, Baustelle …" value={f.q} onChange={e => set({ q: e.target.value })} aria-label="Belege durchsuchen" /></div>
          <Select value={f.mid} onChange={v => set({ mid: v })} options={[{ value: '', label: 'Alle Mitarbeiter' }, ...(S.mitarbeiter || []).map((m: Any) => ({ value: m.id, label: m.name }))]} aria-label="Mitarbeiter" className="col-span-2 sm:col-span-1" />
          <Select value={f.ordner} onChange={v => set({ ordner: v })} options={[{ value: '', label: 'Alle Ordner' }, ...ordnerMit.map(o => ({ value: o.id, label: o.name + ' (' + o.n + ')' }))]} aria-label="Ordner" className="col-span-2 sm:col-span-1" />
          <Input type="date" value={f.von} onChange={e => set({ von: e.target.value })} aria-label="Von" />
          <Input type="date" value={f.bis} onChange={e => set({ bis: e.target.value })} aria-label="Bis" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Zeitraum:</span>
          <Button size="sm" variant="ghost" onClick={() => zeit('monat')}>Dieser Monat</Button>
          <Button size="sm" variant="ghost" onClick={() => zeit('vormonat')}>Letzter Monat</Button>
          <Button size="sm" variant="ghost" onClick={() => zeit('30')}>Letzte 30 Tage</Button>
          {aktiv && <Button size="sm" variant="outline" onClick={() => setF(DEF)}><RotateCcw />Filter zurücksetzen</Button>}
          <span className="ml-auto font-medium tabular">{list.length} {list.length === 1 ? 'Beleg' : 'Belege'} · {eur(summe)}</span>
        </div>
        {bewirt > 0 && <p className="flex items-start gap-2 rounded-md bg-destructive/10 p-2.5 text-sm text-destructive"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{bewirt} {bewirt === 1 ? 'Bewirtungsbeleg hat' : 'Bewirtungsbelege haben'} noch keinen Anlass und keine Teilnehmer. Bitte in der Spalte „Notiz“ ergänzen.</p>}
      </CardHeader>
      {list.length ? <><div className="divide-y border-t md:hidden">{list.map(x => <MobilZeile key={x.id} x={x} onFeld={setFeld} />)}</div><div className="hidden md:block"><Table>
        <THead><TR><TH className="w-14"></TH><TH>Datum</TH><TH>Händler</TH><TH>Kategorie</TH><TH className="hidden lg:table-cell">Mitarbeiter</TH><TH className="hidden md:table-cell">Ordner</TH><TH>Notiz</TH><TH className="text-right">Betrag</TH></TR></THead>
        <TBody>{list.map(x => <TR key={x.id}>
          <TD><Thumb x={x} /></TD>
          <TD className="whitespace-nowrap font-mono text-xs">{dfmt(x.datum)}</TD>
          <TD><div className="font-medium">{x.haendler}</div>{x.auto && <span title={x.autoWhy} className="text-xs text-muted-foreground">automatisch zugeordnet</span>}</TD>
          <TD className="min-w-36"><Select value={x.kat} onChange={v => setFeld(x.id, 'kat', v)} options={katOpts} aria-label={'Kategorie ' + x.haendler} className="h-8" /></TD>
          <TD className="hidden lg:table-cell">{maOf(S, x.mid).name}</TD>
          <TD className="hidden text-muted-foreground md:table-cell">{ordnerName(S, x.baustelle)}</TD>
          <TD className="min-w-44"><NotizInput x={x} onSave={v => setFeld(x.id, 'text', v)} /></TD>
          <TD className="text-right font-medium tabular">{eur(x.betrag)}</TD>
        </TR>)}</TBody>
      </Table></div></> : <CardContent><Empty icon={Receipt} title={aktiv ? 'Keine Belege für diesen Filter' : 'Noch keine Belege'} text={aktiv ? 'Ändere den Filter oder setze ihn zurück.' : 'Mitarbeiter schicken Belege per App oder Chat. Du kannst sie auch hier hochladen.'} action={aktiv ? <Button variant="outline" onClick={() => setF(DEF)}><RotateCcw />Zurücksetzen</Button> : <Button onClick={() => setNeu(true)}><Camera />Beleg hinzufügen</Button>} className="border-0" /></CardContent>}
      {list.length > 0 && <div className="flex flex-wrap gap-x-5 gap-y-1 border-t px-6 py-3 text-xs text-muted-foreground">
        {KAT.map(k => { const s = list.filter(x => x.kat === k).reduce((a, x) => a + (+x.betrag || 0), 0); return s ? <span key={k}>{k} <span className="font-medium text-foreground tabular">{eur(s)}</span> <span className="font-mono">· {KONTO[k]}</span></span> : null })}
      </div>}
    </Card>
    <Hochladen open={neu} onOpenChange={setNeu} />
  </>
}

function MobilZeile({ x, onFeld }: { x: Any; onFeld: (id: string, k: string, v: string) => void }) {
  const { S } = useStore()
  return <div className="grid min-w-0 grid-cols-1 gap-2 px-4 py-3">
    <div className="flex min-w-0 items-start gap-3"><Thumb x={x} />
      <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><span className="truncate font-medium">{x.haendler}</span><span className="shrink-0 font-medium tabular">{eur(x.betrag)}</span></div>
        <div className="truncate text-xs text-muted-foreground">{dfmt(x.datum)} · {maOf(S, x.mid).name} · {ordnerName(S, x.baustelle)}</div></div></div>
    <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-2"><Select value={x.kat} onChange={v => onFeld(x.id, 'kat', v)} options={katOpts} aria-label={'Kategorie ' + x.haendler} className="h-8" /><NotizInput x={x} onSave={v => onFeld(x.id, 'text', v)} /></div>
  </div>
}

/* Notiz erst beim Verlassen speichern, damit nicht bei jedem Tastendruck synchronisiert wird */
function NotizInput({ x, onSave }: { x: Any; onSave: (v: string) => void }) {
  const [v, setV] = React.useState(x.text || '')
  React.useEffect(() => setV(x.text || ''), [x.text])
  const warn = bewirtungOffen({ ...x, text: v })
  return <Input value={v} onChange={e => setV(e.target.value)} onBlur={() => { const t = v.trim().slice(0, 200); if (t !== (x.text || '')) onSave(t) }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
    placeholder={x.kat === 'Restaurant' ? 'Anlass, Teilnehmer' : 'Notiz'} aria-label={'Notiz ' + x.haendler} aria-invalid={warn || undefined} className={cn('h-8', warn && 'border-destructive')} />
}
