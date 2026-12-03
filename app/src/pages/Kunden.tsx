import * as React from 'react'
import { BadgeCheck, Search, Users, Save, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useStore, update } from '@/core/store'
import { go, classic } from '@/core/router'
import { dfmt, eur, kName, sums, type Any } from '@/core/helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, SheetContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Checkbox, Avatar } from '@/components/ui/misc'
import { Empty, PageHeader } from '@/components/ui/page'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { StatusBadge } from './Vorgaenge'

const kid = (k: Any) => String(k.nr || k.key || kName(k))

function KundeSheet({ k, onClose }: { k: Any; onClose: () => void }) {
  const { S } = useStore()
  const [f, setF] = React.useState<Any>(() => ({ ...k }))
  const set = (key: string, val: unknown) => setF((x: Any) => ({ ...x, [key]: val }))
  const vs = (S.vorgaenge || []).filter((v: Any) => v.kid === k.nr || (k.mail && v.kunde?.mail?.toLowerCase() === String(k.mail).toLowerCase()))
  const umsatz = vs.filter((v: Any) => v.nr?.RE).reduce((a: number, v: Any) => a + sums(v, S.settings.mwst).netto, 0)
  const save = () => {
    let n = 0
    update(S => {
      const c = (S.kunden || []).find((x: Any) => kid(x) === kid(k)); if (c) Object.assign(c, f)
      // Offene Vorgänge bekommen die neuen Kontaktdaten. Gestellte Rechnungen bleiben, wie sie sind (festgeschrieben).
      const felder = ['typ', 'firma', 'name', 'tel', 'mail', 'strasse', 'plz', 'ort', 'ustid', 'bau13b']
      ;(S.vorgaenge || []).forEach((v: Any) => {
        if (v.nr?.RE || !v.kunde) return
        if (v.kid !== k.nr && !(k.mail && v.kunde.mail?.toLowerCase() === String(k.mail).toLowerCase())) return
        felder.forEach(x => { if (f[x] !== undefined) v.kunde[x] = f[x] }); n++
      })
    })
    toast.success('Kunde gespeichert', n ? { description: n === 1 ? 'Auch im offenen Vorgang übernommen.' : `Auch in ${n} offenen Vorgängen übernommen.` } : undefined); onClose()
  }
  const inp = (key: string, label: string, props: React.ComponentProps<'input'> = {}) => <Field label={label} htmlFor={'k-' + key}><Input id={'k-' + key} value={f[key] || ''} onChange={e => set(key, e.target.value)} {...props} /></Field>
  return <SheetContent title={kName(k)} description={`${k.nr || ''} · ${k.status || 'Interessent'} seit ${dfmt(k.seit)}`} className="max-w-lg">
    <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/60 p-3 text-sm">
      <div><div className="text-xs text-muted-foreground">Vorgänge</div><div className="font-semibold tabular">{vs.length}</div></div>
      <div><div className="text-xs text-muted-foreground">Umsatz netto</div><div className="font-semibold tabular">{eur(umsatz)}</div></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {f.typ === 'Firma' && inp('firma', 'Firma', { className: '' })}
      {inp('name', f.typ === 'Firma' ? 'Ansprechpartner' : 'Name')}
      {inp('tel', 'Telefon', { type: 'tel', inputMode: 'tel' })}
      {inp('mail', 'E-Mail', { type: 'email', inputMode: 'email' })}
      {inp('strasse', 'Straße')}
      <div className="grid grid-cols-[90px_1fr] gap-2">{inp('plz', 'PLZ', { inputMode: 'numeric' })}{inp('ort', 'Ort')}</div>
      {f.typ === 'Firma' && inp('ustid', 'USt-IdNr.')}
    </div>
    {f.typ === 'Firma' && <label className="flex items-start gap-3 rounded-lg border p-3 text-sm"><Checkbox checked={!!f.bau13b} onCheckedChange={c => set('bau13b', !!c)} className="mt-0.5" /><span><span className="font-medium">Erbringt selbst Bauleistungen (§ 13b UStG)</span><br /><span className="text-muted-foreground">Rechnungen über Bauleistungen dann ohne Umsatzsteuer mit Pflichthinweis.</span></span></label>}
    <label className="flex items-start gap-3 rounded-lg border p-3 text-sm"><Checkbox checked={!!f.geprueft} onCheckedChange={c => set('geprueft', !!c)} className="mt-0.5" /><span><span className="font-medium">Daten geprüft</span><br /><span className="text-muted-foreground">Vom Büro kontrolliert, z. B. nach automatischer Anlage.</span></span></label>
    {vs.length > 0 && <div className="grid gap-2"><div className="text-sm font-medium">Vorgänge</div>{vs.map((v: Any) => <button key={v.id} onClick={() => { onClose(); go('vorgang', v.id) }} className="flex items-center gap-3 rounded-md border p-2.5 text-left text-sm hover:bg-accent/50 cursor-pointer"><span className="grid flex-1"><span className="font-medium">{v.objekt || v.id}</span><span className="font-mono text-xs text-muted-foreground">{v.id}</span></span><StatusBadge v={v} /></button>)}</div>}
    <div className="mt-auto flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={onClose}>Abbrechen</Button><Button onClick={save}><Save />Speichern</Button></div>
  </SheetContent>
}

