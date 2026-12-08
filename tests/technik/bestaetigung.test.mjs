// Bestätigungs-Mail: Wortlaut, Nachricht, Gespräch mit dem Postausgang und der Ablauf eines Laufs. Alles ohne Netz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BETREFF, mailText, baueNachricht, sendeAlle, adresseSauber, kopfwort, b64 } from '../../supabase/functions/bestaetigung/post.js';
import { laufe, einstellung, befund } from '../../supabase/functions/bestaetigung/ablauf.js';

const SCHLUESSEL = 'a'.repeat(64);

// Ein Postausgang zum Üben: antwortet nach Drehbuch und merkt sich, was kam.
function uebungsserver({ auth = '250-AUTH PLAIN LOGIN', anmeldung = '235 ok', ablehnen = [], abriss = null } = {}) {
  const gesagt = [];
  const warteschlange = ['220 bereit\r\n'];
  let imInhalt = false;
  let nachrichten = 0;
  let login = 0;
  const antworte = zeile => {
    if (login === 1) { login = 2; return '334 UGFzc3dvcmQ6\r\n'; }
    if (login === 2) { login = 0; return `${anmeldung}\r\n`; }
    if (zeile === 'AUTH LOGIN\r\n') { login = 1; return '334 VXNlcm5hbWU6\r\n'; }
    if (imInhalt) {
      if (zeile.endsWith('\r\n.\r\n')) { imInhalt = false; nachrichten += 1; return '250 angenommen\r\n'; }
      return null;
    }
    if (zeile.startsWith('EHLO')) return `250-uebung\r\n${auth}\r\n250 SIZE 100\r\n`;
    if (zeile.startsWith('AUTH')) return `${anmeldung}\r\n`;
    if (zeile.startsWith('MAIL FROM')) return '250 ok\r\n';
    if (zeile.startsWith('RCPT TO')) return ablehnen.some(a => zeile.includes(a)) ? '550 unbekannt\r\n' : '250 ok\r\n';
    if (zeile.startsWith('DATA')) { imInhalt = true; return '354 los\r\n'; }
    if (zeile.startsWith('RSET')) return '250 ok\r\n';
    if (zeile.startsWith('QUIT')) return '221 bis bald\r\n';
    return '500 was\r\n';
  };
  return {
    gesagt,
    zahl: () => nachrichten,
    zu: false,
    async lies() { return warteschlange.length ? warteschlange.shift() : new Promise(() => {}); },
    async schreibe(text) {
      gesagt.push(text);
      if (abriss !== null && gesagt.length > abriss) { warteschlange.push(null); return; }
      const a = antworte(text);
      if (a) warteschlange.push(a);
    },
    schliesse() { this.zu = true; },
  };
}

test('Der Wortlaut bittet nur um Bestätigung und nennt den Link mit Schlüssel', () => {
  const text = mailText({ seite: 'https://lebenswerk-meisterwerk.vercel.app', schluessel: SCHLUESSEL });
  assert.ok(text.includes(`https://lebenswerk-meisterwerk.vercel.app/bestaetigen#${SCHLUESSEL}`));
  for (const teil of ['Bitte bestätigen Sie', 'jederzeit widerrufen', 'Waren Sie das nicht?', 'Felipe Medeiros Holanda', '/impressum']) assert.ok(text.includes(teil), teil);
  // Keine Werbung in der Bestätigungs-Mail.
  assert.equal(/Angebot|Paket|Exit-Score|kostenlos|jetzt|Termin|€/i.test(text), false);
  assert.match(BETREFF, /bestätigen/);
});

