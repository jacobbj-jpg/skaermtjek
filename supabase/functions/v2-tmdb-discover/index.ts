// v2-tmdb-discover: henter populære udenlandske børne- og familietitler (Disney, Pixar, DreamWorks, Netflix m.fl.)
// fra TMDB discover for Danmark: kun titler, der kan ses på en dansk streamingtjeneste (JustWatch via TMDB),
// sorteret efter popularitet. Nye titler oprettes som kandidater og går gennem samme berigelse og QA som resten.
// Aldersfilter: ingen gyser/thriller/krimi/krig; film med dansk 15/16 eller amerikansk R/NC-17 springes over.
// ?dry=1 viser kun antal. ?max=N begrænser hvor mange nye titler en kørsel opretter (standard 60).
// ?dansk=1 henter danske børne- og familiefilm og -serier (dansk originalsprog). De har få stemmer på TMDB og ligger tit
// kun til leje/køb, så her er der ingen stemmegrænse, og leje/køb tæller med. Film: familie/animation film; serier: børn, eller familie uden underholdningsprogrammer (se dkSerieOk).
// ?ids=movie:123,tv:456 tilføjer bestemte TMDB-titler (fx danske klassikere, hvor navnesøgningen ikke rammer). Leje/køb tæller med.
// Med &uden_tjeneste=1 tilføjes de også uden dansk tjeneste, med fact kun_soegning (vises kun i søgning).
// ?musthave=1 søger de film/serier fra v2.daekningsliste, der mangler, og tager dem med, også hvis de kun kan lejes/købes.
// Titler med aldersgruppe 'ældre' (PO 19/12: det, teenagere taler om, fx Squid Game) springer aldersfilteret over. De får Medierådets
// alder (typisk 15), eller nabolandenes via v2-tmdb-certs. I appen vises de på hylden "Det taler de om" for yngre børn og i søgningen;
// en titel mærket 15 passer til 15-årige og kan derfor også stå i deres almindelige udvalg (som alle andre titler mærket 15).
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const PROVIDERS: Record<string, string> = {
  "Netflix": "netflix", "Netflix Kids": "netflix", "Netflix basic with Ads": "netflix",
  "Disney Plus": "disney", "Viaplay": "viaplay", "TV 2": "tv2play", "TV 2 Play": "tv2play",
  "HBO Max": "hbomax", "Max": "hbomax", "SkyShowtime": "skyshowtime",
  "Amazon Prime Video": "primevideo", "Apple TV Plus": "appletv", "Apple TV+": "appletv",
  "Nordisk Film+": "nordiskfilmplus", "Nordisk Film Plus": "nordiskfilmplus", "Filmstriben": "filmstriben",
  // Butikker med leje/køb: bruges kun til at finde titler (must-have og danske), se LEJE.
  "Apple TV": "appletv", "Apple TV Store": "appletv", "Google Play Movies": "googleplay", "Amazon Video": "primevideo",
  "SF Anytime": "sfanytime", "Blockbuster": "blockbuster", "Rakuten TV": "rakuten",
};
// Leje/køb giver kun rene leje-tjenester. Leje hos Viaplay, Amazon og Apple må ikke ligne, at titlen er med i abonnementet.
const LEJE = new Set(["SF Anytime", "Blockbuster", "Rakuten TV"]);
const NO_GENRES = "27,53,80,10752"; // gyser, thriller, krimi, krig
const TOO_OLD_DK = /^(15|16|18)$/;
const TOO_OLD_US = /^(R|NC-17|TV-MA)$/;

async function tmdb(path: string, params: Record<string, string> = {}) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  const r = await fetch(u, { headers });
  if (!r.ok) throw new Error(`TMDB ${r.status} ${path}`);
  return await r.json();
}

async function providerIds() {
  const ids = new Set<number>();
  for (const t of ["movie", "tv"]) {
    const r = await tmdb(`/watch/providers/${t}`, { watch_region: "DK", language: "da-DK" });
    for (const p of r.results || []) if (PROVIDERS[p.provider_name]) ids.add(p.provider_id);
  }
  return [...ids];
}

