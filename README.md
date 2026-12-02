# ARD Betriebssystem („Betonfräsen“)

Interne Software der A.R.D. Kugelstrahltechnik GmbH & Co. KG für Betonfräsen und Kugelstrahlen.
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

**API (für spätere Erweiterungen):** `GET /api/health`, `POST /api/login`, `POST /api/logout`, `GET/PUT /api/state/:firma`, `GET /api/export/:firma` und `GET /api/audit` (nur Geschäftsführung).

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
| `server/` | Node.js-Server (`server.js`), Datenbank-Schema (`schema.sql`), Benutzer anlegen (`adduser.js`) |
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
- **Rollen:** Geschäftsführung, Buchhaltung, Bauleitung, Arbeitssicherheit, Fuhrpark, Hotels, Werkstatt

## Grundregeln

1. Das System sendet nie selbst. Es schreibt Entwürfe, ein Mensch prüft und sendet.
2. Beträge werden immer per Code gerechnet.
3. Nichts wird gelöscht oder überschrieben ohne Rückfrage.
4. Kundendaten gehen nicht an Dritte. Datensicherungen gehören **nicht** in dieses Repository.

## Nächste Schritte

- Hosting (AWS Frankfurt oder Hetzner) einrichten, Domain verbinden
- Daten feiner speichern (je Vorgang statt kompletter Stand), damit mehrere Personen gleichzeitig arbeiten können
- KI über den Server (Amazon Bedrock EU) statt nur im Claude-Artifact
- Anbindung Mail/Kalender, WhatsApp Business
- Rechtscheck vor dem Livegang (DSGVO, GoBD, E-Rechnung, Impressum). Ersetzt keine Anwalts- oder Steuerberatung.
