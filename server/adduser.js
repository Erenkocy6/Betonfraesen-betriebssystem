'use strict';
// Benutzer anlegen oder Passwort neu setzen.
// Aufruf (Docker):  docker compose exec app node adduser.js "Furkan Ardic" "Geschäftsführung"
// Das Passwort wird zufällig erzeugt und EINMAL angezeigt. Wer es vergisst: Befehl erneut ausführen.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const ROLLEN = ['Geschäftsführung', 'Buchhaltung', 'Buchhaltung (Azubi)', 'Bauleitung / Vertrieb', 'Arbeitssicherheit / SiGeKo', 'Fuhrpark', 'Hotels & Reisen', 'Werkstatt', 'Mitarbeiter'];
const [name, rolle = 'Geschäftsführung'] = process.argv.slice(2);

if (!name) {
  console.log('Aufruf: node adduser.js "Name" "Rolle"\nRollen: ' + ROLLEN.join(', '));
  process.exit(1);
}
if (!ROLLEN.includes(rolle)) {
  console.log('Unbekannte Rolle: ' + rolle + '\nErlaubt: ' + ROLLEN.join(', '));
  process.exit(1);
}

// Gut lesbares Passwort ohne verwechselbare Zeichen, 16 Zeichen
const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
const pass = Array.from(crypto.randomBytes(16), b => abc[b % abc.length]).join('');

(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const hash = await bcrypt.hash(pass, 12);
  await pool.query(
    `INSERT INTO users (name, pass_hash, rolle) VALUES ($1, $2, $3)
     ON CONFLICT (name) DO UPDATE SET pass_hash = EXCLUDED.pass_hash, rolle = EXCLUDED.rolle, aktiv = TRUE`,
    [name, hash, rolle]
  );
  await pool.end();
  console.log('Benutzer: ' + name + ' (' + rolle + ')');
  console.log('Passwort: ' + pass);
  console.log('Bitte sicher aufbewahren (Passwort-Manager). Es wird nicht noch einmal angezeigt.');
})().catch(e => { console.error('Fehler:', e.message); process.exit(1); });
