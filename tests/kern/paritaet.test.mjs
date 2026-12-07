// Der Rechenkern im Browser muss dasselbe liefern wie das Python-Paket des
// offenen Repos. Die Vergleichswerte erzeugt werkzeug/fixtures_erzeugen.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { json } from '../hilfe.mjs';
import { berechne, kaufmRunden, punkte, stufe } from '../../web/js/kern/score.js';
import { rangfolge, MINDESTGEWINN } from '../../web/js/kern/massnahmen.js';
import { auswerten } from '../../web/js/kern/kaeuferbrille.js';
import { aktionsplan } from '../../web/js/kern/plan.js';

const formel = json('web/daten/formel.json');
const katalog = json('web/daten/massnahmen.json');
const brilleKatalog = json('web/daten/kaeuferbrille.json');

const r6 = x => Math.round(x * 1e6) / 1e6;
const runde6 = x => typeof x === 'number' ? (Number.isInteger(x) ? x : r6(x))
  : Array.isArray(x) ? x.map(runde6)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, runde6(v)])) : x;
const kennungen = b => ({ treffer: b.treffer.map(p => p.id), ungeklaert: b.ungeklaert.map(p => p.id), entwarnt: b.entwarnt.map(p => p.id) });
const planKurz = p => ({
  sofort: p.sofort.map(x => x.id), klaeren: p.klaeren.map(x => [x.art, x.id]),
  tage_30: p.tage_30.map(x => x.massnahme.id), tage_90: p.tage_90.map(x => x.massnahme.id),
  tage_180: p.tage_180.map(x => x.massnahme.id), spaeter: p.spaeter.map(x => x.massnahme.id),
  prognose_score: p.prognose_score, prognose_vorsichtig: p.prognose_vorsichtig, hinweis: p.hinweis,
});

const erwartet = {};
for (const name of ['start', 'leer', 'am_ziel', 'nur_gesagt', 'mit_luecken']) {
  erwartet[name] = json(`tests/kern/erwartet/${name}.json`);
  const befund = json(`tests/kern/befunde/${name}.json`);
  test(`${name}: Score, Käuferbrille, Rang und Plan wie Python`, () => {
    const e = berechne(befund, formel);
    assert.deepEqual(runde6(e), erwartet[name].ergebnis);
    const b = auswerten(befund, brilleKatalog);
    assert.deepEqual(kennungen(b), erwartet[name].brille);
    const r = rangfolge(e, formel, katalog);
    assert.deepEqual(r.map(x => ({ id: x.massnahme.id, punktgewinn: r6(x.punktgewinn), aufwand_mitte: x.aufwand_mitte })), erwartet[name].rang);
    assert.deepEqual(planKurz(aktionsplan(r, b, e, formel)), erwartet[name].plan);
  });
}

test('start: 38 gesagt, 27 belegt, p1 in den ersten 30 Tagen', () => {
  assert.equal(erwartet.start.ergebnis.score, 38);
  assert.equal(erwartet.start.ergebnis.score_belegt, 27);
  assert.ok(erwartet.start.plan.tage_30.includes('p1_top5_checklisten'));
});

test('Kaufmännisch runden wie Python', () => {
  assert.deepEqual([0.5, 1.5, 2.5, 37.49, 37.5].map(kaufmRunden), [1, 2, 3, 37, 38]);
});

test('Punkte: linear, begrenzt, unbekannt zählt 0', () => {
  const m = formel.messgroessen.find(x => x.id === 'kerngebiet');
  assert.deepEqual([punkte(m, 20), punkte(m, 45), punkte(m, 70), punkte(m, 100), punkte(m, 0), punkte(m, null), punkte(m, NaN)], [0, 5, 10, 10, 0, 0, 0]);
});

test('Stufen', () => {
  assert.deepEqual([0, 30, 31, 60, 61, 79, 80, 100].map(s => stufe(s, formel)), ['nicht verkaufsbereit', 'nicht verkaufsbereit',
    'teilweise strukturiert', 'teilweise strukturiert', 'gut strukturiert', 'gut strukturiert', 'sehr gut strukturiert', 'sehr gut strukturiert']);
});

test('Rangfolge verändert weder Ergebnis noch Katalog', () => {
  const befund = json('tests/kern/befunde/start.json');
  const e = berechne(befund, formel);
  const vorher = JSON.stringify([e, katalog]);
  const r = rangfolge(e, formel, katalog);
  assert.equal(JSON.stringify([e, katalog]), vorher);
  assert.ok(r.every(x => x.punktgewinn > MINDESTGEWINN && !('_neu' in x)));
});
