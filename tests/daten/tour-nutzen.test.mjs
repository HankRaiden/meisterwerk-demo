// Demo-Tour, Fassung 2: dreizehn Schritte, geordnet nach dem Nutzen für den
// Inhaber. Jeder Schritt sagt zuerst, was der Inhaber davon hat, und erst
// danach, was er auf dem Bildschirm sieht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { json, lies, dateien } from '../hilfe.mjs';
import { erlaubt } from '../../web/js/sichten.js';

const tour = json('web/daten/tour-nutzen.json');
const saetze = text => text.split(/(?<=[.!?])\s+/).filter(Boolean).length;

test('Fassung 2: 13 Schritte mit Nutzen, Erklärung, Route und Ziel', () => {
  assert.equal(tour.length, 13, 'gleich viele Schritte wie Fassung 1, damit die Startseite stimmt');
  assert.deepEqual(tour.map(s => s.nr), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  for (const s of tour) {
    for (const feld of ['titel', 'nutzen', 'text', 'route', 'ziel']) assert.ok(typeof s[feld] === 'string' && s[feld].length > 0, `Schritt ${s.nr}: ${feld}`);
    assert.ok(s.titel.length <= 44, `Schritt ${s.nr}: Titel hat ${s.titel.length} Zeichen`);
    assert.equal(saetze(s.nutzen), 1, `Schritt ${s.nr}: Der Nutzen ist genau ein Satz`);
    assert.ok(s.nutzen.length <= 120, `Schritt ${s.nr}: Nutzen hat ${s.nutzen.length} Zeichen`);
    assert.ok(saetze(s.text) >= 1 && saetze(s.text) <= 3, `Schritt ${s.nr}: ${saetze(s.text)} Sätze`);
    assert.ok(s.text.length <= 220, `Schritt ${s.nr}: Erklärung hat ${s.text.length} Zeichen`);
    assert.ok(erlaubt(s.sicht || 'inhaber', s.route), `Schritt ${s.nr}: ${s.route} ist in der Sicht gesperrt`);
  }
});

test('Fassung 2: Jede Überschrift spricht den Inhaber an', () => {
  for (const s of tour) assert.match(s.titel, /\b(Sie|Ihr|Ihre|Ihren|Ihrem)\b/, `Schritt ${s.nr}: „${s.titel}“`);
});

test('Fassung 2: Reihenfolge nach Nutzen, Start im Cockpit, Schluss bei den eigenen Zahlen', () => {
  assert.deepEqual(tour.map(s => s.route), ['cockpit', 'exit-score', 'preishebel', 'schritt/1', 'woche', 'aktionsplan',
    'kaeuferbrille', 'schritt/2', 'schritt/3', 'fahrplan', 'heute', 'uebergabemappe', 'meine-zahlen']);
  assert.deepEqual(tour.map(s => s.sicht || 'inhaber'), [...Array(10).fill('inhaber'), 'team', 'inhaber', 'inhaber']);
});

test('Fassung 2: Jedes Ziel ist in einer Ansicht markiert', () => {
  const code = dateien('web/js/ansichten', ['.js']).map(lies).join('\n');
  for (const s of tour) assert.ok(code.includes(`tour: '${s.ziel}'`), `Schritt ${s.nr}: Ziel „${s.ziel}“ fehlt`);
});

test('Fassung 2 verspricht nichts und nennt keine Preise', () => {
  const text = tour.map(s => `${s.titel} ${s.nutzen} ${s.text}`).join(' ');
  assert.equal(/garantie|garantiert|sicher verkaufen|höchstpreis|€|\d+\s*%|mehr geld|besserer preis|höherer preis/i.test(text), false);
  // Der Preishebel bleibt ein Rechenbeispiel.
  const preis = tour.find(s => s.route === 'preishebel');
  assert.match(preis.text, /Rechenbeispiel/);
  assert.match(preis.text, /keine Unternehmensbewertung/);
});
