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
    // In einer Migration darf die Rolle service_role ein Recht bekommen. Das ist ein Name, kein Schlüssel.
    const text = lies(datei).replace(/ to service_role;/g, ' to r;');
    assert.equal(/service_role|sb_secret_|SUPABASE_SERVICE/i.test(text), false, datei);
  }
  // Die Edge Function liest Schlüssel und Passwort nur aus der Umgebung von Supabase.
  for (const datei of dateien('supabase/functions')) {
    const text = lies(datei);
    assert.equal(/sb_secret_[A-Za-z0-9]|eyJ[A-Za-z0-9_-]{20,}/.test(text), false, datei);
    assert.equal(/(passwort|password|pass)\s*[:=]\s*['"`][^'"`]/i.test(text), false, `${datei}: Passwort im Code`);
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

// Dritte Migration (Entscheidung vom 08.12.2026): Bestätigungs-Mail für die E-Mail-Schranke.
const pfad3 = 'supabase/migrations/0003_bestaetigung.sql';
const sql3 = gibtEs(pfad3) ? lies(pfad3) : '';
const k3 = sql3.toLowerCase();

test('Bestätigung: neue Spalten, und von außen ist nur das Bestätigen dazugekommen', () => {
  assert.ok(sql3, 'Migration 0003 fehlt');
  for (const spalte of ["schluessel text unique check (schluessel ~ '^[0-9a-f]{64}$')", 'bestaetigt_am timestamptz', 'mail_am timestamptz', 'mail_versuche integer not null default 0']) assert.ok(k3.includes(spalte), spalte);
  assert.deepEqual(k3.match(/grant execute on function public\.\w+\([^)]*\) to anon/g), ['grant execute on function public.demo_bestaetigen(text) to anon']);
  assert.deepEqual((k3.match(/grant execute on function public\.\w+\([^)]*\) to service_role/g) || []).sort(),
    ['grant execute on function public.bestaetigung_offen() to service_role', 'grant execute on function public.bestaetigung_zurueck(uuid, boolean) to service_role']);
  // Jede neue Funktion: feste Rechte, leerer Suchpfad, für niemanden von außen offen.
  const neu = [...k3.matchAll(/create function public\.(\w+)\(/g)].map(m => m[1]).sort();
  assert.deepEqual(neu, ['bestaetigung_anstossen', 'bestaetigung_offen', 'bestaetigung_zurueck', 'demo_bestaetigen', 'demo_zugaenge_nach_eintrag']);
  for (const name of neu) assert.match(k3, new RegExp(`revoke all on function public\\.${name}\\([^)]*\\) from public, anon, authenticated`), name);
  assert.equal((k3.match(/security definer/g) || []).length, 6);
  assert.equal((k3.match(/set search_path = ''/g) || []).length, 6);
  assert.equal(/create policy|grant [^;]*(select|insert|update|delete)[^;]* to (anon|authenticated)/.test(k3), false);
  assert.equal(/create (or replace )?view/.test(k3), false, 'keine Sicht: sie wäre von außen lesbar');
});

test('Zugang: dieselbe strenge Prüfung wie zuvor, dazu höchstens ein Schlüssel je Adresse in sieben Tagen', () => {
  const zugang = sql3.slice(sql3.indexOf('create or replace function public.demo_zugang('), sql3.indexOf('create function public.demo_bestaetigen('));
  for (const teil of [`char_length(v_email) > ${GRENZEN.email}`, 'not public.email_sauber(v_email)', "coalesce(p_geraet, '') not in ('mobil', 'computer')",
    'char_length(v_einwilligung) < 20 or char_length(v_einwilligung) > 600', "interval '1 minute') >= 30", "zeit > now() - interval '1 day'",
    "bestaetigt_am is not null or (schluessel is not null and zeit > now() - interval '7 days')",
    "replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')",
    'insert into public.demo_zugaenge (email, geraet, einwilligung, schluessel) values (v_email, p_geraet, v_einwilligung, v_schluessel)']) assert.ok(zugang.includes(teil), teil);
});

test('Bestätigen: nur ein Schlüssel in der richtigen Form, und der erste Zeitpunkt bleibt stehen', () => {
  const b = sql3.slice(sql3.indexOf('create function public.demo_bestaetigen('), sql3.indexOf('create function public.bestaetigung_anstossen('));
  for (const teil of ['returns text', "!~ '^[0-9a-f]{64}$'", 'set bestaetigt_am = coalesce(bestaetigt_am, now())', 'where schluessel = p_schluessel', "return 'bestaetigt'", "return 'unbekannt'"]) assert.ok(b.includes(teil), teil);
});

test('Versand: Der Anstoß darf den Zugang nie scheitern lassen, und der Versand hat feste Grenzen', () => {
  const anstoss = sql3.slice(sql3.indexOf('create function public.bestaetigung_anstossen('), sql3.indexOf('create function public.demo_zugaenge_nach_eintrag('));
  assert.ok(anstoss.includes('net.http_post('), 'ruft die Edge Function');
  assert.ok(anstoss.includes("'https://zdouexuexpgbyjclahlb.supabase.co/functions/v1/bestaetigung'"));
  assert.ok(anstoss.includes("'x-region', 'eu-central-1'"), 'läuft in Frankfurt');
  assert.match(anstoss, /exception\s+when others then\s+null;/, 'Fehler beim Anstoß werden geschluckt');
  assert.match(k3, /create trigger demo_zugaenge_mail\s+after insert on public\.demo_zugaenge\s+for each row\s+when \(new\.schluessel is not null\)/);
  assert.match(k3, /cron\.schedule\('bestaetigung-nachsenden', '\*\/15 \* \* \* \*'/);
  const offen = sql3.slice(sql3.indexOf('create function public.bestaetigung_offen('), sql3.indexOf('create function public.bestaetigung_zurueck('));
  // Höchstens 10 je Lauf, 30 je Stunde, 150 je Tag; drei Versuche; nur Einträge der letzten sieben Tage.
  for (const teil of ['least(10,', "30 - (select count(*) from public.demo_zugaenge s where s.mail_am > now() - interval '1 hour')", "150 - (select count(*) from public.demo_zugaenge t where t.mail_am > now() - interval '1 day')",
    'w.schluessel is not null and w.bestaetigt_am is null and w.mail_am is null and w.mail_versuche < 3', "w.zeit > now() - interval '7 days'", 'for update skip locked', 'set mail_am = now()']) assert.ok(offen.includes(teil), teil);
  const zurueck = sql3.slice(sql3.indexOf('create function public.bestaetigung_zurueck('));
  assert.ok(zurueck.includes('set mail_am = null, mail_versuche = mail_versuche + case when p_zaehlen then 1 else 0 end'));
  // pg_net liegt am Ende im Schema extensions, nicht in public.
  assert.match(lies('supabase/migrations/0004_pg_net_schema.sql'), /create extension pg_net with schema extensions;/);
  // Gelöscht wird in dieser Migration nichts: Das Löschen unbestätigter Einträge ist noch nicht entschieden.
  assert.equal(/delete from|drop table|truncate/.test(k3), false);
});