export function Kunden({ param }: { param: string }) {
  const { S } = useStore()
  const [tab, setTab] = React.useState('alle')
  const [q, setQ] = React.useState('')
  const all: Any[] = S.kunden || []
  const sel = param ? all.find(k => kid(k) === param || kName(k) === param) : null
  const ql = q.trim().toLowerCase()
  const list = all.filter(k => tab === 'alle' || (tab === 'kunde' ? k.status === 'Kunde' : tab === 'pruefen' ? !k.geprueft : k.status !== 'Kunde'))
    .filter(k => !ql || [kName(k), k.name, k.ort, k.mail, k.nr].join(' ').toLowerCase().includes(ql)).sort((a, b) => kName(a).localeCompare(kName(b), 'de'))
  const umsatz = (k: Any) => (S.vorgaenge || []).filter((v: Any) => v.kid === k.nr && v.nr?.RE).reduce((a: number, v: Any) => a + sums(v, S.settings.mwst).netto, 0)
  return <>
    <PageHeader title="Kunden" description="Kunden und Interessenten. Neue Kontakte legt das Programm aus Anfragen selbst an, du prüfst sie nur."
      actions={<Button asChild><a href={classic('kunden', 'neu')}><UserPlus />Neuer Kunde</a></Button>} />
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <Tabs value={tab} onValueChange={setTab}><TabsList>
        <TabsTrigger value="alle">Alle <span className="text-xs text-muted-foreground">{all.length}</span></TabsTrigger>
        <TabsTrigger value="kunde">Kunden <span className="text-xs text-muted-foreground">{all.filter(k => k.status === 'Kunde').length}</span></TabsTrigger>
        <TabsTrigger value="interessent">Interessenten</TabsTrigger>
        <TabsTrigger value="pruefen">Zu prüfen <span className="text-xs text-muted-foreground">{all.filter(k => !k.geprueft).length}</span></TabsTrigger>
      </TabsList></Tabs>
      <div className="relative md:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Name, Ort, E-Mail …" value={q} onChange={e => setQ(e.target.value)} aria-label="Kunden durchsuchen" /></div>
    </div>
    {list.length ? <Card className="overflow-hidden"><Table>
      <THead><TR><TH>Name</TH><TH className="hidden md:table-cell">Kontakt</TH><TH>Status</TH><TH className="hidden sm:table-cell">Seit</TH><TH className="text-right">Umsatz</TH></TR></THead>
      <TBody>{list.map(k => <TR key={kid(k)} className="cursor-pointer" onClick={() => go('kunden', kid(k))}>
        <TD><div className="flex items-center gap-3"><Avatar name={kName(k)} /><div><div className="font-medium">{kName(k)}</div><div className="text-xs text-muted-foreground">{[k.typ === 'Firma' ? k.name : '', k.ort].filter(Boolean).join(' · ')}</div></div></div></TD>
        <TD className="hidden text-muted-foreground md:table-cell"><div>{k.tel}</div><div className="text-xs">{k.mail}</div></TD>
        <TD><div className="flex flex-wrap gap-1"><Badge variant={k.status === 'Kunde' ? 'success' : 'secondary'}>{k.status || 'Interessent'}</Badge>{!k.geprueft && <Badge variant="warning">prüfen</Badge>}{k.bau13b && <Badge variant="outline">§ 13b</Badge>}</div></TD>
        <TD className="hidden text-muted-foreground sm:table-cell">{dfmt(k.seit)}</TD>
        <TD className="text-right tabular">{eur(umsatz(k))}</TD>
      </TR>)}</TBody></Table></Card>
      : <Empty icon={tab === 'pruefen' ? BadgeCheck : Users} title={all.length ? (tab === 'pruefen' ? 'Alles geprüft' : 'Keine Treffer') : 'Noch keine Kunden'} text={all.length ? undefined : 'Kunden entstehen automatisch aus Anfragen und Vorgängen.'} />}
    <Dialog open={!!sel} onOpenChange={o => { if (!o) go('kunden') }}>{sel && <KundeSheet key={kid(sel)} k={sel} onClose={() => go('kunden')} />}</Dialog>
  </>
}
