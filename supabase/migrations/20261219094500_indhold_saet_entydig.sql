-- indhold_saet: titler med samme navn (fx Hotel Transylvania som film og serie) blev før skrevet på den første række,
-- fordi SELECT INTO uden STRICT altid giver row_count 1. Nu tælles rækkerne først, og en variant med kind kan vælge rigtigt.
create or replace function v2.indhold_saet(p_titel text, p_punkter jsonb, p_niveau jsonb, p_kind text)
 returns text
 language plpgsql
 set search_path to ''
as $function$
declare w record; n int; kilde text; pk jsonb;
begin
  select count(*) into n from v2.wiki_handling wh join v2.titles t on t.id = wh.title_id
   where t.title_da = p_titel and wh.handling is not null and (p_kind is null or t.kind = p_kind);
  if n <> 1 then return case when n = 0 then 'ikke fundet: ' else 'flere titler med navnet (angiv kind): ' end || p_titel; end if;
  select wh.*, t.title_da into w from v2.wiki_handling wh join v2.titles t on t.id = wh.title_id
   where t.title_da = p_titel and wh.handling is not null and (p_kind is null or t.kind = p_kind);
  kilde := case w.sprog when 'da' then 'Wikipedia (dansk)' else 'Wikipedia (engelsk)' end;
  select jsonb_agg(p || jsonb_build_object('kilde', kilde, 'url', w.url, 'dato', to_char(w.hentet, 'YYYY-MM-DD'), 'officiel', false))
    into pk from jsonb_array_elements(p_punkter) p;
  delete from v2.facts where title_id = w.title_id and field = 'indhold_berigelse';
  insert into v2.facts(title_id, field, value, source, source_url)
  values (w.title_id, 'indhold_berigelse', jsonb_build_object('punkter', pk, 'niveau', p_niveau, 'side', w.side), 'Wikipedia (ikke officiel)', w.url);
  return 'ok';
end $function$;

create or replace function v2.indhold_saet(p_titel text, p_punkter jsonb, p_niveau jsonb)
 returns text
 language sql
 set search_path to ''
as $function$ select v2.indhold_saet(p_titel, p_punkter, p_niveau, null) $function$;