test('Die Nachricht trägt nur ASCII, saubere Kopfzeilen und den Text als base64', () => {
  const text = mailText({ seite: 'https://x.de', schluessel: SCHLUESSEL });
  const n = baueNachricht({ von: 'absender@firma-beispiel.de', an: 'inhaber@betrieb-beispiel.de', betreff: BETREFF, text, datum: new Date(Date.UTC(2026, 11, 8, 17, 4, 5)), kennung: 'k1' });
  assert.equal(/[^\x00-\x7f]/.test(n), false, 'nur ASCII');
  const [kopf, rumpf] = n.split('\r\n\r\n');
  assert.ok(kopf.includes('From: Meisterwerk <absender@firma-beispiel.de>'));
  assert.ok(kopf.includes('To: <inhaber@betrieb-beispiel.de>'));
  assert.ok(kopf.includes('Date: Tue, 08 Dec 2026 17:04:05 +0000'));
  assert.ok(kopf.includes('Message-ID: <k1@firma-beispiel.de>'));
  assert.ok(kopf.includes('Content-Type: text/plain; charset=utf-8'));
  assert.ok(kopf.split('\r\n').every(z => z.length <= 78), 'keine Kopfzeile über 78 Zeichen');
  const betreff = kopf.match(/Subject: ((?:.|\r\n )*)/)[1].split('\r\n ').map(w => Buffer.from(w.replace(/^=\?UTF-8\?B\?|\?=$/g, ''), 'base64').toString('utf8')).join('');
  assert.equal(betreff, BETREFF);
  assert.ok(rumpf.split('\r\n').every(z => z.length <= 76));
  assert.equal(Buffer.from(rumpf.replace(/\r\n/g, ''), 'base64').toString('utf8'), text.replace(/\n/g, '\r\n'));
});

test('Adressen mit Zeilenumbruch, Leerzeichen oder Klammern passen nicht in eine SMTP-Zeile', () => {
  for (const a of ['a@b.de\r\nRCPT TO:<x@y.de>', 'a b@c.de', 'a@b.de>', '<a@b.de', 'a@@b.de', '', null, `${'a'.repeat(250)}@b.de`]) assert.equal(adresseSauber(a), false, String(a));
  assert.equal(adresseSauber('inhaber@betrieb-beispiel.de'), true);
  assert.equal(kopfwort('Meisterwerk'), 'Meisterwerk');
});

test('SMTP: Anmeldung, zwei Nachrichten, eine abgelehnte Adresse', async () => {
  const server = uebungsserver({ ablehnen: ['weg@'] });
  const nachrichten = ['eins@a-beispiel.de', 'weg@b-beispiel.de', 'drei@c-beispiel.de'].map(an => ({ von: 'ab@firma-beispiel.de', an, inhalt: `To: <${an}>\r\n\r\n.Punkt am Anfang\r\nZeile` }));
  const lauf = await sendeAlle(server, { benutzer: 'ab@firma-beispiel.de', passwort: 'geheim ä', nachrichten, frist: 500 });
  assert.equal(lauf.verbunden, true);
  assert.deepEqual(lauf.ergebnisse, [{ ok: true }, { ok: false, schritt: 'an', code: 550, dauerhaft: true }, { ok: true }]);
  assert.equal(server.zahl(), 2);
  assert.equal(server.gesagt[1], `AUTH PLAIN ${b64('\u0000ab@firma-beispiel.de\u0000geheim ä')}\r\n`);
  assert.ok(server.gesagt.some(z => z.includes('\r\n\r\n..Punkt am Anfang\r\nZeile\r\n.\r\n')), 'Punkt verdoppelt, Ende gesetzt');
  assert.equal(server.gesagt.at(-1), 'QUIT\r\n');
  assert.equal(server.zu, true);
});

test('SMTP: falsches Passwort, nur LOGIN, kein Weg, und ein Server, der schweigt', async () => {
  const n = [{ von: 'ab@firma-beispiel.de', an: 'x@y-beispiel.de', inhalt: 'a' }];
  const falsch = uebungsserver({ anmeldung: '535 5.7.8 Error: authentication failed' });
  // Die Antwort des Servers kommt mit, damit sich die Ursache erkennen lässt.
  assert.deepEqual(await sendeAlle(falsch, { benutzer: 'u', passwort: 'p', nachrichten: n, frist: 500 }), { verbunden: false, grund: 'anmeldung', code: 535, antwort: '535 5.7.8 Error: authentication failed', ergebnisse: [] });
  assert.equal(falsch.zu, true);
  assert.equal(falsch.gesagt.some(z => z.startsWith('MAIL FROM')), false);

  const login = uebungsserver({ auth: '250-AUTH LOGIN' });
  const lauf = await sendeAlle(login, { benutzer: 'u', passwort: 'p', nachrichten: n, frist: 500 });
  assert.deepEqual(login.gesagt.slice(1, 4), ['AUTH LOGIN\r\n', `${b64('u')}\r\n`, `${b64('p')}\r\n`]);
  assert.deepEqual(lauf, { verbunden: true, ergebnisse: [{ ok: true }] });

  assert.equal((await sendeAlle(uebungsserver({ auth: '250-STARTTLS' }), { benutzer: 'u', passwort: 'p', nachrichten: n, frist: 500 })).grund, 'anmeldung');
  const stumm = { lies: () => new Promise(() => {}), schreibe: async () => {}, zu: false, schliesse() { this.zu = true; } };
  assert.deepEqual(await sendeAlle(stumm, { benutzer: 'u', passwort: 'p', nachrichten: n, frist: 50 }), { verbunden: false, grund: 'leitung', code: 0, ergebnisse: [] });
  assert.equal(stumm.zu, true);
});

