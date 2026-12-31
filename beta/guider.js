// Guider til forældre (31/12-2026): temaerne på /guider/ og de nyeste artikler. De første 13 artikler ligger i VIDEN i app.js.
// Alle artikler har adressen /viden/<k>/. Regel: kun det, kilderne selv siger, med link og dato. Ingen egne råd. Kildetjek 31/12-2026: hver påstand er holdt op mod kildens ordlyd.
(() => {
  const SDU = ['SDU for Sundhedsstyrelsen: Skærmtid, fysisk aktivitet og stillesiddende tid (2020)', 'https://sst.dk/-/media/Udgivelser/2020/Digital-sundhed/Skaermtid-og-hhv-fysisk-aktivitet-og-stillesiddende-tid.ashx'];
  const SSTR = ['Sundhedsstyrelsen: Skærmbrug i fritiden', 'https://www.sst.dk/vidensbase/forebyggelse/anbefalinger-om-brug-af-skaerm/skaermbrug-i-fritiden-saadan-kan-du-goere'];
  const SSTN = ['Sundhedsstyrelsen: Baggrundsnotat om skærmbrug (2023)', 'https://www.sst.dk/media/13bkv0up/baggrundsnotat-sundhedsstyrelsens-anbefalinger-om-skaermbrug-06102023.pdf'];
  const BV = a => [`Børns Vilkår: Skærmguiden ${a} år`, `https://bornsvilkar.dk/skaermguiden/${a}-aar/`];
  const SMAA = ['Børns Vilkår: Små børns liv med skærme (2023)', 'https://bornsvilkar.dk/wp-content/uploads/2023/11/Smaa-boerns-liv-med-skaerme-nov2023-1.pdf'];
  const KONF = ['Børns Vilkår og YouSee: Konflikter om digitale medier (2021)', 'https://bornsvilkar.dk/?p=36093'];
  const JAMA = ['Schmidt-Persson m.fl., JAMA Network Open (2024, på engelsk)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11245724/'];
  const GAMER = ['Medierådet: Børn gamer (2026)', 'https://cdn1.gopublic.dk/medieraadet/Media/639077052319448709/boerngamer_2026.pdf'];
  const WHO = ['WHO: Gaming disorder (på engelsk)', 'https://www.who.int/standards/classifications/frequently-asked-questions/gaming-disorder'];
  const TEMPO = ['Forskningsgennemgang i BMC Psychology (2024, på engelsk)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11044375/'];
  const GYS = ['Medierådet: Det gode gys', 'https://cdn.medieraadet.dk/medieraadet/Media/638412513137704588/Det%20gode%20gys%20folder.pdf'];
  const T = '31. dec. 2026';
  const nye = [
    { k:'passiv', t:'Bliver børn passive af skærm?', kort:'Det ved man om skærm og bevægelse, og sådan får I mere aktiv skærmtid', ikon:'↯', tjekket:T,
      afsnit:[
        { h:'Det ved man', p:['Børn, der bruger mere skærm, sidder også lidt mere stille. Sammenhængen er svag, og forskerne kalder den usikker.', 'For bevægelse finder studierne enten ingen sikker sammenhæng eller en svag: mere skærm og lidt mindre bevægelse.', 'Spil, hvor man bevæger sig foran skærmen, får ikke børn til at bevæge sig mere i alt.'], kilder:[SDU] },
        { h:'Der er forskel på skærm', p:['Børns Vilkår skelner mellem passiv underholdning og aktiv leg, og råder til at vælge det aktive og kreative først.', 'De fraråder passiv skærm, som en algoritme styrer, fx korte videoer, fordi det holder barnet fast.'], kilder:[BV('3-6'), BV('6-9')] },
        { h:'Det kan I gøre', p:['Hjælp barnet med at bevæge sig mindst 60 minutter hver dag. Det gælder fra 5 til 17 år.', 'Vælg videoer, hvor de mindste selv er med, fx dans og rytmik.', 'Lad ikke skærmen tage tiden fra leg og bevægelse.', 'Hjælp barnet med at mødes med vennerne, også uden for skærmen.'], kilder:[SSTR, BV('3-6')] },
      ] },
    { k:'sluk', t:'Når skærmen skal slukkes', kort:'Derfor ender det tit i en konflikt, og det kan hjælpe', ikon:'⏻', tjekket:T,
      afsnit:[
        { h:'I er ikke alene', p:['82 % af forældre til børn på 6–12 år havde konflikter med barnet om digitale medier i en undersøgelse fra 2021. Oftest handlede det om tiden.', 'Flere børn på 4–6 år fortalte i interviews, at de blev vrede, kede af det eller kedede sig, da de skulle slukke.'], kilder:[KONF, SMAA] },
        { h:'Det kan I gøre, når der skal slukkes', p:['Vis, at du forstår barnets følelser, og tilbyd noget, I kan lave sammen bagefter.', 'Sig det roligt. Det siger et af børnene selv i undersøgelsen.', 'Stop et naturligt sted, fx når afsnittet eller kampen er slut, i stedet for midt i det hele.', 'Slå autoplay fra, så det næste afsnit ikke starter af sig selv.'], kilder:[SMAA, BV('3-6'), GAMER] },
        { h:'Aftal det på forhånd', p:['Aftal med barnet, hvor mange spil eller runder det må spille ad gangen.', 'Aftal faste skærmfri tider, der gælder hele familien, også de voksne.'], kilder:[BV('6-9'), KONF] },
      ] },
    { k:'forskning', t:'Er skærm skadeligt for børn?', kort:'Hvad et dansk forsøg med 89 familier viser, og hvad det ikke viser', ikon:'?', tjekket:T,
      afsnit:[
        { h:'Det viser forsøget', p:['89 danske familier med 181 børn var med. Halvdelen skar ned til højst 3 timers skærm om ugen i fritiden, også de voksne, og afleverede telefoner og tablets i to uger.', 'Bagefter vurderede forældrene, at børnene havde det bedre end i de andre familier. Børnene havde især færre svære følelser og færre problemer med venner.'], kilder:[JAMA] },
        { h:'Det viser det ikke', p:['Forsøget varede kun to uger, så det siger ikke noget om effekten på længere sigt.', 'Det var forældrene, der svarede, og de vidste godt, om de selv havde skåret ned.', 'Forsøget undersøgte ikke, om nogle slags skærm er værre end andre.'], kilder:[JAMA] },
        { h:'Det siger Sundhedsstyrelsen', p:['Skærm har betydning for børns søvn. På andre områder er forskningen mere usikker.', 'Anbefalingerne bygger derfor på forsigtighed, især for de mindste.', 'Sundhedsstyrelsen skriver også, at det hverken er realistisk eller ønskeligt at fjerne skærmen helt.'], kilder:[SSTN] },
      ] },
    { k:'spiller-for-meget', t:'Spiller mit barn for meget?', kort:'Det kan du holde øje med, og hvornår det er mere end en stor interesse', ikon:'◉', tjekket:T,
      afsnit:[
        { h:'Det kan du holde øje med', p:['Spørg barnet, om det tit spiller længere, end det havde tænkt sig, og hvorfor.', 'Spørg, om barnet føler sig presset til at blive i spillet eller logge på bestemte tider.', 'Nogle spil er svære at stoppe, fx fordi man mister en daglig bonus.', 'Medierådet skriver, at trivsel ikke kan måles i skærmtid. Du kender selv dit barn bedst.'], kilder:[GAMER] },
        { h:'Hvornår er det en sygdom?', p:['WHO taler om spilafhængighed, når man har mistet kontrollen over spillet, det går forud for alt andet, og man fortsætter, selvom det skader.', 'Det skal gå alvorligt ud over hverdagen, og som regel have stået på i mindst 12 måneder.', 'Det gælder kun en lille del af dem, der spiller.'], kilder:[WHO] },
        { h:'Det kan I gøre', p:['Lav aftaler ud fra spillet i stedet for minutter, fx "Vi slukker, når kampen er slut".', 'Hold balancen mellem spil, venner, bevægelse, mad og søvn, og luk spillet i god tid før sengetid.', 'Er du bekymret for, hvordan barnet har det, så gør noget ved det. Tal med skolen eller klubben, eller find råd hos Red Barnet.'], kilder:[GAMER, ['Red Barnet: Råd til forældre', 'https://redbarnet.dk/foraeldre']] },
      ] },
    { k:'hurtige-videoer', t:'Hurtige børnevideoer', kort:'Gør de børn urolige? Det ved man, og det ved man ikke', ikon:'»', tjekket:T,
      afsnit:[
        { h:'Det ved man, og det ved man ikke', p:['Forskere har samlet 15 forsøg med 1.855 børn på 2–7 år. Resultaterne om hurtigt tv og børns opmærksomhed peger i hver sin retning.', 'Forsøgene måler kun, hvad der sker lige bagefter. De siger ikke noget om, hvad der sker på længere sigt.'], kilder:[TEMPO] },
        { h:'De mindste kan have svært ved tempoet', p:['Medierådet skriver om film, at højt tempo, høj lyd og hurtige klip kan virke skræmmende.','Pludselige skift i billede og lyd virker ekstra voldsomt på de yngste.'], kilder:[GYS] },
        { h:'Det kan I gøre', p:['Slå autoplay fra, og stop, når videoen er slut.', 'Vælg selv videoen, i stedet for at lade en algoritme vælge den næste.', 'Hold tiden kort: højst 45 minutter om dagen for børn på 3–6 år.'], kilder:[BV('3-6')] },
      ] },
  ];
  // Temaerne på /guider/: [navn, farve, [[artikel, forældrenes spørgsmål]]]. Hver artikel står ét sted.
  const temaer = [
    ['Skærmtid i hverdagen', 'sun', [['skaermtid', 'Hvor meget skærm er okay?'], ['sluk', 'Hvad gør vi, når der skal slukkes?'], ['aftaler', 'Hvilke regler skal vi have?'], ['soevn', 'Går skærmen ud over søvnen?']]],
    ['Krop og trivsel', 'groen', [['passiv', 'Bliver mit barn passivt?'], ['forskning', 'Er skærm skadeligt?'], ['hurtige-videoer', 'Gør hurtige videoer børn urolige?'], ['de-mindste', 'Hvad med de helt små?']]],
    ['Spil og alder', 'lilla', [['spiller-for-meget', 'Spiller mit barn for meget?'], ['online', 'Hvem spiller barnet med?'], ['koeb-i-spil', 'Hvad er lootbokse og skins?'], ['maerker', 'Hvad betyder aldersmærkerne?']]],
    ['Telefon og sociale medier', 'koral', [['foerste-telefon', 'Hvornår skal barnet have telefon?'], ['sociale-medier', 'Hvornår må man være på sociale medier?'], ['youtube', 'Hvorfor bliver barnet ved med YouTube?'], ['chatbots', 'Hvad bruger børn AI-chatbots til?']]],
    ['Når noget er svært', 'sun', [['mobning', 'Hvad gør vi ved mobning på nettet?'], ['uhygge', 'Hvad gør vi, når noget var for uhyggeligt?']]],
  ];
  // De tre øverste på /guider/ efter barnets alder.
  const top = age => !age ? ['skaermtid', 'sluk', 'passiv'] : age <= 4 ? ['de-mindste', 'sluk', 'hurtige-videoer'] : age <= 8 ? ['sluk', 'passiv', 'skaermtid'] : age <= 11 ? ['foerste-telefon', 'spiller-for-meget', 'sluk'] : ['sociale-medier', 'spiller-for-meget', 'soevn'];
  globalThis.GUIDER = { nye, temaer, top };
})();
