'use strict';
// Öffentliche Pflichtseiten: Impressum (§ 5 DDG) und Datenschutzerklärung (Art. 13 DSGVO).
// Inhalte kommen aus Einstellungen → Firmendaten. Fehlende Angaben erscheinen als [bitte eintragen].
// Vor dem Echtbetrieb anwaltlich prüfen lassen.

const x = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fehlt = '<mark>[bitte eintragen]</mark>';
const v = s => (s && String(s).trim() && !/Platzhalter|Musterstadt|N\. ?N\.|DE0{9}|0000|example/.test(s)) ? x(s) : fehlt;

function seite(titel, f, body) {
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${x(titel)} – ${x(f.name)}</title><link rel="stylesheet" href="/vendor/fonts/fonts.css">
<style>body{font:16px/1.6 Inter,system-ui,sans-serif;color:#0c2a1c;background:#fff;max-width:780px;margin:0 auto;padding:24px 16px 60px}h1{font:800 1.6rem Sora,system-ui,sans-serif}h2{font:700 1.1rem Sora,system-ui,sans-serif;margin-top:28px}a{color:#0f7a4a}mark{background:#fff4d6}nav{font-size:.9rem;margin-bottom:12px}small{color:#4f6e5f}</style></head>
<body><nav><a href="/">← Zum Programm</a> · <a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a></nav><h1>${x(titel)}</h1>${body}
<p><small>Stand: ${new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</small></p></body></html>`;
}

function impressum(f) {
  const komp = f.komp ? `<p>${x(f.komp)}</p>` : '';
  return seite('Impressum', f, `
<h2>Angaben gemäß § 5 DDG</h2>
<p><b>${v(f.name)}</b><br>${v(f.strasse)}<br>${v(f.ort)}</p>
<p>Vertreten durch die Geschäftsführung: ${v(f.gf)}</p>${komp}
<h2>Kontakt</h2>
<p>Telefon: ${v(f.tel)}${f.fax ? '<br>Fax: ' + x(f.fax) : ''}<br>E-Mail: ${v(f.mail)}</p>
<h2>Registereintrag</h2>
<p>${v(f.hrb)}</p>
<h2>Umsatzsteuer</h2>
<p>Umsatzsteuer-Identifikationsnummer nach § 27a UStG: ${v(f.ustid)}</p>
${f.kammer ? `<h2>Zuständige Kammer</h2><p>${x(f.kammer)}</p>` : ''}
<h2>Verbraucherstreitbeilegung</h2>
<p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
<h2>Verantwortlich für den Inhalt</h2>
<p>${v(f.gf)}, Anschrift wie oben.</p>`);
}

function datenschutz(f) {
  const dsb = f.dsbName ? `${x(f.dsbName)}${f.dsbKontakt ? ', ' + x(f.dsbKontakt) : ''}` : 'Ein Datenschutzbeauftragter ist nicht benannt. Bitte wenden Sie sich an die oben genannte Adresse.';
  const aufsicht = x(f.aufsicht || 'Der Hessische Beauftragte für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden');
  return seite('Datenschutzerklärung', f, `
<p>Hier erfahren Sie, welche personenbezogenen Daten wir bei der Nutzung dieses Programms und in unserer Geschäftsbeziehung verarbeiten.</p>
<h2>1. Verantwortlicher</h2>
<p>${v(f.name)}, ${v(f.strasse)}, ${v(f.ort)}<br>Telefon ${v(f.tel)}, E-Mail ${v(f.mail)}<br>Geschäftsführung: ${v(f.gf)}</p>
<h2>2. Datenschutz-Ansprechpartner</h2><p>${dsb}</p>
<h2>3. Aufruf des Programms und Server-Protokolle</h2>
<p>Beim Aufruf verarbeitet unser Server technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Browser-Kennung. Das ist nötig, um das Programm sicher auszuliefern (Art. 6 Abs. 1 lit. f DSGVO; berechtigtes Interesse: Betrieb und Sicherheit). Das Programm wird bei ${v(f.hoster)} in Deutschland bzw. der EU betrieben; der Anbieter verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO).</p>
<p>Schriften und Programmteile werden vom eigenen Server geladen. Es werden keine Inhalte von Google, Cloudflare oder anderen Drittanbietern eingebunden, keine Analyse- oder Werbedienste genutzt und keine Daten in Drittländer übermittelt.</p>
<h2>4. Anmeldung und Cookie</h2>
<p>Nur Beschäftigte und von uns berechtigte Personen können sich anmelden. Nach der Anmeldung setzen wir ein Sitzungs-Cookie („ard_s“), das nach ${x(f.sessionStunden || 12)} Stunden oder beim Abmelden verfällt. Es ist technisch unbedingt erforderlich und braucht keine Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG). Zur Sicherheit protokollieren wir Anmeldungen und Änderungen mit Name, Zeitpunkt und IP-Adresse (Art. 6 Abs. 1 lit. f und Art. 32 DSGVO). Dieses Protokoll wird nach 12 Monaten gelöscht. Im Browser werden Arbeitsdaten zwischengespeichert, damit das Programm auch ohne Netz weiterläuft; beim Abmelden werden sie gelöscht.</p>
<h2>5. Kunden, Interessenten und Lieferanten</h2>
<p>Für Anfragen, Angebote, Aufträge, Ausführung, Rechnungen und Zahlungen verarbeiten wir Namen, Anschriften, Kontaktdaten, Angaben zum Objekt, Fotos der Baustelle und Zahlungsdaten (Art. 6 Abs. 1 lit. b DSGVO, bei Firmenkunden auch lit. f). Bei Barzahlungen ab den gesetzlichen Schwellen erfassen wir die Angaben aus dem Ausweis (§§ 10 ff. GwG, Art. 6 Abs. 1 lit. c DSGVO).</p>
<p>Empfänger: Steuerberatung, Finanzamt, unsere Bank, bei Bedarf Entsorgungsbetriebe und Nachunternehmer (nur die für den Auftrag nötigen Angaben), IT-Dienstleister als Auftragsverarbeiter. E-Mails versenden wir über ${v(f.mailAnbieter || 'IONOS SE, Montabaur')}.</p>
<p>Speicherdauer: Anfragen, aus denen kein Auftrag wird, löschen wir spätestens 12 Monate nach der letzten Rückmeldung. Unterlagen zu Aufträgen bewahren wir so lange auf, wie Gesetze es verlangen: Rechnungen und Buchungsbelege 8 Jahre, Handels- und Geschäftsbriefe 6 Jahre, Bücher und Jahresabschlüsse 10 Jahre (§ 147 AO, § 257 HGB), danach werden sie gelöscht. Gewährleistungsfristen für Bauleistungen (bis 5 Jahre) können eine längere Aufbewahrung rechtfertigen.</p>
<h2>6. Bewerber und Beschäftigte</h2>
<p>Beschäftigte erhalten vor der Freischaltung ihres Zugangs eigene Datenschutzhinweise, die sie in der App bestätigen.</p>
<h2>7. Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen aus berechtigtem Interesse (Art. 21 DSGVO). Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren, für uns zuständig ist: ${aufsicht}.</p>
<p>Eine automatisierte Entscheidungsfindung einschließlich Profiling (Art. 22 DSGVO) findet nicht statt.</p>`);
}

module.exports = { impressum, datenschutz };
