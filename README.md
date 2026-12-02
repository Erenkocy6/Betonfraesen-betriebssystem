# ARD Betriebssystem („Betonfräsen“)

Interne Software der **Betonfräsen GmbH** für Betonfräsen und Kugelstrahlen. Weitere Firmen der Gruppe (z. B. A.R.D. Kugelstrahltechnik, Krane) werden später über `TENANTS` freigeschaltet und bekommen eigene Zugänge und Rechte.
Von der Anfrage bis zur bezahlten Rechnung, mit Einsatzplanung, Mitarbeiter-App und KI-Unterstützung.

**Stand:** Prototyp mit Server. Läuft auf drei Arten:

| Art | Daten liegen | Für |
|---|---|---|
| **Docker (Server + Datenbank)** | PostgreSQL, für alle Geräte gleich | Echten Betrieb im Büro oder bei AWS/Hetzner |
| Lokal mit `start.ps1` | nur im Browser dieses PCs | Schnell ansehen |
| Claude-Artifact auf claude.ai | nur im Browser | Mit KI-Funktionen (Claude, Diktat) |

## Starten mit Docker (empfohlen)

Voraussetzung: Docker Desktop (Windows) oder Docker auf dem Server.

```powershell
copy .env.example .env
```

In `.env` zwei lange Zufallswerte eintragen (`POSTGRES_PASSWORD`, `SESSION_SECRET`). Für einen Test ohne HTTPS: `COOKIE_SECURE=false`.

```powershell
docker compose up -d --build
```

Ersten Benutzer anlegen (das Passwort wird einmal angezeigt):

```powershell
docker compose exec app node adduser.js "Furkan Ardic" "Geschäftsführung"
```

Dann `http://localhost:3000/` öffnen und anmelden.

**Weitere Zugänge** legt die Geschäftsführung im Programm an: *Einstellungen → Zugänge* (Rolle wählen, bei Mitarbeitern den Mitarbeiter zuordnen, Passwort wird einmal angezeigt). Dort lassen sich auch neue Passwörter vergeben und Zugänge sperren.

**Rolle „Mitarbeiter“:** sieht nach der Anmeldung nur die eigene Mitarbeiter-App (Einsätze, Checkliste, Rapport, Belege, Werkstattaufträge, Chat). Der Server liefert dafür nur einen gefilterten Stand ohne Kunden, Preise, Post und Buchhaltung und übernimmt beim Speichern nur diese Bereiche, nur für den eigenen Mitarbeiter, ohne etwas zu löschen. Per Befehl: `docker compose exec app node adduser.js "Andrej K." "Mitarbeiter" m1` (`m1` = Mitarbeiter-ID).

**Im Internet mit HTTPS:** Domain (z. B. `app.ard-kugelstrahltechnik.de`) per DNS auf den Server zeigen lassen, in `.env` `DOMAIN=` setzen, dann:

```powershell
docker compose --profile https up -d --build
```

Caddy holt das Zertifikat automatisch.

### Was im Docker-Paket steckt

| Dienst | Aufgabe |
|---|---|
| `app` | Node.js-Server: liefert das Programm aus, Anmeldung, speichert den Stand |
| `db` | PostgreSQL 16 |
| `backup` | tägliche Sicherung nach `./backups`, 30 Tage aufbewahrt |
| `caddy` | HTTPS mit automatischem Zertifikat (nur mit `--profile https`) |

**Datenbank-Tabellen:** `users` (Anmeldung, Rollen), `app_state` (aktueller Stand je Firma), `app_state_history` (jeder frühere Stand, zur Wiederherstellung), `audit_log` (wer hat wann gelesen, gespeichert, sich angemeldet).

**Gleichzeitiges Arbeiten:** Speichern zwei Personen fast gleichzeitig, gewinnt die erste. Die zweite bekommt einen Hinweis und den neuen Stand. Die verlorene Änderung steht in `app_state_history`.

**API (für spätere Erweiterungen):** `GET /api/health`, `POST /api/login`, `POST /api/logout`, `GET/PUT /api/state/:firma`, `GET /api/export/:firma`, `GET /api/audit`, `GET/POST /api/users` und `POST /api/users/aktiv` (letzte vier nur Geschäftsführung).

**Automatischer Test:** Bei jedem Hochladen auf GitHub startet `.github/workflows/ci.yml` alles in Docker und prüft Anmeldung, Speichern, Konflikt, Protokoll und Sicherung.

