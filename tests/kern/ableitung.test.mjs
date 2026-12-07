import test from 'node:test';
import assert from 'node:assert/strict';
import { r1 } from '../hilfe.mjs';
import { ladeStammFuerTests } from './beispiel.mjs';
import { messwerteAusBeispiel, brilleAusBeispiel, schluesselwissen } from '../../web/js/kern/ableitung.js';
import { berechne } from '../../web/js/kern/score.js';
import { auswerten } from '../../web/js/kern/kaeuferbrille.js';

const stamm = ladeStammFuerTests();
const kopie = () => structuredClone(stamm.beispiel);

test('Startwerte aus den Werkzeugdaten', () => {
  const m = messwerteAusBeispiel(kopie());
  assert.equal(r1(m.prozess_dokumentation.wert), 33.3);
  assert.equal(m.inhaber_unabhaengigkeit.wert, 4);
  assert.equal(m.team_kompetenz.wert, 40);
  assert.equal(r1(m.wiederkehrende_umsaetze.wert), 14);
  assert.equal(r1(m.digitale_reife.wert), 41.7);
  assert.equal(r1(m.kerngebiet.wert), 45);
  assert.deepEqual([m.digitale_reife.status, m.kerngebiet.status], ['eigenangabe', 'eigenangabe']);
  assert.deepEqual(['prozess_dokumentation', 'inhaber_unabhaengigkeit', 'team_kompetenz', 'wiederkehrende_umsaetze'].map(id => m[id].status),
    ['belegt', 'belegt', 'belegt', 'belegt']);
});

test('Belegte Messwerte nennen ihr Werkzeug als Fundstelle, nur gesagte haben keinen Beleg', () => {
  const m = messwerteAusBeispiel(kopie());
  assert.match(m.prozess_dokumentation.belege[0].fundstelle, /4 von 12/);
  assert.match(m.inhaber_unabhaengigkeit.belege[0].fundstelle, /4 Arbeitstage/);
  assert.equal(m.digitale_reife.belege.length, 0);
});

test('Start: 38 gesagt, 27 belegt; 1 Treffer, 3 ungeklärt, 3 entwarnt', () => {
  const b = kopie();
  const befund = { messwerte: messwerteAusBeispiel(b), kaeuferbrille: brilleAusBeispiel(b) };
  const e = berechne(befund, stamm.formel);
  assert.deepEqual([e.score, e.score_belegt, e.luecken.length], [38, 27, 0]);
  const br = auswerten(befund, stamm.kaeuferbrille);
  assert.deepEqual([br.treffer.length, br.ungeklaert.length, br.entwarnt.length], [1, 3, 3]);
  assert.equal(br.treffer[0].id, 'wissen_bei_einer_person');
  assert.equal(schluesselwissen(b), 7);
});

test('Zweite Person in jedem Bereich hebt den Treffer auf', () => {
  const b = kopie();
  for (const bereich of b.vertretung.bereiche) if (bereich.koennen.length === 1) bereich.koennen.push(bereich.koennen[0] === 'kl' ? 'pl' : 'kl');
  assert.equal(schluesselwissen(b), 0);
  assert.equal(brilleAusBeispiel(b).wissen_bei_einer_person.zutreffend, false);
  assert.equal(messwerteAusBeispiel(b).team_kompetenz.wert, 100);
});

test('Ohne ausgewerteten Urlaubstest ist die Inhaber-Unabhängigkeit unbekannt', () => {
  const b = kopie();
  b.vertretung.urlaubstests = [{ id: 'neu', von: '2027-02-01', bis: '2027-02-12', status: 'geplant', stoerungsfreie_tage: null, protokoll: [] }];
  const m = messwerteAusBeispiel(b).inhaber_unabhaengigkeit;
  assert.deepEqual([m.wert, m.status], [null, 'unbekannt']);
});

test('Der jüngste ausgewertete Urlaubstest zählt', () => {
  const b = kopie();
  b.vertretung.urlaubstests.push({ id: 'ut2', von: '2027-01-11', bis: '2027-01-22', status: 'ausgewertet', stoerungsfreie_tage: 9, protokoll: [] });
  assert.equal(messwerteAusBeispiel(b).inhaber_unabhaengigkeit.wert, 9);
});

test('Leere Listen ergeben unbekannt statt einer Teilung durch null', () => {
  const b = kopie();
  b.ablaeufe.ablaeufe = []; b.vertretung.bereiche = []; b.marktstellung.leistungsarten = []; b.unternehmen.jahresumsatz = 0;
  const m = messwerteAusBeispiel(b);
  for (const id of ['prozess_dokumentation', 'team_kompetenz', 'wiederkehrende_umsaetze', 'digitale_reife', 'kerngebiet'])
    assert.deepEqual([m[id].wert, m[id].status], [null, 'unbekannt'], id);
});
