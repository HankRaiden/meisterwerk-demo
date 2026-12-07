// Stand sichern und laden: Der Inhaber nimmt seine Eingaben als Datei mit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { packeStand, leseStand, inhaltVon, dateiname } from '../../web/js/kern/sicherung.js';
import { startzustand, erzeugeSpeicher, SCHLUESSEL } from '../../web/js/zustand.js';

const stamm = ladeStammFuerTests();
const lager = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, w) => { m.set(k, String(w)); }, removeItem: k => { m.delete(k); } }; };
const EIGEN = { messwerte: { prozess_dokumentation: 50 }, kaeuferbrille: {}, wunschtermin: '2029-06', jahresergebnis: 300000, faktor: 4 };

function gefuellt() {
  const z = startzustand(stamm);
  z.modus = 'eigen'; z.eigen = EIGEN;
  z.erledigt.eigen = ['i1_stellvertretung']; z.erledigt.beispiel = ['p1_top5_checklisten', 'k1_ein_satz'];
  z.alltag.aufgaben.eigen = { i3_probewoche: { wer: 'kl', bis: '2027-02' } };
  z.alltag.verlauf = [{ monat: '2026-12', modus: 'eigen', gesagt: 20, belegt: 0, offen: 0 }];
  z.alltag.unterlagen.eigen = ['bwa', 'register'];
  z.alltag.woche.eigen = 55;
  return z;
}

test('Sicherung: Die Datei nennt Art, Fassung und Tag und enthält den ganzen Stand', () => {
  const z = gefuellt();
  const paket = packeStand(z, '2026-12-07');
  assert.deepEqual([paket.art, paket.fassung, paket.erstellt], ['meisterwerk-stand', 1, '2026-12-07']);
  assert.deepEqual(paket.zustand, z);
  assert.equal(dateiname('2026-12-07'), 'meisterwerk-stand-2026-12-07.json');
  const gelesen = leseStand(JSON.stringify(paket));
  assert.equal(gelesen.ok, true);
  assert.equal(gelesen.erstellt, '2026-12-07');
  assert.deepEqual(gelesen.zustand, z);
});

test('Sicherung: Was in der Datei steckt, lässt sich in einem Satz sagen', () => {
  assert.deepEqual(inhaltVon(gefuellt()), { eigeneZahlen: true, erledigt: 3, aufgaben: 1, staende: 1, unterlagen: 2 });
  assert.deepEqual(inhaltVon(startzustand(stamm)), { eigeneZahlen: false, erledigt: 0, aufgaben: 0, staende: 0, unterlagen: 0 });
});

test('Sicherung: Fremdes, Beschädigtes und Neueres wird mit Grund abgelehnt', () => {
  assert.deepEqual(leseStand('kein json'), { ok: false, grund: 'unlesbar' });
  assert.deepEqual(leseStand(''), { ok: false, grund: 'unlesbar' });
  assert.deepEqual(leseStand('{"name":"etwas anderes"}'), { ok: false, grund: 'fremd' });
  assert.deepEqual(leseStand('[1,2]'), { ok: false, grund: 'fremd' });
  assert.deepEqual(leseStand(JSON.stringify({ ...packeStand(gefuellt(), '2026-12-07'), fassung: 2 })), { ok: false, grund: 'neuer' });
  assert.deepEqual(leseStand(JSON.stringify({ art: 'meisterwerk-stand', fassung: 1, erstellt: '2026-12-07', zustand: { version: 1 } })), { ok: false, grund: 'beschaedigt' });
  assert.deepEqual(leseStand(JSON.stringify({ art: 'meisterwerk-stand', fassung: 1, erstellt: 'gestern', zustand: gefuellt() })).ok, true);
});

test('Sicherung laden: Der Speicher übernimmt den Stand, meldet es und behält Schema und Tour des Geräts', () => {
  const ablage = lager();
  const speicher = erzeugeSpeicher(stamm, ablage);
  speicher.aendere(z => { z.schema = 'dunkel'; z.tour = { gesehen: true, schritt: null }; });
  let rufe = 0;
  speicher.abonniere(() => { rufe += 1; });
  const fassung = speicher.fassung();
  const fremd = gefuellt();
  fremd.sicht = 'kaeufer'; fremd.schema = 'hell'; fremd.tour = { gesehen: false, schritt: 3 };
  assert.equal(speicher.uebernimm(leseStand(JSON.stringify(packeStand(fremd, '2026-12-07'))).zustand), true);
  const z = speicher.lies();
  assert.deepEqual([z.modus, z.sicht, z.schema, z.tour.gesehen], ['eigen', 'inhaber', 'dunkel', true]);
  assert.deepEqual(z.eigen, EIGEN);
  assert.deepEqual(z.erledigt.eigen, ['i1_stellvertretung']);
  assert.equal(z.alltag.woche.eigen, 55);
  assert.equal(speicher.fassung(), fassung + 1);
  assert.equal(rufe, 1);
  assert.deepEqual(JSON.parse(ablage.getItem(SCHLUESSEL)).eigen, EIGEN);
});

test('Sicherung laden: Unbrauchbares ändert nichts, ein älterer Stand wird ergänzt', () => {
  const speicher = erzeugeSpeicher(stamm, lager());
  speicher.aendere(z => { z.erledigt.beispiel = ['k1_ein_satz']; });
  assert.equal(speicher.uebernimm({ version: 1 }), false);
  assert.equal(speicher.uebernimm(null), false);
  assert.deepEqual(speicher.lies().erledigt.beispiel, ['k1_ein_satz']);
  const alt = gefuellt();
  delete alt.alltag;
  alt.beispielMarke = 'veraltet';
  assert.equal(speicher.uebernimm(alt), true);
  assert.deepEqual(speicher.lies().alltag.woche, { eigen: null });
  assert.deepEqual(speicher.lies().erledigt.beispiel, [], 'ein veraltetes Beispiel beginnt frisch');
  assert.deepEqual(speicher.lies().erledigt.eigen, ['i1_stellvertretung']);
});

test('Große Schrift: gehört zum Gerät, fehlt in alten Ständen und übersteht das Laden einer Datei', () => {
  assert.equal(startzustand(stamm).schrift, 'normal');
  for (const [roh, erwartet] of [[undefined, 'normal'], ['gross', 'gross'], ['riesig', 'normal'], [7, 'normal']]) {
    const alt = startzustand(stamm);
    if (roh === undefined) delete alt.schrift; else alt.schrift = roh;
    assert.equal(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) })).lies().schrift, erwartet, String(roh));
  }
  const speicher = erzeugeSpeicher(stamm, lager());
  speicher.aendere(z => { z.schrift = 'gross'; });
  const fremd = gefuellt();
  fremd.schrift = 'normal';
  assert.equal(speicher.uebernimm(fremd), true);
  assert.equal(speicher.lies().schrift, 'gross');
  speicher.setzeBeispielZurueck();
  assert.equal(speicher.lies().schrift, 'gross', 'Zurücksetzen der Demo lässt die Schrift, wie sie ist');
});
