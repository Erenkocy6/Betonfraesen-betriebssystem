# Plan: Die App auf AWS in Frankfurt betreiben

Stand: November 2026. Preise und Modelle ändern sich. Vor dem Start bitte noch einmal prüfen.

## Was du tun musst (Kurzfassung)

1. AWS-Konto auf die Firma anlegen, Region **Frankfurt (eu-central-1)** wählen, MFA für den Root-Zugang einschalten.
2. Den AV-Vertrag (DPA) von AWS in **AWS Artifact** herunterladen und zu deinen Datenschutz-Unterlagen legen.
3. Budget-Alarm bei **20 €** und **60 €** im Monat einrichten.
4. Einen **IT-Dienstleister** beauftragen: Er baut die App und pflegt sie (Vertrag mit festen Aufgaben, siehe unten).
5. Einmal im Monat 15 Minuten: Rechnung ansehen, Backup-Bericht lesen, Benutzerliste prüfen.

## 1. Empfohlene Architektur

Wir haben drei Wege verglichen:

| Weg | Was ist das? | Bewertung |
|---|---|---|
| **Amplify + Cognito + DynamoDB + S3 + Lambda** | Fertige Bausteine. AWS kümmert sich um Server und Updates. | **Empfohlen.** Kein Server, der gepatcht werden muss. Sehr günstig bei 10–20 Nutzern. |
| Lightsail | Ein kleiner virtueller Server zum Festpreis (ab ca. 5 $/Monat). | Einfach zu verstehen. Aber: Betriebssystem, Updates und Sicherheit muss jemand selbst pflegen. |
| Elastic Beanstalk | Automatisierte Server-Umgebung. | Für diese Größe zu viel Technik. Mehr Pflege, höhere Kosten. |

**Empfehlung: Amplify-Weg.** Die Bausteine kurz erklärt:

- **Amplify Hosting** – liefert die Web-App aus (auch aufs Handy der Baustellen-Mitarbeiter).
- **Cognito** – Login mit Rollen (Büro, Buchhaltung, Werkstatt, Baustelle). Bis 10.000 Nutzer kostenlos.
- **DynamoDB** – die Datenbank. Ersetzt das heutige localStorage im Browser.
- **S3** – Dateiablage für Belege, Aufmaßblätter, PDFs und Fotos.
- **Lambda** – kleine Programme im Hintergrund, z. B. für KI-Aufrufe oder E-Rechnungen.

## 2. Claude über Amazon Bedrock in der EU

- Claude läuft in Frankfurt **nicht direkt im Rechenzentrum Frankfurt**. Es geht über **EU-Cross-Region-Inferenz**. Das heißt: Die Anfrage startet in Frankfurt und wird an ein AWS-Rechenzentrum **innerhalb der EU** weitergeleitet.
- AWS sagt dazu: Anfragen über ein EU-Profil bleiben in der EU. Wenn Daten zur Missbrauchserkennung gespeichert werden, dann in der EU-Zielregion.
- Aktuelle Sonnet- und Haiku-Modelle gibt es mit EU-Profil (Kennung beginnt mit `eu.`).
- **Wichtig:** Nur EU-Profile nutzen, **nie „Global“-Profile**. Global kann Daten weltweit verarbeiten. Einige Modelle gibt es nur global – die sind dann tabu.
- Der Entwickler sperrt technisch alle Regionen außerhalb der EU.

## 3. Belege unveränderbar speichern (GoBD) und Backups

- **S3 Object Lock im „Compliance“-Modus**: Eine Datei kann bis Fristende von niemandem gelöscht oder geändert werden – auch nicht vom Admin oder von AWS. AWS hat dafür einen eigenen GoBD-Leitfaden.
- **Frist:** Seit 2025 gelten für Rechnungen und Buchungsbelege **8 Jahre**, für Jahresabschlüsse 10 Jahre. Wir stellen **10 Jahre** ein. Das ist sicher und kostet kaum mehr. Steuerberater soll das bestätigen.
- Achtung: Compliance-Modus lässt sich nicht rückgängig machen. Erst mit Testdateien ausprobieren.
- **AWS Backup**: Sichert Datenbank und Dateien jeden Tag automatisch und verschlüsselt. Mit „Vault Lock“ sind die Backups ebenfalls gegen Löschen geschützt.
- **Lokale Kopie**: Ein nächtliches Programm lädt ein verschlüsseltes Backup auf den Firmen-Laptop. Den Schlüssel bewahrst du getrennt auf (z. B. ausgedruckt im Tresor).
- **E-Rechnung**: Empfang ist seit 2025 Pflicht. Versand ab 2027 (Umsatz über 800.000 €) bzw. ab 2028 für alle. Die App erzeugt ZUGFeRD/XRechnung und legt sie im gesperrten S3-Speicher ab.
- Die App **verschickt nichts selbst**. Sie legt nur Entwürfe an. Ein Mensch sendet.

## 4. Kosten pro Monat (grob)

