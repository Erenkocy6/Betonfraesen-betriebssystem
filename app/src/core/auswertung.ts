/* Kennzahlen, Nachkalkulation, Kalender und Stunden – alles aus dem vorhandenen Datenstand gerechnet, nichts geschätzt. */
import { addDays, dfmt, kName, maOf, sums, today, type Any } from './helpers'

const brutto = (S: Any, v: Any) => sums(v, S.settings.mwst).brutto
const netto = (S: Any, v: Any) => sums(v, S.settings.mwst).netto
export const monthKey = (iso: string) => String(iso || '').slice(0, 7)
export const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']
export const monthLabel = (k: string, long = false) => { const [y, m] = k.split('-'); return (long ? ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][+m - 1] : MONATE[+m - 1]) + ' ' + (long ? y : y.slice(2)) }
export function lastMonths(n: number, from = today()) {
  const d = new Date(from.slice(0, 7) + '-15T12:00:00'), out: string[] = []
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setMonth(d.getMonth() - i); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')) }
  return out
}
const daysBetween = (a: string, b: string) => Math.round((+new Date(b + 'T12:00:00') - +new Date(a + 'T12:00:00')) / 864e5)
const isWorkday = (iso: string) => { const w = new Date(iso + 'T12:00:00').getDay(); return w > 0 && w < 6 }
export function workdaysIn(von: string, bis: string) { const out: string[] = []; for (let d = von; d <= bis; d = addDays(d, 1)) if (isWorkday(d)) out.push(d); return out }

/* ---------- Kennzahlen ---------- */
export function kennzahlen(S: Any) {
  const V: Any[] = (S.vorgaenge || []).filter((v: Any) => !v.storniertKomplett)
  const t = today(), jahr = t.slice(0, 4), vj = String(+jahr - 1), bisHeuteVj = vj + t.slice(4)
  const re = V.filter(v => v.nr?.RE && v.dat?.RE)
  const umsatzJahr = re.filter(v => v.dat.RE.startsWith(jahr)).reduce((a, v) => a + netto(S, v), 0)
  const umsatzVj = re.filter(v => v.dat.RE.startsWith(vj) && v.dat.RE <= bisHeuteVj).reduce((a, v) => a + netto(S, v), 0)
  const offen = V.filter(v => v.status === 7)
  const ueber = offen.filter(v => v.dat?.faellig && v.dat.faellig < t)
  const pipeline = V.filter(v => v.status >= 3 && v.status <= 4 && v.pos?.length)
  const angebote12 = V.filter(v => v.dat?.AN && v.dat.AN >= addDays(t, -365))
  const zusagen12 = angebote12.filter(v => v.status >= 4)
  // Durchlaufzeit Anfrage → Rechnung (Tage), nur abgeschlossene
  const dl = re.filter(v => v.dat.V).map(v => daysBetween(v.dat.V, v.dat.RE)).filter(n => n >= 0)
  // Zahlungsdauer Rechnung → Zahlung
  const zd = V.filter(v => v.zahlung?.datum && v.dat?.RE).map(v => daysBetween(v.dat.RE, v.zahlung.datum)).filter(n => n >= 0)
  const avg = (a: number[]) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null
  return {
    jahr, umsatzJahr, umsatzVj, delta: umsatzVj ? (umsatzJahr - umsatzVj) / umsatzVj : null,
    offenSumme: offen.reduce((a, v) => a + brutto(S, v), 0), offenN: offen.length,
    ueberSumme: ueber.reduce((a, v) => a + brutto(S, v), 0), ueberN: ueber.length,
    pipelineSumme: pipeline.reduce((a, v) => a + netto(S, v), 0), pipelineN: pipeline.length,
    quote: angebote12.length ? zusagen12.length / angebote12.length : null, angeboteN: angebote12.length, zusagenN: zusagen12.length,
    durchlauf: avg(dl), zahlungsdauer: avg(zd),
  }
}
export function umsatzProMonat(S: Any, n = 12) {
  const ms = lastMonths(n), m: Record<string, number> = Object.fromEntries(ms.map(k => [k, 0]))
  ;(S.vorgaenge || []).forEach((v: Any) => { const k = monthKey(v.dat?.RE); if (v.nr?.RE && k in m) m[k] += netto(S, v) })
  return ms.map(k => ({ key: k, label: monthLabel(k), wert: Math.round(m[k] * 100) / 100 }))
}
export function pipelineStufen(S: Any) {
  const L = ['Anfrage', 'Klärung', 'Besichtigung', 'Angebot', 'Auftrag', 'Ausführung', 'Abnahme', 'Rechnung']
  return L.map((name, i) => { const vs = (S.vorgaenge || []).filter((v: Any) => v.status === i); return { name, status: i, n: vs.length, wert: vs.reduce((a: number, v: Any) => a + (v.pos?.length ? netto(S, v) : 0), 0) } })
}
export function offenePostenAlter(S: Any) {
  const t = today(), B = [{ name: 'Noch nicht fällig', min: -1e9, max: 0 }, { name: '1–30 Tage überfällig', min: 1, max: 30 }, { name: '31–60 Tage', min: 31, max: 60 }, { name: 'Über 60 Tage', min: 61, max: 1e9 }]
  return B.map(b => {
    const vs = (S.vorgaenge || []).filter((v: Any) => v.status === 7).filter((v: Any) => { const d = v.dat?.faellig ? daysBetween(v.dat.faellig, t) : 0; return d >= b.min && d <= b.max })
    return { name: b.name, n: vs.length, wert: vs.reduce((a: number, v: Any) => a + brutto(S, v), 0), vs }
  })
}
export function topKunden(S: Any, n = 5) {
  const m = new Map<string, { name: string; wert: number; n: number }>()
  ;(S.vorgaenge || []).filter((v: Any) => v.nr?.RE).forEach((v: Any) => { const name = kName(v.kunde) || 'Ohne Namen', x = m.get(name) || { name, wert: 0, n: 0 }; x.wert += netto(S, v); x.n++; m.set(name, x) })
  return [...m.values()].sort((a, b) => b.wert - a.wert).slice(0, n)
}

