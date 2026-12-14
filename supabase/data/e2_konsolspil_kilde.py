# Forældreprofiler for konsol-/pc-spil (e2). Fakta fra PEGI's beskrivelse + konsollernes officielle hjælpesider.
NS = "Online spil kræver et betalt Nintendo Switch Online-abonnement."
T_SW = "På Switch: brug appen Nintendo Switch Parental Controls til aldersgrænse, chat og spilletid. Køb i eShop styrer du i din Nintendo-konto."
T_PS = "På PlayStation: brug PlayStation Family til aldersniveau, chat, beløbsgrænse (standard 0 kr.) og spilletid."
T_XB = "På Xbox: brug Xbox Family Settings til skærmtid, venner, onlinespil og Spørg om at købe."
T_PC = "På pc: opret en børnekonto i Windows (Microsoft Family Safety), og sæt grænser for tid og køb i spillets egen butik."
G = []
def g(t, **k): k['t']=t; G.append(k)

g("Mario Kart 8 Deluxe", plat="sw", tempo=(3,"Hurtige løb med mange genstande på banen"),
  kort="Racerspil med Mario og vennerne, hvor man kører gokart og skyder hinanden af banen med skaller og bananer.",
  om=["Mario Kart 8 Deluxe er et af de mest kendte familiespil på Nintendo Switch. Man vælger en figur og en bil og kører om kap på farverige baner. Undervejs samler man genstande op, fx skildpaddeskaller og bananskræller, som kan få de andre til at snurre rundt.",
      "Ifølge PEGI er volden meget mild og urealistisk: bilerne spinner rundt, men ingen kommer til skade. Op til fire kan spille på samme skærm, og man kan slå styrehjælp til, så selv de mindste kan være med."],
  godt=[("Sammen i sofaen","Op til fire kan køre på samme skærm, så hele familien kan være med."),("Hjælp til de mindste","Styre- og accelerationshjælp gør, at små børn ikke kører af banen hele tiden.")],
  op=[("koeb_reklamer","Ekstra baner koster penge","PEGI nævner køb i spillet. Det er ekstra banepakker, man kan købe i eShop."),("kontakt_fremmede","Online mod fremmede","Man kan køre online mod fremmede. Der er ingen fri chat. "+NS)],
  tryg=["Slå styrehjælp til under indstillinger, før det mindste barn kører.",T_SW],
  snak=["Hvem vandt, og hvordan føltes det at blive ramt af en skal lige før mål?","Kan I lave en aftale om, hvor mange løb I kører, før I stopper?"],
  tem=["Racer","Familiespil","Nintendo"], prak=["Nintendo Switch","Op til 4 på én skærm","Tekst på engelsk"])

g("Mario Kart World", plat="sw", tempo=(3,"Hurtige løb med op til 24 kørere"),
  kort="Det nye Mario Kart til Nintendo Switch 2, hvor banerne hænger sammen i én stor verden.",
  om=["Mario Kart World er racerspillet til Nintendo Switch 2. Man kører gokart med Mario og vennerne og bruger skaller, bananer og bomber til at bremse de andre. Ifølge PEGI bliver kørerne kastet op i luften, når de bliver ramt, men ingen kommer til skade.",
      "Man kan spille alene, sammen i sofaen eller online. PEGI har ingen bemærkninger om køb i spillet."],
  godt=[("Sammen i sofaen","Flere kan køre på samme skærm."),("Mild konkurrence","Det er sjovt at ramme hinanden, uden at nogen kommer til skade.")],
  op=[("kontakt_fremmede","Online mod fremmede","Man kan køre online mod fremmede. "+NS)],
  tryg=[T_SW,"Sæt spilletid i appen, så spillet siger til, når tiden er gået."],
  snak=["Hvilken bane var sjovest?","Hvordan har du det, når du taber et løb til sidst?"],
  tem=["Racer","Familiespil","Nintendo"], prak=["Kun Nintendo Switch 2","Flere på én skærm"])

g("Super Mario Bros. Wonder", plat="sw", tempo=(2,"Klassisk hop-og-løb i eget tempo"),
  kort="Klassisk Mario-spil fra siden, hvor man hopper og løber gennem farverige baner fulde af overraskelser.",
  om=["I Super Mario Bros. Wonder hjælper Mario og vennerne Blomsterriget mod Bowser. Man løber og hopper gennem baner, og når man finder en Wonder-blomst, ændrer banen sig på overraskende måder.",
      "PEGI kalder volden meget mild og komisk: fjender falder ud af skærmen, når man hopper på dem. Op til fire kan spille sammen på samme skærm, og nogle figurer tager ikke skade, så de mindste kan følge med."],
  godt=[("Sammen i sofaen","Op til fire kan spille sammen."),("Let for begyndere","Nogle figurer tager ikke skade, så små børn kan være med."),("Tålmodighed og øvelse","Banerne bliver gradvist sværere.")],
  op=[("kontakt_fremmede","Online","Man kan se andre spillere online som skygger og hjælpe hinanden, men der er ingen fri chat. "+NS)],
  tryg=[T_SW],
  snak=["Hvad skete der, da du fandt Wonder-blomsten?","Hvad gør du, når en bane er svær?"],
  tem=["Platformspil","Mario","Familiespil"], prak=["Nintendo Switch","Op til 4 på én skærm","PEGI nævner ikke køb i spillet"])