const queries = (prov: string) => [
  // Film: familie eller animation. Kun udgivne titler.
  { type: "movie", p: { with_genres: "10751|16", without_genres: NO_GENRES, "primary_release_date.lte": new Date().toISOString().slice(0, 10) } },
  // Serier: børn, eller familie + animation. Familie alene giver sitcoms for voksne (Young Sheldon o.l.).
  { type: "tv", p: { with_genres: "10762", without_genres: NO_GENRES } },
  { type: "tv", p: { with_genres: "10751,16", without_genres: NO_GENRES } },
].map((q) => ({ type: q.type, p: { ...q.p, watch_region: "DK", with_watch_providers: prov, with_watch_monetization_types: "flatrate|free|ads",
  sort_by: "popularity.desc", include_adult: "false", "vote_count.gte": "20", language: "da-DK" } }));

const today = () => new Date().toISOString().slice(0, 10);
const danishQueries = (prov: string) => [
  { type: "movie", p: { with_genres: "10751|16", without_genres: NO_GENRES } },
  { type: "tv", p: { with_genres: "10762" } },
  { type: "tv", p: { with_genres: "10751", without_genres: NO_GENRES } },
].map((q) => ({ type: q.type, p: { ...q.p, with_original_language: "da", watch_region: "DK", with_watch_providers: prov,
  with_watch_monetization_types: "flatrate|free|ads|rent|buy", sort_by: "popularity.desc", include_adult: "false", language: "da-DK",
  ...(q.type === "movie" ? { "primary_release_date.lte": today() } : {}) } }));

// TMDB mærker mange TV 2-underholdningsprogrammer (Vild med dans, Stormester) som "familie". Spring talk/reality/nyheder/dokumentar over,
// og kræv for rene familie-serier enten børn, animation, fantasy, drama, eventyr eller jul/nisse i titlen (julekalendere).
function dkSerieOk(h: any) {
  const g: number[] = h.genre_ids || [];
  if (g.some((x) => [10767, 10764, 10763, 99].includes(x))) return false;
  return g.some((x) => [10762, 16, 10765, 18, 10759].includes(x)) || /jul|nisse/i.test(h.name || "");
}

function ratings(type: string, d: any) {
  const out: Record<string, string> = {};
  if (type === "movie") for (const r of d.release_dates?.results || []) {
    const c = (r.release_dates || []).map((x: any) => x.certification).find((x: string) => x);
    if (c) out[r.iso_3166_1] = c;
  } else for (const r of d.content_ratings?.results || []) if (r.rating) out[r.iso_3166_1] = r.rating;
  return out;
}

