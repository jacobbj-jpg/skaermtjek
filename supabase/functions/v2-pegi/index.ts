// v2-pegi: henter officielle aldersmærker for spil fra PEGI (pegi.info), den europæiske aldersmærkning, som Danmark bruger.
// Spillene kommer fra must-have-listen (v2.daekningsliste, kind='spil') og PEGI's egen liste "Most Searched Games".
// For hvert spil gemmes PEGI-alder, PEGI's indholdsbeskrivelser (vold, stærkt sprog, køb i spillet ...), platforme,
// udgivelsesdatoer og PEGI's egne forbrugerråd. Intet genereres af AI. Spil med PEGI 16/18 vises kun i søgningen (appen).
// ?max=N spil pr. kørsel (standard 15). Månedlig cron genopfrisker spil, hvis PEGI-data er ældre end 25 dage.
import postgres from "npm:postgres@3.4.5";

const BASE = "https://pegi.info/search-pegi";
const DESC: Record<string, string> = {
  "violence": "vold", "bad-language": "stærkt sprog", "bad_language": "stærkt sprog", "horror": "uhygge", "fear": "frygt", "sex": "sex", "drugs": "stoffer",
  "discrimination": "diskrimination", "gambling": "gambling", "in-game-purchase": "køb i spillet",
  "in-game-purchases": "køb i spillet",
};
const PLATFORM = (cls: string) => /playstation/.test(cls) ? "playstation" : /xbox/.test(cls) ? "xbox" : /nintendo|switch/.test(cls) ? "nintendo" : /pc|windows|steam/.test(cls) ? "pc" : null;
const norm = (s: string) => (s || "").replace(/[\u00AE\u2122\uFE0F]/g, "").toLowerCase().replace(/[^a-z0-9æøåéü]+/g, " ").trim();
const clean = (s: string) => (s || "").replace(/[\u00AE\u2122\uFE0F]/g, "").replace(/\s+/g, " ").trim();
const strip = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"');

// PEGI begrænser antal opslag (429): vent mellem opslag, og stop pænt, hvis grænsen nås. Resten tages ved næste kørsel.
class Limit extends Error {}
async function page(q: string, n = 0) {
  await new Promise((r) => setTimeout(r, 2500));
  const r = await fetch(`${BASE}?q=${encodeURIComponent(q)}${n ? `&page=${n}` : ""}`, { headers: { "accept": "text/html" } });
  if (r.status === 429) throw new Limit("PEGI 429");
  if (!r.ok) throw new Error(`PEGI ${r.status}`);
  return await r.text();
}

