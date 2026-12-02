/* Stammdaten und Rechenregeln – inhaltlich gleich wie in der klassischen Ansicht (strahltechnik-prototyp.html),
   damit beide Oberflächen denselben Datenstand lesen und schreiben. */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Any = any

export const STEPS = ['Anfrage', 'Klärung', 'Besichtigung', 'Angebot', 'Auftrag', 'Ausführung', 'Abnahme', 'Rechnung', 'Bezahlt']
export const STEP_TONE: ('info' | 'warning' | 'default' | 'success' | 'secondary')[] = ['info', 'warning', 'secondary', 'warning', 'default', 'default', 'default', 'warning', 'success']

export const TENANTS: Record<string, Any> = {
  bf: { id: 'bf', name: 'Betonfräsen GmbH', strasse: 'Platzhalterstraße 1', ort: '00000 Musterstadt', tel: '0000 000000', mail: 'info@betonfraesen.example', ustid: 'DE000000000', hrb: 'HRB 0000, Amtsgericht Musterstadt', gf: 'N. N.', bank: 'Musterbank', iban: 'DE00 0000 0000 0000 0000 00', bic: 'MUSTDEXXX' },
  hk: { id: 'hk', name: 'A.R.D. Kugelstrahltechnik GmbH & Co. KG' },
}
export const FIRMA_FELDER: [string, string, string?][] = [
  ['name', 'Firmenname', 'wie im Handelsregister'], ['strasse', 'Straße und Hausnummer'], ['ort', 'PLZ und Ort'], ['tel', 'Telefon'], ['fax', 'Fax'], ['mail', 'E-Mail'], ['web', 'Webseite'],
  ['ustid', 'USt-IdNr.', 'z. B. DE123456789'], ['stnr', 'Steuernummer'], ['hrb', 'Registergericht und -nummer', 'z. B. HRB 1234, Amtsgericht Marburg'], ['komp', 'Komplementär', 'nur bei GmbH & Co. KG'],
  ['gf', 'Geschäftsführung', 'alle Namen'], ['bank', 'Bank'], ['iban', 'IBAN'], ['bic', 'BIC'], ['kammer', 'Handwerkskammer', 'fürs Impressum, optional'], ['hoster', 'Hosting-Anbieter', 'für die Datenschutzerklärung'],
]
export const KAT = ['Diesel', 'Hotel', 'Restaurant', 'Verpflegung', 'Baumarkt', 'Material', 'Werkzeug', 'Parken & Maut', 'Bahn & Flug', 'Büro', 'Sonstiges']
export const KONTO: Record<string, string> = { Diesel: '4530', Hotel: '4666', Restaurant: '4650', Verpflegung: '4900', Baumarkt: '3400', Material: '3400', Werkzeug: '4985', 'Parken & Maut': '4530', 'Bahn & Flug': '4663', 'Büro': '4930', Sonstiges: '4900' }
export const SKILLS = ['Fräsen', 'Strahlen', 'Beschichten', 'Vorarbeiter', 'Führerschein CE', 'Hubarbeitsbühne', 'Helfer']
export const ROLLEN = ['Geschäftsführung', 'Buchhaltung', 'Buchhaltung (Azubi)', 'Bauleitung / Vertrieb', 'Arbeitssicherheit / SiGeKo', 'Fuhrpark', 'Hotels & Reisen', 'Werkstatt', 'Mitarbeiter']
export const DEF_SET: Any = { fbNr: '', fbGueltig: '', dsbName: '', dsbKontakt: '', aufsicht: 'Der Hessische Beauftragte für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden, www.datenschutz.hessen.de', barSchwelle: 3000, barLimit: 10000, format: 'XRechnung', mwst: 19, zahlungsziel: 14, preisBeton: 6.20, preisStahl: 14.50, zuschlagBeschichtung: 2.40, entsorgung: 0.85, einrichtung: 650, aggregat: 180, container: 390, autoBuchen: true, stundensatz: 42, preisFraesen: 4.5, wartezeit: 299, einsatztag: 0 }
export const DEF_BAUSTEINE = ['Abgerechnet wird nach tatsächlichem Aufmaß.', 'Wartezeiten, die wir nicht zu vertreten haben, berechnen wir mit {wartezeit} pro Stunde.', 'Bauseits stellt der Auftraggeber Strom (400 V / 63 A), Wasser und eine freie Zufahrt für LKW.', 'Das Angebot ist 30 Tage gültig. Zahlbar innerhalb von 14 Tagen ohne Abzug.']

