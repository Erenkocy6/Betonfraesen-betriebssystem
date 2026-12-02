'use strict';
// E-Mail-Versand über SMTP (z. B. IONOS: smtp.ionos.de, Port 587, STARTTLS).
// Zugangsdaten nur in .env (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM). Ohne SMTP_HOST ist der Versand aus.

const nodemailer = require('nodemailer');

const HOST = process.env.SMTP_HOST || '';
const PORT = parseInt(process.env.SMTP_PORT || '587', 10);
const FROM = process.env.SMTP_FROM || process.env.SMTP_USER || '';
const BCC = process.env.SMTP_BCC || '';   // optional: Kopie jeder Mail ins eigene Postfach (Ablage)

let tx = null;
if (HOST) {
  tx = nodemailer.createTransport({
    host: HOST,
    port: PORT,
    secure: PORT === 465,          // 465 = SSL, 587 = STARTTLS
    requireTLS: PORT !== 465,      // nie unverschlüsselt senden
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
    tls: { minVersion: 'TLSv1.2' }
  });
}

const aktiv = () => !!(tx && FROM);
const isMail = x => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(String(x || '').trim());

async function senden({ an, betreff, text, html, anhaenge, antwortAn }) {
  if (!aktiv()) throw new Error('E-Mail-Versand ist nicht eingerichtet (SMTP in .env).');
  if (!isMail(an)) throw new Error('Ungültige E-Mail-Adresse.');
  const info = await tx.sendMail({
    from: FROM, to: String(an).trim(), bcc: BCC || undefined, replyTo: antwortAn || undefined,
    subject: String(betreff || '').slice(0, 250), text: String(text || ''), html: html || undefined,
    attachments: (anhaenge || []).map(a => ({ filename: a.name, content: a.inhalt, contentType: a.typ }))
  });
  return info.messageId || '';
}

async function pruefen() { if (!aktiv()) return false; await tx.verify(); return true; }

module.exports = { aktiv, senden, pruefen, isMail, FROM };