let whySkip = "";
async function addTitle(sql: any, type: string, id: number, rent = false, uden = false, aeldre = false) {
          const d = await tmdb(`/${type}/${id}`, { language: "da-DK", append_to_response: `watch/providers,alternative_titles,translations,${type === "movie" ? "release_dates" : "content_ratings"}` });
          const rt = ratings(type, d);
          if (d.adult || (!aeldre && (TOO_OLD_DK.test(rt.DK || "") || TOO_OLD_US.test(rt.US || "")))) { whySkip = "alder"; return "skip"; }
          const dk = d["watch/providers"]?.results?.DK || {};
          const codes = [...new Set([...(dk.flatrate || []), ...(dk.free || []), ...(dk.ads || []), ...(rent ? [...(dk.rent || []), ...(dk.buy || [])].filter((p: any) => LEJE.has(p.provider_name)) : [])].map((p: any) => PROVIDERS[p.provider_name]).filter(Boolean))];
          if (!uden && !codes.length && !(rent && (dk.rent || dk.buy))) { whySkip = "ingen dansk tjeneste"; return "skip"; }
          const kind = type === "tv" ? "serie" : "film";
          // Uden dansk titel og ikke i latinske bogstaver (fx koreansk): brug den engelske titel.
          const en = (d.translations?.translations || []).find((t: any) => t.iso_639_1 === "en")?.data;
          let name = d.name || d.title;
          if (!/[a-zæøå]/i.test(name)) name = en?.name || en?.title || name;
          const orig = d.original_name || d.original_title || null;
          // Samme titel findes allerede (fx fra DR) uden TMDB-kobling: lad tmdb-enrich koble den i stedet for at lave en dublet.
          const dup = await sql`select t.id from v2.titles t left join v2.title_aliases a on a.title_id=t.id
            where t.kind=${kind} and (lower(t.title_da) in (lower(${name}), lower(${orig || name})) or lower(a.alias) in (lower(${name}), lower(${orig || name}))) limit 1`;
          if (dup.length) { whySkip = "findes under samme navn"; return "skip"; }
          const src = `https://www.themoviedb.org/${type}/${d.id}`;
          const desc = (d.overview || "").trim() || null;
          await sql.begin(async (tx: any) => {
            // Alder kun fra dansk mærkning (Medierådet, som TMDB gengiver): A=0 (vises som 2), 7, 11, 15. Uden dansk mærkning: ingen alder.
            const age = ({ A: 0, "7": 7, "11": 11, "15": 15 } as Record<string, number>)[rt.DK || ""] ?? null;
            const [t] = await tx`insert into v2.titles(kind, title_da, original_title, description, description_source, tmdb_id, tmdb_type, tmdb_match, status, min_age, age_source)
              values (${kind}, ${name}, ${orig}, ${desc}, ${desc ? "TMDB" : null}, ${d.id}, ${type}, 'godkendt', 'kandidat', ${age}, ${age === null ? null : `Medierådet via TMDB: ${rt.DK}`}) returning id`;
            const aliases = new Set<string>([orig, name].filter(Boolean));
            for (const a of (d.alternative_titles?.results || d.alternative_titles?.titles || [])) if (a.title) aliases.add(a.title);
            for (const a of aliases) await tx`insert into v2.title_aliases(title_id, alias, source) values (${t.id}, ${a}, 'TMDB') on conflict do nothing`;
            if (desc) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'beskrivelse', ${tx.json(desc)}, 'TMDB', ${src})`;
            await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'tmdb_detaljer',
              ${tx.json({ overview_da: desc, year: (d.first_air_date || d.release_date || "").slice(0, 4) || null, genres: (d.genres || []).map((g: any) => g.name), vote_average: d.vote_average ?? null, vote_count: d.vote_count ?? null, popularity: d.popularity ?? null, certificeringer: rt })}, 'TMDB', ${src})`;
            await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'streaming_dk', ${tx.json(dk)}, 'JustWatch via TMDB', ${dk.link || src})`;
            // Kendt titel uden dansk tjeneste (PO 14/12): kun i søgning, med "Ikke på en dansk tjeneste lige nu".
            if (uden && !codes.length) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'kun_soegning',
              ${tx.json({ grund: "ingen_dansk_tjeneste", tekst: "Ikke på en dansk tjeneste lige nu" })}, 'JustWatch via TMDB', ${dk.link || src})`;
            for (const code of codes) await tx`insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
              values (${code}, ${`tmdb:${type}:${d.id}`}, ${t.id}, ${name}, ${type}, ${dk.link || null}, ${tx.json({ kilde: "tmdb-discover" })})
              on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id`;
          });
          return "ok";
}

