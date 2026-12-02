'use strict';
// ARD Betriebssystem – Server
// Liefert das Programm aus, speichert den Stand in PostgreSQL, Anmeldung mit Rollen, Zugriffsprotokoll.

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const mail = require('./mail');
const texte = require('./texte');
const recht = require('./recht');

const PORT = parseInt(process.env.PORT || '3000', 10);
const SECRET = process.env.SESSION_SECRET || '';
const COOKIE_SECURE = String(process.env.COOKIE_SECURE || 'true') !== 'false';
const TENANTS = String(process.env.TENANTS || 'bf').split(',').map(s => s.trim()).filter(Boolean);
const SESSION_HOURS = parseInt(process.env.SESSION_HOURS || '12', 10);
const MAX_BODY = process.env.MAX_BODY || '25mb';
const ROLLEN = ['Geschäftsführung', 'Buchhaltung', 'Buchhaltung (Azubi)', 'Bauleitung / Vertrieb', 'Arbeitssicherheit / SiGeKo', 'Fuhrpark', 'Hotels & Reisen', 'Werkstatt', 'Mitarbeiter'];
const GF = 'Geschäftsführung', MA = 'Mitarbeiter';

if (SECRET.length < 32) {
  console.error('SESSION_SECRET fehlt oder ist zu kurz (mindestens 32 Zeichen). Siehe .env.example');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL fehlt. Siehe .env.example');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  for (let i = 1; i <= 30; i++) {
    try { await pool.query(sql); return; }
    catch (e) {
      if (i === 30) throw e;
      console.log('Warte auf Datenbank … (' + i + ')');
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

// ---------- Sitzung (signiertes Cookie) ----------
const b64u = b => Buffer.from(b).toString('base64url');
function sign(payload) {
  const body = b64u(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return body + '.' + mac;
}
function verify(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const [body, mac] = token.split('.');
  const exp = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  const a = Buffer.from(mac), b = Buffer.from(exp);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return p.exp > Date.now() ? p : null;
  } catch (e) { return null; }
}
function cookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(c => {
    const i = c.indexOf('=');
    if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
function setSession(res, user) {
  const token = sign({ n: user.name, r: user.rolle, m: user.mitarbeiter_id || '', exp: Date.now() + SESSION_HOURS * 3600e3 });
  res.setHeader('Set-Cookie', `ard_s=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_HOURS * 3600}${COOKIE_SECURE ? '; Secure' : ''}`);
}
function clearSession(res) {
  res.setHeader('Set-Cookie', `ard_s=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${COOKIE_SECURE ? '; Secure' : ''}`);
}
const sessionOf = req => verify(cookies(req).ard_s);
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

async function audit(user, action, tenant, ip) {
  try { await pool.query('INSERT INTO audit_log (user_name, action, tenant, ip) VALUES ($1,$2,$3,$4)', [user || null, action, tenant || null, ip || null]); }
  catch (e) { console.error('audit', e.message); }
}

// Einfache Sperre gegen Passwort-Raten: 10 Fehlversuche je IP in 15 Minuten
const fails = new Map();
function tooMany(ip) {
  const now = Date.now(), f = (fails.get(ip) || []).filter(t => now - t < 15 * 60e3);
  fails.set(ip, f);
  return f.length >= 10;
}

// Gleich lange Prüfung auch bei unbekanntem Namen
const DUMMY = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
// Fehler in async-Routen an Express weitergeben
const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback, linklocal, uniquelocal');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), payment=()');
  next();
});
app.use('/api', express.json({ limit: MAX_BODY }));

// Bei jeder Anfrage Rolle und Sperre frisch aus der Datenbank: ein gesperrter Zugang ist sofort draußen.
const auth = h(async (req, res, next) => {
  const s = sessionOf(req);
  if (!s) return res.status(401).json({ error: 'Bitte anmelden.' });
  const r = await pool.query('SELECT name, rolle, mitarbeiter_id FROM users WHERE lower(name)=lower($1) AND aktiv', [s.n]);
  if (!r.rows[0]) { clearSession(res); return res.status(401).json({ error: 'Zugang gesperrt oder gelöscht.' }); }
  const u = r.rows[0];
  req.user = { n: u.name, r: u.rolle, m: u.mitarbeiter_id || '' };
  next();
});
const gfOnly = (req, res, next) => req.user.r === GF ? next() : res.status(403).json({ error: 'Nur für die Geschäftsführung.' });

// ---------- Mitarbeiter-Zugänge: sehen nur, was die Mitarbeiter-App braucht ----------
// Lesen: Büro-Daten (Kunden, Post, Preise, Buchhaltung …) werden entfernt, persönliche Listen auf den eigenen Mitarbeiter gefiltert.
// Schreiben: Nur diese Bereiche werden übernommen. Einträge werden ergänzt oder geändert, nie gelöscht.
const MA_LISTS = ['aufgaben', 'maengel', 'docs', 'rapporte', 'belege', 'tacho'];
const MA_BS_FIELDS = ['team', 'check', 'checkDone', 'abgefahren', 'aufmass', 'prognose'];
const own = (x, mid) => x && (x.mid === mid || (Array.isArray(x.team) && x.team.includes(mid)));
function forWorker(data, mid) {
  if (!data) return data;
  const d = data, out = {};
  const keep = ['counter', 'fahrzeuge', 'aufgaben', 'maengel', 'service', 'wplaene', 'trupps'];
  keep.forEach(k => { if (d[k] !== undefined) out[k] = d[k]; });
  out.mitarbeiter = (d.mitarbeiter || []).map(m => m.id === mid ? m : { id: m.id, name: m.name, skills: [], abw: [], ort: m.ort, kanal: '', tel: '' });
  out.baustellen = (d.baustellen || []).filter(b => (b.team || []).some(x => x.mid === mid));
  out.vorgaenge = (d.vorgaenge || []).filter(v => v.bes && v.bes.mid === mid);
  ['docs', 'belege', 'tacho'].forEach(k => { out[k] = (d[k] || []).filter(x => x.mid === mid); });
  out.rapporte = (d.rapporte || []).filter(x => own(x, mid));
  out.wchat = d.wchat && d.wchat[mid] ? { [mid]: d.wchat[mid] } : {};
  out.wpend = d.wpend && d.wpend[mid] ? { [mid]: d.wpend[mid] } : {};
  out.wprot = (d.wprot || []).slice(-50);
  out.nurMitarbeiter = true;
  return out;
}
function mergeWorker(cur, mine, mid) {
  const out = Object.assign({}, cur || {});
  const byId = (a, b, pick) => {
    const res = (a || []).slice(), idx = new Map(res.map((x, i) => [x && x.id, i]));
    (b || []).forEach(x => {
      if (!x || x.id == null || (pick && !pick(x))) return;
      if (idx.has(x.id)) res[idx.get(x.id)] = Object.assign({}, res[idx.get(x.id)], x);
      else { idx.set(x.id, res.length); res.push(x); }
    });
    return res;
  };
  MA_LISTS.forEach(k => {
    const pick = ['docs', 'belege', 'tacho'].includes(k) ? (x => x.mid === mid) : k === 'rapporte' ? (x => own(x, mid)) : null;
    if (Array.isArray(mine[k])) out[k] = byId(out[k], mine[k], pick);
  });
  // docs haben keine id: neue anhängen (gleiche Einträge nicht doppelt)
  if (Array.isArray(mine.docs)) {
    const seen = new Set((cur.docs || []).map(x => JSON.stringify(x)));
    out.docs = (cur.docs || []).concat(mine.docs.filter(x => x && x.mid === mid && x.id == null && !seen.has(JSON.stringify(x))));
  }
  if (Array.isArray(mine.baustellen)) {
    out.baustellen = (cur.baustellen || []).map(b => {
      const m = mine.baustellen.find(x => x && x.id === b.id);
      if (!m || !(b.team || []).some(x => x.mid === mid)) return b;
      const nb = Object.assign({}, b);
      MA_BS_FIELDS.forEach(f => { if (m[f] !== undefined) nb[f] = m[f]; });
      // Sicherheits-Check: nur der eigene Eintrag wird übernommen
      if (m.sicher && m.sicher[mid]) nb.sicher = Object.assign({}, b.sicher || {}, { [mid]: m.sicher[mid] });
      return nb;
    });
  }
  ['wchat', 'wpend'].forEach(k => {
    const o = Object.assign({}, cur[k] || {});
    if (mine[k] && mine[k][mid] !== undefined) o[mid] = mine[k][mid]; else if (k === 'wpend') delete o[mid];
    out[k] = o;
  });
  if (Array.isArray(mine.kilog)) {
    const seen = new Set((cur.kilog || []).map(x => x.t + '|' + x.x));
    out.kilog = (cur.kilog || []).concat(mine.kilog.filter(x => x && !seen.has(x.t + '|' + x.x)).slice(-50));
  }
  return out;
}
const tenantOk = (req, res, next) => {
  if (!TENANTS.includes(req.params.tenant)) return res.status(404).json({ error: 'Unbekannte Firma.' });
  next();
};

app.get('/api/health', h(async (req, res) => {
  let db = false;
  try { await pool.query('SELECT 1'); db = true; } catch (e) { /* db down */ }
  const s = sessionOf(req);
  let u = null;
  if (s && db) { const r = await pool.query('SELECT name, rolle, mitarbeiter_id FROM users WHERE lower(name)=lower($1) AND aktiv', [s.n]); u = r.rows[0] || null; }
  res.status(db ? 200 : 503).json({ app: 'ard-betriebssystem', ok: db, user: u ? u.name : null, rolle: u ? u.rolle : null, mid: u ? (u.mitarbeiter_id || '') : '', tenants: TENANTS, smtp: mail.aktiv() });
}));

app.post('/api/login', h(async (req, res) => {
  const ip = ipOf(req);
  if (tooMany(ip)) return res.status(429).json({ error: 'Zu viele Versuche. Bitte 15 Minuten warten.' });
  const name = String((req.body && req.body.name) || '').trim(), pass = String((req.body && req.body.pass) || '');
  const r = await pool.query('SELECT name, pass_hash, rolle, mitarbeiter_id FROM users WHERE lower(name)=lower($1) AND aktiv', [name]);
  const u = r.rows[0];
  const ok = u ? await bcrypt.compare(pass, u.pass_hash) : (await bcrypt.compare(pass, DUMMY), false);
  if (!ok) {
    fails.get(ip).push(Date.now());
    await audit(name || '?', 'login_fehlgeschlagen', null, ip);
    return res.status(401).json({ error: 'Name oder Passwort falsch.' });
  }
  setSession(res, u);
  await audit(u.name, 'login', null, ip);
  res.json({ ok: true, user: u.name, rolle: u.rolle, mid: u.mitarbeiter_id || '' });
}));

app.post('/api/logout', h(async (req, res) => {
  const s = sessionOf(req);
  clearSession(res);
  if (s) await audit(s.n, 'logout', null, ipOf(req));
  res.json({ ok: true });
}));

app.get('/api/state/:tenant', auth, tenantOk, h(async (req, res) => {
  const r = await pool.query('SELECT data, version, updated_at, updated_by FROM app_state WHERE tenant=$1', [req.params.tenant]);
  await audit(req.user.n, 'lesen', req.params.tenant, ipOf(req));
  if (!r.rows[0]) return res.json({ data: null, version: 0 });
  const x = r.rows[0];
  if (req.user.r === MA) return res.json({ data: forWorker(x.data, req.user.m), version: x.version, updatedAt: x.updated_at, updatedBy: x.updated_by });
  res.json({ data: x.data, version: x.version, updatedAt: x.updated_at, updatedBy: x.updated_by });
}));

// Nur die Versionsnummer: Das Programm fragt alle 20 Sekunden nach, ob Kollegen gespeichert haben (Alarm, Werkstatt-Bildschirm).
app.get('/api/version/:tenant', auth, tenantOk, h(async (req, res) => {
  const r = await pool.query('SELECT version FROM app_state WHERE tenant=$1', [req.params.tenant]);
  res.json({ version: r.rows[0] ? r.rows[0].version : 0 });
}));

app.put('/api/state/:tenant', auth, tenantOk, h(async (req, res) => {
  const { data, version } = req.body || {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return res.status(400).json({ error: 'Daten fehlen.' });
  const t = req.params.tenant, client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cur = await client.query('SELECT version, data FROM app_state WHERE tenant=$1 FOR UPDATE', [t]);
    const curVer = cur.rows[0] ? cur.rows[0].version : 0;
    if ((parseInt(version, 10) || 0) !== curVer) {
      await client.query('ROLLBACK');
      const theirs = cur.rows[0] ? cur.rows[0].data : null;
      return res.status(409).json({ error: 'Jemand anderes hat inzwischen gespeichert.', data: req.user.r === MA ? forWorker(theirs, req.user.m) : theirs, version: curVer });
    }
    let save = data;
    if (req.user.r === MA) {
      if (!req.user.m) { await client.query('ROLLBACK'); return res.status(403).json({ error: 'Dieser Zugang ist keinem Mitarbeiter zugeordnet.' }); }
      if (!cur.rows[0]) { await client.query('ROLLBACK'); return res.status(403).json({ error: 'Das Büro muss zuerst einmal speichern.' }); }
      save = mergeWorker(cur.rows[0].data, data, req.user.m);
    }
    if (cur.rows[0]) {
      await client.query('INSERT INTO app_state_history (tenant, version, data, saved_by) SELECT tenant, version, data, updated_by FROM app_state WHERE tenant=$1', [t]);
      await client.query('UPDATE app_state SET data=$2, version=version+1, updated_at=now(), updated_by=$3 WHERE tenant=$1', [t, save, req.user.n]);
    } else {
      await client.query('INSERT INTO app_state (tenant, version, data, updated_by) VALUES ($1, 1, $2, $3)', [t, save, req.user.n]);
    }
    await client.query('COMMIT');
    await audit(req.user.n, 'speichern', t, ipOf(req));
    res.json({ ok: true, version: curVer + 1 });
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('save', e.message);
    res.status(500).json({ error: 'Speichern fehlgeschlagen.' });
  } finally { client.release(); }
}));

// ---------- Zugänge verwalten (nur Geschäftsführung) ----------
const ABC = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newPass = () => Array.from(crypto.randomBytes(14), b => ABC[b % ABC.length]).join('');

app.get('/api/users', auth, gfOnly, h(async (req, res) => {
  const r = await pool.query('SELECT name, rolle, aktiv, mitarbeiter_id, created_at FROM users ORDER BY aktiv DESC, name');
  res.json(r.rows.map(u => ({ name: u.name, rolle: u.rolle, aktiv: u.aktiv, mid: u.mitarbeiter_id || '', angelegt: u.created_at })));
}));

// Anlegen oder neues Passwort. Das Passwort wird nur in dieser Antwort einmal geliefert.
app.post('/api/users', auth, gfOnly, h(async (req, res) => {
  const b = req.body || {}, name = String(b.name || '').trim().slice(0, 80), rolle = String(b.rolle || ''), mid = String(b.mid || '').trim().slice(0, 40);
  if (name.length < 2) return res.status(400).json({ error: 'Bitte einen Namen angeben.' });
  if (!ROLLEN.includes(rolle)) return res.status(400).json({ error: 'Unbekannte Rolle.' });
  if (rolle === MA && !mid) return res.status(400).json({ error: 'Ein Mitarbeiter-Zugang braucht die Zuordnung zu einem Mitarbeiter.' });
  if (name.toLowerCase() === req.user.n.toLowerCase() && rolle !== GF) return res.status(400).json({ error: 'Du kannst dir die Geschäftsführung nicht selbst wegnehmen.' });
  const pass = newPass(), hash = await bcrypt.hash(pass, 12);
  const r = await pool.query(
    `INSERT INTO users (name, pass_hash, rolle, mitarbeiter_id) VALUES ($1, $2, $3, $4)
     ON CONFLICT (name) DO UPDATE SET pass_hash = EXCLUDED.pass_hash, rolle = EXCLUDED.rolle, mitarbeiter_id = EXCLUDED.mitarbeiter_id, aktiv = TRUE
     RETURNING (xmax = 0) AS neu, name`, [name, hash, rolle, mid || null]);
  await audit(req.user.n, (r.rows[0].neu ? 'zugang_angelegt: ' : 'passwort_neu: ') + r.rows[0].name + ' (' + rolle + ')', null, ipOf(req));
  res.json({ ok: true, name: r.rows[0].name, rolle, mid, pass, neu: r.rows[0].neu });
}));

app.post('/api/users/aktiv', auth, gfOnly, h(async (req, res) => {
  const name = String((req.body && req.body.name) || '').trim(), aktiv = !!(req.body && req.body.aktiv);
  if (name.toLowerCase() === req.user.n.toLowerCase()) return res.status(400).json({ error: 'Du kannst dich nicht selbst sperren.' });
  const r = await pool.query('UPDATE users SET aktiv=$2 WHERE lower(name)=lower($1) RETURNING name', [name, aktiv]);
  if (!r.rows[0]) return res.status(404).json({ error: 'Zugang nicht gefunden.' });
  await audit(req.user.n, (aktiv ? 'zugang_entsperrt: ' : 'zugang_gesperrt: ') + r.rows[0].name, null, ipOf(req));
  res.json({ ok: true });
}));

// Export des kompletten Stands (nur Geschäftsführung)
app.get('/api/export/:tenant', auth, tenantOk, h(async (req, res) => {
  if (req.user.r !== 'Geschäftsführung') return res.status(403).json({ error: 'Nur für die Geschäftsführung.' });
  const r = await pool.query('SELECT data, version FROM app_state WHERE tenant=$1', [req.params.tenant]);
  await audit(req.user.n, 'export', req.params.tenant, ipOf(req));
  res.setHeader('Content-Disposition', `attachment; filename="ard-export-${req.params.tenant}-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(r.rows[0] || { data: null, version: 0 });
}));

// Zugriffsprotokoll ansehen (nur Geschäftsführung)
app.get('/api/audit', auth, h(async (req, res) => {
  if (req.user.r !== 'Geschäftsführung') return res.status(403).json({ error: 'Nur für die Geschäftsführung.' });
  const r = await pool.query('SELECT at, user_name, action, tenant, ip FROM audit_log ORDER BY at DESC LIMIT 500');
  res.json(r.rows);
}));

// ---------- E-Mail aus dem Programm (Postausgang) ----------
// Das Büro gibt jede Nachricht selbst frei; der Server versendet sie dann über SMTP mit PDF/XML im Anhang.
app.post('/api/mail', auth, h(async (req, res) => {
  if (req.user.r === MA) return res.status(403).json({ error: 'Nicht erlaubt.' });
  if (!mail.aktiv()) return res.status(503).json({ error: 'E-Mail-Versand ist nicht eingerichtet.' });
  const b = req.body || {};
  if (!mail.isMail(b.an)) return res.status(400).json({ error: 'Bitte eine gültige E-Mail-Adresse angeben.' });
  const anhaenge = (Array.isArray(b.anhaenge) ? b.anhaenge : []).slice(0, 5).map(a => ({
    name: String(a.name || 'Anhang').replace(/[^\w.\-äöüÄÖÜß ]/g, '_').slice(0, 120),
    typ: /^(application\/(pdf|xml)|text\/plain)$/.test(a.typ) ? a.typ : 'application/octet-stream',
    inhalt: Buffer.from(String(a.base64 || ''), 'base64')
  }));
  if (anhaenge.reduce((n, a) => n + a.inhalt.length, 0) > 15 * 1024 * 1024) return res.status(413).json({ error: 'Anhänge zu groß (max. 15 MB).' });
  try {
    const id = await mail.senden({ an: b.an, betreff: b.betreff, text: b.text, anhaenge });
    await audit(req.user.n, 'mail_gesendet: ' + String(b.betreff || '').slice(0, 80) + ' an ' + String(b.an).trim(), null, ipOf(req));
    res.json({ ok: true, id });
  } catch (e) {
    console.error('mail', e.message);
    res.status(502).json({ error: 'Versand fehlgeschlagen: ' + e.message });
  }
}));

// ---------- Mitarbeiter einladen: erst Bestätigung und Unterschrift, dann Zugang ----------
const EINLADUNG_TAGE = parseInt(process.env.EINLADUNG_TAGE || '7', 10);
const PUBLIC_URL = String(process.env.PUBLIC_URL || '').replace(/\/+$/, '');
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const FIRMEN_NAME = { bf: 'Betonfräsen GmbH', hk: 'A.R.D. Kugelstrahltechnik GmbH & Co. KG' };
async function firmaVon(tenant) {
  const r = await pool.query('SELECT data FROM app_state WHERE tenant=$1', [tenant]);
  const st = (r.rows[0] && r.rows[0].data && r.rows[0].data.settings) || {};
  return Object.assign({ name: FIRMEN_NAME[tenant] || tenant }, st.firma || {}, { dsbName: st.dsbName, dsbKontakt: st.dsbKontakt, aufsicht: st.aufsicht });
}
const basisUrl = req => PUBLIC_URL || ((req.headers['x-forwarded-proto'] || req.protocol) + '://' + req.headers.host);

app.get('/api/einladungen', auth, gfOnly, h(async (req, res) => {
  const r = await pool.query(`SELECT id, tenant, name, tel, mail, funktion, rolle, mitarbeiter_id, status, erstellt_von, erstellt_am, gueltig_bis, bestaetigt_am, bestaetigungen
    FROM einladungen ORDER BY erstellt_am DESC LIMIT 200`);
  res.json(r.rows.map(x => Object.assign(x, { abgelaufen: x.status === 'offen' && new Date(x.gueltig_bis) < new Date() })));
}));

app.post('/api/einladungen', auth, gfOnly, h(async (req, res) => {
  const b = req.body || {};
  const tenant = String(b.tenant || TENANTS[0]);
  if (!TENANTS.includes(tenant)) return res.status(400).json({ error: 'Unbekannte Firma.' });
  const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const tel = String(b.tel || '').trim().slice(0, 40), mailAdr = String(b.mail || '').trim().slice(0, 120);
  const rolle = ROLLEN.includes(b.rolle) ? b.rolle : MA, funktion = String(b.funktion || '').trim().slice(0, 80);
  if (name.length < 3 || !/\s/.test(name)) return res.status(400).json({ error: 'Bitte Vor- und Nachnamen angeben.' });
  if (!tel && !mailAdr) return res.status(400).json({ error: 'Bitte Handynummer oder E-Mail angeben, sonst kommt der Link nicht an.' });
  if (mailAdr && !mail.isMail(mailAdr)) return res.status(400).json({ error: 'Die E-Mail-Adresse stimmt nicht.' });
  const vorhanden = await pool.query('SELECT 1 FROM users WHERE lower(name)=lower($1)', [name]);
  if (vorhanden.rows[0]) return res.status(409).json({ error: 'Es gibt schon einen Zugang mit diesem Namen.' });
  await pool.query(`UPDATE einladungen SET status='zurueckgezogen' WHERE status='offen' AND lower(name)=lower($1)`, [name]);
  const mid = String(b.mid || '').trim().slice(0, 40) || ('m' + Date.now().toString(36));
  const token = crypto.randomBytes(24).toString('base64url');
  const r = await pool.query(`INSERT INTO einladungen (token_hash, tenant, name, tel, mail, funktion, rolle, mitarbeiter_id, erstellt_von, gueltig_bis)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, now() + ($10 || ' days')::interval) RETURNING id, gueltig_bis`,
    [sha(token), tenant, name, tel || null, mailAdr || null, funktion || null, rolle, mid, req.user.n, String(EINLADUNG_TAGE)]);
  const link = basisUrl(req) + '/einladung/' + token;
  const f = await firmaVon(tenant);
  const text = `Hallo ${name.split(' ')[0]},\n\nwillkommen bei ${f.name}! Bevor dein Zugang zur Firmen-App freigeschaltet wird, lies bitte die Hinweise zu Datenschutz und Arbeitsschutz und bestätige sie mit deiner Unterschrift auf dem Handy:\n\n${link}\n\nDer Link gilt ${EINLADUNG_TAGE} Tage und nur für dich. Bitte nicht weiterleiten.\n\nViele Grüße\n${req.user.n}\n${f.name}`;
  let gemailt = false, mailFehler = '';
  if (mailAdr && mail.aktiv() && b.perMail !== false) {
    try { await mail.senden({ an: mailAdr, betreff: 'Deine Einladung zur App von ' + f.name, text }); gemailt = true; }
    catch (e) { mailFehler = e.message; }
  }
  await audit(req.user.n, 'einladung_erstellt: ' + name + ' (' + rolle + ')' + (gemailt ? ', per E-Mail' : ''), tenant, ipOf(req));
  res.json({ ok: true, id: r.rows[0].id, link, text, mid, gemailt, mailFehler, gueltigBis: r.rows[0].gueltig_bis });
}));

app.post('/api/einladungen/:id/zurueck', auth, gfOnly, h(async (req, res) => {
  const r = await pool.query(`UPDATE einladungen SET status='zurueckgezogen' WHERE id=$1 AND status='offen' RETURNING name`, [parseInt(req.params.id, 10) || 0]);
  if (!r.rows[0]) return res.status(404).json({ error: 'Keine offene Einladung.' });
  await audit(req.user.n, 'einladung_zurueckgezogen: ' + r.rows[0].name, null, ipOf(req));
  res.json({ ok: true });
}));

// Nachweis als druckbare Seite (für Personalakte; Strg+P → als PDF speichern)
app.get('/api/einladungen/:id/nachweis', auth, gfOnly, h(async (req, res) => {
  const r = await pool.query('SELECT * FROM einladungen WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
  const e = r.rows[0];
  if (!e || e.status !== 'bestaetigt') return res.status(404).send('Kein bestätigter Nachweis.');
  await audit(req.user.n, 'nachweis_angesehen: ' + e.name, e.tenant, ipOf(req));
  const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = d => new Date(d).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' });
  const b = e.bestaetigungen || {};
  const teile = (e.texte || []).map(t => `<section><h2>${x(t.titel)}</h2>${t.absaetze.map(([k, v]) => `<p><b>${x(k)}:</b> ${x(v)}</p>`).join('')}
    <p class="ok">${b[t.id] ? '☑' : '☐'} ${x(t.bestaetigung)}${t.pflicht ? '' : ' (freiwillig)'}</p></section>`).join('');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
  res.send(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Nachweis ${x(e.name)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:20px}h2{font-size:15px;margin:22px 0 6px}p{margin:4px 0}.ok{font-weight:600;margin-top:8px}table{border-collapse:collapse;margin:10px 0}td{padding:3px 12px 3px 0;vertical-align:top}.sig{border:1px solid #999;max-width:360px;margin-top:6px}@media print{body{margin:0}}</style></head><body>
<h1>Nachweis: Datenschutz, Vertraulichkeit und Arbeitsschutz-Grundunterweisung</h1>
<table><tr><td>Mitarbeiter</td><td><b>${x(e.name)}</b>${e.funktion ? ', ' + x(e.funktion) : ''}</td></tr>
<tr><td>Firma</td><td>${x((await firmaVon(e.tenant)).name)}</td></tr>
<tr><td>Bestätigt am</td><td>${dt(e.bestaetigt_am)} (Uhrzeit Deutschland)</td></tr>
<tr><td>Eingeladen von</td><td>${x(e.erstellt_von)} am ${dt(e.erstellt_am)}</td></tr>
<tr><td>IP-Adresse / Gerät</td><td>${x(e.ip)}<br><small>${x(e.geraet)}</small></td></tr>
<tr><td>Textfassung</td><td>${x(e.text_version)}, Prüfsumme SHA-256 <small>${x(e.text_pruefsumme)}</small></td></tr></table>
${teile}
<h2>Unterschrift</h2><p>${x(e.unterschrift_name)}</p>${e.unterschrift_bild ? `<img class="sig" alt="Unterschrift" src="${x(e.unterschrift_bild)}">` : ''}
<p style="margin-top:20px;font-size:12px;color:#555">Elektronisch bestätigt in Textform (§ 126b BGB). Die Unterweisung vor Ort an Maschine und Baustelle ist gesondert zu dokumentieren.</p>
</body></html>`);
}));

