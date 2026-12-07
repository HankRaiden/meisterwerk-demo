import test from 'node:test';
import assert from 'node:assert/strict';
import { erlaubt, startroute, DEMO_ROUTEN, SICHTEN } from '../../web/js/sichten.js';

const SCHRITTE = [1, 2, 3, 4, 5].map(n => `schritt/${n}`);

test('Inhaber sieht alles', () => {
  for (const r of ['cockpit', ...SCHRITTE, 'exit-score', 'kaeuferbrille', 'preishebel', 'aktionsplan', 'fahrplan', 'uebergabemappe',
    'meine-zahlen', 'ergebnis', ...DEMO_ROUTEN]) assert.ok(erlaubt('inhaber', r), r);
  assert.equal(erlaubt('inhaber', 'heute'), false);
});

test('Team sieht nur Heute, Schritt 1 und 2 und den Demo-Bereich', () => {
  for (const r of ['heute', 'schritt/1', 'schritt/2', 'pakete', 'kontakt', 'einordnung']) assert.ok(erlaubt('team', r), r);
  for (const r of ['cockpit', 'schritt/3', 'schritt/4', 'schritt/5', 'exit-score', 'kaeuferbrille', 'preishebel', 'aktionsplan', 'fahrplan',
    'uebergabemappe', 'meine-zahlen', 'ergebnis']) assert.equal(erlaubt('team', r), false, r);
});

test('Käufer sieht Mappe, fünf Schritte, Käuferbrille; nicht Preishebel, Plan, Fahrplan', () => {
  for (const r of ['uebergabemappe', ...SCHRITTE, 'kaeuferbrille', ...DEMO_ROUTEN]) assert.ok(erlaubt('kaeufer', r), r);
  for (const r of ['cockpit', 'heute', 'exit-score', 'preishebel', 'aktionsplan', 'fahrplan', 'meine-zahlen', 'ergebnis'])
    assert.equal(erlaubt('kaeufer', r), false, r);
});

test('Unbekanntes ist nie erlaubt', () => {
  for (const r of ['quatsch', '', 'schritt/6', 'schritt/0', 'schritt', 'schritt/1/x', 'cockpit/1', '__proto__', null, undefined])
    for (const sicht of [...SICHTEN, 'chef']) assert.equal(erlaubt(sicht, r), false, `${sicht}: ${r}`);
});

test('Startrouten', () => {
  assert.deepEqual(['inhaber', 'team', 'kaeufer', 'chef'].map(startroute), ['cockpit', 'heute', 'uebergabemappe', 'cockpit']);
  for (const sicht of SICHTEN) assert.ok(erlaubt(sicht, startroute(sicht)), sicht);
});