/* Rollen: welche Bereiche jemand sieht (null = alles) */
export const ROLES: Record<string, string[] | null> = {
  'Geschäftsführung': null, 'Mitarbeiter': [],
  'Buchhaltung': ['auswertung', 'stunden', 'kalender', 'post', 'freigaben', 'belege', 'buchhaltung', 'kunden', 'sicherung', 'einkauf'],
  'Buchhaltung (Azubi)': ['belege', 'buchhaltung', 'fuhrpark'],
  'Bauleitung / Vertrieb': ['kalender', 'stunden', 'post', 'freigaben', 'vorgaenge', 'vertrieb', 'ausschreibungen', 'instagram', 'planung', 'ordner', 'kunden', 'hotels', 'einkauf'],
  'Arbeitssicherheit / SiGeKo': ['kalender', 'sicherheit', 'mitarbeiter', 'planung', 'ordner', 'fuhrpark', 'maschinen'],
  'Fuhrpark': ['kalender', 'fuhrpark', 'maschinen', 'planung', 'werkstatt'],
  'Hotels & Reisen': ['kalender', 'hotels', 'planung'],
  'Werkstatt': ['kalender', 'werkstatt', 'maschinen', 'lager', 'fuhrpark', 'planung', 'einkauf'],
}
export const allowedFor = (rolle: string, k: string) => {
  if (['uebersicht', 'einstellungen'].includes(k)) return true
  if (!(rolle in ROLES)) return false
  const r = ROLES[rolle]; return !r || r.includes(k)
}

export const eur = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)
export const f2 = (n: number) => (Math.round((+n || 0) * 100) / 100).toFixed(2)
export const pad = (n: number) => String(n).padStart(2, '0')
export const isoOf = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const today = () => isoOf(new Date())
export const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOf(d) }
export const dfmt = (iso?: string) => { if (!iso) return '–'; if (!/^\d{4}-\d\d-\d\d/.test(iso)) return iso; const [y, m, d] = iso.slice(0, 10).split('-'); return d + '.' + m + '.' + y }
export const stamp = () => { const d = new Date(); return today() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) }
export const vorname = (n: string) => String(n).split(' ')[0]
export const uid = (p: string) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
export const parseGeld = (s: string) => { const n = parseFloat(String(s).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) ? Math.round(n * 100) / 100 : 0 }

/* Umsatzsteuer und Summen wie in der klassischen Ansicht (§ 13b UStG bei Bauleistungen an Bauunternehmer) */
export const taxMode = (v: Any) => v.steuer || (v.typ !== 'Werkstatt' && v.kunde && v.kunde.typ === 'Firma' && v.kunde.bau13b ? '13b' : 'std')
export const line2 = (p: Any) => Math.round((+p.menge || 0) * (+p.preis || 0) * 100) / 100
export function sums(v: Any, mwstSatz: number) {
  const n = Math.round((v.pos || []).reduce((a: number, p: Any) => a + line2(p), 0) * 100) / 100
  const rate = taxMode(v) === '13b' ? 0 : +mwstSatz
  const mwst = Math.round(n * rate) / 100
  return { netto: n, mwst, brutto: Math.round((n + mwst) * 100) / 100 }
}
export const kName = (k: Any) => !k ? '' : k.typ === 'Firma' ? (k.firma || k.name) : k.name
export const overdue = (v: Any) => v.status === 7 && v.dat && v.dat.faellig && v.dat.faellig < today()

