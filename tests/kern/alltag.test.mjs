// Funktionen für den Alltag des Inhabers: Ausfall-Test, Aufgaben, Verlauf, Unterlagen, Kalender.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { ausfall, startAufgaben, aufgabenVon, aufgabenstand, verlaufVon, haltFest, verlaufsstand, unterlagenVon, unterlagenstand, bankblatt, wochenstand, aushang } from '../../web/js/kern/alltag.js';
import { startzustand, erzeugeSpeicher, SCHLUESSEL } from '../../web/js/zustand.js';
import { leiteAb } from '../../web/js/kern/ableitung.js';

const HEUTE = '2026-12';
const lager = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, w) => { m.set(k, String(w)); }, removeItem: k => { m.delete(k); } }; };

const stamm = ladeStammFuerTests();
const v = stamm.beispiel.vertretung;

test('Ausfall-Test: Fällt der Inhaber aus, stehen im Beispiel 6 von 10 Aufgabenbereichen still', () => {
  const a = ausfall(v, 'gf');
  assert.equal(a.person.id, 'gf');
  assert.equal(a.gesamt, 10);
  assert.deepEqual(a.still.map(b => b.id), ['angebote', 'grosskunden', 'einkauf', 'personal', 'freigaben', 'reklamation']);
  assert.equal(a.weiter.length, 4);
  assert.deepEqual(a.weiter.find(w => w.bereich.id === 'projekte').uebernimmt.map(p => p.id), ['pl', 'sl']);
});

test('Ausfall-Test: Jede Person lässt sich prüfen, nicht nur der Inhaber', () => {
  const a = ausfall(v, 'bu');
  assert.deepEqual(a.still.map(b => b.id), ['lohn']);
  assert.deepEqual(a.weiter.find(w => w.bereich.id === 'rechnungen').uebernimmt.map(p => p.id), ['kl']);
  assert.equal(ausfall(v, 'pl').still.length, 0);
});

test('Ausfall-Test: Eine unbekannte Person ergibt kein Ergebnis, und die Daten bleiben unverändert', () => {
  const vorher = JSON.stringify(v);
  assert.equal(ausfall(v, 'niemand'), null);
  assert.equal(ausfall(v, undefined), null);
  ausfall(v, 'gf');
  assert.equal(JSON.stringify(v), vorher);
});

test('Aufgaben: Das Beispiel beginnt mit verteilten Maßnahmen aus dem Plan, eine davon überfällig', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  const imPlan = ['tage_30', 'tage_90', 'tage_180', 'spaeter'].flatMap(a => lage.plan[a].map(r => r.massnahme.id));
  const start = startAufgaben(stamm.beispiel, HEUTE);
  const ids = Object.keys(start);
  assert.ok(ids.length >= 4);
  for (const id of ids) {
    assert.ok(imPlan.includes(id), id);
    const person = v.personen.find(p => p.id === start[id].wer);
    assert.ok(person && !person.inhaber, id);
    assert.match(start[id].bis, /^\d{4}-(0[1-9]|1[0-2])$/);
  }
  assert.equal(ids.filter(id => start[id].bis < HEUTE).length, 1);
  assert.ok(ids.filter(id => start[id].wer === v.team_sicht).length >= 2, 'das Team sieht eigene Aufgaben');
  assert.deepEqual(aufgabenVon(z, 'beispiel', HEUTE), start);
  assert.deepEqual(aufgabenVon(z, 'eigen', HEUTE), {});
});

test('Aufgaben: Der Stand zählt verteilt, erledigt und überfällig', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  const start = startAufgaben(stamm.beispiel, HEUTE);
  const stand = aufgabenstand(lage.plan, start, [], HEUTE);
  assert.equal(stand.gesamt, 19);
  assert.equal(stand.verteilt, Object.keys(start).length);
  assert.equal(stand.ueberfaellig, 1);
  assert.equal(stand.erledigt, 0);
  const faellig = stand.zeilen.find(x => x.ueberfaellig);
  assert.equal(faellig.wer, 'bu');
  const danach = aufgabenstand(lage.plan, start, [faellig.id], HEUTE);
  assert.equal(danach.ueberfaellig, 0);
  assert.equal(danach.erledigt, 1);
  // Ohne Namen zählt eine Maßnahme nicht als verteilt; Unbekanntes wird übergangen.
  const lose = aufgabenstand(lage.plan, { i1_stellvertretung: { wer: '', bis: '2027-03' }, gibt_es_nicht: { wer: 'kl', bis: '2020-01' } }, [], HEUTE);
  assert.equal(lose.verteilt, 0);
  assert.equal(lose.ueberfaellig, 0);
});

