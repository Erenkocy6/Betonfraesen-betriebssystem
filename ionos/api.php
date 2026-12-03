<?php
// Betonfräsen Betriebssystem – Schnittstelle für IONOS Webhosting. Alle Anfragen an /api/…, /impressum, /datenschutz landen hier (.htaccess).
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/mail.php';
require __DIR__ . '/lib/recht.php';

sicherheitsHeader();
if (!is_file(__DIR__ . '/lib/config.php')) out(503, ['error' => 'Noch nicht eingerichtet. Bitte setup.php aufrufen.']);
set_exception_handler(function (Throwable $e) { error_log((string)$e); out(500, ['error' => 'Serverfehler.']); });

$path = '/' . trim((string)parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');
$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
if ($base !== '' && str_starts_with($path, $base)) $path = substr($path, strlen($base)) ?: '/';
$M = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$seg = array_values(array_filter(explode('/', $path), 'strlen'));

aufraeumen();

// ---------- Öffentliche Pflichtseiten ----------
if ($path === '/impressum' || $path === '/datenschutz') {
    $f = firmaVon(tenants()[0]);
    header('Content-Type: text/html; charset=utf-8');
    header("Content-Security-Policy: default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'");
    echo $path === '/impressum' ? impressumHtml($f) : datenschutzHtml($f);
    exit;
}
if (($seg[0] ?? '') !== 'api') out(404, ['error' => 'Nicht gefunden.']);
$r = array_slice($seg, 1);
$route = $M . ' /' . implode('/', $r);

// ---------- Status, Anmeldung ----------
if ($route === 'GET /health') {
    $ok = true; $u = null;
    try { db()->query('SELECT 1'); } catch (Throwable $e) { $ok = false; }
    $s = sessionOf();
    if ($s && $ok) $u = q('SELECT name, rolle, mitarbeiter_id FROM users WHERE LOWER(name)=LOWER(?) AND aktiv=1', [$s['n']])->fetch() ?: null;
    out($ok ? 200 : 503, ['app' => 'ard-betriebssystem', 'ok' => $ok, 'user' => $u['name'] ?? null, 'rolle' => $u['rolle'] ?? null, 'mid' => (string)($u['mitarbeiter_id'] ?? ''), 'tenants' => tenants(), 'smtp' => mailAktiv()]);
}
if ($route === 'POST /login') {
    if (tooMany()) out(429, ['error' => 'Zu viele Versuche. Bitte 15 Minuten warten.']);
    $name = trim((string)bv('name')); $pass = (string)bv('pass');
    $u = q('SELECT name, pass_hash, rolle, mitarbeiter_id FROM users WHERE LOWER(name)=LOWER(?) AND aktiv=1', [$name])->fetch();
    $ok = $u ? password_verify($pass, $u['pass_hash']) : (password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]) && false); // gleiche Rechenzeit, verrät nicht, ob es den Namen gibt
    if (!$ok) { failed(); audit($name ?: '?', 'login_fehlgeschlagen'); out(401, ['error' => 'Name oder Passwort falsch.']); }
    setSession($u); audit($u['name'], 'login');
    out(200, ['ok' => true, 'user' => $u['name'], 'rolle' => $u['rolle'], 'mid' => (string)($u['mitarbeiter_id'] ?? '')]);
}
if ($route === 'POST /logout') { $s = sessionOf(); clearSession(); if ($s) audit($s['n'], 'logout'); out(200, ['ok' => true]); }

