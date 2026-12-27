// tmdb-enrich: kobler v2.titles til TMDB helt automatisk - ingen manuel godkendelse.
// Et match accepteres kun, hvis navnet passer OG titlen er plausibel for DR's børneunivers
// (genre animation/familie/børn, nordisk produktion eller tilgængelig på DR). Ellers bruges kun DR's egne data.
// ?refresh=1 genhenter detaljer (bl.a. brugerscore) for godkendte titler, der ikke er opdateret de sidste 20 dage. Den lægger de nye
//   tal oven i de gamle og sletter ingen facts (fx dk_alder og certificeringer). Hvor titlen kan ses, passes dagligt af v2-streaming.
// ?verify=1 henter udgivelsesår fra DR og omkobler TMDB-matches, hvor året afviger mere end 5 år (fx forkert udgave af en serie).
//   Er DR's udgave ældre end TMDB's match, afvises det, hvis den rigtige udgave ikke findes. Er den nyere, beholdes det.
// ?revalidate=1 kontrollerer tidligere automatiske matches efter samme regel.
// Streamingdata leveres af JustWatch via TMDB og skal krediteres JustWatch på sitet.
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const BATCH = 40;
const REFRESH_BATCH = 130; // 6 kørsler om måneden (cron 4.-9.) skal nå alle koblede titler
const TOL = 5; // DR's årstal kan afvige nogle år fra filmens eget (dansk udgave, sæson); kun store afvigelser behandles som forkert udgave.
const KIDS = new Set(["Animation", "Familie", "Family", "Børn", "Kids"]);
const NORDIC = new Set(["DK", "NO", "SE", "FI", "IS"]);
const PROVIDERS: Record<string, string> = {
  "Netflix": "netflix", "Netflix Kids": "netflix", "Netflix basic with Ads": "netflix",
  "Disney Plus": "disney", "Viaplay": "viaplay", "TV 2": "tv2play", "TV 2 Play": "tv2play",
  "HBO Max": "hbomax", "Max": "hbomax", "SkyShowtime": "skyshowtime",
};

const norm = (s: string) => (s || "").toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa")
  .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const close = (a: string, b: string) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x)))); };

async function tmdb(path: string, params: Record<string, string> = {}) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  const r = await fetch(u, { headers });
  if (!r.ok) throw new Error(`TMDB ${r.status} ${path}`);
  return await r.json();
}
const details = (type: string, id: number) => tmdb(`/${type}/${id}`, { language: "da-DK", append_to_response: "watch/providers,alternative_titles" });

const DRQ = "device=web_browser&ff=idp%2Cldp%2Crpt&geoLocation=dk&isDeviceAbroad=false&lang=da&segments=drtv%2Coptedout&sub=Anonymous2";
async function drDetails(path: string) {
  const r = await fetch(`https://api.drtv-platform.dr.dk/api/page?path=${encodeURIComponent(path)}&${DRQ}`);
  if (!r.ok) return null;
  const txt = await r.text();
  const years = [...txt.matchAll(/"releaseYear":(\d{4})/g)].map((m) => +m[1]);
  const eps = [...txt.matchAll(/"episodeCount":(\d+)/g)].map((m) => +m[1]);
  return { aar: years.length ? Math.min(...years) : null, afsnit: eps.length ? eps.reduce((a, b) => a + b, 0) : null };
}
const tmdbYear = (d: any) => +((d.first_air_date || d.release_date || "").slice(0, 4)) || null;

function plausible(d: any) {
  const genres = (d.genres || []).map((g: any) => g.name);
  const countries = [...(d.origin_country || []), ...(d.production_countries || []).map((c: any) => c.iso_3166_1)];
  const dk = d["watch/providers"]?.results?.DK || {};
  const onDR = [...(dk.flatrate || []), ...(dk.free || []), ...(dk.ads || [])].some((p: any) => /^DR/.test(p.provider_name));
  return genres.some((g: string) => KIDS.has(g)) || countries.some((c: string) => NORDIC.has(c)) || onDR;
}

async function clearTmdb(tx: any, id: string, status: string) {
  await tx`update v2.titles set tmdb_id=null, tmdb_type=null, original_title=null, tmdb_match=${status}, updated_at=now() where id=${id}`;
  await tx`delete from v2.title_aliases where title_id=${id} and source='TMDB'`;
  await tx`delete from v2.facts where title_id=${id} and source in ('TMDB','JustWatch via TMDB')`;
  await tx`delete from v2.platform_items where title_id=${id} and external_id like 'tmdb:%'`;
}

