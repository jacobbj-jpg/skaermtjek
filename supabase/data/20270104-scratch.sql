-- Godkendt af ejeren 29. dec. 2026. Køres FØRST, når udgivelsen mandag 4. jan. 2027 er i luften: den gamle app skriver
-- "Hent i App Store" på alle apps. Rækkefølge: migrationen 20261229180000_platform_web.sql -> denne fil -> v2.qa_run() -> export-site.
-- Scratch: gratis hjemmeside, ikke en app i App Store. Kilde: scratch.mit.edu/help/about og /help/parents.
do $$ declare tid uuid; begin
  select title_id into tid from v2.platform_items where platform='web' and external_id='scratch.mit.edu';
  if tid is null then
    insert into v2.titles(kind,title_da,min_age,age_source,description,description_source,status)
    values ('app','Scratch',8,'Scratch: lavet især til 8 til 16 år','Scratch is designed especially for ages 8 to 16, but is used by people of all ages.','Scratch','kandidat') returning id into tid;
    insert into v2.platform_items(platform,external_id,title_id,raw_title,item_type,url)
    values ('web','scratch.mit.edu',tid,'Scratch','app','https://scratch.mit.edu/');
    insert into v2.facts(title_id,field,value,source,source_url)
    values (tid,'app_fakta','{"pris_tekst":"Free","udgiver":"Scratch Foundation"}','Scratch','https://scratch.mit.edu/help/about/');
  end if;
  insert into v2.enrichment(title_id,content,sources) values (tid,
    $j${"kort":"Barnet laver sine egne spil, historier og animationer ved at sætte kodeklodser sammen i browseren.","app":{"oever":["Programmering","Kreativitet","Logik"],"maalalder":[8,16],"kraever_laesning":true},"temaer":["Programmering","Byg selv"],"godt":[{"titel":"Gratis","tekst":"Scratch stilles gratis til rådighed, ifølge Scratch."},{"titel":"Lavet til alderen","tekst":"Lavet især til 8 til 16 år, ifølge Scratch."}],"opmaerksom":[{"titel":"Fællesskab på nettet","tekst":"Børn kan dele projekter og skrive kommentarer. Der er et filter mod grimt sprog, og man kan anmelde indhold, ifølge Scratch.","kategori":"kontakt_fremmede"}],"tryg":["Programmet kan hentes og bruges uden at være med i fællesskabet på nettet, ifølge Scratch."],"snak_om":["Vil du vise mig dit projekt?"]}$j$::jsonb,
    '[{"navn":"Scratch","url":"https://scratch.mit.edu/help/parents/"}]')
  on conflict (title_id) do update set content=excluded.content, sources=excluded.sources, created_at=now();
  perform v2.r2_set(tid,'Gratis: barnet laver egne spil og historier med kodeklodser i browseren.',
    '{"kontakt_fremmede":[1,"Kommentarer og deling (Scratch)"],"koeb_reklamer":[0,"Gratis (Scratch)"]}'::jsonb,'{}'::jsonb,array['Scratch']);
  perform v2.godt_saet(tid,'laererigt','Lærer at tænke kreativt og systematisk (Scratch)');
end $$;
