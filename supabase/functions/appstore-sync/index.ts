// appstore-sync: henter børnerelevante apps fra App Store Danmark (toplister) med fakta fra Apples åbne API.
// Udvælgelse er regelbaseret: aldersgrænse 4+ og beskrivelsen nævner børn. Ingen AI, ingen manuel godkendelse.
// v6: fast liste over de store titler, børn spørger om, uanset aldersgrænse:
//     Roblox, Minecraft, YouTube, TikTok, Brawl Stars, YouTube Kids, Snapchat, Among Us.
//     Alder tages fra Apples egen mærkning (fx 13+). Spil får typen 'spil'.
// v7 (14. dec. 2026): DR's egne apps med 4+ (Ramasjang, Minisjang m.fl.) hentes altid med via DR's udvikler-id.
//     ?side=1 (egen cron, v2-appstore-side-monthly) læser App Store-siden for op til SIDE_BATCH apps og gemmer
//     facts med kilden 'App Store-side', så de overlever, at App Store-fakta skrives forfra:
//       maalalder   {fra, til, tekst}   Apples "Made for Ages ..." (kun apps i Børn-kategorien)
//       koeb_i_appen true/false          hasInAppPurchases på siden
//       privatliv   ["Data Not Linked to You", ...]  Apples privatlivsmærker (udviklerens egne oplysninger)
// v17 (30. dec. 2026): alderen kommer fra App Store-siden (fact 'alder', se alder.ts), fordi Apples API giver den gamle skala.
//     API'ets alder bruges kun, til siden er læst (?side=1). Kan en side ikke læses, beholdes det, vi har.
import postgres from "npm:postgres@3.4.5";
import { alderFraSide } from "./alder.ts";

const FEEDS = [
  "https://itunes.apple.com/dk/rss/topfreeapplications/limit=100/genre=6017/json",
  "https://itunes.apple.com/dk/rss/toppaidapplications/limit=100/genre=6017/json",
  "https://itunes.apple.com/dk/rss/topfreeapplications/limit=100/genre=6014/json",
  "https://itunes.apple.com/dk/rss/toppaidapplications/limit=100/genre=6014/json",
];
// Store titler, som forældre spørger til. Kun App Store-id'er; alle data hentes fra Apple.
// v8 (14. dec. 2026): must-have-listen (v2.daekningsliste) udvidet med de mest kendte børneapps og mobilspil:
//     Khan Academy Kids, Sago Mini World, Pok Pok, Duolingo, Subway Surfers, Stumble Guys, Pokémon GO,
//     EA SPORTS FC Mobile, Toca Boca World, Fortnite, Bluey: Let's Play!
const WATCHLIST = ["431946152", "479516143", "544007664", "835599320", "1229016807", "936971630", "447188370", "1351168404",
  "1378467217", "874425722", "1550204730", "570060128", "512939461", "1541153375", "1094591345", "1094930513", "1208138685",
  "6483539426", "1669091583",
  // v10: sociale medier, som forældre spørger til (vises i søgningen; de fleste kræver 13 år efter tjenestens vilkår):
  // Instagram, BeReal, Discord, WhatsApp, Messenger, Facebook, Pinterest, Twitch, Threads, Reddit
  "389801252", "1459645446", "985746746", "310633997", "454638411", "284882215", "429047995", "460177396", "6446901002", "1064216828",
  // v13 (15. dec. 2026): kendte mobilspil til 7–12 år: Monument Valley 2 og 3, Crossy Road, Cut the Rope, Angry Birds 2,
  //     Geometry Dash Lite, Plants vs. Zombies, Hay Day, Clash Royale, Clash of Clans, Mario Kart Tour, Super Mario Run,
  //     Alto's Odyssey, Pokémon Café ReMix, Candy Crush Saga.
  "1187265767", "6443563379", "924373886", "1024506959", "880047117", "698255242", "893677096", "506627515", "1053012308",
  "529479190", "1293634699", "1145275343", "1182456409", "1496738228", "553834731",
  // v14 (18. dec. 2026): flere kendte mobilspil: My Talking Tom 2 (før 'app' i SMAABOERN, nu 'spil'), Talking Tom Gold Run,
  //     Hill Climb Racing 1 og 2, Temple Run 2, Fruit Ninja, Pokémon TCG Pocket, Bloons TD 6, Sonic Dash, Hungry Shark World,
  //     Sky: Children of the Light, MONOPOLY GO!, Asphalt Legends, Bike Race.
  "1337578317", "1089336971", "564540143", "1146465836", "572395608", "403858572", "6479970832", "1118115766", "582654048",
  "1046846443", "1462117269", "1621328561", "805603214", "510461758",
  // v15 (19. dec. 2026): flere mobilspil, børn taler om: Pou, My Talking Angela 2, Gacha Life 2, Pixel Gun 3D, Free Fire,
  //     Call of Duty: Mobile, PUBG MOBILE, Poppy Playtime Chapter 1, Granny, Five Nights at Freddy's, Animal Jam, Royal Match,
  //     Homescapes, Township, Magic Tiles 3, Paper.io 2, Pokémon UNITE, Avatar World, Block Blast!, Dumb Ways to Die,
  //     8 Ball Pool, Garten of Banban.
  "575154654", "1536584509", "6468838207", "640111933", "1300146617", "1287282214", "1330123889", "1610947489", "1323957120",
  "912536422", "1003820457", "1482155847", "1195621598", "638689075", "1443446174", "1423046460", "1512321575", "1635318586",
  "1617391485", "639930688", "543186831", "6445856120",
  // v16 (29. dec. 2026): lærerigt spil til de store: Human Resource Machine (programmering som gåder).
  "1005098334"];
