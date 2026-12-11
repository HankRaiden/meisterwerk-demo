import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { WEB } from '../hilfe.mjs';
import { ladeStamm, startzustand, erzeugeSpeicher, SCHLUESSEL } from '../../web/js/zustand.js';
import { SCHLUESSEL as SCHEMA, ZUSTAND, merkeSchema } from '../../web/js/farbschema.js';

// Spielt fetch für Dateien unter web/.
const holen = async pfad => {
  try { const text = await readFile(join(WEB, pfad), 'utf8'); return { ok: true, json: async () => JSON.parse(text) }; }
  catch { return { ok: false, status: 404, json: async () => { throw new Error('fehlt'); } }; }
};
const stamm = await ladeStamm(holen);

function ablageMit(inhalt) {
  const speicher = new Map(inhalt === undefined ? [] : [[SCHLUESSEL, inhalt]]);
  return { getItem: k => (speicher.has(k) ? speicher.get(k) : null), setItem: (k, v) => { speicher.set(k, String(v)); }, removeItem: k => { speicher.delete(k); }, speicher };
}

test('ladeStamm liefert Stammdaten und Beispiel', () => {
  assert.deepEqual(Object.keys(stamm).sort(), ['beispiel', 'formel', 'kaeuferbrille', 'massnahmen', 'pakete', 'schritte', 'tour', 'tour-nutzen', 'unterlagen', 'werk', 'woerter']);
  assert.deepEqual(Object.keys(stamm.beispiel).sort(), ['ablaeufe', 'kaeuferbrille', 'kennzahlen', 'marktstellung', 'unternehmen', 'vertraege', 'vertretung']);
});

test('ladeStamm meldet eine fehlende Datei mit Namen', async () => {
  await assert.rejects(ladeStamm(async pfad => (pfad.includes('formel') ? { ok: false, status: 404 } : holen(pfad))), /formel\.json/);
});

test('Startzustand: Beispiel, Inhaber-Sicht, nichts erledigt', () => {
  const z = startzustand(stamm);
  assert.deepEqual([z.version, z.modus, z.sicht, z.schema, z.eigen, z.wasWaereWenn], [1, 'beispiel', 'inhaber', 'auto', null, null]);
  assert.deepEqual(z.erledigt, { beispiel: [], eigen: [] });
  assert.deepEqual(z.tour, { gesehen: false, schritt: null });
  assert.equal(z.beispiel.wunschtermin, null);
  z.beispiel.vertretung.bereiche[0].koennen.push('kl');
  assert.equal(stamm.beispiel.vertretung.bereiche[0].koennen.length, 1, 'der Stamm bleibt unberührt');
});

test('Änderung wird gespeichert und gemeldet', () => {
  const ablage = ablageMit();
  const s = erzeugeSpeicher(stamm, ablage);
  let rufe = 0;
  const abmelden = s.abonniere(() => { rufe++; });
  s.aendere(z => { z.sicht = 'team'; });
  assert.equal(rufe, 1);
  assert.equal(erzeugeSpeicher(stamm, ablage).lies().sicht, 'team');
  abmelden();
  s.aendere(z => { z.sicht = 'inhaber'; });
  assert.equal(rufe, 1);
});

test('Gesperrte Ablage: Start mit Beispiel, Änderungen gelten im Lauf', () => {
  const gesperrt = { getItem() { throw new Error('zu'); }, setItem() { throw new Error('zu'); }, removeItem() { throw new Error('zu'); } };
  const s = erzeugeSpeicher(stamm, gesperrt);
  assert.equal(s.lies().modus, 'beispiel');
  s.aendere(z => { z.sicht = 'kaeufer'; });
  assert.equal(s.lies().sicht, 'kaeufer');
  s.setzeBeispielZurueck();
  assert.equal(s.lies().sicht, 'inhaber');
});

test('Ganz ohne Ablage läuft der Speicher im Arbeitsspeicher', () => {
  const s = erzeugeSpeicher(stamm, undefined);
  s.aendere(z => { z.schema = 'dunkel'; });
  assert.equal(s.lies().schema, 'dunkel');
});

test('Beschädigter oder alter Stand wird verworfen', () => {
  const gut = startzustand(stamm);
  const faelle = ['{kaputt', '"text"', 'null', '[]', JSON.stringify({ version: 0 }), JSON.stringify({ ...gut, sicht: 'chef' }),
    JSON.stringify({ ...gut, modus: 'x' }), JSON.stringify({ ...gut, schema: 'bunt' }), JSON.stringify({ ...gut, beispiel: { vertretung: {} } }),
    JSON.stringify({ ...gut, erledigt: 'alles' }), JSON.stringify({ ...gut, modus: 'eigen', eigen: null })];
  for (const inhalt of faelle) assert.deepEqual(erzeugeSpeicher(stamm, ablageMit(inhalt)).lies(), gut, inhalt.slice(0, 40));
});

test('Ein gültiger gespeicherter Stand wird übernommen', () => {
  const z = startzustand(stamm);
  z.erledigt.beispiel.push('p1_top5_checklisten'); z.schema = 'dunkel';
  const s = erzeugeSpeicher(stamm, ablageMit(JSON.stringify(z)));
  assert.deepEqual([s.lies().erledigt.beispiel, s.lies().schema], [['p1_top5_checklisten'], 'dunkel']);
});

