-- UDKAST, 29. dec. 2026: flere lærerige apps og spil, især til 10-15 år. IKKE KØRT. Kræver ejerens ja.
-- Baggrund: filteret "Lærerigt" viser de samme 11 apps til 10, 13 og 15 år, og ingen spil har mærket.
-- Rækkefølge: kør migrationen 20261229180000_platform_web.sql -> deploy appstore-sync v16 og kør den (og ?side=1)
--   -> denne fil -> select v2.qa_run(); -> export-site. Filen stopper, hvis en titel mangler.
do $$ begin
  if (select count(*) from v2.titles where appstore_id in ('873943739','617098629','805869467','629375826','950795722','576588894','895485086','936966570','908519492','1005098334')) < 10
  then raise exception 'Kør appstore-sync v16 først: ikke alle 10 apps findes i v2.titles'; end if;
  if (select count(*) from v2.titles where kind='spil' and title_da in ('Kerbal Space Program','Big Brain Academy: Brain vs. Brain')) <> 2
  then raise exception 'Kerbal Space Program og Big Brain Academy skal findes præcis én gang'; end if;
  if not exists (select 1 from v2.platforms where code='web') then raise exception 'Kør migrationen med platformen web først'; end if;
end $$;

-- 1. Nye titler fra App Store: profil og vurdering. Kilde: App Store-teksten og Apples aldersgrænse.
with d(appstore_id, c, resume, w) as (values
('908519492', $j${"kort":"Man lærer at programmere i Swift ved at løse opgaver og bygge sine egne apps på en iPad.","app":{"oever":["Programmering","Logik"],"maalalder":[8,108],"kraever_laesning":true},"temaer":["Programmering","Byg selv"],"godt":[{"titel":"Fra 8 år","tekst":"Apple skriver, at den passer til begyndere fra 8 år."},{"titel":"Ingen forkundskaber","tekst":"Kræver ingen erfaring med kode, ifølge App Store-teksten."}],"opmaerksom":[{"titel":"Kun iPad","tekst":"Kan ikke bruges på iPhone.","kategori":"andet"},{"titel":"Ikke på dansk","tekst":"Dansk er ikke blandt sprogene i App Store.","kategori":"andet"}],"tryg":["Ingen særlige trin."],"snak_om":["Hvad vil du gerne bygge?"]}$j$, 'Gratis app fra Apple, hvor man lærer at programmere på en iPad.', '{}'),
('1005098334', $j${"kort":"Gådespil, hvor man styrer en kontormedarbejder med små programmer og lærer, hvordan en computer tænker.","app":{"oever":["Programmering","Logik","Problemløsning"],"kraever_laesning":true},"temaer":["Gåder","Programmering"],"godt":[{"titel":"Programmering som gåder","tekst":"Udvikleren kalder programmering for gådeløsning."}],"opmaerksom":[{"titel":"Tegneserievold","tekst":"App Store angiver sjælden tegneserievold og aldersgrænsen 9+.","kategori":"vold"},{"titel":"Koster penge","tekst":"Spillet købes i App Store.","kategori":"andet"}],"tryg":["Slå køb i apps fra under Skærmtid."],"snak_om":["Kan du vise mig, hvordan dit program virker?"]}$j$, 'App Store 9+. Gådespil, der viser, hvordan programmering virker.', '{"vold":[1,"Sjælden tegneserievold (App Store)"]}')
), e as (
  insert into v2.enrichment(title_id, content, sources)
  select t.id, d.c::jsonb, jsonb_build_array(jsonb_build_object('navn','App Store','url','https://apps.apple.com/dk/app/id'||d.appstore_id))
  from d join v2.titles t on t.appstore_id=d.appstore_id
  on conflict (title_id) do update set content=excluded.content, sources=excluded.sources, created_at=now()
)
select v2.r2_set(t.id, d.resume, d.w::jsonb, '{}'::jsonb, array['App Store']) from d join v2.titles t on t.appstore_id=d.appstore_id;

-- 2. Scratch: gratis hjemmeside, ikke en app i App Store. Kilde: scratch.mit.edu/help/about og /help/parents.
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
end $$;

-- 3. Mærket "Lærerigt". Grunden nævner altid kilden i parentes (kravet i v2.godt_saet).
select v2.godt_saet(t.id,'laererigt',d.g) from (values
 ('873943739','Lærer procedurer, løkker og betingelser (App Store)'),
 ('617098629','Lærer grundlaget i programmering (App Store)'),
 ('805869467','Trin for trin-forløb i programmering (App Store)'),
 ('629375826','Lærer skakkens regler og strategi (App Store)'),
 ('950795722','Matematikopgaver undervejs i spillet (App Store)'),
 ('576588894','Viser stjerner, planeter og satellitter (App Store)'),
 ('895485086','Lærer at løse problemer og programmere (App Store)'),
 ('936966570','Forsøg med kraft og bevægelse (App Store)'),
 ('908519492','Lærer programmering i Swift (App Store)'),
 ('1005098334','Programmering som gåder (App Store)')) d(a,g) join v2.titles t on t.appstore_id=d.a;
select v2.godt_saet(t.id,'laererigt',d.g) from (values
 ('Kerbal Space Program','Raketter efter realistisk fysik (Epic Games Store)'),
 ('Big Brain Academy: Brain vs. Brain','Øver hukommelse, analyse og regning (Nintendo)'),
 ('Scratch','Lærer at tænke kreativt og systematisk (Scratch)')) d(n,g) join v2.titles t on t.title_da=d.n and t.kind in ('spil','app');