test('Alltag im Speicher: Ein alter Stand ohne diese Felder bleibt gültig und bekommt sie leer', () => {
  const alt = startzustand(stamm);
  delete alt.alltag;
  alt.erledigt.beispiel = ['i1_stellvertretung'];
  const speicher = erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) }));
  assert.deepEqual(speicher.lies().erledigt.beispiel, ['i1_stellvertretung']);
  assert.deepEqual(speicher.lies().alltag.aufgaben, { beispiel: null, eigen: null });
  const kaputt = startzustand(stamm);
  kaputt.alltag = { aufgaben: 'x' };
  assert.deepEqual(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(kaputt) })).lies().alltag.aufgaben, { beispiel: null, eigen: null });
});

test('Alltag im Speicher: Zurücksetzen der Demo stellt die Aufgaben des Beispiels wieder her', () => {
  const speicher = erzeugeSpeicher(stamm, lager());
  speicher.aendere(z => { z.alltag.aufgaben.beispiel = { i1_stellvertretung: { wer: 'kl', bis: '2027-02' } }; z.alltag.aufgaben.eigen = { k1_ein_satz: { wer: 'pl', bis: '' } }; });
  speicher.setzeBeispielZurueck();
  assert.equal(speicher.lies().alltag.aufgaben.beispiel, null);
  assert.deepEqual(speicher.lies().alltag.aufgaben.eigen, { k1_ein_satz: { wer: 'pl', bis: '' } });
  speicher.loescheEigeneZahlen();
  assert.equal(speicher.lies().alltag.aufgaben.eigen, null);
});

test('Verlauf: Das Beispiel bringt drei frühere Stände mit, gerechnet ab heute', () => {
  const z = startzustand(stamm);
  const v0 = verlaufVon(z, 'beispiel', HEUTE);
  assert.deepEqual(v0.map(e => e.monat), ['2026-09', '2026-10', '2026-11']);
  assert.ok(v0.every(e => e.beispiel === true));
  assert.ok(v0.every((e, i) => i === 0 || e.belegt > v0[i - 1].belegt), 'der belegte Stand steigt');
  assert.deepEqual(verlaufVon(z, 'eigen', HEUTE), []);
});

test('Verlauf: Festhalten fügt den Monat an; derselbe Monat wird ersetzt, nicht verdoppelt', () => {
  const z = startzustand(stamm);
  z.alltag.verlauf = haltFest(z.alltag.verlauf, { monat: HEUTE, modus: 'beispiel', gesagt: 38, belegt: 27, offen: 1 });
  z.alltag.verlauf = haltFest(z.alltag.verlauf, { monat: HEUTE, modus: 'beispiel', gesagt: 40, belegt: 29, offen: 0 });
  z.alltag.verlauf = haltFest(z.alltag.verlauf, { monat: '2026-10', modus: 'eigen', gesagt: 50, belegt: 10, offen: 2 });
  const b = verlaufVon(z, 'beispiel', HEUTE);
  assert.deepEqual(b.map(e => e.monat), ['2026-09', '2026-10', '2026-11', '2026-12']);
  assert.deepEqual([b[3].gesagt, b[3].belegt, b[3].offen, b[3].beispiel], [40, 29, 0, false]);
  assert.deepEqual(verlaufVon(z, 'eigen', HEUTE).map(e => e.monat), ['2026-10']);
  const stand = verlaufsstand(b);
  assert.equal(stand.seit, '2026-09');
  assert.equal(stand.veraenderung, 29 - b[0].belegt);
  assert.equal(verlaufsstand([]).veraenderung, null);
  // Unbrauchbare Einträge werden nicht aufgenommen.
  assert.equal(haltFest([], { monat: 'x', modus: 'beispiel', gesagt: 1, belegt: 1, offen: 0 }).length, 0);
  assert.equal(haltFest([], { monat: HEUTE, modus: 'beispiel', gesagt: NaN, belegt: 1, offen: 0 }).length, 0);
});

