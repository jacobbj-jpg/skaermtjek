// v2-igdb-tekst: spilbeskrivelse (summary) fra IGDB (Twitch) til spil, hvis beskrivelse kun er PEGI-linjen.
// Kun ved præcist navnematch (titel eller alias). Gemmes som fact 'beskrivelse' {tekst, sprog:'en', igdb_id}, source 'IGDB'.
// Rører ikke titles.description. Nøgler i vault (skaermtjek_twitch_client_id/_secret).
import postgres from "npm:postgres@3.4.5";

const norm = (s: string) => (s || "").replace(/[®™️]/g, "").replace(/[‐-―]/g, "-").toLowerCase().replace(/[^a-z0-9æøåé]+/g, " ").replace(/é/g, "e").trim();
const udgave = (s: string) => norm(s).replace(/ (enhanced|legacy|remastered|definitive edition|complete edition|deluxe edition|standard edition|game of the year edition|goty)$/, "");

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const alle = q.get("alle") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('igdb-tekst') returning id`;
  const n = { fundet: 0, uden: 0, uden_navne: [] as string[] };
  try {
    const [cid] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_id'`;
    const [csec] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_secret'`;
    const tok = await (await fetch("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: cid.v, client_secret: csec.v, grant_type: "client_credentials" }) })).json();
    const rows = await sql`select t.id, t.title_da, array_agg(a.alias) filter (where a.alias is not null) aliases from v2.titles t
      left join v2.title_aliases a on a.title_id=t.id
      where t.kind='spil' and t.status<>'skjult' and (${alle} or t.description_source='PEGI' or t.description is null)
        and not exists (select 1 from v2.facts f where f.title_id=t.id and f.field='beskrivelse' and f.source='IGDB')
      group by t.id, t.title_da`;
    for (const g of rows) {
      await new Promise((r) => setTimeout(r, 300));
      const names = new Set([g.title_da, ...(g.aliases || [])].map(norm));
      const r = await fetch("https://api.igdb.com/v4/games", { method: "POST",
        headers: { "Client-ID": cid.v, Authorization: `Bearer ${tok.access_token}`, "Content-Type": "text/plain" },
        body: `search "${g.title_da.replace(/"/g, "")}"; fields name,url,summary,storyline,alternative_names.name; where summary != null; limit 15;` });
      if (!r.ok) { n.uden++; n.uden_navne.push(g.title_da); continue; }
      const hits = await r.json();
      const hit = hits.find((i: any) => names.has(norm(i.name)) || names.has(udgave(i.name)))
        || hits.find((i: any) => (i.alternative_names || []).some((a: any) => names.has(norm(a.name))));
      if (!hit) { n.uden++; n.uden_navne.push(g.title_da); continue; }
      await sql`insert into v2.facts(title_id, field, value, source, source_url)
        values (${g.id}, 'beskrivelse', ${sql.json({ tekst: hit.summary, sprog: "en", igdb_id: hit.id, igdb_navn: hit.name })}, 'IGDB', ${hit.url || null})`;
      n.fundet++;
    }
    await sql`update v2.sync_runs set finished_at=now(), status='ok', new_items=${n.fundet},
      message=${`IGDB-beskrivelser: ${n.fundet} fundet, ${n.uden} uden match${n.uden ? ": " + n.uden_navne.join(", ") : ""}`} where id=${run.id}`;
    return Response.json({ ok: true, ...n });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
