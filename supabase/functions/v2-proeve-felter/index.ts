// v2-proeve-felter: PRØVE, kun læsning. Henter nye felter fra DR og TMDB for de 20 prøvetitler
// (ai_ratings model 'claude-max r2') og returnerer JSON. Skriver intet i v2.
// Felter: DR afsnitslængde (minutter), tegnsprog/synstolkning (AccessServicesOffered), produktionsland,
// "forsvinder fra DRTV" (Udløber-dato i DR's beskrivelse); TMDB spilletid/afsnitslængde, originalsprog,
// talte sprog og dansk aldersmærke (release_dates / content_ratings, DK).
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const DRQ = "device=web_browser&ff=idp%2Cldp%2Crpt&geoLocation=dk&isDeviceAbroad=false&lang=da&segments=drtv%2Coptedout&sub=Anonymous2";
const MDR: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", maj: "05", jun: "06", jul: "07", aug: "08", sep: "09", okt: "10", nov: "11", dec: "12" };

async function tmdb(path: string, params: Record<string, string> = {}) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  const r = await fetch(u, { headers });
  if (!r.ok) return null;
  return await r.json();
}

const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

async function dr(path: string) {
  const r = await fetch(`https://api.drtv-platform.dr.dk/api/page?path=${encodeURIComponent(path)}&item_detail_expand=all&${DRQ}`);
  if (!r.ok) return { fejl: r.status };
  const t = await r.text();
  const dur = [...t.matchAll(/"duration":(\d+)/g)].map((m) => +m[1]).filter((s) => s > 30);
  const acc = [...new Set([...t.matchAll(/"AccessServicesOffered":"([^"]*)"/g)].flatMap((m) => m[1].split(/[,;| ]+/)).filter(Boolean))];
  const land = [...new Set([...t.matchAll(/"ProductionCountry":"([^"]*)"/g)].map((m) => m[1]))];
  const med = median(dur);
  return { afsnit_med_laengde: dur.length, laengde_min: med ? Math.round(med / 60) : null, adgang: acc, produktionsland: land };
}

function udloeber(desc: string | null) {
  const m = String(desc || "").match(/Udløber:\s*(\d{1,2})\.\s*([a-zæøå]{3})\.?\s*(\d{4})/i);
  if (!m) return null;
  const mm = MDR[m[2].toLowerCase()];
  return mm ? `${m[3]}-${mm}-${m[1].padStart(2, "0")}` : null;
}

async function tm(type: string, id: number) {
  const d = await tmdb(`/${type}/${id}`, { language: "da-DK", append_to_response: type === "tv" ? "content_ratings" : "release_dates" });
  if (!d) return null;
  let dk: string | null = null;
  if (type === "tv") dk = (d.content_ratings?.results || []).find((r: any) => r.iso_3166_1 === "DK")?.rating || null;
  else dk = ((d.release_dates?.results || []).find((r: any) => r.iso_3166_1 === "DK")?.release_dates || []).map((x: any) => x.certification).find((c: string) => c) || null;
  const laengde = type === "tv" ? (median(d.episode_run_time || []) ?? d.last_episode_to_air?.runtime ?? null) : (d.runtime || null);
  return { laengde_min: laengde, originalsprog: d.original_language || null, talte_sprog: (d.spoken_languages || []).map((s: any) => s.iso_639_1), dk_alder: dk };
}

Deno.serve(async () => {
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  try {
    const rows = await sql`select t.id, t.kind, t.title_da, t.min_age, t.tmdb_id, t.tmdb_type,
        (select p.raw->>'path' from v2.platform_items p where p.title_id=t.id and p.platform='drtv' order by p.last_seen desc limit 1) as dr_path,
        (select p.description from v2.platform_items p where p.title_id=t.id and p.platform='drtv' order by p.last_seen desc limit 1) as dr_desc
      from v2.titles t where t.id in (select title_id from v2.ai_ratings where model='claude-max r2') order by t.title_da limit 20`;
    const out = [];
    for (const r of rows) {
      out.push({
        titel: r.title_da, type: r.kind, dr_alder: r.min_age,
        dr: r.dr_path ? { ...(await dr(r.dr_path)), forsvinder: udloeber(r.dr_desc) } : null,
        tmdb: r.tmdb_id && KEY ? await tm(r.tmdb_type, r.tmdb_id) : null,
      });
    }
    return Response.json({ proeve: true, antal: out.length, titler: out });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  } finally {
    await sql.end();
  }
});