function parse(html: string) {
  const start = html.indexOf("<main"); const main = start >= 0 ? html.slice(start) : html;
  return main.split('<article class="game">').slice(1).map((a) => {
    const block = (h: string) => { const i = a.indexOf(`<h3>${h}</h3>`); if (i < 0) return null; const m = a.slice(i).match(/<div class="content-main">([\s\S]*?)<\/div>/); return m ? strip(m[1]) : null; };
    const age = +(a.match(/age_threshold_icons\/(\d+)\.png/)?.[1] || 0) || null;
    const icons = [...a.matchAll(/category_threshold_icons\/([\w-]+)\.png" alt="([^"]*)"/g)].map((m) => ({ k: m[1], tekst: decode(m[2]) }));
    const platforme = [...a.matchAll(/<div class="icon-([\w-]+)">([^<]*?)(?: - (\d{2}\/\d{2}\/\d{4}))?<\/div>/g)].map((m) => ({ kode: PLATFORM(m[1]), navn: decode(m[2].trim()), dato: m[3] || null }));
    return {
      titel: clean(decode(a.match(/<h3>([^<]*)<\/h3>/)?.[1] || "")), alder: age,
      udgiver: decode(a.match(/<span class="publisher">([^<]*)<\/span>/)?.[1] || "").trim() || null,
      beskrivere: icons.map((i) => ({ kode: i.k, en: i.tekst, da: DESC[i.k] || i.tekst.toLowerCase() })),
      tilfaeldige: icons.some((i) => /random/i.test(i.tekst)),
      platforme, raad: block("Advice for consumers"), oversigt: block("Brief outline of the game"), indhold: block("Content specific issues"),
    };
  }).filter((g) => g.titel && g.alder);
}

function mostSearched(html: string) {
  const i = html.indexOf("Most Searched Games"); if (i < 0) return [];
  const end = html.indexOf("<main", i);
  return [...html.slice(i, end > i ? end : i + 8000).matchAll(/<h3>([^<]*)<\/h3>/g)].map((m) => clean(decode(m[1])));
}

function pick(games: any[], terms: string[]) {
  const t = terms.map(norm);
  // Kun præcist navn: "Minecraft" må ikke blive til "Minecraft Dungeons II".
  return games.find((g) => t.includes(norm(g.titel)));
}

function ageSource(g: any) {
  const d = [...new Set(g.beskrivere.map((b: any) => b.da))];
  if (g.tilfaeldige) { const i = d.indexOf("køb i spillet"); if (i >= 0) d[i] = "køb i spillet (inkl. tilfældige genstande)"; }
  return `PEGI ${g.alder}${d.length ? " · " + d.join(", ") : ""}`;
}

function danskBeskrivelse(g: any) {
  const pl = [...new Set(g.platforme.map((p: any) => p.navn.replace(/ - .*/, "")))].slice(0, 5).join(", ");
  const d = [...new Set(g.beskrivere.map((b: any) => b.da))];
  return `Spil${pl ? ` til ${pl}` : ""}. PEGI ${g.alder}${d.length ? `: ${d.join(", ")}` : ""}.${g.udgiver ? ` Udgiver: ${g.udgiver}.` : ""}`;
}

Deno.serve(async (req) => {
  const max = Math.min(+(new URL(req.url).searchParams.get("max") || 15), 40);
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('pegi') returning id`;
  try {
    let todo: any[] = await sql`select l.navn, l.soeg, l.aliaser from v2.daekningsliste l where l.kind='spil'
      and (l.pegi_ikke_fundet is null or l.pegi_ikke_fundet < now() - interval '25 days')
      and not exists (select 1 from v2.facts f join v2.title_aliases a on a.title_id=f.title_id
        where f.field='pegi' and f.fetched_at > now() - interval '25 days' and lower(a.alias) = any(select lower(x) from unnest(l.soeg) x))
      order by l.id limit ${max}`;
    const done: string[] = [], missing: string[] = [];
    const queue: any[] = [...todo];
    const seenTitles = new Set<string>();
    let stopped = false;
    for (let i = 0; i < queue.length; i++) {
      const job = queue[i];
      try {
      const html = await page(job.soeg[0]);
      // PEGI's "Most Searched Games" tages med som ekstra kendte spil (læses fra første side).
      if (i === 0) {
        const fresh = new Set((await sql`select f.value->>'titel' t from v2.facts f where f.field='pegi' and f.fetched_at > now() - interval '25 days'`).map((r: any) => norm(r.t)));
        for (const n of mostSearched(html)) if (!fresh.has(norm(n)) && !queue.some((t: any) => t.soeg.map(norm).includes(norm(n)))) queue.push({ navn: n, soeg: [n], aliaser: [] });
      }
      let g = pick(parse(html), job.soeg);
      // Resultaterne er sorteret efter dato; ældre spil kan ligge på side 2-3.
      for (const s of job.soeg) for (let n = 0; n < 2 && !g; n++) { if (s === job.soeg[0] && n === 0) continue; g = pick(parse(await page(s, n)), job.soeg); }
      if (!g) { missing.push(job.navn); await sql`update v2.daekningsliste set pegi_ikke_fundet=now() where navn=${job.navn} and kind='spil'`; continue; }
      if (seenTitles.has(norm(g.titel))) continue;
      seenTitles.add(norm(g.titel));
      const url = `${BASE}?q=${encodeURIComponent(g.titel)}`;
      const aliases = [...new Set([g.titel, job.navn, ...job.soeg, ...(job.aliaser || [])].map(clean).filter(Boolean))];
      await sql.begin(async (tx: any) => {
        // Findes spillet allerede (fx fra App Store), kobles PEGI på det; ellers oprettes det.
        let [t] = await tx`select t.id, t.appstore_id from v2.titles t left join v2.title_aliases a on a.title_id=t.id
          where t.kind in ('spil','app') and (lower(t.title_da) = any(${aliases.map((a) => a.toLowerCase())}) or lower(a.alias) = any(${aliases.map((a) => a.toLowerCase())}))
          order by (t.kind='spil') desc limit 1`;
        if (!t) {
          [t] = await tx`insert into v2.titles(kind, title_da, min_age, age_source, description, description_source, status)
            values ('spil', ${g.titel}, ${g.alder}, ${ageSource(g)}, ${danskBeskrivelse(g)}, 'PEGI', 'kandidat') returning id`;
        } else if (t.appstore_id) {
          // Mobilversionen fra App Store beholder Apples aldersmærke; PEGI gemmes som ekstra fakta.
          await tx`update v2.titles set kind='spil', updated_at=now() where id=${t.id}`;
        } else {
          await tx`update v2.titles set kind='spil', min_age=greatest(coalesce(min_age,0), ${g.alder}), age_source=${ageSource(g)},
            description=coalesce(description, ${danskBeskrivelse(g)}), description_source=coalesce(description_source,'PEGI'), updated_at=now() where id=${t.id}`;
        }
        for (const a of aliases) await tx`insert into v2.title_aliases(title_id, alias, source) values (${t.id}, ${a}, 'PEGI') on conflict do nothing`;
        await tx`delete from v2.facts where title_id=${t.id} and field='pegi'`;
        await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'pegi', ${tx.json(g)}, 'PEGI', ${url})`;
        for (const code of [...new Set(g.platforme.map((p: any) => p.kode).filter(Boolean))]) {
          await tx`insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
            values (${code}, ${`pegi:${norm(g.titel)}`}, ${t.id}, ${g.titel}, 'spil', ${url}, ${tx.json({ kilde: "PEGI", platforme: g.platforme.filter((p: any) => p.kode === code) })})
            on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id, raw=excluded.raw`;
        }
      });
      done.push(`${g.titel} (PEGI ${g.alder})`);
      } catch (e) { if (e instanceof Limit) { stopped = true; break; } throw e; }
    }
    const msg = `${done.length} spil: ${done.join(", ")}${missing.length ? `. Ikke fundet hos PEGI: ${missing.join(", ")}` : ""}`;
    await sql`update v2.sync_runs set finished_at=now(), status=${stopped ? "delvis" : "ok"}, items_seen=${todo.length}, new_items=${done.length}, message=${msg.slice(0, 2000)} where id=${run.id}`;
    return Response.json({ ok: true, stoppet_af_graense: stopped, spil: done, ikke_fundet: missing });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