test('Zurücksetzen leert das Beispiel, nicht die eigenen Zahlen; Löschen umgekehrt', () => {
  const s = erzeugeSpeicher(stamm, ablageMit());
  const eigen = { messwerte: { prozess_dokumentation: 50 }, kaeuferbrille: {}, wunschtermin: null, jahresergebnis: null, faktor: null };
  s.aendere(z => {
    z.eigen = eigen; z.modus = 'eigen'; z.erledigt.beispiel.push('p1_top5_checklisten'); z.erledigt.eigen.push('i1_stellvertretung');
    z.beispiel.vertretung.bereiche[0].koennen.push('kl'); z.schema = 'dunkel'; z.annahmen.preishebel.deckel = 10; z.wasWaereWenn = { kerngebiet: 70 };
  });
  s.setzeBeispielZurueck();
  let z = s.lies();
  assert.deepEqual([z.erledigt.beispiel, z.beispiel.vertretung.bereiche[0].koennen.length, z.annahmen.preishebel.deckel, z.wasWaereWenn], [[], 1, 60, null]);
  assert.deepEqual([z.eigen, z.modus, z.erledigt.eigen, z.schema], [eigen, 'eigen', ['i1_stellvertretung'], 'dunkel']);
  s.aendere(x => { x.erledigt.beispiel.push('p1_top5_checklisten'); });
  s.loescheEigeneZahlen();
  z = s.lies();
  assert.deepEqual([z.eigen, z.modus, z.erledigt.eigen, z.erledigt.beispiel], [null, 'beispiel', [], ['p1_top5_checklisten']]);
});

test('Ein Fehler in einem Abonnenten hält die anderen nicht auf', () => {
  const s = erzeugeSpeicher(stamm, ablageMit());
  let zweiter = 0;
  s.abonniere(() => { throw new Error('kaputt'); });
  s.abonniere(() => { zweiter++; });
  s.aendere(z => { z.sicht = 'team'; });
  assert.equal(zweiter, 1);
});

test('Die erstellte Mappe gehört zum Beispiel und verschwindet beim Zurücksetzen', () => {
  const ablage = new Map(); const lager = { getItem: k => (ablage.has(k) ? ablage.get(k) : null), setItem: (k, v) => ablage.set(k, v) };
  const speicher = erzeugeSpeicher(stamm, lager);
  assert.equal(speicher.lies().mappeErstellt, false);
  speicher.aendere(z => { z.mappeErstellt = true; });
  assert.equal(erzeugeSpeicher(stamm, lager).lies().mappeErstellt, true);
  speicher.setzeBeispielZurueck();
  assert.equal(speicher.lies().mappeErstellt, false);
});

test('Löschen entfernt auch den Entwurf der eigenen Zahlen', () => {
  const speicher = erzeugeSpeicher(stamm, { getItem: () => null, setItem: () => {} });
  assert.equal(speicher.lies().entwurf, null);
  speicher.aendere(z => { z.entwurf = { blatt: 2, messwerte: { prozess_dokumentation: 50 } }; });
  speicher.loescheEigeneZahlen();
  assert.equal(speicher.lies().entwurf, null);
});

test('Ohne gespeicherten Stand gilt das Farbschema von der Landingpage', () => {
  const mit = wahl => { const a = ablageMit(undefined); if (wahl !== undefined) a.speicher.set(SCHEMA, wahl); return erzeugeSpeicher(stamm, a).lies().schema; };
  assert.equal(mit(undefined), 'auto');
  assert.equal(mit('dunkel'), 'dunkel');
  assert.equal(mit('hell'), 'hell');
  assert.equal(mit('bunt'), 'auto', 'Unbekanntes zählt nicht');
});

test('Ein gespeicherter Stand geht der Wahl von der Landingpage vor', () => {
  const a = ablageMit(JSON.stringify({ ...startzustand(stamm), schema: 'hell' }));
  a.speicher.set(SCHEMA, 'dunkel');
  assert.equal(erzeugeSpeicher(stamm, a).lies().schema, 'hell');
});

test('Die Landingpage merkt die Wahl und trägt sie in einen vorhandenen Stand ein', () => {
  assert.equal(ZUSTAND, SCHLUESSEL, 'derselbe Schlüssel wie in der Demo');
  const leer = ablageMit(undefined);
  merkeSchema(leer, 'dunkel');
  assert.equal(leer.speicher.get(SCHEMA), 'dunkel');
  assert.equal(leer.speicher.has(SCHLUESSEL), false, 'kein halber Stand');
  const voll = ablageMit(JSON.stringify(startzustand(stamm)));
  merkeSchema(voll, 'dunkel');
  assert.equal(erzeugeSpeicher(stamm, voll).lies().schema, 'dunkel');
  assert.equal(erzeugeSpeicher(stamm, voll).lies().tour.gesehen, false, 'der Rest bleibt');
  const kaputt = ablageMit('{nicht lesbar');
  merkeSchema(kaputt, 'hell');
  assert.equal(kaputt.speicher.get(SCHEMA), 'hell');
  assert.doesNotThrow(() => merkeSchema(null, 'hell'));
  assert.doesNotThrow(() => merkeSchema({ getItem() { throw new Error('gesperrt'); }, setItem() { throw new Error('gesperrt'); } }, 'hell'));
});
