/* Datenstand und Server-Abgleich. Gleiches Protokoll wie die klassische Ansicht:
   GET/PUT /api/state/<firma> mit Versionsnummer; bei 409 Drei-Wege-Zusammenführung. */
import { useSyncExternalStore } from 'react'
import { emptyState, merge3, migrate, type Any } from './helpers'

export type Session = { on: boolean; checked: boolean; user: string; rolle: string; mid: string; smtp: boolean; tenants: string[] }
export type Sync = { status: 'idle' | 'loading' | 'saving' | 'saved' | 'offline' | 'error' | 'merged'; at?: number; msg?: string }

const FIRMA_ID = 'bf'
const KEY = 'betonfraesen-v9-' + FIRMA_ID   // gleicher Schlüssel wie klassisch: im Browser derselbe Stand

let S: Any = load() || emptyState()
migrate(S)
let session: Session = { on: false, checked: false, user: '', rolle: '', mid: '', smtp: false, tenants: ['bf'] }
let sync: Sync = { status: 'idle' }
let ver = 0, base: string | null = null, timer: ReturnType<typeof setTimeout> | null = null, busy = false, again = false
let tick = 0
const listeners = new Set<() => void>()
const emit = () => { tick++; listeners.forEach(l => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }

function load() { try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null } catch { return null } }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* voll oder gesperrt */ } }

export const getS = () => S
export const getSession = () => session
export const getSync = () => sync
export function useStore() { useSyncExternalStore(subscribe, () => tick); return { S, session, sync } }

/* Änderung: fn verändert den Stand direkt, danach speichern und (im Server-Modus) verzögert hochladen */
export function update(fn: (S: Any) => void) { fn(S); persist(); emit(); queue() }

function setSync(s: Sync) { sync = s; emit() }
const fill = (d: Any) => d && d.nurMitarbeiter ? Object.assign(emptyState(), d) : d

async function api(path: string, init?: RequestInit) {
  const r = await fetch('/api/' + path, { credentials: 'same-origin', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } })
  const j = await r.json().catch(() => ({}))
  return { r, j }
}
export async function apiJson(path: string, body?: unknown) {
  const { r, j } = await api(path, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) })
  if (!r.ok) throw new Error(j.error || 'Fehler ' + r.status)
  return j
}

