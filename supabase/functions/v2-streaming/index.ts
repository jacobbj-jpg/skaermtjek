// v2-streaming: tjekker hver dag, hvor alle TMDB-koblede film og serier kan ses i Danmark (JustWatch via TMDB).
// Den tilføjer nye tjenester, fjerner dem, titlen har forladt, og opdaterer leje/køb (fact streaming_dk). Rører ikke andre facts.
//
// Regler:
// - Abonnement og gratis (flatrate/free/ads) giver tjenesten. Leje/køb giver KUN rene leje-tjenester (SF Anytime, Blockbuster, Rakuten).
//   Kan en titel kun lejes hos Viaplay, Amazon eller Apple, står det i "Kan lejes eller købes hos", ikke som om den er med i abonnementet.
// - En ny leje-tjeneste oprettes kun, hvis titlen ellers ikke findes nogen steder. Findes rækken, holdes den opdateret.
// - En tjeneste fjernes først, når den har manglet i to dage i træk (last_seen), så et enkelt hul i kilden ikke fjerner noget.
// - Mister en godkendt titel sin sidste tjeneste, vises den kun i søgningen (fact kun_soegning). Kommer den tilbage, fjernes mærket igen.
//
// Sikkerhedsstop (status 'stoppet', som drift-vagten sender mail om):
// - Fejler over 10 % af opslagene, eller har over 20 % af titlerne pludselig ingen danske data, skrives intet.
// - Mister én tjeneste over 30 % af sine titler (og mindst 10), fjernes intet fra netop den tjeneste. Tit har kilden bare omdøbt den: ret SUBS.
//   Er tabet ægte, sættes rækkerne til active=false i databasen i hånden.
//
// ?dry=1 viser, hvad der ville ske, uden at skrive.
import postgres from "npm:postgres@3.4.5";
import { beregn, type Item, type Titel } from "./regler.ts";

const KEY = Deno.env.get("TMDB_API_KEY") || "";
const SAMTIDIGE = 10;

// Returnerer de danske data, {} hvis titlen ikke findes hos nogen i Danmark, eller null ved fejl.
async function hentDK(type: string, id: number): Promise<any | null> {
  const u = new URL(`https://api.themoviedb.org/3/${type}/${id}/watch/providers`);
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY.length > 40) headers.Authorization = `Bearer ${KEY}`; else u.searchParams.set("api_key", KEY);
  for (let forsoeg = 0; forsoeg < 3; forsoeg++) {
    try {
      const r = await fetch(u, { headers, signal: AbortSignal.timeout(8000) });
      if (r.ok) { const d = await r.json(); return d?.results ? d.results.DK || {} : null; }
      if (r.status !== 429 && r.status < 500) return null;
    } catch { /* prøv igen */ }
    await new Promise((res) => setTimeout(res, 1000 * (forsoeg + 1)));
  }
  return null;
}

