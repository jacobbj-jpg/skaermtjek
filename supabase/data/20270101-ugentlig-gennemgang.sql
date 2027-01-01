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

-- 2) Profil og resumé til de otte spil, kun ud fra PEGI. LEGO Batman blev fundet på søgningen "Dark Knight" og ikke på sit fulde navn.
with d(navn, c, resume, faelles) as (values
($t$Just Dance: Decades of Hits$t$, $j${"kort": "Barnet lærer dansetrin ved at følge danserne på skærmen.", "tempo": {"niveau": 2, "grund": "Dans til musik"}, "priser": [], "temaer": ["Dans", "Musik"], "godt": [{"titel": "Til alle aldre", "tekst": "PEGI 3: egnet til alle aldre."}], "opmaerksom": [{"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvilken dans var sjovest?"], "praktisk": ["Nintendo Switch", "Nintendo Switch 2", "PlayStation 5", "Xbox Series X|S"]}$j$, $t$PEGI 3. Dansespil, hvor man følger trinene på skærmen. Har køb i spillet.$t$, null),
($t$Rayman Legends Retold$t$, $j${"kort": "Ny udgave af hop og løb-spillet Rayman Legends med 3D-grafik og ekstra indhold.", "tempo": {"niveau": 3, "grund": "Hop og løb-spil"}, "priser": [], "temaer": ["Eventyr", "Platformspil"], "godt": [{"titel": "Ingen synlig skade", "tekst": "Figurer forsvinder i glimmer, når de bliver slået, ifølge PEGI."}], "opmaerksom": [{"titel": "Uhyggelige fjender", "tekst": "Nogle af de store fjender kan virke skræmmende på mindre børn, ifølge PEGI.", "kategori": "uhygge"}, {"titel": "Mild vold", "tekst": "Tegneserieagtig vold uden synlig skade, ifølge PEGI.", "kategori": "vold"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvilken bane var sværest?"], "praktisk": ["PlayStation 5", "Xbox Series X|S", "Nintendo Switch 2", "PC"]}$j$, $t$PEGI 7. Ny udgave af hop og løb-spillet Rayman Legends. Tegneserievold og store fjender.$t$, null),
($t$Wobbly Life$t$, $j${"kort": "Barnet styrer en vakkelvorn figur, der tager job og løser opgaver på en åben ø.", "tempo": {"niveau": 2, "grund": "Åben verden med opgaver"}, "priser": [], "temaer": ["Åben verden", "Job"], "godt": [{"titel": "Alene eller sammen", "tekst": "Man kan spille flere, både på samme konsol og på nettet, ifølge PEGI."}], "opmaerksom": [{"titel": "Mild vold", "tekst": "Figurerne kan blive ramt af biler og bomber, men reagerer som kludedukker uden tegn på smerte, ifølge PEGI.", "kategori": "vold"}, {"titel": "Spillere på nettet", "tekst": "Spillet har en del, hvor man spiller med andre på nettet, ifølge PEGI.", "kategori": "kontakt_fremmede"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvilket job ville du helst have på øen?"], "praktisk": ["Nintendo Switch", "PlayStation 5", "Xbox", "PC"]}$j$, $t$PEGI 7. Tag job og løs opgaver på en ø med en vakkelvorn figur, alene eller sammen.$t$, $t$Flere kan spille sammen (PEGI)$t$),
($t$Let's Sing 2027$t$, $j${"kort": "Karaokespil, hvor man synger alene eller dyster mod venner om flest point.", "tempo": {"niveau": 2, "grund": "Karaoke"}, "priser": [], "temaer": ["Musik", "Karaoke"], "godt": [{"titel": "Sammen", "tekst": "Har en festdel, hvor man synger mod venner, ifølge PEGI."}], "opmaerksom": [{"titel": "Bandeord", "tekst": "Nogle sangtekster har bandeord på engelsk, ifølge PEGI.", "kategori": "sprog"}, {"titel": "Seksuelle hentydninger", "tekst": "Findes i en sangtekst og i en musikvideo, ifølge PEGI.", "kategori": "andet"}, {"titel": "Køb og abonnement", "tekst": "Flere sange købes i spillet eller fås med abonnement, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvad handler sangen egentlig om?"], "praktisk": ["Nintendo Switch", "Nintendo Switch 2", "PlayStation 5"]}$j$, $t$PEGI 12. Karaoke alene eller mod venner. Bandeord i nogle sange, og flere sange koster ekstra.$t$, $t$Man kan synge mod venner (PEGI)$t$),
($t$Minecraft Dungeons II$t$, $j${"kort": "Op til fire spillere udforsker forskellige verdener sammen og kæmper mod fjender.", "tempo": {"niveau": 3, "grund": "Actioneventyr med kampe"}, "priser": [], "temaer": ["Minecraft", "Eventyr"], "godt": [{"titel": "Op til fire sammen", "tekst": "Op til fire kan spille historien sammen, ifølge PEGI."}], "opmaerksom": [{"titel": "Uhyggelige fjender", "tekst": "Nogle fjender og lyde kan virke skræmmende på mindre børn, ifølge PEGI.", "kategori": "uhygge"}, {"titel": "Mild vold", "tekst": "Figurer blinker, når de bliver ramt, og forsvinder i røg, ifølge PEGI.", "kategori": "vold"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvordan hjalp I hinanden i kampen?"], "praktisk": ["Nintendo Switch", "Nintendo Switch 2", "PlayStation 5", "Xbox Series X|S", "PC"]}$j$, $t$PEGI 7. Op til fire kæmper sig sammen gennem Minecraft-verdener. Mild vold og lidt uhygge.$t$, $t$Op til fire kan spille sammen (PEGI)$t$),
($t$LEGO Batman: Legacy of the Dark Knight$t$, $j${"kort": "Batman skal stoppe League of Shadows i at ødelægge Gotham City. Der er kampe, gåder og ting at samle.", "tempo": {"niveau": 3, "grund": "Actioneventyr med kampe"}, "priser": [], "temaer": ["Superhelte", "LEGO"], "godt": [{"titel": "Ingen fokus på smerte", "tekst": "Figurerne går i klodser, når de taber, og reaktionerne er mest komiske, ifølge PEGI."}], "opmaerksom": [{"titel": "Mild vold", "tekst": "Urealistisk vold mellem LEGO-figurer, ifølge PEGI.", "kategori": "vold"}, {"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvad gør Batman til en helt?"], "praktisk": ["PlayStation 5", "Xbox Series X|S", "Nintendo Switch 2", "PC"]}$j$, $t$PEGI 7. Batman i LEGO skal redde Gotham City. Kampe uden synlig skade og gåder.$t$, null),
($t$Marvel's Wolverine$t$, $j${"kort": "Actionspil for voksne, hvor Wolverine leder efter svar om sin fortid.", "tempo": {"niveau": 3, "grund": "Actionspil"}, "priser": [], "temaer": ["Superhelte", "Action"], "godt": [], "opmaerksom": [{"titel": "Meget grov vold", "tekst": "Blod og afhuggede lemmer, ifølge PEGI 18.", "kategori": "vold"}, {"titel": "Stærkt sprog", "tekst": "Stærkt sprog, ifølge PEGI 18.", "kategori": "sprog"}, {"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvad har du set eller hørt om spillet?"], "praktisk": ["PlayStation 5"]}$j$, $t$PEGI 18. Actionspil for voksne med meget grov vold, blod og stærkt sprog.$t$, null),
($t$Football Manager 27$t$, $j${"kort": "Spilleren er træner for et fodboldhold og bestemmer køb af spillere, træning, hold og taktik.", "tempo": {"niveau": 2, "grund": "Strategispil"}, "priser": [], "temaer": ["Fodbold", "Strategi"], "godt": [{"titel": "Til alle aldre", "tekst": "PEGI 3: egnet til alle aldre. Det siger ikke noget om, hvor svært spillet er."}], "opmaerksom": [{"titel": "Køb", "tekst": "Har køb i spillet, ifølge PEGI.", "kategori": "koeb_reklamer"}], "tryg": ["Konsol/pc: brug børnekonto og forældrekontrol til aldersgrænse, køb og spilletid."], "snak_om": ["Hvorfor valgte du netop det hold?"], "praktisk": ["PC"]}$j$, $t$PEGI 3. Vær fodboldtræner: køb spillere, sæt holdet og læg taktikken. Har køb i spillet.$t$, null)
), t as (
  select distinct on (t.title_da) t.id, d.*, f.source_url from d join v2.titles t on t.title_da=d.navn and t.status<>'skjult'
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
  case when t.faelles is not null then jsonb_build_object('faelles', t.faelles) else '{}'::jsonb end, array['PEGI']) from t;
update v2.daekningsliste set pegi_ikke_fundet=null where navn='LEGO Batman: Legacy of the Dark Knight';

-- 3) Kendte film og serier fra månedens kørsel 1/1, som kun manglede et resumé. Kun ud fra DR's eller TMDB's beskrivelse.
with d(n, k, r, w) as (values
($t$Børnenes nytårstale$t$, $t$film$t$, $t$Fem børn og unge holder nytårstale på vegne af alle børn og unge i Danmark.$t$, $j${}$j$),
($t$Dragens vogter$t$, $t$film$t$, $t$Pigen Ping i det gamle Kina skal beskytte den sidste drage og dens mystiske æg.$t$, $j${}$j$),
($t$De tre bukke bruse i badeland$t$, $t$film$t$, $t$De tre bukke bruse dropper græsengen og trolden under broen og tager i badeland i stedet.$t$, $j${}$j$),
($t$Wonka$t$, $t$film$t$, $t$Willy Wonka drømmer stort og vil ændre verden en lækker bid ad gangen.$t$, $j${}$j$),
($t$Fremad$t$, $t$film$t$, $t$To brødre søger magiske genstande for at trylle deres afdøde far frem.$t$, $j${}$j$),
($t$Tarzan$t$, $t$film$t$, $t$Tarzan vokser op hos gorillaerne i junglen og må beskytte dem mod en jæger.$t$, $j${"uhygge": [1, "En jæger jagter gorillafamilien (TMDB)"]}$j$),
($t$Stor Ståhaj$t$, $t$film$t$, $t$Fisken Oscar lyver om, at han har dræbt en haj, og får hajernes boss på nakken.$t$, $j${"vold": [1, "Et drab og en lejemorder i handlingen (TMDB)"]}$j$),
($t$Pinocchio$t$, $t$film$t$, $t$Trædukken Pinocchio bliver levende og skal lære rigtigt fra forkert.$t$, $j${}$j$),
($t$Bee Movie: Det store honningkomplot$t$, $t$film$t$, $t$En bi opdager, at mennesker spiser honning, og sagsøger dem for tyveri.$t$, $j${}$j$),
($t$Over hækken$t$, $t$film$t$, $t$En vaskebjørn narrer skovens dyr til at hjælpe sig med at skaffe mad i et forstadskvarter.$t$, $j${}$j$),
($t$Monsters University$t$, $t$film$t$, $t$Mike og Sulley er rivaler på monsteruniversitetet, men må arbejde sammen.$t$, $j${}$j$),
($t$SvampeBob Firkant$t$, $t$film$t$, $t$SvampeBob og Patrik skal finde Kong Neptuns stjålne krone og redde hr. Krabbe.$t$, $j${}$j$),
($t$Hjem$t$, $t$film$t$, $t$Rumvæsnet Oh bliver forvist og finder en ven i pigen Tip, da Jorden bliver overtaget.$t$, $j${}$j$),
($t$Kung Fu Panda 3$t$, $t$film$t$, $t$Po træner pandaerne i et hemmeligt paradis til kamp mod kampsportsmesteren Kai.$t$, $j${"vold": [1, "Kung fu-kampe (TMDB)"]}$j$),
($t$The Simpsons Movie$t$, $t$film$t$, $t$Homer er skyld i en miljøkatastrofe, og familien må flygte fra Springfield.$t$, $j${}$j$),
($t$Bolt$t$, $t$film$t$, $t$En tv-hund tror, at han har superkræfter, og skal finde hjem fra New York til Hollywood.$t$, $j${}$j$),
($t$Wolfwalkers$t$, $t$film$t$, $t$En ung jægerlærling bliver ven med en pige, der måske bliver til ulv om natten.$t$, $j${}$j$),
($t$Tornerose$t$, $t$film$t$, $t$En ond fe forbander prinsesse Aurora, og tre gode feer prøver at hjælpe hende.$t$, $j${"uhygge": [1, "En ond fe og en forbandelse (TMDB)"]}$j$),
($t$Angry Birds 2 - Filmen$t$, $t$film$t$, $t$Fuglene og grisene må slå sig sammen mod en ny, fælles fjende.$t$, $j${}$j$),
($t$Robotter$t$, $t$film$t$, $t$Robotten Rodney vil være opfinder, men i storbyen skal robotter uden råd til nye dele skrottes.$t$, $j${}$j$),
($t$The Karate Kid$t$, $t$film$t$, $t$12-årige Dre bliver mobbet i Beijing og får hjælp af en mand, der kan kampsport.$t$, $j${"vold": [1, "Mobning og kampsport (TMDB)"]}$j$),
($t$Falkehjerte$t$, $t$film$t$, $t$Katja på 9 år havner i Italien med en falkeunge, som en ond mand vil have fat i.$t$, $j${}$j$),
($t$Fuglejagten$t$, $t$film$t$, $t$Victor fusker for at vinde en fuglekonkurrence, og det udvikler sig til en skandale.$t$, $j${}$j$),
($t$Helium$t$, $t$film$t$, $t$Den dødeligt syge dreng Alfred finder trøst i historier om fantasiverdenen Helium.$t$, $j${}$j$),
($t$Ellens Ark$t$, $t$film$t$, $t$Ellens lillebror er død efter et fald, og filmen følger hendes sorg.$t$, $j${}$j$),
($t$Honey$t$, $t$film$t$, $t$Honey på 13 år leder efter sin morfar og vil gerne spille i et band.$t$, $j${}$j$),
($t$Miraklet i Valby$t$, $t$film$t$, $t$Tre venner bliver sendt 700 år tilbage i tiden, og en af dem bliver taget af riddere.$t$, $j${"uhygge": [1, "En pige bliver kidnappet af riddere (TMDB)"]}$j$),
($t$Den store diamantjagt$t$, $t$film$t$, $t$Tre søskende hjælper Miss Money med at finde en stjålet diamantring på Bakken.$t$, $j${}$j$),
($t$Sikke et cirkus: Det mystiske mysterium$t$, $t$film$t$, $t$Cirkusbarnet Ramona undersøger, hvem der holder øje med hende, og finder en hemmelighed.$t$, $j${}$j$),
($t$Zafir$t$, $t$film$t$, $t$To piger på 11 år vil tøjle den sorte hingst Zafir og vinde en konkurrence.$t$, $j${}$j$),
($t$Bertram & Co$t$, $t$film$t$, $t$Bertram på 7 år og hans familie vil have hævn over en direktør, der har snydt dem.$t$, $j${}$j$),
($t$Austin & Ally$t$, $t$serie$t$, $t$Den udadvendte sanger Austin får et hit med en sang, som den generte Ally har skrevet.$t$, $j${}$j$),
($t$Løvernes Garde$t$, $t$serie$t$, $t$Simbas søn Kion og hans venner overtager Løvernes Garde og tager på eventyr.$t$, $j${}$j$),
($t$Sam & Cat$t$, $t$serie$t$, $t$Sam og Cat flytter sammen i Los Angeles og tjener penge som babysittere.$t$, $j${}$j$),
($t$Oggy Og Kakerlakkerne$t$, $t$serie$t$, $t$Katten Oggy vil sove, men bliver drillet af tre kakerlakker i sit hus.$t$, $j${"vold": [1, "Action og spænding ifølge genren (TMDB)"]}$j$),
($t$Pokémon Concierge$t$, $t$serie$t$, $t$Haru arbejder på et fredfyldt feriested, hvor Pokémon slapper af.$t$, $j${}$j$),
($t$Rap Sjak$t$, $t$serie$t$, $t$Rip, Rap og Rup er teenagere og driller deres onkel Anders.$t$, $j${}$j$),
($t$Nusers sommerlejr$t$, $t$serie$t$, $t$Nuser og spejderne skal redde deres trop, mens Søren Brun er på sommerlejr.$t$, $j${}$j$),
($t$Enhjørningeakademiet$t$, $t$serie$t$, $t$En teenager og fem skolekammerater beskytter deres magiske skole mod en mørk kraft.$t$, $j${"uhygge": [1, "En mørk kraft truer (TMDB)"]}$j$),
($t$Mumidalen$t$, $t$serie$t$, $t$Mumitrold og hans familie og venner oplever eventyr i Mumidalen.$t$, $j${}$j$),
($t$Ronja Røverdatter$t$, $t$serie$t$, $t$Røverdatteren Ronja bliver ven med Birk, selv om deres familier er fjender.$t$, $j${"uhygge": [1, "Skovhekse og en skræmmende skov (TMDB)"]}$j$),
($t$Hilda$t$, $t$serie$t$, $t$Hilda flytter fra skoven til storbyen og møder nye venner og magiske væsner.$t$, $j${}$j$),
($t$Winx Club$t$, $t$serie$t$, $t$Bloom opdager, at hun er en fe, og kæmper mod onde hekse med sine veninder.$t$, $j${"uhygge": [1, "Onde hekse (TMDB)"]}$j$),
($t$Det lille hekseakademi$t$, $t$serie$t$, $t$Akko går på hekseskole og klarer sig med gåpåmod mere end med gode karakterer.$t$, $j${}$j$),
($t$The Boss Baby: Chefen er tilbage!$t$, $t$serie$t$, $t$Boss Baby tager sin storebror Tim med på arbejde på kontoret.$t$, $j${}$j$),
($t$Asterix & Obelix: Tvekampen$t$, $t$serie$t$, $t$Druiden har glemt trylledrikken, og Asterix og Obelix må forsvare gallerne.$t$, $j${}$j$)
)
select t.title_da, v2.r2_set(t.id, d.r, d.w::jsonb,
  case when exists(select 1 from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' and f.value->'genres' ? 'Familie') then '{"faelles":"Genre: familie (TMDB)"}'::jsonb else '{}'::jsonb end,
  array[t.description_source]) from d join v2.titles t on t.title_da=d.n and t.kind=d.k and t.status='kandidat' and t.created_at>='2027-01-01';

-- 4) Stikprøve (ti serier til 2-3 år): resuméet til Masha og Bjørnen sagde "tålmodige ven", og det står ikke i kilden.
update v2.ai_ratings a set summary='Animeret serie om Masha og Bjørnen, baseret på et gammelt russisk eventyr.'
  from v2.titles t where t.id=a.title_id and t.title_da='Masha og Bjørnen' and t.kind='serie';

-- 5) Apps fra månedens kørsel 1/1. Kun ud fra App Store-teksten; alderen er læst på App Store-siden (?side=1).
with d(n, c, r, l) as (values
($t$Pettson's Inventions 4$t$, $j${"app": {"oever": ["Logik", "Problemløsning"], "kraever_laesning": false}, "kort": "Barnet leder efter mukler i Peddersens værksted og bygger 50 opfindelser sammen med Findus.", "godt": [{"titel": "Ingen reklamer eller køb", "tekst": "Ingen reklamer og ingen køb i appen, ifølge App Store-teksten."}, {"titel": "Sværhed kan vælges", "tekst": "Man kan spille med eller uden falske dele, ifølge App Store-teksten."}], "temaer": [], "opmaerksom": [], "snak_om": ["Hvordan virkede opfindelsen?"], "tryg": ["Slå køb i apps fra under Skærmtid."]}$j$, $t$Betalt spil, hvor barnet bygger 50 opfindelser i værkstedet med Peddersen og Findus.$t$, $t$Gåder om, hvordan ting virker (App Store)$t$),
($t$LEGO® DUPLO® DOCTOR$t$, $j${"app": {"oever": ["Omsorg", "Rolleleg"], "kraever_laesning": false}, "kort": "Barnet leger læge for DUPLO-figurer, undersøger dem og vælger, hvordan de skal behandles.", "godt": [{"titel": "Ingen forkerte svar", "tekst": "Barnet vælger frit, hvordan patienten skal hjælpes, ifølge App Store-teksten."}], "temaer": [], "opmaerksom": [], "snak_om": ["Hvad sker der, når man er til lægen?"], "tryg": ["Slå køb i apps fra under Skærmtid."]}$j$, $t$Betalt app, hvor barnet leger læge og undersøger og behandler DUPLO-figurer.$t$, $t$Øver enkle helbredstjek som synstest (App Store)$t$),
($t$Klokko: Learn to Tell Time$t$, $j${"app": {"oever": ["Klokken"], "kraever_laesning": false}, "kort": "Barnet lærer klokken i fire små spil med visere og digital tid. Opgaverne kan læses højt.", "godt": [{"titel": "Ingen reklamer eller køb", "tekst": "Ingen reklamer, køb i appen eller konto, ifølge App Store-teksten."}, {"titel": "Tre niveauer", "tekst": "Fra hele timer til spring på fem minutter, ifølge App Store-teksten."}], "temaer": [], "opmaerksom": [], "snak_om": ["Hvad er klokken, når vi spiser aftensmad?"], "tryg": ["Slå køb i apps fra under Skærmtid."]}$j$, $t$Betalt app, der lærer barnet klokken med visere og digital tid. Opgaver kan læses højt.$t$, $t$Lærer klokken (App Store)$t$),
($t$My Town : Grandparents$t$, $j${"app": {"oever": ["Rolleleg"], "kraever_laesning": false}, "kort": "Barnet leger i bedsteforældrenes hus med have, værksted og køkken og finder selv på historierne.", "godt": [{"titel": "Fri leg", "tekst": "Barnet finder selv på historierne, ifølge App Store-teksten."}], "temaer": [], "opmaerksom": [], "snak_om": ["Hvad laver vi, når vi er hos bedsteforældrene?"], "tryg": ["Slå køb i apps fra under Skærmtid."]}$j$, $t$Betalt dukkehus-app, hvor barnet leger i bedsteforældrenes hus med have og værksted.$t$, $t$$t$)
), t as (select t.id, d.*, 'https://apps.apple.com/dk/app/id'||t.appstore_id url from d join v2.titles t on t.title_da=d.n and t.kind='app' and t.status='kandidat'
    join v2.facts f on f.title_id=t.id and f.source='App Store-side' and f.field='alder'),
ins as (insert into v2.enrichment(title_id, version, content, sources, made_by)
  select id, 'e2', c::jsonb, jsonb_build_array(jsonb_build_object('navn','App Store','url',url)), 'claude-max' from t on conflict (title_id) do nothing returning title_id)
select n, v2.r2_set(id, r, '{}'::jsonb, case when l<>'' then jsonb_build_object('laererigt', l) else '{}'::jsonb end, array['App Store']) from t;

-- 6) Facitlisten: TikTok, YouTube og Snapchat står til 13+ på App Stores danske sider (læst 30/12-2026), ikke 12.
update v2.facitliste set forventet_alder = 13
where titel in ('TikTok - Videos, Music & LIVE', 'YouTube', 'Snapchat: Chat with friends') and forventet_alder = 12;