// ---------- Öffentlich mit gültigem Link: Einladung lesen und bestätigen ----------
if (($r[0] ?? '') === 'einladung' && isset($r[1]) && count($r) === 2) {
    if (tooMany()) out(429, ['error' => 'Zu viele Versuche. Bitte 15 Minuten warten.']);
    $tok = $r[1];
    $e = preg_match('/^[\w-]{20,64}$/', $tok) ? q('SELECT * FROM einladungen WHERE token_hash=?', [hash('sha256', $tok)])->fetch() : false;
    if (!$e) { failed(); out(404, ['error' => 'Link ungültig.']); }
    if ($e['status'] !== 'offen' || strtotime($e['gueltig_bis'] . ' UTC') < time())
        out(410, ['error' => $e['status'] === 'bestaetigt' ? 'Diese Einladung wurde schon bestätigt. Du kannst dich in der App anmelden.' : 'Dieser Link ist nicht mehr gültig. Bitte im Büro einen neuen anfordern.']);
    $f = firmaVon($e['tenant']); $t = texteFuer($f);
    if ($M === 'GET') out(200, ['name' => $e['name'], 'funktion' => $e['funktion'], 'rolle' => $e['rolle'], 'firma' => $f['name'], 'gueltigBis' => iso($e['gueltig_bis']), 'version' => texteVersion(), 'texte' => $t]);
    if ($M !== 'POST') out(405, ['error' => 'Nicht erlaubt.']);
    if (bv('version') !== texteVersion()) out(409, ['error' => 'Die Texte wurden inzwischen geändert. Bitte die Seite neu laden und erneut lesen.']);
    $best = bv('bestaetigt', new stdClass); $ok = [];
    foreach ($t as $x) {
        $ok[$x['id']] = (bool)prop($best, $x['id'], false);
        if ($x['pflicht'] && !$ok[$x['id']]) out(400, ['error' => 'Bitte alle Pflichtpunkte bestätigen: ' . $x['titel']]);
    }
    $uname = preg_replace('/\s+/u', ' ', trim((string)bv('unterschriftName')));
    if (mb_strtolower($uname) !== mb_strtolower($e['name'])) out(400, ['error' => 'Bitte deinen vollständigen Namen so eintippen: ' . $e['name']]);
    $bild = (string)bv('unterschriftBild');
    if (!preg_match('#^data:image/png;base64,[A-Za-z0-9+/=]+$#', $bild) || strlen($bild) < 1500 || strlen($bild) > 400000) out(400, ['error' => 'Bitte mit dem Finger im Feld unterschreiben.']);
    $pass = (string)bv('passwort');
    if (mb_strlen($pass) < 10) out(400, ['error' => 'Das Passwort braucht mindestens 10 Zeichen.']);
    if (str_contains(mb_strtolower($pass), mb_strtolower(explode(' ', $e['name'])[0]))) out(400, ['error' => 'Das Passwort darf deinen Namen nicht enthalten.']);
    $hash = password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
    $pdo = db(); $pdo->beginTransaction();
    try {
        $st = q('SELECT status FROM einladungen WHERE id=? FOR UPDATE', [$e['id']])->fetchColumn();
        if ($st !== 'offen') { $pdo->rollBack(); out(410, ['error' => 'Diese Einladung wurde schon benutzt.']); }
        if (q('SELECT 1 FROM users WHERE LOWER(name)=LOWER(?)', [$e['name']])->fetch()) { $pdo->rollBack(); out(409, ['error' => 'Es gibt schon einen Zugang mit diesem Namen. Bitte im Büro melden.']); }
        q('INSERT INTO users (name, pass_hash, rolle, mitarbeiter_id) VALUES (?,?,?,?)', [$e['name'], $hash, $e['rolle'], $e['mitarbeiter_id']]);
        q("UPDATE einladungen SET status='bestaetigt', bestaetigt_am=UTC_TIMESTAMP(), ip=?, geraet=?, text_version=?, text_pruefsumme=?, bestaetigungen=?, unterschrift_name=?, unterschrift_bild=?, texte=? WHERE id=?",
            [ipOf(), mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300), texteVersion(), pruefsumme($t), json_encode($ok, JF), $uname, $bild, json_encode($t, JF), $e['id']]);
        // Mitarbeiter im Programm anlegen bzw. ergänzen
        $row = q('SELECT version, data FROM app_state WHERE tenant=? FOR UPDATE', [$e['tenant']])->fetch();
        if ($row) {
            $data = json_decode($row['data'], false);
            $list = arr(prop($data, 'mitarbeiter'));
            $heute = gmdate('Y-m-d');
            $nachweis = (object)['datum' => $heute, 'version' => texteVersion(), 'einladung' => (int)$e['id'], 'whatsapp' => $ok['whatsapp'] ?? false, 'fotos' => $ok['fotos'] ?? false];
            $i = null; foreach ($list as $k => $m) if (prop($m, 'id') === $e['mitarbeiter_id']) $i = $k;
            if ($i !== null) {
                $m = $list[$i];
                $m->tel = prop($m, 'tel') ?: ($e['tel'] ?? ''); $m->mail = prop($m, 'mail') ?: ($e['mail'] ?? '');
                $m->whatsappOk = (bool)($ok['whatsapp'] ?? false); $m->fotoOk = (bool)($ok['fotos'] ?? false); $m->unterweisung = $heute; $m->datenschutz = $nachweis;
            } elseif ($e['rolle'] === MA) {
                $list[] = (object)['id' => $e['mitarbeiter_id'], 'name' => $e['name'], 'tel' => $e['tel'] ?? '', 'mail' => $e['mail'] ?? '', 'kanal' => 'App', 'lang' => 'de', 'skills' => $e['funktion'] ? [$e['funktion']] : [], 'abw' => [], 'ort' => '', 'vorsorge' => '', 'ersthelfer' => false, 'fsKontrolle' => '', 'whatsappOk' => (bool)($ok['whatsapp'] ?? false), 'fotoOk' => (bool)($ok['fotos'] ?? false), 'unterweisung' => $heute, 'datenschutz' => $nachweis];
            }
            $data->mitarbeiter = array_values($list);
            q('INSERT INTO app_state_history (tenant, version, data, saved_by) SELECT tenant, version, data, updated_by FROM app_state WHERE tenant=?', [$e['tenant']]);
            q('UPDATE app_state SET data=?, version=version+1, updated_at=UTC_TIMESTAMP(), updated_by=? WHERE tenant=?', [json_encode($data, JF), 'Einladung: ' . $e['name'], $e['tenant']]);
        }
        $pdo->commit();
    } catch (Throwable $ex) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $ex; }
    audit($e['name'], 'einladung_bestaetigt (Zugang angelegt, ' . $e['rolle'] . ')', $e['tenant']);
    if ($e['mail'] && mailAktiv()) {
        $txt = implode("\n\n", array_map(fn($x) => mb_strtoupper($x['titel']) . "\n" . implode("\n", array_map(fn($a) => $a[0] . ': ' . $a[1], $x['absaetze'])) . "\n[" . ($ok[$x['id']] ? 'x' : ' ') . '] ' . $x['bestaetigung'], $t));
        try { smtpSenden($e['mail'], 'Deine Bestätigung bei ' . $f['name'] . ' (Kopie für dich)', "Hallo {$e['name']},\n\ndanke, dein Zugang ist freigeschaltet. Anmeldename: {$e['name']}\n\nHier zum Nachlesen die Texte, die du bestätigt hast:\n\n$txt\n\nFassung " . texteVersion()); }
        catch (Throwable $ex) { error_log('mail kopie ' . $ex->getMessage()); }
    }
    out(200, ['ok' => true, 'name' => $e['name']]);
}

