// Die Datenbank nimmt von außen nur neue Einträge an, über drei Funktionen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lies, dateien, gibtEs } from '../hilfe.mjs';
import { GRENZEN } from '../../web/js/pruefung.js';

const pfad = 'supabase/migrations/0001_meisterwerk.sql';
const sql = gibtEs(pfad) ? lies(pfad) : '';
const klein = sql.toLowerCase();

test('Migration sperrt die Tabellen und gibt nur drei Funktionen frei', () => {
  for (const teil of ['enable row level security', 'revoke all', 'security definer', "set search_path = ''",
    'grant execute on function public.kontakt_senden', 'grant execute on function public.demo_start', 'grant execute on function public.demo_zugang']) assert.ok(klein.includes(teil), teil);
  assert.equal(/create policy/i.test(sql), false);
  for (const tabelle of ['kontaktanfragen', 'demo_starts', 'demo_zugaenge']) {
    assert.ok(klein.includes(`create table public.${tabelle}`), tabelle);
    assert.ok(klein.includes(`alter table public.${tabelle} enable row level security`), tabelle);
    assert.ok(new RegExp(`revoke all on (table )?public\\.${tabelle} from [^;]*anon`).test(klein), tabelle);
  }
  assert.equal((klein.match(/security definer/g) || []).length, 3);
  assert.equal((klein.match(/set search_path = ''/g) || []).length, 3);
  assert.equal((klein.match(/revoke (all|execute) on function [^;]* from public/g) || []).length, 3, 'Funktionen sind nicht für alle offen');
  assert.equal(/grant [^;]*(select|update|delete)[^;]* to (anon|authenticated)/.test(klein), false);
});

test('Die Datenbank prüft dieselben Grenzen wie der Browser', () => {
  for (const zahl of [GRENZEN.name[1], GRENZEN.email, GRENZEN.unternehmen, GRENZEN.telefon, GRENZEN.branche, 4000]) assert.ok(sql.includes(String(zahl)), String(zahl));
  for (const teil of ["'mobil'", "'computer'", "'landingpage'", "'demo'", 'eingabe', 'zuviel', 'einwilligung']) assert.ok(klein.includes(teil), teil);
});

test('Jede Grenze steht als Vergleich am richtigen Feld, in beiden Migrationen', () => {
  const vergleiche = [
    `char_length(v_name) < ${GRENZEN.name[0]} or char_length(v_name) > ${GRENZEN.name[1]}`,
    `char_length(v_email) > ${GRENZEN.email}`,
    `char_length(v_unternehmen) > ${GRENZEN.unternehmen}`,
    `char_length(v_telefon) > ${GRENZEN.telefon}`,
    `char_length(v_branche) > ${GRENZEN.branche}`,
    'char_length(p_ergebnis::text) > 4000',
    "coalesce(p_geraet, '') not in ('mobil', 'computer')",
    "coalesce(p_herkunft, '') not in ('landingpage', 'demo')",
  ];
  // Die Adresse wird in Kontakt und Zugang begrenzt; 0002 prüft sie zusätzlich in email_sauber.
  for (const [name, text, mal] of [['0001', sql, 2], ['0002', lies('supabase/migrations/0002_email_sauber.sql'), 3]]) {
    for (const v of vergleiche) assert.ok(text.includes(v), `${name}: ${v}`);
    assert.equal(text.split(`char_length(v_email) > ${GRENZEN.email}`).length - 1, mal, `${name}: Länge der Adresse`);
  }
});

test('Kein geheimer Schlüssel im Repo', () => {
  for (const datei of [...dateien('web', ['.js', '.html', '.json']), ...dateien('supabase', ['.sql'])]) {
    assert.equal(/service_role|sb_secret_|SUPABASE_SERVICE/i.test(lies(datei)), false, datei);
  }
});

// Zweite Migration (Entscheidung vom 08.12.2026): Die Datenbank prüft die Adresse so streng wie der Browser.
const pfad2 = 'supabase/migrations/0002_email_sauber.sql';
const sql2 = gibtEs(pfad2) ? lies(pfad2) : '';

test('Die Datenbank prüft die E-Mail-Adresse wie der Browser, mit derselben Wegwerf-Liste', async () => {
  const { WEGWERF_HAEUSER } = await import('../../web/js/zugang.js');
  assert.ok(sql2, 'Migration 0002 fehlt');
  const k = sql2.toLowerCase();
  assert.match(k, /create function public\.email_sauber\(p_email text\) returns boolean/);
  // Die Hilfsfunktion ist von außen nicht aufrufbar.
  assert.match(k, /revoke all on function public\.email_sauber\(text\) from public, anon, authenticated/);
  assert.equal(/grant execute on function public\.email_sauber/.test(k), false);
  // Beide Annahme-Funktionen nutzen sie und bleiben gesperrt wie zuvor.
  assert.equal((k.match(/not public\.email_sauber\(v_email\)/g) || []).length, 2);
  assert.equal((k.match(/create or replace function public\.(kontakt_senden|demo_zugang)\(/g) || []).length, 2);
  assert.equal((k.match(/security definer/g) || []).length, 2);
  assert.equal((k.match(/set search_path = ''/g) || []).length, 3);
  assert.equal(/create policy|grant [^;]*(select|update|delete)/.test(k), false);
  // Dieselbe Liste wie im Browser.
  const liste = sql2.match(/v_wegwerf constant text\[\] := array\[([^\]]+)\]/);
  assert.ok(liste, 'Wegwerf-Liste fehlt');
  assert.deepEqual(liste[1].split(',').map(x => x.trim().replace(/^'|'$/g, '')), WEGWERF_HAEUSER);
  // Dieselben Muster für Name, Haus und Beispiel-Adressen.
  for (const teil of ["'^[a-z0-9_%+-]+(\\.[a-z0-9_%+-]+)*$'", "[a-zäöüß]{2,24}$'", "'name@firma.de'", "'test', 'example', 'invalid', 'localhost', 'local'", 'example\\.(com|org|net)$'])
    assert.ok(sql2.includes(teil), teil);
  for (const zahl of ['254', '64', '63']) assert.ok(sql2.includes(zahl), zahl);
});