const detaljer = (d: any) => ({ overview_da: d.overview || null, year: (d.first_air_date || d.release_date || "").slice(0, 4) || null, genres: (d.genres || []).map((g: any) => g.name), vote_average: d.vote_average ?? null, vote_count: d.vote_count ?? null, popularity: d.popularity ?? null });
const aliasser = (d: any) => [...new Set<string>([d.original_name || d.original_title, d.name, d.title,
  ...(d.alternative_titles?.results || d.alternative_titles?.titles || []).map((a: any) => a.title)].filter(Boolean))];

// Opdaterer kun tmdb_detaljer og aliaser på en titel, der allerede er koblet.
async function opdater(tx: any, id: string, type: string, d: any) {
  const v = tx.json(detaljer(d));
  await tx`insert into v2.title_aliases(title_id, alias, source) select ${id}::uuid, a, 'TMDB' from jsonb_array_elements_text(${tx.json(aliasser(d))}) a on conflict do nothing`;
  const r = await tx`update v2.facts set value = coalesce(value, '{}'::jsonb) || ${v}, fetched_at=now() where title_id=${id} and field='tmdb_detaljer' returning id`;
  if (!r.length) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${id}, 'tmdb_detaljer', ${v}, 'TMDB', ${`https://www.themoviedb.org/${type}/${d.id}`})`;
  await tx`update v2.titles set updated_at=now() where id=${id}`;
}

async function accept(tx: any, id: string, type: string, d: any) {
  const clash = await tx`select id from v2.titles where tmdb_type=${type} and tmdb_id=${d.id} and id<>${id}`;
  if (clash.length) { await tx`update v2.titles set tmdb_match='ingen', updated_at=now() where id=${id}`; return false; }
  const orig = d.original_name || d.original_title || null;
  await tx`update v2.titles set tmdb_id=${d.id}, tmdb_type=${type}, tmdb_match='godkendt', original_title=${orig}, updated_at=now() where id=${id}`;
  const src = `https://www.themoviedb.org/${type}/${d.id}`;
  for (const a of aliasser(d)) await tx`insert into v2.title_aliases(title_id, alias, source) values (${id}, ${a}, 'TMDB') on conflict do nothing`;
  await tx`delete from v2.facts where title_id=${id} and source in ('TMDB','JustWatch via TMDB')`;
  await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${id}, 'tmdb_detaljer',
    ${tx.json(detaljer(d))}, 'TMDB', ${src})`;
  const dk = d["watch/providers"]?.results?.DK;
  if (dk) {
    await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${id}, 'streaming_dk', ${tx.json(dk)}, 'JustWatch via TMDB', ${dk.link || src})`;
    for (const k of ["flatrate", "free", "ads"]) for (const p of dk[k] || []) {
      const code = PROVIDERS[p.provider_name];
      if (!code) continue;
      await tx`insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
        values (${code}, ${`tmdb:${type}:${d.id}`}, ${id}, ${d.name || d.title}, ${type}, ${dk.link || null}, ${tx.json(p)})
        on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id`;
    }
  }
  return true;
}