// v11 (15. dec. 2026): kendte apps til de 2–5-årige, som ikke er på toplisterne (Fox and Sheep, Avokiddo, Vectorpark, PlayHome,
//     Hey Duggee, Peppa Pig, Toca Boca Jr, ALPA, Montessori Preschool, Fiete, Larven Aldrig Mæt). Hentes altid som 'app'
//     med Apples egen aldersgrænse, men tvinges ikke til 'spil' som WATCHLIST.
const SMAABOERN = ["434756152", "1218897494", "1002345611", "1350575450", "858010121", "439628153", "661758013", "1019167420",
  "6743238624", "6474300843", "943869618", "6446890016", "1138436619", "978304432",
  // v12 (15. dec. 2026): Alfons Åberg (Gro Play), Pippi, LEGO Bluey, PAW Patrol, Gabby's Dollhouse, Thomas, Bimi Boo, Yateland,
  //     Labo, Hey Duggee 2, Yatatoy, Fox and Sheep, Avokiddo, Originator, Teach Your Monster, Tinybop, Miffy, Kiddopia, CoComelon, Talking Tom 2.
  "1378866718", "1460795223", "1129281724", "1615914101", "689774817", "6468573710", "583293856", "6740210196", "1551375407",
  "6746273276", "1488385103", "1126382960", "6469109492", "1052704329", "1448975389", "663827181", "1213648603", "1481293079",
  "1428573765", "1065440354", "586239095", "964743113", "1378959821", "1036517151", "968707176", "827657068", "591626572",
  "804360921", "828392046", "936966605", "1126517945", "1090460956", "1223397201", "6498924680", "1337578317",
  // v13 (15. dec. 2026): skabende og lærende apps til 7–12 år (kodning, film, musik, tegning, skak, matematik):
  //     ScratchJr, Stop Motion Studio, GarageBand, iMovie, Lightbot, Kahoot! DragonBox, Hopscotch, Tynker, Chess for Kids,
  //     Chess.com, Prodigy, Procreate Pocket, Puppet Pals 2, Simple Machines, Sky Guide, LEGO Builder, Kahoot! Kids, Duolingo ABC.
  "895485086", "441651297", "408709785", "377298193", "873943739", "1529174508", "617098629", "805869467", "629375826",
  "329218549", "950795722", "916366645", "589141096", "936966570", "576588894", "1486159728", "6444439181", "1440502568",
  // v16 (29. dec. 2026): Swift Playground (programmering, fra 8 år ifølge Apple).
  "908519492"];
const DR_DEVELOPER = "327331170";
const KIDS = /(børn|børnehave|småbørn|kids|children|toddler|preschool|kindergarten|ages? [2-8]\b)/i;
const MIN_CANDIDATES = 100;
const SIDE_BATCH = 60;
const PRIV = ["Data Used to Track You", "Data Linked to You", "Data Not Linked to You", "Data Not Collected"];

async function json(url: string) { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }

async function readPage(id: string) {
  const r = await fetch(`https://apps.apple.com/dk/app/id${id}`);
  if (!r.ok) return null;
  const t = await r.text();
  const m = t.match(/Made For Ages ([^<]{1,20})</);
  let maal: any = null;
  if (m) {
    const txt = m[1].trim();
    const range = txt.match(/(\d+)\s*[–-]\s*(\d+)/);
    const under = txt.match(/(\d+)\s*(?:&amp;|&|and)\s*Under/i);
    maal = range ? { fra: +range[1], til: +range[2], tekst: txt } : under ? { fra: 0, til: +under[1], tekst: txt } : { tekst: txt };
  }
  const iap = t.match(new RegExp(`"adamId":"${id}","bundleId"[\\s\\S]{0,800}?"hasInAppPurchases":(true|false)`)); // kun appens egen knap, ikke andre apps på siden
  const priv = PRIV.filter((p) => t.includes(`aria-label="${p}"`));
  return { maal, iap: iap ? iap[1] === "true" : null, priv, alder: alderFraSide(t) };
}

