// Führt alle Browser-Prüfungen der Reihe nach aus: node tests/browser/alle.mjs [name …]
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { starte, chromePfad } from './treiber.mjs';

if (!chromePfad()) {
  console.log('Chrome wurde nicht gefunden. Die Browser-Prüfungen wurden übersprungen (Pfad über die Variable CHROME angeben).');
  process.exit(0);
}

const ordner = dirname(fileURLToPath(import.meta.url));
const auswahl = process.argv.slice(2);
const dateien = readdirSync(ordner).filter(d => d.endsWith('.pruefung.mjs')).sort()
  .filter(d => !auswahl.length || auswahl.some(a => d.startsWith(a)));

const t = await starte();
let fehlschlaege = 0;
for (const datei of dateien) {
  const { pruefe } = await import(pathToFileURL(join(ordner, datei)).href);
  const beginn = Date.now();
  try {
    await t.leereSpeicher(); await t.setzeZugang(true); t.leereAnfragen(); t.leereFehler();
    await pruefe(t);
    const fremd = (await t.anfragen()).filter(a => /^https?:/.test(a) && !a.startsWith(t.basis));
    if (fremd.length) throw new Error(`Anfrage nach außen:\n  ${[...new Set(fremd)].join('\n  ')}`);
    const fehler = t.fehler();
    if (fehler.length) throw new Error(`Fehler in der Konsole:\n  ${fehler.join('\n  ')}`);
    console.log(`ok      ${datei} (${Date.now() - beginn} ms)`);
  } catch (fehler) {
    fehlschlaege++;
    console.log(`FEHLER  ${datei}\n${String(fehler.stack || fehler).split('\n').map(z => '        ' + z).join('\n')}`);
  }
}
await t.schliesse();
console.log(`${dateien.length - fehlschlaege} von ${dateien.length} Browser-Prüfungen bestanden.`);
process.exit(fehlschlaege ? 1 : 0);
