import { useSyncExternalStore } from 'react'
/* Hash-Router: #/belege, #/vorgaenge/V-2026-0001 … funktioniert ohne Server-Regeln unter /neu/ */
const sub = (l: () => void) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l) }
export function useRoute() {
  const h = useSyncExternalStore(sub, () => location.hash)
  const [page = 'uebersicht', ...rest] = h.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  return { page: page || 'uebersicht', param: rest[0] || '' }
}
export const go = (page: string, param?: string) => { location.hash = '/' + page + (param ? '/' + encodeURIComponent(param) : '') }
export const classic = (view?: string, id?: string) => '/#buero' + (view ? '/' + view + (id ? '/' + encodeURIComponent(id) : '') : '')