| Posten | Kosten |
|---|---|
| Hosting, Login, Datenbank, Dateien, Backups, Überwachung | ca. **10–30 €** |
| Claude über Bedrock (je nach Nutzung, ca. 50–200 KI-Anfragen am Tag) | ca. **20–80 €** |
| IT-Dienstleister (Wartungsvertrag, Schätzung) | ca. 100–300 € |

Claude kostet nach Menge Text („Tokens“). Ein Sonnet-Modell liegt bei etwa 3 $ pro Million Eingabe-Tokens und 15 $ pro Million Ausgabe-Tokens. EU-Profile können etwas teurer sein als Global. Haiku ist deutlich günstiger für einfache Aufgaben.

## 5. Wartung: Was, wann, wer

| Wann | Aufgabe | Wer |
|---|---|---|
| Wöchentlich | Sicherheits-Updates der App-Bausteine einspielen. Fehlermeldungen prüfen. | IT-Dienstleister |
| Wöchentlich | Kurz prüfen: Lief das Laptop-Backup? | Büro |
| Monatlich | AWS-Rechnung und Budget-Alarm ansehen. | Inhaber |
| Monatlich | Backup-Bericht prüfen. | IT-Dienstleister |
| Vierteljährlich | **Wiederherstellungs-Test**: Ein Backup wirklich zurückspielen und prüfen. | IT-Dienstleister, Inhaber schaut zu |
| Vierteljährlich | Benutzer und Rollen prüfen. Ausgeschiedene Mitarbeiter sofort sperren. | Inhaber |
| Jährlich | MFA und Notfall-Zugang prüfen. Passwort-Regeln prüfen. | Inhaber + IT |
| Jährlich | Datenschutz-Unterlagen und AV-Vertrag aktualisieren. Aufbewahrungsfristen mit Steuerberater prüfen. | Inhaber |
| Jährlich | Claude-Modell auf neue Version umstellen (alte Modelle laufen aus). | IT-Dienstleister |

## 6. Wer macht was

**Du selbst (Inhaber) – nicht abgeben:**
- AWS-Konto anlegen (Firmen-E-Mail, Firmenkarte). Du bist der Eigentümer.
- MFA für den Root-Zugang einschalten. MFA heißt: Login nur mit Passwort plus Code vom Handy oder Sicherheitsschlüssel.
- Den Root-Zugang danach nicht mehr im Alltag nutzen.
- AV-Vertrag (DPA) in AWS Artifact herunterladen und ablegen. Er gilt laut AWS automatisch über die Servicebedingungen.
- Budget-Alarm in „AWS Budgets“ einrichten.
- Dem IT-Dienstleister einen **eigenen Zugang** geben (nie dein Root-Passwort).
- AV-Vertrag auch mit dem IT-Dienstleister abschließen.

**Der Entwickler / IT-Dienstleister:**
- Die App vom localStorage-Prototyp auf Amplify, Cognito, DynamoDB und S3 umbauen.
- Rollen und Rechte einrichten.
- S3 Object Lock, AWS Backup mit Vault Lock und die Laptop-Kopie einrichten.
- Bedrock nur mit EU-Profil anbinden und Regionen außerhalb der EU sperren.
- Protokollierung (CloudTrail) einschalten, damit jede Änderung nachvollziehbar ist.
- E-Rechnung (ZUGFeRD/XRechnung) einbauen und mit dem Steuerberater testen.
- Eine kurze Notfall-Anleitung schreiben: „Was tun, wenn die App ausfällt?“

## Quellen

- https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html
- https://docs.aws.amazon.com/bedrock/latest/userguide/geographic-cross-region-inference.html
- https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html
- https://aws.amazon.com/blogs/machine-learning/unlocking-ai-flexibility-in-europe-a-guide-to-cross-region-inference-for-eu-data-processing-and-model-access/
- https://aws.amazon.com/bedrock/pricing/
- https://aws.amazon.com/de/blogs/germany/leitfaden-zur-gobd-compliance-auf-aws/
- https://docs.aws.amazon.com/de_de/AmazonS3/latest/userguide/object-lock.html
- https://docs.aws.amazon.com/aws-backup/latest/devguide/vault-lock.html
- https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/backuprestore_HowItWorksAWS.html
- https://docs.aws.amazon.com/whitepapers/latest/navigating-gdpr-compliance/aws-data-processing-addendum-dpa.html
- https://aws.amazon.com/compliance/gdpr/
- https://aws.amazon.com/amplify/pricing/
- https://aws.amazon.com/cognito/pricing/
- https://aws.amazon.com/lightsail/pricing/
- https://www.ihk.de/konstanz/recht-und-steuern/steuer-und-finanzpolitik/finverwal/aufbewahrung-von-geschaeftsunterlagen-1672476
- https://www.haufe.de/steuern/gesetzgebung-politik/viertes-buerokratieentlastungsgesetz_168_613390.html
- https://www.ihk.de/rhein-neckar/recht/steuerrecht/umsatzsteuer/e-rechnungspflicht-5931752
- https://www.datev.de/web/de/unternehmen/loesungen/themen-im-fokus/aktuelle-themen-fuer-unternehmen/e-rechnung-ab-2027