/* ---------- Nachkalkulation: Soll (Angebot) gegen Ist (Lohn aus Rapporten, Belege, Eingangsrechnungen, Hotels) ---------- */
export function nachkalkulation(S: Any) {
  const satz = +S.settings.stundensatz || 42
  const groups: { id: string; name: string; bids: string[]; vids: string[] }[] = (S.projekte || []).map((p: Any) => ({ id: p.id, name: p.name, bids: p.bids || [], vids: p.vids || [] }))
  // Einsätze ohne Projekt-Ordner trotzdem zeigen
  const inProj = new Set(groups.flatMap(g => g.bids))
  ;(S.baustellen || []).filter((b: Any) => !inProj.has(b.id)).forEach((b: Any) => {
    const vids = (S.vorgaenge || []).filter((v: Any) => v.bid === b.id || v.baustelle === b.id).map((v: Any) => v.id)
    groups.push({ id: b.id, name: b.name, bids: [b.id], vids })
  })
  return groups.map(g => {
    const vs = g.vids.map(id => (S.vorgaenge || []).find((v: Any) => v.id === id)).filter(Boolean)
    const soll = vs.reduce((a: number, v: Any) => a + (v.pos?.length ? netto(S, v) : 0), 0)
    const raps = (S.rapporte || []).filter((r: Any) => g.bids.includes(r.bid))
    const lohnH = raps.reduce((a: number, r: Any) => a + (+r.stunden || 0) * Math.max(1, (r.team || []).length), 0)
    const lohn = lohnH * satz
    const bel = (S.belege || []).filter((x: Any) => g.bids.includes(x.baustelle) && x.status === 'zugeordnet').reduce((a: number, x: Any) => a + (+x.betrag || 0) / 1.19, 0)
    const er = (S.eing || []).filter((x: Any) => g.bids.includes(x.baustelle)).reduce((a: number, x: Any) => a + (+x.betrag || 0) / (x.kat === 'Hotel' ? 1.07 : 1.19), 0)
    const hot = (S.hotels || []).filter((h: Any) => g.bids.includes(h.bid) && h.schritte?.gebucht && !(S.eing || []).some((e: Any) => e.baustelle === h.bid && e.kat === 'Hotel')).reduce((a: number, h: Any) => a + (+h.kosten || 0) / 1.07, 0)
    const ist = lohn + bel + er + hot
    const abgerechnet = vs.filter((v: Any) => v.nr?.RE).reduce((a: number, v: Any) => a + netto(S, v), 0)
    const erloes = abgerechnet || soll
    const db = erloes - ist
    const bs = g.bids.map(id => (S.baustellen || []).find((b: Any) => b.id === id)).filter(Boolean)
    const von = bs.map((b: Any) => b.von).sort()[0] || '', bis = bs.map((b: Any) => b.bis).sort().slice(-1)[0] || ''
    return { ...g, soll, lohnH, lohn, bel, er, hot, ist, abgerechnet, erloes, db, marge: erloes ? db / erloes : null, raps: raps.length, von, bis, offen: !abgerechnet }
  }).filter(x => x.soll || x.ist).sort((a, b) => (b.bis || '').localeCompare(a.bis || ''))
}

