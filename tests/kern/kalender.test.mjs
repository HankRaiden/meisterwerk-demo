// Termine in den Kalender: Meilensteine des Fahrplans und Aufgaben mit Termin als Kalenderdatei.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { termine, kalenderdatei, letzterTag } from '../../web/js/kern/kalender.js';
import { startzustand } from '../../web/js/zustand.js';
import { leiteAb } from '../../web/js/kern/ableitung.js';

const HEUTE = '2026-12';
const STEMPEL = '20261207T080000Z';
const stamm = ladeStammFuerTests();
const entfalte = text => text.replace(/\r\n /g, '');

test('Kalender: vier Meilensteine und die Aufgaben mit Termin, nach Datum sortiert, Vergangenes fehlt', () => {
  const z = startzustand(stamm);
  const liste = termine(z, leiteAb(stamm, z, HEUTE));
  assert.deepEqual(liste.map(t => [t.id, t.tag]), [
    ['aufgabe-p1_top5_checklisten', '2027-01-31'], ['aufgabe-d5_belege_digital', '2027-01-31'], ['aufgabe-i3_probewoche', '2027-02-28'],
    ['beginn', '2027-09-01'], ['nachweis', '2028-03-01'], ['verkauf', '2028-06-01'], ['wunschtermin', '2029-06-01']]);
  assert.equal(liste[0].titel, 'Meisterwerk: Die fünf häufigsten Abläufe als Checkliste aufschreiben');
  assert.equal(liste[0].text, 'Zuständig: Projektleitung. Termin aus dem Aktionsplan.');
  assert.deepEqual([letzterTag('2028-02'), letzterTag('2027-02'), letzterTag('2027-12')], ['2028-02-29', '2027-02-28', '2027-12-31']);
});

test('Kalender: Erledigtes braucht keinen Termin mehr; ohne gültigen Wunschtermin bleiben die Aufgaben', () => {
  const z = startzustand(stamm);
  z.erledigt.beispiel = ['p1_top5_checklisten'];
  assert.equal(termine(z, leiteAb(stamm, z, HEUTE)).some(t => t.id === 'aufgabe-p1_top5_checklisten'), false);
  z.beispiel.wunschtermin = '2025-01';   // liegt in der Vergangenheit: kein Fahrplan
  assert.deepEqual(termine(z, leiteAb(stamm, z, HEUTE)).map(t => t.id), ['aufgabe-d5_belege_digital', 'aufgabe-i3_probewoche']);
});

test('Kalender: Wer seinen Kalender teilt, bekommt Titel ohne das Wort Verkauf', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  for (const t of termine(z, lage)) assert.doesNotMatch(`${t.titel} ${t.text}`, /verkauf|käufer|exit/i, t.id);
  const offen = termine(z, lage, { diskret: false });
  assert.equal(offen.find(t => t.id === 'verkauf').titel, 'Meisterwerk: Verkaufsprozess beginnt');
  assert.equal(offen.find(t => t.id === 'wunschtermin').titel, 'Meisterwerk: Wunschtermin für den Verkauf');
  assert.equal(termine(z, lage).find(t => t.id === 'wunschtermin').titel, 'Meisterwerk: Wunschtermin');
});

test('Kalenderdatei: gültiger Aufbau mit ganztägigen Terminen, Erinnerung und eindeutigen Kennungen', () => {
  const z = startzustand(stamm);
  const liste = termine(z, leiteAb(stamm, z, HEUTE));
  const text = kalenderdatei(liste, STEMPEL);
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Meisterwerk//Fahrplan//DE\r\n'));
  assert.ok(text.endsWith('END:VCALENDAR\r\n'));
  assert.doesNotMatch(text, /[^\r]\n/, 'jede Zeile endet mit CRLF');
  assert.equal(text.match(/BEGIN:VEVENT/g).length, 7);
  assert.equal(text.match(/END:VEVENT/g).length, 7);
  assert.match(text, /DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270201\r\n/);
  assert.match(text, /DTSTART;VALUE=DATE:20270901\r\nDTEND;VALUE=DATE:20270902\r\n/);
  assert.equal(text.match(/DTSTAMP:20261207T080000Z/g).length, 7);
  const kennungen = [...text.matchAll(/UID:(\S+)/g)].map(m => m[1]);
  assert.equal(new Set(kennungen).size, 7);
  assert.ok(kennungen.every(k => /^[a-z0-9_-]+-\d{8}@meisterwerk$/.test(k)), kennungen.join(' '));
  assert.equal(entfalte(text).match(/BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:[^\r]+\r\nTRIGGER:-P7D\r\nEND:VALARM/g).length, 7);
  for (const zeile of text.split('\r\n')) assert.ok(Buffer.byteLength(zeile, 'utf8') <= 75, `zu lang: ${zeile}`);
  assert.match(entfalte(text), /SUMMARY:Meisterwerk: Die fünf häufigsten Abläufe als Checkliste aufschreiben\r\n/);
});

test('Kalenderdatei: Sonderzeichen werden maskiert, lange Zeilen gefaltet und wieder lesbar', () => {
  const text = kalenderdatei([{ id: 'x', tag: '2027-12-31', titel: 'Angebot; Preis, Menge \\ Rest', text: 'Erste Zeile\nZweite Zeile mit sehr viel Text, damit die Zeile sicher länger als fünfundsiebzig Zeichen wird, äöü.' }], STEMPEL);
  const glatt = entfalte(text);
  assert.match(glatt, /SUMMARY:Angebot\; Preis\\, Menge \\\\ Rest\r\n/);
  assert.match(glatt, /DESCRIPTION:Erste Zeile\\nZweite Zeile mit sehr viel Text\\, damit die Zeile sicher länger als fünfundsiebzig Zeichen wird\\, äöü\.\r\n/);
  assert.match(text, /DTEND;VALUE=DATE:20280101/);
  assert.equal(kalenderdatei([], STEMPEL), 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Meisterwerk//Fahrplan//DE\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nEND:VCALENDAR\r\n');
});
