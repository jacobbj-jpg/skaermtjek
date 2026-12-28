-- Hvor titler kan ses, tjekkes nu hver dag (DR kl. 03:17, streaming 04:47, eksport 06:13 UTC).

-- 1. Engangsoprydning: titler, der kun kan lejes/købes hos Viaplay, Amazon eller Apple, stod som om de var med i abonnementet.
--    Rækkerne bevares som inaktive. v2-streaming tænder dem igen, hvis titlen kommer med i abonnementet.
update v2.platform_items p set active = false
from v2.facts f, (values ('viaplay', array['Viaplay']), ('primevideo', array['Amazon Prime Video','Prime Video']),
  ('appletv', array['Apple TV','Apple TV+','Apple TV Plus'])) m(platform, navne)
where f.title_id = p.title_id and f.field = 'streaming_dk' and p.platform = m.platform and p.active and p.external_id like 'tmdb:%'
  and not exists (select 1 from jsonb_array_elements(coalesce(f.value->'flatrate','[]'::jsonb) || coalesce(f.value->'free','[]'::jsonb) || coalesce(f.value->'ads','[]'::jsonb)) x
    where x->>'provider_name' = any(m.navne));

-- 2. Cron-jobs: dagligt i stedet for månedligt/ugentligt. Kommandoerne genbruges uændret fra de gamle jobs.
select cron.schedule('v2-dr-catalog-daily', '17 3 * * *', command) from cron.job where jobname = 'v2-dr-catalog-monthly';
select cron.schedule('v2-streaming-daily', '47 4 * * *', replace(command, 'tmdb-enrich?refresh=1', 'v2-streaming')) from cron.job where jobname = 'v2-tmdb-refresh-monthly';
select cron.schedule('v2-export-site-daily', '13 6 * * *', command) from cron.job where jobname = 'v2-export-site-weekly';
select cron.unschedule(jobname) from cron.job where jobname in ('v2-dr-catalog-monthly', 'v2-export-site-weekly', 'v2-export-site');