/* ---------- Auslastung: Anteil der Werktage, an denen jemand eingeplant ist ---------- */
export function auslastung(S: Any, wochen = 4) {
  const von = today(), bis = addDays(von, wochen * 7 - 1), tage = workdaysIn(von, bis)
  return (S.mitarbeiter || []).map((m: Any) => {
    const belegt = tage.filter(d => (S.baustellen || []).some((b: Any) => d >= b.von && d <= b.bis && (b.team || []).some((x: Any) => x.mid === m.id)))
    const abw = tage.filter(d => (m.abw || []).some((a: Any) => d >= a.von && d <= a.bis))
    const frei = tage.length - abw.length
    return { id: m.id, name: m.name, belegt: belegt.length, abw: abw.length, tage: tage.length, quote: frei > 0 ? belegt.length / frei : 0 }
  }).sort((a: Any, b: Any) => b.quote - a.quote)
}

/* ---------- Kalender ---------- */
export type Ereignis = { id: string; typ: Typ; titel: string; sub?: string; von: string; bis: string; zeit?: string; href?: string; warn?: boolean }
export type Typ = 'einsatz' | 'besichtigung' | 'termin' | 'abwesend' | 'frist' | 'werkstatt' | 'rechnung'
export const TYPEN: Record<Typ, string> = { einsatz: 'Einsätze', besichtigung: 'Besichtigungen', termin: 'Termine', werkstatt: 'Werkstatt', abwesend: 'Abwesenheiten', rechnung: 'Zahlungsziele', frist: 'Prüffristen' }
export function ereignisse(S: Any): Ereignis[] {
  const E: Ereignis[] = [], t = today()
  ;(S.baustellen || []).forEach((b: Any) => E.push({ id: 'B' + b.id, typ: 'einsatz', titel: b.name, sub: [(b.team || []).map((x: Any) => maOf(S, x.mid).name.split(' ')[0]).join(', '), b.ort || b.adresse].filter(Boolean).join(' · '), von: b.von, bis: b.bis || b.von, zeit: b.beginn, href: '#/baustelle/' + encodeURIComponent(b.id), warn: (b.team || []).some((x: Any) => x.status === 'frage') }))
  ;(S.vorgaenge || []).forEach((v: Any) => {
    if (v.bes?.datum) E.push({ id: 'BE' + v.id, typ: 'besichtigung', titel: 'Besichtigung ' + (kName(v.kunde) || v.objekt || ''), sub: [v.objekt, maOf(S, v.bes.mid).name].filter(Boolean).join(' · '), von: v.bes.datum, bis: v.bes.datum, zeit: v.bes.zeit, href: '#/vorgang/' + encodeURIComponent(v.id) })
    if (v.status === 7 && v.dat?.faellig) E.push({ id: 'RE' + v.id, typ: 'rechnung', titel: 'Zahlungsziel ' + (kName(v.kunde) || ''), sub: v.nr?.RE, von: v.dat.faellig, bis: v.dat.faellig, href: '#/vorgang/' + encodeURIComponent(v.id), warn: v.dat.faellig < t })
  })
  ;(S.termine || []).filter((x: Any) => !x.erledigt).forEach((x: Any) => E.push({ id: 'T' + x.id, typ: 'termin', titel: x.titel, sub: x.von, von: x.datum, bis: x.datum, zeit: x.zeit }))
  ;(S.aufgaben || []).filter((a: Any) => a.status !== 'erledigt' && a.datum).forEach((a: Any) => E.push({ id: 'A' + a.id, typ: 'werkstatt', titel: a.titel, sub: (a.mids || []).map((id: string) => maOf(S, id).name.split(' ')[0]).join(', '), von: a.datum, bis: a.bis || a.datum, zeit: a.zeit, href: '#/werkstatt', warn: !!a.prio }))
  ;(S.mitarbeiter || []).forEach((m: Any) => {
    ;(m.abw || []).forEach((a: Any, i: number) => E.push({ id: 'AB' + m.id + i, typ: 'abwesend', titel: m.name + ' abwesend', sub: a.grund, von: a.von, bis: a.bis || a.von, href: '#/mitarbeiter/' + m.id }))
    if (m.unterweisung) E.push({ id: 'UW' + m.id, typ: 'frist', titel: 'Unterweisung ' + m.name, von: addDays(m.unterweisung, 365), bis: addDays(m.unterweisung, 365), href: '#/sicherheit', warn: addDays(m.unterweisung, 365) < t })
    ;(m.nachweise || []).filter((n: Any) => n.bis).forEach((n: Any, i: number) => E.push({ id: 'NW' + m.id + i, typ: 'frist', titel: (n.art || n.name || 'Nachweis') + ' ' + m.name, von: n.bis, bis: n.bis, href: '#/mitarbeiter/' + m.id, warn: n.bis < t }))
  })
  const FR: Record<string, string> = { tuev: 'TÜV', uvv: 'UVV', echeck: 'E-Check', tacho: 'Fahrtenschreiber', vu: 'Massenspeicher' }
  ;(S.fahrzeuge || []).forEach((f: Any) => Object.entries(FR).forEach(([k, l]) => { if (f[k]) E.push({ id: 'FZ' + f.id + k, typ: 'frist', titel: l + ' ' + f.name, sub: f.kennz || f.typ, von: f[k], bis: f[k], href: ['Maschine', 'Elektro'].includes(f.typ) ? '#/maschinen' : '#/fuhrpark', warn: f[k] < t }) }))
  return E.filter(e => /^\d{4}-\d\d-\d\d/.test(e.von)).sort((a, b) => a.von.localeCompare(b.von) || (a.zeit || '').localeCompare(b.zeit || ''))
}
/* iCalendar-Datei: lässt sich in iPhone-, Android-, Outlook- oder Google-Kalender importieren */
export function ics(E: Ereignis[], firma: string) {
  const esc = (s: string) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
  const d8 = (iso: string) => iso.replace(/-/g, '')
  const fold = (l: string) => { const out: string[] = []; let s = l; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74) } out.push(s); return out.join('\r\n') }
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + esc(firma) + '//Betriebssystem//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(firma)]
  E.forEach(e => {
    L.push('BEGIN:VEVENT', 'UID:' + e.id.replace(/[^\w-]/g, '') + '@betonfraesen', 'DTSTAMP:' + now)
    if (e.zeit && /^\d\d:\d\d$/.test(e.zeit) && e.von === e.bis) { const s = d8(e.von) + 'T' + e.zeit.replace(':', '') + '00'; L.push('DTSTART:' + s, 'DURATION:PT1H') }
    else L.push('DTSTART;VALUE=DATE:' + d8(e.von), 'DTEND;VALUE=DATE:' + d8(addDays(e.bis, 1)))
    L.push('SUMMARY:' + esc(e.titel))
    if (e.sub) L.push('DESCRIPTION:' + esc(e.sub))
    L.push('CATEGORIES:' + esc(TYPEN[e.typ]), 'END:VEVENT')
  })
  L.push('END:VCALENDAR')
  return L.map(fold).join('\r\n') + '\r\n'
}

