import test from 'node:test';
import assert from 'node:assert/strict';
import { leseZahl, begrenze } from '../../web/js/eingabe.js';
import { zahl, euro, prozent, monat, tage } from '../../web/js/format.js';

const glatt = text => text.replace(/\s/g, ' ');

test('leseZahl', () => {
  assert.deepEqual(['12,5', ' 40 ', '1.200', '', 'abc', '-3', '1e400'].map(leseZahl), [12.5, 40, 1200, null, null, null, null]);
  assert.deepEqual(['12.5', '1.200,50', '520.000', '1.234.567', '0', '0,0', '5 %', '520000 €', '1,2,3', '12,', null, undefined, 7].map(leseZahl),
    [12.5, 1200.5, 520000, 1234567, 0, 0, 5, 520000, null, 12, null, null, 7]);
});

test('begrenze', () => {
  assert.deepEqual([begrenze(150, 0, 100), begrenze(-5, 0, 100), begrenze(40, 0, 100), begrenze(null, 0, 100), begrenze(NaN, 0, 100)], [100, 0, 40, null, null]);
});

test('Format', () => {
  assert.equal(glatt(euro(894400)), '894.400 €');
  assert.equal(glatt(euro(1705600)), '1.705.600 €');
  assert.deepEqual([zahl(NaN), euro(null), prozent(Infinity), zahl(undefined), monat('quatsch'), monat(null)], ['–', '–', '–', '–', '–', '–']);
  assert.equal(monat('2029-06'), 'Juni 2029');
  assert.deepEqual([zahl(38), zahl(33.333, 1), zahl(1234567)], ['38', '33,3', '1.234.567']);
  assert.deepEqual([glatt(prozent(14)), glatt(prozent(41.666, 1)), glatt(prozent(0))], ['14 %', '41,7 %', '0 %']);
  assert.deepEqual([tage(1), tage(4), tage(0)], ['1 Arbeitstag', '4 Arbeitstage', '0 Arbeitstage']);
});
