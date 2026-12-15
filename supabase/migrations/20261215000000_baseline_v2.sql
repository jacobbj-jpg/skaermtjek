-- Baseline: SkærmTjeks database (skemaet v2), som den så ud i Supabase 15. december 2026.
--
-- Hentet fra Supabases katalog (pg_get_functiondef, pg_get_viewdef, pg_get_constraintdef) i projektet
-- numlafmwxgffshqcjxuc. Den erstatter de 21 migrationer, der kun lå i Supabases historik, fordi en del
-- ændringer var lavet direkte i SQL og aldrig kom med i historikken (fx viewet v2.e2_koe, tabellen
-- v2.daekningsliste, kolonnen titles.youtube_id og flere funktioner).
--
-- VIGTIGT: Kør ikke denne fil mod produktionen. Alt her findes allerede dér. Hvis Supabase CLI senere
-- skal bruges, markeres filen som kørt med: supabase migration repair --status applied 20261215000000
--
-- Ikke med her: data (fx de 235 rækker i v2.daekningsliste og alle titler), det gamle sites tabeller i
-- public/archive, og saxo-bro/stemning (et andet projekt). pg_cron-jobbene står i supabase/cron.sql.

create schema if not exists v2;
revoke all on schema v2 from anon, authenticated;
comment on schema v2 is 'Ny datamodel for skaermtjek.dk (fra 2026-12). Fakta fra kilder, aldrig fra AI.';

create sequence if not exists v2.daekningsliste_id_seq;

-- ---------------------------------------------------------------- Tabeller

create table v2.platforms (
  code text not null,
  name text not null,
  constraint platforms_pkey PRIMARY KEY (code)
);
alter table v2.platforms enable row level security;

create table v2.titles (
  id uuid default gen_random_uuid() not null,
  kind text not null,
  title_da text not null,
  original_title text,
  min_age integer,
  age_source text,
  description text,
  description_source text,
  tmdb_id integer,
  tmdb_type text,
  tmdb_match text,
  igdb_id integer,
  appstore_id text,
  status text default 'kandidat'::text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  qa_fejl text[],
  qa_tjekket timestamp with time zone,
  youtube_id text,
  constraint titles_youtube_id_key UNIQUE (youtube_id),
  constraint titles_pkey PRIMARY KEY (id),
  constraint titles_kind_check CHECK ((kind = ANY (ARRAY['film'::text, 'serie'::text, 'spil'::text, 'app'::text, 'platform'::text, 'kanal'::text]))),
  constraint titles_min_age_check CHECK (((min_age >= 0) AND (min_age <= 18))),
  constraint titles_status_check CHECK ((status = ANY (ARRAY['kandidat'::text, 'godkendt'::text, 'skjult'::text]))),
  constraint titles_tmdb_match_check CHECK ((tmdb_match = ANY (ARRAY['auto'::text, 'godkendt'::text, 'ingen'::text, 'afvist'::text]))),
  constraint titles_tmdb_type_check CHECK ((tmdb_type = ANY (ARRAY['movie'::text, 'tv'::text])))
);
alter table v2.titles enable row level security;

create table v2.title_aliases (
  title_id uuid not null,
  alias text not null,
  lang text,
  source text not null,
  constraint title_aliases_pkey PRIMARY KEY (title_id, alias)
);
alter table v2.title_aliases enable row level security;

create table v2.platform_items (
  platform text not null,
  external_id text not null,
  title_id uuid,
  raw_title text not null,
  item_type text,
  category text,
  url text,
  rating_code text,
  description text,
  raw jsonb,
  first_seen date default CURRENT_DATE not null,
  last_seen date default CURRENT_DATE not null,
  active boolean default true not null,
  constraint platform_items_pkey PRIMARY KEY (platform, external_id)
);
alter table v2.platform_items enable row level security;

create table v2.facts (
  id bigint generated always as identity not null,
  title_id uuid not null,
  field text not null,
  value jsonb,
  source text not null,
  source_url text,
  fetched_at timestamp with time zone default now() not null,
  constraint facts_pkey PRIMARY KEY (id)
);
alter table v2.facts enable row level security;

create table v2.sync_runs (
  id bigint generated always as identity not null,
  job text not null,
  started_at timestamp with time zone default now() not null,
  finished_at timestamp with time zone,
  status text default 'kører'::text not null,
  items_seen integer,
  new_items integer,
  gone_items integer,
  message text,
  constraint sync_runs_pkey PRIMARY KEY (id),
  constraint sync_runs_status_check CHECK ((status = ANY (ARRAY['kører'::text, 'ok'::text, 'stoppet'::text, 'fejl'::text, 'advarsel'::text, 'delvis'::text])))
);
alter table v2.sync_runs enable row level security;

create table v2.search_misses (
  id bigint generated always as identity not null,
  query text not null,
  created_at timestamp with time zone default now() not null,
  constraint search_misses_pkey PRIMARY KEY (id)
);
alter table v2.search_misses enable row level security;