// ---------- Ab hier nur angemeldet ----------
$U = auth();

if (($r[0] ?? '') === 'state' && isset($r[1]) && count($r) === 2) {
    $t = $r[1]; tenantOk($t);
    if ($M === 'GET') {
        $x = q('SELECT data, version, updated_at, updated_by FROM app_state WHERE tenant=?', [$t])->fetch();
        audit($U['n'], 'lesen', $t);
        if (!$x) out(200, ['data' => null, 'version' => 0]);
        $data = json_decode($x['data'], false);
        out(200, ['data' => $U['r'] === MA ? forWorker($data, $U['m']) : $data, 'version' => (int)$x['version'], 'updatedAt' => iso($x['updated_at']), 'updatedBy' => $x['updated_by']]);
    }
    if ($M === 'PUT') {
        $data = bv('data', null); $ver = (int)bv('version', 0);
        if (!is_object($data)) out(400, ['error' => 'Daten fehlen.']);
        $pdo = db(); $pdo->beginTransaction();
        try {
            $cur = q('SELECT version, data FROM app_state WHERE tenant=? FOR UPDATE', [$t])->fetch();
            $curVer = $cur ? (int)$cur['version'] : 0;
            if ($ver !== $curVer) {
                $pdo->rollBack();
                $theirs = $cur ? json_decode($cur['data'], false) : null;
                out(409, ['error' => 'Jemand anderes hat inzwischen gespeichert.', 'data' => $U['r'] === MA ? forWorker($theirs, $U['m']) : $theirs, 'version' => $curVer]);
            }
            $save = $data;
            if ($U['r'] === MA) {
                if (!$U['m']) { $pdo->rollBack(); out(403, ['error' => 'Dieser Zugang ist keinem Mitarbeiter zugeordnet.']); }
                if (!$cur) { $pdo->rollBack(); out(403, ['error' => 'Das Büro muss zuerst einmal speichern.']); }
                $save = mergeWorker(json_decode($cur['data'], false), $data, $U['m']);
            }
            $json = json_encode($save, JF);
            if ($cur) {
                q('INSERT INTO app_state_history (tenant, version, data, saved_by) SELECT tenant, version, data, updated_by FROM app_state WHERE tenant=?', [$t]);
                q('UPDATE app_state SET data=?, version=version+1, updated_at=UTC_TIMESTAMP(), updated_by=? WHERE tenant=?', [$json, $U['n'], $t]);
            } else {
                q('INSERT INTO app_state (tenant, version, data, updated_by) VALUES (?, 1, ?, ?)', [$t, $json, $U['n']]);
            }
            $pdo->commit();
        } catch (Throwable $ex) { if ($pdo->inTransaction()) $pdo->rollBack(); error_log('save ' . $ex->getMessage()); out(500, ['error' => 'Speichern fehlgeschlagen.']); }
        audit($U['n'], 'speichern', $t);
        out(200, ['ok' => true, 'version' => $curVer + 1]);
    }
}

