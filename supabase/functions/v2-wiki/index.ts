// v2-wiki: henter handlingsresuméer fra Wikipedia (ikke officiel kilde) til film og serier, så "Værd at vide" kan beskrive
// konkret uhygge, vold, sprog og temaer. Vej: TMDB external_ids → Wikidata → dansk eller engelsk Wikipedia-side → afsnittet
// Handling/Plot/Synopsis/Premise. Gemmes i v2.wiki_handling (råtekst, kun til at skrive egne korte punkter med kilde).
// Udvalg: godkendte film/serier uden niveau for vold/uhygge/sprog, mest kendte først (TMDB vote_count). ?max=N (standard 40, max 150).
// ?alle=1: også titler, der allerede har niveau, men stadig mangler "Det sker i handlingen" (fact indhold_berigelse).
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const UA = { "User-Agent": "skaermtjek-bot/1.0 (https://skaermtjek.dk)" };
async function tmdb(path: string) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  const r = await fetch(u, { headers });
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return await r.json();
}
const vent = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function wj(url: string, forsoeg = 0): Promise<any> {
  const r = await fetch(url, { headers: UA });
  if (r.status === 429 && forsoeg < 3) { await vent(4000 * (forsoeg + 1)); return wj(url, forsoeg + 1); }
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return await r.json();
}
const OVERSKRIFTER: Record<string, RegExp> = {
  da: /^(handling|handlingen|resumé|plot|synopsis)$/i,
  en: /^(plot|synopsis|premise|plot summary|story|overview)$/i,
};
function afsnit(tekst: string, sprog: string): string {
  // explaintext med exsectionformat=wiki: overskrifter som "== Plot =="
  const dele = tekst.split(/\n(?===+[^=]+==+\s*\n)/);
  for (const d of dele) {
    const m = d.match(/^(==+)\s*([^=]+?)\s*==+\s*\n([\s\S]*)$/);
    if (m && m[1].length === 2 && OVERSKRIFTER[sprog].test(m[2].trim())) {
      // tag også underafsnit med, indtil næste overskrift på niveau 2
      const i = dele.indexOf(d);
      let ud = m[3];
      for (const n of dele.slice(i + 1)) { const k = n.match(/^(==+)/); if (k && k[1].length === 2) break; ud += "\n" + n; }
      return ud.trim();
    }
  }
  return "";
}

Deno.serve(async (req) => {
  if (!KEY) return Response.json({ error: "TMDB_API_KEY mangler" }, { status: 400 });
  const q = new URL(req.url).searchParams;
  const max = Math.min(+(q.get("max") || 40), 150);
  const alle = q.get("alle") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('wiki') returning id`;
  let fundet = 0, uden = 0;
  try {
    const todo = await sql`with r as (select distinct on (title_id) title_id, watch from v2.ai_ratings where model='claude-max r2' order by title_id, created_at desc)
      select t.id, t.tmdb_id, t.tmdb_type from v2.titles t join r on r.title_id=t.id
      join v2.facts f on f.title_id=t.id and f.field='tmdb_detaljer'
      where t.status='godkendt' and t.kind in ('film','serie') and t.tmdb_id is not null
        and (not exists (select 1 from v2.wiki_handling w where w.title_id=t.id and (w.laengde >= 1500 or w.sprog='en' or w.hentet > now() - interval '1 hour')))
        and not (${alle} and exists (select 1 from v2.wiki_handling w where w.title_id=t.id))
        and (${alle} and not exists (select 1 from v2.facts x where x.title_id=t.id and x.field='indhold_berigelse')
          or not exists (select 1 from jsonb_each(r.watch) w where w.key in ('vold','uhygge','sprog') and w.value->>'level' is not null))
      order by coalesce((f.value->>'vote_count')::int,0) desc limit ${max}`;
    for (const t of todo) {
      let qid = "", sprog = "", side = "", url = "", handling = "", fejl: string | null = null;
      try {
        const ext = await tmdb(`/${t.tmdb_type}/${t.tmdb_id}/external_ids`);
        qid = ext.wikidata_id || "";
        if (!qid) throw new Error("intet Wikidata-id i TMDB");
        const wd = await wj(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=sitelinks&sitefilter=dawiki|enwiki&format=json`);
        const links = wd.entities?.[qid]?.sitelinks || {};
        for (const s of ["da", "en"]) {
          const l = links[`${s}wiki`]; if (!l) continue;
          const ex = await wj(`https://${s}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&titles=${encodeURIComponent(l.title)}`);
          const p: any = Object.values(ex.query?.pages || {})[0];
          const a = afsnit("\n" + (p?.extract || ""), s);
          // dansk side foretrækkes, hvis afsnittet er fyldigt; ellers den længste af dansk og engelsk
          if (a.length > 200 && a.length > handling.length) { sprog = s; side = l.title; url = `https://${s}.wikipedia.org/wiki/${encodeURIComponent(l.title.replaceAll(" ", "_"))}`; handling = a.slice(0, 12000); }
          if (s === "da" && handling.length >= 1500) break;
        }
        if (!handling) fejl = "intet handlingsafsnit";
      } catch (e) { fejl = String(e).slice(0, 200); }
      await sql`insert into v2.wiki_handling(title_id, wikidata, sprog, side, url, handling, laengde, fejl)
        values (${t.id}, ${qid || null}, ${sprog || null}, ${side || null}, ${url || null}, ${handling || null}, ${handling.length}, ${fejl})
        on conflict (title_id) do update set wikidata=excluded.wikidata, sprog=excluded.sprog, side=excluded.side, url=excluded.url,
          handling=excluded.handling, laengde=excluded.laengde, fejl=excluded.fejl, hentet=now()`;
      if (handling) fundet++; else uden++;
      await vent(800); // Wikidata begrænser antal kald
    }
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${fundet}, message=${`${fundet} handlingsresuméer hentet, ${uden} uden`} where id=${run.id}`;
    return Response.json({ fundet, uden });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e).slice(0, 500)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
