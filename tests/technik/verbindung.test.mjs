import test from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeVerbindung } from '../../web/js/verbindung.js';

const konfig = { url: 'https://test.supabase.co/', schluessel: 'oeffentlich' };
// Wie der Browser: Die Anfrage endet erst, wenn sie abgebrochen wird.
const haengt = aufrufe => (adresse, optionen) => {
  aufrufe.push({ adresse, optionen });
  return new Promise((_, abgelehnt) => optionen.signal.addEventListener('abort', () => abgelehnt(new Error('abgebrochen'))));
};

test('Eine hängende Verbindung endet nach der Frist als Netzfehler', async () => {
  const aufrufe = [];
  const verbindung = erzeugeVerbindung({ konfig, holen: haengt(aufrufe), frist: 40 });
  const beginn = Date.now();
  for (const ruf of [
    () => verbindung.meldeStart({ geraet: 'computer' }),
    () => verbindung.sendeZugang({ email: 'inhaber@beispielbetrieb.de', geraet: 'mobil', einwilligung: 'x' }),
    () => verbindung.sendeKontakt({ name: 'Test Person', email: 'inhaber@beispielbetrieb.de', geraet: 'computer', herkunft: 'demo' }),
  ]) assert.deepEqual(await ruf(), { ok: false, grund: 'netz' });
  assert.ok(Date.now() - beginn < 2000, 'keine Anfrage wartet länger als ihre Frist');
  assert.deepEqual(aufrufe.map(a => a.adresse), ['demo_start', 'demo_zugang', 'kontakt_senden'].map(f => `https://test.supabase.co/rest/v1/rpc/${f}`));
});

test('Antworten der Datenbank: angenommen, abgelehnt, vorübergehend gestört', async () => {
  const mit = status => erzeugeVerbindung({ konfig, holen: async () => ({ ok: status < 300, status }) }).meldeStart({ geraet: 'computer' });
  assert.deepEqual(await mit(204), { ok: true });
  assert.deepEqual(await mit(400), { ok: false, grund: 'abgelehnt' });
  for (const status of [429, 500, 503]) assert.deepEqual(await mit(status), { ok: false, grund: 'netz' }, String(status));
});

test('Ohne Einrichtung geht nichts hinaus', async () => {
  const aufrufe = [];
  const verbindung = erzeugeVerbindung({ konfig: { url: '', schluessel: '' }, holen: haengt(aufrufe) });
  assert.equal(verbindung.eingerichtet(), false);
  assert.deepEqual(await verbindung.meldeStart({ geraet: 'computer' }), { ok: false, grund: 'aus' });
  assert.deepEqual(aufrufe, []);
});

test('Bestätigen: Der Schlüssel geht an die Datenbank, und ihre Antwort kommt zurück', async () => {
  const aufrufe = [];
  const schluessel = 'ab'.repeat(32);
  const mit = (status, wert) => erzeugeVerbindung({ konfig, holen: async (adresse, optionen) => { aufrufe.push({ adresse, daten: JSON.parse(optionen.body) }); return { ok: status < 300, status, json: async () => wert }; } });
  assert.deepEqual(await mit(200, 'bestaetigt').bestaetige(schluessel), { ok: true, wert: 'bestaetigt' });
  assert.deepEqual(aufrufe, [{ adresse: 'https://test.supabase.co/rest/v1/rpc/demo_bestaetigen', daten: { p_schluessel: schluessel } }]);
  assert.deepEqual(await mit(200, 'unbekannt').bestaetige(schluessel), { ok: true, wert: 'unbekannt' });
  assert.deepEqual(await mit(503).bestaetige(schluessel), { ok: false, grund: 'netz' });
  assert.deepEqual(await erzeugeVerbindung({ konfig, holen: haengt([]), frist: 40 }).bestaetige(schluessel), { ok: false, grund: 'netz' });
  // Ohne Einrichtung geht nichts hinaus.
  assert.deepEqual(await erzeugeVerbindung({ konfig: { url: '', schluessel: '' }, holen: async () => { throw new Error('darf nicht'); } }).bestaetige(schluessel), { ok: false, grund: 'aus' });
  // Die anderen Aufrufe geben weiter nur „angenommen“ zurück.
  assert.deepEqual(await mit(200, 'egal').meldeStart({ geraet: 'computer' }), { ok: true });
});

test('Bestätigen: Der Schlüssel steht hinter der Raute oder als t in der Adresse, sonst gibt es keinen', async () => {
  const { schluesselAus } = await import('../../web/js/bestaetigen.js');
  const s = 'c0'.repeat(32);
  assert.equal(schluesselAus({ hash: `#${s}`, search: '' }), s);
  assert.equal(schluesselAus({ hash: '', search: `?t=${s}` }), s);
  assert.equal(schluesselAus({ hash: `#${s.toUpperCase()}`, search: '' }), s, 'Großschreibung aus einem Mail-Programm');
  for (const ort of [{ hash: '', search: '' }, { hash: '#kurz', search: '' }, { hash: `#${s}x`, search: '' }, { hash: `#${'g'.repeat(64)}`, search: '' }, { hash: '', search: '?t=<script>' }]) assert.equal(schluesselAus(ort), null, JSON.stringify(ort));
});
