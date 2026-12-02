# ARD Betriebssystem („Betonfräsen“)

Interne Software der A.R.D. Kugelstrahltechnik GmbH & Co. KG für Betonfräsen und Kugelstrahlen.
Von der Anfrage bis zur bezahlten Rechnung, mit Einsatzplanung, Mitarbeiter-App und KI-Unterstützung.

**Stand:** Prototyp. Alle Daten liegen nur im Browser des jeweiligen Geräts (localStorage). Noch kein Server, keine gemeinsame Datenbank.

## Starten

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

Öffnet `http://localhost:8765/` im Browser. Alternativ `strahltechnik-prototyp.html` direkt öffnen.
Die KI-Funktionen (Claude), Diktat und Datei-Speichern laufen nur, wenn die Seite als Claude-Artifact auf claude.ai geöffnet wird. Ohne Claude arbeitet das Programm mit festen Regeln weiter.

## Dateien

| Datei | Inhalt |
|---|---|
| `strahltechnik-prototyp.html` | Das komplette Programm (eine Datei, reines HTML/CSS/JavaScript) |
| `design-auswahl.html` | Die 7 Designvorschläge. Gewählt: Design 3 „Wachstum“ |
| `docs/hosting-aws-plan.md` | Plan für den Betrieb bei AWS Frankfurt |
| `docs/anfragen-hosting.txt` | Anfragen an AWS und Hetzner (Entwürfe) |
| `start.ps1` | Kleiner lokaler Webserver zum Starten |

## Was das Programm kann

- **Posteingang:** E-Mail, WhatsApp-Text, Foto. Sortiert nach Anfrage, Auftrag, Rechnung, Termin, Reklamation, Spam. Liste „Das musst du heute tun“
- **Vorgänge:** Anfrage → Besichtigung → Angebot → Auftrag → Ausführung → Abnahme → Rechnung → Zahlung
- **Angebotshilfe:** Stichworte (Deutsch/Türkisch, auch gesprochen) → Angebotstext und Preis. Preise: Fräsen 4,50 €/m², Wartezeit 299 €/h
- **Aufmaß:** Foto vom Zettel → Rechnung wird per Code nachgerechnet
- **Dokumente:** Angebot, Auftragsbestätigung, Lieferschein, Rechnung, E-Rechnung (ZUGFeRD/XRechnung-Vorschau), Kopieren, PDF, Textdatei
- **Einsatzplanung:** Trupps, Nachrichten an Mitarbeiter in de/tr/bg, Bestätigungen, Checklisten, Hotels
- **Projekt-Ordner, Fuhrpark, Maschinen, Werkstatt, Lager, Belege, Buchhaltung (SKR03-Vorschläge)**
- **Arbeitssicherheit und Fristen:** Unterweisung, Vorsorge, Führerschein, TRGS 519/524, TÜV, UVV, Fahrtenschreiber
- **Einkauf & Reklamation, Ausschreibungen**
- **Datensicherung:** verschlüsselte Sicherungsdatei (AES-GCM)
- **Rollen:** Geschäftsführung, Buchhaltung, Bauleitung, Arbeitssicherheit, Fuhrpark, Hotels, Werkstatt

## Grundregeln

1. Das System sendet nie selbst. Es schreibt Entwürfe, ein Mensch prüft und sendet.
2. Beträge werden immer per Code gerechnet.
3. Nichts wird gelöscht oder überschrieben ohne Rückfrage.
4. Kundendaten gehen nicht an Dritte. Datensicherungen gehören **nicht** in dieses Repository.

## Nächste Schritte

- Instagram „der_fraeser“ (Beitragsentwürfe)
- Hosting (AWS Frankfurt oder Hetzner) mit gemeinsamer Datenbank und Anmeldung
- Anbindung Mail/Kalender, WhatsApp Business
- Rechtscheck vor dem Livegang (DSGVO, GoBD, E-Rechnung, Impressum). Ersetzt keine Anwalts- oder Steuerberatung.