const umgebung = werte => name => werte[name];
const VOLL = { SMTP_BENUTZER: 'ab@firma-beispiel.de', SMTP_PASSWORT: 'geheim' };
function datenbank(zeilen) {
  const zurueck = [];
  let geholt = 0;
  return { zurueck, geholt: () => geholt, offen: async () => { geholt += 1; return zeilen; }, zurueckGeben: null, async zurueck_(id, zaehlen) { zurueck.push([id, zaehlen]); } };
}
const db = zeilen => { const d = datenbank(zeilen); return { offen: d.offen, zurueck: (id, z) => d.zurueck_(id, z), merk: d }; };

test('Einstellung: Standard ist der Postausgang von mailbox.org auf Port 465, Absender ist der Benutzer', () => {
  assert.deepEqual(einstellung(umgebung(VOLL)), { host: 'smtp.mailbox.org', port: 465, benutzer: 'ab@firma-beispiel.de', passwort: 'geheim', von: 'ab@firma-beispiel.de', seite: 'https://lebenswerk-meisterwerk.vercel.app' });
  assert.equal(einstellung(umgebung({ ...VOLL, MAIL_ABSENDER: ' kontakt@firma-beispiel.de ', SEITE: 'https://x.de/' })).von, 'kontakt@firma-beispiel.de');
  assert.equal(einstellung(umgebung({ ...VOLL, SEITE: 'https://x.de/' })).seite, 'https://x.de');
});

test('Ein Zeilenumbruch am Ende des Passworts zählt nicht mit (das Feld in Supabase nimmt mehrere Zeilen an)', () => {
  for (const ende of ['\n', '\r\n', '\n\n']) assert.equal(einstellung(umgebung({ ...VOLL, SMTP_PASSWORT: `geheim${ende}` })).passwort, 'geheim', JSON.stringify(ende));
  // Leerzeichen gehören zum Passwort und bleiben stehen.
  assert.equal(einstellung(umgebung({ ...VOLL, SMTP_PASSWORT: ' geh eim ' })).passwort, ' geh eim ');
  assert.equal(einstellung(umgebung({ ...VOLL, SMTP_BENUTZER: 'ab@firma-beispiel.de\n' })).benutzer, 'ab@firma-beispiel.de');
});

test('Ohne Passwort wird nichts aus der Datenbank geholt und nichts verschickt', async () => {
  for (const werte of [{}, { SMTP_BENUTZER: 'ab@firma-beispiel.de' }, { SMTP_PASSWORT: 'x' }, { SMTP_BENUTZER: 'kein-at', SMTP_PASSWORT: 'x' }]) {
    const d = db([{ id: '1', email: 'x@y-beispiel.de', schluessel: SCHLUESSEL }]);
    let geoeffnet = 0;
    assert.deepEqual(await laufe({ umgebung: umgebung(werte), db: d, oeffne: async () => { geoeffnet += 1; } }), { ok: false, grund: 'nicht-eingerichtet' });
    assert.equal(d.merk.geholt(), 0);
    assert.equal(geoeffnet, 0);
  }
});

