'use strict';
// Benutzer anlegen oder Passwort neu setzen.
// Aufruf (Docker):  docker compose exec app node adduser.js "Furkan Ardic" "Geschäftsführung"
// Mitarbeiter-Zugang: docker compose exec app node adduser.js "Andrej K." "Mitarbeiter" m1   (m1 = Mitarbeiter-ID im Programm)
// Bequemer: im Programm unter Einstellungen → Zugänge.
// Das Passwort wird zufällig erzeugt und EINMAL angezeigt. Wer es vergisst: Befehl erneut ausführen.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const ROLLEN = ['Geschäftsführung', 'Buchhaltung', 'Buchhaltung (Azubi)', 'Bauleitung / Vertrieb', 'Arbeitssicherheit / SiGeKo', 'Fuhrpark', 'Hotels & Reisen', 'Werkstatt', 'Mitarbeiter'];
const [name, rolle = 'Geschäftsführung', mid = ''] = process.argv.slice(2);

if (!name) {
  console.log('Aufruf: node adduser.js "Name" "Rolle"\nRollen: ' + ROLLEN.join(', '));
  process.exit(1);
}
if (!ROLLEN.includes(rolle)) {
  console.log('Unbekannte Rolle: ' + rolle + '\nErlaubt: ' + ROLLEN.join(', '));
  process.exit(1);
}
if (rolle === 'Mitarbeiter' && !mid) {
  console.log('Ein Mitarbeiter-Zugang braucht die Mitarbeiter-ID (z. B. m1) als dritten Wert.');
  process.exit(1);
}

// Gut lesbares Passwort ohne verwechselbare Zeichen, 16 Zeichen
const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
const pass = Array.from(crypto.randomBytes(16), b => abc[b % abc.length]).join('');

(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const hash = await bcrypt.hash(pass, 12);
  await pool.query(
    `INSERT INTO users (name, pass_hash, rolle, mitarbeiter_id) VALUES ($1, $2, $3, $4)
     ON CONFLICT (name) DO UPDATE SET pass_hash = EXCLUDED.pass_hash, rolle = EXCLUDED.rolle, mitarbeiter_id = EXCLUDED.mitarbeiter_id, aktiv = TRUE`,
    [name, hash, rolle, mid || null]
  );
  await pool.end();
  console.log('Benutzer: ' + name + ' (' + rolle + (mid ? ', Mitarbeiter ' + mid : '') + ')');
  console.log('Passwort: ' + pass);
  console.log('Bitte sicher aufbewahren (Passwort-Manager). Es wird nicht noch einmal angezeigt.');
})().catch(e => { console.error('Fehler:', e.message); process.exit(1); });
