<?php
// Betonfräsen Betriebssystem – Server für IONOS Webhosting (PHP 8.1+, MySQL 8 / MariaDB 10.4+)
// Gleiche Schnittstelle wie server/server.js (Node), damit das Programm unverändert läuft.
declare(strict_types=1);

const ROLLEN = ['Geschäftsführung', 'Buchhaltung', 'Buchhaltung (Azubi)', 'Bauleitung / Vertrieb', 'Arbeitssicherheit / SiGeKo', 'Fuhrpark', 'Hotels & Reisen', 'Werkstatt', 'Mitarbeiter'];
const GF = 'Geschäftsführung';
const MA = 'Mitarbeiter';
const JF = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION;

function cfg(string $k, $def = null) {
    static $c = null;
    if ($c === null) {
        $f = __DIR__ . '/config.php';
        $c = is_file($f) ? (require $f) : [];
    }
    return $c[$k] ?? $def;
}
function tenants(): array { return array_values(array_filter(array_map('trim', explode(',', (string)cfg('TENANTS', 'bf'))))); }
function istHttps(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'); }

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO('mysql:host=' . cfg('DB_HOST') . ';port=' . cfg('DB_PORT', 3306) . ';dbname=' . cfg('DB_NAME') . ';charset=utf8mb4', (string)cfg('DB_USER'), (string)cfg('DB_PASS'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
    return $pdo;
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function iso(?string $dt): ?string { return $dt ? str_replace(' ', 'T', $dt) . 'Z' : null; }

// ---------- Antworten ----------
function sicherheitsHeader(): void {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: same-origin');
    header('Permissions-Policy: geolocation=(), payment=()');
    if (istHttps()) header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
}
function out(int $code, $data): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JF);
    exit;
}
// Body als Objekte lesen (stdClass), damit {} und [] erhalten bleiben
function body() {
    static $b = false;
    if ($b === false) {
        $raw = file_get_contents('php://input');
        $b = $raw === '' ? new stdClass : json_decode($raw, false, 512, JSON_BIGINT_AS_STRING);
        if ($b === null && $raw !== 'null') out(400, ['error' => 'Ungültige Daten.']);
    }
    return $b;
}
function bv(string $k, $def = '') { $b = body(); return is_object($b) && property_exists($b, $k) ? $b->$k : $def; }
function ipOf(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? ''); }

// ---------- Sitzung (signiertes Cookie, wie Node-Server) ----------
function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function b64ud(string $s): string { return (string)base64_decode(strtr($s, '-_', '+/')); }
function sign(array $p): string { $body = b64u(json_encode($p, JF)); return $body . '.' . b64u(hash_hmac('sha256', $body, (string)cfg('SECRET'), true)); }
function verifyTok(?string $t): ?array {
    if (!$t || !str_contains($t, '.')) return null;
    [$body, $mac] = explode('.', $t, 2);
    if (!hash_equals(b64u(hash_hmac('sha256', $body, (string)cfg('SECRET'), true)), $mac)) return null;
    $p = json_decode(b64ud($body), true);
    return is_array($p) && ($p['exp'] ?? 0) > (int)(microtime(true) * 1000) ? $p : null;
}
function cookieSecure(): bool { return cfg('COOKIE_SECURE', true) && istHttps(); }
function setSession(array $u): void {
    $h = (int)cfg('SESSION_HOURS', 12);
    $tok = sign(['n' => $u['name'], 'r' => $u['rolle'], 'm' => $u['mitarbeiter_id'] ?? '', 'exp' => (int)(microtime(true) * 1000) + $h * 3600000]);
    setcookie('ard_s', $tok, ['expires' => time() + $h * 3600, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => cookieSecure()]);
}
function clearSession(): void { setcookie('ard_s', '', ['expires' => 1, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => cookieSecure()]); }
function sessionOf(): ?array { return verifyTok($_COOKIE['ard_s'] ?? null); }

// Bei jeder Anfrage Rolle und Sperre frisch aus der Datenbank
function auth(): array {
    $s = sessionOf();
    if (!$s) out(401, ['error' => 'Bitte anmelden.']);
    $u = q('SELECT name, rolle, mitarbeiter_id FROM users WHERE LOWER(name)=LOWER(?) AND aktiv=1', [$s['n']])->fetch();
    if (!$u) { clearSession(); out(401, ['error' => 'Zugang gesperrt oder gelöscht.']); }
    return ['n' => $u['name'], 'r' => $u['rolle'], 'm' => (string)($u['mitarbeiter_id'] ?? '')];
}
function gfOnly(array $u): void { if ($u['r'] !== GF) out(403, ['error' => 'Nur für die Geschäftsführung.']); }
function tenantOk(string $t): void { if (!in_array($t, tenants(), true)) out(404, ['error' => 'Unbekannte Firma.']); }

