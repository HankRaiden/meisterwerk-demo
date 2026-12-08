// Erzeugt die Bilder der Landingpage aus der laufenden Demo:
// web/bilder/demo-{hell,dunkel}.png, demo-mobil-{hell,dunkel}.png und das
// Vorschaubild vorschau.png (1200 × 630). Aufruf: node werkzeug/vorschau.mjs
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { starte } from '../tests/browser/treiber.mjs';

const ziel = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'bilder');
const t = await starte();
const groesse = (breite, hoehe, faktor, mobil) => t.cdp('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: faktor, mobile: mobil });

try {
  for (const dunkel of [false, true]) {
    await t.geraetDunkel(dunkel);
    for (const [name, breite, hoehe] of [['demo', 1280, 800], ['demo-mobil', 390, 690]]) {
      await t.leereSpeicher();
      // Über einen anderen Bildschirm ins Cockpit, damit die Tour nicht von selbst startet.
      await t.oeffne('/demo#/exit-score', breite);
      await t.js(`location.hash = '#/cockpit'`);
      await t.warteAuf('[data-tour="formel"]');
      await groesse(breite, hoehe, 2, breite < 900);
      await t.js('window.scrollTo(0, 0)');
      await t.warte(700);
      await t.bild(join(ziel, `${name}-${dunkel ? 'dunkel' : 'hell'}.png`));
    }
  }
  await t.geraetDunkel(false);
  await t.setzeZugang(false);
  await t.leereSpeicher();
  await t.oeffne('/', 1200);
  await groesse(1200, 630, 1, false);
  // Nur für das Bild: ohne Formular und Navigation, Kopfbereich füllt die Fläche.
  await t.js(`(() => {
    const blatt = [...document.styleSheets].find(b => b.href && b.href.endsWith('/css/landing.css'));
    for (const regel of [
      '.lp-nav, .lp-kopf .btn, .lp-zugang, .lp-zugang-offen, .lp-zweitweg, .lp-nutzen { display: none !important; }',
      '.lp-held { display: grid; align-items: center; height: 569px; padding-block: 0; }',
      '.lp-held h1 { font-size: 72px; }',
      '.lp-vorspann { font-size: 21px; }',
    ]) blatt.insertRule(regel, blatt.cssRules.length);
    window.scrollTo(0, 0);
  })()`);
  await t.warte(500);
  await t.bild(join(ziel, 'vorschau.png'));
  console.log('Bilder liegen in web/bilder.');
} finally { await t.schliesse(); }
