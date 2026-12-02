<?php
// Texte für neue Mitarbeiter (aus texte.json) sowie Impressum (§ 5 DDG) und Datenschutzerklärung (Art. 13 DSGVO).
// Inhalte wie server/texte.js und server/recht.js. Vor dem Echtbetrieb anwaltlich prüfen lassen.
declare(strict_types=1);

function texteVersion(): string { return (string)(json_decode((string)file_get_contents(__DIR__ . '/texte.json'), true)['version']); }
function texteFuer(array $f): array {
    $j = json_decode((string)file_get_contents(__DIR__ . '/texte.json'), true);
    $anschrift = implode(', ', array_filter([$f['strasse'] ?? '', $f['ort'] ?? ''])) ?: '[Anschrift in den Einstellungen eintragen]';
    $kontakt = implode(', ', array_filter([($f['tel'] ?? '') !== '' ? 'Tel. ' . $f['tel'] : '', $f['mail'] ?? ''])) ?: '[Kontakt eintragen]';
    $dsb = ($f['dsbName'] ?? '') !== '' ? $f['dsbName'] . (($f['dsbKontakt'] ?? '') !== '' ? ', ' . $f['dsbKontakt'] : '') : 'Ein Datenschutzbeauftragter ist derzeit nicht benannt. Fragen zum Datenschutz richten Sie bitte an die Geschäftsführung unter den oben genannten Kontaktdaten.';
    $r = ['{{firma}}' => $f['name'] ?: 'Betonfräsen GmbH', '{{anschrift}}' => $anschrift, '{{kontakt}}' => $kontakt, '{{gf}}' => ($f['gf'] ?? '') ?: '[eintragen]', '{{dsb}}' => $dsb,
          '{{aufsicht}}' => ($f['aufsicht'] ?? '') ?: 'Der Hessische Beauftragte für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden'];
    array_walk_recursive($j['texte'], function (&$v) use ($r) { if (is_string($v)) $v = strtr($v, $r); });
    return $j['texte'];
}
function pruefsumme(array $t): string { return hash('sha256', texteVersion() . json_encode($t, JF)); }

