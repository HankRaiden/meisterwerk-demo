import test from 'node:test';
import assert from 'node:assert/strict';
import { json } from '../hilfe.mjs';

const b = name => json(`web/daten/beispiel/${name}.json`);
const unternehmen = b('unternehmen'), vertretung = b('vertretung'), ablaeufe = b('ablaeufe'), vertraege = b('vertraege');
const kennzahlen = b('kennzahlen'), marktstellung = b('marktstellung'), brille = b('kaeuferbrille');
const summe = (liste, feld) => liste.reduce((s, x) => s + x[feld], 0);

test('Unternehmen: erfunden, mit den Annahmen des Szenarios', () => {
  assert.deepEqual([unternehmen.name, unternehmen.mitarbeitende, unternehmen.jahresumsatz, unternehmen.jahresergebnis, unternehmen.faktor,
    unternehmen.inhaber_stunden, unternehmen.wunschtermin_monate], ['Beispiel GmbH', 45, 6200000, 520000, 5, 52, 30]);
  assert.deepEqual(unternehmen.status, { digitale_reife: 'eigenangabe', kerngebiet: 'eigenangabe' });
});

test('Mengen', () => {
  const a = ablaeufe.ablaeufe;
  assert.deepEqual([a.length, a.filter(x => x.stand === 'aufgeschrieben').length, a.filter(x => x.im_system === 'ja').length], [12, 4, 5]);
  const inhaber = new Set(vertretung.personen.filter(p => p.inhaber).map(p => p.id));
  assert.equal(inhaber.size, 1);
  const be = vertretung.bereiche;
  assert.equal(be.length, 10);
  assert.equal(be.filter(x => x.koennen.some(id => !inhaber.has(id))).length, 4);
  assert.equal(be.filter(x => x.koennen.length === 1).length, 7);
  assert.equal(be.filter(x => x.koennen.length === 1 && inhaber.has(x.koennen[0])).length, 6);
  const tests = vertretung.urlaubstests.filter(t => t.status === 'ausgewertet');
  assert.deepEqual([tests.length, tests[0].stoerungsfreie_tage], [1, 4]);
});

test('Jeder Verweis zeigt auf etwas Vorhandenes', () => {
  const personen = new Set(vertretung.personen.map(p => p.id));
  for (const x of vertretung.bereiche) for (const id of x.koennen) assert.ok(personen.has(id), `${x.id}: ${id}`);
  const kuerzel = new Set(vertretung.personen.map(p => p.kuerzel));
  for (const a of ablaeufe.ablaeufe) assert.ok(kuerzel.has(a.zustaendig), `${a.id}: ${a.zustaendig}`);
  const diktatZiel = ablaeufe.ablaeufe.find(a => a.id === ablaeufe.diktat.ablauf_id);
  assert.equal(diktatZiel.stand, 'offen');
  assert.ok(ablaeufe.diktat.gesprochen.length > 80 && ablaeufe.diktat.checkliste.schritte.length >= 4);
  const kunden = new Set(vertraege.kunden.map(k => k.name));
  for (const v of [...vertraege.vertraege, ...vertraege.vorschlaege]) assert.ok(kunden.has(v.kunde), v.kunde);
  const mitVertrag = new Set(vertraege.vertraege.map(v => v.kunde));
  for (const v of vertraege.vorschlaege) assert.equal(mitVertrag.has(v.kunde), false, v.kunde);
});

test('Aufgeschriebene Abläufe haben Auslöser, Schritte und Ergebnis', () => {
  for (const a of ablaeufe.ablaeufe.filter(x => x.stand === 'aufgeschrieben'))
    assert.ok(a.ausloeser && a.ergebnis && a.schritte.length >= 3, a.id);
});

test('Summen stimmen', () => {
  assert.equal(summe(vertraege.vertraege, 'jahreswert'), 868000);
  assert.equal(summe(marktstellung.leistungsarten, 'umsatz'), 6200000);
  assert.equal(summe(marktstellung.leistungsarten.filter(l => l.kern), 'umsatz'), 2790000);
  assert.equal(summe(vertraege.kunden, 'jahresumsatz') + vertraege.uebrige_umsatz, 6200000);
  const groesster = Math.max(...vertraege.kunden.map(k => k.jahresumsatz));
  assert.equal(groesster / unternehmen.jahresumsatz, 0.24);
  assert.equal(kennzahlen.umsatz.reduce((s, x) => s + x, 0), 6200000);
  for (const reihe of ['umsatz', 'auftragseingang', 'offene_rechnungen', 'auslastung']) assert.equal(kennzahlen[reihe].length, 12, reihe);
  assert.equal(kennzahlen.monate.length, 12);
});

test('Kunden heißen Kunde A, Kunde B …; keine Personennamen', () => {
  for (const k of vertraege.kunden) assert.match(k.name, /^Kunde [A-Z]$/);
  for (const p of vertretung.personen) assert.match(p.kuerzel, /^[A-Z]{2}$/);
});

test('Vertretung und Abläufe sind frei von Wörtern, die die Team-Sicht nicht zeigen darf', () => {
  const fund = JSON.stringify([vertretung, ablaeufe]).match(/verkauf|käufer|exit|preis|übergabe/i);
  assert.equal(fund, null, fund && fund[0]);
});

test('Käuferbrille des Beispiels: sechs feste Punkte, der siebte wird abgeleitet', () => {
  assert.deepEqual(Object.keys(brille).sort(), ['abschluesse_unsauber', 'betriebsstaette_ungeklaert', 'klumpenrisiko_kunde',
    'offene_rechtsstreite', 'privat_betrieblich_vermischt', 'zulassung_an_einer_person']);
  assert.equal(Object.values(brille).filter(p => p.zutreffend === null).length, 3);
  assert.equal(Object.values(brille).filter(p => p.zutreffend === false).length, 3);
});

test('Jeder Ablauf nennt seine Handarbeit pro Woche; was digital läuft, hat keine', () => {
  for (const a of ablaeufe.ablaeufe) {
    assert.ok(Number.isFinite(a.handarbeit_std) && a.handarbeit_std >= 0 && a.handarbeit_std <= 40, `${a.id}: ${a.handarbeit_std}`);
    // Was digital läuft, hat keine Schreibarbeit von Hand; alles andere hat welche, sonst stünde „von Hand“ ohne Zahl da.
    assert.equal(a.handarbeit_std === 0, a.im_system === 'ja', a.id);
  }
  assert.equal(summe(ablaeufe.ablaeufe, 'handarbeit_std'), 45);
});
