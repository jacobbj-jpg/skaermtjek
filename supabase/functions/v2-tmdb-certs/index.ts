// v2-tmdb-certs: henter aldersmærkninger (DK, SE, NO, FI, US m.fl.) fra TMDB for titler, hvis tmdb_detaljer mangler 'certificeringer',
// og lægger dem ind i tmdb_detaljer, så v2.nordisk_alder/v2.nabo_max kan bruges. Sætter dansk alder (Medierådet A/7/11/15) på titler uden alder.
// ?max=N (standard 60). Kører også månedligt efter v2-tmdb-discover.
import postgres from "npm:postgres@3.4.5";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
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
  if (!KEY) return Response.json({ error: "TMDB_API_KEY mangler" }, { status: 400 });
  const max = Math.min(+(new URL(req.url).searchParams.get("max") || 60), 200);
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('tmdb-certs') returning id`;
  let n = 0, alder = 0;
  try {
    const todo = await sql`select t.id, t.tmdb_id, t.tmdb_type, t.min_age, f.title_id as har from v2.titles t
      left join v2.facts f on f.title_id=t.id and f.field='tmdb_detaljer'
      where t.tmdb_id is not null and t.status <> 'skjult' and (f.title_id is null or not (f.value ? 'certificeringer'))
      order by (t.status='kandidat') desc, t.created_at limit ${max}`;
    for (const t of todo) {
      const type = t.tmdb_type;
      const out: Record<string, string> = {};
      if (type === "movie") {
        const r = await tmdb(`/movie/${t.tmdb_id}/release_dates`);
        for (const x of r.results || []) { const c = (x.release_dates || []).map((y: any) => y.certification).find((y: string) => y); if (c) out[x.iso_3166_1] = c; }
      } else {
        const r = await tmdb(`/tv/${t.tmdb_id}/content_ratings`);
        for (const x of r.results || []) if (x.rating) out[x.iso_3166_1] = x.rating;
      }
      if (t.har) await sql`update v2.facts set value = value || ${sql.json({ certificeringer: out })} where title_id=${t.id} and field='tmdb_detaljer'`;
      else await sql`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'tmdb_detaljer', ${sql.json({ certificeringer: out })}, 'TMDB', ${`https://www.themoviedb.org/${type}/${t.tmdb_id}`})`;
      const dk = ({ A: 0, "7": 7, "11": 11, "15": 15 } as Record<string, number>)[out.DK || ""];
      if (t.min_age === null && dk !== undefined) {
        await sql`update v2.titles set min_age=${dk}, age_source=${`Medierådet via TMDB: ${out.DK}`}, updated_at=now() where id=${t.id}`;
        alder++;
      }
      n++;
    }
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${todo.length}, new_items=${n}, message=${`${n} titler fik mærkninger, ${alder} fik dansk alder`} where id=${run.id}`;
    return Response.json({ ok: true, opdateret: n, dansk_alder: alder });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