test('Verlauf im Speicher: alter Stand bekommt ihn leer, Verformtes fällt heraus, Zurücksetzen löscht nur das Beispiel', () => {
  const alt = startzustand(stamm);
  delete alt.alltag.verlauf;
  assert.deepEqual(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) })).lies().alltag.verlauf, []);
  const kaputt = startzustand(stamm);
  kaputt.alltag.verlauf = [{ monat: '2026-11', modus: 'beispiel', gesagt: 30, belegt: 20, offen: 1 }, { monat: 'nie' }, 7];
  const speicher = erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(kaputt) }));
  assert.equal(speicher.lies().alltag.verlauf.length, 1);
  speicher.aendere(z => { z.alltag.verlauf = haltFest(z.alltag.verlauf, { monat: HEUTE, modus: 'eigen', gesagt: 50, belegt: 10, offen: 2 }); });
  speicher.setzeBeispielZurueck();
  assert.deepEqual(speicher.lies().alltag.verlauf.map(e => e.modus), ['eigen']);
  speicher.loescheEigeneZahlen();
  assert.deepEqual(speicher.lies().alltag.verlauf, []);
});

test('Unterlagen: Die Liste hat fünf Gruppen mit je vier Unterlagen, jede mit Namen und Grund', () => {
  const u = stamm.unterlagen;
  assert.equal(u.gruppen.length, 5);
  const alle = u.gruppen.flatMap(g => g.unterlagen);
  assert.equal(alle.length, 20);
  assert.equal(new Set(alle.map(x => x.id)).size, 20);
  for (const g of u.gruppen) assert.equal(g.unterlagen.length, 4, g.name);
  for (const x of alle) {
    assert.ok(x.name.length >= 8 && x.name.length <= 80, x.id);
    assert.ok(x.warum.length >= 15 && x.warum.length <= 110 && x.warum.endsWith('.'), x.id);
    assert.doesNotMatch(`${x.name} ${x.warum}`, /garantiert|Garantie|Due Diligence/);
  }
  assert.equal(u.beispiel_vorhanden.length, 9);
  assert.ok(u.beispiel_vorhanden.every(id => alle.some(x => x.id === id)));
});

test('Unterlagen: Der Stand zählt je Gruppe und gesamt, Unbekanntes zählt nicht', () => {
  const z = startzustand(stamm);
  assert.deepEqual(unterlagenVon(z, stamm, 'beispiel'), stamm.unterlagen.beispiel_vorhanden);
  assert.deepEqual(unterlagenVon(z, stamm, 'eigen'), []);
  const stand = unterlagenstand(stamm.unterlagen, [...unterlagenVon(z, stamm, 'beispiel'), 'gibt_es_nicht']);
  assert.equal(stand.gesamt, 20);
  assert.equal(stand.vorhanden, 9);
  assert.equal(stand.gruppen.reduce((s, g) => s + g.vorhanden, 0), 9);
  assert.equal(stand.gruppen[0].unterlagen.filter(x => x.da).length, stand.gruppen[0].vorhanden);
  assert.equal(unterlagenstand(stamm.unterlagen, []).vorhanden, 0);
});

test('Unterlagen im Speicher: leer ergänzt, Zurücksetzen stellt das Beispiel wieder her', () => {
  const alt = startzustand(stamm);
  delete alt.alltag.unterlagen;
  assert.deepEqual(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) })).lies().alltag.unterlagen, { beispiel: null, eigen: [] });
  const speicher = erzeugeSpeicher(stamm, lager());
  speicher.aendere(z => { z.alltag.unterlagen.beispiel = ['bwa']; z.alltag.unterlagen.eigen = ['bwa', 'register']; });
  speicher.setzeBeispielZurueck();
  assert.equal(speicher.lies().alltag.unterlagen.beispiel, null);
  assert.deepEqual(speicher.lies().alltag.unterlagen.eigen, ['bwa', 'register']);
  speicher.loescheEigeneZahlen();
  assert.deepEqual(speicher.lies().alltag.unterlagen.eigen, []);
});

