// ai-rate: kort AI-vurdering per titel UDELUKKENDE ud fra hentede fakta i v2.facts.
// Uden faktuelt grundlag for en kategori bliver den null ("ikke vurderet"). Ingen gæt.
// Kører kun for titler uden vurdering, eller hvor fakta/prompt er ændret (facts_hash).
// Kræver ANTHROPIC_API_KEY. Model: ANTHROPIC_MODEL (standard Sonnet - Haiku skrev dårligt dansk).
import postgres from "npm:postgres@3.4.5";

const KEY = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
const MODEL = Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-4-6";
const PROMPT_V = "3";
const BATCH = 25;

const SYSTEM = `Du vurderer børneindhold for danske forældre. Du får KUN de fakta, der er hentet fra kilder.
Regler:
- Brug udelukkende de givne fakta. Tilføj aldrig viden om titlen, som ikke står i fakta.
- At noget IKKE nævnes, er ikke et grundlag. Så er værdien null.
- Er titlen mærket "for alle" (alder_fra 0, kilde DR/MRAM-ALL), må vold og sprog sættes til 0 med grunden "Mærket til alle af DR".
- Uhygge: nævner fakta monstre, spøgelser, hekse, mørke, fare eller spænding, er uhygge mindst 1. Ellers gælder reglen for "for alle" også her.
- Positive mærker skal være tydeligt underbygget, ellers null:
  laererigt = kun når fakta nævner viden, fakta, læring, skole, natur/dyr som emne eller genren Fakta/Dokumentar.
  roligt_tempo = kun når fakta beskriver det som roligt, hyggeligt, til sengetid eller til de mindste.
  faelles = kun når fakta peger på hele familien, fællessang eller familiefilm.
- Hver vurdering, der ikke er null, skal have en kort grund (maks 8 ord), der henviser til et faktum.
- level: 0 = intet, 1 = lidt, 2 = tydeligt. kontakt_fremmede gælder kun spil og apps; ellers null.
- summary: én sætning på korrekt, naturligt dansk (ikke norsk eller svensk), maks 110 tegn. Beskriv hvad titlen handler om. Nævn ikke alder. Ingen udråbstegn. Brug aldrig ordene "anbefaler", "anbefalet" eller "anbefaling".
Svar kun med JSON:
{"summary":"...","watch":{"uhygge":{"level":0,"grund":"..."},"vold":{...},"sprog":{...},"koeb_reklamer":{...},"kontakt_fremmede":{...}},"positives":{"laererigt":{"ja":true,"grund":"..."},"roligt_tempo":{...},"faelles":{...}}}`;

async function hash(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(MODEL + PROMPT_V + s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

async function rate(facts: any) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 700, system: SYSTEM, messages: [{ role: "user", content: `Fakta:\n${JSON.stringify(facts)}` }] }),
  });
  if (!r.ok) throw new Error(`Anthropic ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const text = (j.content || []).map((c: any) => c.text || "").join("");
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Intet JSON i svar");
  return JSON.parse(m[0]);
}

// Redaktionelt filter: ingen "anbefal*", ingen aldersangivelse i opsummeringen.
const clean = (s: string) => String(s || "")
  .replace(/\s*(Anbefal|anbefal)\w*[^.]*\.?/g, "")
  .replace(/\s*(For alle aldre|for alle aldre|Egnet fra \d+ år[^.]*)\.?/g, "")
  .trim().slice(0, 140);
const lvl = (v: any) => (v && [0, 1, 2].includes(v.level) ? { level: v.level, grund: clean(v.grund).slice(0, 80) } : { level: null });
const yes = (v: any) => (v && v.ja === true ? { ja: true, grund: clean(v.grund).slice(0, 80) } : { ja: null });

Deno.serve(async () => {
  if (!KEY) return Response.json({ error: "ANTHROPIC_API_KEY mangler" }, { status: 400 });
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('ai-rate') returning id`;
  let done = 0, skipped = 0;
  try {
    const rows = await sql`
      select t.id, t.kind, t.title_da, t.min_age, t.age_source, t.description, r.facts_hash,
        coalesce(json_agg(json_build_object('felt', f.field, 'kilde', f.source, 'vaerdi', f.value) order by f.field) filter (where f.field not in ('streaming_dk','tmdb_kandidater')), '[]') facts,
        (select array_agg(distinct p.category) from v2.platform_items p where p.title_id = t.id and p.category is not null) kategorier
      from v2.titles t left join v2.facts f on f.title_id = t.id left join v2.ai_ratings r on r.title_id = t.id
      where t.status <> 'skjult'
      group by t.id, r.facts_hash
      order by t.created_at`;
    for (const t of rows) {
      if (done >= BATCH) break;
      const facts = { titel: t.title_da, type: t.kind, alder_fra: t.min_age, alder_kilde: t.age_source, kategori: t.kategorier, beskrivelse_dr: t.description, ovrige: t.facts };
      const h = await hash(JSON.stringify(facts));
      if (h === t.facts_hash) continue;
      if (!t.description && !(t.facts || []).some((f: any) => f.felt === "tmdb_detaljer")) { skipped++; continue; }
      const out = await rate(facts);
      const watch = { uhygge: lvl(out.watch?.uhygge), vold: lvl(out.watch?.vold), sprog: lvl(out.watch?.sprog), koeb_reklamer: lvl(out.watch?.koeb_reklamer),
        kontakt_fremmede: ["film", "serie"].includes(t.kind) ? { level: null } : lvl(out.watch?.kontakt_fremmede) };
      const positives = { laererigt: yes(out.positives?.laererigt), roligt_tempo: yes(out.positives?.roligt_tempo), faelles: yes(out.positives?.faelles) };
      const sources = [...new Set((t.facts || []).map((f: any) => f.kilde))];
      await sql`insert into v2.ai_ratings(title_id, facts_hash, model, summary, watch, positives, sources)
        values (${t.id}, ${h}, ${MODEL}, ${clean(out.summary)}, ${sql.json(watch)}, ${sql.json(positives)}, ${sources})
        on conflict (title_id) do update set facts_hash=excluded.facts_hash, model=excluded.model, summary=excluded.summary,
          watch=excluded.watch, positives=excluded.positives, sources=excluded.sources, created_at=now()`;
      done++;
    }
    const msg = `${done} vurderet, ${skipped} sprunget over (for få fakta)`;
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${rows.length}, new_items=${done}, message=${msg} where id=${run.id}`;
    return Response.json({ ok: true, vurderet: done, sprunget_over: skipped });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally {
    await sql.end();
  }
});