// ---------- Zugänge (nur Geschäftsführung) ----------
if ($route === 'GET /users') {
    gfOnly($U);
    $rows = q('SELECT name, rolle, aktiv, mitarbeiter_id, created_at FROM users ORDER BY aktiv DESC, name')->fetchAll();
    out(200, array_map(fn($u) => ['name' => $u['name'], 'rolle' => $u['rolle'], 'aktiv' => (bool)$u['aktiv'], 'mid' => (string)($u['mitarbeiter_id'] ?? ''), 'angelegt' => iso($u['created_at'])], $rows));
}
if ($route === 'POST /users') {
    gfOnly($U);
    $name = mb_substr(trim((string)bv('name')), 0, 80); $rolle = (string)bv('rolle'); $mid = mb_substr(trim((string)bv('mid')), 0, 40);
    if (mb_strlen($name) < 2) out(400, ['error' => 'Bitte einen Namen angeben.']);
    if (!in_array($rolle, ROLLEN, true)) out(400, ['error' => 'Unbekannte Rolle.']);
    if ($rolle === MA && $mid === '') out(400, ['error' => 'Ein Mitarbeiter-Zugang braucht die Zuordnung zu einem Mitarbeiter.']);
    if (mb_strtolower($name) === mb_strtolower($U['n']) && $rolle !== GF) out(400, ['error' => 'Du kannst dir die Geschäftsführung nicht selbst wegnehmen.']);
    $abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; $pass = '';
    for ($i = 0; $i < 14; $i++) $pass .= $abc[random_int(0, strlen($abc) - 1)];
    $hash = password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
    $alt = q('SELECT name FROM users WHERE LOWER(name)=LOWER(?)', [$name])->fetchColumn();
    if ($alt) { q('UPDATE users SET pass_hash=?, rolle=?, mitarbeiter_id=?, aktiv=1 WHERE name=?', [$hash, $rolle, $mid ?: null, $alt]); $name = $alt; }
    else q('INSERT INTO users (name, pass_hash, rolle, mitarbeiter_id) VALUES (?,?,?,?)', [$name, $hash, $rolle, $mid ?: null]);
    audit($U['n'], ($alt ? 'passwort_neu: ' : 'zugang_angelegt: ') . $name . ' (' . $rolle . ')');
    out(200, ['ok' => true, 'name' => $name, 'rolle' => $rolle, 'mid' => $mid, 'pass' => $pass, 'neu' => !$alt]);
}
if ($route === 'POST /users/aktiv') {
    gfOnly($U);
    $name = trim((string)bv('name')); $aktiv = (bool)bv('aktiv', false);
    if (mb_strtolower($name) === mb_strtolower($U['n'])) out(400, ['error' => 'Du kannst dich nicht selbst sperren.']);
    $n = q('SELECT name FROM users WHERE LOWER(name)=LOWER(?)', [$name])->fetchColumn();
    if (!$n) out(404, ['error' => 'Zugang nicht gefunden.']);
    q('UPDATE users SET aktiv=? WHERE name=?', [$aktiv ? 1 : 0, $n]);
    audit($U['n'], ($aktiv ? 'zugang_entsperrt: ' : 'zugang_gesperrt: ') . $n);
    out(200, ['ok' => true]);
}
if (($r[0] ?? '') === 'export' && isset($r[1]) && $M === 'GET') {
    tenantOk($r[1]); gfOnly($U);
    $x = q('SELECT data, version FROM app_state WHERE tenant=?', [$r[1]])->fetch();
    audit($U['n'], 'export', $r[1]);
    header('Content-Disposition: attachment; filename="ard-export-' . $r[1] . '-' . gmdate('Y-m-d') . '.json"');
    out(200, $x ? ['data' => json_decode($x['data'], false), 'version' => (int)$x['version']] : ['data' => null, 'version' => 0]);
}
if ($route === 'GET /audit') {
    gfOnly($U);
    out(200, array_map(fn($a) => ['at' => iso($a['at']), 'user_name' => $a['user_name'], 'action' => $a['action'], 'tenant' => $a['tenant'], 'ip' => $a['ip']], q('SELECT at, user_name, action, tenant, ip FROM audit_log ORDER BY at DESC LIMIT 500')->fetchAll()));
}