/* Drei-Wege-Zusammenführung bei gleichzeitigem Speichern (gleich wie klassisch) */
export function merge3(base: Any, mine: Any, theirs: Any, c: { n: number }): Any {
  const J = (x: Any) => JSON.stringify(x), isO = (x: Any) => x && typeof x === 'object' && !Array.isArray(x)
  if (J(mine) === J(theirs)) return mine; if (J(mine) === J(base)) return theirs; if (J(theirs) === J(base)) return mine
  const idList = (a: Any) => Array.isArray(a) && a.every((x: Any) => isO(x) && x.id != null)
  if (idList(mine) && idList(theirs) && (base == null || idList(base))) {
    const B = new Map((base || []).map((x: Any) => [x.id, x])), M = new Map(mine.map((x: Any) => [x.id, x])), out: Any[] = []
    theirs.forEach((t: Any) => { const b = B.get(t.id), m = M.get(t.id); if (m) out.push(merge3(b, m, t, c)); else if (!(b && J(b) === J(t))) out.push(t) })
    const T = new Set(theirs.map((x: Any) => x.id)); mine.forEach((m: Any) => { if (T.has(m.id)) return; const b = B.get(m.id); if (!(b && J(b) === J(m))) out.push(m) })
    return out
  }
  if (isO(mine) && isO(theirs)) {
    const b0 = isO(base) ? base : {}, out: Any = {}
    new Set([...Object.keys(theirs), ...Object.keys(mine)]).forEach(k => {
      if (!(k in mine)) { if (!(k in b0) || J(b0[k]) !== J(theirs[k])) out[k] = theirs[k]; return }
      if (!(k in theirs)) { if (!(k in b0) || J(b0[k]) !== J(mine[k])) out[k] = mine[k]; return }
      out[k] = merge3(b0[k], mine[k], theirs[k], c)
    })
    return out
  }
  c.n++; return theirs
}

export function seedUsers() {
  return [{ id: 'u1', name: 'Geschäftsführung', rolle: 'Geschäftsführung' }, { id: 'u2', name: 'Buchhaltung', rolle: 'Buchhaltung' }, { id: 'u5', name: 'Bauleitung', rolle: 'Bauleitung / Vertrieb' }, { id: 'u6', name: 'Arbeitssicherheit', rolle: 'Arbeitssicherheit / SiGeKo' }, { id: 'u7', name: 'Fuhrpark', rolle: 'Fuhrpark' }, { id: 'u8', name: 'Hotels & Reisen', rolle: 'Hotels & Reisen' }, { id: 'u9', name: 'Werkstatt', rolle: 'Werkstatt' }]
}
export function emptyState(): Any {
  return { settings: { ...DEF_SET }, counter: { V: 0, AN: 0, AU: 0, LS: 0, RE: 0 }, vorgaenge: [], mails: [], outbox: [], lager: { artikel: [], bew: [], kundenware: [] }, kilog: [], kunden: [], eing: [], backup: { cloud: '', lokal: '' }, mitarbeiter: [], baustellen: [], belege: [], trupps: [], aufgaben: [], docs: [], wchat: {}, wpend: {}, users: seedUsers(), fahrzeuge: [], hotels: [], rapporte: [], leads: [], pruef: {}, steuerfragen: [], tacho: [], projekte: [] }
}
export function migrate(S: Any) {
  S.settings = { ...DEF_SET, ...(S.settings || {}) }
  S.users = S.users || seedUsers()
  ;['termine', 'reklamationen', 'bestellungen', 'ausschreibungen', 'posts'].forEach(k => { S[k] = S[k] || [] })
  ;['vorgaenge', 'mails', 'outbox', 'kunden', 'mitarbeiter', 'baustellen', 'belege', 'aufgaben', 'kilog', 'docs', 'fahrzeuge', 'hotels', 'rapporte'].forEach(k => { if (!Array.isArray(S[k])) S[k] = [] })
  if (!S.textbausteine) S.textbausteine = DEF_BAUSTEINE.slice()
  return S
}
/* Firmendaten: Vorgaben, überschrieben von Einstellungen → Firmendaten */
export function firmaOf(S: Any, id = 'bf') {
  const f = (S && S.settings && S.settings.firma) || {}
  return { ...(TENANTS[id] || TENANTS.bf), ...Object.fromEntries(Object.entries(f).filter(([k, v]) => String(v || '').trim() && k !== 'id')) }
}
export function firmaLuecken(F: Any) {
  const L: string[] = []
  if (/Platzhalter|Musterstadt|^0+ /.test(F.strasse + ' ' + F.ort)) L.push('Anschrift')
  if (!/^DE\d{9}$/.test(String(F.ustid || '').replace(/\s/g, '')) || /^DE0{9}$/.test(F.ustid)) L.push('USt-IdNr.')
  if (/0000/.test(F.hrb || '')) L.push('Handelsregister')
  if (/N\. ?N\./.test(F.gf || '')) L.push('Geschäftsführung')
  if (/DE00|DE11 ?1111/.test(F.iban || '')) L.push('IBAN')
  if (/example|^0000/.test((F.mail || '') + ' ' + (F.tel || ''))) L.push('Telefon/E-Mail')
  return L
}

