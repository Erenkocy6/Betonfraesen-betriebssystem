import { useSyncExternalStore } from 'react'
/* Hash-Router: #/belege, #/vorgaenge/V-2026-0001 … funktioniert ohne Server-Regeln */
const sub = (l: () => void) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l) }
export function useRoute() {
  const h = useSyncExternalStore(sub, () => location.hash)
  const [page = 'uebersicht', ...rest] = h.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x) } catch { return x } })
  return { page: page || 'uebersicht', param: rest[0] || '' }
}
export const go = (page: string, param?: string) => { location.hash = '/' + page + (param ? '/' + encodeURIComponent(param) : '') }

/* Bereiche, die (noch) mit der bewährten Programmlogik laufen. Sie öffnen sich innerhalb der App im gleichen Design. */
export const FRAME_PAGES = new Set(['post', 'freigaben', 'assistent', 'vertrieb', 'ausschreibungen', 'instagram', 'planung', 'baustelle', 'neuerEinsatz', 'ordner', 'hotels', 'fuhrpark', 'maschinen', 'werkstatt', 'lager', 'einkauf', 'sicherheit', 'buchhaltung', 'sicherung', 'bearbeiten'])
export const isFramePage = (page: string, param: string) => FRAME_PAGES.has(page) || (['vorgaenge', 'kunden'].includes(page) && param === 'neu')
/* App-Adresse → Ansicht der Programmlogik und zurück */
export const frameTarget = (page: string, param: string) => ({ view: page === 'bearbeiten' ? 'vorgang' : page, id: param })
export const routeOf = (view: string, id: string, form?: boolean) => view === 'vorgang' ? 'bearbeiten/' + encodeURIComponent(id) : form ? view + '/neu' : view + (id ? '/' + encodeURIComponent(id) : '')
/* Link innerhalb der App, z. B. classic('vorgang', id) → #/bearbeiten/<id>, classic('vorgaenge','neu') → Formular „Neuer Vorgang“ */
export const classic = (view = 'uebersicht', id?: string) => '#/' + routeOf(view, id === 'neu' ? '' : id || '', id === 'neu')

/* Alte Links (#buero/…, #app, #kundenseite) auch beim Wechsel innerhalb der Seite richtig umleiten */
function legacy() {
  const h = location.hash
  if (/^#(app|kundenseite)\b/.test(h)) { location.replace('/klassisch.html' + h); return }
  const m = h.match(/^#buero(?:\/([^/]+)(?:\/(.+))?)?/)
  if (m) location.replace('#/' + (m[1] ? (m[1] === 'vorgang' ? 'bearbeiten' : m[1]) + (m[2] ? '/' + m[2] : '') : ''))
}
if (typeof window !== 'undefined') { legacy(); window.addEventListener('hashchange', legacy) }
