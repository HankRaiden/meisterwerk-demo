// Demo-Tour: dreizehn Schritte in der Reihenfolge der Spec, jeder führt auf
// einen Bildschirm, den die Sicht öffnen darf, und auf ein markiertes Ziel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { json, lies, dateien } from '../hilfe.mjs';
import { erlaubt } from '../../web/js/sichten.js';

const tour = json('web/daten/tour.json');
const saetze = text => text.split(/(?<=[.!?])\s+/).filter(Boolean).length;

test('13 Schritte, jeder mit Route und Ziel; Texte höchstens drei Sätze', () => {
  assert.equal(tour.length, 13);
  assert.deepEqual(tour.map(s => s.nr), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  for (const s of tour) {
    for (const feld of ['titel', 'text', 'route', 'ziel']) assert.ok(typeof s[feld] === 'string' && s[feld].length > 0, `Schritt ${s.nr}: ${feld}`);
    assert.ok(saetze(s.text) >= 2 && saetze(s.text) <= 3, `Schritt ${s.nr}: ${saetze(s.text)} Sätze`);
    assert.ok(s.text.length <= 240, `Schritt ${s.nr}: ${s.text.length} Zeichen`);
    assert.ok(s.titel.length <= 40, `Schritt ${s.nr}: Titel zu lang`);
    assert.ok(erlaubt(s.sicht || 'inhaber', s.route), `Schritt ${s.nr}: ${s.route} ist in der Sicht gesperrt`);
  }
});

test('Die Tour folgt der Reihenfolge der Spec', () => {
  assert.deepEqual(tour.map(s => s.route), ['cockpit', 'schritt/1', 'schritt/1', 'schritt/2', 'schritt/3', 'exit-score',
    'kaeuferbrille', 'aktionsplan', 'preishebel', 'fahrplan', 'heute', 'uebergabemappe', 'meine-zahlen']);
  assert.deepEqual(tour.map(s => s.sicht || 'inhaber'), [...Array(10).fill('inhaber'), 'team', 'inhaber', 'inhaber']);
  const stichworte = ['Formel', 'Testfrage', 'Urlaubstest', 'diktieren', '1. Januar', 'Exit-Score', 'Käuferbrille', 'abhaken', 'Preishebel', 'Fahrplan', 'Sichten', 'Übergabemappe', 'Ihren Zahlen'];
  tour.forEach((s, i) => assert.ok(s.titel.includes(stichworte[i]), `Schritt ${s.nr}: „${s.titel}“ ohne „${stichworte[i]}“`));
});

test('Jedes Ziel der Tour ist in einer Ansicht markiert', () => {
  const code = dateien('web/js/ansichten', ['.js']).map(lies).join('\n');
  for (const s of tour) assert.ok(code.includes(`tour: '${s.ziel}'`), `Schritt ${s.nr}: Ziel „${s.ziel}“ fehlt`);
});

test('Die Tour verspricht nichts und nennt keine Preise', () => {
  const text = tour.map(s => `${s.titel} ${s.text}`).join(' ');
  assert.equal(/garantie|garantiert|sicher verkaufen|höchstpreis|€/i.test(text), false);
});
