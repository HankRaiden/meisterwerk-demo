import test from 'node:test';
import assert from 'node:assert/strict';
import { json } from '../hilfe.mjs';
import { wachstumsprobe, STUFEN } from '../../web/js/kern/wachstum.js';

// Schritt 4, Digitale, skalierbare Systeme: Was kosten mehr Aufträge an Handarbeit?
// Annahme der Probe: Was von Hand läuft, wächst mit den Aufträgen. Was digital läuft, wächst nicht mit.
const stamm = json('web/daten/beispiel/ablaeufe.json').ablaeufe;
const stunden = Object.fromEntries(stamm.map(a => [a.id, a.handarbeit_std]));
const kopie = () => JSON.parse(JSON.stringify(stamm));

test('Beispiel: 44 Stunden von Hand, 20 % mehr Aufträge bringen 8,8 Stunden mehr', () => {
  const p = wachstumsprobe(stamm, stunden, 20);
  assert.equal(p.heute, 44);
  assert.equal(p.mehr, 8.8);
  assert.equal(p.arbeitstage, 1.1);
  assert.equal(p.digital, 5);
  assert.equal(p.zeilen.length, 12);
});

test('der Engpass ist der Ablauf mit der meisten Handarbeit', () => {
  const p = wachstumsprobe(stamm, stunden, 20);
  assert.deepEqual([p.engpass.id, p.engpass.heute, p.engpass.mehr], ['durchfuehrung', 16, 3.2]);
});

test('beim Inhaber landet, wofür er zuständig ist', () => {
  const p = wachstumsprobe(stamm, stunden, 20, 'GF');
  assert.equal(p.beimInhaber, 3.6);
  assert.deepEqual(p.zeilen.filter(z => z.beimInhaber && z.heute > 0).map(z => z.id), ['angebot', 'bestellung', 'reklamation']);
});

test('die drei Stufen rechnen gerade durch', () => {
  assert.deepEqual(STUFEN, [10, 20, 30]);
  assert.deepEqual(STUFEN.map(s => wachstumsprobe(stamm, stunden, s).mehr), [4.4, 8.8, 13.2]);
});

test('ein umgestellter Ablauf wächst nicht mehr mit', () => {
  const ablaeufe = kopie();
  ablaeufe.find(a => a.id === 'bestellung').im_system = 'ja';
  const p = wachstumsprobe(ablaeufe, stunden, 20);
  assert.deepEqual([p.heute, p.mehr, p.digital, p.beimInhaber], [35, 7, 6, 1.8]);
  assert.equal(p.zeilen.find(z => z.id === 'bestellung').heute, 0);
});

test('alles digital: keine Handarbeit, kein Engpass', () => {
  const ablaeufe = kopie().map(a => ({ ...a, im_system: 'ja' }));
  const p = wachstumsprobe(ablaeufe, stunden, 30);
  assert.deepEqual([p.heute, p.mehr, p.beimInhaber, p.engpass], [0, 0, 0, null]);
});

test('ein gespeicherter Stand ohne Stunden rechnet mit den Stammdaten; fehlt beides, zählt null', () => {
  const alt = kopie().map(({ handarbeit_std, ...rest }) => rest);
  assert.equal(wachstumsprobe(alt, stunden, 20).heute, 44);
  const p = wachstumsprobe(alt, {}, 20);
  assert.deepEqual([p.heute, p.mehr, p.engpass], [0, 0, null]);
  assert.ok(p.zeilen.every(z => Number.isFinite(z.heute) && Number.isFinite(z.mehr)));
});

test('eine unbekannte Stufe fällt auf 20 % zurück', () => {
  for (const unsinn of [undefined, 'viel', -5, 1000]) assert.equal(wachstumsprobe(stamm, stunden, unsinn).mehrProzent, 20);
});
