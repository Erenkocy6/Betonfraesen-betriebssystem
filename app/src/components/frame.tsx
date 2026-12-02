import * as React from 'react'
import { Loader2 } from 'lucide-react'
import { routeOf } from '@/core/router'
import { boot, frameSync } from '@/core/store'

/* Bereiche mit der bewährten Programmlogik laufen eingebettet in der App: gleiches Design, gleiche Daten.
   Der Rahmen bleibt nach dem ersten Öffnen bestehen, damit der Wechsel zwischen Seiten sofort geht. */
type Target = { view: string; id: string }
const keyOf = (t: Target) => t.view + '|' + t.id

export function postToFrames(msg: Record<string, unknown>) {
  document.querySelectorAll<HTMLIFrameElement>('iframe[data-bf-frame]').forEach(f => f.contentWindow?.postMessage(msg, location.origin))
}

export function ClassicFrame({ target, active, title }: { target: Target; active: boolean; title: string }) {
  const ref = React.useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = React.useState(false)
  const [src] = React.useState(() => '/klassisch.html?embed=1#buero/' + target.view + (target.id ? '/' + encodeURIComponent(target.id) : ''))
  const shown = React.useRef(keyOf(target))
  const ohneServer = React.useRef(false)
  // Ohne Netz gestartet: Sobald die App wieder online ist und alles hochgeladen hat, den Bereich frisch laden
  React.useEffect(() => {
    const h = () => { if (ohneServer.current && ref.current?.contentWindow) { setReady(false); ref.current.contentWindow.location.reload() } }
    window.addEventListener('bf-wieder-online', h); return () => window.removeEventListener('bf-wieder-online', h)
  }, [])

  // App → Rahmen: andere Seite zeigen
  React.useEffect(() => {
    if (!active || !ready) return
    const k = keyOf(target)
    if (k === shown.current) return
    shown.current = k
    ref.current?.contentWindow?.postMessage({ typ: 'go', view: target.view, id: target.id }, location.origin)
  }, [active, ready, target.view, target.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Rahmen → App: Navigation, Speicherstatus, Anmeldung
  React.useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return
      const d = e.data || {}
      if (!d.bf) return
      if (d.typ === 'ready') { setReady(true); ohneServer.current = !d.server }
      else if (d.typ === 'route') {
        const r = routeOf(String(d.view || 'uebersicht'), String(d.id || ''), !!d.form)
        shown.current = keyOf({ view: d.view, id: d.form ? 'neu' : String(d.id || '') })
        if (location.hash !== '#/' + r) location.hash = '/' + r
      } else if (d.typ === 'sync') frameSync(d.text)
      else if (d.typ === 'login') boot()
    }
    window.addEventListener('message', h)
    return () => window.removeEventListener('message', h)
  }, [])

  // Fokus in den Rahmen, damit Tastatur und Bildschirmleser sofort im Inhalt sind
  React.useEffect(() => { if (active && ready) ref.current?.focus({ preventScroll: true }) }, [active, ready, target.view, target.id])

  return <div className={active ? 'relative h-[calc(100dvh-3.5rem-4rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-3.5rem)]' : 'hidden'}>
    {!ready && <div className="absolute inset-0 z-10 flex items-center justify-center bg-background text-muted-foreground"><Loader2 className="size-5 animate-spin" /><span className="sr-only">Wird geladen …</span></div>}
    <iframe ref={ref} data-bf-frame src={src} title={title} className="block size-full border-0 bg-background" />
  </div>
}
