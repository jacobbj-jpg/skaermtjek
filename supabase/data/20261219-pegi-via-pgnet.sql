-- 19. dec. 2026: PEGI-data uden PO's pc. Edge-funktionen v2-pegi får 403 fra pegi.info, men pg_net (databasens egen
-- http-klient) får svar. Siderne hentes med net.http_get (højst 3 ad gangen, ellers 429), og hvert spil parses her i SQL
-- på samme måde som parse() i supabase/functions/v2-pegi/index.ts og gemmes som i v2-pegi (titel, aliaser, fact 'pegi',
-- platform_items). Intet skrives af AI.
--
-- 1) Hent:   insert into v2._pegi_hent(navn, q, req) select l.navn, l.soeg[1],
--              net.http_get('https://pegi.info/search-pegi', params:=jsonb_build_object('q', l.soeg[1]), timeout_milliseconds:=15000)
--            from v2.daekningsliste l where l.id in (...);
-- 2) Vent ~10 s, gentag for de næste 3.
-- 3) select v2_tmp_pegi_gem();  (funktionerne herunder oprettes midlertidigt og slettes igen til sidst)

create table if not exists v2._pegi_hent(id serial primary key, navn text, q text, req bigint);

create or replace function public.v2_tmp_pegi_norm(s text) returns text language sql immutable as $$
  select trim(regexp_replace(lower(replace(replace(replace(replace(s,'&#039;',''''),'&amp;','&'),'’',''''),'®','')), '[^a-z0-9æøåéü]+', ' ', 'g')) $$;

create or replace function public.v2_tmp_pegi_strip(h text) returns text language sql immutable as $$
  select trim(regexp_replace(replace(replace(replace(replace(regexp_replace(h, '<[^>]+>', ' ', 'g'), '&amp;','&'), '&#039;',''''), '&apos;',''''), '&quot;','"'), '\s+', ' ', 'g')) $$;

create or replace function public.v2_tmp_pegi_parse(a text) returns jsonb language plpgsql immutable as $$
declare j jsonb; desc_da jsonb := '{"violence":"vold","bad-language":"stærkt sprog","bad_language":"stærkt sprog","horror":"uhygge","fear":"frygt","sex":"sex","drugs":"stoffer",
  "discrimination":"diskrimination","gambling":"gambling","in-game-purchase":"køb i spillet","in-game-purchases":"køb i spillet"}';
  blk text; h text; res jsonb := '{}';
begin
  foreach h in array array['Advice for consumers','Brief outline of the game','Content specific issues'] loop
    blk := substring(substr(a, nullif(strpos(a, '<h3>'||h||'</h3>'),0)) from '<div class="content-main">(.*?)</div>');
    res := res || jsonb_build_object(h, case when blk is null then null else public.v2_tmp_pegi_strip(blk) end);
  end loop;
  return jsonb_build_object(
    'titel', trim(regexp_replace(replace(replace(replace(substring(a from '<h3>([^<]*)</h3>'),'&#039;',''''),'&amp;','&'),'&quot;','"'), '[®™]|\s+', ' ', 'g')),
    'alder', (substring(a from 'age_threshold_icons/(\d+)\.png'))::int,
    'udgiver', nullif(trim(replace(substring(a from '<span class="publisher">([^<]*)</span>'),'&amp;','&')),''),
    'beskrivere', coalesce((select jsonb_agg(jsonb_build_object('kode', m[1], 'en', replace(m[2],'&#039;',''''), 'da', coalesce(desc_da->>m[1], lower(m[2])))) from regexp_matches(a, 'category_threshold_icons/([\w-]+)\.png" alt="([^"]*)"', 'g') m), '[]'),
    'tilfaeldige', a ~* 'category_threshold_icons/[\w-]+\.png" alt="[^"]*random',
    'platforme', coalesce((select jsonb_agg(jsonb_build_object('kode', case when m[1] ~ 'playstation' then 'playstation' when m[1] ~ 'xbox' then 'xbox' when m[1] ~ 'nintendo|switch' then 'nintendo' when m[1] ~ 'pc|windows|steam' then 'pc' end,
        'navn', trim(replace(m[2],'&amp;','&')), 'dato', m[3])) from regexp_matches(a, '<div class="icon-([\w-]+)">([^<]*?)(?: - (\d{2}/\d{2}/\d{4}))?</div>', 'g') m), '[]'),
    'raad', res->>'Advice for consumers', 'oversigt', res->>'Brief outline of the game', 'indhold', res->>'Content specific issues');
end $$;

-- Gemmer hvert spil på must-have-listen, hvis PEGI-titel matcher præcist (som pick() i v2-pegi).
create or replace function public.v2_tmp_pegi_gem() returns setof text language plpgsql as $$
declare r record; g jsonb; tid uuid; appid text; src text; beskr text; url text; al text; d text[];
begin
  for r in select distinct on (l.navn) l.navn, l.soeg, l.aliaser, a
    from v2.daekningsliste l join v2._pegi_hent h on h.navn=l.navn join net._http_response x on x.id=h.req and x.status_code=200,
      lateral unnest((string_to_array(substr(x.content, strpos(x.content,'<main')), '<article class="game">'))[2:]) a
    where l.kind='spil' and public.v2_tmp_pegi_norm(substring(a from '<h3>([^<]*)</h3>')) in (select public.v2_tmp_pegi_norm(s) from unnest(l.soeg) s)
      and a ~ 'age_threshold_icons/\d+\.png'
      and not exists (select 1 from v2.facts f join v2.title_aliases ta on ta.title_id=f.title_id where f.field='pegi' and f.fetched_at > now() - interval '25 days'
        and lower(ta.alias) = any(select lower(s) from unnest(l.soeg) s))
    order by l.navn, length(a) desc
  loop
    g := public.v2_tmp_pegi_parse(r.a);
    select array_agg(distinct x) into d from (select b->>'da' x from jsonb_array_elements(g->'beskrivere') b) z;
    if (g->>'tilfaeldige')::boolean then d := array_replace(d, 'køb i spillet', 'køb i spillet (inkl. tilfældige genstande)'); end if;
    src := 'PEGI ' || (g->>'alder') || coalesce(' · ' || array_to_string(d, ', '), '');
    beskr := 'Spil' || coalesce(' til ' || (select string_agg(distinct regexp_replace(p->>'navn', ' - .*', ''), ', ') from jsonb_array_elements(g->'platforme') p), '')
      || '. PEGI ' || (g->>'alder') || coalesce(': ' || array_to_string(d, ', '), '') || '.' || coalesce(' Udgiver: ' || (g->>'udgiver') || '.', '');
    url := 'https://pegi.info/search-pegi?q=' || replace(replace(replace(g->>'titel',' ','%20'),'&','%26'),':','%3A');
    select t.id, t.appstore_id into tid, appid from v2.titles t left join v2.title_aliases ta on ta.title_id=t.id
      where t.kind in ('spil','app') and t.status <> 'skjult' and (lower(t.title_da) = any(select lower(x) from unnest(array[g->>'titel', r.navn] || r.soeg) x)
        or lower(ta.alias) = any(select lower(x) from unnest(array[g->>'titel', r.navn] || r.soeg) x))
      order by (t.kind='spil') desc limit 1;
    if tid is null then
      insert into v2.titles(kind, title_da, min_age, age_source, description, description_source, status)
        values ('spil', r.navn, (g->>'alder')::int, src, beskr, 'PEGI', 'kandidat') returning id into tid;
    elsif appid is not null then
      update v2.titles set kind='spil', updated_at=now() where id=tid;
    else
      update v2.titles set kind='spil', min_age=greatest(coalesce(min_age,0), (g->>'alder')::int), age_source=src,
        description=coalesce(description, beskr), description_source=coalesce(description_source,'PEGI'), updated_at=now() where id=tid;
    end if;
    foreach al in array (select array_agg(distinct x) from unnest(array[g->>'titel', r.navn] || r.soeg || coalesce(r.aliaser,'{}')) x where x is not null) loop
      insert into v2.title_aliases(title_id, alias, source) values (tid, al, 'PEGI') on conflict do nothing;
    end loop;
    delete from v2.facts where title_id=tid and field='pegi';
    insert into v2.facts(title_id, field, value, source, source_url) values (tid, 'pegi', g, 'PEGI', url);
    insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
      select k, 'pegi:' || public.v2_tmp_pegi_norm(g->>'titel'), tid, g->>'titel', 'spil', url,
        jsonb_build_object('kilde','PEGI','platforme',(select jsonb_agg(p) from jsonb_array_elements(g->'platforme') p where p->>'kode'=k))
      from (select distinct p->>'kode' k from jsonb_array_elements(g->'platforme') p where p->>'kode' is not null) z
      on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id, raw=excluded.raw;
    return next r.navn || ' -> ' || (g->>'titel') || ' (' || src || ')';
  end loop;
end $$;

-- Oprydning, når alle spil er hentet:
-- drop function public.v2_tmp_pegi_gem(); drop function public.v2_tmp_pegi_parse(text); drop function public.v2_tmp_pegi_strip(text);
-- drop function public.v2_tmp_pegi_norm(text); drop table v2._pegi_hent;

-- Rettelse af ældre PEGI-fakta: koderne bad_language og horror blev før vist på engelsk ("bad language", "horror").
update v2.facts f set value = jsonb_set(f.value, '{beskrivere}', (select jsonb_agg(case b->>'kode' when 'bad_language' then b || '{"da":"stærkt sprog"}'
    when 'horror' then b || '{"da":"uhygge"}' else b end) from jsonb_array_elements(f.value->'beskrivere') b))
  where f.field='pegi' and f.value->'beskrivere' @> '[{"kode":"bad_language"}]' or f.field='pegi' and f.value->'beskrivere' @> '[{"kode":"horror"}]';
update v2.titles set age_source = replace(replace(age_source, 'bad language', 'stærkt sprog'), 'horror', 'uhygge'),
    description = replace(replace(description, 'bad language', 'stærkt sprog'), ': horror', ': uhygge')
  where age_source ~ 'PEGI .*(bad language|horror)';
