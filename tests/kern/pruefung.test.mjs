// Prüfung der Kontaktangaben im Browser. Dieselben Grenzen stehen noch einmal
// in der Datenbankfunktion (supabase/migrations).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pruefeKontakt, ergebnisFuerKontakt, GRENZEN } from '../../web/js/pruefung.js';
import { startzustand } from '../../web/js/zustand.js';
import { leiteAb } from '../../web/js/kern/ableitung.js';
import { erzeugeVerbindung } from '../../web/js/verbindung.js';
import { ladeStammFuerTests } from './beispiel.mjs';

test('Pflichtfelder und Grenzen', () => {
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de' }).gueltig, true);
  assert.deepEqual(pruefeKontakt({ name: 'A B', email: 'a@b.de' }).fehler, {});
  assert.deepEqual(Object.keys(pruefeKontakt({ name: '', email: 'falsch' }).fehler), ['name', 'email']);
  assert.deepEqual(Object.keys(pruefeKontakt({}).fehler), ['name', 'email']);
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de', falle: 'x' }).gueltig, false);
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de', telefon: '<script>' }).gueltig, false);
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de', telefon: '+49 (30) 7567-0336 / 12' }).gueltig, true);
  assert.equal(pruefeKontakt({ name: 'A', email: 'a@b.de' }).gueltig, false);
  assert.equal(pruefeKontakt({ name: 'x'.repeat(121), email: 'a@b.de' }).gueltig, false);
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de', unternehmen: 'x'.repeat(161) }).fehler.unternehmen.length > 0, true);
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de', telefon: '1'.repeat(41) }).fehler.telefon.length > 0, true);
  assert.equal(pruefeKontakt({ name: 'A B', email: 'a@b.de', branche: 'x'.repeat(81) }).fehler.branche.length > 0, true);
  assert.equal(pruefeKontakt({ name: '  A B  ', email: ' a@b.de ', unternehmen: '', telefon: '', branche: '' }).gueltig, true);
  assert.deepEqual(GRENZEN, { name: [2, 120], email: 254, unternehmen: 160, telefon: 40, branche: 80 });
});

test('Fehlertexte sagen, was zu tun ist', () => {
  const f = pruefeKontakt({ name: '', email: 'chef@firma', telefon: 'abc' }).fehler;
  assert.match(f.name, /Bitte nennen Sie Ihren Namen/);
  assert.match(f.email, /unvollständig/);
  assert.match(f.telefon, /Ziffern/);
  assert.match(pruefeKontakt({ name: 'A B', email: '' }).fehler.email, /Bitte geben Sie Ihre E-Mail-Adresse ein/);
});

test('Mitgesendetes Ergebnis enthält keine Eurobeträge', () => {
  const stamm = ladeStammFuerTests();
  const zustand = startzustand(stamm);
  assert.equal(ergebnisFuerKontakt(zustand, leiteAb(stamm, zustand, '2026-12')), null, 'ohne eigene Zahlen nichts');
  zustand.eigen = {
    messwerte: { prozess_dokumentation: 40, inhaber_unabhaengigkeit: 5, team_kompetenz: 50, wiederkehrende_umsaetze: 20, digitale_reife: 60, kerngebiet: 55 },
    kaeuferbrille: Object.fromEntries(stamm.kaeuferbrille.map((p, i) => [p.id, ['ja', 'nein', 'weiss-nicht'][i % 3]])),
    wunschtermin: '2029-06', jahresergebnis: 800000, faktor: 5,
  };
  zustand.modus = 'eigen';
  const lage = leiteAb(stamm, zustand, '2026-12');
  const e = ergebnisFuerKontakt(zustand, lage);
  assert.deepEqual(Object.keys(e).sort(), ['kaeuferbrille', 'messwerte', 'score', 'stufe', 'wunschtermin']);
  assert.equal(e.score, lage.ergebnis.score);
  assert.equal(e.stufe, lage.ergebnis.stufe);
  assert.equal(e.wunschtermin, '2029-06');
  assert.deepEqual(e.messwerte, zustand.eigen.messwerte);
  assert.equal(/jahresergebnis|faktor|preis|euro|800000/i.test(JSON.stringify(e)), false);
  assert.ok(JSON.stringify(e).length <= 4000);
  // Zeigt die Demo gerade das Beispiel, wird trotzdem das eigene Ergebnis gerechnet.
  zustand.modus = 'beispiel';
  assert.equal(ergebnisFuerKontakt(zustand, leiteAb(stamm, zustand, '2026-12'), stamm).score, e.score);
});

test('sendeKontakt ruft kontakt_senden mit allen Feldern', async () => {
  const rufe = [];
  const v = erzeugeVerbindung({ konfig: { url: 'https://b.supabase.co', schluessel: 'k' }, holen: async (adresse, optionen) => { rufe.push({ adresse, optionen }); return { ok: true, status: 204 }; } });
  const antwort = await v.sendeKontakt({ name: 'A B', email: 'a@b.de', unternehmen: 'Firma', telefon: '', branche: '', ergebnis: { score: 40 }, geraet: 'mobil', herkunft: 'demo' });
  assert.deepEqual(antwort, { ok: true });
  assert.equal(rufe[0].adresse, 'https://b.supabase.co/rest/v1/rpc/kontakt_senden');
  assert.deepEqual(JSON.parse(rufe[0].optionen.body), { p_name: 'A B', p_email: 'a@b.de', p_unternehmen: 'Firma', p_telefon: '', p_branche: '', p_ergebnis: { score: 40 }, p_geraet: 'mobil', p_herkunft: 'demo' });
  const aus = erzeugeVerbindung({ konfig: { url: '', schluessel: '' }, holen: async () => { throw new Error('darf nicht gerufen werden'); } });
  assert.equal((await aus.sendeKontakt({ name: 'A B', email: 'a@b.de', geraet: 'mobil', herkunft: 'demo' })).ok, false);
});
