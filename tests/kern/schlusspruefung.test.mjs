// Befunde der Schlussprüfung, je mit einem Test, der vor der Korrektur fehlschlug.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { startzustand, erzeugeSpeicher, SCHLUESSEL } from '../../web/js/zustand.js';
import { leiteAb } from '../../web/js/kern/ableitung.js';
import { hatZugang, speicherNutzbar } from '../../web/js/zugang.js';
import { lies, json } from '../hilfe.mjs';

const stamm = ladeStammFuerTests();
const HEUTE = '2026-12';
const lager = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
const gesperrt = { getItem() { throw new Error('gesperrt'); }, setItem() { throw new Error('gesperrt'); }, removeItem() { throw new Error('gesperrt'); } };

test('Was der Aktionsplan zurückholt, ist nie negativ, egal wie viel schon abgehakt ist', () => {
  const start = leiteAb(stamm, startzustand(stamm), HEUTE);
  const ids = [...start.plan.tage_30, ...start.plan.tage_90, ...start.plan.tage_180, ...start.plan.spaeter].map(r => r.massnahme.id);
  assert.ok(ids.length >= 10);
  for (const reihenfolge of [ids, [...ids].reverse()]) {
    for (let n = 0; n <= reihenfolge.length; n++) {
      const z = startzustand(stamm);
      z.erledigt.beispiel = reihenfolge.slice(0, n);
      const l = leiteAb(stamm, z, HEUTE);
      const [heute, vorsichtig, voll] = [l.preis.abschlagEuro, l.nachPlan.preisVorsichtig.abschlagEuro, l.nachPlan.preisVoll.abschlagEuro];
      assert.ok(vorsichtig <= heute && voll <= vorsichtig, `${n} abgehakt: heute ${heute}, vorsichtig ${vorsichtig}, voll ${voll}`);
      assert.ok(l.nachPlan.belegtVorsichtig >= l.ergebnis.score_belegt && l.nachPlan.belegtVoll <= 100);
    }
  }
  // Ohne Haken bleibt die Rechnung, wie sie war.
  assert.deepEqual([start.nachPlan.belegtVorsichtig, start.nachPlan.belegtVoll, start.nachPlan.preisVorsichtig.abschlagEuro, start.nachPlan.preisVoll.abschlagEuro, start.preis.abschlagEuro], [54, 81, 683800, 473200, 894400]);
});

test('Ein gespeichertes Beispiel aus einem älteren Stand der Daten wird ersetzt, eigene Zahlen bleiben', () => {
  const alt = startzustand(stamm);
  alt.beispielMarke = 'alt';
  delete alt.beispiel.vertretung.bereiche[0].koennen;
  alt.erledigt.beispiel = ['i1_stellvertretung'];
  alt.eigen = { messwerte: { prozess_dokumentation: 40 }, kaeuferbrille: {}, wunschtermin: null, jahresergebnis: null, faktor: null };
  const speicher = erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) }));
  const z = speicher.lies();
  assert.deepEqual(z.beispiel, startzustand(stamm).beispiel);
  assert.deepEqual(z.erledigt.beispiel, []);
  assert.equal(z.eigen.messwerte.prozess_dokumentation, 40);
  assert.equal(z.beispielMarke, startzustand(stamm).beispielMarke);
  assert.equal(leiteAb(stamm, z, HEUTE).ergebnis.score_belegt, 27);
});

test('Der Speicher sagt, wann die Grundlage gewechselt hat', () => {
  const speicher = erzeugeSpeicher(stamm, lager());
  const vorher = speicher.fassung();
  speicher.aendere(z => { z.schema = 'dunkel'; });
  assert.equal(speicher.fassung(), vorher, 'eine gewöhnliche Änderung zählt nicht');
  speicher.setzeBeispielZurueck();
  assert.equal(speicher.fassung(), vorher + 1);
  speicher.loescheEigeneZahlen();
  assert.equal(speicher.fassung(), vorher + 2);
  speicher.beginneNeu();
  assert.equal(speicher.fassung(), vorher + 3);
  assert.deepEqual(speicher.lies(), startzustand(stamm));
});