function rv($s): string { $s = trim((string)$s); return ($s !== '' && !preg_match('/Platzhalter|Musterstadt|N\. ?N\.|DE0{9}|0000|example/', $s)) ? x($s) : '<mark>[bitte eintragen]</mark>'; }
function rechtSeite(string $titel, array $f, string $body): string {
    $stand = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][(int)date('n') - 1] . ' ' . date('Y');
    return '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . x($titel) . ' – ' . x($f['name']) . '</title><link rel="stylesheet" href="/vendor/fonts/fonts.css">'
        . '<style>body{font:16px/1.6 Inter,system-ui,sans-serif;color:#0c2a1c;background:#fff;max-width:780px;margin:0 auto;padding:24px 16px 60px}h1{font:800 1.6rem Sora,system-ui,sans-serif}h2{font:700 1.1rem Sora,system-ui,sans-serif;margin-top:28px}a{color:#0f7a4a}mark{background:#fff4d6}nav{font-size:.9rem;margin-bottom:12px}small{color:#4f6e5f}</style></head>'
        . '<body><nav><a href="/">← Zum Programm</a> · <a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a></nav><h1>' . x($titel) . '</h1>' . $body . '<p><small>Stand: ' . $stand . '</small></p></body></html>';
}
function impressumHtml(array $f): string {
    return rechtSeite('Impressum', $f, '
<h2>Angaben gemäß § 5 DDG</h2>
<p><b>' . rv($f['name']) . '</b><br>' . rv($f['strasse'] ?? '') . '<br>' . rv($f['ort'] ?? '') . '</p>
<p>Vertreten durch die Geschäftsführung: ' . rv($f['gf'] ?? '') . '</p>' . (($f['komp'] ?? '') !== '' ? '<p>' . x($f['komp']) . '</p>' : '') . '
<h2>Kontakt</h2>
<p>Telefon: ' . rv($f['tel'] ?? '') . (($f['fax'] ?? '') !== '' ? '<br>Fax: ' . x($f['fax']) : '') . '<br>E-Mail: ' . rv($f['mail'] ?? '') . '</p>
<h2>Registereintrag</h2><p>' . rv($f['hrb'] ?? '') . '</p>
<h2>Umsatzsteuer</h2><p>Umsatzsteuer-Identifikationsnummer nach § 27a UStG: ' . rv($f['ustid'] ?? '') . '</p>
' . (($f['kammer'] ?? '') !== '' ? '<h2>Zuständige Kammer</h2><p>' . x($f['kammer']) . '</p>' : '') . '
<h2>Verbraucherstreitbeilegung</h2>
<p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
<h2>Verantwortlich für den Inhalt</h2><p>' . rv($f['gf'] ?? '') . ', Anschrift wie oben.</p>');
}
function datenschutzHtml(array $f): string {
    $dsb = ($f['dsbName'] ?? '') !== '' ? x($f['dsbName']) . (($f['dsbKontakt'] ?? '') !== '' ? ', ' . x($f['dsbKontakt']) : '') : 'Ein Datenschutzbeauftragter ist nicht benannt. Bitte wenden Sie sich an die oben genannte Adresse.';
    $auf = x(($f['aufsicht'] ?? '') ?: 'Der Hessische Beauftragte für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden');
    $h = (int)cfg('SESSION_HOURS', 12);
    $hoster = ($f['hoster'] ?? '') !== '' ? $f['hoster'] : 'IONOS SE, Elgendorfer Str. 57, 56410 Montabaur';
    return rechtSeite('Datenschutzerklärung', $f, '
<p>Hier erfahren Sie, welche personenbezogenen Daten wir bei der Nutzung dieses Programms und in unserer Geschäftsbeziehung verarbeiten.</p>
<h2>1. Verantwortlicher</h2>
<p>' . rv($f['name']) . ', ' . rv($f['strasse'] ?? '') . ', ' . rv($f['ort'] ?? '') . '<br>Telefon ' . rv($f['tel'] ?? '') . ', E-Mail ' . rv($f['mail'] ?? '') . '<br>Geschäftsführung: ' . rv($f['gf'] ?? '') . '</p>
<h2>2. Datenschutz-Ansprechpartner</h2><p>' . $dsb . '</p>
<h2>3. Aufruf des Programms und Server-Protokolle</h2>
<p>Beim Aufruf verarbeitet der Webserver technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Browser-Kennung. Das ist nötig, um das Programm sicher auszuliefern (Art. 6 Abs. 1 lit. f DSGVO; berechtigtes Interesse: Betrieb und Sicherheit). Das Programm wird bei ' . x($hoster) . ' auf Servern in Deutschland betrieben; der Anbieter verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO).</p>
<p>Schriften und Programmteile werden vom eigenen Server geladen. Es werden keine Inhalte von Google, Cloudflare oder anderen Drittanbietern eingebunden, keine Analyse- oder Werbedienste genutzt und keine Daten in Drittländer übermittelt.</p>
<h2>4. Anmeldung und Cookie</h2>
<p>Nur Beschäftigte und von uns berechtigte Personen können sich anmelden. Nach der Anmeldung setzen wir ein Sitzungs-Cookie („ard_s“), das nach ' . $h . ' Stunden oder beim Abmelden verfällt. Es ist technisch unbedingt erforderlich und braucht keine Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG). Zur Sicherheit protokollieren wir Anmeldungen und Änderungen mit Name, Zeitpunkt und IP-Adresse (Art. 6 Abs. 1 lit. f und Art. 32 DSGVO). Dieses Protokoll wird nach 12 Monaten gelöscht. Im Browser werden Arbeitsdaten zwischengespeichert, damit das Programm auch ohne Netz weiterläuft; beim Abmelden werden sie gelöscht.</p>
<h2>5. Kunden, Interessenten und Lieferanten</h2>
<p>Für Anfragen, Angebote, Aufträge, Ausführung, Rechnungen und Zahlungen verarbeiten wir Namen, Anschriften, Kontaktdaten, Angaben zum Objekt, Fotos der Baustelle und Zahlungsdaten (Art. 6 Abs. 1 lit. b DSGVO, bei Firmenkunden auch lit. f). Bei Barzahlungen ab den gesetzlichen Schwellen erfassen wir die Angaben aus dem Ausweis (§§ 10 ff. GwG, Art. 6 Abs. 1 lit. c DSGVO).</p>
<p>Empfänger: Steuerberatung, Finanzamt, unsere Bank, bei Bedarf Entsorgungsbetriebe und Nachunternehmer (nur die für den Auftrag nötigen Angaben), IT-Dienstleister als Auftragsverarbeiter. E-Mails versenden wir über IONOS SE, Montabaur.</p>
<p>Speicherdauer: Anfragen, aus denen kein Auftrag wird, löschen wir spätestens 12 Monate nach der letzten Rückmeldung. Unterlagen zu Aufträgen bewahren wir so lange auf, wie Gesetze es verlangen: Rechnungen und Buchungsbelege 8 Jahre, Handels- und Geschäftsbriefe 6 Jahre, Bücher und Jahresabschlüsse 10 Jahre (§ 147 AO, § 257 HGB), danach werden sie gelöscht. Gewährleistungsfristen für Bauleistungen (bis 5 Jahre) können eine längere Aufbewahrung rechtfertigen.</p>
<h2>6. Bewerber und Beschäftigte</h2>
<p>Beschäftigte erhalten vor der Freischaltung ihres Zugangs eigene Datenschutzhinweise, die sie in der App bestätigen.</p>
<h2>7. Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen aus berechtigtem Interesse (Art. 21 DSGVO). Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren, für uns zuständig ist: ' . $auf . '.</p>
<p>Eine automatisierte Entscheidungsfindung einschließlich Profiling (Art. 22 DSGVO) findet nicht statt.</p>');
}
