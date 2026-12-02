'use strict';
// ARD Betriebssystem – Server
// Liefert das Programm aus, speichert den Stand in PostgreSQL, Anmeldung mit Rollen, Zugriffsprotokoll.

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const PORT = parseInt(process.env.PORT || '3000', 10);
const SECRET = process.env.SESSION_SECRET || '';
const COOKIE_SECURE = String(process.env.COOKIE_SECURE || 'true') !== 'false';
const TENANTS = String(process.env.TENANTS || 'hk,bf').split(',').map(s => s.trim()).filter(Boolean);
const SESSION_HOURS = parseInt(process.env.SESSION_HOURS || '12', 10);
const MAX_BODY = process.env.MAX_BODY || '25mb';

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
  const token = sign({ n: user.name, r: user.rolle, exp: Date.now() + SESSION_HOURS * 3600e3 });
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

const auth = (req, res, next) => {
  const s = sessionOf(req);
  if (!s) return res.status(401).json({ error: 'Bitte anmelden.' });
  req.user = s;
  next();
};
const tenantOk = (req, res, next) => {
  if (!TENANTS.includes(req.params.tenant)) return res.status(404).json({ error: 'Unbekannte Firma.' });
  next();
};

app.get('/api/health', h(async (req, res) => {
  let db = false;
  try { await pool.query('SELECT 1'); db = true; } catch (e) { /* db down */ }
  const s = sessionOf(req);
  res.status(db ? 200 : 503).json({ app: 'ard-betriebssystem', ok: db, user: s ? s.n : null, rolle: s ? s.r : null });
}));

app.post('/api/login', h(async (req, res) => {
  const ip = ipOf(req);
  if (tooMany(ip)) return res.status(429).json({ error: 'Zu viele Versuche. Bitte 15 Minuten warten.' });
  const name = String((req.body && req.body.name) || '').trim(), pass = String((req.body && req.body.pass) || '');
  const r = await pool.query('SELECT name, pass_hash, rolle FROM users WHERE lower(name)=lower($1) AND aktiv', [name]);
  const u = r.rows[0];
  const ok = u ? await bcrypt.compare(pass, u.pass_hash) : (await bcrypt.compare(pass, DUMMY), false);
  if (!ok) {
    fails.get(ip).push(Date.now());
    await audit(name || '?', 'login_fehlgeschlagen', null, ip);
    return res.status(401).json({ error: 'Name oder Passwort falsch.' });
  }
  setSession(res, u);
  await audit(u.name, 'login', null, ip);
  res.json({ ok: true, user: u.name, rolle: u.rolle });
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
      return res.status(409).json({ error: 'Jemand anderes hat inzwischen gespeichert.', data: cur.rows[0] ? cur.rows[0].data : null, version: curVer });
    }
    if (cur.rows[0]) {
      await client.query('INSERT INTO app_state_history (tenant, version, data, saved_by) SELECT tenant, version, data, updated_by FROM app_state WHERE tenant=$1', [t]);
      await client.query('UPDATE app_state SET data=$2, version=version+1, updated_at=now(), updated_by=$3 WHERE tenant=$1', [t, data, req.user.n]);
    } else {
      await client.query('INSERT INTO app_state (tenant, version, data, updated_by) VALUES ($1, 1, $2, $3)', [t, data, req.user.n]);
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

app.use('/api', (req, res) => res.status(404).json({ error: 'Nicht gefunden.' }));

// Das Programm selbst
const PUBLIC = path.join(__dirname, 'public');
app.use(express.static(PUBLIC, { index: 'index.html', maxAge: 0 }));
app.get('*', (req, res) => res.sendFile(path.join(PUBLIC, 'index.html')));

// Fehler sauber abfangen
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Daten zu groß. Bitte große Fotos entfernen.' });
  console.error(err);
  res.status(500).json({ error: 'Serverfehler.' });
});

migrate().then(() => {
  app.listen(PORT, () => console.log('ARD Betriebssystem läuft auf Port ' + PORT));
}).catch(e => { console.error('Datenbank nicht erreichbar:', e.message); process.exit(1); });