## Starten ohne Server

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Öffnet `http://localhost:8765/`. Die KI-Funktionen (Claude), Diktat und Datei-Speichern laufen nur als Claude-Artifact auf claude.ai. Ohne Claude arbeitet das Programm mit festen Regeln weiter.

## Dateien

| Datei | Inhalt |
|---|---|
| `app/` | Die App (React, Vite, Tailwind): Startseite, Menü, Übersicht, Auswertung, Kalender, Stunden, Vorgänge, Kunden, Mitarbeiter, Belege, Einstellungen. Offline-Start über `public/sw.js`. `npm run dev` in `app/` startet sie zum Entwickeln |
| `strahltechnik-prototyp.html` | Programmlogik der übrigen Bereiche (Posteingang, Planung, Dokumente, Fuhrpark …), der Mitarbeiter-App und der Kundenseite. Wird als `klassisch.html` ausgeliefert und läuft in der App eingebettet im gleichen Design |
| `design-auswahl.html` | Die 7 Designvorschläge. Gewählt: Design 3 „Wachstum“ |
| `docs/hosting-aws-plan.md` | Plan für den Betrieb bei AWS Frankfurt |
| `docs/anfragen-hosting.txt` | Anfragen an AWS und Hetzner (Entwürfe) |
| `start.ps1` | Kleiner lokaler Webserver zum Starten ohne Docker |
| `server/` | Node.js-Server (`server.js`), Datenbank-Schema (`schema.sql`), Benutzer anlegen (`adduser.js`), E-Mail (`mail.js`), Texte für neue Mitarbeiter (`texte.js`), Impressum/Datenschutz (`recht.js`) |
| `einladung.html` | Seite, die neue Mitarbeiter über ihren Einladungslink öffnen (bestätigen, unterschreiben, Passwort wählen) |
| `vendor/` | Schriften und PDF-Bibliothek, vom eigenen Server ausgeliefert (keine Google Fonts, kein CDN) |
| `docs/LIVEGANG.md` | Schritt für Schritt auf eigenen Server mit Domain, HTTPS und IONOS-E-Mail |
| `docs/RECHTSPRUEFUNG.md` | Prüfliste für Anwalt, Datenschutz und Steuerberater |
| `Dockerfile`, `docker-compose.yml`, `Caddyfile`, `.env.example` | Betrieb mit Docker, Datenbank, Sicherung, HTTPS |
| `.github/workflows/ci.yml` | Automatischer Test bei jedem Hochladen |

## Was das Programm kann

- **Posteingang:** E-Mail, WhatsApp-Text, Foto. Sortiert nach Anfrage, Auftrag, Rechnung, Termin, Reklamation, Spam. Liste „Das musst du heute tun“
- **Vorgänge:** Anfrage → Besichtigung → Angebot → Auftrag → Ausführung → Abnahme → Rechnung → Zahlung
- **Angebotshilfe:** Stichworte (Deutsch/Türkisch, auch gesprochen) → Angebotstext und Preis. Preise: Fräsen 4,50 €/m², Wartezeit 299 €/h
- **Aufmaß:** Foto vom Zettel → Rechnung wird per Code nachgerechnet
- **Dokumente:** Angebot, Auftragsbestätigung, Lieferschein, Rechnung, E-Rechnung (ZUGFeRD/XRechnung-Vorschau), Kopieren, PDF, Textdatei
- **Einsatzplanung:** Trupps, Nachrichten an Mitarbeiter in de/tr/bg, Bestätigungen, Checklisten, Hotels
- **Projekt-Ordner, Fuhrpark, Maschinen, Werkstatt, Lager, Belege, Buchhaltung (SKR03-Vorschläge)**
- **Arbeitssicherheit und Fristen:** Unterweisung, Vorsorge, Führerschein, TRGS 519/524, TÜV, UVV, Fahrtenschreiber
- **Einkauf & Reklamation, Ausschreibungen, Instagram „der_fraeser“** (Beitragsentwürfe)
- **Datensicherung:** verschlüsselte Sicherungsdatei (AES-GCM)
- **Rechnung nach § 14 UStG:** Leistungszeitraum, § 13b (Bauleistungen an Bauunternehmen), § 35a-Ausweis und Aufbewahrungshinweis für Privatkunden, § 48b-Freistellung, E-Rechnung XRechnung 3.0 (CII) als Datei, **Storno** mit eigener Nummer (GoBD)
- **Widerrufsbelehrung** mit Muster-Formular in Angebot und Auftragsbestätigung für Privatkunden, Nachweis bei vorzeitigem Beginn
- **Mitarbeiter einladen:** Link per WhatsApp/SMS/E-Mail, Mitarbeiter bestätigt Datenschutzhinweise, Vertraulichkeit, App-Regeln und Arbeitsschutz-Grundunterweisung mit Unterschrift, erst dann entsteht der Zugang. Nachweis zum Ausdrucken
- **Arbeitsschutz in der Mitarbeiter-App:** Sicherheits-Check vor Arbeitsbeginn, „Gefahr melden“, Hinweis bei fälliger Unterweisung, Foto-/Datenschutzhinweise
- **E-Mail über SMTP (IONOS):** freigegebene Angebote/Rechnungen gehen direkt raus, mit PDF und XML im Anhang
- **Impressum und Datenschutzerklärung** unter `/impressum` und `/datenschutz`, aus den Firmendaten
- **Rollen:** Geschäftsführung, Buchhaltung, Bauleitung, Arbeitssicherheit, Fuhrpark, Hotels, Werkstatt, Mitarbeiter (nur eigene Mitarbeiter-App)

