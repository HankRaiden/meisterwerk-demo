import test from 'node:test';
import assert from 'node:assert/strict';
import { r1 } from '../hilfe.mjs';
import { ladeStammFuerTests } from './beispiel.mjs';
import { preishebel, STANDARD as PREIS_STANDARD } from '../../web/js/kern/preishebel.js';
import { fahrplan, STANDARD as FAHRPLAN_STANDARD } from '../../web/js/kern/fahrplan.js';
import { mitErledigtem, leiteAb, messwerteAusBeispiel, brilleAusBeispiel } from '../../web/js/kern/ableitung.js';
import { berechne } from '../../web/js/kern/score.js';

const stamm = ladeStammFuerTests();
const formel = stamm.formel, katalog = stamm.massnahmen;
const zustand = (aenderung = {}) => ({
  modus: 'beispiel', sicht: 'inhaber',
  beispiel: { ...structuredClone(stamm.beispiel), wunschtermin: null },
  eigen: null, erledigt: { beispiel: [], eigen: [] },
  annahmen: { preishebel: { ...PREIS_STANDARD }, fahrplan: { ...FAHRPLAN_STANDARD } },
  ...aenderung,
});
const startErgebnis = () => berechne({ messwerte: messwerteAusBeispiel(stamm.beispiel), kaeuferbrille: brilleAusBeispiel(stamm.beispiel) }, formel);
const t1 = { id: 'wissen_bei_einer_person', name: 'Wissen bei einer Person' };
const [u1, u2, u3] = ['a', 'b', 'c'].map(id => ({ id, name: id }));

test('Preishebel am Start: 2,6 Mio. Ausgangswert, 34,4 % Abschlag', () => {
  const p = preishebel({ jahresergebnis: 520000, faktor: 5, scoreBelegt: 27, treffer: [t1], ungeklaert: [u1, u2, u3] });
  assert.deepEqual([p.ausgangswert, r1(p.strukturProzent), p.risikoProzent, r1(p.gesamtProzent)], [2600000, 21.9, 12.5, 34.4]);
  assert.deepEqual([p.abschlagEuro, p.preisUnten, p.preisOben, p.gedeckelt], [894400, 1705600, 2152800, false]);
  assert.equal(p.posten.length, 5);
  assert.deepEqual(p.posten.map(x => x.art), ['struktur', 'treffer', 'ungeklaert', 'ungeklaert', 'ungeklaert']);
  assert.deepEqual(p.posten.map(x => x.euro), [569400, 130000, 65000, 65000, 65000]);
});

test('Deckel bei 60 %', () => {
  const sieben = Array.from({ length: 7 }, (_, i) => ({ id: `t${i}`, name: `T${i}` }));
  const p = preishebel({ jahresergebnis: 100000, faktor: 4, scoreBelegt: 0, treffer: sieben, ungeklaert: [] });
  assert.deepEqual([p.gesamtProzent, p.gedeckelt, p.abschlagEuro, p.preisUnten], [60, true, 240000, 160000]);
});

test('Belegter Score 100 und keine offenen Punkte: kein Abschlag', () => {
  const p = preishebel({ jahresergebnis: 100000, faktor: 4, scoreBelegt: 100, treffer: [], ungeklaert: [] });
  assert.deepEqual([p.gesamtProzent, p.abschlagEuro, p.preisUnten, p.preisOben], [0, 0, 400000, 400000]);
});

test('Fehlende oder unsinnige Angaben ergeben null', () => {
  for (const [e, f] of [[null, 5], [520000, null], [0, 5], [-1, 5], [520000, 0], [NaN, 5], [520000, Infinity], ['520000', 5], [undefined, undefined]])
    assert.equal(preishebel({ jahresergebnis: e, faktor: f, scoreBelegt: 27, treffer: [], ungeklaert: [] }), null, `${e} × ${f}`);
});

test('Unsinnige Annahmen fallen auf den Standard zurück', () => {
  const p = preishebel({ jahresergebnis: 520000, faktor: 5, scoreBelegt: 27, treffer: [t1], ungeklaert: [u1, u2, u3] },
    { strukturMax: NaN, jeTreffer: -5, jeUngeklaert: 'viel', deckel: 400 });
  assert.equal(p.abschlagEuro, 894400);
});

test('Eigene Annahmen wirken', () => {
  const p = preishebel({ jahresergebnis: 520000, faktor: 5, scoreBelegt: 27, treffer: [t1], ungeklaert: [u1, u2, u3] },
    { strukturMax: 20, jeTreffer: 10, jeUngeklaert: 0, deckel: 60 });
  assert.equal(r1(p.gesamtProzent), 24.6);
});

