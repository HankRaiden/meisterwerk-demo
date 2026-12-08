-- Die Datenbank prüft die E-Mail-Adresse so streng wie der Browser
-- (web/js/zugang.js, emailMangel): Form, keine Beispiel-Adresse, keine
-- Wegwerf-Adresse. Ein Test hält Liste und Muster gleich.

create function public.email_sauber(p_email text) returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_wegwerf constant text[] := array['10minutemail.com', '10minutemail.de', '10minutemail.net', '1secmail.com', '1secmail.net', '1secmail.org', '20minutemail.com', 'anonbox.net', 'burnermail.io', 'byom.de', 'crazymailing.com', 'discard.email', 'discardmail.com', 'discardmail.de', 'dispostable.com', 'dropmail.me', 'einrot.com', 'emailfake.com', 'emailondeck.com', 'emltmp.com', 'fakeinbox.com', 'fakemail.net', 'getnada.com', 'grr.la', 'guerrillamail.biz', 'guerrillamail.com', 'guerrillamail.de', 'guerrillamail.info', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com', 'harakirimail.com', 'inboxkitten.com', 'jetable.org', 'luxusmail.org', 'mail-temp.com', 'mailcatch.com', 'maildrop.cc', 'mailexpire.com', 'mailinator.com', 'mailinator.net', 'mailnesia.com', 'mailnull.com', 'mailsac.com', 'mintemail.com', 'minuteinbox.com', 'moakt.com', 'mohmal.com', 'muellmail.com', 'mvrht.net', 'mytemp.email', 'nada.email', 'pokemail.net', 'sharklasers.com', 'sofort-mail.de', 'spam4.me', 'spambog.com', 'spambog.de', 'spambog.ru', 'spamgourmet.com', 'spoofmail.de', 'temp-mail.de', 'temp-mail.io', 'temp-mail.org', 'tempail.com', 'tempinbox.com', 'tempmail.com', 'tempmail.net', 'tempmail.plus', 'tempmailo.com', 'tempr.email', 'throwawaymail.com', 'tmail.ws', 'tmpmail.net', 'tmpmail.org', 'trash-mail.com', 'trash-mail.de', 'trashmail.com', 'trashmail.de', 'trashmail.net', 'trbvm.com', 'wegwerfemail.de', 'wegwerfmail.de', 'wegwerfmail.net', 'wegwerfmail.org', 'yopmail.com', 'yopmail.fr', 'yopmail.net', 'zehnminutenmail.de'];
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_name text;
  v_haus text;
  v_endung text;
begin
  if v_email = '' or char_length(v_email) > 254 or v_email !~ '^[^@]+@[^@]+$' then
    return false;
  end if;
  v_name := split_part(v_email, '@', 1);
  v_haus := split_part(v_email, '@', 2);
  v_endung := substring(v_haus from '[^.]+$');
  if char_length(v_name) > 64
    or v_name !~ '^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*$'
    or v_haus !~ '^([a-z0-9äöüß]([a-z0-9äöüß-]*[a-z0-9äöüß])?\.)+[a-zäöüß]{2,24}$'
    or exists (select 1 from unnest(string_to_array(v_haus, '.')) as glied where char_length(glied) > 63)
  then
    return false;
  end if;
  -- Adressen, die niemandem gehören.
  if v_email = 'name@firma.de'
    or v_endung in ('test', 'example', 'invalid', 'localhost', 'local')
    or v_haus ~ '(^|\.)example\.(com|org|net)$'
  then
    return false;
  end if;
  -- Dienste für Wegwerf-Adressen, auch mit vorangestelltem Namen.
  if exists (select 1 from unnest(v_wegwerf) as w where v_haus = w or right(v_haus, char_length(w) + 1) = '.' || w) then
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.email_sauber(text) from public, anon, authenticated;

-- Kontaktanfrage: wie zuvor, mit der strengen Prüfung der Adresse.
create or replace function public.kontakt_senden(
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
    or not public.email_sauber(v_email)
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

-- Zugang zur Demo: wie zuvor, mit der strengen Prüfung der Adresse.
create or replace function public.demo_zugang(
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
    or not public.email_sauber(v_email)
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
