-- Datarettelse 16/12-2026: Minecraft-spillet (App Store id 479516143) hed "Minecraft: Dream it, Build it!" efter App Stores
-- butiksnavn. PEGI og konsolbutikkerne kalder det "Minecraft". Butiksnavnet bevares som alias, så søgning stadig finder det.
-- appstore-sync overskriver ikke title_da for eksisterende titler.
insert into v2.title_aliases(title_id, alias, lang, source)
select t.id, 'Minecraft: Dream it, Build it!', 'en', 'App Store' from v2.titles t
where t.appstore_id = '479516143'
  and not exists (select 1 from v2.title_aliases a where a.title_id = t.id and a.alias = 'Minecraft: Dream it, Build it!');
update v2.titles set title_da = 'Minecraft', updated_at = now()
where appstore_id = '479516143' and title_da = 'Minecraft: Dream it, Build it!';
