-- Gennemgang af udvalget (docs/REDAKTION.md). Kun læsning. Kør hver forespørgsel for sig i Supabase.

-- 0) Toplister fra App Store Danmark. Kør først denne, vent ca. 10 sekunder, og kør så 1).
--    (net.http_get henter kun; svarene slettes automatisk efter nogle timer.)
select net.http_get(u) from unnest(array[
  'https://itunes.apple.com/dk/rss/topfreeapplications/limit=100/genre=6014/json',        -- gratis spil
  'https://itunes.apple.com/dk/rss/topgrossingapplications/limit=100/genre=6014/json',    -- spil, der tjener mest
  'https://itunes.apple.com/dk/rss/toppaidapplications/limit=100/genre=6014/json',        -- betalte spil
  'https://itunes.apple.com/dk/rss/topfreeapplications/limit=100/json']) u;               -- alle gratis apps

-- 1) Hvad ligger på toplisterne, men ikke på siden? De fleste er til voksne. Vælg kun det, børn og unge bruger.
with r as (select id rid, content::jsonb j from net._http_response
    where status_code=200 and created > now() - interval '30 minutes' and content like '{"feed"%'),
e as (select rid, x.o, x.e->'id'->'attributes'->>'im:id' aid, x.e->'im:name'->>'label' navn, x.e->'category'->'attributes'->>'label' kategori
    from r, jsonb_array_elements(j->'feed'->'entry') with ordinality x(e,o))
select aid, min(navn) navn, min(kategori) kategori, min(o) bedste_plads, count(*) lister from e
where not exists (select 1 from v2.titles t where t.appstore_id=e.aid) group by aid order by min(o) limit 120;

-- 2) Kendte titler på must-have-listen, der stadig mangler.
select l.navn, l.kind, l.gruppe, l.pegi_ikke_fundet::date ikke_hos_pegi from v2.daekning() d
join v2.daekningsliste l using (navn, kind, gruppe) where d.title_id is null and l.kind not like '%udgaaet' order by l.gruppe, l.navn;

-- 3) Køen: hvad venter, hvor længe, og hvad mangler? 'klar' kan få et resumé med det samme.
select case when t.min_age is null then 'mangler alder'
            when 'ingen aktiv platform' = any(t.qa_fejl) then 'kan ikke ses nogen steder'
            when 'ingen beskrivelse' = any(t.qa_fejl) then 'mangler beskrivelse' else 'klar' end trin,
  t.kind, t.title_da, t.min_age, current_date - t.created_at::date dage,
  (select string_agg(distinct p.platform, ',') from v2.platform_items p where p.title_id=t.id and p.active) hvor,
  (select (f.value->>'vote_count')::int from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' limit 1) kendt
from v2.titles t where t.status='kandidat' order by 1, kendt desc nulls last, dage desc;

-- 4) Alder, der ser for lav ud: siden siger højst 7 år, uden dansk mærke, men mindst fire af ti andre lande siger 12 eller mere,
--    eller et naboland ligger mindst 5 år over. Ret min_age og age_source i en datafil, når kilderne er enige.
with t as (select t.*, (select f.value->'certificeringer' from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' order by f.fetched_at desc limit 1) c
  from v2.titles t where t.status='godkendt' and t.kind in ('film','serie') and coalesce(t.min_age,0) <= 7)
select t.kind, t.title_da, t.min_age, t.age_source, n.hoeje, m.maks nabo, m.hvem, t.c from t
left join lateral (select count(*) hoeje from jsonb_each_text(case when jsonb_typeof(t.c)='object' then t.c end) x(land, v)
  where land in ('SE','NO','FI','DE','NL','GB','IE','FR','ES','PL') and v2.cert_alder(v) >= 12) n on true
left join lateral v2.nabo_max(t.id) m on true
where not (coalesce(t.c,'{}'::jsonb) ? 'DK') and t.age_source not like 'DR:%' and (n.hoeje >= 4 or m.maks - coalesce(t.min_age,0) >= 5);

-- 5) Små børn: action eller spænding uden vurdering af vold og uhygge.
select * from v2.qa_smaa() where skal_ses_efter;

-- 6) Udvalgets størrelse og tilgang.
select kind, count(*) filter (where status='godkendt') paa_siden, count(*) filter (where status='kandidat') i_koe,
  count(*) filter (where status='godkendt' and created_at > now() - interval '30 days') nye_30_dage from v2.titles group by 1 order by 1;
