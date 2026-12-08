import test from 'node:test';
import assert from 'node:assert/strict';
import { posix } from 'node:path';
import { lies } from '../hilfe.mjs';

// Die Demo lädt ihre Module in sechs Stufen nacheinander: Jede Datei nennt erst die nächsten.
// demo.html nennt deshalb alle Module vorab. Der Browser holt sie dann in einem Zug.
// Dieser Test hält die Liste vollständig: Kommt ein Modul dazu oder fällt eines weg, schlägt er fehl
// und nennt die Zeilen, die in demo.html stehen müssen.
const EINSTIEG = '/js/haupt.js';
const IMPORT = /^\s*(?:import|export)\b[^'"\n]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm;

function module() {
  const gesehen = new Set();
  const lauf = pfad => {
    if (gesehen.has(pfad)) return;
    gesehen.add(pfad);
    const text = lies(`web${pfad}`);
    assert.ok(!/\bimport\s*\(/.test(text), `${pfad} lädt dynamisch nach; dann stimmt die Vorladeliste nicht mehr`);
    for (const m of text.matchAll(IMPORT)) lauf(posix.join(posix.dirname(pfad), m[1] || m[2]));
  };
  lauf(EINSTIEG);
  gesehen.delete(EINSTIEG);
  return [...gesehen].sort();
}

test('demo.html lädt jedes Modul der Demo vorab, und kein anderes', () => {
  const seite = lies('web/demo.html');
  const genannt = [...seite.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]);
  const soll = module();
  assert.ok(soll.length > 40, `nur ${soll.length} Module gefunden`);
  assert.deepEqual(genannt, soll, `Vorladeliste in web/demo.html stimmt nicht. Soll:\n${soll.map(p => `  <link rel="modulepreload" href="${p}">`).join('\n')}`);
});

test('die Vorladeliste steht vor dem Einstieg und nach den frühen Skripten', () => {
  const seite = lies('web/demo.html');
  const erste = seite.indexOf('<link rel="modulepreload"');
  const letzte = seite.lastIndexOf('<link rel="modulepreload"');
  assert.ok(erste > seite.indexOf('/js/schema-frueh.js'), 'die frühen Skripte kommen zuerst');
  assert.ok(letzte < seite.indexOf(`<script type="module" src="${EINSTIEG}">`), 'der Einstieg kommt danach');
});