Deno.serve(async (req) => {
  if (!KEY) return Response.json({ error: "TMDB_API_KEY mangler" }, { status: 400 });
  const q = new URL(req.url).searchParams;
  const dry = q.get("dry") === "1";
  const max = Math.min(+(q.get("max") || 60), 150);
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = dry ? [{ id: null }] : await sql`insert into v2.sync_runs(job) values ('tmdb-discover') returning id`;
  try {
    const prov = (await providerIds()).join("|");
    if (dry) {
      const out: any = { providers: prov, film: [], serie: [] };
      for (const x of (q.get("dansk") === "1" ? danishQueries(prov) : queries(prov))) { const r = await tmdb(`/discover/${x.type}`, x.p); out[x.type === "movie" ? "film" : "serie"].push(r.total_results); }
      return Response.json(out);
    }
    if (q.get("ids")) {
      const added: string[] = [], skipped: string[] = [];
      for (const x of q.get("ids")!.split(",")) {
        const [type, id] = x.trim().split(":");
        if (!["movie", "tv"].includes(type) || !+id) continue;
        const known = await sql`select 1 from v2.titles where tmdb_type=${type} and tmdb_id=${+id}`;
        if (known.length) { skipped.push(`${x} (findes)`); continue; }
        const r = await addTitle(sql, type, +id, true, q.get("uden_tjeneste") === "1");
        if (r === "ok") added.push(x); else skipped.push(`${x} (${whySkip})`);
      }
      await sql`update v2.sync_runs set job='tmdb-ids', finished_at=now(), status='ok', items_seen=${added.length + skipped.length}, new_items=${added.length}, message=${`Tilføjet: ${added.join(", ") || "ingen"}; sprunget over: ${skipped.join(", ") || "ingen"}`} where id=${run.id}`;
      return Response.json({ added, skipped });
    }
    if (q.get("musthave") === "1") {
      // Must-have-listen: kendte titler, der mangler. Her tæller også leje/køb (fx Apple TV, Prime Video-butik), da de er vigtige at kunne slå op.
      const miss = await sql`select navn, kind, soeg, aldersgruppe from v2.daekning() d join v2.daekningsliste l using (navn, kind) where d.title_id is null and l.kind in ('film','serie')`;
      const added: string[] = [];
      for (const m of miss) {
        const type = m.kind === "serie" ? "tv" : "movie";
        let hit: any = null;
        for (const term of m.soeg) {
          const r = await tmdb(`/search/${type}`, { query: term, language: "da-DK", include_adult: "false", region: "DK" });
          hit = (r.results || []).sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0)).find((h: any) =>
            [h.title, h.name, h.original_title, h.original_name].some((n: string) => n && n.toLowerCase() === term.toLowerCase()));
          if (hit) break;
        }
        if (!hit) continue;
        const known = await sql`select 1 from v2.titles where tmdb_type=${type} and tmdb_id=${hit.id}`;
        if (known.length) continue;
        if ((await addTitle(sql, type, hit.id, true, false, m.aldersgruppe === "ældre")) === "ok") added.push(m.navn);
      }
      await sql`update v2.sync_runs set job='tmdb-musthave', finished_at=now(), status='ok', items_seen=${miss.length}, new_items=${added.length}, message=${`Must-have: ${added.join(", ") || "ingen nye"}`} where id=${run.id}`;
      return Response.json({ ok: true, manglede: miss.length, tilfoejet: added });
    }
    const dansk = q.get("dansk") === "1";
    const known = new Set((await sql`select tmdb_type||':'||tmdb_id k from v2.titles where tmdb_id is not null`).map((r: any) => r.k));
    let created = 0, skipped = 0, seen = 0;
    const qs = dansk ? danishQueries(prov) : queries(prov);
    for (const x of qs) {
      const stop = created + Math.ceil(max / (dansk ? 3 : x.type === "movie" ? 2 : 4)); // halvdelen til film, resten til serier
      for (let page = 1; page <= 25 && created < stop; page++) {
        const r = await tmdb(`/discover/${x.type}`, { ...x.p, page: String(page) });
        if (!(r.results || []).length) break;
        for (const h of r.results) {
          if (created >= stop) break;
          seen++;
          if (known.has(`${x.type}:${h.id}`)) continue;
          if (dansk && x.type === "tv" && !dkSerieOk(h)) { skipped++; continue; }
          known.add(`${x.type}:${h.id}`);
          const res = await addTitle(sql, x.type, h.id, dansk);
          if (res === "skip") { skipped++; continue; }
          created++;
        }
      }
    }
    await sql`update v2.sync_runs set finished_at=now(), job=${dansk ? "tmdb-dansk" : "tmdb-discover"}, status='ok', items_seen=${seen}, new_items=${created}, message=${`${created} nye kandidater, ${skipped} sprunget over`} where id=${run.id}`;
    return Response.json({ ok: true, set: seen, nye: created, sprunget_over: skipped });
  } catch (e) {
    if (run.id) await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
