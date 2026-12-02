# Prüfliste für Anwalt, Datenschutz und Steuerberatung

Stand: Dezember 2026. Die Software setzt die unten genannten Vorschriften nach bestem Wissen um. **Sie ersetzt keine Rechts- oder Steuerberatung.** Diese Liste zeigt, was eingebaut ist und was Fachleute vor dem Echtbetrieb ansehen sollten.

Legende: ✅ eingebaut · 🔎 bitte fachlich prüfen · ✋ muss die Firma selbst tun

## 1. Rechnungen (Steuerberatung)

| Thema | Stand | Wo |
|---|---|---|
| Pflichtangaben § 14 Abs. 4 UStG (Name/Anschrift beider Seiten, USt-IdNr., Datum, fortlaufende Nummer, Menge, Leistungszeitraum, Entgelt, Steuersatz, Steuerbetrag) | ✅ | Rechnung, E-Rechnung |
| § 13b UStG Bauleistungen an Bauunternehmer: 0 % mit Hinweis „Steuerschuldnerschaft des Leistungsempfängers“, XML-Kategorie AE | ✅ 🔎 Ob der Kunde „nachhaltig Bauleistungen erbringt“, entscheidet das Büro per Häkchen beim Kunden. | Kunde, Vorgang |
| Privatkunden: Hinweis auf 2-jährige Aufbewahrungspflicht (§ 14 Abs. 4 S. 1 Nr. 9 i. V. m. § 14b Abs. 1 S. 5 UStG) | ✅ | Rechnung |
| § 35a EStG: Arbeitskosten getrennt ausgewiesen (Material wie Entsorgung/Container herausgerechnet) | ✅ 🔎 Zuordnung „Material“ per Stichwort; im Zweifel Position prüfen | Rechnung |
| § 48 / § 48b EStG Bauabzugsteuer: Hinweis auf Freistellungsbescheinigung mit Nummer und Gültigkeit | ✅ ✋ Bescheinigung beantragen und eintragen | Einstellungen |
| E-Rechnung an Unternehmen: XRechnung 3.0 / EN 16931 (CII), Pflicht zur Ausstellung ab 1.1.2027 (Vorjahresumsatz > 800.000 €) | ✅ 🔎 Noch nicht mit dem KoSIT-Validator geprüft. Erste echte Rechnung vor Versand validieren. | Rechnung → E-Rechnung |
| Korrektur nur per Stornorechnung mit eigener Nummer und Bezug auf das Original (GoBD), Original bleibt erhalten | ✅ 🔎 Storno-XML nutzt TypeCode 384 mit negativen Beträgen; mit Steuerberater abstimmen, ob 381 (Gutschrift) gewünscht ist. | Rechnung → „Rechnung fehlerhaft?“ |
| Unveränderbarkeit, Protokoll, Aufbewahrung 8 Jahre (Buchungsbelege, seit 2025) bzw. 6/10 Jahre | ✅ teilweise: jeder Stand wird versioniert, Änderungen protokolliert, „Alles leeren“ ist bei vorhandenen Rechnungen gesperrt. 🔎 Verfahrensdokumentation nach GoBD fehlt noch. | Server |
| Belegkategorien mit SKR03-Kontovorschlag (z. B. Restaurant → 4650 Bewirtung, Werkzeug → 4985, Bahn & Flug → 4663); Restaurant-Belege werden markiert, bis Anlass und Teilnehmer eingetragen sind (§ 4 Abs. 5 Nr. 2 EStG, 70 % abziehbar) | ✅ 🔎 Konten mit der Steuerberatung abstimmen | Belege |
| Barzahlung: Obergrenze und Identifizierung nach GwG | ✅ 🔎 Schwellenwerte in Einstellungen prüfen | Zahlung |

## 2. Verbraucher (Anwalt)

| Thema | Stand |
|---|---|
| Widerrufsbelehrung nach Muster (Anlage 1 zu Art. 246a § 1 Abs. 2 EGBGB, Fassung Dienstleistung) und Muster-Widerrufsformular (Anlage 2) in Angebot und Auftragsbestätigung für Privatkunden | ✅ 🔎 Für jeden Privatkunden eingeblendet, auch wenn kein Fernabsatz/AGV vorliegt (vorsichtige Lösung). |
| Beginn vor Ablauf der Widerrufsfrist nur auf ausdrückliches Verlangen auf dauerhaftem Datenträger (§ 357a Abs. 2, § 356 Abs. 4 BGB), Nachweis im Vorgang, Warnung wenn Einsatz in der Frist liegt | ✅ ✋ Erklärung des Kunden im Projekt-Ordner ablegen |
| Verbraucherbauvertrag (§ 650i ff. BGB, eigenes Widerrufsrecht § 650l mit Anlage 10 EGBGB) | 🔎 Nicht gesondert umgesetzt. Bei erheblichen Umbauarbeiten an Gebäuden prüfen, ob ein Verbraucherbauvertrag vorliegt. |
| Verbraucherschlichtung (§ 36 VSBG): Hinweis „nicht bereit und nicht verpflichtet“ im Impressum | ✅ 🔎 Pflicht ab mehr als 10 Beschäftigten bei Webseite/AGB |
| EU-OS-Plattform | ✅ Kein Link mehr, die Plattform wurde im Juli 2025 eingestellt. |
| AGB | ✋ Nicht Teil der Software. Textbausteine im Angebot ggf. anwaltlich abstimmen. |

## 3. Impressum und Datenschutzerklärung (Anwalt / Datenschutz)