export async function boot() {
  try {
    const { r, j } = await api('health')
    if (!r.ok && r.status !== 503 || !j || j.app !== 'ard-betriebssystem') throw new Error('kein Server')
    session = { on: true, checked: true, user: j.user || '', rolle: j.rolle || '', mid: j.mid || '', smtp: !!j.smtp, tenants: j.tenants || ['bf'] }
    remember()
    emit()
    if (session.user) await pull()
  } catch {
    // Kein Netz, aber hier war schon jemand angemeldet: mit dem Stand im Browser weiterarbeiten, später nachspeichern
    const m = recall()
    if (m && m.user) { session = { ...session, ...m, on: true, checked: true }; base = JSON.stringify(S); sync = { status: 'offline' }; emit(); return }   // base: beim Hochladen sauber zusammenführen
    session = { ...session, on: false, checked: true }; emit()   // ohne Server: nur im Browser (Vorschau)
  }
}
const SKEY = 'bf-sitzung'
function remember() { try { if (session.user) localStorage.setItem(SKEY, JSON.stringify({ user: session.user, rolle: session.rolle, mid: session.mid, tenants: session.tenants })); else localStorage.removeItem(SKEY) } catch { /* egal */ } }
function recall(): Partial<Session> | null { try { return JSON.parse(localStorage.getItem(SKEY) || 'null') } catch { return null } }
export async function login(name: string, pass: string) {
  const { r, j } = await api('login', { method: 'POST', body: JSON.stringify({ name, pass }) })
  if (!r.ok) throw new Error(j.error || 'Anmeldung fehlgeschlagen.')
  session = { ...session, user: j.user, rolle: j.rolle, mid: j.mid || '' }; remember(); emit()
  await pull()
}
export async function logout() {
  try { await api('logout', { method: 'POST' }) } catch { /* egal */ }
  try { localStorage.removeItem(KEY) } catch { /* egal */ }
  S = migrate(emptyState()); base = null; ver = 0
  session = { ...session, user: '', rolle: '', mid: '' }; remember(); setSync({ status: 'idle' })
}
export async function pull() {
  setSync({ status: 'loading' })
  try {
    const { r, j } = await api('state/' + FIRMA_ID)
    if (r.status === 401) { session = { ...session, user: '' }; setSync({ status: 'idle' }); return }
    ver = j.version || 0
    if (j.data) { base = JSON.stringify(j.data); S = migrate(fill(j.data)); persist(); setSync({ status: 'saved', at: Date.now() }) }
    else await push()
  } catch { setSync({ status: 'offline' }) }
}
function queue() { if (!session.on || !session.user) return; if (timer) clearTimeout(timer); timer = setTimeout(push, 1000) }
export async function push() {
  if (!session.on || !session.user) return
  if (busy) { again = true; return }
  busy = true; setSync({ status: 'saving' })
  const sent = JSON.stringify(S)
  try {
    const { r, j } = await api('state/' + FIRMA_ID, { method: 'PUT', body: JSON.stringify({ data: JSON.parse(sent), version: ver }) })
    if (r.status === 401) { session = { ...session, user: '' }; setSync({ status: 'error', msg: 'Sitzung abgelaufen. Deine Änderung ist im Browser gespeichert.' }) }
    else if (r.status === 409) {
      const theirs = j.data, c = { n: 0 }; ver = j.version || 0
      if (theirs) {
        const mine = JSON.parse(JSON.stringify(S))
        S = migrate(fill(base ? merge3(JSON.parse(base), mine, JSON.parse(JSON.stringify(theirs)), c) : theirs))
        if (!base) c.n = 1
        if (c.n) try { localStorage.setItem('betonfraesen-konflikt-' + FIRMA_ID, JSON.stringify({ am: new Date().toISOString(), stand: mine })) } catch { /* egal */ }
        base = JSON.stringify(theirs); persist()
        setSync({ status: 'merged', at: Date.now(), msg: c.n ? `Gleichzeitig gespeichert: zusammengeführt, bei ${c.n} widersprüchlichen Angaben gilt die Fassung des Kollegen.` : 'Mit Änderungen eines Kollegen zusammengeführt.' })
        again = true
      }
    } else if (!r.ok) setSync({ status: 'error', msg: j.error || 'Fehler ' + r.status })
    else { ver = j.version; base = sent; setSync({ status: 'saved', at: Date.now() }) }
  } catch { setSync({ status: 'offline' }) }
  busy = false
  if (again) { again = false; queue() }
}
if (typeof window !== 'undefined') {
  // Wieder Netz: erst den Stand aus dem Browser hochladen (inkl. allem, was offline erfasst wurde), dann Bescheid geben
  window.addEventListener('online', async () => {
    if (!session.on || !session.user) return
    await push()
    window.dispatchEvent(new Event('bf-wieder-online'))
  })
  /* Änderungen aus einem eingebetteten Bereich oder einem zweiten Tab übernehmen (gleicher Browser-Speicher) */
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return
    try { S = migrate(JSON.parse(e.newValue)); emit() } catch { /* unvollständig geschrieben: beim nächsten Mal */ }
  })
}
/* Statusmeldung des eingebetteten Bereichs („gespeichert 12:03“, „offline …“) in die Anzeige oben übernehmen */
export function frameSync(text: string) {
  const t = String(text || '')
  const st: Sync['status'] | null = /^Fehler/.test(t) ? 'error' : /offline/.test(t) ? 'offline' : /zusammengeführt|Kollege/.test(t) ? 'merged' : /gespeichert/.test(t) ? 'saved' : /speichert|lädt|erste/.test(t) ? 'saving' : null
  if (st) setSync({ status: st, at: Date.now(), msg: st === 'error' || st === 'merged' ? t : undefined })
}
