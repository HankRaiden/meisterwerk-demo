// Übergabemappe: sieben Abschnitte, und in der Mappe steht nur, was belegt ist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { startzustand } from '../../web/js/zustand.js';
import { leiteAb, belegText } from '../../web/js/kern/ableitung.js';
import { mappe } from '../../web/js/kern/mappe.js';

const stamm = ladeStammFuerTests();
const HEUTE = '2026-12';
const mit = aendere => { const z = startzustand(stamm); aendere(z); return z; };
const baue = z => mappe(stamm, z, leiteAb(stamm, z, HEUTE));
const text = abschnitt => JSON.stringify(abschnitt.zeilen);

test('Start: 4 von 7 Abschnitten belegt', () => {
  const m = baue(startzustand(stamm));
  assert.deepEqual([m.belegtAnzahl, m.gesamt], [4, 7]);
  assert.deepEqual(m.abschnitte.map(a => a.id), ['unternehmen', 'schritte', 'ablaeufe', 'vertretung', 'vertraege', 'kennzahlen', 'offene_punkte']);
  assert.deepEqual(m.abschnitte.filter(a => !a.belegt).map(a => a.id), ['schritte', 'kennzahlen', 'offene_punkte']);
  assert.ok(m.abschnitte.every(a => a.titel && a.zeilen.length > 0));
});

test('Die Mappe enthält nur Belegtes', () => {
  const m = baue(startzustand(stamm));
  const schritte = m.abschnitte.find(a => a.id === 'schritte');
  assert.equal(schritte.zeilen.length, 6);
  const offen = schritte.zeilen.filter(z => z.offen);
  assert.deepEqual(offen.map(z => z.name), ['Abläufe im System', 'Umsatz im Kerngebiet']);
  for (const zeile of offen) { assert.equal(zeile.wert, 'noch nicht belegt'); assert.equal(zeile.beleg, ''); }
  assert.doesNotMatch(text(schritte), /41,7|45\s%/);
  const belegt = schritte.zeilen.find(z => z.name === 'Abläufe aufgeschrieben');
  assert.match(belegt.wert, /33,3/);
  assert.match(belegt.beleg, /4 von 12 Abläufen/);
  // Das Handbuch nennt nur aufgeschriebene Abläufe.
  const handbuch = m.abschnitte.find(a => a.id === 'ablaeufe');
  assert.equal(handbuch.zeilen.filter(z => !z.offen).length, 4);
  assert.match(text(handbuch), /8 weitere Abläufe sind noch nicht aufgeschrieben/);
  // Kennzahlen ohne Beleg erscheinen nicht als Zahlen.
  assert.doesNotMatch(text(m.abschnitte.find(a => a.id === 'kennzahlen')), /495\.000|83\s%/);
});

test('Offene Punkte stehen ehrlich in der Mappe', () => {
  const offen = baue(startzustand(stamm)).abschnitte.find(a => a.id === 'offene_punkte');
  assert.equal(offen.zeilen.length, 4);
  assert.deepEqual(offen.zeilen.map(z => z.wert), ['trifft zu', 'ungeklärt', 'ungeklärt', 'ungeklärt']);
  const sauber = baue(mit(z => {
    for (const b of z.beispiel.vertretung.bereiche) if (b.koennen.length === 1) b.koennen.push('kl');
    for (const id of Object.keys(z.beispiel.kaeuferbrille)) z.beispiel.kaeuferbrille[id] = { zutreffend: false, status: 'eigenangabe', belege: [], notiz: '' };
  })).abschnitte.find(a => a.id === 'offene_punkte');
  assert.equal(sauber.belegt, true);
  assert.match(text(sauber), /Kein Ausschlussgrund trifft zu/);
});

test('Belegt-Regeln je Abschnitt', () => {
  const belegt = (z, id) => baue(z).abschnitte.find(a => a.id === id).belegt;
  assert.equal(belegt(mit(z => { for (const a of z.beispiel.ablaeufe.ablaeufe) a.stand = 'offen'; }), 'ablaeufe'), false);
  assert.equal(belegt(mit(z => { z.beispiel.vertretung.urlaubstests = []; }), 'vertretung'), false);
  assert.equal(belegt(mit(z => { z.beispiel.vertraege.vertraege = []; }), 'vertraege'), false);
  const alles = mit(z => { z.beispiel.unternehmen.status = {}; });
  assert.equal(belegt(alles, 'kennzahlen'), true);
  assert.equal(belegt(alles, 'schritte'), true);
  assert.match(text(baue(alles).abschnitte.find(a => a.id === 'kennzahlen')), /495\.000/);
});

test('Die Mappe zeigt immer das Beispielunternehmen', () => {
  const eigen = mit(z => {
    z.modus = 'eigen';
    z.eigen = { messwerte: { prozess_dokumentation: 90 }, kaeuferbrille: {}, wunschtermin: null, jahresergebnis: null, faktor: null };
  });
  assert.deepEqual(baue(eigen), baue(startzustand(stamm)));
});

test('Leere Daten ergeben keine kaputten Zeilen', () => {
  const m = baue(mit(z => { z.beispiel.vertraege.vertraege = []; z.beispiel.vertretung.urlaubstests = []; for (const a of z.beispiel.ablaeufe.ablaeufe) a.stand = 'offen'; }));
  assert.doesNotMatch(JSON.stringify(m), /null|undefined|NaN/);
  assert.ok(m.abschnitte.every(a => a.zeilen.length > 0));
});

test('Nach einer erledigten Maßnahme widersprechen sich Wert und Beleg nicht', () => {
  const stamm = ladeStammFuerTests();
  const zustand = startzustand(stamm);
  zustand.erledigt.beispiel = ['i1_stellvertretung'];
  const lage = leiteAb(stamm, zustand, '2026-12');
  const zeile = lage.ergebnis.messgroessen.find(m => m.id === 'inhaber_unabhaengigkeit');
  assert.deepEqual([zeile.wert_basis, zeile.wert], [4, 7]);
  assert.deepEqual(zeile.erledigt, ['Stellvertretung und Vollmachten regeln']);
  assert.equal(belegText(zeile), 'Urlaubstest: 4 Arbeitstage ohne Störung · dazu erledigt: Stellvertretung und Vollmachten regeln');
  const eintrag = mappe(stamm, zustand, lage).abschnitte.find(a => a.id === 'schritte').zeilen.find(z => z.name === 'Abwesenheit ohne Störung');
  assert.equal(eintrag.wert, '7 Arbeitstage');
  assert.match(eintrag.beleg, /4 Arbeitstage ohne Störung · dazu erledigt: Stellvertretung und Vollmachten regeln/);
  // Ohne erledigte Maßnahme bleibt der Beleg, wie er war.
  const ohne = leiteAb(stamm, startzustand(stamm), '2026-12').ergebnis.messgroessen.find(m => m.id === 'inhaber_unabhaengigkeit');
  assert.deepEqual(ohne.erledigt, []);
  assert.equal(belegText(ohne), 'Urlaubstest: 4 Arbeitstage ohne Störung');
});