/* ---------- Stunden aus den Tagesrapporten ---------- */
export type StundenZeile = { datum: string; mid: string; bid: string; baustelle: string; stunden: number; rid: string; status: string }
export function stundenImMonat(S: Any, monat: string) {
  const Z: StundenZeile[] = []
  ;(S.rapporte || []).filter((r: Any) => monthKey(r.datum) === monat).forEach((r: Any) => {
    const b = (S.baustellen || []).find((x: Any) => x.id === r.bid)
    const leute: string[] = (r.team && r.team.length ? r.team : [r.mid]).filter(Boolean)
    leute.forEach(mid => Z.push({ datum: r.datum, mid, bid: r.bid, baustelle: b?.name || r.bid || '–', stunden: +r.stunden || 0, rid: r.id, status: r.status || '' }))
  })
  const [y, m] = monat.split('-').map(Number), last = new Date(y, m, 0).getDate()
  const tage = workdaysIn(monat + '-01', monat + '-' + String(last).padStart(2, '0'))
  const personen = (S.mitarbeiter || []).map((ma: Any) => {
    const z = Z.filter(x => x.mid === ma.id).sort((a, b) => a.datum.localeCompare(b.datum))
    const abwTage = tage.filter(d => (ma.abw || []).some((a: Any) => d >= a.von && d <= a.bis))
    const geplant = tage.filter(d => (S.baustellen || []).some((b: Any) => d >= b.von && d <= b.bis && (b.team || []).some((x: Any) => x.mid === ma.id)))
    const mitRapport = new Set(z.map(x => x.datum))
    const fehlen = geplant.filter(d => d < today() && !mitRapport.has(d))
    return { id: ma.id, name: ma.name, zeilen: z, stunden: z.reduce((a, x) => a + x.stunden, 0), tage: mitRapport.size, abw: abwTage.length, fehlen, sollTage: tage.length - abwTage.length }
  })
  return { tage: tage.length, personen, zeilen: Z }
}
export const fmtH = (h: number) => (Math.round(h * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' h'
export const fmtProz = (q: number | null) => q == null ? '–' : Math.round(q * 100) + ' %'
export { dfmt }
