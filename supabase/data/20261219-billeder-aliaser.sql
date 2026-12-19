-- 19. dec. 2026: officielle navne som aliaser, så v2-billeder finder spillenes cover hos IGDB.
-- (IGDB kalder dem "Just Dance 2026 Edition" og "Mario Strikers: Battle League", som også er Nintendos/Ubisofts egne navne.)
insert into v2.title_aliases(title_id, alias, source)
select t.id, a.alias, 'IGDB' from (values
  ('Just Dance 2026', 'Just Dance 2026 Edition'),
  ('Mario Strikers: Battle League Football', 'Mario Strikers: Battle League')
) a(titel, alias) join v2.titles t on t.title_da=a.titel and t.kind='spil'
on conflict do nothing;
-- 5 apps, der ikke længere er på toplisterne, havde intet ikon i platform_items.raw (hentet før ikonet kom med i v9).
-- Rettet med itunes.apple.com/lookup (via pg_net) og lagt i raw.icon; v2-billeder tog dem derefter.
