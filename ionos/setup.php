<?php
// Einmalige Einrichtung auf IONOS: Datenbank verbinden, Tabellen anlegen, ersten Zugang (Geschäftsführung) anlegen.
// Geschützt durch den Einrichtungs-Schlüssel aus lib/setup_key.php. Nach Erfolg löscht sich diese Datei selbst.
declare(strict_types=1);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'");
const CONF = __DIR__ . '/lib/config.php';
const KEYF = __DIR__ . '/lib/setup_key.php';
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function seite(string $inhalt): never {
    echo '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Einrichtung</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:640px;margin:24px auto;padding:0 16px;color:#0c2a1c}h1{font-size:22px}fieldset{border:1px solid #cfe0d6;border-radius:10px;margin:14px 0;padding:10px 14px}legend{font-weight:700}label{display:block;margin:8px 0 2px;font-size:13px}input{width:100%;box-sizing:border-box;padding:9px;border:1px solid #9fb8aa;border-radius:8px;font:inherit}button{margin-top:14px;padding:12px 20px;border:0;border-radius:10px;background:#0f7a4a;color:#fff;font:600 15px system-ui}.err{background:#fde8e8;color:#8a1c1c;padding:10px;border-radius:8px}.ok{background:#e6f5ec;padding:12px;border-radius:8px}small{color:#4f6e5f}</style></head><body><h1>Betonfräsen Betriebssystem – Einrichtung</h1>' . $inhalt . '</body></html>';
    exit;
}
if (is_file(CONF)) seite('<p class="ok">Das Programm ist bereits eingerichtet. <a href="./">Zum Programm</a></p>');
if (!is_file(KEYF)) seite('<p class="err">Einrichtungs-Schlüssel fehlt (lib/setup_key.php).</p>');
$KEY = (string)(require KEYF);
if (version_compare(PHP_VERSION, '8.1', '<')) seite('<p class="err">PHP ' . h(PHP_VERSION) . ' ist zu alt. Bitte im IONOS-Kundenbereich PHP 8.3 einstellen.</p>');
foreach (['pdo_mysql', 'openssl', 'mbstring'] as $ext) if (!extension_loaded($ext)) seite('<p class="err">PHP-Erweiterung fehlt: ' . h($ext) . '</p>');