test('Ein Wunschtermin in der Vergangenheit gilt als nicht gesetzt und wird benannt', () => {
  const z = startzustand(stamm);
  z.beispiel.wunschtermin = '2026-01';
  const l = leiteAb(stamm, z, HEUTE);
  assert.equal(l.terminVergangen, true);
  assert.equal(l.fahrplan, null);
  assert.equal(l.wunschtermin, '2026-01');
  z.beispiel.wunschtermin = '2026-12';
  assert.equal(leiteAb(stamm, z, HEUTE).terminVergangen, false);
  assert.notEqual(leiteAb(stamm, z, HEUTE).fahrplan, null);
  assert.equal(leiteAb(stamm, startzustand(stamm), HEUTE).terminVergangen, false);
});

test('Gesperrter Speicher: Zugang nur mit dem Vermerk in der Adresse, sonst nie', () => {
  assert.equal(speicherNutzbar(lager()), true);
  assert.equal(speicherNutzbar(gesperrt), false);
  assert.equal(speicherNutzbar(undefined), false);
  assert.equal(hatZugang(gesperrt, '?ohne-speicher=1'), true);
  assert.equal(hatZugang(undefined, '?ohne-speicher=1'), true);
  assert.equal(hatZugang(gesperrt, ''), false);
  assert.equal(hatZugang(gesperrt, '?ohne-speicher=0'), false);
  // Mit arbeitendem Speicher öffnet der Vermerk nichts: Ein geteilter Link umgeht das Formular nicht.
  assert.equal(hatZugang(lager(), '?ohne-speicher=1'), false);
  const frueh = lies('web/js/zugang-frueh.js');
  assert.match(frueh, /ohne-speicher=1/);
  assert.match(frueh, /setItem/);
});

test('Eine liegengebliebene Adresse wird auch beim Start der Demo nachgereicht', () => {
  assert.match(lies('web/js/haupt.js'), /reicheNach\(ablage, verbindung\.sendeZugang\)/);
});

// Sobald die Adresse der Datenbank eingetragen ist, muss die Richtlinie sie erlauben.
function fehltInRichtlinie(url, vercel) {
  if (!url) return null;
  const csp = vercel.headers.flatMap(e => e.headers).find(k => k.key === 'Content-Security-Policy').value;
  const verbinden = /connect-src ([^;]*)/.exec(csp)[1].split(/\s+/);
  return verbinden.includes(new URL(url).origin) ? null : new URL(url).origin;
}
test('Die Richtlinie erlaubt die Adresse der Datenbank, sobald sie eingetragen ist', async () => {
  const vercel = json('vercel.json');
  assert.equal(fehltInRichtlinie('https://abc.supabase.co', vercel), 'https://abc.supabase.co', 'die Prüfung erkennt eine fehlende Adresse');
  assert.equal(fehltInRichtlinie('', vercel), null);
  const { KONFIG } = await import('../../web/js/konfig.js');
  assert.equal(fehltInRichtlinie(KONFIG.url, vercel), null, 'connect-src in vercel.json um die Adresse aus konfig.js ergänzen');
  assert.equal(Boolean(KONFIG.url), Boolean(KONFIG.schluessel), 'Adresse und Schlüssel gehören zusammen');
});

test('Die Datenschutzerklärung beschreibt, was wirklich auf dem Gerät liegt und was die Knöpfe entfernen', () => {
  const text = lies('web/datenschutz.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /Ihre E-Mail-Adresse mit dem Zeitpunkt/);
  assert.match(text, /den Stand der Tour/);
  assert.match(text, /nachgereicht/);
  assert.match(text, /Den Vermerk zum Zugang[^.]*entfernen Sie, indem Sie die Websitedaten/);
  assert.equal(/Diese Angaben bleiben auf Ihrem Gerät und werden nicht übertragen\./.test(text), false);
});