function audit(?string $user, string $action, ?string $tenant = null): void {
    try { q('INSERT INTO audit_log (user_name, action, tenant, ip) VALUES (?,?,?,?)', [$user, mb_substr($action, 0, 500), $tenant, ipOf()]); }
    catch (Throwable $e) { error_log('audit ' . $e->getMessage()); }
}

// Sperre gegen Raten: 10 Fehlversuche je IP in 15 Minuten
function tooMany(): bool {
    $n = (int)q('SELECT COUNT(*) FROM login_fails WHERE ip=? AND at > UTC_TIMESTAMP() - INTERVAL 15 MINUTE', [ipOf()])->fetchColumn();
    return $n >= 10;
}
function failed(): void { q('INSERT INTO login_fails (ip) VALUES (?)', [ipOf()]); }

// ---------- Mitarbeiter-Zugänge: nur das, was die Mitarbeiter-App braucht ----------
const MA_LISTS = ['aufgaben', 'maengel', 'docs', 'rapporte', 'belege', 'tacho'];
const MA_BS_FIELDS = ['team', 'check', 'checkDone', 'abgefahren', 'aufmass', 'prognose'];
function arr($x): array { return is_array($x) ? $x : []; }
function prop($o, string $k, $def = null) { return is_object($o) && property_exists($o, $k) ? $o->$k : $def; }
function own($x, string $mid): bool { return is_object($x) && (prop($x, 'mid') === $mid || (is_array(prop($x, 'team')) && in_array($mid, $x->team, true))); }

function forWorker($d, string $mid) {
    if (!is_object($d)) return $d;
    $out = new stdClass;
    foreach (['counter', 'fahrzeuge', 'aufgaben', 'maengel', 'service', 'wplaene', 'trupps'] as $k) if (property_exists($d, $k)) $out->$k = $d->$k;
    $out->mitarbeiter = array_map(fn($m) => prop($m, 'id') === $mid ? $m : (object)['id' => prop($m, 'id'), 'name' => prop($m, 'name'), 'skills' => [], 'abw' => [], 'ort' => prop($m, 'ort'), 'kanal' => '', 'tel' => ''], arr(prop($d, 'mitarbeiter')));
    $out->baustellen = array_values(array_filter(arr(prop($d, 'baustellen')), fn($b) => (bool)array_filter(arr(prop($b, 'team')), fn($x) => prop($x, 'mid') === $mid)));
    $out->vorgaenge = array_values(array_filter(arr(prop($d, 'vorgaenge')), fn($v) => is_object(prop($v, 'bes')) && prop($v->bes, 'mid') === $mid));
    foreach (['docs', 'belege', 'tacho'] as $k) $out->$k = array_values(array_filter(arr(prop($d, $k)), fn($x) => prop($x, 'mid') === $mid));
    $out->rapporte = array_values(array_filter(arr(prop($d, 'rapporte')), fn($x) => own($x, $mid)));
    foreach (['wchat', 'wpend'] as $k) { $o = new stdClass; $src = prop($d, $k); if (is_object($src) && property_exists($src, $mid)) $o->$mid = $src->$mid; $out->$k = $o; }
    $out->wprot = array_slice(arr(prop($d, 'wprot')), -50);
    $out->nurMitarbeiter = true;
    return $out;
}
function mergeWorker($cur, $mine, string $mid) {
    $out = is_object($cur) ? clone $cur : new stdClass;
    $byId = function (array $a, array $b, ?callable $pick) {
        $res = $a; $idx = [];
        foreach ($res as $i => $x) if (is_object($x) && prop($x, 'id') !== null) $idx[(string)$x->id] = $i;
        foreach ($b as $x) {
            if (!is_object($x) || prop($x, 'id') === null || ($pick && !$pick($x))) continue;
            $k = (string)$x->id;
            if (isset($idx[$k])) $res[$idx[$k]] = (object)array_merge((array)$res[$idx[$k]], (array)$x);
            else { $idx[$k] = count($res); $res[] = $x; }
        }
        return $res;
    };
    foreach (MA_LISTS as $k) {
        $pick = in_array($k, ['docs', 'belege', 'tacho'], true) ? fn($x) => prop($x, 'mid') === $mid : ($k === 'rapporte' ? fn($x) => own($x, $mid) : null);
        if (is_array(prop($mine, $k))) $out->$k = $byId(arr(prop($out, $k)), $mine->$k, $pick);
    }
    if (is_array(prop($mine, 'docs'))) { // docs ohne id: neue anhängen, keine Doppelten
        $seen = array_map(fn($x) => json_encode($x, JF), arr(prop($cur, 'docs')));
        $neu = array_filter($mine->docs, fn($x) => is_object($x) && prop($x, 'mid') === $mid && prop($x, 'id') === null && !in_array(json_encode($x, JF), $seen, true));
        $out->docs = array_merge(arr(prop($cur, 'docs')), array_values($neu));
    }
    if (is_array(prop($mine, 'baustellen'))) {
        $out->baustellen = array_map(function ($b) use ($mine, $mid) {
            $m = null; foreach ($mine->baustellen as $x) if (is_object($x) && prop($x, 'id') === prop($b, 'id')) { $m = $x; break; }
            if (!$m || !array_filter(arr(prop($b, 'team')), fn($x) => prop($x, 'mid') === $mid)) return $b;
            $nb = clone $b;
            foreach (MA_BS_FIELDS as $f) if (property_exists($m, $f)) $nb->$f = $m->$f;
            $ms = prop($m, 'sicher');
            if (is_object($ms) && property_exists($ms, $mid)) { $s = is_object(prop($b, 'sicher')) ? clone $b->sicher : new stdClass; $s->$mid = $ms->$mid; $nb->sicher = $s; }
            return $nb;
        }, arr(prop($cur, 'baustellen')));
    }
    foreach (['wchat', 'wpend'] as $k) {
        $o = is_object(prop($cur, $k)) ? clone $cur->$k : new stdClass;
        $mk = prop($mine, $k);
        if (is_object($mk) && property_exists($mk, $mid)) $o->$mid = $mk->$mid; elseif ($k === 'wpend') unset($o->$mid);
        $out->$k = $o;
    }
    if (is_array(prop($mine, 'kilog'))) {
        $seen = array_map(fn($x) => prop($x, 't') . '|' . prop($x, 'x'), arr(prop($cur, 'kilog')));
        $neu = array_values(array_filter($mine->kilog, fn($x) => is_object($x) && !in_array(prop($x, 't') . '|' . prop($x, 'x'), $seen, true)));
        $out->kilog = array_merge(arr(prop($cur, 'kilog')), array_slice($neu, -50));
    }
    return $out;
}