$p = fn($k, $d = '') => trim((string)($_POST[$k] ?? $d));
$fehler = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        if (!hash_equals($KEY, $p('key'))) { sleep(2); throw new RuntimeException('Einrichtungs-Schlüssel stimmt nicht.'); }
        $c = [
            'DB_HOST' => $p('db_host'), 'DB_PORT' => (int)$p('db_port', '3306'), 'DB_NAME' => $p('db_name'), 'DB_USER' => $p('db_user'), 'DB_PASS' => (string)($_POST['db_pass'] ?? ''),
            'SECRET' => bin2hex(random_bytes(32)), 'TENANTS' => 'bf', 'SESSION_HOURS' => 12, 'COOKIE_SECURE' => true, 'EINLADUNG_TAGE' => 7,
            'PUBLIC_URL' => rtrim($p('public_url'), '/'),
            'SMTP_HOST' => $p('smtp_host'), 'SMTP_PORT' => (int)$p('smtp_port', '587'), 'SMTP_USER' => $p('smtp_user'), 'SMTP_PASS' => (string)($_POST['smtp_pass'] ?? ''),
            'SMTP_FROM' => $p('smtp_from'), 'SMTP_BCC' => $p('smtp_bcc'),
        ];
        $gfName = preg_replace('/\s+/u', ' ', $p('gf_name')); $gfPass = (string)($_POST['gf_pass'] ?? '');
        if ($c['DB_HOST'] === '' || $c['DB_NAME'] === '' || $c['DB_USER'] === '') throw new RuntimeException('Bitte alle Datenbank-Angaben ausfüllen.');
        if (mb_strlen($gfName) < 2) throw new RuntimeException('Bitte deinen Namen für die Anmeldung angeben.');
        if (mb_strlen($gfPass) < 10) throw new RuntimeException('Das Passwort braucht mindestens 10 Zeichen.');
        if ($gfPass !== (string)($_POST['gf_pass2'] ?? '')) throw new RuntimeException('Die beiden Passwörter sind nicht gleich.');
        if ($c['SMTP_HOST'] !== '' && $c['SMTP_FROM'] === '') $c['SMTP_FROM'] = $c['SMTP_USER'];
        try {
            $pdo = new PDO('mysql:host=' . $c['DB_HOST'] . ';port=' . $c['DB_PORT'] . ';dbname=' . $c['DB_NAME'] . ';charset=utf8mb4', $c['DB_USER'], $c['DB_PASS'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        } catch (PDOException $e) { throw new RuntimeException('Keine Verbindung zur Datenbank: ' . $e->getMessage()); }
        foreach (array_filter(array_map('trim', explode(';', (string)file_get_contents(__DIR__ . '/lib/schema.sql')))) as $sql) {
            if (preg_replace('/^--.*$/m', '', $sql) !== '' && trim(preg_replace('/^--.*$/m', '', $sql)) !== '') $pdo->exec($sql);
        }
        $st = $pdo->prepare('SELECT COUNT(*) FROM users'); $st->execute();
        if ((int)$st->fetchColumn() === 0) {
            $pdo->prepare('INSERT INTO users (name, pass_hash, rolle) VALUES (?,?,?)')->execute([$gfName, password_hash($gfPass, PASSWORD_BCRYPT, ['cost' => 12]), 'Geschäftsführung']);
        }
        $ok = @file_put_contents(CONF, "<?php\n// Automatisch erstellt von setup.php am " . gmdate('Y-m-d H:i') . " UTC. Enthält Zugangsdaten: nicht weitergeben.\nreturn " . var_export($c, true) . ";\n", LOCK_EX);
        if (!$ok) throw new RuntimeException('Konnte lib/config.php nicht schreiben. Bitte Schreibrechte für den Ordner lib prüfen.');
        @chmod(CONF, 0600);
        @unlink(KEYF);
        $weg = @unlink(__FILE__);
        seite('<div class="ok"><b>Fertig.</b> Datenbank eingerichtet, Zugang „' . h($gfName) . '“ (Geschäftsführung) angelegt.' . ($c['SMTP_HOST'] ? ' E-Mail-Versand ist eingetragen.' : ' E-Mail-Versand ist noch nicht eingetragen.') . '</div>'
            . ($weg ? '<p>Diese Einrichtungsseite hat sich selbst gelöscht.</p>' : '<p class="err">Bitte die Datei setup.php jetzt per SFTP löschen.</p>')
            . '<p><a href="./">Zum Programm und anmelden →</a></p>');
    } catch (Throwable $e) { $fehler = $e->getMessage(); }
}
$v = fn($k, $d = '') => h($_POST[$k] ?? $d);
$host = h(($_SERVER['HTTPS'] ?? '') ? 'https://' . ($_SERVER['HTTP_HOST'] ?? '') : 'https://' . ($_SERVER['HTTP_HOST'] ?? ''));
seite(($fehler ? '<p class="err">' . h($fehler) . '</p>' : '') . '<p>Einmalig ausfüllen. Die Angaben werden nur auf diesem Server in <code>lib/config.php</code> gespeichert.</p>
<form method="post" autocomplete="off">
<fieldset><legend>Einrichtungs-Schlüssel</legend><label>Schlüssel (steht in der Datei SETUP-SCHLUESSEL.txt auf deinem Mac)</label><input name="key" required value="' . $v('key') . '"></fieldset>
<fieldset><legend>Datenbank (IONOS → Hosting → Datenbanken)</legend>
<label>Hostname</label><input name="db_host" required placeholder="db5000000000.hosting-data.io" value="' . $v('db_host') . '">
<label>Port</label><input name="db_port" value="' . $v('db_port', '3306') . '">
<label>Datenbankname</label><input name="db_name" required placeholder="dbs0000000" value="' . $v('db_name') . '">
<label>Benutzername</label><input name="db_user" required placeholder="dbu0000000" value="' . $v('db_user') . '">
<label>Passwort</label><input name="db_pass" type="password" required></fieldset>
<fieldset><legend>Dein Zugang (Geschäftsführung)</legend>
<label>Anmeldename</label><input name="gf_name" required value="' . $v('gf_name') . '">
<label>Passwort (mind. 10 Zeichen)</label><input name="gf_pass" type="password" required minlength="10" autocomplete="new-password">
<label>Passwort wiederholen</label><input name="gf_pass2" type="password" required minlength="10" autocomplete="new-password"></fieldset>
<fieldset><legend>Adresse des Programms</legend><label>Öffentliche Adresse (für Einladungslinks)</label><input name="public_url" value="' . $v('public_url', $host) . '"></fieldset>
<fieldset><legend>E-Mail-Versand (optional, IONOS-Postfach)</legend>
<label>SMTP-Server</label><input name="smtp_host" placeholder="smtp.ionos.de" value="' . $v('smtp_host', 'smtp.ionos.de') . '">
<label>Port</label><input name="smtp_port" value="' . $v('smtp_port', '587') . '">
<label>Benutzer (E-Mail-Adresse des Postfachs)</label><input name="smtp_user" value="' . $v('smtp_user') . '">
<label>Passwort des Postfachs</label><input name="smtp_pass" type="password">
<label>Absender</label><input name="smtp_from" placeholder="Betonfräsen GmbH &lt;info@betonfraesen.de&gt;" value="' . $v('smtp_from') . '">
<label>Kopie jeder Mail an (optional)</label><input name="smtp_bcc" value="' . $v('smtp_bcc') . '">
<small>Leer lassen, wenn noch kein Postfach da ist. Dann wird über das eigene Mailprogramm verschickt.</small></fieldset>
<button>Einrichten</button></form>');