async function sides(sql: any) {
  const todo = await sql`select t.id, t.appstore_id from v2.titles t where t.appstore_id is not null
    and (not exists (select 1 from v2.facts f where f.title_id=t.id and f.source='App Store-side' and f.fetched_at > now() - interval '25 days')
      or not exists (select 1 from v2.facts f where f.title_id=t.id and f.source='App Store-side' and f.field='alder'))
    order by (select max(f.fetched_at) from v2.facts f where f.title_id=t.id and f.source='App Store-side' and f.field='appside') nulls first, t.created_at limit ${SIDE_BATCH}`;
  let n = 0, aldre = 0, fejl = 0;
  for (const t of todo) {
    const p = await readPage(t.appstore_id).catch(() => null);
    const url = `https://apps.apple.com/dk/app/id${t.appstore_id}`;
    await sql.begin(async (tx: any) => {
      if (!p) { // behold de gamle facts, og notér kun forsøget
        await tx`delete from v2.facts where title_id=${t.id} and source='App Store-side' and field='appside'`;
        await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'appside', ${tx.json({ ok: false })}, 'App Store-side', ${url})`;
        return;
      }
      await tx`delete from v2.facts where title_id=${t.id} and source='App Store-side' and (field <> 'alder' or ${p.alder !== null})`;
      // Markør, så siden ikke læses igen før næste måned, også når intet blev fundet.
      await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'appside', ${tx.json({ ok: true })}, 'App Store-side', ${url})`;
      if (p.alder !== null) {
        const tekst = `${p.alder}+`;
        await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'alder', ${tx.json({ alder: p.alder, tekst })}, 'App Store-side', ${url})`;
        await tx`update v2.titles set min_age=${p.alder}, age_source=${`App Store: ${tekst}`}, updated_at=now()
          where id=${t.id} and age_source like 'App Store:%' and age_source <> ${`App Store: ${tekst}`}`;
        await tx`update v2.facts set value=jsonb_set(value, '{aldersgraense}', to_jsonb(${tekst}::text)) where title_id=${t.id} and field='app_fakta' and source='App Store'`;
      }
      if (p.maal) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'maalalder', ${tx.json(p.maal)}, 'App Store-side', ${url})`;
      if (p.iap !== null) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'koeb_i_appen', ${tx.json(p.iap)}, 'App Store-side', ${url})`;
      if (p.priv.length) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'privatliv', ${tx.json(p.priv)}, 'App Store-side', ${url})`;
    });
    if (!p) fejl++; else { n++; if (p.alder !== null) aldre++; }
  }
  return { n, aldre, fejl };
}

