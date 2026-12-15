// v2-felter: tilføjer ekstra stamdata til film og serier som facts-felter. Rører ikke titles eller andre facts.
//   varighed        {min, afsnit}  DR (median af afsnitslængder) - TMDB som reserve for titler uden DR
//   produktionsland [..]           DR (ProductionCountry)
//   originalsprog   "en"           TMDB original_language
//   dk_alder        "A"/"7"/...    TMDB release_dates / content_ratings for DK
//   forsvinder      "YYYY-MM-DD"   DR's "Udløber"-dato i den rå beskrivelse
// Køres i portioner (BATCH titler pr. kald) - titler, hvis varighed er hentet inden for 25 dage, springes over.
// ?dry=1 returnerer resultatet uden at skrive.
// v2 (14. dec. 2026): "USA" bevares med store bogstaver.
// v3 (14. dec. 2026): ekstra streamingtjenester fra JustWatch-data (streaming_dk), som tmdb-enrich ikke mapper:
//     Prime Video, Apple TV+, Nordisk Film+, Filmstriben, TV2 SkyShowtime -> platform_items (samme external_id-format).
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const BATCH = 50;
const FIELDS = ["varighed", "produktionsland", "originalsprog", "dk_alder", "forsvinder"];
const DRQ = "device=web_browser&ff=idp%2Cldp%2Crpt&geoLocation=dk&isDeviceAbroad=false&lang=da&segments=drtv%2Coptedout&sub=Anonymous2";
const MDR: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", maj: "05", jun: "06", jul: "07", aug: "08", sep: "09", okt: "10", nov: "11", dec: "12" };

const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const cap = (s: string) => s.toUpperCase() === "USA" ? "USA" : s.charAt(0) + s.slice(1).toLowerCase();

async function tmdb(path: string, params: Record<string, string> = {}) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  const r = await fetch(u, { headers });
  if (!r.ok) return null;
  return await r.json();
}