test('Fahrplan: Juni 2029 von Dezember 2026', () => {
  const f = fahrplan('2029-06', '2026-12');
  assert.deepEqual([f.beginnSpaetestens, f.pufferMonate], ['2027-09', 9]);
  assert.deepEqual(f.abschnitte.map(a => [a.id, a.von, a.bis]),
    [['vorbereitung', '2027-09', '2028-03'], ['nachweis', '2028-03', '2028-06'], ['verkauf', '2028-06', '2029-06']]);
});

test('Fahrplan: Termin zu nah oder vergangen nennt fehlende Monate', () => {
  assert.equal(fahrplan('2027-06', '2026-12').pufferMonate, -15);
  assert.equal(fahrplan('2026-01', '2026-12').pufferMonate, -32);
  assert.equal(fahrplan(null, '2026-12'), null);
  assert.equal(fahrplan('kein-datum', '2026-12'), null);
  assert.equal(fahrplan('2029-13', '2026-12'), null);
  assert.equal(fahrplan('2029-06', undefined), null);
});

test('Fahrplan: eigene und unsinnige Annahmen', () => {
  assert.equal(fahrplan('2029-06', '2026-12', { verkauf: 6, nachweis: 3, vorbereitung: 6 }).beginnSpaetestens, '2028-03');
  assert.equal(fahrplan('2029-06', '2026-12', { verkauf: -4, nachweis: NaN, vorbereitung: 'x' }).beginnSpaetestens, '2027-09');
});

test('Ohne Erledigtes: belegte Punkte je Zeile wie im Rechenkern', () => {
  const e = mitErledigtem(startErgebnis(), formel, katalog, []);
  assert.deepEqual([e.score, e.score_belegt], [38, 27]);
  assert.equal(e.messgroessen.find(m => m.id === 'kerngebiet').punkte_belegt, 0);
  assert.equal(e.messgroessen.find(m => m.id === 'team_kompetenz').punkte_belegt, 6);
});

test('Eine erledigte Maßnahme: 44 gesagt, 33 belegt', () => {
  const basis = startErgebnis();
  const vorher = JSON.stringify(basis);
  const e = mitErledigtem(basis, formel, katalog, ['p1_top5_checklisten']);
  assert.deepEqual([e.score, e.score_belegt], [44, 33]);
  assert.equal(JSON.stringify(basis), vorher, 'die Basis bleibt unverändert');
});

test('Gewonnene Punkte zählen als belegt, die Eigenangabe darunter nicht', () => {
  const e = mitErledigtem(startErgebnis(), formel, katalog, ['k1_ein_satz']);   // Kerngebiet 45 → 50 %, +1 Punkt
  const k = e.messgroessen.find(m => m.id === 'kerngebiet');
  assert.deepEqual([k.wert, r1(k.punkte), r1(k.punkte_belegt), k.status], [50, 6, 1, 'eigenangabe']);
});

test('Alles erledigt: höchstens 100, belegt nie über gesagt', () => {
  const e = mitErledigtem(startErgebnis(), formel, katalog, katalog.map(x => x.id));
  assert.ok(e.score <= 100 && e.score_belegt <= e.score, `${e.score} / ${e.score_belegt}`);
  for (const m of e.messgroessen) assert.ok(m.punkte <= m.gewicht + 1e-9 && m.punkte_belegt <= m.punkte + 1e-9 && m.fehlende_punkte >= -1e-9, m.id);
});

test('Unbekannte Kennungen und Maßnahmen zu Lücken werden übergangen', () => {
  const leer = berechne({ messwerte: {} }, formel);
  const e = mitErledigtem(leer, formel, katalog, ['p1_top5_checklisten', 'gibt_es_nicht']);
  assert.deepEqual([e.score, e.score_belegt], [0, 0]);
});

test('leiteAb am Start', () => {
  const l = leiteAb(stamm, zustand(), '2026-12');
  assert.deepEqual([l.ergebnis.score, l.ergebnis.score_belegt, l.preis.abschlagEuro, l.stunden.basis, l.stunden.jetzt], [38, 27, 894400, 52, 52]);
  assert.deepEqual(l.schritte.map(s => s.gewicht), [35, 25, 15, 15, 10]);
  assert.deepEqual(l.schritte.map(s => r1(s.punkte)), [14, 8.3, 4.2, 6.3, 5]);
  assert.deepEqual(l.schritte.map(s => r1(s.punkte_belegt)), [14, 8.3, 4.2, 0, 0]);
  assert.deepEqual([l.brille.treffer.length, l.brille.ungeklaert.length], [1, 3]);
  assert.deepEqual([l.fahrplan.beginnSpaetestens, l.fahrplan.pufferMonate], ['2027-09', 9]);   // 30 Monate ab Dezember 2026
  assert.equal(l.modus, 'beispiel');
});

