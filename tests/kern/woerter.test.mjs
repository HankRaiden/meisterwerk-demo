// „Was heißt das?“: die Wörter der Demo, je in einem Satz erklärt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { sucheWoerter } from '../../web/js/kern/woerter.js';
import { erlaubt } from '../../web/js/sichten.js';

const stamm = ladeStammFuerTests();
const woerter = stamm.woerter.woerter;

test('Wörter: 16 bis 22 Einträge, jeder mit einem kurzen Satz und einem Ort in der Demo', () => {
  assert.ok(woerter.length >= 16 && woerter.length <= 22, String(woerter.length));
  assert.equal(new Set(woerter.map(w => w.id)).size, woerter.length);
  assert.equal(new Set(woerter.map(w => w.wort)).size, woerter.length);
  for (const w of woerter) {
    assert.match(w.id, /^[a-z_]+$/, w.id);
    assert.ok(w.wort.length >= 4 && w.wort.length <= 40, w.wort);
    assert.ok(w.satz.length >= 30 && w.satz.length <= 170 && /[.]$/.test(w.satz), `${w.wort}: ${w.satz.length} Zeichen`);
    assert.ok(w.satz.split(/[.!?]\s/).length <= 2, `${w.wort}: höchstens zwei Sätze`);
    assert.ok(erlaubt('inhaber', w.route), `${w.wort}: ${w.route}`);
    assert.ok(w.ort.length >= 4 && w.ort.length <= 30, w.wort);
    assert.doesNotMatch(w.satz, /garantiert|Garantie|sicher(lich)? mehr|€/);
  }
  for (const pflicht of ['Exit-Score', 'Belegt', 'Nur gesagt', 'Ausschlussgrund', 'Abschlag', 'Faktor', 'Due Diligence', 'Meisterwerk-Formel']) {
    assert.ok(woerter.some(w => w.wort === pflicht), pflicht);
  }
});

test('Wörter suchen: nach dem Alphabet, ohne Rücksicht auf Groß und Klein, auch im Satz', () => {
  const alle = sucheWoerter(woerter, '');
  assert.equal(alle.length, woerter.length);
  assert.deepEqual(alle.map(w => w.wort), [...alle.map(w => w.wort)].sort((a, b) => a.localeCompare(b, 'de')));
  assert.deepEqual(sucheWoerter(woerter, '  ABSCHLAG ').map(w => w.wort).slice(0, 1), ['Abschlag']);
  assert.ok(sucheWoerter(woerter, 'käufer').length >= 3);
  assert.deepEqual(sucheWoerter(woerter, 'kaeufer').map(w => w.id), sucheWoerter(woerter, 'käufer').map(w => w.id), 'ae findet ä');
  assert.ok(sucheWoerter(woerter, 'nachweis').some(w => w.wort === 'Belegt'), 'findet auch im Satz');
  assert.equal(sucheWoerter(woerter, 'Abschlag')[0].wort, 'Abschlag', 'Treffer im Wort stehen vor Treffern im Satz');
  assert.deepEqual(sucheWoerter(woerter, 'xyzq'), []);
});