Deno.serve(async (req) => {
  const onlySide = new URL(req.url).searchParams.get("side") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values (${onlySide ? "appstore-side" : "appstore"}) returning id`;
  try {
    if (onlySide) {
      const { n, aldre, fejl } = await sides(sql);
      // Kan mange sider ikke hentes, eller har Apple ændret siden, så alderen ikke kan læses, melder drift-vagten det. De gamle aldre bliver stående.
      // Tælles på alle sider forsøgt inden for 25 dage, så en senere kørsel uden nye sider ikke skjuler fejlen.
      const [m] = await sql`select count(*)::int as sider, count(*) filter (where not exists (select 1 from v2.facts a
          where a.title_id=f.title_id and a.source='App Store-side' and a.field='alder' and a.fetched_at > f.fetched_at - interval '1 day'))::int as uden
        from v2.facts f where f.source='App Store-side' and f.field='appside' and f.fetched_at > now() - interval '25 days'`;
      const galt = m.uden > m.sider * 0.2;
      const msg = `${n} App Store-sider læst, ${aldre} med alder, ${fejl} kunne ikke hentes`;
      await sql`update v2.sync_runs set finished_at=now(), status=${galt ? "stoppet" : "ok"}, items_seen=${n}, message=${msg} where id=${run.id}`;
      return Response.json({ ok: !galt, sider: n, aldre, fejl });
    }
    const ids = new Set<string>();
    for (const f of FEEDS) for (const e of (await json(f)).feed?.entry || []) { const id = e.id?.attributes?.["im:id"]; if (id) ids.add(id); }
    if (ids.size < MIN_CANDIDATES) {
      await sql`update v2.sync_runs set finished_at=now(), status='stoppet', items_seen=${ids.size}, message=${`Kun ${ids.size} apps i toplisterne`} where id=${run.id}`;
      return Response.json({ stopped: true, seen: ids.size });
    }
    for (const w of WATCHLIST) ids.add(w);
    for (const w of SMAABOERN) ids.add(w);
    // DR's egne apps (Ramasjang, Minisjang m.fl.) - alle med 4+.
    const drApps = ((await json(`https://itunes.apple.com/lookup?id=${DR_DEVELOPER}&entity=software&country=dk&limit=100`)).results || [])
      .filter((a: any) => a.wrapperType === "software" && a.contentAdvisoryRating === "4+").map((a: any) => String(a.trackId));
    for (const d of drApps) ids.add(d);
    const list = [...ids]; const apps: any[] = [];
    for (let i = 0; i < list.length; i += 150) apps.push(...((await json(`https://itunes.apple.com/lookup?id=${list.slice(i, i + 150).join(",")}&country=dk`)).results || []));
    const kids = apps.filter((a) => WATCHLIST.includes(String(a.trackId)) || SMAABOERN.includes(String(a.trackId)) || drApps.includes(String(a.trackId)) || (a.contentAdvisoryRating === "4+" && KIDS.test(`${a.trackName} ${a.description}`)));
    const sideAldre = new Map<string, number>((await sql`select t.appstore_id, (f.value->>'alder')::int as alder from v2.titles t
      join v2.facts f on f.title_id=t.id and f.field='alder' and f.source='App Store-side'`).map((r: any) => [r.appstore_id, r.alder]));
    let added = 0;
    for (const a of kids) {
      const watch = WATCHLIST.includes(String(a.trackId));
      const age = sideAldre.get(String(a.trackId)) ?? (parseInt(String(a.contentAdvisoryRating || "4"), 10) || 4);
      const rating = `${age}+`;
      const kind = watch && a.primaryGenreName === "Games" ? "spil" : "app";
      const url = a.trackViewUrl?.split("?")[0] || `https://apps.apple.com/dk/app/id${a.trackId}`;
      const facts = { sprog_dansk: (a.languageCodesISO2A || []).includes("DA"), pris: a.price, pris_tekst: a.formattedPrice, koeb_i_appen: null,
        genrer: a.genres, udgiver: a.sellerName, advarsler: a.advisories || [], aldersgraense: rating };
      const raw = { genres: a.genres, price: a.price, icon: a.artworkUrl512 || a.artworkUrl100 || null, description: String(a.description || "").slice(0, 4000), screenshots: (a.screenshotUrls || []).slice(0, 3),
        userRatingCount: a.userRatingCount ?? null, averageUserRating: a.averageUserRating ?? null }; // v9: til "Mest kendte"-sortering
      await sql.begin(async (tx: any) => {
        let [t] = await tx`select id from v2.titles where appstore_id=${String(a.trackId)}`;
        if (!t) {
          [t] = await tx`insert into v2.titles(kind, title_da, min_age, age_source, description, description_source, appstore_id, status)
            values (${kind}, ${a.trackName}, ${age}, ${`App Store: ${rating}`}, ${String(a.description || "").slice(0, 1500)}, 'App Store', ${String(a.trackId)}, 'kandidat') returning id`;
          added++;
        } else if (watch) {
          await tx`update v2.titles set min_age=${age}, age_source=${`App Store: ${rating}`}, kind=${kind}, updated_at=now() where id=${t.id}`;
        }
        await tx`delete from v2.facts where title_id=${t.id} and source='App Store'`;
        await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'app_fakta', ${tx.json(facts)}, 'App Store', ${url})`;
        await tx`insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
          values ('appstore', ${String(a.trackId)}, ${t.id}, ${a.trackName}, ${kind}, ${url}, ${tx.json(raw)})
          on conflict (platform, external_id) do update set last_seen=current_date, active=true, raw_title=excluded.raw_title, raw=excluded.raw`;
      });
    }
    await sql`update v2.platform_items set active=false where platform='appstore' and last_seen < current_date - 60`;
    const msg = `${ids.size} apps i toplister, ${kids.length} børnerelevante, ${added} nye (heraf DR-apps: ${drApps.length})`;
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${ids.size}, new_items=${added}, message=${msg} where id=${run.id}`;
    return Response.json({ ok: true, toplister: ids.size, boern: kids.length, nye: added, dr: drApps.length });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
