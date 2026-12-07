// Zugang zur Demo mit E-Mail-Adresse (Spec 21.4) und die Verbindung zu Supabase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gueltigeEmail, hatZugang, merkeZugang, merkeOffen, liesOffen, reicheNach, SCHLUESSEL, OFFEN } from '../../web/js/zugang.js';
import { erzeugeVerbindung } from '../../web/js/verbindung.js';
import { json, lies } from '../hilfe.mjs';

function ablage(start = {}) {
  const werte = new Map(Object.entries(start));
  return { getItem: k => (werte.has(k) ? werte.get(k) : null), setItem: (k, v) => { werte.set(k, String(v)); }, removeItem: k => { werte.delete(k); }, werte };
}

test('E-Mail-Adressen: brauchbar oder nicht', () => {
  for (const gut of ['a@b.de', 'vorname.nachname@firma-gmbh.com', ' chef@firma.de ', 'x+y@sub.domain.org']) assert.equal(gueltigeEmail(gut), true, gut);
  for (const schlecht of ['', ' ', 'chef', 'chef@', '@firma.de', 'chef@firma', 'chef@@firma.de', 'chef @firma.de', 'chef@firma.d', `${'a'.repeat(250)}@b.de`, null, undefined, 42]) assert.equal(gueltigeEmail(schlecht), false, String(schlecht));
});

test('Ohne gemerkte Adresse gibt es keinen Zugang', () => {
  assert.equal(hatZugang(ablage()), false);
  assert.equal(hatZugang(ablage({ [SCHLUESSEL]: 'kaputt{' })), false);
  assert.equal(hatZugang(ablage({ [SCHLUESSEL]: JSON.stringify({ email: 'keine' }) })), false);
  assert.equal(hatZugang(null), false);
  assert.equal(hatZugang({ getItem() { throw new Error('gesperrt'); } }), false);
});

test('merkeZugang merkt Adresse und Zeit', () => {
  const a = ablage();
  assert.equal(merkeZugang(a, ' Chef@Firma.de ', '2026-12-07T10:00:00.000Z'), true);
  assert.deepEqual(JSON.parse(a.getItem(SCHLUESSEL)), { email: 'chef@firma.de', zeit: '2026-12-07T10:00:00.000Z' });
  assert.equal(hatZugang(a), true);
  assert.equal(merkeZugang(ablage(), 'unbrauchbar'), false);
  assert.equal(merkeZugang({ setItem() { throw new Error('voll'); } }, 'a@b.de'), false);
});

test('Eine nicht gesendete Adresse wird beim nächsten Laden nachgereicht', async () => {
  const a = ablage();
  const eintrag = { email: 'chef@firma.de', geraet: 'mobil', einwilligung: 'Wortlaut' };
  merkeOffen(a, eintrag);
  assert.deepEqual(liesOffen(a), eintrag);
  const gesendet = [];
  assert.equal(await reicheNach(a, async e => { gesendet.push(e); return { ok: false, grund: 'netz' }; }), false);
  assert.deepEqual(liesOffen(a), eintrag, 'bleibt offen, solange das Netz fehlt');
  assert.equal(await reicheNach(a, async e => { gesendet.push(e); return { ok: true }; }), true);
  assert.equal(liesOffen(a), null);
  assert.equal(gesendet.length, 2);
  // Abgelehnte Einträge werden nicht endlos wiederholt.
  merkeOffen(a, eintrag);
  assert.equal(await reicheNach(a, async () => ({ ok: false, grund: 'abgelehnt' })), false);
  assert.equal(liesOffen(a), null);
  // Nichts offen: nichts zu tun.
  assert.equal(await reicheNach(a, async () => { throw new Error('darf nicht gerufen werden'); }), false);
  assert.equal(a.getItem(OFFEN), null);
});