g("Grand Theft Auto VI", plat="psxb", tempo=(3,"Biljagter, skyderier og røverier i en åben verden"),
  kort="Voksenspil om to kriminelle i den fiktive delstat Leonida. PEGI 18 for grov vold, sex og stoffer.",
  om=["Grand Theft Auto VI, også kaldet GTA 6, er et action-eventyrspil i en åben verden, der minder om Florida. Man spiller som Jason Duval eller Lucia Caminos, to kriminelle, der efter et mislykket røveri bliver viklet ind i en sammensværgelse. Man kører rundt, stjæler biler, røver butikker, kæmper og flygter fra politiet.",
      "PEGI har mærket spillet 18 år. Ifølge PEGI kan spilleren skade alle figurer i spillet, også almindelige mennesker, og volden er blodig og realistisk med lemlæstelse. Stoffer er hyppige, fx kokain, og der er nøgenhed, sexscener og private danse, hvor spilleren kan røre danserne. Spillet er ikke lavet til børn.",
      "Mange børn kender GTA fra venner, YouTube og TikTok, også selvom de ikke selv spiller det. Det er derfor et godt emne at tale om, før det kommer op."],
  godt=[],
  op=[("vold","Grov og realistisk vold","PEGI: blodig vold mod alle figurer, også civile, med halshugning og lemlæstelse."),("andet","Sex og stoffer","PEGI: stofbrug, nøgenhed, sexscener og betalte private danse."),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet for rigtige penge.")],
  tryg=["Sæt aldersgrænsen på konsollen, så spil mærket 18 ikke kan startes på barnets konto.",T_PS,T_XB],
  snak=["Hvad har du hørt om GTA fra venner eller på YouTube?","Hvorfor tror du, spillet er mærket fra 18 år?"],
  tem=["Kriminalitet","Åben verden","Kun for voksne"], prak=["PlayStation 5","Xbox Series X|S","PEGI 18"])

g("Grand Theft Auto V", plat="psxb", tempo=(3,"Røverier, biljagter og skyderier i en åben storby"),
  kort="Voksenspil om tre kriminelle i storbyen Los Santos. PEGI 18 for grov vold, tortur, sprog og gambling.",
  om=["Grand Theft Auto V, også kaldet GTA 5, kom første gang i 2013 og findes nu i en opdateret udgave til PlayStation 5 og Xbox Series X|S. Man følger tre kriminelle, der skal gennemføre en række farlige røverier i byen Los Santos.",
      "Ifølge PEGI er volden stærk og grafisk, også mod forsvarsløse figurer, og der er scener med tortur. Sproget er groft. I spillet er der et kasino, hvor man kan spille roulette, blackjack, poker og spilleautomater for spillets penge, og man kan købe ting for rigtige penge.",
      "GTA V har også en stor online-del, GTA Online, hvor man spiller sammen med fremmede og kan tale med dem."],
  godt=[],
  op=[("vold","Grov vold og tortur","PEGI: stærk, grafisk vold mod forsvarsløse figurer og scener med tortur."),("koeb_reklamer","Kasino og køb","PEGI: kasinospil som roulette og spilleautomater, plus køb i spillet."),("kontakt_fremmede","Online med fremmede","I GTA Online spiller man med fremmede voksne og kan tale med dem."),("sprog","Groft sprog","PEGI nævner meget grove bandeord.")],
  tryg=["Sæt aldersgrænsen på konsollen, så spil mærket 18 ikke kan startes på barnets konto.",T_PS,T_XB],
  snak=["Hvad ved du om GTA fra venner eller videoer?","Hvad er forskellen på at se spillet på YouTube og selv at spille det?"],
  tem=["Kriminalitet","Åben verden","Kun for voksne"], prak=["PlayStation 5","Xbox Series X|S","PEGI 18"])

g("Red Dead Redemption 2", plat="pc", tempo=(2,"Lange ridt i det vilde vesten afbrudt af voldsomme skudkampe"),
  kort="Westernspil for voksne om en bande på flugt. PEGI 18 for grov vold, groft sprog og gambling.",
  om=["I Red Dead Redemption 2 spiller man Arthur Morgan, som er med i en bande, der flygter efter et røveri, der gik galt. Man rider gennem et stort, åbent landskab i det gamle Amerika og må røve, stjæle og kæmpe for at overleve.",
      "Ifølge PEGI kan spilleren gøre meget voldsomme ting mod forsvarsløse figurer, og der er drab på uskyldige, lemlæstelse og henrettelser. Sproget indeholder grove bandeord og racistiske skældsord, og man kan spille poker og blackjack."],
  godt=[],
  op=[("vold","Meget grov vold","PEGI: vold mod forsvarsløse figurer, lemlæstelse og henrettelser med blod."),("sprog","Groft og racistisk sprog","PEGI nævner grove bandeord og racistiske skældsord."),("koeb_reklamer","Gambling og køb","PEGI: poker og blackjack med vejledning, og køb i spillet.")],
  tryg=["Sæt aldersgrænser i spilbutikken på pc'en (fx Steam Familier).",T_PC],
  snak=["Hvorfor tror du, spillet er mærket fra 18 år?","Hvad synes du om, at man kan gøre ting i spil, man aldrig ville gøre i virkeligheden?"],
  tem=["Western","Åben verden","Kun for voksne"], prak=["PC","PEGI 18"])

g("Minecraft Java Edition", plat="pc", tempo=(1,"Man bestemmer selv tempoet – roligt bygge eller spændende eventyr"),
  kort="Den originale pc-udgave af Minecraft, hvor man bygger, graver og overlever i en verden af klodser.",
  om=["Minecraft er en sandkasse af klodser. Man graver efter materialer, bygger huse og hele byer og laver redskaber. I kreativ tilstand bygger man frit, og i overlevelsestilstand skal man passe på monstre om natten. Java Edition er den originale udgave til pc og Mac.",
      "PEGI nævner urealistisk kamp mod klodsede figurer og noget uhygge, der kan skræmme små børn, fx zombier og skeletter. Java Edition er populær til mods og servere, som andre har lavet."],
  godt=[("Kreativitet","Man kan bygge præcis det, man forestiller sig."),("Problemløsning","Man planlægger, samler materialer og finder løsninger."),("Sammen med andre","Man kan bygge sammen med venner.")],
  op=[("uhygge","Monstre om natten","PEGI: indhold der kan skræmme små børn. Fredelig sværhedsgrad fjerner monstrene."),("kontakt_fremmede","Offentlige servere","På Java Edition kan man spille på servere drevet af fremmede, med chat. Regler og indhold styres af serverens ejer."),("andet","Mods fra nettet","Mods og servere er lavet af andre end Mojang og kan indeholde alt muligt.")],
  tryg=["Vælg sværhedsgraden Fredelig for de mindste, så der ikke kommer monstre.","Lad barnet spille på jeres egen verden eller en vens server frem for offentlige servere.","Opret barnets Microsoft-konto som børnekonto, så du kan styre chat og onlinespil i Microsoft Family Safety."],
  snak=["Hvad har du bygget, og kan du vise mig det?","Hvem spiller du med online?"],
  tem=["Byg selv","Overlevelse","Kreativt"], prak=["PC og Mac","Kræver Microsoft-konto"])

g("Animal Crossing: New Horizons", plat="sw", tempo=(1,"Roligt hverdagsliv på en ø"),
  kort="Hyggeligt livssimulationsspil, hvor man bygger sit eget liv op på en øde ø sammen med søde dyr.",
  om=["I Animal Crossing: New Horizons flytter man til en øde ø, som langsomt bliver fyldt med nye naboer. Man samler materialer, laver redskaber og møbler, planter blomster, fisker og indretter sit hus og sin ø. Tiden i spillet følger den rigtige tid, så årstiderne skifter.",
      "PEGI har ingen bemærkninger om indhold. Spillet er roligt og uden kamp, og der er ingen tidspres. Fordi der sker noget nyt hver dag, vil mange børn gerne tilbage til øen hver dag."],
  godt=[("Roligt og trygt","Ingen kamp og intet tidspres."),("Kreativitet","Man indretter hus og ø helt efter eget hoved."),("Læsning","Der er meget tekst, så spillet øver læsning.")],
  op=[("kontakt_fremmede","Besøg på andres øer","Man kan besøge andres øer online og skrive med dem. "+NS),("andet","Hver dag noget nyt","Spillet følger den rigtige kalender, så børn kan få lyst til at tjekke øen hver dag.")],
  tryg=["Begræns kommunikation i Parental Controls, hvis barnet ikke skal kunne skrive med fremmede.",T_SW],
  snak=["Hvem bor på din ø, og hvem er din yndlingsnabo?","Hvad vil du bygge næste gang?"],
  tem=["Hygge","Byg selv","Dyr"], prak=["Nintendo Switch","Meget tekst på engelsk"])

g("Pokémon Scarlet", plat="sw", tempo=(2,"Eventyr med kampe i eget tempo"),
  kort="Rollespil i en åben verden, hvor man fanger, træner og kæmper med Pokémon.",
  om=["I Pokémon Scarlet går man på eventyr i en stor, åben verden. Man fanger Pokémon, træner dem og lader dem kæmpe mod andre trænere. Spillet findes også i en søsterudgave, Pokémon Violet, med lidt andre Pokémon.",
      "Ifølge PEGI er kampene uden synlig skade: Pokémon mister bare livspoint og forsvinder i en sky af røg. Der er meget tekst, så yngre børn får mest ud af det med en voksen eller en ældre søskende ved siden af."],
  godt=[("Samle og lære","Børn lærer hundredvis af Pokémon og deres styrker at kende."),("Strategi","Man planlægger, hvilke Pokémon der er gode mod hinanden."),("Læsning","Meget tekst øver læsning.")],
  op=[("koeb_reklamer","Ekstra indhold","PEGI nævner køb i spillet. Det er udvidelser, man kan købe i eShop."),("kontakt_fremmede","Bytte og kæmpe online","Man kan bytte og kæmpe med fremmede online, uden fri chat. "+NS)],
  tryg=[T_SW,"Tal om, at Pokémon-kort og -spil kan blive en samlemani, der koster penge."],
  snak=["Hvilken Pokémon er din favorit, og hvorfor?","Hvordan vælger du, hvem der skal kæmpe?"],
  tem=["Pokémon","Eventyr","Samle"], prak=["Nintendo Switch","Meget tekst på engelsk"])

g("Pokémon Legends: Z‑A", plat="sw", tempo=(2,"Eventyr med kampe i realtid"),
  kort="Pokémon-eventyr i byen Lumiose, hvor man kæmper i realtid i en stor turnering.",
  om=["Pokémon Legends: Z-A foregår i storbyen Lumiose. Man deltager i turneringen AZ Royale og opklarer, hvorfor nogle Pokémon pludselig Mega-udvikler sig og bliver vilde. Kampene foregår i realtid, så man skal reagere hurtigere end i de ældre Pokémon-spil.",
      "PEGI beskriver volden som urealistisk i et børnevenligt univers. Pokémon forsvinder i lys eller røg, og hvis træneren bliver ramt tre gange, bliver skærmen bare sort, og man starter igen ved et Pokémon-center."],
  godt=[("Strategi","Man vælger angreb og Pokémon med omtanke."),("Læsning","Meget tekst øver læsning.")],
  op=[("koeb_reklamer","Ekstra indhold","PEGI nævner køb i spillet."),("kontakt_fremmede","Online","Man kan kæmpe mod andre online. "+NS)],
  tryg=[T_SW],
  snak=["Hvad var det sværeste i turneringen?","Hvorfor tror du, nogle Pokémon blev vilde?"],
  tem=["Pokémon","Eventyr","By"], prak=["Nintendo Switch og Switch 2"])

g("Pokémon Pokopia", plat="sw", tempo=(1,"Roligt byggeri og landbrug"),
  kort="Hyggeligt Pokémon-spil, hvor man som Ditto i menneskeform bygger et øde land op til et paradis for Pokémon.",
  om=["I Pokémon Pokopia er man en Ditto, der kan forvandle sig til et menneske. Man laver ting, dyrker afgrøder og bygger levesteder, så Pokémon får lyst til at flytte ind.",
      "PEGI har ingen bemærkninger om indhold. Der er ingen kampe, så spillet passer til børn, der kan lide at bygge og passe dyr."],
  godt=[("Roligt og trygt","Ingen kamp, ifølge PEGI ingen problematisk indhold."),("Kreativitet","Man bygger og indretter selv.")],
  op=[("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet.")],
  tryg=[T_SW],
  snak=["Hvilke Pokémon er flyttet ind hos dig?","Hvad skal de bruge for at trives?"],
  tem=["Pokémon","Hygge","Byg selv"], prak=["Kun Nintendo Switch 2"])

g("The Legend of Zelda: Tears of the Kingdom", plat="sw", tempo=(2,"Fri udforskning med kampe og gåder"),
  kort="Stort eventyr i en åben verden, hvor Link udforsker Hyrule og øerne i himlen, løser gåder og kæmper mod monstre.",
  om=["Tears of the Kingdom er efterfølgeren til Breath of the Wild. Man spiller som Link og udforsker kongeriget Hyrule og øer højt oppe i himlen. Man kan sætte ting sammen til køretøjer og maskiner, og mange gåder kan løses på flere måder.",
      "Ifølge PEGI er der hyppig, men urealistisk vold mod menneskelignende og dyrelignende figurer, uden blod eller skader. Fjender forsvinder i en sky af røg. Spillet er stort og kræver tålmodighed og læsning."],
  godt=[("Opfindsomhed","Man bygger selv maskiner og finder egne løsninger."),("Udholdenhed","Svære gåder giver stolthed, når de er løst.")],
  op=[("vold","Kamp med våben","PEGI: hyppig, urealistisk vold med sværd, pile, bomber og magi."),("andet","Meget stort spil","Det kan tage over 100 timer, så aftal pauser.")],
  tryg=[T_SW,"Sæt en daglig spilletid; det er let at blive opslugt af en åben verden."],
  snak=["Hvad har du bygget, og virkede det?","Hvilken gåde var sværest?"],
  tem=["Eventyr","Åben verden","Gåder"], prak=["Nintendo Switch","Tekst på engelsk"])

g("The Legend of Zelda: Breath of the Wild", plat="sw", tempo=(2,"Fri udforskning med kampe og gåder"),
  kort="Eventyr i en åben verden, hvor Link udforsker Hyrule, løser gåder og kæmper mod monstre.",
  om=["I Breath of the Wild vågner Link op i et ødelagt kongerige og må udforske det for at besejre ondskaben. Man kan klatre på næsten alt, lave mad, finde våben og løse gåder i små templer.",
      "PEGI beskriver hyppig, men urealistisk vold med lys og magiske effekter og uden synlige skader. Det er et stort spil med meget frihed, som passer bedst til børn, der kan læse og har tålmodighed."],
  godt=[("Frihed og nysgerrighed","Man bestemmer selv, hvor man går hen."),("Problemløsning","Gåderne kan ofte løses på flere måder.")],
  op=[("vold","Kamp med våben","PEGI: hyppig, urealistisk vold."),("koeb_reklamer","Udvidelser","PEGI nævner køb i spillet; det er en udvidelsespakke.")],
  tryg=[T_SW],
  snak=["Hvor har du været i Hyrule, som jeg skal se?","Hvordan fandt du ud af løsningen på gåden?"],
  tem=["Eventyr","Åben verden","Gåder"], prak=["Nintendo Switch","Tekst på engelsk"])

g("The Legend of Zelda: Ocarina of Time", plat="sw", tempo=(2,"Klassisk eventyr med fangekældre"),
  kort="Klassisk Zelda-eventyr fra 1998, hvor Link rejser mellem to tider for at redde Hyrule.",
  om=["Ocarina of Time er en ny udgave af et af de mest berømte spil fra 1998. Link rejser mellem barndom og voksenliv, hjælper folk, løser gåder og kæmper mod monstre i store fangekældre for at stoppe den onde Ganondorf.",
      "Ifølge PEGI er volden urealistisk: fjender falder om og forsvinder. Nogle fangekældre er dystre."],
  godt=[("Gåder og logik","Fangekældrene er fulde af gåder."),("Klassiker","Et spil mange forældre selv kender, så I kan dele oplevelsen.")],
  op=[("vold","Kamp","PEGI: urealistisk vold mod menneskelignende og fantasifigurer."),("uhygge","Dystre steder","Nogle steder og monstre kan virke uhyggelige.")],
  tryg=[T_SW],
  snak=["Kender du nogen, der spillede det, da de var børn?","Hvilken fangekælder var mest uhyggelig?"],
  tem=["Eventyr","Klassiker","Gåder"], prak=["Nintendo Switch 2"])

g("Super Mario Odyssey", plat="sw", tempo=(2,"Udforskning i 3D med lidt spændende bosskampe"),
  kort="3D-eventyr, hvor Mario og den levende hat Cappy rejser gennem mange lande for at stoppe Bowser.",
  om=["I Super Mario Odyssey kaster Mario sin hat Cappy og kan overtage fjender, dyr og ting. Han rejser gennem mange forskellige lande for at stoppe Bowser og samler måner undervejs.",
      "PEGI giver 7 år, fordi enkelte bosskampe er mere skræmmende end i andre Mario-spil, fx en realistisk drage med glødende øjne i et mareridtsagtigt landskab. Resten er farverigt og sjovt. To kan spille sammen, hvor den ene styrer Cappy."],
  godt=[("To sammen","En voksen eller søskende kan styre Cappy og hjælpe."),("Opdagelse","Hvert land har nye hemmeligheder.")],
  op=[("uhygge","Enkelte uhyggelige bosser","PEGI: en realistisk drage i et mareridtsagtigt landskab kan skræmme små børn.")],
  tryg=["Spil den uhyggelige bane sammen, hvis barnet er lille.",T_SW],
  snak=["Hvad var det sjoveste, du overtog med Cappy?","Var der noget, der var uhyggeligt?"],
  tem=["Platformspil","Mario","Eventyr"], prak=["Nintendo Switch","To kan spille sammen","PEGI nævner ikke køb i spillet"])

g("Super Mario Party Jamboree", plat="sw", tempo=(2,"Brætspil med korte, hektiske minispil"),
  kort="Digitalt brætspil med Mario og vennerne, hvor man slår med terninger og dyster i minispil.",
  om=["Super Mario Party Jamboree er et festspil til hele familien. Man bevæger sig rundt på et spillebræt med terninger, samler mønter og stjerner og dyster i over hundrede små minispil.",
      "PEGI har ingen bemærkninger om indhold. Spillet handler meget om held, så den mindste kan godt vinde over de store."],
  godt=[("Familiespil","Op til fire kan spille sammen på én skærm."),("Held og leg","Heldet gør, at små og store har en chance.")],
  op=[("andet","Kan give sure miner","Terninger og held kan afgøre spillet i sidste øjeblik."),("kontakt_fremmede","Online","Der er online-dele med fremmede. "+NS)],
  tryg=[T_SW],
  snak=["Hvilket minispil var sjovest?","Hvordan har du det, når man taber på held?"],
  tem=["Festspil","Familiespil","Mario"], prak=["Nintendo Switch","Op til 4 på én skærm"])

g("Super Smash Bros. Ultimate", plat="sw", tempo=(3,"Hurtige slåskampe med mange figurer"),
  kort="Slåsspil, hvor figurer fra Nintendos og andres spil slås mod hinanden på farverige baner.",
  om=["I Super Smash Bros. Ultimate møder Mario, Pikachu, Link og mange flere hinanden i kampe for op til otte spillere. Målet er at skubbe de andre ud af banen.",
      "Ifølge PEGI består volden af spark, slag og våben, men uden blod eller skader. Reaktionerne er overdrevne med lysglimt og røg. Det er hurtigt og kan blive hektisk."],
  godt=[("Sammen i sofaen","Mange kan spille sammen."),("Reaktionsevne","Man øver hurtige reaktioner og timing.")],
  op=[("vold","Slåskampe","PEGI: spark, slag og våben, men ingen blod."),("koeb_reklamer","Ekstra figurer","PEGI nævner køb i spillet; det er ekstra figurer i eShop."),("kontakt_fremmede","Online mod fremmede","Online kampe mod fremmede. "+NS)],
  tryg=[T_SW],
  snak=["Hvem er din bedste figur?","Hvordan har du det, når du bliver slået ud?"],
  tem=["Slåsspil","Nintendo","Konkurrence"], prak=["Nintendo Switch","Op til 8 spillere"])

g("Splatoon 3", plat="sw", tempo=(3,"Hurtige holdkampe med blæk"),
  kort="Tegneserieagtigt skydespil, hvor blækspruttefigurer dækker banen med blæk i holdkampe.",
  om=["I Splatoon 3 spiller man som en blæksprutte, der kan blive til et menneske. To hold dyster om at dække mest af banen med deres farve blæk. Der er også en historiedel for én spiller.",
      "PEGI beskriver mild og urealistisk vold: figurerne skyder med blæk, blinker når de bliver ramt og forsvinder uden synlig skade. Hovedparten foregår online."],
  godt=[("Holdspil","Man skal samarbejde med sit hold."),("Ikke-voldeligt skydespil","Målet er at male banen, ikke at skade.")],
  op=[("kontakt_fremmede","Mest online","Hovedspillet foregår online med fremmede. "+NS),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet (udvidelse).")],
  tryg=["Slå deling af billeder og fri kommunikation fra i Parental Controls.",T_SW],
  snak=["Hvordan samarbejdede I på holdet?","Hvad gør du, hvis nogen på holdet er sur?"],
  tem=["Holdspil","Online","Farverigt"], prak=["Nintendo Switch","Kræver Nintendo Switch Online"])

g("Kirby and the Forgotten Land", plat="sw", tempo=(2,"Eventyr i 3D med søde figurer"),
  kort="3D-eventyr med den lyserøde Kirby, som kan sluge fjender og ting og overtage deres evner.",
  om=["Kirby bliver suget ind i en mystisk, glemt verden og må kæmpe mod ondskaben. Han kan sluge fjender og få deres evner og kan endda overtage biler og automater.",
      "PEGI giver 7 år: kampene er tegneserieagtige, og fjender forsvinder i røg, men nogle store bosser med glødende røde øjne kan skræmme små børn. To kan spille sammen."],
  godt=[("Let at gå til","Kirby-spil er lette for begyndere."),("To sammen","En anden kan være med som hjælper.")],
  op=[("uhygge","Store bosser","PEGI: nogle bosser kan virke skræmmende for små børn.")],
  tryg=[T_SW],
  snak=["Hvilken evne var den bedste?","Var der en boss, der var uhyggelig?"],
  tem=["Platformspil","Eventyr","Sødt"], prak=["Nintendo Switch","To kan spille sammen","PEGI nævner ikke køb i spillet"])

g("Luigi's Mansion 3", plat="sw", tempo=(2,"Spøgelsesjagt i eget tempo"),
  kort="Spøgelseseventyr, hvor Luigi støvsuger spøgelser op i et hjemsøgt hotel.",
  om=["Luigi og vennerne bliver inviteret til et luksushotel, men det viser sig at være fyldt med spøgelser. Luigi må redde vennerne med sin spøgelsesstøvsuger etage for etage.",
      "PEGI kalder volden tegneserieagtig, som i slapstickfilm, men nogle spøgelser ser truende ud og kan skræmme små børn. Spillet er mere sjovt end uhyggeligt, men stemningen er mørk."],
  godt=[("Gåder","Hver etage har gåder, der skal løses."),("To sammen","En anden kan spille som Gooigi.")],
  op=[("uhygge","Spøgelser","PEGI: nogle spøgelser kan virke skræmmende for små børn."),("koeb_reklamer","Ekstra pakker","PEGI nævner køb i spillet.")],
  tryg=["Spil sammen de første gange, hvis barnet er lille eller let bliver bange.",T_SW],
  snak=["Hvilket spøgelse var sjovest?","Er det rart at være lidt bange i et spil?"],
  tem=["Spøgelser","Gåder","Eventyr"], prak=["Nintendo Switch","To kan spille sammen"])

g("Donkey Kong Bananza", plat="sw", tempo=(3,"Hurtigt og larmende med masser af slag"),
  kort="3D-platformspil, hvor Donkey Kong slår sig gennem farverige verdener og kan smadre næsten alt.",
  om=["I Donkey Kong Bananza slår Donkey Kong sig vej gennem verdener, der bliver sværere og sværere, på jagt efter en kraftkilde, der kan opfylde hans største ønske. Næsten alt i banerne kan slås i stykker.",
      "Ifølge PEGI er volden urealistisk: hurtige slag med lysglimt, og fjender forsvinder uden synlige skader."],
  godt=[("Opdagelse","Man finder hemmeligheder ved at grave og smadre."),("Udfordring","Banerne bliver gradvist sværere.")],
  op=[("vold","Mange slag","PEGI: hurtige slag mod fantasifigurer med lysglimt."),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet.")],
  tryg=[T_SW],
  snak=["Hvad var det sjoveste at smadre?","Hvad er Donkey Kongs største ønske?"],
  tem=["Platformspil","Nintendo","Action"], prak=["Kun Nintendo Switch 2"])

g("Nintendo Switch Sports", plat="sw", tempo=(2,"Aktivt spil, hvor man bevæger kroppen"),
  kort="Sportsspil med bevægelse, hvor man spiller tennis, bowling, fodbold, badminton, volleyball og sværdkamp.",
  om=["I Nintendo Switch Sports holder man controlleren og svinger med armene som i den rigtige sport. Man kan spille mod computeren, mod familien eller online.",
      "PEGI giver 7 år på grund af sværdkampen Chambara, hvor figurerne slår med sværd. Det er tegneserieagtigt uden synlig skade."],
  godt=[("Bevægelse","Man står op og bevæger sig."),("Familiespil","Let at forstå for alle aldre.")],
  op=[("kontakt_fremmede","Online","Man kan spille online mod fremmede. "+NS),("andet","Plads omkring sig","Hold afstand til ting og andre, når der svinges.")],
  tryg=["Brug håndledsremmen, og ryd plads omkring jer.",T_SW],
  snak=["Hvilken sport var sjovest?","Kunne du mærke det i armene bagefter?"],
  tem=["Sport","Bevægelse","Familiespil"], prak=["Nintendo Switch","PEGI nævner ikke køb i spillet"])

g("Fall Guys", plat="multi", tempo=(3,"Kaotiske forhindringsløb mod mange andre"),
  kort="Gratis online festspil, hvor små, klodsede figurer dyster i forhindringsløb, til kun én er tilbage.",
  om=["I Fall Guys spiller man en lille, gelé-agtig figur, der skal gennem runde efter runde af forhindringsbaner og gåder mod mange andre spillere online. Til sidst står kun én tilbage som vinder. Man kan spille alene eller i grupper på op til fire.",
      "Ifølge PEGI bliver figurerne kastet rundt og skubbet, men ingen kommer til skade. Spillet er gratis at hente og tjener penge på køb af dragter og en sæsonpas."],
  godt=[("Sjovt og fjollet","Klodsede figurer giver mange grin."),("Ingen vold","PEGI: ingen skade eller smerte.")],
  op=[("koeb_reklamer","Gratis, men med køb","Spillet er gratis, men tjener penge på dragter og sæsonpas for rigtige penge."),("kontakt_fremmede","Online med fremmede","Man spiller altid online med fremmede; på nogle konsoller kan grupper tale sammen.")],
  tryg=["Sæt beløbsgrænse eller køb-godkendelse på konsollen, og tal om, hvad dragter koster.","Spillet kræver en Epic Games-konto. Opret barnets konto med rigtig alder, så Epics forældrekontrol slår til.",T_SW,T_PS],
  snak=["Hvor langt nåede du i dag?","Hvad synes du om, at dragterne koster rigtige penge?"],
  tem=["Festspil","Online","Gratis med køb"], prak=["Switch, PlayStation, Xbox, PC","Gratis at hente","Kræver Epic Games-konto"])

g("Rocket League", plat="multi", tempo=(3,"Hurtig fodbold med raketbiler"),
  kort="Fodbold med raketdrevne biler, mest online mod andre.",
  om=["Rocket League er fodbold med biler: to hold forsøger at skubbe en kæmpe bold i mål. Bilerne kan hoppe og flyve med raketter, så det kræver øvelse at blive god.",
      "PEGI har ingen bemærkninger om indhold. Spillet er gratis at hente og tjener penge på udseende til bilerne. Det spilles mest online med fremmede, og der er tekstchat."],
  godt=[("Holdspil","Man skal samarbejde."),("Øvelse giver resultater","Man kan mærke, at man bliver bedre.")],
  op=[("kontakt_fremmede","Chat med fremmede","Der er tekstchat i kampene; slå den fra eller begræns den i indstillingerne."),("koeb_reklamer","Køb af udseende","Gratis at hente, men biler og pynt koster rigtige penge.")],
  tryg=["Spillet kræver en Epic Games-konto. Opret barnets konto med rigtig alder.","Begræns chat i spillets indstillinger og på konsollen.",T_SW],
  snak=["Hvordan gik det med holdet i dag?","Var der nogen i chatten, der var søde eller sure?"],
  tem=["Sport","Online","Biler"], prak=["Gratis at hente","Kræver Epic Games-konto"])

g("EA SPORTS FC 27", plat="multi", tempo=(3,"Hurtig fodbold med rigtige spillere og hold"),
  kort="Fodboldspillet med rigtige spillere og klubber. PEGI 16 på grund af køb af spillerpakker med tilfældigt indhold.",
  om=["EA SPORTS FC 27 er det årlige fodboldspil fra EA, tidligere kendt som FIFA. Man styrer rigtige spillere og hold og kan spille kampe, karriere og den populære Ultimate Team-tilstand.",
      "PEGI har mærket spillet 16 år, ikke på grund af vold, men fordi man kan købe FC Points for rigtige penge og bruge dem på spillerpakker med tilfældigt indhold. Man ved ikke på forhånd, hvad man får, og man kan købe pakker igen og igen. Ifølge PEGI kan forældre sætte en månedlig grænse via EA-kontoen.",
      "Mange børn under 16 spiller spillet. Kampe og karriere kan spilles uden at købe noget; det er især Ultimate Team, der frister."],
  godt=[("Fodbold","Børn lærer spillere, klubber og taktik at kende."),("Sammen","Man kan spille kampe mod hinanden i sofaen.")],
  op=[("koeb_reklamer","Spillerpakker med tilfældigt indhold","PEGI: pakker købt for rigtige penge med tilfældige spillere, som kan købes uendeligt mange gange."),("kontakt_fremmede","Online","Man kan spille online mod fremmede.")],
  tryg=["Sæt en månedlig beløbsgrænse i EA-kontoens familieindstillinger, som PEGI nævner.","Sæt beløbsgrænsen på konsollen til 0 kr., hvis barnet ikke skal kunne købe.",T_PS,T_XB],
  snak=["Hvad er forskellen på at købe en pakke og at købe en bestemt ting?","Hvor meget synes du, det er okay at bruge på et spil om måneden?"],
  tem=["Fodbold","Sport","Lootbokse"], prak=["PlayStation, Xbox, PC","PEGI 16 for køb"])

g("Apex Legends", plat="multi", tempo=(3,"Hurtige skudkampe i hold"),
  kort="Gratis online skydespil i battle royale-stil, hvor hold på tre kæmper om at være de sidste overlevende.",
  om=["I Apex Legends danner man hold på tre og kæmper mod op til 60 spillere om at blive det sidste hold. Hver figur, en legend, har sine egne evner.",
      "PEGI giver 16 år: man bruger moderne våben som pistoler, snigskytteriffler og granater, der er blodsprøjt, og særlige afslutningsscener viser realistisk vold. Spillet er gratis at hente og tjener penge på køb i spillet. Man taler ofte med holdet via stemmechat."],
  godt=[("Samarbejde","Holdet skal tale sammen og have en plan.")],
  op=[("vold","Realistiske våben og blod","PEGI: moderne våben, blod og realistiske afslutningsscener."),("kontakt_fremmede","Stemmechat med fremmede","Man bliver sat på hold med fremmede og kan tale med dem."),("koeb_reklamer","Gratis med køb","Gratis at hente, men med køb i spillet.")],
  tryg=["Slå stemmechat fra eller begræns den til venner på konsollen.",T_PS,T_XB],
  snak=["Hvem spiller du med, og taler I sammen?","Hvorfor tror du, spillet er mærket fra 16 år?"],
  tem=["Skydespil","Online","Battle royale"], prak=["Gratis at hente","PEGI 16"])

g("Call of Duty: Warzone", plat="multi", tempo=(3,"Hektiske skudkampe mod mange"),
  kort="Gratis online krigsskydespil i battle royale-stil. PEGI 18 for grov vold og groft sprog.",
  om=["Warzone er den gratis online-del af Call of Duty. Mange spillere hoppes ned på et stort kort og kæmper, til kun ét hold er tilbage.",
      "Ifølge PEGI er der grafisk vold mod menneskelignende figurer med skydevåben, sprængstoffer og knive. Hoveder kan eksplodere, og kroppe kan rives i stykker. Spillet har stemmechat med fremmede og køb for rigtige penge."],
  godt=[],
  op=[("vold","Grov, grafisk vold","PEGI: blod, eksploderende hoveder og kropsdele."),("kontakt_fremmede","Stemmechat med fremmede","Man taler med fremmede voksne under kampene."),("koeb_reklamer","Gratis med køb","Gratis at hente, men med køb af udstyr og sæsonpas."),("sprog","Groft sprog","PEGI nævner grove bandeord.")],
  tryg=["Sæt aldersgrænsen på konsollen, så spil mærket 18 ikke kan startes.",T_PS,T_XB],
  snak=["Hvad ved du om Warzone fra venner?","Hvad gør du, hvis nogen siger grimme ting i chatten?"],
  tem=["Skydespil","Krig","Kun for voksne"], prak=["Gratis at hente","PEGI 18"])

g("Call of Duty: Black Ops 7", plat="psxb", tempo=(3,"Hektiske skudkampe"),
  kort="Krigsskydespil med kampagne, online kampe og zombier. PEGI 18 for grov vold og groft sprog.",
  om=["Black Ops 7 er et af de nyeste Call of Duty-spil. Det har en kampagne, man kan spille sammen, online kampe mod andre og en zombie-tilstand, hvor man skal overleve.",
      "Ifølge PEGI er der grafisk vold, hvor lemmer kan skydes af, halshugning og kraftige blodeffekter, og der bandes meget. Online-delen har stemmechat med fremmede."],
  godt=[],
  op=[("vold","Grov, grafisk vold","PEGI: lemlæstelse, halshugning og meget blod."),("kontakt_fremmede","Stemmechat med fremmede","Man taler med fremmede voksne i online-kampene."),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet."),("sprog","Groft sprog","PEGI nævner grove bandeord.")],
  tryg=["Sæt aldersgrænsen på konsollen, så spil mærket 18 ikke kan startes.",T_PS,T_XB],
  snak=["Hvorfor tror du, spillet er mærket fra 18 år?","Hvad snakker de om i chatten?"],
  tem=["Skydespil","Krig","Kun for voksne"], prak=["PlayStation, Xbox, PC","PEGI 18"])

g("Valorant", plat="pc", tempo=(3,"Taktiske skudkampe fem mod fem"),
  kort="Gratis taktisk skydespil til pc, hvor to hold på fem dyster om at plante eller desarmere en bombe.",
  om=["I Valorant spiller to hold på fem mod hinanden online. Det ene hold skal plante en bombe, det andet forhindre det. Hver figur har særlige evner, og det kræver meget samarbejde.",
      "PEGI giver 16 år for realistisk og vedvarende skydevold med blod. Spillet er gratis og tjener penge på udseende til våben. Man taler med holdet via stemmechat, ofte med fremmede."],
  godt=[("Taktik og samarbejde","Holdet skal kommunikere og planlægge.")],
  op=[("vold","Realistisk skydevold","PEGI: realistisk vold med blod."),("kontakt_fremmede","Stemmechat med fremmede","Man er på hold med fremmede, også voksne."),("koeb_reklamer","Gratis med køb","Udseende til våben koster rigtige penge.")],
  tryg=["Slå stemme- og tekstchat fra i spillets indstillinger, eller begræns den til venner.",T_PC],
  snak=["Hvem spiller du med?","Hvordan taler folk til hinanden i chatten?"],
  tem=["Skydespil","Online","Taktik"], prak=["Kun PC","Gratis at hente","PEGI 16"])

g("Marvel’s Spider-Man 2", plat="pcps", tempo=(3,"Svæv gennem New York og hurtige kampe"),
  kort="Superheltespil, hvor Peter Parker og Miles Morales svinger sig gennem New York og kæmper mod Kraven.",
  om=["I Marvel's Spider-Man 2 spiller man både Peter Parker og Miles Morales, som skal stoppe Kraven the Hunter og hans bande i New York. Man svinger sig rundt i byen og slås mod skurke.",
      "PEGI giver 16 år, fordi filmsekvenserne indeholder stærk og realistisk vold, fx en scene hvor en mand får brækket nakken. I selve spillet er volden mere moderat, men med blodsprøjt, når nogen bliver skudt."],
  godt=[("Superhelte","Mange børn kender figurerne fra film."),("Fri bevægelse","At svinge gennem byen er sjovt i sig selv.")],
  op=[("vold","Realistisk vold i filmscener","PEGI: stærk vold i filmsekvenserne og blod i kampene."),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet.")],
  tryg=[T_PS,"Spillet kan ikke spilles online med fremmede, så her handler det mest om indholdet."],
  snak=["Hvorfor tror du, spillet er mærket fra 16, når filmene er for yngre?","Hvad var mest voldsomt?"],
  tem=["Superhelte","Action","Marvel"], prak=["PlayStation 5, PC","PEGI 16"])

g("The Last of Us Part I", plat="pcps", tempo=(2,"Langsom, anspændt overlevelse med brutale kampe"),
  kort="Overlevelsesspil for voksne i en verden efter en dødelig smitte. PEGI 18 for grov vold og tortur.",
  om=["The Last of Us Part I er en ny udgave af det berømte spil, hvor Joel og pigen Ellie forsøger at overleve i et USA, der er ødelagt af en smitte, som gør mennesker til monstre. Mange kender historien fra tv-serien.",
      "Ifølge PEGI er der grafisk vold med halshugning, lemlæstelse og meget blod, scener med tortur og groft sprog. Stemningen er dyster og uhyggelig."],
  godt=[],
  op=[("vold","Grov vold og tortur","PEGI: halshugning, lemlæstelse, blod og tortur."),("uhygge","Dyster og uhyggelig","Smittede monstre og en anspændt stemning."),("sprog","Groft sprog","PEGI nævner grove bandeord.")],
  tryg=["Sæt aldersgrænsen på konsollen, så spil mærket 18 ikke kan startes.",T_PS],
  snak=["Har du set eller hørt om tv-serien?","Hvorfor tror du, spillet er for voksne?"],
  tem=["Overlevelse","Gys","Kun for voksne"], prak=["PlayStation 5, PC","PEGI 18"])

g("ELDEN RING", plat="multi", tempo=(2,"Svære kampe og fri udforskning"),
  kort="Meget svært fantasy-rollespil i en stor, åben verden. PEGI 16 for realistisk vold og blod.",
  om=["I Elden Ring rejser man gennem The Lands Between for at finde stykkerne af Elden Ring og blive Elden Lord. Spillet er berømt for at være meget svært, med kæmpestore bosser, der kræver mange forsøg.",
      "PEGI giver 16 år for realistisk vold mod mennesker og fantasifigurer med store blodeffekter. Der er også uhyggelige monstre."],
  godt=[("Udholdenhed","Man lærer af nederlag og prøver igen.")],
  op=[("vold","Realistisk vold og blod","PEGI: realistisk vold med store blodeffekter."),("uhygge","Uhyggelige monstre","Store, groteske monstre."),("koeb_reklamer","Udvidelse","PEGI nævner køb i spillet.")],
  tryg=[T_PS,T_XB],
  snak=["Hvordan holder du ud, når en boss er svær?","Hvad var det mest uhyggelige?"],
  tem=["Fantasy","Rollespil","Svært"], prak=["PlayStation, Xbox, PC","PEGI 16"])

g("Hogwarts Legacy", plat="multi", tempo=(2,"Udforskning og magiske kampe"),
  kort="Rollespil i Harry Potters verden, hvor man er elev på Hogwarts i 1800-tallet.",
  om=["I Hogwarts Legacy er man en ny elev på Hogwarts længe før Harry Potter. Man udforsker skolen og omegnen, lærer trylleformularer, brygger eliksirer og passer magiske dyr.",
      "PEGI giver 12 år for hyppig, moderat vold, mest med trylleformularer, hvor figurer brænder, svæver eller føler smerte, men uden synlige skader. Der er også mildt bandeord som 'bloody' og 'bastard'."],
  godt=[("Harry Potter-universet","Mange børn elsker at gå rundt på Hogwarts."),("Udforskning","Der er meget at opdage.")],
  op=[("vold","Magiske kampe","PEGI: hyppig, moderat vold med trylleformularer."),("sprog","Mildt bandeord","PEGI nævner fx 'bloody' og 'bastard'."),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet.")],
  tryg=[T_PS,T_XB,T_SW],
  snak=["Hvilket kollegium er du på, og hvorfor?","Hvilken trylleformular ville du ønske var rigtig?"],
  tem=["Harry Potter","Magi","Rollespil"], prak=["PlayStation, Xbox, Switch, PC","Ingen online med fremmede"])

g("ASTRO BOT", plat="ps", tempo=(2,"Farverigt platformspil med lidt spændende bosser"),
  kort="Charmerende platformspil til PlayStation 5, hvor den lille robot Astro skal redde sin besætning.",
  om=["I ASTRO BOT styrer man den lille robot Astro, der rejser gennem mange farverige verdener for at redde sit mandskab. Spillet bruger PS5-controllerens vibrationer og bevægelse på sjove måder.",
      "PEGI giver 7 år: kampene er milde, og fjender forsvinder i en eksplosion eller går i stykker, men der er mange bosskampe, og nogle bosser kan virke skræmmende på små børn."],
  godt=[("Let og sjovt","Banerne er lette at gå til."),("Opdagelse","Masser af små hemmeligheder.")],
  op=[("uhygge","Store bosser","PEGI: nogle bosser kan skræmme små børn.")],
  tryg=[T_PS],
  snak=["Hvilken verden var sjovest?","Hvor mange robotter har du reddet?"],
  tem=["Platformspil","Robotter","PlayStation"], prak=["Kun PlayStation 5","PEGI nævner ikke køb i spillet"])

g("Disney Dreamlight Valley", plat="multi", tempo=(1,"Roligt landbrug og hygge"),
  kort="Hyggeligt Disney-spil, hvor man bygger en magisk landsby op igen sammen med kendte Disney-figurer.",
  om=["I Disney Dreamlight Valley kommer man til en landsby, hvor beboerne har mistet hukommelsen, og farverne er forsvundet. Man laver sin egen figur, hus og have og løser opgaver for Disney- og Pixar-figurer for at bringe magien tilbage.",
      "PEGI har ingen bemærkninger om indhold, men nævner køb i spillet. Man kan købe en valuta for rigtige penge til ekstra tøj og pynt."],
  godt=[("Roligt og trygt","Ingen kamp."),("Kendte figurer","Mange kendte Disney-figurer."),("Opgaver","Man lærer at planlægge og følge opgaver.")],
  op=[("koeb_reklamer","Køb af pynt","PEGI nævner køb i spillet; ekstra tøj og pynt koster rigtige penge.")],
  tryg=["Sæt beløbsgrænse eller køb-godkendelse på konsollen.",T_SW,T_PS],
  snak=["Hvilken Disney-figur har du hjulpet?","Hvad har du bygget i landsbyen?"],
  tem=["Disney","Hygge","Byg selv"], prak=["Switch, PlayStation, Xbox, PC"])

g("It Takes Two", plat="multi", tempo=(2,"Afvekslende eventyr for to"),
  kort="Samarbejdsspil for to, hvor et forældrepar, der skal skilles, er blevet forvandlet til dukker.",
  om=["I It Takes Two spiller to personer sammen, altid. Cody og May er ved at blive skilt og bliver forvandlet til små dukker. For at komme tilbage skal de samarbejde gennem mange forskellige baner.",
      "PEGI giver 12 år: volden er urealistisk uden blod, men i én scene skal spillerne skade og dræbe en legetøjsfigur, som er bange, og det kan gøre yngre børn kede af det. Der er også lidt bandeord. Temaet skilsmisse kan give anledning til en snak."],
  godt=[("Samarbejde","Man kan kun komme videre sammen."),("Sammen med en voksen","Godt at spille med en forælder.")],
  op=[("vold","Én hård scene","PEGI: en scene hvor man skal dræbe en bange legetøjsfigur."),("sprog","Lidt bandeord","PEGI nævner fx 'shit' og 'goddamn it'."),("andet","Skilsmisse","Historien handler om forældre, der skal skilles.")],
  tryg=["Spil det sammen med barnet; det er lavet til to.",T_PS,T_XB],
  snak=["Hvordan samarbejdede vi?","Hvad tænker du om, at Cody og May skulle skilles?"],
  tem=["Samarbejde","Eventyr","For to"], prak=["Skal spilles af to","PlayStation, Xbox, Switch, PC"])

g("LEGO Star Wars The Skywalker Saga", plat="multi", tempo=(2,"Sjove kampe og gåder i LEGO-stil"),
  kort="LEGO-eventyr gennem alle ni Star Wars-film med humor, gåder og kampe.",
  om=["I LEGO Star Wars The Skywalker Saga spiller man sig gennem alle ni Star Wars-film med LEGO-figurer. Man kæmper, løser gåder og samler og låser op for hundredvis af figurer.",
      "PEGI giver 7 år: kampene er hyppige, men komiske, og fjender går i LEGO-stykker. Nogle scener kan være skræmmende for små børn, fx en jagt med et kæmpe monsterfisk. To kan spille sammen på én skærm."],
  godt=[("To sammen","En voksen kan spille med."),("Humor","LEGO-humoren gør det sjovt for alle.")],
  op=[("vold","Komiske kampe","PEGI: hyppige, men urealistiske kampe."),("uhygge","Enkelte uhyggelige scener","PEGI nævner fx en jagt med et monsterfisk."),("koeb_reklamer","Ekstra figurpakker","PEGI nævner køb i spillet.")],
  tryg=[T_PS,T_XB,T_SW],
  snak=["Hvilken figur er din yndlings?","Hvilken film var sjovest at spille?"],
  tem=["LEGO","Star Wars","Eventyr"], prak=["To på én skærm","Alle konsoller og PC"])

g("LEGO Harry Potter Collection", plat="xb", tempo=(2,"Sjove kampe og gåder i LEGO-stil"),
  kort="To LEGO-spil, der genfortæller alle syv Harry Potter-bøger med humor og gåder.",
  om=["LEGO Harry Potter Collection samler LEGO Harry Potter: Years 1-4 og Years 5-7. Man følger Harry, Ron og Hermione gennem alle årene på Hogwarts, løser gåder med trylleformularer og samler figurer.",
      "PEGI giver 7 år for mild vold og frygt. Som i andre LEGO-spil er volden komisk, men enkelte væsner og scener kan være uhyggelige. To kan spille sammen."],
  godt=[("To sammen","Godt at spille med en voksen eller søskende."),("Harry Potter","Følger bøgerne og filmene.")],
  op=[("uhygge","Enkelte uhyggelige væsner","PEGI nævner frygt."),("vold","Komiske kampe","PEGI nævner mild vold.")],
  tryg=[T_XB],
  snak=["Hvilken trylleformular brugte du mest?","Var der noget, der var uhyggeligt?"],
  tem=["LEGO","Harry Potter","Eventyr"], prak=["To på én skærm"])

g("Minecraft Dungeons", plat="multi", tempo=(2,"Kampe i hulerne i Minecraft-stil"),
  kort="Action-eventyr i Minecraft-universet, hvor op til fire kæmper sig gennem huler og fangekældre.",
  om=["Minecraft Dungeons er ikke et byggespil, men et eventyr med kampe. Op til fire spillere kæmper sammen mod skeletter, edderkopper og zombier for at stoppe den onde Arch-Illager.",
      "Ifølge PEGI er der ingen blod eller skader; fjender går i stykker i små firkanter. Men hulerne er mørke og dystre, og nogle store monstre kan forstyrre små børn."],
  godt=[("Sammen","Op til fire på samme skærm."),("Kendt univers","Børn, der kender Minecraft, finder sig hurtigt til rette.")],
  op=[("uhygge","Mørke huler og monstre","PEGI: dystre steder og store monstre kan skræmme små børn.")],
  tryg=[T_SW,T_PS,T_XB],
  snak=["Hvilket våben var bedst?","Var der et monster, der var uhyggeligt?"],
  tem=["Minecraft","Eventyr","Samarbejde"], prak=["Op til 4 på én skærm","Alle konsoller og PC"])

g("Minecraft Legends", plat="multi", tempo=(2,"Strategi og kampe"),
  kort="Strategispil i Minecraft-universet, hvor man samler hære og forsvarer Overworld mod en invasion.",
  om=["I Minecraft Legends redder man Overworld fra en invaderende hær. Man bruger en magisk lut til at styre andre figurer, samle ressourcer og bygge forsvar.",
      "PEGI giver 7 år: kampe er en stor del af spillet, men reaktionerne er urealistiske, og der er ingen synlige skader. Nogle store, vrede figurer kan virke truende, men de optræder mest komisk."],
  godt=[("Strategi","Man planlægger forsvar og angreb."),("Samarbejde","Kan spilles sammen med andre.")],
  op=[("vold","Kampe","PEGI: meget kamp, men urealistisk."),("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet.")],
  tryg=[T_PS,T_XB],
  snak=["Hvordan forsvarede du landsbyen?","Hvad er forskellen på dette og almindelig Minecraft?"],
  tem=["Minecraft","Strategi","Eventyr"], prak=["PlayStation, Xbox, PC"])

g("Overcooked 2", plat="multi", tempo=(3,"Kaotisk madlavning på tid"),
  kort="Kaotisk madlavningsspil, hvor man sammen skal nå at lave retter i skøre køkkener.",
  om=["I Overcooked 2 arbejder man sammen i et køkken, hvor man skal hakke, koge og servere retter, før tiden løber ud. Køkkenerne er skøre: de flytter sig, ligger på flåder eller deles op af ild.",
      "PEGI har ingen bemærkninger om indhold. Spillet handler om at tale sammen og fordele opgaver, og det kan give både grin og råb."],
  godt=[("Samarbejde","Man skal tale sammen og fordele opgaver."),("Familiespil","Op til fire på én skærm.")],
  op=[("andet","Kan give højlydte skænderier","Tidspres kan give frustration; tag en pause, hvis det koger over.")],
  tryg=[T_SW,T_PS],
  snak=["Hvem var bedst til at hakke, og hvem til at servere?","Hvordan kan vi samarbejde bedre næste gang?"],
  tem=["Madlavning","Samarbejde","Familiespil"], prak=["Op til 4 på én skærm","PEGI nævner ikke køb i spillet"])

g("Sonic Superstars", plat="multi", tempo=(3,"Hurtigt platformspil"),
  kort="Klassisk Sonic-platformspil, hvor Sonic, Tails, Knuckles og Amy redder dyr fra Dr. Eggman.",
  om=["I Sonic Superstars løber man hurtigt gennem baner fra siden som Sonic, Tails, Knuckles eller Amy og redder dyr, som Dr. Eggman har fanget i robotter.",
      "Ifølge PEGI er volden helt mild: når man hopper på en robot, forsvinder den og et lille dyr springer ud. Op til fire kan spille sammen."],
  godt=[("Fire sammen","Op til fire kan spille på samme skærm."),("Reaktionsevne","Øver hurtige reaktioner.")],
  op=[("koeb_reklamer","Køb i spillet","PEGI nævner køb i spillet (fx ekstra dragter).")],
  tryg=[T_SW,T_PS,T_XB],
  snak=["Hvilken figur er hurtigst?","Hvor mange dyr reddede du?"],
  tem=["Platformspil","Sonic","Fart"], prak=["Op til 4 på én skærm"])

g("Stardew Valley", plat="ps", tempo=(1,"Roligt landliv"),
  kort="Hyggeligt landbrugsspil, hvor man overtager en gammel gård og bygger et nyt liv op.",
  om=["I Stardew Valley arver man en gammel, tilgroet gård. Man rydder markerne, sår og høster, passer dyr, fisker og lærer byens indbyggere at kende. Man bestemmer selv sit tempo.",
      "PEGI giver 12 år udelukkende fordi der i byen er et kasino, hvor man kan veksle spillets penge til jetoner og spille blackjack og spilleautomater med vejledning. Ellers er spillet roligt og fredeligt."],
  godt=[("Roligt og hyggeligt","Intet tidspres og ingen voldsomme kampe."),("Planlægning","Man planlægger årstider, afgrøder og penge."),("Sammen","Kan spilles af flere.")],
  op=[("koeb_reklamer","Kasino i spillet","PEGI: kasino med blackjack og spilleautomater for spillets penge.")],
  tryg=[T_PS,"Tal om kasinoet, hvis barnet finder det: det er spillets penge, men reglerne er de samme som i rigtig gambling."],
  snak=["Hvad dyrker du på din gård?","Hvorfor tror du, kasinoet gør spillet til 12 år?"],
  tem=["Landbrug","Hygge","Rollespil"], prak=["PlayStation 4","PEGI 12 for gambling"])

g("Terraria", plat="sw", tempo=(2,"Udforskning, byggeri og kampe"),
  kort="2D-eventyr, hvor man graver, bygger og kæmper mod monstre i en verden fra siden.",
  om=["Terraria minder lidt om Minecraft, men set fra siden. Man graver efter materialer, bygger huse og våben og udforsker huler. Om natten kommer zombier, og der er mange bosser.",
      "PEGI giver 12 år: volden er urealistisk, men der er nogle blodeffekter, og figurer går i stykker, når de dør."],
  godt=[("Byg og udforsk","Meget frihed og kreativitet."),("Sammen","Kan spilles sammen med venner.")],
  op=[("vold","Kampe med blod","PEGI: urealistisk vold, men med blodeffekter."),("uhygge","Zombier om natten","Monstre og bosser kan være uhyggelige.")],
  tryg=[T_SW],
  snak=["Hvad har du bygget?","Hvilken boss var sværest?"],
  tem=["Byg selv","Eventyr","2D"], prak=["Nintendo Switch"])

LEGO_ID="26837c78-b2f2-4e5b-9f1d-9c53efb3e3c1"; FN_ID="07d1d94e-a688-49fe-8ba2-1ab32e81612a"
T_EPIC_MODE="I Epics forældrekontrol kan du sætte en aldersgrænse for oplevelser i Fortnite (fx kun til og med 7 år, så LEGO Fortnite er med, men Battle Royale med PEGI 12 ikke er) og slå øer lavet af andre fra."
g("Fortnite", plat="multi", id=FN_ID, se=[LEGO_ID], tempo=(3,"Battle Royale er hurtigt; LEGO og musik er roligere"),
  kort="Én gratis app med mange spil: Battle Royale, LEGO Fortnite, musikspillet Festival og tusindvis af øer lavet af andre.",
  om=["Fortnite er i dag ikke ét spil, men en platform med mange forskellige oplevelser i samme app. Den mest kendte er Battle Royale, hvor op til 100 spillere kæmper, til kun én eller ét hold er tilbage. PEGI har mærket Battle Royale 12 år for moderat vold uden blod.",
      "I samme app ligger LEGO Fortnite (PEGI 7), hvor man bygger og overlever i en LEGO-verden, musikspillet Fortnite Festival (PEGI 12 for bandeord og sangtekster) og tusindvis af øer, som andre har lavet. PEGI skriver, at øerne hele tiden ændrer sig, og at noget kan være uegnet for yngre børn.",
      "Det betyder, at et barn, der har fået lov til LEGO Fortnite, kan skifte til Battle Royale eller andre øer med få tryk og uden ny download. Derfor er Epics forældrekontrol vigtig: her kan du vælge, hvilke aldersgrænser og hvilke slags oplevelser barnet må åbne."],
  godt=[("Mange måder at spille på","Byggeri i LEGO Fortnite, musik i Festival og holdspil."),("Sammen med venner","Mange børn spiller det sammen med vennerne.")],
  op=[("vold","Kamp i Battle Royale","PEGI 12 for moderat vold uden blod. App Store angiver hyppig tegneserievold."),("koeb_reklamer","V-Bucks og tilfældige køb","Man køber V-Bucks for rigtige penge, og øer fra andre udviklere kan have betalte tilfældige genstande."),("kontakt_fremmede","Tale med fremmede","Der er stemme- og tekstchat. Under 10 år kan barnet kun chatte med venner, hvis kontoen har rigtig alder."),("andet","Øer lavet af andre","Indholdet på øerne skifter hele tiden, og PEGI skriver, at noget kan være uegnet for yngre børn.")],
  tryg=["Opret barnets Epic-konto med rigtig fødselsdato, så de aldersbestemte grænser slår til.",T_EPIC_MODE,"Lav en forældre-PIN til køb og nye venner, og vælg hvem barnet må tale og skrive med.",T_PS,T_SW],
  snak=["Hvilke dele af Fortnite spiller du, og hvem spiller du med?","Hvad koster V-Bucks i rigtige penge, og hvad har du lyst til at købe?"],
  tem=["Battle royale","LEGO","Online"], prak=["Gratis at hente","Alle konsoller, PC og mobil","Kræver Epic Games-konto"],
  src=[("PEGI","https://pegi.info/search-pegi?q=fortnite"),("App Store","https://apps.apple.com/dk/app/fortnite/id6483539426"),("Epic Games forældrekontrol","https://safety.epicgames.com/parental-controls")])

g("LEGO Fortnite", plat="multi", id=LEGO_ID, se=[FN_ID], tempo=(2,"Byg og udforsk i eget tempo, med enkelte kampe"),
  kort="LEGO-byggespil i en åben verden, hvor man samler materialer, bygger en landsby og overlever, alene eller med venner. Spilles inde i Fortnite.",
  om=["LEGO Fortnite er et overlevelses- og byggespil i en stor, åben LEGO-verden. Man samler ressourcer, bygger huse og landsbyer, laver redskaber og forsvarer sig mod fjender. Man kan spille alene eller sammen med venner.",
      "PEGI har mærket LEGO Fortnite 7 år for urealistisk vold i et børnevenligt univers: fjender er LEGO-figurer, der falder fra hinanden i klodser. PEGI nævner også køb af V-Bucks og online chat.",
      "Vigtigt: LEGO Fortnite er ikke en selvstændig app. Den åbnes inde i Fortnite, hvor Battle Royale (PEGI 12) og tusindvis af øer lavet af andre ligger lige ved siden af. Brug Epics forældrekontrol til at bestemme, hvad barnet må åbne."],
  godt=[("Kreativitet","Man bygger sin egen landsby med LEGO."),("Sammen","Kan spilles med venner."),("Planlægning","Man samler og fordeler ressourcer.")],
  op=[("vold","Kampe mod LEGO-figurer","PEGI: urealistisk vold, figurer falder fra hinanden i klodser."),("koeb_reklamer","V-Bucks","PEGI nævner køb af V-Bucks for rigtige penge."),("kontakt_fremmede","Online chat","PEGI nævner online chat."),("andet","Resten af Fortnite er ét tryk væk","Barnet kan skifte til Battle Royale og andre øer uden ny download.")],
  tryg=["Opret barnets Epic-konto med rigtig fødselsdato.",T_EPIC_MODE,"Lav en forældre-PIN til køb, og sæt V-Bucks på tilfældige genstande fra.",T_PS,T_SW],
  snak=["Hvad har du bygget i din landsby?","Hvad gør du, hvis du får lyst til at prøve Battle Royale?"],
  tem=["LEGO","Byg selv","Overlevelse"], prak=["Gratis i Fortnite","Alle konsoller, PC og mobil","Kræver Epic Games-konto"],
  src=[("PEGI","https://pegi.info/search-pegi?q=LEGO%20Fortnite"),("Epic Games forældrekontrol","https://safety.epicgames.com/parental-controls")])
