#!/bin/sh
# Baut den Upload-Ordner ionos/dist für IONOS Webhosting (PHP + MySQL).
# Danach den INHALT von ionos/dist per SFTP in den Zielordner der Subdomain laden und /setup.php aufrufen.
set -e
cd "$(dirname "$0")"
ROOT=..
node texte-export.js
rm -rf dist && mkdir -p dist/lib
cp "$ROOT/strahltechnik-prototyp.html" dist/klassisch.html
cp "$ROOT/einladung.html" dist/einladung.html
cp -R "$ROOT/vendor" dist/vendor
cp api.php einladung.php setup.php .htaccess dist/
cp lib/core.php lib/mail.php lib/recht.php lib/texte.json lib/schema.sql lib/.htaccess dist/lib/
# Die App (React) ist die Startseite. Bereiche mit der bewährten Programmlogik laufen eingebettet aus klassisch.html.
( cd "$ROOT/app" && { [ -d node_modules ] || npm ci --silent; } && npm run build --silent >/dev/null )
cp -R "$ROOT/app/dist/." dist/
# Alte Lesezeichen auf /neu/ führen zur Startseite
mkdir -p dist/neu && printf '<!DOCTYPE html><meta charset="utf-8"><script>location.replace("/"+location.hash)</script><a href="/">Weiter zur App</a>\n' > dist/neu/index.html
[ -f "$ROOT/favicon.ico" ] && cp "$ROOT/favicon.ico" dist/ || true
KEY=$(openssl rand -hex 16)
printf "<?php return '%s';\n" "$KEY" > dist/lib/setup_key.php
printf "Einrichtungs-Schlüssel für setup.php (nur einmal gültig, nach der Einrichtung wertlos):\n%s\n" "$KEY" > SETUP-SCHLUESSEL.txt
echo "Fertig: ionos/dist ($(du -sh dist | cut -f1)). Schlüssel steht in ionos/SETUP-SCHLUESSEL.txt"
