<?php
// E-Mail über SMTP (IONOS: smtp.ionos.de, Port 587 STARTTLS oder 465 SSL). Nur verschlüsselt.
declare(strict_types=1);

function mailAktiv(): bool { return cfg('SMTP_HOST', '') !== '' && (cfg('SMTP_FROM', '') !== '' || cfg('SMTP_USER', '') !== ''); }
function isMail($x): bool { return (bool)preg_match('/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/', trim((string)$x)); }
function kopf(string $s): string { return preg_match('/[^\x20-\x7e]/', $s) ? '=?UTF-8?B?' . base64_encode($s) . '?=' : $s; }
// Absender aus SMTP_FROM lesen. Erlaubt sind „info@firma.de“, „Firma <info@firma.de>“ und auch nur ein Name:
// Fehlt die Adresse, gilt die des Postfachs (SMTP_USER). Der Mailserver bekommt immer nur die reine Adresse.
function absender(): array {
    $from = trim((string)cfg('SMTP_FROM', ''));
    $roh = preg_match('/[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:]+/u', $from, $m) ? $m[0] : '';
    $adr = smtpAdresse($roh) ? $roh : trim((string)cfg('SMTP_USER', ''));
    $name = trim(preg_replace('/\s+/u', ' ', str_replace(['<' . $roh . '>', $roh, '<>', '"', '(', ')'], ' ', $from)), " \t-,;:");
    return [$adr, $name];
}
function vonKopf(string $adr, string $name): string { return ($name !== '' ? kopf($name) . ' ' : '') . '<' . $adr . '>'; }
// IONOS nimmt nur Adressen aus einfachen Zeichen an (keine Umlaute, keine Leerzeichen)
function smtpAdresse(string $a): bool { return isMail($a) && !preg_match('/[^\x21-\x7e]/', $a); }

class SmtpFehler extends RuntimeException {}

function smtpSenden(string $an, string $betreff, string $text, array $anhaenge = []): string {
    if (!mailAktiv()) throw new SmtpFehler('E-Mail-Versand ist nicht eingerichtet.');
    $an = trim($an);
    if (!isMail($an)) throw new SmtpFehler('Ungültige E-Mail-Adresse.');
    if (!smtpAdresse($an)) throw new SmtpFehler('Die Empfängeradresse enthält Umlaute oder Sonderzeichen. Bitte die Schreibweise ohne Umlaute nehmen (z. B. ue statt ü).');
    [$fromAdr, $fromName] = absender();
    if (!smtpAdresse($fromAdr)) throw new SmtpFehler('Absender-Adresse fehlt. In der Einrichtung bei „Absender“ eine E-Mail-Adresse eintragen, z. B. Firma <info@firma.de>.');
    $host = (string)cfg('SMTP_HOST'); $port = (int)cfg('SMTP_PORT', 587);
    $bcc = trim((string)cfg('SMTP_BCC', ''));
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host, 'crypto_method' => STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT]]);
    $fp = @stream_socket_client(($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port, $en, $es, 20, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) throw new SmtpFehler('Mailserver nicht erreichbar: ' . $es);
    stream_set_timeout($fp, 30);
    $lies = function () use ($fp): array {
        $all = '';
        while (($l = fgets($fp, 2048)) !== false) { $all .= $l; if (strlen($l) < 4 || $l[3] === ' ') break; }
        return [(int)substr($all, 0, 3), $all];
    };
    // Alles schreiben, auch wenn die Verbindung nur einen Teil auf einmal nimmt (große Anhänge)
    $schreib = function (string $d) use ($fp): void {
        for ($pos = 0, $n = strlen($d); $pos < $n; $pos += $w) {
            $w = fwrite($fp, substr($d, $pos, 65536));
            if ($w === false || $w === 0) throw new SmtpFehler('Verbindung zum Mailserver abgebrochen.');
        }
    };
    // $schritt sagt in der Fehlermeldung, wobei es hakte; Passwörter stehen nie darin
    $cmd = function (string $c, array $ok, string $schritt) use ($schreib, $lies): string {
        if ($c !== '') $schreib($c . "\r\n");
        [$code, $txt] = $lies();
        if (!in_array($code, $ok, true)) throw new SmtpFehler($schritt . ': ' . ($code ? 'SMTP ' . trim(preg_replace('/\s+/', ' ', $txt)) : 'keine Antwort vom Mailserver'));
        return $txt;
    };
    try {
        $cmd('', [220], 'Verbindung');
        $ehlo = 'EHLO ' . (preg_replace('/[^A-Za-z0-9.\-]/', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost');
        $caps = $cmd($ehlo, [250], 'Begrüßung');
        if ($port !== 465) {
            if (stripos($caps, 'STARTTLS') === false) throw new SmtpFehler('Server bietet keine Verschlüsselung an.');
            $cmd('STARTTLS', [220], 'Verschlüsselung');
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) throw new SmtpFehler('TLS fehlgeschlagen.');
            $cmd($ehlo, [250], 'Begrüßung');
        }
        if (cfg('SMTP_USER', '') !== '') {
            $cmd('AUTH LOGIN', [334], 'Anmeldung');
            $cmd(base64_encode((string)cfg('SMTP_USER')), [334], 'Anmeldung (Benutzer)');
            $cmd(base64_encode((string)cfg('SMTP_PASS')), [235], 'Anmeldung (Benutzer oder Passwort falsch?)');
        }
        $cmd('MAIL FROM:<' . $fromAdr . '>', [250], 'Absender ' . $fromAdr);
        $cmd('RCPT TO:<' . $an . '>', [250, 251], 'Empfänger ' . $an);
        if ($bcc !== '' && smtpAdresse($bcc)) $cmd('RCPT TO:<' . $bcc . '>', [250, 251], 'Kopie an ' . $bcc);
        $cmd('DATA', [354], 'Nachricht');
        $id = bin2hex(random_bytes(12)) . '@' . substr(strrchr($fromAdr, '@'), 1);
        $h = ['Date: ' . date('r'), 'From: ' . vonKopf($fromAdr, $fromName), 'To: <' . $an . '>', 'Subject: ' . kopf(mb_substr(trim(preg_replace('/\s+/u', ' ', $betreff)), 0, 250)), 'Message-ID: <' . $id . '>', 'MIME-Version: 1.0'];
        $textTeil = "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text));
        if ($anhaenge) {
            $grenze = 'b' . bin2hex(random_bytes(10));
            $h[] = 'Content-Type: multipart/mixed; boundary="' . $grenze . '"';
            $body = "--$grenze\r\n$textTeil";
            foreach ($anhaenge as $a) {
                $n = kopf($a['name']);
                $body .= "--$grenze\r\nContent-Type: {$a['typ']}; name=\"$n\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"$n\"\r\n\r\n" . chunk_split(base64_encode($a['inhalt']));
            }
            $body .= "--$grenze--\r\n";
        } else {
            [$kopfTeil, $inhalt] = explode("\r\n\r\n", $textTeil, 2);
            $h = array_merge($h, explode("\r\n", $kopfTeil));
            $body = $inhalt;
        }
        $msg = implode("\r\n", $h) . "\r\n\r\n" . $body;
        $msg = preg_replace('/^\./m', '..', $msg); // Punkt am Zeilenanfang verdoppeln
        $schreib($msg . "\r\n.\r\n");
        $cmd('', [250], 'Nachricht angenommen');
        try { $cmd('QUIT', [221], 'Abmelden'); } catch (SmtpFehler $e) { /* Mail ist schon angenommen */ }
        return $id;
    } finally { fclose($fp); }
}
