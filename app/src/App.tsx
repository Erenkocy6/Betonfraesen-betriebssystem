import * as React from 'react'
import { Toaster } from 'sonner'
import { Loader2, ShieldAlert } from 'lucide-react'
import { boot, useStore } from '@/core/store'
import { useRoute, isFramePage, frameTarget } from '@/core/router'
import { byKey } from '@/core/nav'
import { allowedFor } from '@/core/helpers'
import { Shell, useRolle, curKey } from '@/components/shell'
import { TooltipProvider } from '@/components/ui/misc'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/page'
import { Login } from '@/pages/Login'
import { Overview } from '@/pages/Overview'
import { Vorgaenge, Vorgang } from '@/pages/Vorgaenge'
import { Kunden } from '@/pages/Kunden'
import { Mitarbeiter } from '@/pages/Mitarbeiter'
import { Belege } from '@/pages/Belege'
import { Einstellungen } from '@/pages/Einstellungen'
import { Auswertung } from '@/pages/Auswertung'
import { Kalender } from '@/pages/Kalender'
import { Stunden } from '@/pages/Stunden'

const PAGES: Record<string, (p: { param: string }) => React.ReactNode> = {
  uebersicht: () => <Overview />,
  vorgaenge: ({ param }) => <Vorgaenge param={param} />,
  vorgang: ({ param }) => <Vorgang id={param} />,
  kunden: ({ param }) => <Kunden param={param} />,
  mitarbeiter: ({ param }) => <Mitarbeiter param={param} />,
  belege: () => <Belege />,
  einstellungen: ({ param }) => <Einstellungen param={param} />,
  auswertung: () => <Auswertung />,
  kalender: () => <Kalender />,
  stunden: () => <Stunden />,
}

function Routed() {
  const { page, param } = useRoute()
  const rolle = useRolle()
  const navKey = curKey(page)
  const item = byKey(navKey)
  const inFrame = isFramePage(page, param)
  // Der eingebettete Bereich bleibt nach dem ersten Öffnen erhalten (schneller Wechsel, Eingaben gehen nicht verloren)
  const last = React.useRef<{ view: string; id: string } | null>(null)
  if (inFrame) last.current = frameTarget(page, param)
  const known = !!PAGES[page] || inFrame
  React.useEffect(() => { if (!known) location.replace('#/uebersicht') }, [known])
  React.useEffect(() => { document.title = (item?.label || 'Übersicht') + ' · Betonfräsen' }, [item])
  React.useEffect(() => { if (!inFrame) window.scrollTo(0, 0) }, [page, inFrame])
  const denied = navKey !== 'uebersicht' && !allowedFor(rolle, navKey)
  const R = PAGES[page] as ((p: { param: string }) => React.ReactNode) | undefined
  const body = denied ? <Empty icon={ShieldAlert} title="Kein Zugriff" text={'Deine Rolle „' + rolle + '“ darf diesen Bereich nicht sehen.'} action={<Button onClick={() => { location.hash = '/' }}>Zur Übersicht</Button>} />
    : R && !inFrame ? <R param={param} /> : null
  const frame = last.current ? { target: last.current, active: inFrame && !denied } : null
  return <Shell title={item?.label || 'Übersicht'} frame={frame}>{body}</Shell>
}

export function App() {
  const { session } = useStore()
  const rolle = useRolle()
  React.useEffect(() => { boot() }, [])
  let content: React.ReactNode
  if (!session.checked) content = <div className="flex min-h-dvh items-center justify-center text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>
  else if (session.on && !session.user) content = <Login />
  else if (rolle === 'Mitarbeiter') { location.replace('/klassisch.html#app'); content = null }   // Mitarbeiter nutzen die Handy-App
  else content = <Routed />
  return <TooltipProvider><a href="#inhalt" onClick={e => { e.preventDefault(); const m = document.getElementById('inhalt'); m?.setAttribute('tabindex', '-1'); m?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow">Zum Inhalt springen</a>{content}<Toaster position="bottom-right" richColors closeButton toastOptions={{ className: 'font-sans' }} /></TooltipProvider>
}