## Anleitung: So arbeitest du mit der App

Die App läuft im Browser auf Handy, Tablet und Computer, überall mit derselben Oberfläche und denselben Daten. Adresse: **https://betonfraesen.app**

### Einrichten und anmelden

1. Adresse öffnen und mit Namen und Passwort anmelden. Zugänge vergibt die Geschäftsführung unter *Einstellungen → Zugänge*.
2. **Wie eine App aufs Handy legen:**
   - iPhone: in Safari auf *Teilen* tippen, dann *Zum Home-Bildschirm*.
   - Android: in Chrome das Menü *⋮* öffnen, dann *App installieren* oder *Zum Startbildschirm hinzufügen*.
   - Danach startet die App ohne Browserleiste mit eigenem Symbol.
3. Oben rechts wechselst du zwischen hell und dunkel. Daneben steht, ob gespeichert ist. Die Anzeige *Gespeichert* bedeutet: Der Stand liegt auf dem Server und ist für alle Kollegen gleich.

### Bedienung

| Gerät | Menü |
|---|---|
| Computer | Links stehen alle Bereiche, nach Themen gruppiert. Zahlen am Menüpunkt zeigen, was auf dich wartet, zum Beispiel neue Anfragen. |
| Handy, Tablet | Unten liegt eine Leiste mit **Start, Vorgänge, Planung, Belege** und **Menü** für alle übrigen Bereiche. |

- **Suchen:** Feld oben oder `Strg+K` (Mac: `⌘K`). Findet Seiten, Vorgänge, Kunden und Mitarbeiter.
- **Zurück:** Die Zurück-Taste des Browsers oder Handys funktioniert überall. Jede Seite hat eine eigene Adresse, du kannst sie also als Lesezeichen speichern oder weiterschicken.
- **Was du siehst, hängt von deiner Rolle ab.** Es gibt Geschäftsführung, Buchhaltung, Bauleitung, Arbeitssicherheit, Fuhrpark, Hotels, Werkstatt und Mitarbeiter.

### Ein Auftrag von Anfang bis Ende

1. **Anfrage kommt rein.** Kunden schreiben per Formular, E-Mail oder WhatsApp. Alles landet im *Posteingang*. Mit *+ Nachricht hereinholen* trägst du eine Mail, eine WhatsApp-Nachricht oder ein Foto selbst ein. Das Programm sortiert die Nachrichten ein, etwa als Anfrage, Rechnung, Termin, Reklamation oder Spam, und schlägt den nächsten Schritt vor.
2. **Vorgang anlegen.** Das geht direkt aus der Anfrage oder unter *Vorgänge → Neuer Vorgang*. Der Kunde wird automatisch angelegt. Unter *Kunden* prüfst du neue Kontakte nur noch, mit *Neuer Kunde* trägst du einen selbst ein.
3. **Vorgang bearbeiten.** Unter *Vorgänge* einen Vorgang antippen, dann *Bearbeiten und Dokumente*. Die Leiste oben zeigt, wo der Auftrag steht:
   Anfrage → Klärung → Besichtigung → Angebot → Auftrag → Ausführung → Abnahme → Rechnung → Bezahlt.
   Rechts steht jeweils der nächste Schritt als Knopf, zum Beispiel *Angebot erstellen*, *Auftrag anlegen*, *Rechnung erstellen (Entwurf)* oder *Als bezahlt buchen*.
