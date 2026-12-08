// Zugang zur Demo mit E-Mail-Adresse (Spec 21.4) und die Verbindung zu Supabase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { WEGWERF_HAEUSER, EMAIL_MELDUNG, gueltigeEmail, emailMangel, hatZugang, merkeZugang, merkeOffen, liesOffen, reicheNach, SCHLUESSEL, OFFEN } from '../../web/js/zugang.js';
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

// Saubere Adressen, unsaubere und solche, die nur ein Beispiel sind.
const SAUBER = ['a@b.de', 'vorname.nachname@firma-gmbh.com', ' chef@firma.de ', 'x+y@sub.domain.org', 'Max_Muster@Müller-Bau.de', 'm.meier@t-online.de', 'info@handwerk.berlin', 'buero2@1a-elektro.de'];
const UNSAUBER = ['chef@firma..de', '.chef@firma.de', 'chef.@firma.de', 'ch..ef@firma.de', 'chef@-firma.de', 'chef@firma-.de', 'chef@firma.d3', 'chef@firma.de.', 'chef@firma,de',
  'chef@fir ma.de', 'chef<x>@firma.de', '"chef"@firma.de', 'chef@firma.123', `${'a'.repeat(65)}@firma.de`, `chef@${'a'.repeat(64)}.de`, 'chef@firma_gmbh.de', 'mailto:chef@firma.de',
  'chef@firma.de;x@y.de', 'chef@firma.de x', 'chef@.de', 'chef@firma.', 'chéf@firma.de', 'chef@firma.d'];
const BEISPIEL = ['name@firma.de', 'Name@Firma.de', 'test@example.com', 'x@example.org', 'x@sub.example.net', 'x@firma.test', 'x@foo.invalid', 'x@host.localhost', 'x@a.example', 'x@drucker.local'];

// Entscheidung des Auftraggebers vom 08.12.2026: Adressen von Wegwerf-Diensten öffnen die Demo nicht.
const WEGWERF = ['x@mailinator.com', 'x@post.mailinator.com', 'chef@yopmail.com', 'a@wegwerfmail.de', 'A@Trashmail.DE', 'b@10minutemail.com', 'c@guerrillamail.com', 'd@temp-mail.org'];
const KEIN_WEGWERF = ['chef@mailinator-bau.de', 'x@meinyopmail.com', 'chef@gmx.de', 'chef@gmail.com', 'chef@web.de', 'chef@outlook.de', 'chef@icloud.com', 'chef@posteo.de', 'chef@mailbox.org'];

test('Wegwerf-Adressen sind keine saubere Adresse', () => {
  for (const weg of WEGWERF) { assert.equal(emailMangel(weg), 'wegwerf', weg); assert.equal(gueltigeEmail(weg), false, weg); }
  for (const gut of KEIN_WEGWERF) assert.equal(emailMangel(gut), null, gut);
  assert.match(EMAIL_MELDUNG.wegwerf, /Wegwerf-Adresse/);
  assert.ok(WEGWERF_HAEUSER.length >= 60);
  assert.deepEqual(WEGWERF_HAEUSER, [...new Set(WEGWERF_HAEUSER)].sort(), 'sortiert und ohne Doppelte');
  for (const haus of WEGWERF_HAEUSER) assert.match(haus, /^[a-z0-9-]+(\.[a-z0-9-]+)+$/, haus);
  // Große Anbieter und Weiterleitungen mit festem Postfach stehen nicht auf der Liste.
  for (const echt of ['gmail.com', 'gmx.de', 'web.de', 't-online.de', 'outlook.com', 'icloud.com', 'posteo.de', 'mailbox.org', 'proton.me', 'duck.com', 'simplelogin.com'])
    assert.equal(WEGWERF_HAEUSER.includes(echt), false, echt);
  // Die frühe Prüfung kennt dieselbe Liste.
  const frueh = lies('web/js/zugang-frueh.js').match(/var WEGWERF = '([^']+)'\.split\(' '\)/);
  assert.ok(frueh, 'Liste in zugang-frueh.js fehlt');
  assert.deepEqual(frueh[1].split(' '), WEGWERF_HAEUSER);
});

test('Saubere E-Mail-Adresse: Form stimmt, und es ist keine Beispiel-Adresse', () => {
  for (const gut of SAUBER) { assert.equal(gueltigeEmail(gut), true, gut); assert.equal(emailMangel(gut), null, gut); }
  for (const schlecht of UNSAUBER) { assert.equal(gueltigeEmail(schlecht), false, schlecht); assert.equal(emailMangel(schlecht), 'unvollstaendig', schlecht); }
  for (const muster of BEISPIEL) { assert.equal(gueltigeEmail(muster), false, muster); assert.equal(emailMangel(muster), 'beispiel', muster); }
  for (const leer of ['', '   ', null, undefined, 42]) assert.equal(emailMangel(leer), 'leer', String(leer));
  assert.equal(emailMangel('chef@firma'), 'unvollstaendig');
});

test('Eine gemerkte unsaubere Adresse öffnet die Demo nicht, weder in der frühen noch in der gründlichen Prüfung', () => {
  const frueh = lies('web/js/zugang-frueh.js');
  const oeffnetFrueh = email => {
    let ziel = null;
    vm.runInNewContext(frueh, { window: { localStorage: ablage({ [SCHLUESSEL]: JSON.stringify({ email }) }), location: { search: '', replace: z => { ziel = z; } } } });
    return ziel === null;
  };
  for (const email of [...SAUBER.map(s => s.trim()), ...UNSAUBER, ...BEISPIEL, ...WEGWERF, ...KEIN_WEGWERF]) {
    const erwartet = gueltigeEmail(email);
    assert.equal(hatZugang(ablage({ [SCHLUESSEL]: JSON.stringify({ email }) })), erwartet, `gründlich: ${email}`);
    assert.equal(oeffnetFrueh(email), erwartet, `früh: ${email}`);
  }
  assert.equal(oeffnetFrueh(42), false);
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