// ---------- E-Mail aus dem Postausgang ----------
if ($route === 'POST /mail') {
    if ($U['r'] === MA) out(403, ['error' => 'Nicht erlaubt.']);
    if (!mailAktiv()) out(503, ['error' => 'E-Mail-Versand ist nicht eingerichtet.']);
    $an = (string)bv('an');
    if (!isMail($an)) out(400, ['error' => 'Bitte eine gültige E-Mail-Adresse angeben.']);
    $anh = []; $sum = 0;
    foreach (array_slice(arr(bv('anhaenge', [])), 0, 5) as $a) {
        $inh = base64_decode((string)prop($a, 'base64', ''), true) ?: '';
        $typ = (string)prop($a, 'typ', '');
        $anh[] = ['name' => mb_substr(preg_replace('/[^\w.\-äöüÄÖÜß ]/u', '_', (string)prop($a, 'name', 'Anhang')), 0, 120), 'typ' => preg_match('#^(application/(pdf|xml)|text/plain)$#', $typ) ? $typ : 'application/octet-stream', 'inhalt' => $inh];
        $sum += strlen($inh);
    }
    if ($sum > 15 * 1024 * 1024) out(413, ['error' => 'Anhänge zu groß (max. 15 MB).']);
    try {
        $id = smtpSenden($an, (string)bv('betreff'), (string)bv('text'), $anh);
        audit($U['n'], 'mail_gesendet: ' . mb_substr((string)bv('betreff'), 0, 80) . ' an ' . trim($an));
        out(200, ['ok' => true, 'id' => $id]);
    } catch (Throwable $ex) { error_log('mail ' . $ex->getMessage()); out(502, ['error' => 'Versand fehlgeschlagen: ' . $ex->getMessage()]); }
}

