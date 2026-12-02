// Erzeugt ionos/lib/texte.json aus server/texte.js (eine Quelle für beide Server).
// Platzhalter {{firma}} usw. füllt der PHP-Server mit den Firmendaten.
const { texte, VERSION } = require('../server/texte');
const t = texte({ name: '{{firma}}', strasse: '{{anschrift}}', ort: '', tel: '', mail: '{{kontakt}}', gf: '{{gf}}', dsbName: '{{dsb}}', dsbKontakt: '', aufsicht: '{{aufsicht}}' });
require('fs').writeFileSync(__dirname + '/lib/texte.json', JSON.stringify({ version: VERSION, texte: t }, null, 1));
console.log('texte.json', VERSION, t.length, 'Abschnitte');
