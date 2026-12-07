// Die Formel folgt dem ursprünglichen Konzept (Vorgabe vom 7. Dezember 2026): Mitte, intern, extern,
// und nach rechts steigt der Wert. Grafik, Landingpage und Demo sagen dasselbe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lies, json } from '../hilfe.mjs';
import { FELDER, FELD_PFADE } from '../../web/js/formelfigur.js';

const schritte = json('web/daten/schritte.json');
const html = lies('web/index.html');
const SOLL = { 1: ['Unabhängigkeit', 'Mitte', 'mitte'], 2: ['Prozesse', 'Intern', 'unten-rechts'], 3: ['Verträge', 'Extern', 'oben-rechts'],
  4: ['Systeme', 'Intern', 'unten-links'], 5: ['Positionierung', 'Extern', 'oben-links'] };

test('Jeder Schritt kennt sein Wort, seine Wirkung und sein Feld in der Formel', () => {
  for (const s of schritte) assert.deepEqual([s.kurz, s.wirkung, s.feld], SOLL[s.nr], `Schritt ${s.nr}`);
});

test('Oben wirkt nach außen, unten nach innen; rechts liegt der höhere Wert', () => {
  for (const s of schritte.filter(x => x.feld !== 'mitte')) {
    assert.equal(s.feld.startsWith('oben'), s.wirkung === 'Extern', s.kurz);
    assert.ok(FELDER[s.feld], s.feld);
  }
  assert.ok(FELDER['oben-links'].x < FELDER['oben-rechts'].x && FELDER['oben-links'].y < FELDER['unten-links'].y);
});

test('Die Grafik der Landingpage hat dieselbe Geometrie wie die der Demo', () => {
  const figur = /<svg class="formel-figur"[\s\S]*?<\/svg>/.exec(html)[0];
  for (const s of schritte.filter(x => x.feld !== 'mitte')) {
    const gruppe = new RegExp(`<g class="ff-feld[^"]*" data-feld="${s.feld}">[\\s\\S]*?</g>`).exec(figur);
    assert.ok(gruppe, s.feld);
    assert.ok(gruppe[0].includes(`d="${FELD_PFADE[s.feld]}"`), `${s.feld}: Form`);
    assert.ok(gruppe[0].includes(`>${s.kurz}</text>`), `${s.feld}: ${s.kurz}`);
  }
});

test('Landingpage und Demo nennen bei jedem Schritt seine Wirkung', () => {
  for (const s of schritte) {
    const zeile = new RegExp(`<li id="schritt-${s.nr}" data-schritt="${s.nr}"[\\s\\S]*?</li>`).exec(html)[0];
    assert.match(zeile, new RegExp(`data-wirkung[^>]*>${s.wirkung}<`), `Landingpage, Schritt ${s.nr}`);
    assert.match(zeile, new RegExp(`data-wort[^>]*>${s.kurz}<`), `Landingpage, Wort von Schritt ${s.nr}`);
  }
  assert.match(lies('web/js/ansichten/schritt.js'), /lageplan\(/);
  assert.match(lies('web/js/ansichten/cockpit.js'), /s\.wirkung/);
  assert.match(html, /Unten wirkt es nach innen, oben nach außen\. Nach rechts steigt der Wert für einen Käufer\./);
});