create table v2.ai_ratings (
  title_id uuid not null,
  facts_hash text not null,
  model text not null,
  summary text,
  watch jsonb default '{}'::jsonb not null,
  positives jsonb default '{}'::jsonb not null,
  sources text[] default '{}'::text[] not null,
  created_at timestamp with time zone default now() not null,
  constraint ai_ratings_pkey PRIMARY KEY (title_id)
);
alter table v2.ai_ratings enable row level security;

create table v2.enrichment (
  title_id uuid not null,
  version text default 'e1'::text not null,
  content jsonb not null,
  sources jsonb default '[]'::jsonb not null,
  made_by text default 'claude-max'::text not null,
  facts_hash text,
  created_at timestamp with time zone default now() not null,
  constraint enrichment_pkey PRIMARY KEY (title_id)
);
alter table v2.enrichment enable row level security;

create table v2.facitliste (
  title_id uuid not null,
  titel text not null,
  forventet_alder integer,
  forventet_watch jsonb not null,
  forventet_platforme text[] not null,
  tjekket_af text default 'Claude (projektleder)'::text not null,
  tjekket date default CURRENT_DATE not null,
  note text,
  constraint facitliste_pkey PRIMARY KEY (title_id)
);
alter table v2.facitliste enable row level security;

create table v2.daekningsliste (
  id integer default nextval('v2.daekningsliste_id_seq'::regclass) not null,
  navn text not null,
  kind text not null,
  gruppe text not null,
  soeg text[] not null,
  aldersgruppe text default 'børn'::text,
  aliaser text[] default '{}'::text[],
  pegi_ikke_fundet timestamp with time zone,
  constraint daekningsliste_navn_kind_key UNIQUE (navn, kind),
  constraint daekningsliste_pkey PRIMARY KEY (id)
);
alter sequence v2.daekningsliste_id_seq owned by v2.daekningsliste.id;

create table v2.wiki_handling (
  title_id uuid not null,
  wikidata text,
  sprog text,
  side text,
  url text,
  handling text,
  laengde integer,
  hentet timestamp with time zone default now(),
  fejl text,
  constraint wiki_handling_pkey PRIMARY KEY (title_id)
);
alter table v2.wiki_handling enable row level security;

-- Sikkerhedskopier fra 14/12, før r2-vurderingerne.
create table v2.ai_ratings_backup_2026_12_14 (
  title_id uuid,
  facts_hash text,
  model text,
  summary text,
  watch jsonb,
  positives jsonb,
  sources text[],
  created_at timestamp with time zone
);
alter table v2.ai_ratings_backup_2026_12_14 enable row level security;

create table v2.enrichment_backup_2026_12_14 (
  title_id uuid,
  version text,
  content jsonb,
  sources jsonb,
  made_by text,
  facts_hash text,
  created_at timestamp with time zone
);
alter table v2.enrichment_backup_2026_12_14 enable row level security;

-- ---------------------------------------------------------------- Fremmednøgler og indeks

alter table v2.ai_ratings add constraint ai_ratings_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id) ON DELETE CASCADE;
alter table v2.enrichment add constraint enrichment_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id) ON DELETE CASCADE;
alter table v2.facitliste add constraint facitliste_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id) ON DELETE CASCADE;
alter table v2.facts add constraint facts_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id) ON DELETE CASCADE;
alter table v2.platform_items add constraint platform_items_platform_fkey FOREIGN KEY (platform) REFERENCES v2.platforms(code);
alter table v2.platform_items add constraint platform_items_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id) ON DELETE SET NULL;
alter table v2.title_aliases add constraint title_aliases_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id) ON DELETE CASCADE;
alter table v2.wiki_handling add constraint wiki_handling_title_id_fkey FOREIGN KEY (title_id) REFERENCES v2.titles(id);

CREATE INDEX facts_title_idx ON v2.facts USING btree (title_id, field);
CREATE INDEX title_aliases_alias_idx ON v2.title_aliases USING btree (lower(alias));
CREATE UNIQUE INDEX titles_tmdb_uq ON v2.titles USING btree (tmdb_type, tmdb_id) WHERE (tmdb_id IS NOT NULL);

comment on table v2.ai_ratings is 'AI-vurdering bygget udelukkende paa hentede fakta. Uden faktuelt grundlag = null (ikke vurderet).';
comment on table v2.daekningsliste is 'Must-have: de mest kendte titler blandt danske børn. Dækning måles med v2.daekning().';

-- Faste platforme (stamdata, som koden forventer findes).
insert into v2.platforms(code, name) values
  ('drtv','DR TV'),('netflix','Netflix'),('disney','Disney+'),('viaplay','Viaplay'),('tv2play','TV 2 Play'),
  ('hbomax','HBO Max'),('skyshowtime','SkyShowtime'),('appstore','App Store'),('primevideo','Prime Video'),
  ('appletv','Apple TV+'),('nordiskfilmplus','Nordisk Film+'),('filmstriben','Filmstriben'),('googleplay','Google Play'),
  ('playstation','PlayStation'),('xbox','Xbox'),('nintendo','Nintendo Switch'),('pc','PC'),('sfanytime','SF Anytime'),
  ('blockbuster','Blockbuster'),('rakuten','Rakuten TV'),('youtube','YouTube')
