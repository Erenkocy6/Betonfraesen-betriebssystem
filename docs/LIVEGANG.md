# Livegang (Testbetrieb) auf eigenem Server mit Domain

Stand: Dezember 2026. Ziel: Das Programm läuft unter einer eigenen Adresse mit HTTPS, Mitarbeiter bekommen Einladungslinks aufs Handy, E-Mails gehen über IONOS raus.

Dauer: etwa 1 bis 2 Stunden. Jeder Schritt sagt, wer ihn macht.

## 0. Was du vorher brauchst

| Was | Wo | Hinweis |
|---|---|---|
| Server (VPS) mit Standort in Deutschland | z. B. IONOS VPS, Hetzner Cloud, Strato | 2 CPU, 4 GB RAM, 40 GB reichen. Ubuntu 24.04. |
| Domain bzw. Subdomain | z. B. `app.betonfraesen.de` | Bei deinem Domain-Anbieter einen **A-Eintrag** auf die IP des Servers setzen. |
| IONOS-Postfach für den Versand | z. B. `info@betonfraesen.de` | E-Mail-Adresse und Passwort des Postfachs. |
| AV-Verträge (Art. 28 DSGVO) | Kundenbereich von Hoster und IONOS | Abschließen, als PDF ablegen. Pflicht, bevor echte Daten drin sind. |

## 1. Server vorbereiten (IT oder du, mit SSH)

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install docker.io docker-compose-v2 git ufw unattended-upgrades
sudo ufw allow 22/tcp && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp && sudo ufw enable
sudo usermod -aG docker $USER   # danach einmal ab- und wieder anmelden
```

Automatische Sicherheitsupdates sind mit `unattended-upgrades` an.

## 2. Programm holen

```bash
git clone https://github.com/Furkanard/Betonfraesen-betriebssystem.git betonfraesen
cd betonfraesen
cp .env.example .env
```

## 3. `.env` ausfüllen (nur auf dem Server, nie hochladen)

```bash
nano .env
```

| Eintrag | Wert |
|---|---|
| `POSTGRES_PASSWORD` | Zufallswert, 32+ Zeichen: `openssl rand -base64 36` |
| `SESSION_SECRET` | Zufallswert, 48+ Zeichen: `openssl rand -base64 48` |
| `COOKIE_SECURE` | `true` |
| `APP_BIND` | `127.0.0.1` (nur Caddy kommt von außen dran) |
| `TENANTS` | `bf` |
| `DOMAIN` | deine Adresse, z. B. `app.betonfraesen.de` |
| `PUBLIC_URL` | `https://app.betonfraesen.de` |
| `SMTP_HOST` / `SMTP_PORT` | `smtp.ionos.de` / `587` |
| `SMTP_USER` | E-Mail-Adresse des Postfachs |
| `SMTP_PASS` | Passwort des Postfachs: **tippst du selbst ein** |
| `SMTP_FROM` | `Betonfräsen GmbH <info@betonfraesen.de>` |
| `SMTP_BCC` | optional, z. B. `ablage@betonfraesen.de` |

## 4. Starten

```bash
docker compose --profile https up -d --build
docker compose logs app --tail 20
```

In der Ausgabe muss stehen: `E-Mail über SMTP aktiv`. Caddy holt das HTTPS-Zertifikat beim ersten Aufruf selbst.

## 5. Ersten Zugang für dich anlegen

```bash
docker compose exec app node adduser.js "Vorname Nachname" "Geschäftsführung"
```

Das Passwort wird einmal angezeigt: sofort in den Passwort-Manager.

## 6. Im Programm einrichten (du, im Browser)

1. `https://app.betonfraesen.de` öffnen und anmelden.
2. **Einstellungen → Firmendaten**: alle Felder ausfüllen (Anschrift, USt-IdNr., Handelsregister, Geschäftsführung, Bank). Solange Platzhalter drin sind, zeigt das Programm einen gelben Hinweis.
3. **Einstellungen → Steuer und Recht**: Freistellungsbescheinigung § 48b EStG, Datenschutz-Kontakt, Aufsichtsbehörde.
4. `…/impressum` und `…/datenschutz` aufrufen und kontrollieren. Diese beiden Links gehören auch auf die Firmen-Webseite.
5. **Einstellungen → Mitarbeiter einladen**: Name und Handynummer eingeben → „WhatsApp öffnen“ → senden. Der Mitarbeiter liest, bestätigt, unterschreibt und wählt sein Passwort, danach ist er automatisch angelegt. Den **Nachweis** pro Mitarbeiter ausdrucken (Strg+P) und zur Personalakte legen.

## 7. Datensicherung

- Der Container `backup` legt jede Nacht eine Sicherung in `./backups` ab (30 Tage).
- **Wichtig:** Sicherungen zusätzlich außerhalb des Servers aufbewahren, z. B. wöchentlich verschlüsselt auf ein NAS im Büro:
  `scp server:betonfraesen/backups/ard-*.sql.gz /pfad/zum/nas/`
- Einmal im Quartal eine Wiederherstellung testen.

## 8. Vor dem ersten echten Kunden

- [ ] AV-Verträge mit Hoster und IONOS abgeschlossen und abgelegt
- [ ] Firmendaten vollständig, keine Platzhalter mehr (gelber Hinweis weg)
- [ ] Impressum und Datenschutzerklärung von Anwalt/Datenschutzberater geprüft
- [ ] Erste Rechnung an eine Firma mit dem **KoSIT-Validator** geprüft (XRechnung)
- [ ] Steuerberater hat Rechnungsaufbau, § 13b und § 35a einmal angesehen
- [ ] Gefährdungsbeurteilung liegt vor; die Grundunterweisung in `server/texte.js` passt dazu
- [ ] Verzeichnis der Verarbeitungstätigkeiten (Art. 30 DSGVO) angelegt

## Updates einspielen

```bash
cd betonfraesen && git pull && docker compose --profile https up -d --build
```
