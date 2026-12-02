#!/bin/sh
# Programm-Update auf IONOS: baut neu und lädt alles AUSSER Einrichtung (setup.php, Schlüssel) hoch.
# lib/config.php auf dem Server bleibt unangetastet. Fragt einmal nach dem SFTP-Passwort.
set -e
cd "$(dirname "$0")"
# Zugang steht lokal in ionos/.sftp-ziel (nicht im Git), z. B.: su1234567@access-0000000000.webspace-host.com
[ -n "$IONOS_SFTP" ] || IONOS_SFTP=$(cat .sftp-ziel 2>/dev/null || true)
[ -n "$IONOS_SFTP" ] || { echo "Bitte SFTP-Zugang in ionos/.sftp-ziel eintragen (benutzer@host)."; exit 1; }
ZIEL="$IONOS_SFTP:betonfraesen-app/"
./build.sh >/dev/null
rm -f dist/setup.php dist/lib/setup_key.php SETUP-SCHLUESSEL.txt
scp -4 -r dist/index.html dist/klassisch.html dist/einladung.html dist/api.php dist/einladung.php dist/.htaccess dist/lib dist/vendor dist/assets dist/neu dist/manifest.webmanifest dist/sw.js dist/*.png "$ZIEL"
echo "UPDATE FERTIG"
