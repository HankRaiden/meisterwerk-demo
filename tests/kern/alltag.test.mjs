// Funktionen für den Alltag des Inhabers: Ausfall-Test, Aufgaben, Verlauf, Unterlagen, Kalender.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { ausfall } from '../../web/js/kern/alltag.js';

const stamm = ladeStammFuerTests();
const v = stamm.beispiel.vertretung;

test('Ausfall-Test: Fällt der Inhaber aus, stehen im Beispiel 6 von 10 Aufgabenbereichen still', () => {
  const a = ausfall(v, 'gf');
  assert.equal(a.person.id, 'gf');
  assert.equal(a.gesamt, 10);
  assert.deepEqual(a.still.map(b => b.id), ['angebote', 'grosskunden', 'einkauf', 'personal', 'freigaben', 'reklamation']);
  assert.equal(a.weiter.length, 4);
  assert.deepEqual(a.weiter.find(w => w.bereich.id === 'projekte').uebernimmt.map(p => p.id), ['pl', 'sl']);
});

test('Ausfall-Test: Jede Person lässt sich prüfen, nicht nur der Inhaber', () => {
  const a = ausfall(v, 'bu');
  assert.deepEqual(a.still.map(b => b.id), ['lohn']);
  assert.deepEqual(a.weiter.find(w => w.bereich.id === 'rechnungen').uebernimmt.map(p => p.id), ['kl']);
  assert.equal(ausfall(v, 'pl').still.length, 0);
});

test('Ausfall-Test: Eine unbekannte Person ergibt kein Ergebnis, und die Daten bleiben unverändert', () => {
  const vorher = JSON.stringify(v);
  assert.equal(ausfall(v, 'niemand'), null);
  assert.equal(ausfall(v, undefined), null);
  ausfall(v, 'gf');
  assert.equal(JSON.stringify(v), vorher);
});