test('leiteAb nach p1: Abschlag sinkt auf 847.600 Euro, Plan behält p1, Stunden sinken', () => {
  const l = leiteAb(stamm, zustand({ erledigt: { beispiel: ['p1_top5_checklisten'], eigen: [] } }), '2026-12');
  assert.deepEqual([l.ergebnis.score, l.ergebnis.score_belegt, l.preis.abschlagEuro], [44, 33, 847600]);
  assert.ok(l.plan.tage_30.some(x => x.massnahme.id === 'p1_top5_checklisten'));
  assert.equal(l.ergebnisBasis.score, 38);
  assert.equal(l.stunden.jetzt, 51);
});

test('Alles erledigt: Stunden nie unter 0, Abschlag nie negativ', () => {
  const z = zustand({ erledigt: { beispiel: katalog.map(x => x.id), eigen: [] } });
  z.beispiel.unternehmen.inhaber_stunden = 10;
  const l = leiteAb(stamm, z, '2026-12');
  assert.equal(l.stunden.jetzt, 0);
  assert.ok(l.preis.abschlagEuro >= 0 && l.preis.preisUnten <= l.preis.preisOben);
});

test('Eigene Zahlen: alles Eigenangabe, belegt 0, keine Stunden, Preishebel bittet um Angaben', () => {
  const eigen = { messwerte: { prozess_dokumentation: 50, inhaber_unabhaengigkeit: 5, team_kompetenz: 12.5, wiederkehrende_umsaetze: null },
    kaeuferbrille: { klumpenrisiko_kunde: true, abschluesse_unsauber: false }, wunschtermin: null, jahresergebnis: null, faktor: null };
  const l = leiteAb(stamm, zustand({ modus: 'eigen', eigen }), '2026-12');
  assert.deepEqual([l.ergebnis.score, l.ergebnis.score_belegt, l.stunden, l.preis, l.fahrplan], [24, 0, null, null, null]);
  assert.deepEqual(l.ergebnis.luecken, ['wiederkehrende_umsaetze', 'digitale_reife', 'kerngebiet']);
  assert.deepEqual([l.brille.treffer.length, l.brille.entwarnt.length, l.brille.ungeklaert.length], [1, 1, 5]);
  assert.equal(l.modus, 'eigen');
});

test('Eigene Zahlen mit Ergebnis und Faktor: Preishebel rechnet', () => {
  const eigen = { messwerte: { prozess_dokumentation: 50 }, kaeuferbrille: {}, wunschtermin: '2029-06', jahresergebnis: 300000, faktor: 4 };
  const l = leiteAb(stamm, zustand({ modus: 'eigen', eigen }), '2026-12');
  assert.equal(l.preis.ausgangswert, 1200000);
  assert.equal(l.fahrplan.pufferMonate, 9);
});

test('Team- und Käufer-Sicht rechnen immer mit dem Beispiel', () => {
  const eigen = { messwerte: { prozess_dokumentation: 50 }, kaeuferbrille: {}, wunschtermin: null, jahresergebnis: null, faktor: null };
  for (const sicht of ['team', 'kaeufer']) {
    const l = leiteAb(stamm, zustand({ modus: 'eigen', eigen, sicht }), '2026-12');
    assert.deepEqual([l.ergebnis.score, l.modus], [38, 'beispiel'], sicht);
  }
});

test('Modus eigen ohne eigene Zahlen fällt auf das Beispiel zurück', () => {
  assert.equal(leiteAb(stamm, zustand({ modus: 'eigen', eigen: null }), '2026-12').ergebnis.score, 38);
});

test('Beispiel: ohne Angabe gilt der Termin des Szenarios, ein geleertes Feld heißt kein Termin', () => {
  const z = zustand();
  assert.equal(leiteAb(stamm, z, '2026-12').wunschtermin, '2029-06');
  z.beispiel.wunschtermin = '';
  const lage = leiteAb(stamm, z, '2026-12');
  assert.deepEqual([lage.wunschtermin, lage.fahrplan], [null, null]);
  z.beispiel.wunschtermin = '2028-01';
  assert.equal(leiteAb(stamm, z, '2026-12').wunschtermin, '2028-01');
});