| Thema | Stand |
|---|---|
| Impressum § 5 DDG unter `/impressum`, aus Einstellungen → Firmendaten; Platzhalter werden markiert | ✅ ✋ Firmendaten vollständig eintragen |
| Datenschutzerklärung Art. 13 DSGVO unter `/datenschutz`: Server-Protokolle, Sitzungs-Cookie (§ 25 Abs. 2 Nr. 2 TDDDG), Kunden, Empfänger, Speicherdauer, Rechte, Aufsichtsbehörde | ✅ 🔎 |
| Keine Drittanbieter: Schriften und PDF-Bibliothek lokal (kein Google Fonts, kein CDN), keine Analyse, kein Tracking | ✅ geprüft: Seite lädt nur vom eigenen Server |
| Anfrageformular: keine Einwilligungs-Checkbox (Rechtsgrundlage Vertragsanbahnung), Hinweis mit Link | ✅ |
| Löschung alter Anfragen ohne Auftrag nach 12 Monaten | ✅ Knopf in Einstellungen → Datenschutz und Aufbewahrung ✋ regelmäßig ausführen |
| Zugriffsprotokoll nach 12 Monaten automatisch gelöscht; ältere Datenstände nach 400 Tagen (letzte 100 bleiben) | ✅ |
| Datensicherungen auf dem Server 30 Tage | ✅ ✋ Ablage außerhalb des Servers verschlüsseln |
| KI-Funktionen | 🔎 Die Server-Version nutzt keine externe KI. Die Claude-Funktionen gibt es nur, wenn das Programm auf claude.ai geöffnet wird. Dann gelten die Bedingungen von Anthropic; mit echten Kundendaten nur mit geprüfter Vertragsgrundlage nutzen. |
| AV-Verträge (Art. 28 DSGVO) mit Hoster und E-Mail-Anbieter (IONOS) | ✋ |
| Verzeichnis der Verarbeitungstätigkeiten (Art. 30), TOM (Art. 32) | ✋ |
| Datenschutzbeauftragter: Pflicht ab 20 Personen, die ständig mit personenbezogenen Daten arbeiten (§ 38 BDSG) | ✋ prüfen und ggf. in Einstellungen eintragen |

## 4. Beschäftigte (Anwalt / Fachkraft für Arbeitssicherheit)

| Thema | Stand |
|---|---|
| Zugang erst nach Einladung: Mitarbeiter bestätigt Datenschutzhinweise (Art. 13), Verpflichtung auf Vertraulichkeit (Art. 29, 32 Abs. 4 DSGVO), App-Regeln und Arbeitsschutz-Grundunterweisung; Unterschrift mit dem Finger, Name, Zeit, IP, Gerät, Textfassung mit SHA-256-Prüfsumme | ✅ 🔎 Elektronische Bestätigung in Textform (§ 126b BGB). Für Vorgänge mit Schriftform (z. B. Befristung § 14 Abs. 4 TzBfG) reicht das nicht. |
| Pflichtteile sind **Kenntnisnahmen**, keine Einwilligungen. Freiwillig und getrennt: WhatsApp-Kontakt (Datenübermittlung an Meta/USA), erkennbare Fotos; Ablehnung ohne Nachteil, Widerruf jederzeit | ✅ 🔎 Einwilligungen im Beschäftigungsverhältnis sind nur bei echter Freiwilligkeit wirksam. |
| Rechtsgrundlage Beschäftigtendaten: Art. 6 Abs. 1 lit. b/c DSGVO, § 26 BDSG „soweit anwendbar“ (nach EuGH C-34/21 umstritten) | 🔎 |
| Grundunterweisung (§ 12 ArbSchG, § 4 DGUV V1) zu Quarzstaub (TRGS 559), Lärm, Vibration, PSA, Maschinen, Strom/Leitungen, CO, Erste Hilfe, Vorsorge (ArbMedVV) | ✅ 🔎 ✋ An die Gefährdungsbeurteilung anpassen (`server/texte.js`, danach `VERSION` hochzählen). Ersetzt **nicht** die Unterweisung vor Ort; diese gesondert dokumentieren und jährlich wiederholen. |
| Sicherheits-Check vor Arbeitsbeginn in der Mitarbeiter-App (je Tag), „Gefahr melden“ an das Büro, Hinweis bei abgelaufener Unterweisung | ✅ |
| Keine Leistungs- und Verhaltenskontrolle, kein Standort | ✅ Standortzugriff ist per Server-Header gesperrt. 🔎 Bei Betriebsrat: Mitbestimmung § 87 Abs. 1 Nr. 6 BetrVG |
| Mitarbeiter sehen nur eigene Einsätze, keine Kunden-, Preis- oder Buchhaltungsdaten (serverseitig gefiltert) | ✅ |

## 5. Technik und Sicherheit

| Thema | Stand |
|---|---|
| HTTPS mit automatischem Zertifikat (Caddy), HSTS, Cookie `Secure; HttpOnly; SameSite=Lax` | ✅ mit `--profile https` und `COOKIE_SECURE=true` |
| Passwörter nur als bcrypt-Hash, Sperre nach 10 Fehlversuchen je IP in 15 Minuten | ✅ |
| Einladungslinks: 192 Bit Zufall, gespeichert nur als Hash, 7 Tage gültig, nur einmal nutzbar | ✅ |
| SMTP nur verschlüsselt (STARTTLS/SSL, TLS ≥ 1.2), Zugangsdaten nur in `.env` | ✅ |
| Serverstandort EU/Deutschland | ✋ beim Hoster wählen |
