-- 1. jan. 2027: ugentlig gennemgang efter docs/REDAKTION.md. Rækkefølgen er den, sætningerne blev kørt i.
-- 1) Spil fra de britiske julesalgslister (Nintendo Life, 29/12), som mangler på siden. Alder og indhold hentes fra PEGI med
--    metoden i 20261219-pegi-via-pgnet.sql (net.http_get, højst 3 ad gangen, derefter v2_tmp_pegi_gem()).
insert into v2.daekningsliste(navn, kind, gruppe, soeg, aldersgruppe, aliaser)
select n, 'spil', 'Aktuelle spil jan. 2027', s, a, '{}'::text[] from (values
  ($t$Just Dance: Decades of Hits$t$, array[$t$Just Dance: Decades of Hits$t$, $t$Just Dance Decades of Hits$t$], 'børn'),
  ($t$Rayman Legends Retold$t$, array[$t$Rayman Legends Retold$t$, $t$Rayman Legends: Retold$t$], 'børn'),
  ($t$Wobbly Life$t$, array[$t$Wobbly Life$t$], 'børn'),
  ($t$Let's Sing 2027$t$, array[$t$Let's Sing 2027$t$], 'børn'),
  ($t$Minecraft Dungeons II$t$, array[$t$Minecraft Dungeons II$t$, $t$Minecraft Dungeons 2$t$], 'børn'),
  ($t$LEGO Batman: Legacy of the Dark Knight$t$, array[$t$LEGO Batman: Legacy of the Dark Knight$t$, $t$LEGO Batman Legacy of the Dark Knight$t$], 'børn'),
  ($t$Marvel's Wolverine$t$, array[$t$Marvel's Wolverine$t$], 'ældre'),
  ($t$Football Manager 27$t$, array[$t$Football Manager 27$t$, $t$Football Manager 2027$t$], 'børn')
) v(n, s, a) where not exists (select 1 from v2.daekningsliste l where lower(l.navn)=lower(v.n));
