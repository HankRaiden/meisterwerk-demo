-- Bestätigungs-Mail für die E-Mail-Schranke (Entscheidung vom 8. Dezember 2026).
-- Die Demo öffnet sich wie zuvor sofort. Jeder neue Eintrag bekommt einen
-- Schlüssel. Die Edge Function „bestaetigung“ verschickt damit die Bitte um
-- Bestätigung. Werbung darf nur bekommen, wer bestätigt hat: Dann ist
-- bestaetigt_am gesetzt.

create extension if not exists pg_net;
create extension if not exists pg_cron with schema pg_catalog;

alter table public.demo_zugaenge
  add column schluessel text unique check (schluessel ~ '^[0-9a-f]{64}$'),
  add column bestaetigt_am timestamptz,
  add column mail_am timestamptz,
  add column mail_versuche integer not null default 0;

-- Zugang zur Demo: wie zuvor, dazu der Schlüssel für die Bestätigung.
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
  v_schluessel text;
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

  -- Eine Bitte um Bestätigung je Adresse: keine, wenn sie schon bestätigt ist, und keine zweite innerhalb von sieben Tagen.
  if not exists (
    select 1 from public.demo_zugaenge
    where email = v_email
      and (bestaetigt_am is not null or (schluessel is not null and zeit > now() - interval '7 days'))
  ) then
    v_schluessel := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  end if;

  insert into public.demo_zugaenge (email, geraet, einwilligung, schluessel) values (v_email, p_geraet, v_einwilligung, v_schluessel);
end;
$$;

-- Der Klick auf der Seite /bestaetigen. Der erste Zeitpunkt bleibt stehen, auch beim zweiten Klick.
create function public.demo_bestaetigen(p_schluessel text) returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(p_schluessel, '') !~ '^[0-9a-f]{64}$' then
    return 'unbekannt';
  end if;
  update public.demo_zugaenge set bestaetigt_am = coalesce(bestaetigt_am, now()) where schluessel = p_schluessel;
  if found then
    return 'bestaetigt';
  end if;
  return 'unbekannt';
end;
$$;

-- Stößt den Versand an, wenn etwas offen ist. Der Aufruf trägt keine Daten:
-- Die Edge Function holt sich die offenen Einträge selbst.
create function public.bestaetigung_anstossen() returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.demo_zugaenge w
    where w.schluessel is not null and w.bestaetigt_am is null and w.mail_am is null and w.mail_versuche < 3
      and w.zeit > now() - interval '7 days'
  ) then
    return;
  end if;
  perform net.http_post(
    url := 'https://zdouexuexpgbyjclahlb.supabase.co/functions/v1/bestaetigung',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-region', 'eu-central-1'),
    timeout_milliseconds := 60000
  );
exception
  when others then
    null; -- Der Zugang zur Demo darf nie am Versand scheitern.
end;
$$;

create function public.demo_zugaenge_nach_eintrag() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.bestaetigung_anstossen();
  return null;
end;
$$;

create trigger demo_zugaenge_mail
  after insert on public.demo_zugaenge
  for each row
  when (new.schluessel is not null)
  execute function public.demo_zugaenge_nach_eintrag();

-- Gibt der Edge Function die nächsten offenen Einträge und merkt sie als
-- verschickt vor. Grenzen: 10 je Lauf, 30 je Stunde, 150 je Tag.
create function public.bestaetigung_offen() returns table (id uuid, email text, schluessel text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_frei integer;
begin
  v_frei := least(10,
    30 - (select count(*) from public.demo_zugaenge s where s.mail_am > now() - interval '1 hour'),
    150 - (select count(*) from public.demo_zugaenge t where t.mail_am > now() - interval '1 day'));
  if v_frei <= 0 then
    return;
  end if;
  return query
    update public.demo_zugaenge z set mail_am = now()
    where z.id in (
      select w.id from public.demo_zugaenge w
      where w.schluessel is not null and w.bestaetigt_am is null and w.mail_am is null and w.mail_versuche < 3
        and w.zeit > now() - interval '7 days'
      order by w.zeit
      limit v_frei
      for update skip locked
    )
    returning z.id, z.email, z.schluessel;
end;
$$;

-- Die E-Mail ging nicht hinaus: Der Eintrag ist wieder offen. Lag es an der
-- Adresse, zählt das als Fehlversuch; nach drei Versuchen ist Schluss.
create function public.bestaetigung_zurueck(p_id uuid, p_zaehlen boolean) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.demo_zugaenge
    set mail_am = null, mail_versuche = mail_versuche + case when p_zaehlen then 1 else 0 end
    where id = p_id and bestaetigt_am is null;
end;
$$;

revoke all on function public.demo_bestaetigen(text) from public, anon, authenticated;
revoke all on function public.bestaetigung_anstossen() from public, anon, authenticated;
revoke all on function public.demo_zugaenge_nach_eintrag() from public, anon, authenticated;
revoke all on function public.bestaetigung_offen() from public, anon, authenticated;
revoke all on function public.bestaetigung_zurueck(uuid, boolean) from public, anon, authenticated;

grant execute on function public.demo_bestaetigen(text) to anon;
grant execute on function public.bestaetigung_offen() to service_role;
grant execute on function public.bestaetigung_zurueck(uuid, boolean) to service_role;

-- Alle 15 Minuten: Was beim ersten Mal nicht hinausging, wird nachgeholt.
select cron.schedule('bestaetigung-nachsenden', '*/15 * * * *', $cron$select public.bestaetigung_anstossen()$cron$);
