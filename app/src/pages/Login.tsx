import * as React from 'react'
import { LayoutGrid, Loader2, LogIn } from 'lucide-react'
import { login, useStore } from '@/core/store'
import { firmaOf } from '@/core/helpers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'

export function Login() {
  const { S } = useStore()
  const [name, setName] = React.useState('')
  const [pass, setPass] = React.useState('')
  const [err, setErr] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!name.trim() || !pass) { setErr('Bitte Name und Passwort eingeben.'); return }
    setBusy(true)
    try { await login(name.trim(), pass) } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }
  return <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
    <div className="relative hidden overflow-hidden bg-primary lg:block">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,.18),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(0,0,0,.25),transparent_50%)]" />
      <div className="relative flex h-full flex-col justify-between p-12 text-primary-foreground">
        <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-white/15"><LayoutGrid className="size-5" /></span><span className="font-display text-lg font-semibold">{firmaOf(S).name}</span></div>
        <div className="max-w-md"><h1 className="text-4xl font-semibold leading-tight">Anfrage, Angebot, Baustelle, Rechnung. Alles an einem Ort.</h1><p className="mt-4 text-primary-foreground/80">Das Betriebssystem für Büro und Team. Deine Daten liegen auf unserem eigenen Server in Deutschland.</p></div>
        <p className="text-xs text-primary-foreground/70"><a className="underline-offset-2 hover:underline" href="/impressum">Impressum</a> · <a className="underline-offset-2 hover:underline" href="/datenschutz">Datenschutz</a></p>
      </div>
    </div>
    <div className="flex items-center justify-center p-6">
      <form onSubmit={submit} className="grid w-full max-w-sm gap-5" noValidate>
        <div className="grid gap-1.5"><div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground lg:hidden"><LayoutGrid className="size-5" /></div><h2 className="text-2xl font-semibold">Anmelden</h2><p className="text-sm text-muted-foreground">Mit dem Namen und Passwort, die du vom Büro bekommen hast.</p></div>
        <Field label="Name" htmlFor="ln"><Input id="ln" autoComplete="username" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="z. B. Furkan Ardic" /></Field>
        <Field label="Passwort" htmlFor="lp"><Input id="lp" type="password" autoComplete="current-password" value={pass} onChange={e => setPass(e.target.value)} /></Field>
        {err && <p className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm text-destructive" role="alert">{err}</p>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <LogIn />}Anmelden</Button>
        <p className="text-center text-xs text-muted-foreground lg:hidden"><a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a></p>
      </form>
    </div>
  </div>
}