test('Ein Lauf verschickt, was offen ist, und gibt Abgelehntes mit Fehlversuch zurück', async () => {
  const d = db([{ id: '1', email: 'eins@a-beispiel.de', schluessel: SCHLUESSEL }, { id: '2', email: 'weg@b-beispiel.de', schluessel: 'b'.repeat(64) }, { id: '3', email: 'kaputt\r\n@c.de', schluessel: 'c'.repeat(64) }]);
  const server = uebungsserver({ ablehnen: ['weg@'] });
  let ziel;
  const ergebnis = await laufe({ umgebung: umgebung(VOLL), db: d, oeffne: async (host, port) => { ziel = [host, port]; return server; } });
  assert.deepEqual(ergebnis, { ok: true, gesendet: 1, fehler: 2 });
  assert.deepEqual(ziel, ['smtp.mailbox.org', 465]);
  assert.deepEqual(d.merk.zurueck.sort(), [['2', true], ['3', true]]);
  assert.equal(server.zahl(), 1);
  const inhalt = server.gesagt.find(z => z.startsWith('From:'));
  assert.ok(Buffer.from(inhalt.split('\r\n\r\n')[1].replace(/\r\n\.\r\n$/, '').replace(/\r\n/g, ''), 'base64').toString('utf8').includes(`/bestaetigen#${SCHLUESSEL}`));
});

test('Scheitert Leitung oder Anmeldung, bleibt jede Adresse offen, ohne Fehlversuch', async () => {
  const zeilen = [{ id: '1', email: 'eins@a-beispiel.de', schluessel: SCHLUESSEL }, { id: '2', email: 'zwei@b-beispiel.de', schluessel: 'b'.repeat(64) }];
  let d = db(zeilen);
  assert.deepEqual(await laufe({ umgebung: umgebung(VOLL), db: d, oeffne: async () => { throw new Error('kein Netz'); } }), { ok: false, grund: 'postausgang' });
  assert.deepEqual(d.merk.zurueck, [['1', false], ['2', false]]);
  d = db(zeilen);
  assert.deepEqual(await laufe({ umgebung: umgebung(VOLL), db: d, oeffne: async () => uebungsserver({ anmeldung: '535 falsch' }) }), { ok: false, grund: 'anmeldung', code: 535, antwort: '535 falsch' });
  assert.deepEqual(d.merk.zurueck, [['1', false], ['2', false]]);
  // Die Leitung reißt nach der ersten Nachricht ab: die zweite bleibt offen.
  d = db(zeilen);
  const ergebnis = await laufe({ umgebung: umgebung(VOLL), db: d, oeffne: async () => uebungsserver({ abriss: 6 }) });
  assert.deepEqual(ergebnis, { ok: true, gesendet: 1, fehler: 1, abbruch: 'leitung' });
  assert.deepEqual(d.merk.zurueck, [['2', false]]);
  // Die Datenbank antwortet nicht: kein Versand.
  assert.deepEqual(await laufe({ umgebung: umgebung(VOLL), db: { offen: async () => { throw new Error('zu'); }, zurueck: async () => {} }, oeffne: async () => { throw new Error('darf nicht'); } }), { ok: false, grund: 'datenbank' });
});

test('Befund: nur unbedenkliche Merkmale der Anmeldedaten, nie das Passwort selbst', () => {
  const b = befund(einstellung(umgebung({ SMTP_BENUTZER: 'name@mailbox.org', SMTP_PASSWORT: ' geheim123', MAIL_ABSENDER: 'kontakt@firma-beispiel.de' })));
  assert.deepEqual(b, { host: 'smtp.mailbox.org', port: 465, benutzerArt: 'mailbox.org-Adresse', benutzerGleichAbsender: false, absenderGesetzt: true, passwortLaenge: 10, passwortRandLeerzeichen: true });
  assert.equal(JSON.stringify(b).includes('geheim'), false);
  assert.equal(befund(einstellung(umgebung({ SMTP_BENUTZER: 'kontakt@firma-beispiel.de', SMTP_PASSWORT: 'x' }))).benutzerArt, 'Adresse einer eigenen Domain');
  assert.equal(befund(einstellung(umgebung({ SMTP_BENUTZER: 'name', SMTP_PASSWORT: 'x' }))).benutzerArt, 'ohne @');
  assert.equal(befund(einstellung(umgebung({}))).benutzerArt, 'fehlt');
});
