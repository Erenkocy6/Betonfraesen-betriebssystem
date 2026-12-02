# IONOS-Fassung (Webhosting mit PHP + MySQL)

Gleiche Schnittstelle wie `server/` (Node), aber lauffähig auf dem normalen IONOS-Webhosting ohne eigenen Server.

## Bauen und lokal testen (Docker)

```sh
./build.sh                 # erzeugt ionos/dist und einen Einrichtungs-Schlüssel (SETUP-SCHLUESSEL.txt)
docker compose up -d --build
```

Dann http://localhost:8090/setup.php öffnen. Datenbank-Host `db`, Name `betonfraesen`, Benutzer `app`, Passwort aus `docker-compose.yml`.

## Auf IONOS bringen

1. IONOS → Hosting → **Datenbanken**: MySQL-Datenbank anlegen (Passwort selbst vergeben).
2. IONOS → Domains: Subdomain (z. B. `app.betonfraesen.app`) mit eigenem Zielordner anlegen, SSL-Zertifikat zuweisen.
3. IONOS → Hosting → **PHP-Version**: 8.3 einstellen.
4. `./build.sh`, dann den **Inhalt** von `ionos/dist` (auch die versteckte `.htaccess`) per SFTP (`access-xxxx.webspace-host.com`, Port 22) in den Zielordner laden.
5. `https://app.betonfraesen.app/setup.php` öffnen, Schlüssel aus `SETUP-SCHLUESSEL.txt` und die Zugangsdaten eintragen. Die Seite löscht sich danach selbst.

Bei Programm-Updates: `./update.sh` (baut neu und lädt alles außer der Einrichtung hoch; `lib/config.php` auf dem Server bleibt). Live: https://betonfraesen.app, Ordner `betonfraesen-app`.

Neue Oberfläche (React, Quellcode in `app/`): `build.sh` baut sie mit und legt sie nach `dist/neu/`, `update.sh` lädt sie mit hoch. Erreichbar unter https://betonfraesen.app/neu/ als Vorschau, die klassische Ansicht bleibt unter `/`. Beide nutzen denselben Server und dieselben Daten; Bereiche, die noch nicht umgezogen sind, öffnen die klassische Ansicht.

Lokaler Test: nach `./build.sh` den Web-Container neu starten (`docker compose restart web`), weil `dist` neu angelegt wird.

## Was anders ist als beim Node-Server

- Datensicherung: über IONOS (Datenbank-Backups im Kundenbereich) statt eigenem Backup-Dienst.
- Aufräumen (Protokoll 12 Monate, alte Stände 400 Tage) läuft einmal am Tag beim ersten Aufruf.
- Zugangsdaten stehen in `lib/config.php` (per `.htaccess` gesperrt, nie ins Git).