test('Blatt für die Bank: der Stand auf einer Seite, ohne Euro und ohne Zusage', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  const b = bankblatt(stamm, z, lage);
  assert.equal(b.name, 'Beispiel GmbH');
  assert.equal(b.monat, HEUTE);
  assert.deepEqual([b.gesagt, b.belegt], [lage.ergebnis.score, lage.ergebnis.score_belegt]);
  assert.deepEqual(b.schritte.map(s => s.kurz), ['Unabhängigkeit', 'Prozesse', 'Verträge', 'Systeme', 'Positionierung']);
  assert.deepEqual([b.schritte[0].belegt, b.schritte[0].max, b.schritte[0].wirkung], [14, 35, 'Mitte']);
  assert.deepEqual(b.ausschluss.offen, ['Wissen bei einer Person']);
  assert.equal(b.ausschluss.ungeklaert, 3);
  assert.deepEqual(b.massnahmen.map(m => m.titel), ['Stellvertretung und Vollmachten regeln', 'Die fünf häufigsten Abläufe als Checkliste aufschreiben', 'Probewoche ohne den Inhaber, mit Protokoll']);
  assert.deepEqual([b.massnahmen[0].wer, b.massnahmen[1].wer, b.massnahmen[1].bis], ['', 'Projektleitung', '2027-01']);
  assert.deepEqual([b.wunschtermin, b.beginn], ['2029-06', '2027-09']);
  assert.deepEqual(b.unterlagen, { vorhanden: 9, gesamt: 20 });
  assert.deepEqual(b.verlauf, { seit: '2026-09', veraenderung: 6 });
  assert.doesNotMatch(JSON.stringify(b), /€|Euro|abschlag|preis/i);
});

test('Blatt für die Bank: Erledigtes rückt aus den nächsten Maßnahmen, eigene Zahlen tragen keinen Firmennamen', () => {
  const z = startzustand(stamm);
  z.erledigt.beispiel = ['i1_stellvertretung'];
  const lage = leiteAb(stamm, z, HEUTE);
  const b = bankblatt(stamm, z, lage);
  assert.equal(b.massnahmen[0].titel, 'Die fünf häufigsten Abläufe als Checkliste aufschreiben');
  const eigen = bankblatt(stamm, z, { ...lage, modus: 'eigen' });
  assert.equal(eigen.name, 'Ihr Unternehmen');
  assert.deepEqual(eigen.unterlagen, { vorhanden: 0, gesamt: 20 });
  assert.equal(eigen.verlauf, null);
});

test('Meine Woche: Der Plan gibt im Beispiel 16,5 Stunden pro Woche zurück', () => {
  const z = startzustand(stamm);
  const w = wochenstand(stamm, z, leiteAb(stamm, z, HEUTE));
  assert.deepEqual([w.basis, w.jetzt, w.nachPlan, w.zurueck, w.erreicht, w.proJahr], [52, 52, 35.5, 16.5, 0, 760]);
  assert.equal(w.zeilen.length, 13);
  assert.equal(w.zeilen.reduce((s, x) => s + x.stunden, 0), 16.5);
  assert.ok(w.zeilen.every((x, i) => i === 0 || x.stunden <= w.zeilen[i - 1].stunden), 'größte Entlastung zuerst');
  assert.deepEqual([w.zeilen[0].id, w.zeilen[0].stunden, w.zeilen[0].erledigt, w.zeilen[0].wer], ['i1_stellvertretung', 2, false, '']);
  const checklisten = w.zeilen.find(x => x.id === 'p1_top5_checklisten');
  assert.deepEqual([checklisten.wer, checklisten.bis], ['Projektleitung', '2027-01']);
});

test('Meine Woche: Erledigtes zählt als zurückgewonnen und stimmt mit dem Cockpit überein', () => {
  const z = startzustand(stamm);
  z.erledigt.beispiel = ['i1_stellvertretung', 't1_entscheidungsrahmen'];
  const lage = leiteAb(stamm, z, HEUTE);
  const w = wochenstand(stamm, z, lage);
  assert.deepEqual([w.jetzt, w.erreicht, w.nachPlan], [48, 4, 35.5]);
  assert.equal(w.jetzt, lage.stunden.jetzt);
  assert.equal(w.zeilen.filter(x => x.erledigt).length, 2);
});