4. **Freigeben.** Angebote, Rechnungen und Nachrichten entstehen immer erst als Entwurf. Unter *Freigaben* liest du jeden Entwurf, änderst ihn bei Bedarf und klickst *Freigeben und senden*. Ohne diesen Klick geht nichts raus.
5. **Dokumente.** Angebot, Auftragsbestätigung, Lieferschein, Rechnung und E-Rechnung (XRechnung) findest du im Vorgang unter *Dokumente*: als PDF, zum Kopieren oder als Datei. Eine falsche Rechnung wird storniert, nicht gelöscht. Sie bekommt dafür eine eigene Stornonummer.
6. **Zahlung.** Im Vorgang *Zahlung erfassen*. Offene Posten und Mahnentwürfe stehen unter *Buchhaltung*.

### Baustelle und Team

- **Einsatzplanung:** In der Wochenübersicht siehst du, wer wann wo ist. *+ Neuer Einsatz* legt eine Baustelle an, mit Zeitraum, Adresse, Treffpunkt, Fahrzeug und Hotel. Das Programm schlägt passende Mitarbeiter vor und schreibt ihnen eine Nachricht in ihrer Sprache (Deutsch, Türkisch oder Bulgarisch). Bestätigungen und Rückfragen siehst du am Einsatz. Die Zahl am Menüpunkt *Einsatzplanung* zeigt offene Rückfragen.
- **Projekt-Ordner:** ein Ordner pro Projekt mit Fotos, Tagesrapporten, Aufmaß und Unterlagen. Mit einem Klick schickst du alles gesammelt an den Kunden.
- **Mitarbeiter:** Stammdaten, Fähigkeiten, Nachweise mit Fristen und Abwesenheiten. Neue Leute holst du mit *Einladen* dazu: Der Link geht per WhatsApp, SMS oder E-Mail raus. Der Mitarbeiter bestätigt Datenschutz und Grundunterweisung mit Unterschrift, erst dann entsteht sein Zugang.
- **Mitarbeiter-App:** Mitarbeiter melden sich mit ihrem eigenen Zugang an und sehen nur ihre App: Einsätze, Checkliste, Sicherheits-Check, Tagesrapport, Belege fotografieren, Werkstattaufträge und Chat mit dem Büro. Kunden, Preise und Buchhaltung sehen sie nicht.
- **Hotels & Reisen:** Unterkünfte je Einsatz, von der Anfrage bis zur Buchungsnummer.

### Betrieb

- **Fuhrpark:** Fahrzeuge mit TÜV, UVV und Fahrtenschreiber. Fahrerkarten und Auswertungen werden geprüft. Farben zeigen, was bald fällig (gelb) oder überfällig (rot) ist.
- **Maschinen & Geräte:** UVV, E-Check und Wartung.
- **Werkstatt:** Aufträge für die Halle anlegen und Mitarbeitern zuweisen, mit Priorität.
- **Lager:** Bestand, Mindestbestand und Lagerplatz. Mit *Buchung erfassen* buchst du Ein- und Ausgänge. Ist etwas knapp, schlägt das Programm eine Bestellung vor. Kundenware in der Halle ist mit Ausgabe erfasst.
- **Einkauf & Reklamation:** Bestellungen und Reklamationen an einem Ort.
- **Arbeitssicherheit:** Unterweisungen, Vorsorge und Führerscheinkontrolle mit Fristen je Mitarbeiter.

### Verwaltung

- **Belege:** Quittung fotografieren oder hochladen. Das Programm schlägt Baustelle und Kategorie vor. Oben stehen Belege, die deine Hilfe brauchen. Über die Filter findest du Belege nach Kategorie, Mitarbeiter, Ordner und Zeitraum. *CSV* exportiert für den Steuerberater, mit SKR03-Konto und Summe.
- **Buchhaltung:** offene Posten, Eingangsrechnungen, DATEV-Export und Fragen an den Steuerberater.
- **Datensicherung:** Mit *Sicherung auf den Laptop* lädst du eine verschlüsselte Sicherungsdatei herunter. Mit *Sicherung einspielen* holst du sie zurück. Der Server sichert zusätzlich jeden Stand automatisch.
- **Einstellungen:** Firmendaten (Pflicht für Rechnungen und Impressum), Preise, Datenschutz, Zugänge und Export aller Daten.

### Verkauf

