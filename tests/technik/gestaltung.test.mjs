// Die Seiten folgen dem Designsystem „Industry“: dessen Stylesheet unverändert,
// dessen dunkles Band für das dunkle Schema, Rahmen mit Passmarken, dünne Symbole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lies } from '../hilfe.mjs';

const basis = lies('web/css/basis.css');
const dunkel = /html\[data-schema="dunkel"\]\s*\{([^}]*)\}/.exec(basis)[1];
const wert = name => { const m = new RegExp(`${name}:\\s*([^;]+);`).exec(dunkel); return m ? m[1].trim() : null; };

test('Das dunkle Schema nimmt die Farben aus dem dunklen Band von Industry', () => {
  assert.deepEqual(['--color-bg', '--color-surface', '--color-text', '--color-accent', '--color-accent-2'].map(wert),
    ['#1d1f20', '#2b2b2d', '#e7e7ea', '#749dc4', '#7e9cb8']);
  assert.deepEqual([100, 200, 300, 400, 500, 600, 700, 800, 900].map(n => wert(`--color-accent-${n}`)),
    ['#1d2d3d', '#2c455d', '#416180', '#597ea3', '#749dc4', '#94bce3', '#b5d9fd', '#d6ebff', '#eef6ff']);
  assert.deepEqual([100, 200, 300, 400, 500, 600, 700, 800, 900].map(n => wert(`--color-neutral-${n}`)),
    ['#2b2b2d', '#424244', '#5d5d60', '#7a7a7d', '#98989b', '#b7b7ba', '#d4d4d7', '#e7e7ea', '#f5f5f8']);
});

test('Akzent als Text und als Fläche kommt in beiden Schemata aus der Tonleiter', () => {
  assert.equal(wert('--akzent-text'), 'var(--color-accent-700)');
  assert.equal(wert('--akzent-flaeche'), 'var(--color-accent-500)');
  assert.equal(wert('--akzent-flaeche-hover'), 'var(--color-accent-600)');
  assert.equal(/--akzent-text:\s*var\(--color-accent-700\)/.test(basis.split('html[data-schema="dunkel"]')[0]), true);
});

test('Symbole haben die dünne Linie des Systems (1,5)', () => {
  assert.match(basis, /\.symbol path \{[^}]*stroke-width: 1\.5;/);
});

test('industry.css lädt nichts von fremden Adressen', () => {
  assert.equal(/@import|https?:\/\//.test(lies('web/css/industry.css')), false);
});
