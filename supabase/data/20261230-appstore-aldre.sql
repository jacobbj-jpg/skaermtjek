-- App Store-aldre 30/12-2026 (PO ja): teksterne nævnte Apples gamle aldre (9+, 12+, 17+). Køres EFTER appstore-sync?side=1 (v17),
-- som har hentet de nye aldre til fact 'alder'. Kun tal af formen "N+" rettes, og kun når de afviger fra App Store-siden.
-- Alle forekomster af "N+" i de berørte tekster er set igennem 30/12: de er alle App Store-aldre. Se dem igennem igen, før filen genbruges.
begin;
create temp table nye on commit drop as
  select f.title_id, f.value->>'tekst' as ny from v2.facts f join v2.titles t on t.id = f.title_id
  where f.field = 'alder' and f.source = 'App Store-side' and t.age_source like 'App Store:%';

-- Profilteksterne: "App Store 12+", "App Store angiver aldersgrænsen 9+", "(17+)" osv.
update v2.enrichment e set content = regexp_replace(e.content::text, '\y(4|9|12|17)\+', n.ny, 'g')::jsonb
from nye n where n.title_id = e.title_id and n.ny not in ('4+') and e.content::text ~ '\y(4|9|12|17)\+' and e.content::text ~ 'App Store';
-- Resuméerne: "App Store 12+. Gratis ..."
update v2.ai_ratings r set summary = regexp_replace(r.summary, '\y(4|9|12|17)\+', n.ny, 'g')
from nye n where n.title_id = r.title_id and n.ny not in ('4+') and r.summary ~ 'App Store.*\y(4|9|12|17)\+';
-- Poppy Playtime: PEGI har fortsat 12, men App Store har nu 13.
update v2.enrichment set content = replace(content::text, 'PEGI har også 12.', 'PEGI har 12.')::jsonb
where title_id = (select id from v2.titles where appstore_id = '1610947489');
-- Facitlisten (samme tal som tests/facitliste.json).
update v2.facitliste set forventet_alder = 13, tjekket = date '2026-12-30' where titel in ('Roblox', 'Brawl Stars');
commit;