export const pendOut = (S: Any, v: Any) => (S.outbox || []).find((o: Any) => o.vid === v.id && o.status === 'offen')
export function nextText(S: Any, v: Any) {
  const p = pendOut(S, v); if (p) return p.typ + ' wartet auf Freigabe'
  if (v.status === 3) return v.angebotGesendet ? 'Zusage des Kunden abwarten' : 'Angebot prüfen und freigeben'
  if (v.status === 4) return v.typ === 'Baustelle' ? (v.ausf && v.ausf.gesendet ? (v.ausf.kundeOk ? 'Ausführung starten' : 'Bestätigung bauseitiger Leistungen abwarten') : 'Termin und bauseitige Leistungen senden') : 'Ware annehmen'
  return ['Anfrage prüfen', 'Antwort des Kunden abwarten', 'Besichtigung durchführen', '', '', 'Ausführung läuft', 'Rechnung vorbereiten', 'Zahlung erfassen', 'Abgeschlossen'][v.status] || ''
}
export const maOf = (S: Any, id: string) => (S.mitarbeiter || []).find((m: Any) => m.id === id) || { id, name: 'Unbekannt', skills: [] }
export const ordner = (S: Any): [string, string][] => [...(S.baustellen || []).map((b: Any) => [b.id, b.name] as [string, string]), ['ALLG', 'Werkstatt / Allgemein']]
export const ordnerName = (S: Any, id: string) => (ordner(S).find(o => o[0] === id) || [0, '–'])[1]
const daysBetween = (a: string, b: string) => Math.round((+new Date(b + 'T12:00:00') - +new Date(a + 'T12:00:00')) / 864e5)
/* Vorschlag, auf welche Baustelle ein Beleg gehört (gleich wie klassisch) */
export function suggestBaustelle(S: Any, bl: Any): { b: string; why: string } {
  if (bl.vorschlag) return { b: bl.vorschlag, why: 'Vom Mitarbeiter im Chat genannt' }
  const m = maOf(S, bl.mid), B: Any[] = S.baustellen || []
  if (bl.kat === 'Hotel') { const hn = String(bl.haendler).toLowerCase(); const h = B.find(b => b.hotel && b.hotel.toLowerCase().split(/[\s,()]+/).some((w: string) => w.length > 3 && w !== 'hotel' && w !== 'nächte' && hn.includes(w))); if (h) return { b: h.id, why: 'Hotel passt zur Unterkunft der Baustelle „' + h.name + '“' } }
  const on = B.find(b => bl.datum >= b.von && bl.datum <= b.bis && (b.team || []).some((t: Any) => t.mid === m.id))
  if (on) return { b: on.id, why: m.name + ' war am ' + dfmt(bl.datum) + ' auf „' + on.name + '“ eingeplant' }
  const up = B.filter(b => b.von > bl.datum && (b.team || []).some((t: Any) => t.mid === m.id)).sort((a, b) => a.von < b.von ? -1 : 1)[0]
  if (up && daysBetween(bl.datum, up.von) <= 14) return { b: up.id, why: 'Nächster Einsatz von ' + m.name + ': „' + up.name + '“' }
  return { b: 'ALLG', why: m.name + ' hatte an dem Tag keinen Einsatz, daher Werkstatt / Allgemein' }
}
/* Foto verkleinern (JPEG, max. Kantenlänge), damit der Datenstand klein bleibt */
export function shrink(file: File, max = 1400): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onerror = rej; r.onload = () => { const img = new Image(); img.onerror = rej; img.onload = () => { const sc = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .7)) }; img.src = String(r.result) }; r.readAsDataURL(file) })
}
export function saveBlob(name: string, blob: Blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500) }
