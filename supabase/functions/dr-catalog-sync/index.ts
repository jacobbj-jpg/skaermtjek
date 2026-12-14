// dr-catalog-sync: henter DR Ramasjangs og DR Ultras A-Å-kataloger og opdaterer v2-tabellerne.
// Fakta (titel, beskrivelse, aldersmærkning) kommer fra DR. Intet genereres af AI.
// Sikkerhed: stopper uden ændringer, hvis kataloget ser forkert ud.
// v5 (14. dec. 2026): beskrivelser renses med v2.clean_dr_description ("Udløber: ...", "Ingen beskrivelse",
//     tekst klippet ved 255 tegn), og DR-beskrivelser på eksisterende titler holdes opdateret.
// v6 (14. dec. 2026): DR Ultras A-Å (/ultra_a-aa, lister "Ultra | ...") hentes også, så ældre børn (8-12) får et udvalg.
// v7 (14. dec. 2026): ?aktuelt=1 læser DR's redaktionelle lister på forsiderne for Ramasjang, Minisjang og Ultra
//     (hero, "Senest tilføjet", "Nye og populære", sæsonlister som jul) og gemmer facts field='dr_aktuel'
//     value=[{liste, univers, badge, set}] for titler, vi kender. Erstatter hele feltet ved hver kørsel (egen ugentlig cron).
import postgres from "npm:postgres@3.4.5";

const API = "https://api.drtv-platform.dr.dk/api";
const Q = "device=web_browser&ff=idp%2Cldp%2Crpt&geoLocation=dk&isDeviceAbroad=false&lang=da&segments=drtv%2Coptedout&sub=Anonymous2";
const CATALOGS = [
  { path: "/ramasjang_a-aa", prefix: "Ramasjang |" },
  { path: "/ultra_a-aa", prefix: "Ultra |" },
];
const FRONTS = [
  { path: "/ramasjang", univers: "Ramasjang" },
  { path: "/minisjang", univers: "Minisjang" },
  { path: "/ultra", univers: "Ultra" },
];
const AKTUEL = /(hero|senest|nye|nyt|populær|jul|aktuel|sæson)/i;
const IKKE_AKTUEL = /(lige nu|alle figurer|kategorier|text links)/i;
const MIN_ITEMS = 200;      // faerre titler end dette = noget er galt
const MAX_GONE_SHARE = 0.2; // flere end 20 % forsvundet = noget er galt

const AGE: Record<string, number> = { "MRAM-ALL": 0, "MRAM-07": 7, "MRAM-11": 11, "MRAM-15": 15 };

async function getJson(url: string) {
  const r = await fetch(url, { headers: { "accept": "application/json" } });
  if (!r.ok) throw new Error(`${r.status} fra ${url}`);
  return await r.json();
}

async function fetchCatalog() {
  const items = new Map<string, any>();
  let listCount = 0;
  for (const c of CATALOGS) {
    const page = await getJson(`${API}/page?path=${c.path}&list_page_size=1&${Q}`);
    const listIds: string[] = (page.entries || [])
      .map((e: any) => e.list)
      .filter((l: any) => l && typeof l.title === "string" && l.title.startsWith(c.prefix))
      .map((l: any) => l.id);
    listCount += listIds.length;
    for (const id of listIds) {
      const l = await getJson(`${API}/lists/${id}?page_size=200&${Q}`);
      for (const it of l.items || []) items.set(it.id, it);
    }
  }
  return { listCount, items: [...items.values()] };
}

