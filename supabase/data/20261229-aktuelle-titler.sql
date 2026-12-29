-- 29. dec. 2026: første gennemgang efter docs/REDAKTION.md. Rækkefølgen er den, sætningerne blev kørt i.
-- 1) Aktuelle spil, der manglede (julens salgslister og Nintendos årsliste). Alder og indhold er hentet fra PEGI med
--    metoden i 20261219-pegi-via-pgnet.sql. Rækkerne i v2.daekningsliste har gruppen 'Aktuelle spil dec. 2026':
--    Nintendo Switch Sports Resort, Tomodachi Life: Living the Dream, Star Fox, Splatoon Raiders, Rhythm Paradise Groove,
--    LEGO Party! (findes ikke hos PEGI), Bluey's Quest for the Gold Pen, Star Wars: Galactic Racer, Call of Duty: Modern Warfare 4.
--    PEGI finder kun de to Call of Duty-spil, når man søger på "Modern Warfare".
with d(navn, c, resume, faelles) as (values
($t$Nintendo Switch Sports Resort$t$, $j${"kort": "Barnet laver sin egen figur og dyster i sport som tennis, volleyball, bowling og jetski mod venner, computeren eller andre på nettet.", "tempo": {"niveau": 2, "grund": "Sportskampe"}, "priser": [], "temaer": ["Sport"], "godt": [{"titel": "Sammen", "tekst": "Man kan spille mod venner eller computeren, ifølge PEGI."}], "opmaerksom": [{"titel": "Mild vold", "tekst": "I boksning kan figurer blive slået omkuld uden synlig skade, ifølge PEGI.", "kategori": "vold"}, {"titel": "Spillere på nettet", "tekst": "Man kan spille mod andre spillere fra hele verden, ifølge PEGI.", "kategori": "kontakt_fremmede"}, {"titel": "Belønner daglig leg", "tekst": "Giver bonuspoint for at spille hver dag, og tingene i butikken skifter hver uge, ifølge PEGI.", "kategori": "andet"}], "tryg": ["På Switch: brug appen Nintendo Switch Parental Controls til aldersgrænse og spilletid."], "snak_om": ["Hvilken sport er sjovest at spille sammen?"], "praktisk": ["Nintendo Switch 2"]}$j$, $t$PEGI 7. Sportsspil med bl.a. tennis, bowling og boksning, alene eller sammen.$t$, $t$Kan spilles med venner (PEGI)$t$),
($t$Tomodachi Life: Living the Dream$t$, $j${"kort": "Barnet indretter sin egen ø og fylder den med Mii-figurer, der kan ligne familie og venner, og følger med i deres hverdag.", "tempo": {"niveau": 1, "grund": "Roligt simulationsspil"}, "priser": [], "temaer": ["Simulation", "Venskab"], "godt": [{"titel": "Til alle aldre", "tekst": "PEGI 3: ingen særlige advarsler."}], "opmaerksom": [], "tryg": ["På Switch: brug appen Nintendo Switch Parental Controls til aldersgrænse og spilletid."], "snak_om": ["Hvem fra familien skal bo på øen?"], "praktisk": ["Nintendo Switch"]}$j$, $t$PEGI 3. Indret en ø, og følg Mii-figurernes hverdag.$t$, null),
($t$Star Fox$t$, $j${"kort": "Barnet styrer et rumskib over planeter og gennem asteroidefelter og skyder fjendtlige skibe og monstre ned.", "tempo": {"niveau": 3, "grund": "Hurtigt skydespil i rummet"}, "priser": [], "temaer": ["Rummet", "Action"], "godt": [], "opmaerksom": [{"titel": "Uhyggelige monstre", "tekst": "Nogle store fjender kan virke skræmmende på mindre børn, ifølge PEGI.", "kategori": "uhygge"}, {"titel": "Mild vold", "tekst": "Fjender blinker og eksploderer, når de bliver ramt, ifølge PEGI.", "kategori": "vold"}], "tryg": ["På Switch: brug appen Nintendo Switch Parental Controls til aldersgrænse og spilletid."], "snak_om": ["Hvilken bane var sværest?"], "praktisk": ["Nintendo Switch 2"]}$j$, $t$PEGI 7. Skydespil i rummet. Nogle fjender kan virke uhyggelige.$t$, null),
($t$Splatoon Raiders$t$, $j${"kort": "Barnet udforsker mystiske øer, leder efter skatte og skyder med blæk mod fantasivæsener.", "tempo": {"niveau": 3, "grund": "Hyppige og hektiske kampe, ifølge PEGI"}, "priser": [], "temaer": ["Eventyr", "Action"], "godt": [{"titel": "Ingen synlig skade", "tekst": "Figurer forsvinder, når de bliver slået, ifølge PEGI."}], "opmaerksom": [{"titel": "Uhyggelige fjender", "tekst": "Nogle fjender kan virke skræmmende på mindre børn, ifølge PEGI.", "kategori": "uhygge"}, {"titel": "Tegneserievold", "tekst": "Hyppige og hektiske kampe med blæk mod fantasivæsener, ifølge PEGI.", "kategori": "vold"}], "tryg": ["På Switch: brug appen Nintendo Switch Parental Controls til aldersgrænse og spilletid."], "snak_om": ["Hvilken skat ledte I efter i dag?"], "praktisk": ["Nintendo Switch 2"]}$j$, $t$PEGI 7. Eventyrspil med hektiske blækkampe mod fantasivæsener.$t$, null),
($t$Rhythm Paradise Groove$t$, $j${"kort": "Barnet trykker i takt til musikken i en lang række små rytmespil.", "tempo": {"niveau": 2, "grund": "Små rytmespil"}, "priser": [], "temaer": ["Musik", "Rytme"], "godt": [{"titel": "Op til fire sammen", "tekst": "Op til fire kan spille sammen på samme konsol, ifølge PEGI."}], "opmaerksom": [{"titel": "Mild vold", "tekst": "Enkelte minispil har slag eller sværd uden synlig skade, ifølge PEGI.", "kategori": "vold"}], "tryg": ["På Switch: brug appen Nintendo Switch Parental Controls til aldersgrænse og spilletid."], "snak_om": ["Hvilken rytme var sværest at ramme?"], "praktisk": ["Nintendo Switch"]}$j$, $t$PEGI 7. Små musikspil, hvor man trykker i takt. Op til fire sammen.$t$, $t$Op til fire på samme konsol (PEGI)$t$),
($t$Bluey's Quest for the Gold Pen$t$, $j${"kort": "Bluey og Bingo jagter far gennem fantasiverdener, de selv har tegnet, for at få en guldpen tilbage. Mor hjælper undervejs.", "tempo": {"niveau": 1, "grund": "Eventyrspil"}, "priser": [], "temaer": ["Bluey", "Eventyr"], "godt": [{"titel": "Til alle aldre", "tekst": "PEGI 3: ingen særlige advarsler."}], "opmaerksom": [], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvilken verden ville du selv tegne?"], "praktisk": ["Nintendo Switch", "PlayStation", "Xbox", "PC"]}$j$, $t$PEGI 3. Eventyrspil, hvor Bluey og Bingo jagter fars guldpen.$t$, null),
($t$Star Wars: Galactic Racer$t$, $j${"kort": "Spilleren kører ræs mod rivaler på forskellige planeter i Star Wars-universet.", "tempo": {"niveau": 3, "grund": "Racerspil"}, "priser": [], "temaer": ["Star Wars", "Ræs"], "godt": [], "opmaerksom": [{"titel": "Vold i filmscener", "tekst": "Bl.a. en droide, der får sparket hovedet af, og et rumvæsen, der bliver slået ned, ifølge PEGI.", "kategori": "vold"}, {"titel": "Bandeord", "tekst": "Bandeord på engelsk, ifølge PEGI.", "kategori": "sprog"}, {"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Må der bruges penge i spillet?"], "praktisk": ["PlayStation", "Xbox", "PC"]}$j$, $t$PEGI 12. Racerspil i Star Wars-universet med nogen vold og bandeord.$t$, null),
($t$Call of Duty: Modern Warfare 4$t$, $j${"kort": "Skydespil for voksne om en krig, hvor Nordkorea invaderer Sydkorea.", "tempo": {"niveau": 3, "grund": "Skydespil"}, "priser": [], "temaer": ["Krig", "Action"], "godt": [], "opmaerksom": [{"titel": "Meget grov vold", "tekst": "Lemlæstelse og nærbilleder af vold mod mennesker, ifølge PEGI 18.", "kategori": "vold"}, {"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvad har du set eller hørt om spillet fra andre?"], "praktisk": ["PlayStation", "Xbox", "Nintendo Switch 2", "PC"]}$j$, $t$PEGI 18. Kun for voksne: krigsspil med meget grov vold.$t$, null),
($t$Call of Duty: Modern Warfare III$t$, $j${"kort": "Skydespil for voksne om krig med soldater.", "tempo": {"niveau": 3, "grund": "Skydespil"}, "priser": [], "temaer": ["Krig", "Action"], "godt": [], "opmaerksom": [{"titel": "Grov vold", "tekst": "PEGI 18 for vold.", "kategori": "vold"}, {"titel": "Stærkt sprog", "tekst": "Stærkt sprog, ifølge PEGI 18.", "kategori": "sprog"}, {"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvad har du set eller hørt om spillet fra andre?"], "praktisk": ["PlayStation", "Xbox", "PC"]}$j$, $t$PEGI 18. Kun for voksne: krigsspil med grov vold og stærkt sprog.$t$, null)
), t as (
  select distinct on (t.title_da) t.id, d.* , f.source_url from d join v2.titles t on t.title_da=d.navn and t.status<>'skjult'
    join v2.facts f on f.title_id=t.id and f.field='pegi' order by t.title_da, t.created_at
), ins as (
  insert into v2.enrichment(title_id, version, content, sources, made_by)
  select t.id, 'e2', t.c::jsonb, jsonb_build_array(jsonb_build_object('navn','PEGI','url',t.source_url)), 'claude-max' from t
  on conflict (title_id) do update set content=excluded.content, sources=excluded.sources, made_by=excluded.made_by returning title_id
)
select t.navn, v2.r2_set(t.id, t.resume,
  coalesce((select jsonb_object_agg(k, jsonb_build_array(case when tx ~* '(stærk|grov|PEGI 1[68]|lootboks)' then 2 else 1 end, g)) from (
     select distinct on (o->>'kategori') o->>'kategori' k, o->>'titel' g, (o->>'titel') || ' ' || (o->>'tekst') tx
     from jsonb_array_elements(t.c::jsonb->'opmaerksom') with ordinality x(o, i)
     where o->>'kategori' in ('uhygge','vold','sprog','koeb_reklamer','kontakt_fremmede') order by o->>'kategori', i) z), '{}'::jsonb),
  case when (t.c::jsonb->'tempo'->>'niveau')::int = 1 then jsonb_build_object('roligt_tempo', t.c::jsonb->'tempo'->>'grund') else '{}'::jsonb end
    || case when t.faelles is not null then jsonb_build_object('faelles', t.faelles) else '{}'::jsonb end,
  array['PEGI']) from t;

-- 2) Film fra DR, der ventede på et resumé. Kun ud fra DR's beskrivelse.
select t.title_da, v2.r2_set(t.id, d.r, '{}'::jsonb, '{}'::jsonb, array['DR TV']) from (values
($t$10 liv$t$,$t$En kat får ekstra liv og prøver at redde sin ejer fra hendes onde chef.$t$),
($t$Diplodocus og den mystiske Hokus Pokus$t$,$t$En lille dinosaur leder efter sine forældre, som er forsvundet.$t$),
($t$Flyvende Farmor$t$,$t$Eva og farmor tager på jagt efter farfar, der forsvandt i sin postflyver.$t$),
($t$Folk og røvere i Kardemomme By$t$,$t$Klassikeren om den fredelige by og røverne Kasper, Jesper og Jonatan.$t$),
($t$Isbjørneprinsen$t$,$t$Eventyr om Liv, der bliver ven med en isbjørn, som også er en prins.$t$),
($t$Junglebanden på nye eventyr$t$,$t$Junglebanden skal redde junglen fra en superskurks eksploderende skum.$t$),
($t$Molly og Pelle på eventyr$t$,$t$En udstillingshund og en baggårdskat rejser for at finde deres familie.$t$),
($t$Mysteriet om de forsvundne huller$t$,$t$To brødre undersøger, hvorfor alle huller i byen er forsvundet.$t$),
($t$Paddington 2$t$,$t$Paddington leder efter den perfekte gave til tante Lucy, der fylder 100 år.$t$),
($t$Paw Patrol - Ready Race Rescue$t$,$t$Marshall må overtage rattet i et stort racerløb.$t$),
($t$Ræv og Hare redder skoven$t$,$t$Ræv og Hare leder efter Ugle og opdager en ny sø i skoven.$t$),
($t$Rejsen mod nord$t$,$t$Snedronningen med mennesker: Gerda rejser gennem sneen for at redde sin ven Kai.$t$),
($t$Sirocco og vindenes verden$t$,$t$To søstre på 4 og 8 år havner inde i deres yndlingsbog.$t$)
) d(n,r) join v2.titles t on t.title_da=d.n and t.kind='film' and t.status='kandidat';

-- 3) Kendte serier uden dansk beskrivelse. Handling fra JustWatch (engelsk), gengivet på dansk.
with d(n,sti,kort,r) as (values
($t$Octonauts$t$,$t$the-octonauts$t$,$t$Otte dyr bor i en undervandsbase og tager på eventyr i havet i deres undervandsfartøjer.$t$,$t$Otte dyrevenner tager på eventyr i havet fra deres undervandsbase.$t$),
($t$Super Wings$t$,$t$super-wings$t$,$t$Jetflyet Jett flyver rundt i verden med pakker til børn og løser problemer sammen med sine venner.$t$,$t$Et lille jetfly flyver ud med pakker og løser problemer med sine venner.$t$),
($t$Mickey Mouse Racerholdet$t$,$t$mickey-and-the-roadster-racers$t$,$t$Mickey, Minnie, Pluto, Fedtmule, Andersine og Anders And kører ræs rundt i verden i biler, der kan forvandle sig.$t$,$t$Mickey og vennerne kører ræs i biler, der kan forvandle sig.$t$),
($t$Hvalpevenner$t$,$t$puppy-dog-pals$t$,$t$Mopsehvalpene Bingo og Rolly er brødre og tager på eventyr i nabolaget og ude i verden.$t$,$t$To mopsehvalpe tager på eventyr i nabolaget og ude i verden.$t$),
($t$Élite$t$,$t$elite$t$,$t$Tre unge fra arbejderklassen begynder på Spaniens fineste skole, hvor sammenstødet mellem rige og fattige elever ender i en tragedie.$t$,$t$Teenagedrama på en spansk eliteskole, hvor konflikter ender i tragedie.$t$),
($t$Superbook$t$,$t$superbook$t$,$t$To børn og deres robotven rejser i tiden og oplever fortællinger fra Bibelen.$t$,$t$To børn og en robot rejser i tiden og oplever fortællinger fra Bibelen.$t$)
), t as (select t.id, d.* from d join v2.titles t on t.title_da=d.n and t.kind='serie' and t.status='kandidat'),
ins as (insert into v2.enrichment(title_id, version, content, sources, made_by)
  select id, 'e2', jsonb_build_object('kort',kort,'godt','[]'::jsonb,'opmaerksom','[]'::jsonb,'temaer','[]'::jsonb,'snak_om','[]'::jsonb),
    jsonb_build_array(jsonb_build_object('navn','JustWatch','url','https://www.justwatch.com/dk/tv-series/'||sti)), 'claude-max' from t on conflict (title_id) do nothing returning title_id)
select n, v2.r2_set(id, r, '{}'::jsonb, '{}'::jsonb, array['JustWatch']) from t;

-- 4) Aldre. Ternet Ninja 3 manglede dansk mærke hos TMDB; SF Anytime og Apple TV viser 11.
update v2.titles set min_age=11, age_source='Dansk aldersmærke 11 (via SF Anytime)', updated_at=now() where title_da='Ternet Ninja 3' and kind='film' and min_age is null;
select v2.r2_set(id, 'Aske vil hellere være med vennerne end på ninja-missioner, og en konflikt med Marco udvikler sig.', '{}'::jsonb, '{}'::jsonb, array['TMDB']) from v2.titles where title_da='Ternet Ninja 3' and kind='film';
--    Uden dansk mærke bruger v2.nordisk_alder det laveste, når kun to nabolande har mærket. Her er de meget uenige, og resten af
--    Europa følger det strengeste. Percy Jackson stod derfor som "for alle". Aldrene bliver stående: v2-tmdb-certs sætter kun tomme.
update v2.titles set min_age=12, age_source='Ingen dansk mærkning · Norge 12, også Tyskland, Storbritannien og Holland 12 (via TMDB)', updated_at=now()
  where title_da='Percy Jackson og olymperne' and kind='serie' and min_age=0;
update v2.titles set min_age=7, age_source='Ingen dansk mærkning · Finland K7, også Spanien og Tjekkiet 7 (via TMDB)', updated_at=now()
  where title_da='Lego Ninjago: Masters of Spinjitzu' and kind='serie' and min_age=0;

-- 5) To af serierne har "Action og eventyr" som TMDB-genre og blev fanget af v2.qa_smaa. Mærkerne er sat til alle i Danmark, Norge og Tyskland.
update v2.ai_ratings r set watch = r.watch || jsonb_build_object('vold', jsonb_build_object('level',0,'grund','Mærket 0 år i Tyskland og Schweiz og TV-Y i USA (TMDB)'))
  from v2.titles t where t.id=r.title_id and t.kind='serie' and t.title_da='Octonauts';
update v2.ai_ratings r set watch = r.watch || jsonb_build_object('vold', jsonb_build_object('level',0,'grund','Mærket 0 år i Tyskland og TV-Y i USA (TMDB)'))
  from v2.titles t where t.id=r.title_id and t.kind='serie' and t.title_da='Mickey Mouse Racerholdet';
