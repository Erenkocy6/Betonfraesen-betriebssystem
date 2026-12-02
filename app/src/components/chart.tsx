import * as React from 'react'
import { cn } from '@/lib/utils'

/* Säulendiagramm mit einer Reihe: eine Farbe (Primärgrün), feine Linien, Hinweis beim Zeigen, Tabelle als Alternative.
   Keine Bibliothek: reines HTML, passt sich jeder Breite an. */
export type Punkt = { key: string; label: string; wert: number; hint?: string }

const nice = (max: number) => {
  if (max <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p
}

export function Columns({ data, format, height = 200, label, highlight }: { data: Punkt[]; format: (n: number) => string; height?: number; label: string; highlight?: string }) {
  const [hover, setHover] = React.useState<number | null>(null)
  const top = nice(Math.max(0, ...data.map(d => d.wert)))
  const ticks = [0, 0.5, 1].map(f => f * top)
  const short = (n: number) => n >= 1e6 ? (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Mio.' : n >= 1e3 ? (n / 1e3).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Tsd.' : n.toLocaleString('de-DE')
  return <figure className="m-0" aria-label={label}>
    <div className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-2">
      <div className="relative w-12 text-right text-[11px] text-muted-foreground tabular" style={{ height }} aria-hidden>
        {ticks.map(t => <span key={t} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ bottom: (t / top) * height - 0 }}>{short(t)}</span>)}
      </div>
      <div className="relative" style={{ height }} onMouseLeave={() => setHover(null)}>
        {ticks.map(t => <div key={t} className={cn('absolute inset-x-0 border-t', t === 0 ? 'border-border' : 'border-dashed border-border/60')} style={{ bottom: (t / top) * height }} aria-hidden />)}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {data.map((d, i) => {
            const h = top ? Math.max(d.wert > 0 ? 2 : 0, (d.wert / top) * height) : 0
            return <button key={d.key} type="button" className="group relative flex h-full min-w-0 flex-1 cursor-default items-end justify-center outline-none"
              onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} aria-label={d.label + ': ' + format(d.wert)}>
              <span className={cn('block w-full max-w-9 rounded-t-[4px] transition-colors', d.key === highlight ? 'bg-primary' : 'bg-primary/75', hover === i && 'bg-primary', 'group-focus-visible:ring-[3px] group-focus-visible:ring-ring/40')} style={{ height: h }} />
            </button>
          })}
        </div>
        {hover != null && data[hover] && <div role="tooltip" className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: `${((hover + 0.5) / data.length) * 100}%`, bottom: Math.min(height - 10, (data[hover].wert / top) * height + 8) }}>
          <div className="font-medium">{data[hover].label}</div><div className="tabular">{format(data[hover].wert)}</div>{data[hover].hint && <div className="text-muted-foreground">{data[hover].hint}</div>}
        </div>}
      </div>
      <span />
      <div className="flex gap-[2px] text-[11px] text-muted-foreground" aria-hidden>
        {data.map((d, i) => <span key={d.key} className={cn('min-w-0 flex-1 truncate text-center', data.length > 8 && i % 2 === 1 && 'max-sm:invisible')}>{d.label}</span>)}
      </div>
    </div>
  </figure>
}

/* Liegende Balken mit Wert rechts – für Stufen, Rangfolgen und Anteile */
export function Bars({ rows, format, max, onClick }: { rows: { key: string; label: React.ReactNode; wert: number; sub?: React.ReactNode }[]; format: (n: number) => React.ReactNode; max?: number; onClick?: (key: string) => void }) {
  const m = max ?? Math.max(0, ...rows.map(r => r.wert))
  return <ul className="grid gap-3">
    {rows.map(r => {
      const C = onClick ? 'button' : 'div'
      return <li key={r.key}><C {...(onClick ? { type: 'button' as const, onClick: () => onClick(r.key) } : {})} className={cn('grid w-full gap-1.5 text-left', onClick && 'cursor-pointer rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 [&:hover_.bar]:bg-primary')}>
        <div className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate">{r.label}</span><span className="shrink-0 font-medium tabular">{format(r.wert)}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="bar h-full rounded-full bg-primary/75 transition-colors" style={{ width: m ? `${Math.min(100, (r.wert / m) * 100)}%` : 0 }} /></div>
        {r.sub && <div className="text-xs text-muted-foreground">{r.sub}</div>}
      </C></li>
    })}
  </ul>
}
