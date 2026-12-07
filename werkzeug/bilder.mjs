// Macht Bilder von Bildschirmen der Demo, zum Ansehen beim Bauen.
// Aufruf: node werkzeug/bilder.mjs <zielordner> <pfad[@breite][@dunkel][@ganz]> …
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { starte } from '../tests/browser/treiber.mjs';

const [ziel, ...auftraege] = process.argv.slice(2);
mkdirSync(ziel, { recursive: true });
const t = await starte();
try {
  for (const auftrag of auftraege) {
    const [pfad, ...schalter] = auftrag.split('@');
    const breite = Number(schalter.find(x => /^\d+$/.test(x))) || 1280;
    await t.geraetDunkel(schalter.includes('dunkel'));
    await t.oeffne(pfad, breite);
    await t.warte(250);
    const name = `${pfad.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'start'}-${breite}${schalter.includes('dunkel') ? '-dunkel' : ''}.png`;
    await t.bild(join(ziel, name), schalter.includes('ganz'));
    console.log(join(ziel, name));
  }
} finally { await t.schliesse(); }
