-- pg_net gehört nicht ins Schema public (Hinweis der Sicherheitsprüfung von Supabase).
-- Seine Funktionen liegen unverändert im Schema net.
drop extension pg_net;
create extension pg_net with schema extensions;