async function dr(path: string) {
  const r = await fetch(`https://api.drtv-platform.dr.dk/api/page?path=${encodeURIComponent(path)}&item_detail_expand=all&${DRQ}`);
  if (!r.ok) return null;
  const t = await r.text();
  const dur = [...t.matchAll(/"duration":(\d+)/g)].map((m) => +m[1]).filter((s) => s > 30);
  const land = [...new Set([...t.matchAll(/"ProductionCountry":"([^"]+)"/g)].map((m) => cap(m[1].trim())))].filter(Boolean);
  const med = median(dur);
  return { min: med ? Math.max(1, Math.round(med / 60)) : null, afsnit: dur.length, land };
}

function udloeber(desc: string | null) {
  const m = String(desc || "").match(/Udløber:\s*(\d{1,2})\.\s*([a-zæøå]{3})\.?\s*(\d{4})/i);
  const mm = m && MDR[m[2].toLowerCase()];
  return mm ? `${m![3]}-${mm}-${m![1].padStart(2, "0")}` : null;
}

async function tm(type: string, id: number) {
  const d = await tmdb(`/${type}/${id}`, { language: "da-DK", append_to_response: type === "tv" ? "content_ratings" : "release_dates" });
  if (!d) return null;
  const dk = type === "tv"
    ? (d.content_ratings?.results || []).find((r: any) => r.iso_3166_1 === "DK")?.rating || null
    : ((d.release_dates?.results || []).find((r: any) => r.iso_3166_1 === "DK")?.release_dates || []).map((x: any) => x.certification).find((c: string) => c) || null;
  const min = type === "tv" ? (median(d.episode_run_time || []) ?? d.last_episode_to_air?.runtime ?? null) : (d.runtime || null);
  return { min: min || null, sprog: d.original_language || null, dk };
}

async function extraProviders(sql: any) {
  const r = await sql`with m(name, code) as (values ('Amazon Prime Video','primevideo'),('Prime Video','primevideo'),('Apple TV Plus','appletv'),('Apple TV+','appletv'),
        ('Nordisk Film+','nordiskfilmplus'),('Filmstriben','filmstriben'),('TV2 Skyshowtime','skyshowtime')),
      x as (select distinct on (m.code, t.id) m.code, 'tmdb:'||t.tmdb_type||':'||t.tmdb_id ext, t.id tid, t.title_da, t.tmdb_type, f.source_url url, p
        from v2.facts f join v2.titles t on t.id=f.title_id and t.tmdb_id is not null,
        jsonb_array_elements(coalesce(f.value->'flatrate','[]'::jsonb)||coalesce(f.value->'free','[]'::jsonb)||coalesce(f.value->'ads','[]'::jsonb)) p
        join m on m.name=p->>'provider_name' where f.field='streaming_dk')
    insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
    select code, ext, tid, title_da, tmdb_type, url, p from x
    on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id
    returning 1`;
  return r.length;
}

Deno.serve(async (req) => {
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('felter') returning id`;
  try {
    const todo = await sql`select t.id, t.kind, t.tmdb_id, t.tmdb_type, t.tmdb_match,
        p.raw->>'path' as dr_path, p.url as dr_url, p.description as dr_desc
      from v2.titles t
      left join lateral (select * from v2.platform_items p where p.title_id=t.id and p.platform='drtv' and p.active order by p.last_seen desc limit 1) p on true
      where t.kind in ('film','serie')
        and not exists (select 1 from v2.facts f where f.title_id=t.id and f.field='varighed' and f.fetched_at > now() - interval '25 days')
      order by t.created_at limit ${BATCH}`;
    const out: any[] = [];
    for (const t of todo) {
      const d = t.dr_path ? await dr(t.dr_path) : null;
      const m = t.tmdb_id && t.tmdb_match === "godkendt" && KEY ? await tm(t.tmdb_type, t.tmdb_id) : null;
      const tmdbUrl = t.tmdb_id ? `https://www.themoviedb.org/${t.tmdb_type}/${t.tmdb_id}` : null;
      const rows: [string, any, string, string | null][] = [];
      if (d?.min) rows.push(["varighed", { min: d.min, afsnit: d.afsnit }, "DR", t.dr_url]);
      else if (m?.min) rows.push(["varighed", { min: m.min, afsnit: null }, "TMDB", tmdbUrl]);
      else rows.push(["varighed", { min: null }, d ? "DR" : "TMDB", d ? t.dr_url : tmdbUrl]); // markør: forsøgt
      if (d?.land?.length) rows.push(["produktionsland", d.land, "DR", t.dr_url]);
      if (m?.sprog) rows.push(["originalsprog", m.sprog, "TMDB", tmdbUrl]);
      if (m?.dk) rows.push(["dk_alder", m.dk, "TMDB", tmdbUrl]);
      const ud = udloeber(t.dr_desc);
      if (ud) rows.push(["forsvinder", ud, "DR", t.dr_url]);
      out.push({ id: t.id, felter: Object.fromEntries(rows.map((r) => [r[0], r[1]])) });
      if (dry) continue;
      await sql.begin(async (tx: any) => {
        await tx`delete from v2.facts where title_id=${t.id} and field in ${tx(FIELDS)}`;
        for (const [field, value, source, url] of rows)
          await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, ${field}, ${tx.json(value)}, ${source}, ${url})`;
      });
    }
    const ekstra = dry ? 0 : await extraProviders(sql);
    const msg = `${todo.length} titler, ${ekstra} ekstra tjeneste-links${dry ? " (prøve, intet skrevet)" : ""}`;
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${dry ? 0 : todo.length}, message=${msg} where id=${run.id}`;
    return Response.json({ ok: true, dry, behandlet: todo.length, ekstra, ...(dry ? { titler: out } : {}) });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally {
    await sql.end();
  }
});