// Öffentlich (nur mit gültigem Link): Einladung lesen und bestätigen
const offeneEinladung = async token => {
  if (!/^[\w-]{20,64}$/.test(String(token || ''))) return null;
  const r = await pool.query(`SELECT * FROM einladungen WHERE token_hash=$1`, [sha(token)]);
  const e = r.rows[0];
  if (!e || e.status !== 'offen' || new Date(e.gueltig_bis) < new Date()) return e ? { fehler: e.status === 'bestaetigt' ? 'Diese Einladung wurde schon bestätigt. Du kannst dich in der App anmelden.' : 'Dieser Link ist nicht mehr gültig. Bitte im Büro einen neuen anfordern.' } : null;
  return e;
};
app.get('/api/einladung/:token', h(async (req, res) => {
  const ip = ipOf(req);
  if (tooMany(ip)) return res.status(429).json({ error: 'Zu viele Versuche. Bitte 15 Minuten warten.' });
  const e = await offeneEinladung(req.params.token);
  if (!e) { (fails.get(ip) || fails.set(ip, []).get(ip)).push(Date.now()); return res.status(404).json({ error: 'Link ungültig.' }); }
  if (e.fehler) return res.status(410).json({ error: e.fehler });
  const f = await firmaVon(e.tenant), t = texte.texte(f);
  res.json({ name: e.name, funktion: e.funktion, rolle: e.rolle, firma: f.name, gueltigBis: e.gueltig_bis, version: texte.VERSION, texte: t });
}));
app.post('/api/einladung/:token', h(async (req, res) => {
  const ip = ipOf(req);
  if (tooMany(ip)) return res.status(429).json({ error: 'Zu viele Versuche. Bitte 15 Minuten warten.' });
  const e = await offeneEinladung(req.params.token);
  if (!e) { (fails.get(ip) || fails.set(ip, []).get(ip)).push(Date.now()); return res.status(404).json({ error: 'Link ungültig.' }); }
  if (e.fehler) return res.status(410).json({ error: e.fehler });
  const b = req.body || {}, f = await firmaVon(e.tenant), t = texte.texte(f), summe = texte.pruefsumme(t);
  if (b.version !== texte.VERSION) return res.status(409).json({ error: 'Die Texte wurden inzwischen geändert. Bitte die Seite neu laden und erneut lesen.' });
  const ok = {};
  for (const x of t) {
    ok[x.id] = !!(b.bestaetigt && b.bestaetigt[x.id]);
    if (x.pflicht && !ok[x.id]) return res.status(400).json({ error: 'Bitte alle Pflichtpunkte bestätigen: ' + x.titel });
  }
  const uname = String(b.unterschriftName || '').trim().replace(/\s+/g, ' ');
  if (uname.toLowerCase() !== e.name.toLowerCase()) return res.status(400).json({ error: 'Bitte deinen vollständigen Namen so eintippen: ' + e.name });
  const bild = String(b.unterschriftBild || '');
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(bild) || bild.length < 1500 || bild.length > 400000) return res.status(400).json({ error: 'Bitte mit dem Finger im Feld unterschreiben.' });
  const pass = String(b.passwort || '');
  if (pass.length < 10) return res.status(400).json({ error: 'Das Passwort braucht mindestens 10 Zeichen.' });
  if (pass.toLowerCase().includes(e.name.split(' ')[0].toLowerCase())) return res.status(400).json({ error: 'Das Passwort darf deinen Namen nicht enthalten.' });
  const hash = await bcrypt.hash(pass, 12);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lock = await client.query(`SELECT status FROM einladungen WHERE id=$1 FOR UPDATE`, [e.id]);
    if (lock.rows[0].status !== 'offen') { await client.query('ROLLBACK'); return res.status(410).json({ error: 'Diese Einladung wurde schon benutzt.' }); }
    const u = await client.query(`INSERT INTO users (name, pass_hash, rolle, mitarbeiter_id) VALUES ($1,$2,$3,$4) ON CONFLICT (name) DO NOTHING RETURNING id`, [e.name, hash, e.rolle, e.mitarbeiter_id]);
    if (!u.rows[0]) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Es gibt schon einen Zugang mit diesem Namen. Bitte im Büro melden.' }); }
    await client.query(`UPDATE einladungen SET status='bestaetigt', bestaetigt_am=now(), ip=$2, geraet=$3, text_version=$4, text_pruefsumme=$5, bestaetigungen=$6, unterschrift_name=$7, unterschrift_bild=$8, texte=$9 WHERE id=$1`,
      [e.id, ip, String(req.headers['user-agent'] || '').slice(0, 300), texte.VERSION, summe, JSON.stringify(ok), uname, bild, JSON.stringify(t)]);
    // Mitarbeiter automatisch im Programm anlegen bzw. ergänzen (nur bei Rolle Mitarbeiter oder vorhandener Zuordnung)
    const st = await client.query('SELECT version, data FROM app_state WHERE tenant=$1 FOR UPDATE', [e.tenant]);
    if (st.rows[0]) {
      const data = st.rows[0].data || {}, list = Array.isArray(data.mitarbeiter) ? data.mitarbeiter : [];
      const heute = new Date().toISOString().slice(0, 10);
      const nachweis = { datum: heute, version: texte.VERSION, einladung: e.id, whatsapp: ok.whatsapp, fotos: ok.fotos };
      const i = list.findIndex(m => m && m.id === e.mitarbeiter_id);
      if (i >= 0) list[i] = Object.assign({}, list[i], { tel: list[i].tel || e.tel || '', mail: list[i].mail || e.mail || '', whatsappOk: !!ok.whatsapp, fotoOk: !!ok.fotos, unterweisung: heute, datenschutz: nachweis });
      else if (e.rolle === MA) list.push({ id: e.mitarbeiter_id, name: e.name, tel: e.tel || '', mail: e.mail || '', kanal: 'App', lang: 'de', skills: e.funktion ? [e.funktion] : [], abw: [], ort: '', vorsorge: '', ersthelfer: false, fsKontrolle: '', whatsappOk: !!ok.whatsapp, fotoOk: !!ok.fotos, unterweisung: heute, datenschutz: nachweis });
      data.mitarbeiter = list;
      await client.query('INSERT INTO app_state_history (tenant, version, data, saved_by) SELECT tenant, version, data, updated_by FROM app_state WHERE tenant=$1', [e.tenant]);
      await client.query('UPDATE app_state SET data=$2, version=version+1, updated_at=now(), updated_by=$3 WHERE tenant=$1', [e.tenant, data, 'Einladung: ' + e.name]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally { client.release(); }
  await audit(e.name, 'einladung_bestaetigt (Zugang angelegt, ' + e.rolle + ')', e.tenant, ip);
  // Kopie der Texte an den Mitarbeiter (Art. 13 DSGVO: Informationen zur Verfügung stellen)
  if (e.mail && mail.aktiv()) {
    const txt = t.map(x => x.titel.toUpperCase() + '\n' + x.absaetze.map(([k, v]) => k + ': ' + v).join('\n') + '\n[' + (ok[x.id] ? 'x' : ' ') + '] ' + x.bestaetigung).join('\n\n');
    mail.senden({ an: e.mail, betreff: 'Deine Bestätigung bei ' + f.name + ' (Kopie für dich)', text: 'Hallo ' + e.name + ',\n\ndanke, dein Zugang ist freigeschaltet. Anmeldename: ' + e.name + '\n\nHier zum Nachlesen die Texte, die du am ' + new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) + ' bestätigt hast:\n\n' + txt + '\n\nFassung ' + texte.VERSION }).catch(err => console.error('mail kopie', err.message));
  }
  res.json({ ok: true, name: e.name });
}));