test('Meine Woche mit eigenen Zahlen: ohne eigene Stunden nur die Entlastung, mit Stunden die ganze Rechnung', () => {
  const z = startzustand(stamm);
  const lage = { ...leiteAb(stamm, z, HEUTE), modus: 'eigen' };
  const leer = wochenstand(stamm, z, lage);
  assert.deepEqual([leer.basis, leer.jetzt, leer.nachPlan, leer.zurueck], [null, null, null, 16.5]);
  z.alltag.woche.eigen = 60;
  assert.deepEqual([wochenstand(stamm, z, lage).basis, wochenstand(stamm, z, lage).nachPlan], [60, 43.5]);
  z.alltag.woche.eigen = 8;
  assert.equal(wochenstand(stamm, z, lage).nachPlan, 0);
});

test('Meine Woche im Speicher: Unsinn wird verworfen, Löschen der eigenen Zahlen leert die Stunden', () => {
  for (const [roh, erwartet] of [[60, 60], [300, null], [0, null], ['viel', null], [37.5, 37.5]]) {
    const alt = startzustand(stamm);
    alt.alltag.woche = { eigen: roh };
    assert.equal(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) })).lies().alltag.woche.eigen, erwartet, String(roh));
  }
  const alt = startzustand(stamm);
  delete alt.alltag.woche;
  assert.deepEqual(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) })).lies().alltag.woche, { eigen: null });
  const speicher = erzeugeSpeicher(stamm, lager());
  speicher.aendere(z => { z.alltag.woche.eigen = 55; });
  speicher.loescheEigeneZahlen();
  assert.equal(speicher.lies().alltag.woche.eigen, null);
});

test('Aushang fürs Team: offene, verteilte Aufgaben nach Termin; Rolle statt Kürzel; nichts vom Verkauf', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  const stand = aufgabenstand(lage.plan, aufgabenVon(z, 'beispiel', HEUTE), lage.erledigt, HEUTE);
  const a = aushang(stand, z.beispiel.vertretung.personen);
  assert.deepEqual(a.zeilen.map(x => x.id), ['d4_kennzahlen', 'p1_top5_checklisten', 'd5_belege_digital', 'i3_probewoche']);
  assert.deepEqual(a.zeilen.map(x => x.wer), ['Buchhaltung', 'Projektleitung', 'Buchhaltung', 'Kaufmännische Leitung']);
  assert.deepEqual(a.zeilen.map(x => x.bis), ['2026-11', '2027-01', '2027-01', '2027-02']);
  assert.deepEqual([a.verteilt, a.weitere, a.ohne, a.ueberfaellig], [4, 0, 15, 1]);
  assert.deepEqual(Object.keys(a.zeilen[0]).sort(), ['bis', 'id', 'ueberfaellig', 'wer', 'was'].sort(), 'keine Punkte, keine Wirkung');
  // Kein Titel einer Maßnahme verrät den Verkauf: Der Aushang hängt im Betrieb.
  for (const m of stamm.massnahmen) assert.doesNotMatch(m.titel, /verkauf|käufer|exit|übergabe|nachfolg|lebenswerk/i, m.titel);
});

test('Aushang fürs Team: Erledigtes und Unverteiltes fehlt; höchstens sechs Zeilen', () => {
  const personen = [{ id: 'a', rolle: 'Meister' }, { id: 'b', rolle: 'Büro' }];
  const zeile = (id, wer, bis, erledigt = false) => ({ id, titel: `Aufgabe ${id}`, wer, bis, erledigt, ueberfaellig: false });
  const stand = { zeilen: [zeile('1', 'a', ''), zeile('2', 'b', '2027-03'), zeile('3', 'a', '2027-01', true), zeile('4', '', '2027-01'), zeile('5', 'weg', '2027-01'),
    zeile('6', 'a', '2027-03'), zeile('7', 'b', '2027-02'), zeile('8', 'a', '2027-05'), zeile('9', 'a', '2027-06'), zeile('10', 'b', '2027-07')] };
  const a = aushang(stand, personen);
  assert.deepEqual(a.zeilen.map(x => x.id), ['7', '2', '6', '8', '9', '10'], 'nach Termin, bei Gleichstand in der Reihenfolge des Plans, ohne Termin zuletzt');
  assert.deepEqual([a.verteilt, a.weitere, a.ohne], [7, 1, 2]);
  assert.deepEqual(aushang({ zeilen: [] }, personen), { zeilen: [], verteilt: 0, weitere: 0, ohne: 0, ueberfaellig: 0 });
});
