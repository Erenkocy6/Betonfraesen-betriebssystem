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
| `strahltechnik-prototyp.html` | Das komplette Programm (eine Datei, reines HTML/CSS/JavaScript) |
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
