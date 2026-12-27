-- SkærmTjeks pg_cron-jobs, som de står i Supabase 27. december 2026 (select * from cron.job).
-- Dokumentation og genopretning: filen køres ikke automatisk. Tiderne er UTC.
-- Alle jobs kalder edge functions med anon-nøglen fra Vault (skaermtjek_anon_key). Ingen nøgler står i filen.
-- saxo-bro og stemning (job 1-3) er et andet projekt og er ikke med her.
--
-- Hvis et job skal ændres: ret det her i en PR først, og kør derefter cron.schedule(...) i Supabase.

-- Hjælper, så hvert job kun er én linje. Opret den kun, hvis jobs skal genskabes.
create or replace function pg_temp.kald(fn text) returns text language sql as $$
  select format($f$select net.http_post(url:='https://numlafmwxgffshqcjxuc.supabase.co/functions/v1/%s', headers:=jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='skaermtjek_anon_key'),'Content-Type','application/json'), body:='{}'::jsonb, timeout_milliseconds:=150000)$f$, fn)
$$;

-- Dagligt: hvad ligger på DR og på streamingtjenesterne lige nu, og derefter nyt katalog til appen
select cron.schedule('v2-dr-catalog-daily',       '17 3 * * *',      pg_temp.kald('dr-catalog-sync'));
select cron.schedule('v2-streaming-daily',        '47 4 * * *',      pg_temp.kald('v2-streaming'));
select cron.schedule('v2-export-site-daily',      '13 6 * * *',      replace(pg_temp.kald('export-site'), '150000', '120000'));

-- Månedlig dataindsamling (den 1.-5.)
select cron.schedule('v2-appstore-monthly',       '47 3 1 * *',      pg_temp.kald('appstore-sync'));
select cron.schedule('v2-tmdb-enrich-monthly',    '23 4 1-3 * *',    pg_temp.kald('tmdb-enrich'));
select cron.schedule('v2-tmdb-discover-monthly',  '7 5 1 * *',       pg_temp.kald('v2-tmdb-discover?max=40'));
select cron.schedule('v2-tmdb-dansk-monthly',     '17 5 1 * *',      pg_temp.kald('v2-tmdb-discover?dansk=1&max=60'));
select cron.schedule('v2-tmdb-musthave-monthly',  '37 5 1 * *',      pg_temp.kald('v2-tmdb-discover?musthave=1'));
select cron.schedule('v2-tmdb-certs-monthly',     '47 5 1,2 * *',    pg_temp.kald('v2-tmdb-certs?max=200'));
select cron.schedule('v2-pegi-monthly',           '47 */2 1-2 * *',  pg_temp.kald('v2-pegi?max=10'));
select cron.schedule('v2-appstore-side-monthly',  '17 * 2 * *',      pg_temp.kald('appstore-sync?side=1'));
select cron.schedule('v2-felter-monthly',         '53 * 2-3 * *',    pg_temp.kald('v2-felter'));
select cron.schedule('v2-youtube-monthly',        '27 5 3,4 * *',    pg_temp.kald('v2-youtube?opdag=1'));
select cron.schedule('v2-billeder-monthly',       '37 5 3 * *',      pg_temp.kald('v2-billeder?max=400'));
select cron.schedule('v2-tmdb-verify-monthly',    '3 5 4-5 * *',     pg_temp.kald('tmdb-enrich?verify=1'));
select cron.schedule('v2-tmdb-refresh-monthly',   '33 5 4-9 * *',    pg_temp.kald('tmdb-enrich?refresh=1'));
select cron.schedule('v2-wiki-monthly',           '27 6 4 * *',      replace(pg_temp.kald('v2-wiki?max=60'), '150000', '300000'));
select cron.schedule('v2-dr-afsnit-monthly',      '53 5 5 * *',      pg_temp.kald('v2-dr-afsnit?max=100'));
select cron.schedule('v2-igdb-tekst-monthly',     '7 6 5 * *',       pg_temp.kald('v2-igdb-tekst'));

-- Kvalitetstjek (den 10., før dagens eksport)
select cron.schedule('v2-qa-monthly',             '43 5 10 * *',     'select v2.qa_run();');

-- Ugentligt (mandag)
select cron.schedule('v2-dr-aktuelt-weekly',      '23 5 * * 1',      replace(pg_temp.kald('dr-catalog-sync?aktuelt=1'), '150000', '120000'));

-- Slået fra i Supabase (active = false):
-- select cron.schedule('v2-ai-rate-monthly', '43 * 1-2 * *', pg_temp.kald('ai-rate'));