// ---------- Einladungen verwalten (nur Geschäftsführung) ----------
if (($r[0] ?? '') === 'einladungen') {
    gfOnly($U);
    if ($route === 'GET /einladungen') {
        $rows = q('SELECT id, tenant, name, tel, mail, funktion, rolle, mitarbeiter_id, status, erstellt_von, erstellt_am, gueltig_bis, bestaetigt_am, bestaetigungen FROM einladungen ORDER BY erstellt_am DESC LIMIT 200')->fetchAll();
        out(200, array_map(function ($x) {
            foreach (['erstellt_am', 'gueltig_bis', 'bestaetigt_am'] as $k) $x[$k] = iso($x[$k]);
            $x['id'] = (int)$x['id']; $x['bestaetigungen'] = $x['bestaetigungen'] ? json_decode($x['bestaetigungen']) : null;
            $x['abgelaufen'] = $x['status'] === 'offen' && strtotime($x['gueltig_bis']) < time();
            return $x;
        }, $rows));
    }
    if ($route === 'POST /einladungen') {
        $tenant = (string)bv('tenant', tenants()[0]);
        if (!in_array($tenant, tenants(), true)) out(400, ['error' => 'Unbekannte Firma.']);
        $name = mb_substr(preg_replace('/\s+/u', ' ', trim((string)bv('name'))), 0, 80);
        $tel = mb_substr(trim((string)bv('tel')), 0, 40); $mail = mb_substr(trim((string)bv('mail')), 0, 120);
        $rolle = in_array(bv('rolle'), ROLLEN, true) ? (string)bv('rolle') : MA; $funktion = mb_substr(trim((string)bv('funktion')), 0, 80);
        if (mb_strlen($name) < 3 || !str_contains($name, ' ')) out(400, ['error' => 'Bitte Vor- und Nachnamen angeben.']);
        if ($tel === '' && $mail === '') out(400, ['error' => 'Bitte Handynummer oder E-Mail angeben, sonst kommt der Link nicht an.']);
        if ($mail !== '' && !isMail($mail)) out(400, ['error' => 'Die E-Mail-Adresse stimmt nicht.']);
        if (q('SELECT 1 FROM users WHERE LOWER(name)=LOWER(?)', [$name])->fetch()) out(409, ['error' => 'Es gibt schon einen Zugang mit diesem Namen.']);
        // Die Datenschutzhinweise nennen den Verantwortlichen mit Anschrift und Geschäftsführung (Art. 13 DSGVO). Ohne diese Angaben keine Einladung.
        $fc = firmaVon($tenant); $fehlt = [];
        if (trim((string)($fc['strasse'] ?? '')) === '' || trim((string)($fc['ort'] ?? '')) === '') $fehlt[] = 'Anschrift';
        if (trim((string)($fc['gf'] ?? '')) === '') $fehlt[] = 'Geschäftsführung';
        if (trim((string)($fc['tel'] ?? '')) === '' && trim((string)($fc['mail'] ?? '')) === '') $fehlt[] = 'Telefon oder E-Mail';
        if ($fehlt) out(400, ['error' => 'Erst die Firmendaten vervollständigen (Einstellungen → Firma): ' . implode(', ', $fehlt) . '. Sie stehen in den Datenschutzhinweisen, die der Mitarbeiter unterschreibt.']);
        q("UPDATE einladungen SET status='zurueckgezogen' WHERE status='offen' AND LOWER(name)=LOWER(?)", [$name]);
        $mid = mb_substr(trim((string)bv('mid')), 0, 40) ?: ('m' . base_convert((string)(int)(microtime(true) * 1000), 10, 36));
        $tok = b64u(random_bytes(24)); $tage = (int)cfg('EINLADUNG_TAGE', 7);
        q('INSERT INTO einladungen (token_hash, tenant, name, tel, mail, funktion, rolle, mitarbeiter_id, erstellt_von, gueltig_bis) VALUES (?,?,?,?,?,?,?,?,?, UTC_TIMESTAMP() + INTERVAL ? DAY)',
            [hash('sha256', $tok), $tenant, $name, $tel ?: null, $mail ?: null, $funktion ?: null, $rolle, $mid, $U['n'], $tage]);
        $id = (int)db()->lastInsertId();
        $basis = rtrim((string)cfg('PUBLIC_URL', ''), '/') ?: ((istHttps() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost'));
        $link = $basis . '/einladung/' . $tok;
        $f = firmaVon($tenant);
        $text = 'Hallo ' . explode(' ', $name)[0] . ",\n\nwillkommen bei {$f['name']}! Bevor dein Zugang zur Firmen-App freigeschaltet wird, lies bitte die Hinweise zu Datenschutz und Arbeitsschutz und bestätige sie mit deiner Unterschrift auf dem Handy:\n\n$link\n\nDer Link gilt $tage Tage und nur für dich. Bitte nicht weiterleiten.\n\nViele Grüße\n{$U['n']}\n{$f['name']}";
        $gemailt = false; $fehler = '';
        if ($mail !== '' && mailAktiv() && bv('perMail', true) !== false) {
            try { smtpSenden($mail, 'Deine Einladung zur App von ' . $f['name'], $text); $gemailt = true; } catch (Throwable $ex) { $fehler = $ex->getMessage(); }
        }
        audit($U['n'], 'einladung_erstellt: ' . $name . ' (' . $rolle . ')' . ($gemailt ? ', per E-Mail' : ''), $tenant);
        $gb = q('SELECT gueltig_bis FROM einladungen WHERE id=?', [$id])->fetchColumn();
        out(200, ['ok' => true, 'id' => $id, 'link' => $link, 'text' => $text, 'mid' => $mid, 'gemailt' => $gemailt, 'mailFehler' => $fehler, 'gueltigBis' => iso($gb)]);
    }
    if ($M === 'POST' && count($r) === 3 && $r[2] === 'zurueck') {
        $n = q("SELECT name FROM einladungen WHERE id=? AND status='offen'", [(int)$r[1]])->fetchColumn();
        if (!$n) out(404, ['error' => 'Keine offene Einladung.']);
        q("UPDATE einladungen SET status='zurueckgezogen' WHERE id=?", [(int)$r[1]]);
        audit($U['n'], 'einladung_zurueckgezogen: ' . $n);
        out(200, ['ok' => true]);
    }
    if ($M === 'GET' && count($r) === 3 && $r[2] === 'nachweis') {
        $e = q('SELECT * FROM einladungen WHERE id=?', [(int)$r[1]])->fetch();
        if (!$e || $e['status'] !== 'bestaetigt') { http_response_code(404); echo 'Kein bestätigter Nachweis.'; exit; }
        audit($U['n'], 'nachweis_angesehen: ' . $e['name'], $e['tenant']);
        $dt = fn($d) => (new DateTime($d, new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('Europe/Berlin'))->format('d.m.Y H:i');
        $b = json_decode((string)$e['bestaetigungen'], true) ?: [];
        $teile = '';
        foreach (json_decode((string)$e['texte'], true) ?: [] as $t) {
            $teile .= '<section><h2>' . x($t['titel']) . '</h2>' . implode('', array_map(fn($a) => '<p><b>' . x($a[0]) . ':</b> ' . x($a[1]) . '</p>', $t['absaetze']))
                . '<p class="ok">' . (!empty($b[$t['id']]) ? '☑' : '☐') . ' ' . x($t['bestaetigung']) . ($t['pflicht'] ? '' : ' (freiwillig)') . '</p></section>';
        }
        header('Content-Type: text/html; charset=utf-8');
        header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:");
        echo '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Nachweis ' . x($e['name']) . '</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:20px}h2{font-size:15px;margin:22px 0 6px}p{margin:4px 0}.ok{font-weight:600;margin-top:8px}table{border-collapse:collapse;margin:10px 0}td{padding:3px 12px 3px 0;vertical-align:top}.sig{border:1px solid #999;max-width:360px;margin-top:6px}</style></head><body>'
            . '<h1>Nachweis: Datenschutz, Vertraulichkeit und Arbeitsschutz-Grundunterweisung</h1><table>'
            . '<tr><td>Mitarbeiter</td><td><b>' . x($e['name']) . '</b>' . ($e['funktion'] ? ', ' . x($e['funktion']) : '') . '</td></tr>'
            . '<tr><td>Firma</td><td>' . x(firmaVon($e['tenant'])['name']) . '</td></tr>'
            . '<tr><td>Bestätigt am</td><td>' . $dt($e['bestaetigt_am']) . ' (Uhrzeit Deutschland)</td></tr>'
            . '<tr><td>Eingeladen von</td><td>' . x($e['erstellt_von']) . ' am ' . $dt($e['erstellt_am']) . '</td></tr>'
            . '<tr><td>IP-Adresse / Gerät</td><td>' . x($e['ip']) . '<br><small>' . x($e['geraet']) . '</small></td></tr>'
            . '<tr><td>Textfassung</td><td>' . x($e['text_version']) . ', Prüfsumme SHA-256 <small>' . x($e['text_pruefsumme']) . '</small></td></tr></table>'
            . $teile . '<h2>Unterschrift</h2><p>' . x($e['unterschrift_name']) . '</p>' . ($e['unterschrift_bild'] ? '<img class="sig" alt="Unterschrift" src="' . x($e['unterschrift_bild']) . '">' : '')
            . '<p style="margin-top:20px;font-size:12px;color:#555">Elektronisch bestätigt in Textform (§ 126b BGB). Die Unterweisung vor Ort an Maschine und Baustelle ist gesondert zu dokumentieren.</p></body></html>';
        exit;
    }
}

out(404, ['error' => 'Nicht gefunden.']);
