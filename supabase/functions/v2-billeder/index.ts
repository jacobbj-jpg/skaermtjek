// v2-billeder: billeder til titler fra officielle kilder, gemt som fact 'billede' med kilde og link.
// - Film og serier: plakat og baggrund fra TMDB (dansk plakat, hvis den findes, ellers engelsk/uden tekst). TMDB kræver kildeangivelse.
// - Spil uden App Store-side: forsidebillede fra Steam-butikken (udgiverens eget butiksbillede), kun ved præcist navnematch.
// - Spil uden App Store- eller Steam-billede (fx konsolspil): cover fra IGDB (Twitch), kun ved præcist navnematch. Nøgler i vault.
// - YouTube-kanaler: kanalens profilbillede (fra fact youtube_kanal). Apps: App Store-ikonet.
// value: { url, type: 'plakat'|'cover'|'avatar'|'ikon', baggrund?, kilde }. ?max=N titler fra TMDB pr. kørsel (standard 250).
// v7 (19. dec. 2026): Steam-billedet tages fra butikkens eget header_image (nyere spil har en kode i stien, så den
//     gamle faste adresse .../apps/<id>/header.jpg gav 404, fx F1 25 og NBA 2K26). Steam-billeder, der giver 404, slettes
//     og hentes forfra i samme kørsel.
// ?test=Navn&alias=Andet navn: viser IGDB-matchet for et spil uden at gemme noget (til at finde ud af, hvorfor et spil mangler billede).
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const norm = (s: string) => (s || "").replace(/[®™️]/g, "").toLowerCase().replace(/[^a-z0-9æøå]+/g, " ").trim();
// Steam-udgaver af samme spil ("GTA V Enhanced", "… Definitive Edition") tæller som match.
const udgave = (s: string) => norm(s).replace(/ (enhanced|legacy|remastered|definitive edition|complete edition|deluxe edition|standard edition|game of the year edition|goty)$/, "");

