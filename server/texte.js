'use strict';
// Texte, die ein neuer Mitarbeiter vor der Freischaltung liest und bestätigt.
// WICHTIG: Bei jeder inhaltlichen Änderung VERSION hochzählen. Der Nachweis speichert Version und Prüfsumme des gelesenen Textes.
// Vor dem Echtbetrieb von Datenschutz-/Arbeitsschutzfachkraft prüfen lassen und an die Gefährdungsbeurteilung anpassen.

const crypto = require('crypto');
const VERSION = '2026-12-v1';

function texte(f) {
  const firma = f.name || 'Betonfräsen GmbH';
  const anschrift = [f.strasse, f.ort].filter(Boolean).join(', ') || '[Anschrift in den Einstellungen eintragen]';
  const kontakt = [f.tel && 'Tel. ' + f.tel, f.mail].filter(Boolean).join(', ') || '[Kontakt eintragen]';
  const dsb = f.dsbName ? f.dsbName + (f.dsbKontakt ? ', ' + f.dsbKontakt : '') : 'Ein Datenschutzbeauftragter ist derzeit nicht benannt. Fragen zum Datenschutz richten Sie bitte an die Geschäftsführung unter den oben genannten Kontaktdaten.';
  const aufsicht = f.aufsicht || 'Der Hessische Beauftragte für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden';

  return [
    {
      id: 'datenschutz', pflicht: true,
      titel: 'Datenschutzhinweise für Beschäftigte (Art. 13 DSGVO)',
      bestaetigung: 'Ich habe die Datenschutzhinweise erhalten und gelesen.',
      absaetze: [
        ['Verantwortlicher', `${firma}, ${anschrift}, ${kontakt}. Geschäftsführung: ${f.gf || '[eintragen]'}.`],
        ['Datenschutz-Ansprechpartner', dsb],
        ['Welche Daten', 'Name, Anschrift, Telefonnummer und E-Mail; Angaben zu Qualifikationen, Führerscheinen, Unterweisungen und arbeitsmedizinischer Vorsorge (nur Termin und Art, keine Befunde); Einsatz- und Arbeitszeiten, Rapporte, Aufmaße, Baustellenfotos, Belege (z. B. Tankquittungen, Spesen), Fahrzeug- und Fahrtdaten, Nachrichten zwischen Ihnen und dem Büro in der App; Anmeldename, Zeitpunkt und IP-Adresse jeder Anmeldung und jedes Speicherns (Zugriffsprotokoll). Ein Standort wird von der App nicht erfasst.'],
        ['Zwecke und Rechtsgrundlagen', 'Durchführung des Arbeitsverhältnisses, Einsatzplanung, Lohnabrechnung und Baustellendokumentation (Art. 6 Abs. 1 lit. b und Art. 88 DSGVO, § 26 BDSG, soweit anwendbar); Erfüllung gesetzlicher Pflichten, etwa Lohnsteuer, Sozialversicherung, Arbeitszeitnachweise (§ 16 ArbZG), Arbeitsschutz und Unterweisungen (§ 12 ArbSchG), Aufbewahrung von Buchungsbelegen (Art. 6 Abs. 1 lit. c DSGVO); Sicherheit der IT und Nachweis von Änderungen (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO). Die freiwilligen Punkte am Ende verarbeiten wir nur mit Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Die App dient nicht der Leistungs- oder Verhaltenskontrolle; automatisierte Entscheidungen nach Art. 22 DSGVO finden nicht statt.'],
        ['Empfänger', 'Steuerberatung bzw. Lohnbuchhaltung, Krankenkassen und Sozialversicherungsträger, Finanzamt, Berufsgenossenschaft (BG BAU), Betriebsarzt (nur Vorsorgetermine), Auftraggeber und Bauleitung auf der Baustelle (Name und Qualifikation, soweit nötig), Hotels bei Buchung einer Unterkunft. Unser Hosting- und E-Mail-Anbieter verarbeitet Daten nur in unserem Auftrag (Art. 28 DSGVO), mit Sitz bzw. Servern in der EU.'],
        ['Speicherdauer', 'Personalunterlagen bis zum Ende des Arbeitsverhältnisses und danach so lange, wie Gesetze es verlangen: Lohn- und Buchungsunterlagen 6 bis 8 Jahre (§ 147 AO, § 257 HGB), Arbeitszeitnachweise mindestens 2 Jahre (§ 16 ArbZG), Unterweisungsnachweise bis 3 Jahre nach Ende des Arbeitsverhältnisses (Verjährung). Das Zugriffsprotokoll wird nach 12 Monaten gelöscht. Danach werden die Daten gelöscht.'],
        ['Ihre Rechte', 'Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen aus berechtigtem Interesse (Art. 21 DSGVO). Eine Einwilligung können Sie jederzeit ohne Angabe von Gründen mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3 DSGVO), eine kurze Nachricht an das Büro genügt. Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zuständig ist: ' + aufsicht + '.'],
        ['Pflicht zur Angabe', 'Name, Anschrift und die für Lohn und Sozialversicherung nötigen Angaben brauchen wir für das Arbeitsverhältnis. Die freiwilligen Punkte können Sie ablehnen, ohne dass Ihnen daraus ein Nachteil entsteht.']
      ]
    },
    {
      id: 'vertraulichkeit', pflicht: true,
      titel: 'Verpflichtung auf Vertraulichkeit (Art. 29, Art. 32 Abs. 4 DSGVO)',
      bestaetigung: 'Ich verpflichte mich zur Vertraulichkeit nach diesen Regeln.',
      absaetze: [
        ['Worum es geht', 'Bei der Arbeit sehen Sie Daten von Kunden, Kollegen und Geschäftspartnern: Namen, Adressen, Telefonnummern, Baustellen, Preise und Fotos.'],
        ['Ihre Pflicht', 'Sie verarbeiten diese Daten nur, soweit es Ihre Aufgabe erfordert und nur nach Weisung der Geschäftsführung. Sie geben sie nicht an Unbefugte weiter, auch nicht an Familie oder Freunde, und nicht in private Chatgruppen oder soziale Netzwerke. Betriebs- und Geschäftsgeheimnisse (z. B. Preise, Kalkulationen, Kundenlisten) bleiben vertraulich.'],
        ['Dauer', 'Diese Pflicht gilt auch nach dem Ende des Arbeitsverhältnisses weiter.'],
        ['Folgen', 'Verstöße können arbeitsrechtliche Folgen haben (Abmahnung, Kündigung) und als Ordnungswidrigkeit oder Straftat verfolgt werden (z. B. Art. 83 DSGVO, § 42 BDSG, § 23 GeschGehG). Bemerken Sie eine Datenpanne (z. B. Handy verloren, falsche Empfängerin), melden Sie das bitte sofort dem Büro: Die Firma muss sie innerhalb von 72 Stunden der Behörde melden (Art. 33 DSGVO).']
      ]
    },
    {
      id: 'it', pflicht: true,
      titel: 'Regeln für die App und das Handy',
      bestaetigung: 'Ich halte mich an die Regeln für die App und das Handy.',
      absaetze: [
        ['Zugang', 'Ihr Zugang ist persönlich. Geben Sie Ihr Passwort niemandem weiter, auch nicht Kollegen. Melden Sie sich auf fremden Geräten nach der Arbeit ab.'],
        ['Handy', 'Das Handy, auf dem Sie die App nutzen, braucht eine Bildschirmsperre (PIN, Fingerabdruck oder Gesicht). Ein verlorenes oder gestohlenes Handy melden Sie sofort dem Büro, damit der Zugang gesperrt wird.'],
        ['Fotos', 'Fotografieren Sie nur Baustelle, Bauteile und Arbeitsergebnis. Unbeteiligte Personen, Kennzeichen, Hausnummern von Nachbarn oder Unterlagen mit Namen sollen nicht erkennbar sein. Nach dem Hochladen in die App löschen Sie Baustellenfotos von Ihrem Handy.'],
        ['Kundendaten', 'Kundendaten aus der App nicht abschreiben, nicht abfotografieren und nicht per Screenshot weitergeben. Nachrichten an Kunden gehen über das Büro.'],
        ['Freizeit', 'Außerhalb Ihrer Arbeitszeit müssen Sie die App nicht nutzen und nicht auf Nachrichten antworten.']
      ]
    },
    {
      id: 'arbeitsschutz', pflicht: true,
      titel: 'Grundunterweisung Arbeitsschutz (§ 12 ArbSchG, § 4 DGUV Vorschrift 1)',
      bestaetigung: 'Ich habe die Grundunterweisung gelesen und verstanden. Fragen stelle ich vor Arbeitsbeginn.',
      absaetze: [
        ['Wichtig vorab', 'Diese schriftliche Grundunterweisung ersetzt nicht die Unterweisung vor Ort an der Maschine und auf der Baustelle durch den Vorgesetzten. Sie wird mindestens einmal im Jahr wiederholt und bei neuen Maschinen oder Verfahren ergänzt. Grundlage ist die Gefährdungsbeurteilung der Firma, die Sie im Büro einsehen können.'],
        ['Quarzstaub', 'Beim Fräsen, Schleifen, Strahlen und Bohren von Beton entsteht Quarzfeinstaub, er kann Lunge und Atemwege dauerhaft schädigen und Krebs auslösen. Nur mit Absaugung oder Nassverfahren arbeiten, Atemschutz mindestens FFP2, bei hoher Staubbelastung FFP3 bzw. P3 tragen (TRGS 559). Nicht trocken kehren, keine Kleidung mit Druckluft abblasen. Staub mit Industriesauger der Klasse H aufnehmen.'],
        ['Lärm und Vibration', 'Gehörschutz tragen, sobald die Maschinen laufen (ab 85 dB(A) Pflicht). Bei handgeführten Maschinen Pausen und Einsatzzeiten einhalten, die Hand-Arm-Vibration schädigt Gelenke und Nerven.'],
        ['Schutzausrüstung', 'Sicherheitsschuhe S3, Schutzbrille bzw. Gesichtsschutz, Schutzhandschuhe, Warnkleidung im Verkehrsbereich, Schutzhelm wo vorgeschrieben. Beschädigte Ausrüstung sofort melden und tauschen.'],
        ['Maschinen', 'Maschinen nur bedienen, wenn Sie eingewiesen und dafür eingeteilt sind. Schutzeinrichtungen nie entfernen oder überbrücken. Vor Wartung, Werkzeug- oder Segmentwechsel: abschalten, gegen Wiedereinschalten sichern, Stillstand abwarten. Arbeitsbereich absperren, auf Rückschlag und wegfliegende Teile achten.'],
        ['Strom und Leitungen', 'Nur über Baustromverteiler mit Fehlerstromschutzschalter arbeiten, Kabel und Stecker vor Benutzung prüfen. Vor dem Fräsen klären, ob im Boden oder in der Wand Strom-, Gas- oder Wasserleitungen liegen. Im Zweifel nicht anfangen und das Büro anrufen.'],
        ['Abgase', 'Maschinen mit Verbrennungsmotor in Hallen und Räumen nur mit ausreichender Lüftung oder Abgasabsaugung betreiben, Kohlenmonoxid ist unsichtbar und geruchlos. Bei Kopfschmerz, Schwindel oder Übelkeit sofort an die frische Luft.'],
        ['Fahrzeuge und Lasten', 'Ladung sichern, Führerschein mitführen, Fahrzeug vor Fahrtantritt kurz prüfen. Schwere Lasten zu zweit oder mit Hilfsmitteln heben.'],
        ['Alkohol und Drogen', 'Alkohol, Drogen und berauschende Medikamente sind bei der Arbeit und vor Fahrten verboten.'],
        ['Unfall und Erste Hilfe', 'Notruf 112. Ersthelfer und Verbandkasten im Fahrzeug kennen. Jeden Unfall und jede Verletzung, auch kleine, sofort dem Vorgesetzten melden und im Verbandbuch eintragen. Gefahren und Beinahe-Unfälle ebenfalls melden.'],
        ['Vorsorge', 'Für Tätigkeiten mit Quarzstaub und Lärm bietet die Firma arbeitsmedizinische Vorsorge beim Betriebsarzt an oder schreibt sie vor (ArbMedVV). Die Termine nehmen Sie während der Arbeitszeit wahr.']
      ]
    },
    {
      id: 'whatsapp', pflicht: false,
      titel: 'Freiwillig: Kontakt über WhatsApp',
      bestaetigung: 'Ich bin einverstanden, dass das Büro mich über WhatsApp unter meiner Handynummer zu Einsätzen und Terminen kontaktiert.',
      absaetze: [
        ['Was das bedeutet', 'WhatsApp ist ein Dienst von WhatsApp Ireland Ltd. (Meta). Dabei werden Ihre Telefonnummer und Nachrichten-Metadaten auch an Meta in den USA übermittelt (Grundlage: EU-US Data Privacy Framework). Inhalte sind Ende-zu-Ende-verschlüsselt. Ohne Einwilligung erreichen wir Sie per SMS, Anruf, E-Mail oder in der App, Nachteile entstehen Ihnen nicht. Widerruf jederzeit per Nachricht an das Büro.']
      ]
    },
    {
      id: 'fotos', pflicht: false,
      titel: 'Freiwillig: Fotos, auf denen Sie erkennbar sind',
      bestaetigung: 'Ich bin einverstanden, dass Baustellenfotos, auf denen ich erkennbar bei der Arbeit zu sehen bin, zur Dokumentation gegenüber Auftraggebern genutzt werden.',
      absaetze: [
        ['Was das bedeutet', 'Nur zur Dokumentation der Arbeit gegenüber dem jeweiligen Auftraggeber, nicht für Werbung, Webseite oder soziale Netzwerke (dafür fragen wir gesondert). Ohne Einwilligung achten wir darauf, dass Sie nicht erkennbar sind. Widerruf jederzeit per Nachricht an das Büro.']
      ]
    }
  ];
}

// Prüfsumme über den Text, den der Mitarbeiter gesehen hat (Nachweis, dass genau diese Fassung bestätigt wurde)
const pruefsumme = t => crypto.createHash('sha256').update(VERSION + JSON.stringify(t)).digest('hex');

module.exports = { texte, pruefsumme, VERSION };