on conflict (code) do nothing;

-- ---------------------------------------------------------------- Funktioner
-- Bemærk: 9 af funktionerne har ikke fast search_path. Det rettes i den næste migration.

CREATE OR REPLACE FUNCTION v2.cert_alder(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Officielt aldersmærke som tal: "7", "K-7", "Från 11 år" → tal; mærker til alle (A, Btl, S, T, AL) → 0; andet → null.
  select case when c ~ '\d' then (regexp_match(c, '(\d+)'))[1]::int
              when c ~* '^(a|btl|s|t|al|tilladt.*|alle)$' then 0 end $function$
;

CREATE OR REPLACE FUNCTION v2.clean_dr_description(raw text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  s text := btrim(regexp_replace(coalesce(raw, ''), '\s*Udløber:.*$', '', 's'));
  cut int;
begin
  if s = '' or s ilike 'Ingen beskrivelse%' then return null; end if;
  if length(raw) >= 255 and s !~ '[.!?…")]$' then
    -- Sidste sætningsafslutning efter mindst 60 tegn.
    cut := length(s) - coalesce(length(substring(reverse(s) from '^[^.!?]*')), 0);
    if cut >= 60 then
      s := left(s, cut);
    else
      s := regexp_replace(s, '\s+\S*$', '') || ' …';
    end if;
  end if;
  return s;
end $function$
;

CREATE OR REPLACE FUNCTION v2.eu_alder(c jsonb)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  -- Reserve-alder når der hverken er dansk eller nordisk mærkning: næststrengeste af europæiske mærkninger (DE, NL, BE, PL, ES, IT, IE, CZ, GB), mindst to lande.
  with v as (
    select case k
      when 'DE' then case when val ~ '^\d+$' then val::int end
      when 'PL' then case when val ~ '^\d+$' then val::int end
      when 'NL' then case when val='AL' then 0 when val ~ '^\d+$' then val::int end
      when 'BE' then case when val='AL' then 0 when val ~ '^\d+$' then val::int end
      when 'ES' then case when val='TP' then 0 when val ~ '^\d+$' then val::int end
      when 'IT' then case when val='T' then 0 when val='VM14' then 14 when val='VM18' then 18 end
      when 'IE' then case when val='G' then 0 when val ~ '^\d+$' then val::int end
      when 'CZ' then case when val ~ '^\d+\+?$' then replace(val,'+','')::int end
      when 'GB' then case when val='U' then 0 when val ~ '^\d+A?$' then regexp_replace(val,'A','')::int end
    end a
    from jsonb_each_text(c) as e(k,val)
  ), s as (select a, row_number() over (order by a desc) rn, count(*) over () n from v where a is not null)
  select a from s where n >= 2 and rn = 2
$function$
;

CREATE OR REPLACE FUNCTION v2.nabo_max(p_id uuid)
 RETURNS TABLE(maks integer, hvem text)
 LANGUAGE sql
 STABLE
AS $function$
  -- Strengeste enkelte nabo-mærkning (SE/NO/FI via TMDB) og hvilke lande der har den. Bruges til "Se sammen" for de mindste, når kun ét land er strengere.
  with c as (select k, v, v2.cert_alder(v) a from v2.facts f, jsonb_each_text(f.value->'certificeringer') e(k, v)
             where f.title_id=p_id and f.field='tmdb_detaljer' and jsonb_typeof(f.value->'certificeringer')='object' and k in ('SE','NO','FI'))
  select max(a), (select string_agg(case k when 'SE' then 'Sverige' when 'NO' then 'Norge' else 'Finland' end || ' ' || v, ', ') from c c2 where c2.a = (select max(a) from c))
  from c where a is not null having max(a) > 0
$function$
;

CREATE OR REPLACE FUNCTION v2.nordisk_alder(p_id uuid)
 RETURNS TABLE(alder integer, tekst text)
 LANGUAGE sql
 STABLE
AS $function$
  -- Nabolandenes mærkning (SE, NO, FI) fra TMDB, vist sammen med DK. alder = næststrengeste nabo-mærkning (mindst to lande enige), eller den eneste, hvis kun ét naboland har mærket.
  -- Bruges kun, når den danske alder er "alle" (A): så højst 7 (Medierådets "frarådes under 7"); uden dansk mærkning uden loft (se export-site).
  with c as (select k, v, v2.cert_alder(v) a from v2.facts f, jsonb_each_text(f.value->'certificeringer') e(k, v)
             where f.title_id=p_id and f.field='tmdb_detaljer' and jsonb_typeof(f.value->'certificeringer')='object' and k in ('DK','SE','NO','FI')),
  n as (select a, row_number() over (order by a desc) rn, count(*) over () cnt from c where k<>'DK' and a is not null)
  select (select a from n where rn = case when cnt>=2 then 2 else 1 end limit 1),
         (select string_agg(k || ' ' || v, ' · ' order by array_position(array['DK','SE','NO','FI'], k)) from c where a is not null)
  where exists (select 1 from n)
$function$
;

CREATE OR REPLACE FUNCTION v2.daekning()
 RETURNS TABLE(navn text, kind text, gruppe text, title_id uuid, status text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select d.navn, d.kind, d.gruppe, m.id, m.status from v2.daekningsliste d
  left join lateral (select t.id, t.status from v2.titles t left join v2.title_aliases a on a.title_id=t.id
    where (t.kind=d.kind or (d.kind in ('app','spil') and t.kind in ('app','spil')))
      and (lower(t.title_da)=any(select lower(x) from unnest(d.soeg) x) or lower(t.original_title)=any(select lower(x) from unnest(d.soeg) x) or lower(a.alias)=any(select lower(x) from unnest(d.soeg) x))
    order by (t.status='godkendt') desc limit 1) m on true order by d.gruppe, d.navn $function$
;

CREATE OR REPLACE FUNCTION v2.qa_fejl_for(t v2.titles)
 RETURNS text[]
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select array_remove(array[
    case when not exists (select 1 from v2.platform_items p where p.title_id=t.id and p.active) and not ks.ja then 'ingen aktiv platform' end,
    case when t.min_age is null and not ks.ja then 'ingen alder' end,
    case when t.description is null and not exists (select 1 from v2.enrichment e where e.title_id=t.id) then 'ingen beskrivelse' end,
    case when t.description ~* 'Udløber:|Ingen beskrivelse' then 'beskidt beskrivelse' end,
    case when t.tmdb_match = 'auto' then 'TMDB-match ikke tjekket' end,
    case when r.title_id is null then 'ingen AI-vurdering' end,
    case when r.title_id is not null and r.model is distinct from 'claude-max r2' then 'AI-vurdering efter gamle regler' end,
    case when r.summary is null or length(r.summary) > 110 then 'resumé mangler eller for langt' end,
    case when r.watch::text ~ 'Mærket til alle' then 'begrundelse uden fakta' end,
    case when coalesce(r.summary,'') || coalesce(r.watch::text,'') || coalesce(r.positives::text,'') || coalesce(e.content::text,'') ~* 'anbefal' then 'ordet anbefal' end
  ], null)
  from (select exists (select 1 from v2.facts f where f.title_id=t.id and f.field='kun_soegning') as ja) ks
  left join v2.ai_ratings r on r.title_id = t.id
  left join v2.enrichment e on e.title_id = t.id
$function$
;

CREATE OR REPLACE FUNCTION v2.facit_afvigelser()
 RETURNS TABLE(titel text, felt text, forventet text, faktisk text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select f.titel, 'alder', f.forventet_alder::text, t.min_age::text
    from v2.facitliste f join v2.titles t on t.id=f.title_id where t.min_age is distinct from f.forventet_alder
  union all
  select f.titel, 'watch:'||k, f.forventet_watch->>k, r.watch->k->>'level'
    from v2.facitliste f left join v2.ai_ratings r on r.title_id=f.title_id,
    unnest(array['uhygge','vold','sprog','koeb_reklamer','kontakt_fremmede']) k
    where (f.forventet_watch->>k) is distinct from (r.watch->k->>'level')
  union all
  select f.titel, 'platform', array_to_string(f.forventet_platforme,','), coalesce((select string_agg(p.platform,',' order by p.platform) from v2.platform_items p where p.title_id=f.title_id and p.active),'')
    from v2.facitliste f
    where exists (select unnest(f.forventet_platforme) except select p.platform from v2.platform_items p where p.title_id=f.title_id and p.active)
  union all
  select f.titel, 'status', 'godkendt', t.status from v2.facitliste f join v2.titles t on t.id=f.title_id where t.status <> 'godkendt'
$function$
;

CREATE OR REPLACE FUNCTION v2.qa_smaa()
 RETURNS TABLE(title_id uuid, titel text, dr_alder integer, flag text, skal_ses_efter boolean)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  -- Eftersyn af titler, der vises for 2-6-årige (godkendte og importerede kandidater).
  with base as (
    select t.id, t.title_da, t.min_age, r.watch,
      (select f.value #>> '{}' from v2.facts f where f.title_id=t.id and f.field='dk_alder' order by f.fetched_at desc limit 1) dk,
      (select f.value->'genres' from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' order by f.fetched_at desc limit 1) genres,
      (select n.alder from v2.nordisk_alder(t.id) n) nabo
    from v2.titles t left join v2.ai_ratings r on r.title_id=t.id
    where (t.status='godkendt' or (t.status='kandidat' and coalesce(t.description,'')<>'')) and t.kind in ('film','serie') and coalesce(t.min_age,0) <= 6),
  b2 as (select *, coalesce(dk ~ '^\d+$' and dk::int > coalesce(min_age,0), false) strengere,
                   coalesce(min_age,0)=0 and not coalesce(dk ~ '^\d+$' and dk::int > 0, false) and coalesce(nabo,0) > 0 nabo_hoejere from base)
  select id, title_da, min_age, 'Dansk mærkning ' || dk || ' år er strengere end DR. Eksporten bruger den strengeste automatisk', false
    from b2 where strengere
  union all
  select id, title_da, min_age, 'Tilladt for alle i DK, men nabolandene sætter ' || least(7,nabo) || ' år. Eksporten bruger det automatisk', false
    from b2 where nabo_hoejere
  union all
  select id, title_da, min_age, 'Action/spænding i TMDB-genre, men hverken vold eller uhygge er vurderet', true
    from b2 where not strengere and min_age is not null and not (nabo_hoejere and least(7,nabo) >= 7)
      and coalesce(genres ?| array['Action og eventyr','Action','Thriller','Krig','Krig og politik','Gyser','Krimi','Mysterium'], false)
      and (watch->'vold'->>'level') is null and (watch->'uhygge'->>'level') is null
  union all
  select id, title_da, min_age, 'Nabolandene sætter 7+ år, men hverken vold eller uhygge er vurderet', true
    from b2 where not strengere and not nabo_hoejere and coalesce(min_age,0) > 0 and coalesce(nabo,0) >= 7
      and not coalesce(genres ?| array['Action og eventyr','Action','Thriller','Krig','Krig og politik','Gyser','Krimi','Mysterium'], false)
      and (watch->'vold'->>'level') is null and (watch->'uhygge'->>'level') is null
$function$
;
revoke all on function v2.qa_smaa() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION v2.qa_run()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare res jsonb; afv int; smaa int;
begin
  update v2.titles t set qa_fejl = v2.qa_fejl_for(t), qa_tjekket = now(),
    status = case when cardinality(v2.qa_fejl_for(t)) = 0 then 'godkendt' else 'kandidat' end
  where t.status <> 'skjult';
  select count(*) into afv from v2.facit_afvigelser();
  select count(*) into smaa from v2.qa_smaa() where skal_ses_efter;
  select jsonb_build_object('godkendt', count(*) filter (where status='godkendt'), 'kandidat', count(*) filter (where status='kandidat'), 'skjult', count(*) filter (where status='skjult'), 'facit_afvigelser', afv, 'smaa_boern_til_eftersyn', smaa)
    into res from v2.titles;
  insert into v2.sync_runs(job, finished_at, status, items_seen, new_items, message)
    values ('qa', now(), case when afv = 0 and smaa = 0 then 'ok' else 'advarsel' end, (res->>'godkendt')::int + (res->>'kandidat')::int, (res->>'godkendt')::int, 'QA: ' || res::text);
  return res;
end $function$
;

CREATE OR REPLACE FUNCTION v2.r2_set(p_id uuid, p_summary text, p_w jsonb, p_p jsonb, p_src text[], p_kat text[] DEFAULT NULL::text[])
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w jsonb := '{}'; p jsonb := '{}'; k text; i int; old jsonb;
begin
  if length(p_summary) > 110 then raise exception 'resume for langt (%): %', length(p_summary), p_summary; end if;
  select positives into old from v2.ai_ratings where title_id = p_id;
  foreach k in array array['uhygge','vold','sprog','koeb_reklamer','kontakt_fremmede'] loop
    w := w || jsonb_build_object(k, case when p_w ? k then jsonb_build_object('level',(p_w->k->>0)::int,'grund',p_w->k->>1) else '{"level":null}'::jsonb end);
  end loop;
  foreach k in array array['laererigt','roligt_tempo','faelles'] loop
    p := p || jsonb_build_object(k, case when p_p ? k then jsonb_build_object('ja',true,'grund',p_p->>k) else '{"ja":null}'::jsonb end);
  end loop;
  -- Nye mærker (14/12): sættes med v2.godt_saet; bevares ved ny r2, medmindre de gives her.
  foreach k in array array['dansk_tale','foelelser','kreativt','bevaegelse'] loop
    if p_p ? k then p := p || jsonb_build_object(k, jsonb_build_object('ja',true,'grund',p_p->>k));
    elsif old ? k then p := p || jsonb_build_object(k, old->k); end if;
  end loop;
  insert into v2.ai_ratings(title_id,facts_hash,model,summary,watch,positives,sources)
  values (p_id,'r2','claude-max r2',p_summary,w,p,p_src)
  on conflict (title_id) do update set facts_hash=excluded.facts_hash, model=excluded.model, summary=excluded.summary,
    watch=excluded.watch, positives=excluded.positives, sources=excluded.sources, created_at=now();
  if p_kat is not null then
    for i in 1..array_length(p_kat,1) loop
      update v2.enrichment set content = jsonb_set(content, array['opmaerksom',(i-1)::text,'kategori'], to_jsonb(p_kat[i]))
      where title_id=p_id and jsonb_array_length(content->'opmaerksom') >= i;
    end loop;
  end if;
end $function$
;
revoke all on function v2.r2_set(uuid,text,jsonb,jsonb,text[],text[]) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION v2.godt_saet(p_id uuid, p_key text, p_grund text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if p_key not in ('laererigt','roligt_tempo','faelles','dansk_tale','foelelser','kreativt','bevaegelse') then raise exception 'ukendt maerke: %', p_key; end if;
  if p_grund is not null and p_grund !~ '\(.+\)' then raise exception 'grunden skal naevne kilden i parentes: %', p_grund; end if;
  update v2.ai_ratings set positives = coalesce(positives,'{}'::jsonb) || jsonb_build_object(p_key,
    case when p_grund is null then '{"ja":null}'::jsonb else jsonb_build_object('ja',true,'grund',p_grund) end)
  where title_id = p_id;
  if not found then raise exception 'titlen har ingen r2-vurdering: %', p_id; end if;
end $function$
;

CREATE OR REPLACE FUNCTION v2.kanal_watch_youtube(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
-- Opmærksomhedspunkter for en YouTube-kanal, kun ud fra YouTubes egne data (mærket "lavet til børn", #reklame, titlerne på de seneste 25 videoer).
with f as (select value v from v2.facts where title_id=p_id and field='youtube_kanal' limit 1),
t as (select x->>'titel' titel from f, jsonb_array_elements(coalesce(f.v->'seneste','[]')) x),
u as (select count(*) n, min(titel) eks from t where titel ~* '(uhygg|scary|horror|haunted|hjemsøgt|nightmare|jumpscare|anomal|creepy|monster|horrif|frygt)'),
g as (select count(*) n, min(titel) eks from t where titel ~* '(gta|grand theft|call of duty|warzone|red dead|the last of us)')
select jsonb_strip_nulls(jsonb_build_object(
  'uhygge', case when (select n from u) > 0 then jsonb_build_array(case when (select n from u) >= 4 then 2 else 1 end,
     format('%s af de seneste %s videotitler handler om noget uhyggeligt, fx "%s" (YouTube)', (select n from u), (select count(*) from t), left((select eks from u), 60))) end,
  'vold', case when (select n from g) > 0 then jsonb_build_array(1,
     format('%s af de seneste videoer handler om spil med PEGI 18, fx "%s" (YouTube, PEGI)', (select n from g), left((select eks from g), 60))) end,
  'koeb_reklamer', case when coalesce((f.v->>'reklame_i_seneste')::int,0) > 0 then jsonb_build_array(case when (f.v->>'reklame_i_seneste')::int >= 5 then 2 else 1 end,
     format('#reklame i %s af de seneste 25 videoer (YouTube)', f.v->>'reklame_i_seneste')) end,
  'kontakt_fremmede', case when not coalesce((f.v->>'lavet_til_boern')::boolean, false) then jsonb_build_array(1,
     'Ikke lavet til børn ifølge YouTube, så kommentarer og chat kan være slået til (YouTube)')
     else jsonb_build_array(0, 'Lavet til børn: YouTube slår kommentarer fra (YouTube)') end
)) from f $function$
;

CREATE OR REPLACE FUNCTION v2.kanal_watch(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
-- Opmærksomhedspunkter for en YouTube-kanal: v2.kanal_watch_youtube (kun YouTubes egne data), men et højere niveau,
-- der allerede er sat i r2 (fx ud fra undertekster i kanal_berigelse), beholdes. Funktionen sænker aldrig et niveau.
with ny as (select coalesce(v2.kanal_watch_youtube(p_id), '{}'::jsonb) w),
gl as (select a.watch w from v2.ai_ratings a where a.title_id = p_id and a.model = 'claude-max r2' order by a.created_at desc nulls last limit 1),
k as (select key from ny, jsonb_object_keys(ny.w) key union select key from gl, jsonb_object_keys(gl.w) key)
select coalesce(jsonb_object_agg(k.key,
  case when coalesce((gl.w->k.key->>'level')::int, -1) > coalesce((ny.w->k.key->>0)::int, -1)
       then jsonb_build_array((gl.w->k.key->>'level')::int, gl.w->k.key->>'grund')
       else ny.w->k.key end)
  filter (where (ny.w->k.key) is not null or (gl.w->k.key->>'level') is not null), '{}'::jsonb)
from k cross join ny left join gl on true
$function$
;

CREATE OR REPLACE FUNCTION v2.kanal_punkter_saet(p_title text, p_punkter jsonb)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
declare tid uuid; url text; gl jsonb;
begin
  select t.id, f.source_url into tid, url from v2.titles t join v2.facts f on f.title_id=t.id and f.field='youtube_kanal' where t.kind='kanal' and t.title_da=p_title and t.status<>'skjult' limit 1;
  if tid is null then raise exception 'kanal ikke fundet: %', p_title; end if;
  select value into gl from v2.facts where title_id=tid and field='kanal_berigelse' limit 1;
  -- Behold automatiske punkter; håndskrevne punkter for kanalen erstattes af de nye.
  delete from v2.facts where title_id=tid and field='kanal_berigelse';
  insert into v2.facts(title_id, field, value, source, source_url)
  values (tid, 'kanal_berigelse', jsonb_build_object('punkter', p_punkter || coalesce((select jsonb_agg(p) from jsonb_array_elements(gl->'punkter') p where (p->>'auto')::boolean), '[]'::jsonb)), 'flere', url);
end $function$
;

CREATE OR REPLACE FUNCTION v2.wiki_noegle(p_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE
AS $function$
  select string_agg(s, ' | ' order by n) from (
    select s, n from v2.wiki_handling w,
      regexp_split_to_table(w.handling, '(\.|\!|\?)\s+') with ordinality as x(s, n)
    where w.title_id = p_id and (n = 1 or s ~* '(kill|murder|die[sd]?\M|death|dead|dying|blood|gun|shoot|stab|wound|injur|attack|fight|battle|war\M|weapon|sword|bomb|explo|monster|demon|ghost|witch|curse|haunt|nightmare|terrif|scar(y|e)|frighten|horror|zombie|vampire|creature|beast|villain|evil|kidnap|captur|torture|drown|crash|fire\M|burn|poison|suicid|drunk|alcohol|drug|swear|kiss|romance|grief|mourn|funeral|orphan|abandon|divorce|bully|dræb|mord|død|dør\M|blod|skyd|angreb|kamp|krig|våben|sværd|monster|dæmon|spøgelse|heks|forbandel|mareridt|uhygge|skræm|ond\M|onde|kidnap|fange|torter|drukn|brand|gift|sorg|begravelse|forældreløs|mobb)')
  ) q
$function$
;

CREATE OR REPLACE FUNCTION v2.indhold_saet(p_titel text, p_punkter jsonb, p_niveau jsonb)
 RETURNS text
 LANGUAGE plpgsql
AS $function$
declare w record; n int; kilde text; pk jsonb;
begin
  select wh.*, t.title_da into w from v2.wiki_handling wh join v2.titles t on t.id = wh.title_id
   where t.title_da = p_titel and wh.handling is not null;
  get diagnostics n = row_count;
  if n <> 1 then return 'ikke fundet: ' || p_titel; end if;
  kilde := case w.sprog when 'da' then 'Wikipedia (dansk)' else 'Wikipedia (engelsk)' end;
  select jsonb_agg(p || jsonb_build_object('kilde', kilde, 'url', w.url, 'dato', to_char(w.hentet, 'YYYY-MM-DD'), 'officiel', false))
    into pk from jsonb_array_elements(p_punkter) p;
  delete from v2.facts where title_id = w.title_id and field = 'indhold_berigelse';
  insert into v2.facts(title_id, field, value, source, source_url)
  values (w.title_id, 'indhold_berigelse', jsonb_build_object('punkter', pk, 'niveau', p_niveau, 'side', w.side), 'Wikipedia (ikke officiel)', w.url);
  return 'ok';
end $function$
;

-- ---------------------------------------------------------------- Views

create or replace view v2.oversigt as
 SELECT t.title_da AS titel,
    t.kind AS type,
    t.min_age AS alder_fra,
    t.age_source AS alder_kilde,
    ( SELECT string_agg(DISTINCT p.platform, ', '::text) AS string_agg
           FROM v2.platform_items p
          WHERE p.title_id = t.id AND p.active) AS platforme,
    t.tmdb_match AS tmdb,
    r.summary AS ai_saetning,
    (r.watch -> 'uhygge'::text) ->> 'level'::text AS uhygge,
    (r.watch -> 'vold'::text) ->> 'level'::text AS vold,
    (r.watch -> 'sprog'::text) ->> 'level'::text AS sprog,
    (r.watch -> 'koeb_reklamer'::text) ->> 'level'::text AS koeb_reklamer,
    (r.watch -> 'kontakt_fremmede'::text) ->> 'level'::text AS kontakt_fremmede,
    ( SELECT string_agg(x.k, ', '::text) AS string_agg
           FROM jsonb_each(r.positives) x(k, v)
          WHERE (x.v ->> 'ja'::text) = 'true'::text) AS positive,
    ( SELECT f.value ->> 'sprog_dansk'::text
           FROM v2.facts f
          WHERE f.title_id = t.id AND f.field = 'app_fakta'::text
         LIMIT 1) AS app_dansk,
    ( SELECT f.value ->> 'pris_tekst'::text
           FROM v2.facts f
          WHERE f.title_id = t.id AND f.field = 'app_fakta'::text
         LIMIT 1) AS app_pris
   FROM v2.titles t
     LEFT JOIN v2.ai_ratings r ON r.title_id = t.id;

create or replace view v2.e2_koe as
 SELECT t.id,
    t.title_da,
    t.kind,
    t.min_age,
    t.age_source,
    t.description,
    d.value ->> 'year'::text AS aar,
    d.value -> 'genres'::text AS genrer,
    COALESCE((d.value ->> 'vote_count'::text)::integer, 0) AS vc,
    v.value AS varighed,
    ( SELECT string_agg(p.platform, ','::text) AS string_agg
           FROM v2.platform_items p
          WHERE p.title_id = t.id AND p.active) AS platforme,
    ib.value -> 'niveau'::text AS ib_niveau,
    ( SELECT string_agg(((x.value ->> 'emne'::text) || ': '::text) || (x.value ->> 'tekst'::text), ' || '::text) AS string_agg
           FROM jsonb_array_elements(ib.value -> 'punkter'::text) x(value)) AS ib_punkter,
    ( SELECT x.value ->> 'url'::text
           FROM jsonb_array_elements(ib.value -> 'punkter'::text) x(value)
         LIMIT 1) AS wiki_url
   FROM v2.titles t
     LEFT JOIN v2.facts d ON d.title_id = t.id AND d.field = 'tmdb_detaljer'::text
     LEFT JOIN LATERAL ( SELECT f.value
           FROM v2.facts f
          WHERE f.title_id = t.id AND f.field = 'varighed'::text
          ORDER BY (f.source <> 'DR'::text)
         LIMIT 1) v ON true
     LEFT JOIN LATERAL ( SELECT f.value
           FROM v2.facts f
          WHERE f.title_id = t.id AND f.field = 'indhold_berigelse'::text
          ORDER BY f.fetched_at DESC
         LIMIT 1) ib ON true
  WHERE t.status = 'godkendt'::text AND (t.kind = ANY (ARRAY['film'::text, 'serie'::text])) AND NOT (EXISTS ( SELECT 1
           FROM v2.enrichment e
          WHERE e.title_id = t.id));

create or replace view v2.wiki_koe as
 SELECT t.id,
    t.title_da,
    t.kind,
    t.min_age,
    w.sprog,
    w.laengde,
    w.handling,
    COALESCE((f.value ->> 'vote_count'::text)::integer, 0) AS vc
   FROM v2.wiki_handling w
     JOIN v2.titles t ON t.id = w.title_id
     LEFT JOIN v2.facts f ON f.title_id = t.id AND f.field = 'tmdb_detaljer'::text
  WHERE w.handling IS NOT NULL AND NOT (EXISTS ( SELECT 1
           FROM v2.facts x
          WHERE x.title_id = t.id AND x.field = 'indhold_berigelse'::text));

-- e2_saet bruger viewet v2.e2_koe, så den oprettes efter det.
CREATE OR REPLACE FUNCTION v2.e2_saet(p_titel text, p_kind text, p_c jsonb)
 RETURNS text
 LANGUAGE plpgsql
AS $function$
declare t record; pr text[] := '{}'; src jsonb := '[]'; m int; anim bool; pl text[]; lbl jsonb := '{"drtv":"DR TV","disney":"Disney+","netflix":"Netflix","viaplay":"Viaplay","skyshowtime":"SkyShowtime","primevideo":"Prime Video","hbomax":"HBO Max","tv2play":"TV 2 Play","appletv":"Apple TV+","nordiskfilmplus":"Nordisk Film+","filmstriben":"Filmstriben"}';
begin
  select * into t from v2.e2_koe k where k.title_da=p_titel and k.kind=p_kind;
  if not found then return 'ikke fundet: '||p_titel; end if;
  if (select count(*) from v2.titles x where x.title_da=p_titel and x.kind=p_kind and x.status='godkendt')>1 then return 'dublet: '||p_titel; end if;
  m := (t.varighed->>'min')::int;
  if m is not null then
    if p_kind='film' then pr := pr || case when m<60 then 'Kortfilm på '||m||' min' else 'Film på '||(m/60)||' t '||(m%60)||' min' end;
    else pr := pr || ('Afsnit på ca. '||m||' min'); end if;
  end if;
  anim := coalesce(t.genrer ? 'Animation', false);
  if t.aar is not null then pr := pr || (case when anim then 'Animations' else '' end || case when p_kind='film' then (case when anim then 'film' else 'Film' end) else (case when anim then 'serie' else 'Serie' end) end || ' fra '||t.aar); end if;
  pl := string_to_array(coalesce(t.platforme,''), ',');
  if 'drtv' = any(pl) then pr := pr || 'Gratis på DR TV'::text;
  elsif array_length(pl,1)=1 and lbl ? pl[1] then pr := pr || ('På '||(lbl->>pl[1]));
  elsif array_length(pl,1)>1 then pr := pr || 'Findes på flere tjenester'::text; end if;
  if 'drtv' = any(pl) then src := src || '[{"navn":"DR TV"}]'; end if;
  src := src || '[{"navn":"TMDB"}]';
  if t.wiki_url is not null and coalesce(p_c->>'_wiki','1')='1' then src := src || jsonb_build_array(jsonb_build_object('navn','Wikipedia','url',t.wiki_url)); end if;
  insert into v2.enrichment(title_id, version, content, sources, made_by)
  values (t.id, 'e2', (p_c - '_wiki') || jsonb_build_object('praktisk', to_jsonb(pr), 'priser', coalesce(p_c->'priser','[]'::jsonb)), src, 'claude-max')
  on conflict (title_id) do nothing;
  return 'ok: '||p_titel;
end $function$
;

-- ---------------------------------------------------------------- Rettigheder
-- Kun service_role (edge functions) må bruge v2. anon og authenticated har ingen adgang til skemaet.

grant usage on schema v2 to service_role;
grant all on all tables in schema v2 to service_role;
grant all on all sequences in schema v2 to service_role;
