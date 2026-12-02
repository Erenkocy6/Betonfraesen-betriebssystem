import { BarChart3, CalendarDays, Clock, LayoutDashboard, Inbox, CheckCheck, FileText, Users, TrendingUp, Gavel, Camera, CalendarRange, FolderKanban, HardHat, BedDouble, Truck, Cog, Wrench, Package, ShoppingCart, ShieldCheck, Receipt, Calculator, DatabaseBackup, Settings, type LucideIcon } from 'lucide-react'
/* native = als eigene Seite gebaut; sonst läuft der Bereich eingebettet mit der bewährten Programmlogik (gleiches Design) */
export type NavItem = { key: string; label: string; icon: LucideIcon; native?: boolean; desc: string }
export const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Start', items: [
    { key: 'uebersicht', label: 'Übersicht', icon: LayoutDashboard, native: true, desc: 'Was heute ansteht' },
    { key: 'auswertung', label: 'Auswertung', icon: BarChart3, native: true, desc: 'Umsatz, Nachkalkulation, Auslastung' },
    { key: 'post', label: 'Posteingang', icon: Inbox, desc: 'Anfragen und E-Mails' },
    { key: 'freigaben', label: 'Freigaben', icon: CheckCheck, desc: 'Was vor dem Versand geprüft wird' },
  ] },
  { group: 'Verkauf & Kunden', items: [
    { key: 'vorgaenge', label: 'Vorgänge', icon: FileText, native: true, desc: 'Angebote, Aufträge, Rechnungen' },
    { key: 'kunden', label: 'Kunden', icon: Users, native: true, desc: 'Kontakte und Umsätze' },
    { key: 'vertrieb', label: 'Vertrieb', icon: TrendingUp, desc: 'Interessenten' },
    { key: 'ausschreibungen', label: 'Ausschreibungen', icon: Gavel, desc: 'Öffentliche Aufträge' },
    { key: 'instagram', label: 'Instagram', icon: Camera, desc: 'Beiträge planen' },
  ] },
  { group: 'Baustelle & Team', items: [
    { key: 'kalender', label: 'Kalender', icon: CalendarDays, native: true, desc: 'Einsätze, Termine, Fristen' },
    { key: 'planung', label: 'Einsatzplanung', icon: CalendarRange, desc: 'Wer ist wann wo' },
    { key: 'ordner', label: 'Projekt-Ordner', icon: FolderKanban, desc: 'Fotos, Rapporte, Unterlagen' },
    { key: 'stunden', label: 'Stunden', icon: Clock, native: true, desc: 'Stundenzettel aus Rapporten' },
    { key: 'mitarbeiter', label: 'Mitarbeiter', icon: HardHat, native: true, desc: 'Team, Einladungen, Zugänge' },
    { key: 'hotels', label: 'Hotels & Reisen', icon: BedDouble, desc: 'Unterkünfte' },
  ] },
  { group: 'Betrieb', items: [
    { key: 'fuhrpark', label: 'Fuhrpark', icon: Truck, desc: 'Fahrzeuge, Prüfungen' },
    { key: 'maschinen', label: 'Maschinen & Geräte', icon: Cog, desc: 'Geräte und Wartung' },
    { key: 'werkstatt', label: 'Werkstatt', icon: Wrench, desc: 'Reparaturen' },
    { key: 'lager', label: 'Lager', icon: Package, desc: 'Bestand' },
    { key: 'einkauf', label: 'Einkauf & Reklamation', icon: ShoppingCart, desc: 'Bestellungen' },
    { key: 'sicherheit', label: 'Arbeitssicherheit', icon: ShieldCheck, desc: 'Unterweisungen, Fristen' },
  ] },
  { group: 'Verwaltung', items: [
    { key: 'belege', label: 'Belege', icon: Receipt, native: true, desc: 'Quittungen nach Kategorie' },
    { key: 'buchhaltung', label: 'Buchhaltung', icon: Calculator, desc: 'DATEV-Export' },
    { key: 'sicherung', label: 'Datensicherung', icon: DatabaseBackup, desc: 'Sicherungen' },
    { key: 'einstellungen', label: 'Einstellungen', icon: Settings, native: true, desc: 'Firmendaten, Preise' },
  ] },
]
export const ALL = NAV.flatMap(g => g.items)
export const byKey = (k: string) => ALL.find(i => i.key === k)