// ---------- Aufbewahrung: einmal am Tag beim ersten Aufruf ----------
function aufraeumen(): void {
    try {
        $last = q("SELECT v FROM meta WHERE k='aufraeumen'")->fetchColumn();
        if ($last && strtotime($last . ' UTC') > time() - 86400) return;
        q("REPLACE INTO meta (k, v) VALUES ('aufraeumen', UTC_TIMESTAMP())");
        q('DELETE FROM audit_log WHERE at < UTC_TIMESTAMP() - INTERVAL ? DAY', [(int)cfg('AUDIT_TAGE', 365)]);
        q('DELETE FROM login_fails WHERE at < UTC_TIMESTAMP() - INTERVAL 1 DAY');
        foreach (tenants() as $t) {
            $keep = q('SELECT id FROM app_state_history WHERE tenant=? ORDER BY version DESC LIMIT 1 OFFSET 99', [$t])->fetchColumn();
            if ($keep) q('DELETE FROM app_state_history WHERE tenant=? AND id < ? AND saved_at < UTC_TIMESTAMP() - INTERVAL ? DAY', [$t, $keep, (int)cfg('HISTORY_TAGE', 400)]);
        }
        q("UPDATE einladungen SET status='zurueckgezogen' WHERE status='offen' AND gueltig_bis < UTC_TIMESTAMP() - INTERVAL 30 DAY");
    } catch (Throwable $e) { error_log('aufraeumen ' . $e->getMessage()); }
}

// Firmendaten aus dem gespeicherten Stand (Einstellungen → Firmendaten)
const FIRMEN_NAME = ['bf' => 'Betonfräsen GmbH', 'hk' => 'A.R.D. Kugelstrahltechnik GmbH & Co. KG'];
function firmaVon(string $tenant): array {
    $raw = q('SELECT data FROM app_state WHERE tenant=?', [$tenant])->fetchColumn();
    $st = $raw ? (json_decode($raw, true)['settings'] ?? []) : [];
    return array_merge(['name' => FIRMEN_NAME[$tenant] ?? $tenant], is_array($st['firma'] ?? null) ? $st['firma'] : [], ['dsbName' => $st['dsbName'] ?? '', 'dsbKontakt' => $st['dsbKontakt'] ?? '', 'aufsicht' => $st['aufsicht'] ?? '']);
}
function x(?string $s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
