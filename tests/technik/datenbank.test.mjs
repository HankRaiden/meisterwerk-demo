// Die echte Datenbank: eingetragen ist nur der öffentliche Schlüssel, und die
// automatischen Prüfungen senden nie dorthin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starte } from '../../werkzeug/server.mjs';
import { lies } from '../hilfe.mjs';

const hole = async (optionen) => {
  const { server, port } = await starte(0, optionen);
  try { return await (await fetch(`http://127.0.0.1:${port}/js/konfig.js`)).text(); } finally { server.close(); }
};

test('Eingetragen sind die Adresse des Projekts und der öffentliche Schlüssel, kein geheimer', async () => {
  const { KONFIG } = await import('../../web/js/konfig.js');
  assert.match(KONFIG.url, /^https:\/\/[a-z0-9]{20}\.supabase\.co$/);
  assert.match(KONFIG.schluessel, /^sb_publishable_/);
  const alles = lies('web/js/konfig.js');
  assert.equal(/sb_secret_|service_role/.test(alles), false);
});

test('Der Server liefert für die Prüfungen eine leere Konfiguration aus', async () => {
  const text = await hole({ ohneDatenbank: true });
  assert.match(text, /export const KONFIG = \{ url: '', schluessel: '' \};/);
  assert.equal(/supabase\.co|sb_publishable_/.test(text), false);
  assert.match(text, /KONTAKT_EMAIL/);
});

test('Ohne diesen Wunsch liefert der Server die Datei, wie sie ist', async () => {
  assert.equal(await hole(), lies('web/js/konfig.js'));
});

test('Die Browser-Prüfungen laufen ohne Datenbank und melden jede Anfrage nach außen', () => {
  assert.match(lies('tests/browser/treiber.mjs'), /starteServer\(0, \{ ohneDatenbank: true \}\)/);
  assert.match(lies('tests/browser/alle.mjs'), /Anfrage nach außen/);
});
