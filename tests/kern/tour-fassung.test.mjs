// Welche Fassung der Demo-Tour läuft: der Standard, oder zum Vergleich die
// Fassung aus der Adresse (?tour=1 oder ?tour=2). Gemerkt wird nichts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOUR_STANDARD, tourFassung } from '../../web/js/tour-fassung.js';

test('Ohne Angabe gilt der Standard, und der ist Fassung 1 oder 2', () => {
  assert.ok([1, 2].includes(TOUR_STANDARD));
  assert.equal(tourFassung(''), TOUR_STANDARD);
  assert.equal(tourFassung('?von=bank'), TOUR_STANDARD);
});

test('?tour=1 und ?tour=2 wählen die Fassung, auch neben anderen Angaben', () => {
  assert.equal(tourFassung('?tour=1'), 1);
  assert.equal(tourFassung('?tour=2'), 2);
  assert.equal(tourFassung('?von=bank&tour=1'), 1);
});

test('Unbekannte Werte führen zum Standard', () => {
  for (const suche of ['?tour=3', '?tour=', '?tour=zwei', '?tour=1x', '?tour=01']) assert.equal(tourFassung(suche), TOUR_STANDARD, suche);
});
