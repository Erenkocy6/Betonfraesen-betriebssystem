<?php
// E-Mail über SMTP (IONOS: smtp.ionos.de, Port 587 STARTTLS oder 465 SSL). Nur verschlüsselt.
declare(strict_types=1);

function mailAktiv(): bool { return cfg('SMTP_HOST', '') !== '' && cfg('SMTP_FROM', '') !== ''; }
function isMail($x): bool { return (bool)preg_match('/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/', trim((string)$x)); }
function mailAdresse(string $from): string { return preg_match('/<([^>]+)>/', $from, $m) ? $m[1] : trim($from); }
function kopf(string $s): string { return preg_match('/[^\x20-\x7e]/', $s) ? '=?UTF-8?B?' . base64_encode($s) . '?=' : $s; }
function vonKopf(string $from): string {
    if (preg_match('/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/', $from, $m)) return ($m[1] !== '' ? kopf($m[1]) . ' ' : '') . '<' . $m[2] . '>';
    return $from;
}

class SmtpFehler extends RuntimeException {}

function smtpSenden(string $an, string $betreff, string $text, array $anhaenge = []): string {
    if (!mailAktiv()) throw new SmtpFehler('E-Mail-Versand ist nicht eingerichtet.');
    if (!isMail($an)) throw new SmtpFehler('Ungültige E-Mail-Adresse.');
    $host = (string)cfg('SMTP_HOST'); $port = (int)cfg('SMTP_PORT', 587);
    $from = (string)cfg('SMTP_FROM'); $fromAdr = mailAdresse($from); $bcc = trim((string)cfg('SMTP_BCC', ''));
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host, 'crypto_method' => STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT]]);
    $fp = @stream_socket_client(($port === 465 ? 'ssl://' : 'tcp://') . $host . ':' . $port, $en, $es, 20, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) throw new SmtpFehler('Mailserver nicht erreichbar: ' . $es);
    stream_set_timeout($fp, 30);
    $lies = function () use ($fp): array {
        $all = '';
        while (($l = fgets($fp, 2048)) !== false) { $all .= $l; if (strlen($l) < 4 || $l[3] === ' ') break; }
        return [(int)substr($all, 0, 3), $all];
    };
    $cmd = function (string $c, array $ok) use ($fp, $lies): string {
        if ($c !== '') fwrite($fp, $c . "\r\n");
        [$code, $txt] = $lies();
        if (!in_array($code, $ok, true)) throw new SmtpFehler('SMTP ' . $code . ': ' . trim(preg_replace('/\s+/', ' ', $txt)));
        return $txt;
    };
    try {
        $cmd('', [220]);
        $ehlo = 'EHLO ' . (preg_replace('/[^A-Za-z0-9.\-]/', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost');
        $caps = $cmd($ehlo, [250]);
        if ($port !== 465) {
            if (stripos($caps, 'STARTTLS') === false) throw new SmtpFehler('Server bietet keine Verschlüsselung an.');
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) throw new SmtpFehler('TLS fehlgeschlagen.');
            $cmd($ehlo, [250]);
        }
        if (cfg('SMTP_USER', '') !== '') {
            $cmd('AUTH LOGIN', [334]);
            $cmd(base64_encode((string)cfg('SMTP_USER')), [334]);
            $cmd(base64_encode((string)cfg('SMTP_PASS')), [235]);
        }
        $cmd('MAIL FROM:<' . $fromAdr . '>', [250]);
        $cmd('RCPT TO:<' . trim($an) . '>', [250, 251]);
        if ($bcc !== '' && isMail($bcc)) $cmd('RCPT TO:<' . $bcc . '>', [250, 251]);
        $cmd('DATA', [354]);
        $id = bin2hex(random_bytes(12)) . '@' . substr(strrchr($fromAdr, '@'), 1);
        $h = ['Date: ' . date('r'), 'From: ' . vonKopf($from), 'To: <' . trim($an) . '>', 'Subject: ' . kopf(mb_substr($betreff, 0, 250)), 'Message-ID: <' . $id . '>', 'MIME-Version: 1.0'];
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
        fwrite($fp, $msg . "\r\n.\r\n");
        $cmd('', [250]);
        $cmd('QUIT', [221]);
        return $id;
    } finally { fclose($fp); }
}