- **Vertrieb:** Interessenten und Leads mit Status.
- **Ausschreibungen:** Öffentliche Aufträge sammeln und bewerten. Aus einer Ausschreibung wird mit einem Klick ein Vorgang.
- **Instagram:** Beitragsentwürfe aus fertigen Baustellen. Veröffentlicht wird nur nach deiner Freigabe.

### Zahlen, Kalender und Stunden

- **Auswertung** (*Start → Auswertung*, für Geschäftsführung und Buchhaltung):
  - Umsatz des Jahres mit Vergleich zum Vorjahr, offene Posten mit Überfälligen, Wert der Angebote und Aufträge in Aussicht und die Angebotsquote der letzten 12 Monate.
  - Umsatz pro Monat als Diagramm. Mit *Tabelle* siehst du die genauen Zahlen. Darunter stehen die durchschnittliche Zeit von Anfrage bis Rechnung und wie schnell Kunden zahlen.
  - **Nachkalkulation je Projekt:** Erlös gegen die echten Kosten. Der Lohn kommt aus den Tagesrapporten (Stunden × Stundensatz aus *Einstellungen → Preise*), dazu Belege, Eingangsrechnungen und Hotels. Das Ergebnis und die Marge stehen je Projekt. Noch nicht abgerechnete Projekte sind als „vorläufig“ markiert.
  - Wo die Vorgänge stehen, offene Rechnungen nach Alter, Auslastung des Teams in den nächsten 4 Wochen und die besten Kunden.
- **Kalender** (*Baustelle & Team → Kalender*):
  - Alles in einem Kalender: Einsätze, Besichtigungen, Termine, Werkstattaufträge, Urlaub und Krankheit, Zahlungsziele und Prüffristen (TÜV, UVV, E-Check, Fahrtenschreiber, Unterweisung, Nachweise).
  - Oben blendest du Arten ein und aus. Rot umrandet sind Rückfragen vom Team und überfällige Fristen. Mit einem Tipp auf einen Eintrag öffnest du den Einsatz, Vorgang oder Mitarbeiter.
  - Am Computer gibt es die Monatsansicht, am Handy die Liste.
  - *In Handy-Kalender übernehmen* speichert eine Kalenderdatei (.ics). Auf dem Handy öffnen, dann stehen alle Termine im iPhone-, Android-, Outlook- oder Google-Kalender.
- **Stunden** (*Baustelle & Team → Stunden*):
  - Stunden je Mitarbeiter und Monat, direkt aus den Tagesrapporten. Antippen zeigt jeden Tag mit Baustelle.
  - **Fehlende Rapporte** fallen sofort auf: Tage, an denen jemand eingeplant war, aber kein Rapport kam.
  - *Für Lohnbüro exportieren* speichert eine Excel-taugliche Liste mit Summe je Mitarbeiter.

### Gut zu wissen

- **Mehrere Personen gleichzeitig:** Speichern zwei Kollegen zur selben Zeit, werden die Änderungen zusammengeführt. Bei echtem Widerspruch gilt die Fassung, die zuerst auf dem Server war. Die andere bleibt als Kopie im Browser.
- **Ohne Internet** (Tiefgarage, Funkloch): Die App startet trotzdem, wenn sie vorher einmal mit Netz geöffnet war. Du arbeitest normal weiter, oben steht *Offline*. Sobald wieder Netz da ist, lädt sie alles hoch und führt es mit den Änderungen der Kollegen zusammen.
- **Alte Links** (`…/#buero/…`, `…/neu/`) führen automatisch an die richtige Stelle.

## Grundregeln

1. Das System sendet nie ohne Freigabe. Es schreibt Entwürfe, ein Mensch prüft und klickt auf „Freigeben und senden“.
2. Beträge werden immer per Code gerechnet.
3. Nichts wird gelöscht oder überschrieben ohne Rückfrage.
4. Kundendaten gehen nicht an Dritte. Datensicherungen gehören **nicht** in dieses Repository.

## Nächste Schritte

- Livegang nach `docs/LIVEGANG.md`
- Weitere Firmen (Kugelstrahltechnik, Krane) als eigene Mandanten freischalten
- Daten feiner speichern (je Vorgang statt kompletter Stand), damit mehrere Personen gleichzeitig arbeiten können
- KI über den Server (Amazon Bedrock EU) statt nur im Claude-Artifact
- Anbindung Mail/Kalender, WhatsApp Business
- Rechtscheck vor dem Livegang (DSGVO, GoBD, E-Rechnung, Impressum). Ersetzt keine Anwalts- oder Steuerberatung.