// IGDB: først fritekstsøgning på titlen; giver den intet præcist navnematch (fx når udvidelser og events fylder de 10 svar,
// som for Genshin Impact), så slås titel og aliaser op på præcist navn (~ er uden forskel på store og små bogstaver).
async function igdbFind(cid: string, token: string, title: string, aliases: string[]) {
  const names = new Set([title, ...aliases].map(norm));
  const ask = async (body: string) => {
    const r = await fetch("https://api.igdb.com/v4/games", { method: "POST",
      headers: { "Client-ID": cid, Authorization: `Bearer ${token}`, "Content-Type": "text/plain" }, body });
    return r.ok ? await r.json() : [];
  };
  const clean = (x: string) => x.replace(/["\\]/g, "");
  const match = (list: any[]) => list.find((i: any) => names.has(norm(i.name)) || names.has(udgave(i.name)));
  const tried: string[] = [];
  let hit = match(await ask(`search "${clean(title)}"; fields name,url,cover.image_id; where cover != null; limit 10;`));
  for (const n of [title, ...aliases]) {
    if (hit) break;
    await new Promise((res) => setTimeout(res, 300)); // IGDB tillader 4 kald pr. sekund
    tried.push(n);
    hit = match(await ask(`fields name,url,cover.image_id; where name ~ "${clean(n)}" & cover != null; limit 5;`));
  }
  return { hit, tried };
}

async function tmdb(path: string, params: Record<string, string> = {}) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  const r = await fetch(u, { headers });
  if (!r.ok) throw new Error(`TMDB ${r.status} ${path}`);
  return await r.json();
}

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const max = Math.min(+(q.get("max") || 250), 600);
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const test = q.get("test");
  if (test) {
    try {
      const [cid] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_id'`;
      const [csec] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_secret'`;
      const tok = await (await fetch("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: cid.v, client_secret: csec.v, grant_type: "client_credentials" }) })).json();
      const aliases = q.getAll("alias");
      const { hit, tried } = await igdbFind(cid.v, tok.access_token, test, aliases);
      return Response.json({ test, aliases, tried, hit: hit ? { name: hit.name, url: hit.url, cover: hit.cover?.image_id } : null });
    } finally { await sql.end(); }
  }
  const [run] = await sql`insert into v2.sync_runs(job) values ('billeder') returning id`;
  const n = { tmdb: 0, steam: 0, igdb: 0, youtube: 0, appstore: 0, uden: 0 };
  try {
    const save = (id: string, v: any, source: string, url: string | null) =>
      sql`insert into v2.facts(title_id, field, value, source, source_url) values (${id}, 'billede', ${sql.json(v)}, ${source}, ${url})`;

    // YouTube og App Store: billedet findes allerede i egne data.
    n.youtube = (await sql`insert into v2.facts(title_id, field, value, source, source_url)
      select f.title_id, 'billede', jsonb_build_object('url', f.value->>'billede', 'type', 'avatar', 'kilde', 'YouTube'), 'YouTube', f.source_url
      from v2.facts f where f.field='youtube_kanal' and f.value->>'billede' is not null
        and not exists (select 1 from v2.facts b where b.title_id=f.title_id and b.field='billede') returning 1`).length;
    n.appstore = (await sql`insert into v2.facts(title_id, field, value, source, source_url)
      select distinct on (p.title_id) p.title_id, 'billede', jsonb_build_object('url', p.raw->>'icon', 'type', 'ikon', 'kilde', 'App Store'), 'App Store', p.url
      from v2.platform_items p where p.platform='appstore' and p.title_id is not null and p.raw->>'icon' is not null
        and not exists (select 1 from v2.facts b where b.title_id=p.title_id and b.field='billede') returning 1`).length;

    // TMDB: plakat og baggrund.
    if (KEY) {
      const rows = await sql`select t.id, t.tmdb_id, t.tmdb_type from v2.titles t where t.tmdb_id is not null and t.status<>'skjult'
        and not exists (select 1 from v2.facts b where b.title_id=t.id and b.field='billede') limit ${max}`;
      for (const r of rows) {
        const im = await tmdb(`/${r.tmdb_type}/${r.tmdb_id}/images`, { include_image_language: "da,en,null" });
        const pick = (arr: any[]) => ["da", "en", null].map((l) => (arr || []).filter((p: any) => p.iso_639_1 === l)
          .sort((a: any, b: any) => (b.vote_average || 0) - (a.vote_average || 0))[0]).find(Boolean);
        const p = pick(im.posters), b = (im.backdrops || []).filter((x: any) => x.iso_639_1 === null)[0] || pick(im.backdrops);
        if (!p) { n.uden++; continue; }
        await save(r.id, { url: `https://image.tmdb.org/t/p/w500${p.file_path}`, type: "plakat",
          baggrund: b ? `https://image.tmdb.org/t/p/w1280${b.file_path}` : null, kilde: "TMDB" }, "TMDB", `https://www.themoviedb.org/${r.tmdb_type}/${r.tmdb_id}`);
        n.tmdb++;
      }
    }

    // Steam-billeder, der ikke findes mere (404), slettes, så de hentes forfra herunder.
    for (const f of await sql`select id, value->>'url' u from v2.facts where field='billede' and source='Steam'`) {
      const r = await fetch(f.u, { method: "HEAD" }).catch(() => null);
      if (r && r.status === 404) await sql`delete from v2.facts where id=${f.id}`;
    }
    // Spil uden App Store: Steam-butikkens billede ved præcist navnematch (titel eller alias).
    const games = await sql`select t.id, t.title_da, array_agg(a.alias) filter (where a.alias is not null) aliases from v2.titles t
      left join v2.title_aliases a on a.title_id=t.id where t.kind='spil' and t.appstore_id is null and t.status<>'skjult'
        and not exists (select 1 from v2.facts b where b.title_id=t.id and b.field='billede') group by t.id, t.title_da`;
    for (const g of games) {
      const names = new Set([g.title_da, ...(g.aliases || [])].map(norm));
      const r = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(g.title_da)}&cc=DK&l=danish`);
      if (!r.ok) continue;
      const hit = ((await r.json()).items || []).find((i: any) => names.has(norm(i.name)) || names.has(udgave(i.name)));
      if (!hit) continue;
      const d = await (await fetch(`https://store.steampowered.com/api/appdetails?appids=${hit.id}&filters=basic&cc=dk`)).json().catch(() => null);
      const header = d?.[hit.id]?.data?.header_image;
      if (!header) continue;
      await save(g.id, { url: header, type: "cover", kilde: "Steam" },
        "Steam", `https://store.steampowered.com/app/${hit.id}/`);
      n.steam++;
    }
    // IGDB (Twitch): cover til resten af spillene, fx konsolspil der ikke findes på Steam.
    const [cid] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_id'`;
    const [csec] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_secret'`;
    if (cid && csec) {
      const tok = await (await fetch("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: cid.v, client_secret: csec.v, grant_type: "client_credentials" }) })).json();
      const rest = await sql`select t.id, t.title_da, array_agg(a.alias) filter (where a.alias is not null) aliases from v2.titles t
        left join v2.title_aliases a on a.title_id=t.id where t.kind='spil' and t.status<>'skjult'
          and not exists (select 1 from v2.facts b where b.title_id=t.id and b.field='billede') group by t.id, t.title_da`;
      for (const g of rest) {
        await new Promise((res) => setTimeout(res, 300)); // IGDB tillader 4 kald pr. sekund
        const { hit } = await igdbFind(cid.v, tok.access_token, g.title_da, g.aliases || []);
        if (!hit) { n.uden++; continue; }
        await save(g.id, { url: `https://images.igdb.com/igdb/image/upload/t_cover_big/${hit.cover.image_id}.jpg`, type: "cover", kilde: "IGDB" }, "IGDB", hit.url || null);
        n.igdb++;
      }
    }
    await sql`update v2.sync_runs set finished_at=now(), status='ok', new_items=${n.tmdb + n.steam + n.youtube + n.appstore + n.igdb},
      message=${`Billeder: TMDB ${n.tmdb}, Steam ${n.steam}, IGDB ${n.igdb}, YouTube ${n.youtube}, App Store ${n.appstore}; uden billede ${n.uden}`} where id=${run.id}`;
    return Response.json({ ok: true, ...n });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