// ---------- Aufbewahrung: Zugriffsprotokoll nach AUDIT_TAGE löschen (Standard 365) ----------
const AUDIT_TAGE = parseInt(process.env.AUDIT_TAGE || '365', 10);
const HISTORY_TAGE = parseInt(process.env.HISTORY_TAGE || '400', 10);
async function aufraeumen() {
  try {
    await pool.query(`DELETE FROM audit_log WHERE at < now() - ($1 || ' days')::interval`, [String(AUDIT_TAGE)]);
    // Ältere Zwischenstände löschen, die letzten 100 je Firma bleiben immer erhalten
    await pool.query(`DELETE FROM app_state_history h WHERE saved_at < now() - ($1 || ' days')::interval
      AND id NOT IN (SELECT id FROM app_state_history x WHERE x.tenant=h.tenant ORDER BY version DESC LIMIT 100)`, [String(HISTORY_TAGE)]);
    await pool.query(`UPDATE einladungen SET status='zurueckgezogen' WHERE status='offen' AND gueltig_bis < now() - interval '30 days'`);
  } catch (e) { console.error('aufraeumen', e.message); }
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Nicht gefunden.' }));

// Das Programm selbst
const PUBLIC = path.join(__dirname, 'public');
// Pflichtseiten, öffentlich ohne Anmeldung (Firmendaten aus Einstellungen → Firmendaten)
const rechtSeite = fn => h(async (req, res) => {
  const f = await firmaVon(TENANTS[0]);
  f.sessionStunden = SESSION_HOURS;
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'");
  res.send(fn(f));
});
app.get('/impressum', rechtSeite(recht.impressum));
app.get('/datenschutz', rechtSeite(recht.datenschutz));
app.get('/einladung/:token', (req, res) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'");
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.sendFile(path.join(PUBLIC, 'einladung.html'));
});
app.use('/vendor', express.static(path.join(PUBLIC, 'vendor'), { maxAge: '30d', immutable: true }));
app.use(express.static(PUBLIC, { index: 'index.html', maxAge: 0 }));
app.get('*', (req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));

// Fehler sauber abfangen
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Daten zu groß. Bitte große Fotos entfernen.' });
  console.error(err);
  res.status(500).json({ error: 'Serverfehler.' });
});

migrate().then(() => {
  app.listen(PORT, () => console.log('ARD Betriebssystem läuft auf Port ' + PORT + (mail.aktiv() ? ', E-Mail über SMTP aktiv' : ', E-Mail-Versand aus (SMTP fehlt)')));
  aufraeumen(); setInterval(aufraeumen, 24 * 3600e3).unref();
}).catch(e => { console.error('Datenbank nicht erreichbar:', e.message); process.exit(1); });