Deno.serve(async (req) => {
  if (!KEY) return Response.json({ error: "TMDB_API_KEY mangler" }, { status: 400 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = dry ? [{ id: null }] : await sql`insert into v2.sync_runs(job) values ('streaming') returning id`;
  const slut = async (status: string, set: number, nye: number, vaek: number, msg: string) => {
    if (run.id) await sql`update v2.sync_runs set finished_at=now(), status=${status}, items_seen=${set}, new_items=${nye}, gone_items=${vaek}, message=${msg} where id=${run.id}`;
  };
  try {
    const titler = await sql`select t.id, t.title_da as navn, t.tmdb_type as type, t.tmdb_id as tmdb,
        exists (select 1 from v2.platform_items p where p.title_id=t.id and p.active and p.external_id not like 'tmdb:%') as andet,
        coalesce((select f.value - 'link' <> '{}'::jsonb from v2.facts f where f.title_id=t.id and f.field='streaming_dk' limit 1), false) as havde
      from v2.titles t where t.tmdb_match='godkendt' and t.tmdb_id is not null and t.status <> 'skjult' order by t.id` as unknown as Titel[];
    const items = await sql`select platform, external_id as ext, last_seen::text as set from v2.platform_items where active and external_id like 'tmdb:%'` as unknown as Item[];

    const svar = new Map<string, any>();
    let fejl = 0, naeste = 0;
    await Promise.all(Array.from({ length: SAMTIDIGE }, async () => {
      while (naeste < titler.length) {
        const t = titler[naeste++];
        const dk = await hentDK(t.type, t.tmdb);
        if (dk) svar.set(t.id, dk); else fejl++;
      }
    }));

    const [{ idag }] = await sql`select current_date::text as idag`;
    const p = beregn(titler, items, svar, idag);
    const navne = (l: { platform: string; navn: string }[]) => l.map((x) => `${x.navn} (${x.platform})`);

    if (p.stop) {
      await slut("stoppet", svar.size, 0, 0, `${p.stop} Intet er ændret.`);
      return Response.json({ stoppet: true, besked: p.stop, fejl });
    }
    if (dry) return Response.json({ dry, titler: titler.length, fejl, nye: navne(p.nye), vaek: navne(p.vaek), venter: navne(p.venter), holdt: p.holdt });

    let kunSoeg = 0, tilbage = 0;
    await sql.begin(async (tx: any) => {
      const f = tx.json(p.facts);
      await tx`update v2.facts f set value=x.value, source_url=coalesce(x.url, f.source_url), fetched_at=now()
        from jsonb_to_recordset(${f}) x(title_id uuid, value jsonb, url text) where f.title_id=x.title_id and f.field='streaming_dk'`;
      await tx`insert into v2.facts(title_id, field, value, source, source_url)
        select x.title_id, 'streaming_dk', x.value, 'JustWatch via TMDB', x.url from jsonb_to_recordset(${f}) x(title_id uuid, value jsonb, url text)
        where not exists (select 1 from v2.facts f where f.title_id=x.title_id and f.field='streaming_dk')`;
      await tx`insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
        select platform, ext, title_id, navn, type, url, raw from jsonb_to_recordset(${tx.json(p.findes)})
          x(platform text, ext text, title_id uuid, navn text, type text, url text, raw jsonb)
        on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id, url=coalesce(excluded.url, v2.platform_items.url)`;
      await tx`update v2.platform_items p set active=false from jsonb_to_recordset(${tx.json(p.vaek)}) x(platform text, ext text)
        where p.platform=x.platform and p.external_id=x.ext`;

      // Titler, der lige er tjekket og ikke har en eneste tjeneste: vis dem kun i søgningen. Kandidater kun, hvis de kan lejes
      // (hos Viaplay, Amazon eller Apple), så de kan godkendes.
      const ids = tx.json([...svar.keys()]);
      const lej = tx`exists (select 1 from v2.facts s where s.title_id=t.id and s.field='streaming_dk' and (s.value ? 'rent' or s.value ? 'buy'))`;
      const aktiv = tx`exists (select 1 from v2.platform_items p where p.title_id=t.id and p.active)`;
      const vaerdi = tx`case when ${lej} then '{"grund":"kun_leje","tekst":"Kan kun lejes eller købes lige nu"}'::jsonb
        else '{"grund":"ingen_dansk_tjeneste","tekst":"Ikke på en dansk tjeneste lige nu"}'::jsonb end`;
      const ind = await tx`insert into v2.facts(title_id, field, value, source, source_url)
        select t.id, 'kun_soegning', ${vaerdi}, 'JustWatch via TMDB', 'https://www.themoviedb.org/'||t.tmdb_type||'/'||t.tmdb_id
        from v2.titles t where t.id in (select e::uuid from jsonb_array_elements_text(${ids}) e) and not ${aktiv}
          and (t.status='godkendt' or (t.status='kandidat' and t.min_age is not null and ${lej}))
          and not exists (select 1 from v2.facts k where k.title_id=t.id and k.field='kun_soegning') returning 1`;
      kunSoeg = ind.length;
      // Titler uden alder bliver i søgningen, også når de får en tjeneste: uden mærkning må de ikke komme med i udvalget.
      const ud = await tx`delete from v2.facts k using v2.titles t where t.id=k.title_id and k.field='kun_soegning'
        and k.value->>'grund' in ('ingen_dansk_tjeneste','kun_leje','ingen_alder') and t.min_age is not null and ${aktiv} returning 1`;
      tilbage = ud.length;
      await tx`update v2.facts k set value='{"grund":"ingen_alder","tekst":"Ingen dansk aldersmærkning"}'::jsonb, fetched_at=now() from v2.titles t
        where t.id=k.title_id and k.field='kun_soegning' and k.value->>'grund' in ('ingen_dansk_tjeneste','kun_leje') and t.min_age is null and ${aktiv}`;
      await tx`update v2.facts k set value=${vaerdi}, fetched_at=now() from v2.titles t
        where t.id=k.title_id and k.field='kun_soegning' and k.value->>'grund' in ('ingen_dansk_tjeneste','kun_leje','ingen_alder') and not ${aktiv}
          and k.value is distinct from ${vaerdi}`;
    });

    const kort = (l: string[]) => l.slice(0, 15).join(", ") + (l.length > 15 ? " m.fl." : "");
    const msg = [
      p.holdt.length ? `Holdt tilbage: ${p.holdt.map((h) => `${h.platform} ville miste ${h.vaek} af ${h.foer}`).join(", ")}. Er tjenesten omdøbt hos TMDB?` : "",
      `${svar.size} titler tjekket, ${fejl} fejl. ${p.nye.length} nye, ${p.vaek.length} fjernet, ${p.venter.length} mangler første dag, ${kunSoeg} nu kun i søgning, ${tilbage} tilbage i udvalget.`,
      p.nye.length ? `Nye: ${kort(navne(p.nye))}.` : "", p.vaek.length ? `Fjernet: ${kort(navne(p.vaek))}.` : "",
    ].filter(Boolean).join(" ");
    await slut(p.holdt.length ? "stoppet" : "ok", svar.size, p.nye.length, p.vaek.length, msg);
    return Response.json({ ok: true, besked: msg });
  } catch (e) {
    await slut("fejl", 0, 0, 0, String((e as Error)?.message || e));
    return Response.json({ error: String((e as Error)?.message || e) }, { status: 500 });
  } finally { await sql.end(); }
});
