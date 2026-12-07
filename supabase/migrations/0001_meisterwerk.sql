-- Meisterwerk-Demo: Kontaktanfragen, Zugänge zur Demo und Zählung der Starts.
-- Von außen sind nur drei Funktionen erreichbar. Sie nehmen neue Einträge an.
-- Lesen, Ändern und Löschen sind für den öffentlichen Schlüssel gesperrt:
-- Zeilensicherheit ist an, Regeln gibt es keine.

create table public.kontaktanfragen (
  id uuid primary key default gen_random_uuid(),
  erstellt_am timestamptz not null default now(),
  name text not null,
  email text not null,
  unternehmen text not null default '',
  telefon text not null default '',
  branche text not null default '',
  ergebnis jsonb,
  geraet text not null check (geraet in ('mobil', 'computer')),
  herkunft text not null check (herkunft in ('landingpage', 'demo'))
);
create index kontaktanfragen_erstellt_am on public.kontaktanfragen (erstellt_am desc);

create table public.demo_zugaenge (
  id uuid primary key default gen_random_uuid(),
  zeit timestamptz not null default now(),
  email text not null,
  geraet text not null check (geraet in ('mobil', 'computer')),
  einwilligung text not null
);
create index demo_zugaenge_zeit on public.demo_zugaenge (zeit desc);
create index demo_zugaenge_email on public.demo_zugaenge (email);

-- Keine IP-Adresse, keine Kennung: nur Zeitpunkt und Gerätetyp.
create table public.demo_starts (
  id bigint generated always as identity primary key,
  zeit timestamptz not null default now(),
  geraet text not null check (geraet in ('mobil', 'computer'))
);
create index demo_starts_zeit on public.demo_starts (zeit desc);

alter table public.kontaktanfragen enable row level security;
alter table public.demo_zugaenge enable row level security;
alter table public.demo_starts enable row level security;

revoke all on table public.kontaktanfragen from anon, authenticated;
revoke all on table public.demo_zugaenge from anon, authenticated;
revoke all on table public.demo_starts from anon, authenticated;

-- Kontaktanfrage. Prüft dieselben Grenzen wie der Browser (web/js/pruefung.js)
-- und bremst bei zehn oder mehr Einträgen in einer Minute.
create function public.kontakt_senden(
  p_name text,
  p_email text,
  p_unternehmen text default '',
  p_telefon text default '',
  p_branche text default '',
  p_ergebnis jsonb default null,
  p_geraet text default 'computer',
  p_herkunft text default 'demo'
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_unternehmen text := btrim(coalesce(p_unternehmen, ''));
  v_telefon text := btrim(coalesce(p_telefon, ''));
  v_branche text := btrim(coalesce(p_branche, ''));
begin
  if char_length(v_name) < 2 or char_length(v_name) > 120
    or char_length(v_email) > 254
    or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@.]{2,}$'
    or char_length(v_unternehmen) > 160
    or char_length(v_telefon) > 40
    or v_telefon !~ '^[0-9 +()/-]*$'
    or char_length(v_branche) > 80
    or coalesce(p_geraet, '') not in ('mobil', 'computer')
    or coalesce(p_herkunft, '') not in ('landingpage', 'demo')
    or (p_ergebnis is not null and char_length(p_ergebnis::text) > 4000)
  then
    raise exception 'eingabe' using errcode = '22023';
  end if;

  if (select count(*) from public.kontaktanfragen where erstellt_am > now() - interval '1 minute') >= 10 then
    raise sqlstate 'PT429' using message = 'zuviel';
  end if;

  insert into public.kontaktanfragen (name, email, unternehmen, telefon, branche, ergebnis, geraet, herkunft)
  values (v_name, v_email, v_unternehmen, v_telefon, v_branche, p_ergebnis, p_geraet, p_herkunft);
end;
$$;

-- Zugang zur Demo: E-Mail-Adresse mit Zeitpunkt, Gerätetyp und dem Wortlaut der
-- Einwilligung. Dieselbe Adresse wird innerhalb eines Tages nur einmal notiert.
create function public.demo_zugang(
  p_email text,
  p_geraet text,
  p_einwilligung text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_einwilligung text := btrim(coalesce(p_einwilligung, ''));
begin
  if char_length(v_email) > 254
    or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@.]{2,}$'
    or coalesce(p_geraet, '') not in ('mobil', 'computer')
    or char_length(v_einwilligung) < 20 or char_length(v_einwilligung) > 600
  then
    raise exception 'eingabe' using errcode = '22023';
  end if;

  if (select count(*) from public.demo_zugaenge where zeit > now() - interval '1 minute') >= 30 then
    raise sqlstate 'PT429' using message = 'zuviel';
  end if;

  if exists (select 1 from public.demo_zugaenge where email = v_email and zeit > now() - interval '1 day') then
    return;
  end if;

  insert into public.demo_zugaenge (email, geraet, einwilligung) values (v_email, p_geraet, v_einwilligung);
end;
$$;

-- Zählung der Starts. Schreibt ab 120 Einträgen in einer Minute nichts mehr.
create function public.demo_start(p_geraet text) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(p_geraet, '') not in ('mobil', 'computer') then
    return;
  end if;
  if (select count(*) from public.demo_starts where zeit > now() - interval '1 minute') >= 120 then
    return;
  end if;
  insert into public.demo_starts (geraet) values (p_geraet);
end;
$$;

revoke all on function public.kontakt_senden(text, text, text, text, text, jsonb, text, text) from public, authenticated;
revoke all on function public.demo_zugang(text, text, text) from public, authenticated;
revoke all on function public.demo_start(text) from public, authenticated;

grant execute on function public.kontakt_senden(text, text, text, text, text, jsonb, text, text) to anon;
grant execute on function public.demo_zugang(text, text, text) to anon;
grant execute on function public.demo_start(text) to anon;

-- Löschen nach zwölf Monaten (Datenschutzerklärung). Von Hand oder als
-- geplanter Auftrag mit dem Dienstzugang auszuführen, nie mit dem öffentlichen Schlüssel:
--   delete from public.kontaktanfragen where erstellt_am < now() - interval '12 months';
--   delete from public.demo_zugaenge   where zeit        < now() - interval '12 months';