async function aktuelt(sql: any) {
  const hits = new Map<string, any[]>(); // DR item-id -> lister
  const today = new Date().toISOString().slice(0, 10);
  let lists = 0;
  for (const f of FRONTS) {
    const page = await getJson(`${API}/page?path=${f.path}&list_page_size=1&${Q}`);
    for (const e of page.entries || []) {
      const l = e.list;
      if (!l?.id || typeof l.title !== "string" || !AKTUEL.test(l.title) || IKKE_AKTUEL.test(l.title)) continue;
      const full = await getJson(`${API}/lists/${l.id}?page_size=60&${Q}`);
      lists++;
      for (const it of full.items || []) {
        // Afsnit/sæsoner peger på deres serie via showId; ellers bruges selve id'et.
        for (const id of [it.id, it.showId].filter(Boolean)) {
          const arr = hits.get(id) || [];
          if (!arr.some((x) => x.liste === l.title)) arr.push({ liste: l.title, univers: f.univers, badge: it.badge || it.customFields?.Badge || null, set: today });
          hits.set(id, arr);
        }
      }
    }
  }
  const ids = [...hits.keys()];
  if (!ids.length) return { lists, titler: 0 };
  const known = await sql`select distinct on (title_id) title_id, external_id, url from v2.platform_items where platform='drtv' and title_id is not null and external_id in ${sql(ids)}`;
  const per = new Map<string, any>();
  for (const k of known) per.set(k.title_id, { url: k.url, v: [...(per.get(k.title_id)?.v || []), ...hits.get(k.external_id)!] });
  await sql.begin(async (tx: any) => {
    await tx`delete from v2.facts where field='dr_aktuel'`;
    for (const [tid, x] of per) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${tid}, 'dr_aktuel', ${tx.json(x.v)}, 'DR', ${x.url})`;
  });
  return { lists, titler: per.size };
}

Deno.serve(async (req) => {
  const dryRun = new URL(req.url).searchParams.get("dry") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  if (new URL(req.url).searchParams.get("aktuelt") === "1") {
    const [r] = await sql`insert into v2.sync_runs(job) values ('dr-aktuelt') returning id`;
    try {
      const a = await aktuelt(sql);
      await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${a.titler}, message=${`${a.lists} lister, ${a.titler} titler aktuelle`} where id=${r.id}`;
      return Response.json({ ok: true, ...a });
    } catch (e) {
      await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${r.id}`;
      return Response.json({ error: String(e) }, { status: 500 });
    } finally { await sql.end(); }
  }
  const [run] = await sql`insert into v2.sync_runs(job) values ('dr-catalog') returning id`;
  try {
    const { listCount, items } = await fetchCatalog();
    const prev = await sql`select external_id from v2.platform_items where platform='drtv' and active`;
    const prevIds = new Set(prev.map((r: any) => r.external_id));
    const seenIds = new Set(items.map((i: any) => i.id));
    const newItems = items.filter((i: any) => !prevIds.has(i.id));
    const gone = [...prevIds].filter((id) => !seenIds.has(id));

    let stop = "";
    if (items.length < MIN_ITEMS) stop = `Kun ${items.length} titler fundet (${listCount} lister). Forventet mindst ${MIN_ITEMS}.`;
    else if (prevIds.size > 0 && gone.length / prevIds.size > MAX_GONE_SHARE) stop = `${gone.length} af ${prevIds.size} titler er forsvundet (over 20 %).`;

    if (stop || dryRun) {
      await sql`update v2.sync_runs set finished_at=now(), status=${stop ? "stoppet" : "ok"}, items_seen=${items.length}, new_items=${newItems.length}, gone_items=${gone.length}, message=${stop || "Prøvekørsel uden ændringer"} where id=${run.id}`;
      return Response.json({ stopped: !!stop, dryRun, message: stop, seen: items.length, new: newItems.length, gone: gone.length });
    }

    let cleaned = 0;
    await sql.begin(async (tx: any) => {
      for (const it of items) {
        const cf = it.customFields || {};
        const url = `https://www.dr.dk/drtv${it.path || ""}`;
        await tx`insert into v2.platform_items(platform, external_id, raw_title, item_type, category, url, rating_code, description, raw)
          values ('drtv', ${it.id}, ${it.title}, ${it.type}, ${cf.DisplayCategory || null}, ${url}, ${cf.ClassificationRating || null}, ${it.shortDescription || null}, ${tx.json(it)})
          on conflict (platform, external_id) do update set raw_title=excluded.raw_title, item_type=excluded.item_type, category=excluded.category,
            url=excluded.url, rating_code=excluded.rating_code, description=excluded.description, raw=excluded.raw, last_seen=current_date, active=true`;
      }
      if (gone.length) await tx`update v2.platform_items set active=false where platform='drtv' and external_id in ${tx(gone)}`;

      // Nye DR-titler uden kobling bliver kandidater i v2.titles med DR som kilde.
      const unlinked = await tx`select *, v2.clean_dr_description(description) as clean from v2.platform_items where platform='drtv' and title_id is null`;
      for (const p of unlinked) {
        const kind = p.item_type === "show" ? "serie" : "film";
        const existing = await tx`select t.id from v2.titles t left join v2.title_aliases a on a.title_id=t.id
          where t.kind=${kind} and (lower(t.title_da)=lower(${p.raw_title}) or lower(a.alias)=lower(${p.raw_title})) limit 1`;
        let titleId = existing[0]?.id;
        if (!titleId) {
          const age = p.rating_code && p.rating_code in AGE ? AGE[p.rating_code] : null;
          const [t] = await tx`insert into v2.titles(kind, title_da, min_age, age_source, description, description_source)
            values (${kind}, ${p.raw_title}, ${age}, ${age === null ? null : `DR: ${p.rating_code}`}, ${p.clean}, ${p.clean ? "DR" : null}) returning id`;
          titleId = t.id;
          await tx`insert into v2.title_aliases(title_id, alias, lang, source) values (${titleId}, ${p.raw_title}, 'da', 'DR') on conflict do nothing`;
          if (p.clean) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${titleId}, 'beskrivelse', ${tx.json(p.clean)}, 'DR', ${p.url})`;
          if (age !== null) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${titleId}, 'min_age', ${tx.json({ age, code: p.rating_code })}, 'DR', ${p.url})`;
        }
        await tx`update v2.platform_items set title_id=${titleId} where platform='drtv' and external_id=${p.external_id}`;
      }

      // Hold DR-beskrivelser på eksisterende titler opdateret (renset). Rører ikke titler med anden kilde.
      const upd = await tx`with x as (
          select distinct on (t.id) t.id, v2.clean_dr_description(p.description) c
          from v2.titles t join v2.platform_items p on p.title_id=t.id and p.platform='drtv' and p.active
          where (t.description_source='DR' or t.description_source is null) order by t.id, p.last_seen desc)
        , u as (update v2.titles t set description=x.c, description_source=case when x.c is null then null else 'DR' end, updated_at=now()
          from x where t.id=x.id and t.description is distinct from x.c returning t.id)
        , f as (update v2.facts f set value=to_jsonb(x.c), fetched_at=now() from x
          where f.title_id=x.id and f.field='beskrivelse' and f.source='DR' and f.value is distinct from to_jsonb(x.c) returning f.id)
        select (select count(*) from u)::int as n`;
      cleaned = upd[0]?.n || 0;
    });

    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${items.length}, new_items=${newItems.length}, gone_items=${gone.length}, message=${`${listCount} lister, ${cleaned} beskrivelser opdateret`} where id=${run.id}`;
    return Response.json({ ok: true, seen: items.length, new: newItems.length, gone: gone.length, beskrivelser: cleaned });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally {
    await sql.end();
  }
});