test('Verbindung: ohne Einrichtung wird nichts gesendet', async () => {
  let rufe = 0;
  const v = erzeugeVerbindung({ konfig: { url: '', schluessel: '' }, holen: async () => { rufe++; } });
  assert.equal(v.eingerichtet(), false);
  assert.deepEqual(await v.sendeZugang({ email: 'a@b.de', geraet: 'mobil', einwilligung: 'x' }), { ok: false, grund: 'aus' });
  assert.deepEqual(await v.meldeStart({ geraet: 'mobil' }), { ok: false, grund: 'aus' });
  assert.equal(rufe, 0);
});

test('Verbindung: ruft die Datenbankfunktion mit dem öffentlichen Schlüssel', async () => {
  const rufe = [];
  const v = erzeugeVerbindung({ konfig: { url: 'https://beispiel.supabase.co/', schluessel: 'oeffentlich' }, holen: async (adresse, optionen) => { rufe.push({ adresse, optionen }); return { ok: true, status: 204 }; } });
  assert.deepEqual(await v.sendeZugang({ email: 'a@b.de', geraet: 'computer', einwilligung: 'Wortlaut' }), { ok: true });
  assert.equal(rufe[0].adresse, 'https://beispiel.supabase.co/rest/v1/rpc/demo_zugang');
  assert.equal(rufe[0].optionen.method, 'POST');
  assert.equal(rufe[0].optionen.keepalive, true);
  assert.equal(rufe[0].optionen.headers.apikey, 'oeffentlich');
  assert.equal(rufe[0].optionen.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(rufe[0].optionen.body), { p_email: 'a@b.de', p_geraet: 'computer', p_einwilligung: 'Wortlaut' });
  assert.deepEqual(await v.meldeStart({ geraet: 'mobil' }), { ok: true });
  assert.equal(rufe[1].adresse, 'https://beispiel.supabase.co/rest/v1/rpc/demo_start');
  assert.deepEqual(JSON.parse(rufe[1].optionen.body), { p_geraet: 'mobil' });
});

test('Verbindung: Netzfehler, Ablehnung und Serverfehler', async () => {
  const mit = holen => erzeugeVerbindung({ konfig: { url: 'https://b.supabase.co', schluessel: 'k' }, holen });
  const daten = { email: 'a@b.de', geraet: 'mobil', einwilligung: 'x' };
  assert.deepEqual(await mit(async () => { throw new TypeError('Failed to fetch'); }).sendeZugang(daten), { ok: false, grund: 'netz' });
  assert.deepEqual(await mit(async () => ({ ok: false, status: 400 })).sendeZugang(daten), { ok: false, grund: 'abgelehnt' });
  assert.deepEqual(await mit(async () => ({ ok: false, status: 429 })).sendeZugang(daten), { ok: false, grund: 'netz' });
  assert.deepEqual(await mit(async () => ({ ok: false, status: 503 })).sendeZugang(daten), { ok: false, grund: 'netz' });
});

test('Suchmaschinen: die Landingpage ist sichtbar, die Demo nicht', () => {
  const v = json('vercel.json');
  const alle = v.headers.find(h => h.source === '/(.*)').headers.map(h => h.key);
  assert.equal(alle.includes('X-Robots-Tag'), false);
  const demo = v.headers.find(h => h.source === '/demo');
  assert.deepEqual(demo.headers, [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]);
  assert.match(lies('web/demo.html'), /<meta name="robots" content="noindex, nofollow">/);
  assert.equal(/name="robots"/.test(lies('web/index.html')), false);
});

test('Die Demo prüft den Zugang, bevor sie startet', () => {
  const demo = lies('web/demo.html');
  assert.ok(demo.indexOf('/js/zugang-frueh.js') > 0 && demo.indexOf('/js/zugang-frueh.js') < demo.indexOf('/js/haupt.js'));
  assert.match(lies('web/js/zugang-frueh.js'), /#demo-starten/);
  assert.match(lies('web/js/haupt.js'), /hatZugang/);
});