Deno.serve(async (req) => {
  if (!KEY) return Response.json({ error: "TMDB_API_KEY mangler" }, { status: 400 });
  const revalidate = new URL(req.url).searchParams.get("revalidate") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values (${revalidate ? "tmdb-revalidate" : "tmdb-enrich"}) returning id`;
  let ok = 0, no = 0;
  try {
    if (new URL(req.url).searchParams.get("verify") === "1") {
      let fixed = 0;
      const todo = await sql`select t.id, t.kind, t.title_da, t.tmdb_id, t.tmdb_type, t.description, p.raw->>'path' as path from v2.titles t
        join v2.platform_items p on p.title_id=t.id and p.platform='drtv'
        where not exists (select 1 from v2.facts f where f.title_id=t.id and f.field='dr_detaljer') limit ${BATCH}`;
      for (const t of todo) {
        const dr = t.path ? await drDetails(t.path) : null;
        await sql`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'dr_detaljer', ${sql.json(dr || {})}, 'DR', ${t.path ? `https://www.dr.dk/drtv${t.path}` : null})`;
        // DR's årstal er ikke altid filmens eget år; står der "fra 1988" i DR's beskrivelse, bruges det i stedet.
        const fra = String(t.description || "").match(/\bfra ((?:19|20)\d{2})\b/);
        const aar = fra ? +fra[1] : dr?.aar;
        if (!aar || !t.tmdb_id) { ok++; continue; }
        const d = await details(t.tmdb_type, t.tmdb_id);
        const y = tmdbYear(d);
        if (!y || Math.abs(y - aar) <= TOL) { ok++; continue; }
        // Forkert udgave: søg igen med DR's årstal.
        const type = t.tmdb_type;
        const res = await tmdb(`/search/${type}`, { query: t.title_da, language: "da-DK", include_adult: "false", ...(type === "tv" ? { first_air_date_year: String(aar) } : { year: String(aar) }) });
        const hit = (res.results || []).find((h: any) => (close(h.name || h.title, t.title_da) || close(h.original_name || h.original_title, t.title_da)));
        let done = false;
        if (hit) { const d2 = await details(type, hit.id); const y2 = tmdbYear(d2); if (plausible(d2) && y2 && Math.abs(y2 - aar) <= 2) { await sql.begin((tx: any) => clearTmdb(tx, t.id, "afvist")); done = await sql.begin((tx: any) => accept(tx, t.id, type, d2)); } }
        // DR's årstal kan være en nyere sæson eller dansk udgave (fx 1987 for en film fra 1968).
        // Er DR's år nyere end TMDB's, og findes der ingen nyere udgave, beholdes koblingen. Kun ældre på DR end på TMDB afvises.
        const keep = aar > y;
        if (!done && keep) { ok++; continue; }
        if (!done) await sql.begin((tx: any) => clearTmdb(tx, t.id, "afvist"));
        fixed++;
      }
      await sql`update v2.sync_runs set job='tmdb-verify', finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${fixed}, message=${`${todo.length} tjekket, ${fixed} rettet`} where id=${run.id}`;
      return Response.json({ ok: true, tjekket: todo.length, rettet: fixed });
    }
    if (new URL(req.url).searchParams.get("refresh") === "1") {
      const todo = await sql`select t.id, t.tmdb_id, t.tmdb_type from v2.titles t where t.tmdb_match='godkendt'
        and not exists (select 1 from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' and f.fetched_at > now() - interval '20 days' and f.value ? 'vote_count') limit ${REFRESH_BATCH}`;
      for (const t of todo) {
        // En enkelt titel, der er slettet hos TMDB, må ikke stoppe resten.
        const d = await details(t.tmdb_type, t.tmdb_id).catch(() => null);
        if (!d) { no++; continue; }
        await sql.begin((tx: any) => opdater(tx, t.id, t.tmdb_type, d)); ok++;
      }
      if (todo.length >= 20 && no > todo.length / 2) throw new Error(`${no} af ${todo.length} opslag hos TMDB fejlede`);
      await sql`update v2.sync_runs set job='tmdb-refresh', finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${ok}, message=${`${ok} opdateret, ${no} fejl`} where id=${run.id}`;
      return Response.json({ ok: true, opdateret: ok });
    }
    if (revalidate) {
      const todo = await sql`select id, tmdb_id, tmdb_type from v2.titles where tmdb_match='auto' limit ${BATCH}`;
      for (const t of todo) {
        const d = await details(t.tmdb_type, t.tmdb_id);
        if (plausible(d)) { await sql`update v2.titles set tmdb_match='godkendt', updated_at=now() where id=${t.id}`; ok++; }
        else { await sql.begin((tx: any) => clearTmdb(tx, t.id, "afvist")); no++; }
      }
      const msg = `${ok} bekræftet, ${no} afvist`;
      await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${ok}, message=${msg} where id=${run.id}`;
      return Response.json({ ok: true, behandlet: todo.length, bekraeftet: ok, afvist: no });
    }
    const todo = await sql`select id, kind, title_da from v2.titles where tmdb_match is null and kind in ('film','serie') order by created_at limit ${BATCH}`;
    for (const t of todo) {
      const type = t.kind === "serie" ? "tv" : "movie";
      const res = await tmdb(`/search/${type}`, { query: t.title_da, language: "da-DK", include_adult: "false" });
      const hits = (res.results || []).slice(0, 5)
        .filter((h: any) => close(h.name || h.title, t.title_da) || close(h.original_name || h.original_title, t.title_da))
        .sort((a: any, b: any) => Number(norm(b.name || b.title) === norm(t.title_da)) - Number(norm(a.name || a.title) === norm(t.title_da)));
      let done = false;
      for (const h of hits.slice(0, 3)) {
        const d = await details(type, h.id);
        if (!plausible(d)) continue;
        done = await sql.begin((tx: any) => accept(tx, t.id, type, d));
        break;
      }
      if (done) ok++; else { await sql`update v2.titles set tmdb_match='ingen', updated_at=now() where id=${t.id} and tmdb_match is null`; no++; }
    }
    const msg = `${ok} koblet, ${no} kun med DR's egne data`;
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${ok}, message=${msg} where id=${run.id}`;
    return Response.json({ ok: true, behandlet: todo.length, koblet: ok, kun_dr: no });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally {
    await sql.end();
  }
});
