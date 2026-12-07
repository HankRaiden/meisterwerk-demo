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

test('Kein geheimer Schlüssel im Repo', () => {
  for (const datei of [...dateien('web', ['.js', '.html', '.json']), ...dateien('supabase', ['.sql'])]) {
    assert.equal(/service_role|sb_secret_|SUPABASE_SERVICE/i.test(lies(datei)), false, datei);
  }
});
