import * as React from 'react'
import { Building2, Copy, Download, KeyRound, Lock, Receipt, Save, ShieldCheck, Unlock, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { useStore, update, apiJson } from '@/core/store'
import { DEF_SET, FIRMA_FELDER, firmaLuecken, firmaOf, ROLES, type Any } from '@/core/helpers'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/misc'
import { PageHeader } from '@/components/ui/page'
import { Select } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { useRolle } from '@/components/shell'

/* Speichern-Leiste, die nur erscheint, wenn etwas geändert wurde */
function SaveBar({ dirty, onSave, onReset }: { dirty: boolean; onSave: () => void; onReset: () => void }) {
  if (!dirty) return null
  return <div className="sticky bottom-4 z-10 mt-4 flex items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur">
    <span className="text-sm text-muted-foreground">Du hast Änderungen, die noch nicht gespeichert sind.</span>
    <div className="flex gap-2"><Button variant="ghost" onClick={onReset}>Verwerfen</Button><Button onClick={onSave}><Save />Speichern</Button></div>
  </div>
}

function Firma() {
  const { S } = useStore()
  const init = () => ({ ...firmaOf(S), ...(S.settings.firma || {}) })
  const [f, setF] = React.useState<Any>(init)
  const dirty = JSON.stringify(f) !== JSON.stringify(init())
  const L = firmaLuecken({ ...firmaOf(S), ...f })
  const save = () => { update(S => { S.settings.firma = Object.fromEntries(FIRMA_FELDER.map(([k]) => [k, String(f[k] || '').trim()])) }); toast.success('Firmendaten gespeichert. Rechnungen und Impressum nutzen sie ab sofort.') }
  return <Card>
    <CardHeader><CardTitle>Firmendaten</CardTitle><CardDescription>Stehen auf jedem Angebot, jeder Rechnung und im Impressum. Bitte genau so wie im Handelsregister.</CardDescription></CardHeader>
    <CardContent className="grid gap-4">
      {L.length > 0 ? <p className="rounded-md bg-warning/20 p-3 text-sm"><span className="font-medium">Noch Platzhalter:</span> {L.join(', ')}. Ohne diese Angaben sind Rechnungen nicht ordnungsgemäß.</p>
        : <p className="flex items-center gap-2 rounded-md bg-success/15 p-3 text-sm"><ShieldCheck className="size-4" />Alle Pflichtangaben sind ausgefüllt.</p>}
      <div className="grid gap-3 sm:grid-cols-2">{FIRMA_FELDER.map(([k, label, hint]) => <Field key={k} label={<>{label}{hint && <span className="font-normal text-muted-foreground"> · {hint}</span>}</>} htmlFor={'fi-' + k}><Input id={'fi-' + k} value={f[k] || ''} onChange={e => setF((x: Any) => ({ ...x, [k]: e.target.value }))} /></Field>)}</div>
      <SaveBar dirty={dirty} onSave={save} onReset={() => setF(init())} />
    </CardContent>
  </Card>
}

const NUM: [string, string, string][] = [
  ['mwst', 'Umsatzsteuer', '%'], ['zahlungsziel', 'Zahlungsziel', 'Tage'], ['stundensatz', 'Stundensatz', '€/Std'], ['wartezeit', 'Wartezeit', '€/Std'],
  ['preisFraesen', 'Fräsen', '€/m²·cm'], ['preisBeton', 'Strahlen Beton', '€/m²'], ['preisStahl', 'Strahlen Stahl', '€/m²'], ['zuschlagBeschichtung', 'Zuschlag Beschichtung', '€/m²'],
  ['entsorgung', 'Entsorgung', '€/m²'], ['einrichtung', 'Baustelleneinrichtung', '€'], ['aggregat', 'Stromaggregat', '€/Tag'], ['container', 'Container', '€'],
  ['barSchwelle', 'Bargeld: Hinweis ab', '€'], ['barLimit', 'Bargeld: Grenze', '€'],
]
function Preise() {
  const { S } = useStore()
  const init = () => Object.fromEntries([...NUM.map(([k]) => [k, String(S.settings[k] ?? DEF_SET[k] ?? '').replace('.', ',')]), ['format', S.settings.format || 'XRechnung'], ['autoBuchen', S.settings.autoBuchen !== false]])
  const [f, setF] = React.useState<Any>(init)
  const dirty = JSON.stringify(f) !== JSON.stringify(init())
  const save = () => { update(S => { NUM.forEach(([k]) => { const n = parseFloat(String(f[k]).replace(/\./g, '').replace(',', '.')); if (isFinite(n)) S.settings[k] = n }); S.settings.format = f.format; S.settings.autoBuchen = !!f.autoBuchen }); toast.success('Preise und Regeln gespeichert') }
  return <Card>
    <CardHeader><CardTitle>Preise und Rechnung</CardTitle><CardDescription>Grundlage für die automatische Kalkulation von Angeboten. Netto-Preise.</CardDescription></CardHeader>
    <CardContent className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{NUM.map(([k, label, unit]) => <Field key={k} label={label} htmlFor={'pr-' + k}><div className="relative"><Input id={'pr-' + k} inputMode="decimal" value={f[k]} onChange={e => setF((x: Any) => ({ ...x, [k]: e.target.value }))} className="pr-16 tabular" /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span></div></Field>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="E-Rechnungsformat"><Select value={f.format} onChange={v => setF((x: Any) => ({ ...x, format: v }))} options={['XRechnung', 'ZUGFeRD'].map(v => ({ value: v, label: v }))} aria-label="E-Rechnungsformat" /></Field>
        <label className="flex items-start gap-3 rounded-lg border p-3 text-sm sm:mt-5"><Checkbox checked={!!f.autoBuchen} onCheckedChange={c => setF((x: Any) => ({ ...x, autoBuchen: !!c }))} className="mt-0.5" /><span><span className="font-medium">Belege automatisch zuordnen</span><br /><span className="text-muted-foreground">Kassenbons mit Betrag landen ohne Rückfrage auf der passenden Baustelle.</span></span></label>
      </div>
      <SaveBar dirty={dirty} onSave={save} onReset={() => setF(init())} />
    </CardContent>
  </Card>
}

function Datenschutz() {
  const { S } = useStore()
  const K = ['dsbName', 'dsbKontakt', 'aufsicht', 'fbNr', 'fbGueltig'] as const
  const init = () => Object.fromEntries(K.map(k => [k, S.settings[k] ?? DEF_SET[k] ?? '']))
  const [f, setF] = React.useState<Any>(init)
  const dirty = JSON.stringify(f) !== JSON.stringify(init())
  const set = (k: string, v: string) => setF((x: Any) => ({ ...x, [k]: v }))
  const save = () => { update(S => { K.forEach(k => { S.settings[k] = String(f[k] || '').trim() }) }); toast.success('Gespeichert') }
  return <Card>
    <CardHeader><CardTitle>Datenschutz und Nachweise</CardTitle><CardDescription>Erscheint in der Datenschutzerklärung und in den Hinweisen für Mitarbeiter.</CardDescription></CardHeader>
    <CardContent className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Datenschutzbeauftragte/r" htmlFor="ds-n" hint="Pflicht ab 20 Personen, die regelmäßig mit Daten arbeiten"><Input id="ds-n" value={f.dsbName} onChange={e => set('dsbName', e.target.value)} /></Field>
        <Field label="Kontakt" htmlFor="ds-k" hint="E-Mail oder Telefon"><Input id="ds-k" value={f.dsbKontakt} onChange={e => set('dsbKontakt', e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Zuständige Aufsichtsbehörde" htmlFor="ds-a"><Textarea id="ds-a" value={f.aufsicht} onChange={e => set('aufsicht', e.target.value)} className="min-h-20" /></Field></div>
        <Field label="Fachbetrieb-Nr. (WHG)" htmlFor="ds-f"><Input id="ds-f" value={f.fbNr} onChange={e => set('fbNr', e.target.value)} /></Field>
        <Field label="Zertifikat gültig bis" htmlFor="ds-g"><Input id="ds-g" type="date" value={f.fbGueltig} onChange={e => set('fbGueltig', e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2 text-sm"><Button variant="outline" size="sm" asChild><a href="/impressum" target="_blank" rel="noopener">Impressum ansehen</a></Button><Button variant="outline" size="sm" asChild><a href="/datenschutz" target="_blank" rel="noopener">Datenschutzerklärung ansehen</a></Button></div>
      <SaveBar dirty={dirty} onSave={save} onReset={() => setF(init())} />
    </CardContent>
  </Card>
}

function Zugaenge() {
  const { S, session } = useStore()
  const [list, setList] = React.useState<Any[] | null>(null)
  const [neu, setNeu] = React.useState(false)
  const [f, setF] = React.useState({ name: '', rolle: 'Buchhaltung', mid: '' })
  const [pass, setPass] = React.useState<Any>(null)
  const [err, setErr] = React.useState('')
  const load = React.useCallback(() => { apiJson('users').then(setList).catch(e => { setList([]); setErr(e.message) }) }, [])
  React.useEffect(load, [load])
  const ma: Any[] = S.mitarbeiter || []
  const anlegen = async (body: Any) => { setErr(''); try { const j = await apiJson('users', body); setPass(j); setNeu(false); load() } catch (e) { setErr((e as Error).message) } }
  const aktiv = async (name: string, a: boolean) => { try { await apiJson('users/aktiv', { name, aktiv: a }); toast.success(a ? 'Zugang entsperrt' : 'Zugang gesperrt'); load() } catch (e) { toast.error((e as Error).message) } }
  return <Card className="overflow-hidden">
    <CardHeader className="flex-row items-start justify-between gap-4"><div className="grid gap-1"><CardTitle>Zugänge</CardTitle><CardDescription>Wer sich anmelden darf und mit welcher Rolle. Mitarbeiter lädst du besser unter „Mitarbeiter“ ein.</CardDescription></div><Button onClick={() => setNeu(true)}><UserPlus />Zugang anlegen</Button></CardHeader>
    {err && <p role="alert" className="px-6 pb-3 text-sm text-destructive">{err}</p>}
    {list === null ? <p className="p-6 text-sm text-muted-foreground">Lädt …</p> : <Table>
      <THead><TR><TH>Name</TH><TH>Rolle</TH><TH className="hidden sm:table-cell">Mitarbeiter</TH><TH>Status</TH><TH></TH></TR></THead>
      <TBody>{list.map(u => <TR key={u.name}>
        <TD className="font-medium">{u.name}{u.name === session.user && <span className="ml-2 text-xs text-muted-foreground">(du)</span>}</TD>
        <TD>{u.rolle}</TD>
        <TD className="hidden text-muted-foreground sm:table-cell">{u.mid ? (ma.find(m => m.id === u.mid)?.name || u.mid) : '–'}</TD>
        <TD>{u.aktiv ? <Badge variant="success">aktiv</Badge> : <Badge variant="destructive">gesperrt</Badge>}</TD>
        <TD className="whitespace-nowrap text-right">{u.name !== session.user && <>
          <Button size="sm" variant="ghost" onClick={() => anlegen({ name: u.name, rolle: u.rolle, mid: u.mid })} title="Neues Passwort erzeugen"><KeyRound />Neues Passwort</Button>
          <Button size="sm" variant="ghost" onClick={() => aktiv(u.name, !u.aktiv)}>{u.aktiv ? <><Lock />Sperren</> : <><Unlock />Entsperren</>}</Button>
        </>}</TD>
      </TR>)}</TBody></Table>}
    <Dialog open={neu} onOpenChange={setNeu}><DialogContent title="Zugang anlegen" description="Das Programm erzeugt ein sicheres Passwort. Du siehst es einmal und gibst es persönlich weiter.">
      <div className="grid gap-3">
        <Field label="Name zum Anmelden" htmlFor="zg-n"><Input id="zg-n" value={f.name} onChange={e => setF(x => ({ ...x, name: e.target.value }))} autoComplete="off" /></Field>
        <Field label="Rolle"><Select value={f.rolle} onChange={v => setF(x => ({ ...x, rolle: v }))} options={Object.keys(ROLES).map(r => ({ value: r, label: r }))} aria-label="Rolle" /></Field>
        <Field label="Gehört zu Mitarbeiter" hint={f.rolle === 'Mitarbeiter' ? 'Pflicht für die Rolle Mitarbeiter' : 'optional'}><Select value={f.mid} onChange={v => setF(x => ({ ...x, mid: v, name: x.name || ma.find(m => m.id === v)?.name || '' }))} options={[{ value: '', label: 'Keiner' }, ...ma.map(m => ({ value: m.id, label: m.name }))]} aria-label="Mitarbeiter" /></Field>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setNeu(false)}>Abbrechen</Button><Button onClick={() => anlegen(f)}><UserPlus />Anlegen</Button></div>
      </div>
    </DialogContent></Dialog>
    <Dialog open={!!pass} onOpenChange={o => { if (!o) setPass(null) }}><DialogContent title={pass?.neu ? 'Zugang für ' + pass?.name + ' angelegt' : 'Neues Passwort für ' + pass?.name} description="Das Passwort wird nur jetzt angezeigt. Gib es persönlich weiter, nicht per E-Mail.">
      <div className="flex items-center gap-2 rounded-lg border bg-muted/60 p-3"><code className="flex-1 font-mono text-lg tracking-wider">{pass?.pass}</code><Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(pass?.pass || '').then(() => toast.success('Kopiert'))}><Copy />Kopieren</Button></div>
      <div className="flex justify-end"><Button onClick={() => setPass(null)}>Verstanden</Button></div>
    </DialogContent></Dialog>
  </Card>
}

function Daten() {
  const { session } = useStore()
  return <Card><CardHeader><CardTitle>Datensicherung</CardTitle><CardDescription>Lade den gesamten Datenstand als Datei herunter, z. B. für die eigene Ablage. Jede Änderung wird außerdem auf dem Server mit Verlauf gespeichert.</CardDescription></CardHeader>
    <CardContent><Button variant="outline" asChild><a href={'/api/export/' + (session.tenants[0] || 'bf')}><Download />Export herunterladen</a></Button></CardContent></Card>
}

export function Einstellungen({ param }: { param: string }) {
  const { session } = useStore()
  const rolle = useRolle()
  const gf = rolle === 'Geschäftsführung'
  const srv = session.on && !!session.user && gf
  const tab = ['firma', 'preise', 'datenschutz', 'zugaenge', 'daten'].includes(param) ? param : 'firma'
  return <>
    <PageHeader title="Einstellungen" description="Firmendaten, Preise und wer Zugriff hat. Einmal richtig eintragen, dann läuft der Rest automatisch." />
    <Tabs value={tab} onValueChange={v => { location.hash = '/einstellungen/' + v }}>
      <TabsList className="mb-4 flex-wrap">
        <TabsTrigger value="firma"><Building2 />Firma</TabsTrigger>
        <TabsTrigger value="preise"><Receipt />Preise</TabsTrigger>
        <TabsTrigger value="datenschutz"><ShieldCheck />Datenschutz</TabsTrigger>
        {srv && <TabsTrigger value="zugaenge"><KeyRound />Zugänge</TabsTrigger>}
        {srv && <TabsTrigger value="daten"><Download />Daten</TabsTrigger>}
      </TabsList>
      <TabsContent value="firma"><Firma /></TabsContent>
      <TabsContent value="preise"><Preise /></TabsContent>
      <TabsContent value="datenschutz"><Datenschutz /></TabsContent>
      {srv && <TabsContent value="zugaenge"><Zugaenge /></TabsContent>}
      {srv && <TabsContent value="daten"><Daten /></TabsContent>}
    </Tabs>
  </>
}
