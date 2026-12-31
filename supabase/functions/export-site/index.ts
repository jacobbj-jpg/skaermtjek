// export-site: skriver hele kataloget som én offentlig JSON-fil (Storage: site/katalog.json), som web-appen læser.
// v31: katalog-lite.json får de to første skærmbilleder (ss) til det nye kort på forsiden.
// v30: spil med både PEGI og App Store-mærke og en konsol- eller pc-udgave (Minecraft, Among Us!, Fortnite): a = PEGI, aa = App Stores alder.
//      PEGI gælder på konsol og pc, App Stores mærke på iPhone og iPad. Appen viser begge. v2.titles.min_age er fortsat App Stores alder.
// v29: + av (brugernes bedømmelse i App Store: gennemsnit af 5, antal, link, hentet). Kun visning, påvirker ikke dommen.
// v28: som v27 (udgivet fra PR #26 og deployet 17/12, nu også i main).
// v27: tidsgrænse på billed-hashing (5 s pr. billede, 60 s i alt) + tider i sync_runs.
// v25: + katalog-lite.json (uden tunge felter, som kun bruges på titelsiden) og detaljer/<0-f>.json (hele titler delt på første tegn i id),
//      så mobilen ikke henter hele kataloget ved hvert besøg. Korte adresser (sl) gives først til film, serier, apps og spil, derefter kanaler.
// Sikkerhed: skriver ikke, hvis der er færre end 200 titler.
// v24: + tw (Twitch, officiel Helix: url, kan støttes, mærker, udsendelser og timer 30 dage, seneste kategori, sidste stream).
// v23: + nye godt til-mærker i p: dansk_tale, foelelser, kreativt, bevaegelse.
// v22: + af (dr_afsnit: DR's egne afsnit, tekst kan være null = kun titel), ig (IGDB-beskrivelse på engelsk til spil).
// v21: + ib (indhold_berigelse: handling fra Wikipedia, ikke officiel; punkter + forslag til niveau for uhygge/vold).
// v20: + ks (kun i søgning, fx danske klassikere uden dansk tjeneste) – med selvom de ikke har en aktiv platform.
// v19: + ap (App Store: udgiver, advarsler, privatliv, aldersgrænse); app-beskrivelser op til 1200 tegn.
// v18: yb op til 20 punkter à 400 tegn (dybe kanalprofiler).
// v17: + yb (kanal_berigelse: kildemærkede oplysninger om YouTube-kanaler).
// v16: + nm (strengeste enkelte naboland, når det er strengere end alderen).
// v15: + nabolandenes mærkning (nord) når DK siger alle, + billede-fact (img/hero fallback, ik kilde, it ikon-type), yt.kat/sp.
// v14: + yt (YouTube-kanaler: lavet til børn, x af 25 seneste, abonnenter, handle, seneste videotitler).
// v13: + sm (sociale medier: tjenestens egen mindstealder efter vilkår, link, navn).
// v12: pop for apps = antal bedømmelser i App Store (userRatingCount).
// v11: + pop (antal stemmer på TMDB) til sorteringen "Mest kendte".
// v10: + mr (App Stores målalder "Made for Ages"), kb (køb i appen), ak (DR's egne aktuelle lister). Kører også ugentligt mandag.
// v9: alder = den strengeste officielle mærkning (DR eller dansk mærkning via TMDB). Fx er Dragerytterne "alle" hos DR men 7 år i dansk mærkning.
// v7: + lk (kan lejes/købes hos, fra JustWatch via TMDB), u (DR-univers: Ramasjang, Ultra, Minisjang, DRTV).
// v6: kun QA-godkendte titler; + varighed, produktionsland, originalsprog, forsvinder (facts fra v2-felter).
// v5: + slug (sl) til faste titel-adresser; DR-pladsholderbilleder fjernes automatisk
//     (billeder, hvis indhold går igen hos mange titler, er DR's standardbillede).
import postgres from "npm:postgres@3.4.5";
import { createClient } from "npm:@supabase/supabase-js@2";

const size = (u: string | null | undefined, w: number, h: number) => u ? u.replace(/Width=\d+/, `Width=${w}`).replace(/Height=\d+/, `Height=${h}`) : undefined;
const slugify = (s: string) => (s || "").toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa")
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "titel";

// null = billedet findes ikke (fravælges); undefined = ikke tjekket (timeout/netfejl, beholdes).
async function hashOf(url: string): Promise<string | null | undefined> {
  try {
    const r = await fetch(size(url, 32, 32)!, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const b = new Uint8Array(await crypto.subtle.digest("SHA-1", await r.arrayBuffer()));
    return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch { return undefined; }
}

Deno.serve(async () => {
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('export-site') returning id`;
  const tStart = Date.now();
  try {
    const rows = await sql`
      select t.id, t.kind, t.title_da, t.original_title, t.min_age, t.age_source, t.description, t.description_source, t.created_at,
        r.summary, r.watch, r.positives, r.sources,
        e.content as enr, e.sources as enr_src, e.made_by as enr_by,
        (select json_agg(json_build_object('p', p.platform, 'url', p.url) order by (p.platform <> 'drtv'), p.platform) from v2.platform_items p where p.title_id=t.id and p.active) as platforms,
        (select p.raw->'images' from v2.platform_items p where p.title_id=t.id and p.platform='drtv' and p.raw->'images' is not null limit 1) as dr_images,
        (select p.raw->>'icon' from v2.platform_items p where p.title_id=t.id and p.platform='appstore' limit 1) as icon,
        (select p.raw->'screenshots' from v2.platform_items p where p.title_id=t.id and p.platform='appstore' limit 1) as shots,
        (select (p.raw->>'userRatingCount')::bigint from v2.platform_items p where p.title_id=t.id and p.platform='appstore' and p.raw ? 'userRatingCount' limit 1) as app_votes,
        (select jsonb_build_array(p.raw->'averageUserRating', p.raw->'userRatingCount', p.url, p.last_seen) from v2.platform_items p
           where p.title_id=t.id and p.platform='appstore' and p.raw ? 'averageUserRating' order by p.active desc, p.last_seen desc limit 1) as app_score,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='app_fakta' limit 1) as app,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' limit 1) as tmdb,
        (select f.source_url from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' limit 1) as tmdb_url,
        (select string_agg(distinct p.category, ', ') from v2.platform_items p where p.title_id=t.id and p.category is not null) as category,
        (select p.raw->'customFields'->>'ExtraDetails' from v2.platform_items p where p.title_id=t.id and p.platform='drtv' limit 1) as dr_extra,
        (select coalesce(nullif(p.raw->'customFields'->>'PrimaryContentUniverse',''), case when p.raw->'customFields'->>'BrandingChannelDisplayName'='DR Minisjang' then 'Minisjang' end)
           from v2.platform_items p where p.title_id=t.id and p.platform='drtv' order by p.active desc, p.last_seen desc limit 1) as univers,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='varighed' order by (f.source <> 'DR') limit 1) as varighed,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='produktionsland' limit 1) as land,
        (select f.value #>> '{}' from v2.facts f where f.title_id=t.id and f.field='originalsprog' limit 1) as osprog,
        (select f.value #>> '{}' from v2.facts f where f.title_id=t.id and f.field='forsvinder' limit 1) as forsvinder,
        (select array_agg(distinct case p->>'provider_name' when 'Apple TV Store' then 'Apple TV' when 'Amazon Video' then 'Amazon' else p->>'provider_name' end)
           from v2.facts f, jsonb_array_elements(coalesce(f.value->'rent','[]'::jsonb)||coalesce(f.value->'buy','[]'::jsonb)) p
           where f.title_id=t.id and f.field='streaming_dk') as lk,
        (select f.value #>> '{}' from v2.facts f where f.title_id=t.id and f.field='dk_alder' order by f.fetched_at desc limit 1) as dk_alder,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='maalalder' and f.source='App Store-side' limit 1) as maalalder,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='koeb_i_appen' and f.source='App Store-side' limit 1) as koeb,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='dr_aktuel' limit 1) as aktuel,
        (select jsonb_build_array(f.value->'vilkaar_alder', f.source_url, f.value->>'tjeneste') from v2.facts f where f.title_id=t.id and f.field='socialt_medie' limit 1) as sm,
        (select jsonb_build_object('kat', f.value->>'kategori', 'sp', nullif(f.value->>'sprog',''), 'b', f.value->'lavet_til_boern', 'sb', f.value->>'seneste_lavet_til_boern', 'ab', f.value->'abonnenter', 'h', f.value->>'handle', 'rek', f.value->'reklame_i_seneste',
           'sen', (select jsonb_agg(x->>'titel') from (select jsonb_array_elements(f.value->'seneste') x limit 5) q)) from v2.facts f where f.title_id=t.id and f.field='youtube_kanal' limit 1) as yt,
        (select to_jsonb(n) from v2.nordisk_alder(t.id) n where n.alder is not null) as nord,
        (select to_jsonb(m) from v2.nabo_max(t.id) m) as nmax,
        (select f.value->'punkter' from v2.facts f where f.title_id=t.id and f.field='kanal_berigelse' order by f.fetched_at desc limit 1) as kb2,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='privatliv' and f.source='App Store-side' limit 1) as priv,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='billede' order by f.fetched_at desc limit 1) as bil,
        (select array_agg(a.alias) from v2.title_aliases a where a.title_id=t.id) as aliases,
        (select f.value->>'tekst' from v2.facts f where f.title_id=t.id and f.field='kun_soegning' limit 1) as ks,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='indhold_berigelse' order by f.fetched_at desc limit 1) as ib2,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='dr_afsnit' order by f.fetched_at desc limit 1) as af2,
        (select jsonb_build_array(f.value->>'tekst', f.source_url) from v2.facts f where f.title_id=t.id and f.field='beskrivelse' and f.source='IGDB' limit 1) as ig2,
        (select f.value from v2.facts f where f.title_id=t.id and f.field='twitch' order by f.fetched_at desc limit 1) as tw2,
        (select (f.value->>'alder')::int from v2.facts f where f.title_id=t.id and f.field='pegi' and f.source='PEGI' and f.value->>'alder' ~ '^[0-9]+$' order by f.fetched_at desc limit 1) as pegi,
        greatest(t.updated_at, r.created_at, e.created_at) as checked
      from v2.titles t left join v2.ai_ratings r on r.title_id=t.id left join v2.enrichment e on e.title_id=t.id
      where t.status = 'godkendt' order by t.created_at, t.id`;
    const tSql = Date.now() - tStart;
    const live = rows.filter((r: any) => (r.platforms || []).length || r.ks);

    // DR-billeder: find pladsholdere (samme indhold hos mange titler) og spring dem over.
    const urls: string[] = [];
    for (const r of live) for (const k of ["poster", "square", "tile", "wallpaper"]) if (r.dr_images?.[k]) urls.push(r.dr_images[k]);
    // v27: hvert billede max 5 s, og hashing stopper efter 60 s (resten, og billeder der ikke svarer, regnes som gode),
    // så eksporten bliver færdig inden for edge-funktionens grænse på 150 s.
    const h = new Map<string, string | null>();
    const t0 = Date.now();
    for (let i = 0; i < urls.length && Date.now() - t0 < 60000; i += 50) {
      const part = urls.slice(i, i + 50);
      const res = await Promise.all(part.map(hashOf));
      part.forEach((u, j) => { if (res[j] !== undefined) h.set(u, res[j]!); });
    }
    const tHash = Date.now() - t0;
    const count = new Map<string, number>();
    for (const v of h.values()) if (v) count.set(v, (count.get(v) || 0) + 1);
    const good = (u?: string) => !!u && (h.has(u) ? !!h.get(u) && (count.get(h.get(u)!) || 0) < 5 : true);
    const pick = (im: any, order: string[]) => order.map((k) => im?.[k]).find(good);
    const placeholders = [...count.values()].filter((c) => c >= 5).reduce((a, b) => a + b, 0);

    const today = new Date().toISOString().slice(0, 10);
    const used = new Set<string>();
    const lv = (w: any, k: string) => (w?.[k]?.level ?? null);
    const why = (w: any, k: string) => { const g = w?.[k]?.grund; return g && !/^Mærket til alle/.test(g) ? g : null; };
    const K = ["uhygge", "vold", "sprog", "koeb_reklamer", "kontakt_fremmede"];
    // Korte adresser: film, serier, apps og spil før YouTube-kanaler (fx /titel/minecraft/ = spillet, ikke kanalen). Ellers ældste først.
    const slugs = new Map<string, string>();
    for (const r of [...live].sort((x: any, y: any) => Number(x.kind === "kanal") - Number(y.kind === "kanal"))) {
      let sl = slugify(r.title_da); if (used.has(sl)) sl = `${sl}-${r.id.slice(0, 4)}`; used.add(sl); slugs.set(r.id, sl);
    }
    const items = live.map((r: any) => {
      const sl = slugs.get(r.id)!;
      const card = pick(r.dr_images, ["poster", "square", "tile", "wallpaper"]);
      const hero = pick(r.dr_images, ["tile", "wallpaper", "square", "poster"]);
      const dk = /^\d+$/.test(r.dk_alder || "") ? Number(r.dk_alder) : null;
      const strengere = r.kind !== "app" && dk != null && dk > (r.min_age ?? 0);
      // v15: når den danske alder er "alle", bruges nabolandenes mærkning (SE/NO/FI via TMDB, mindst to enige), dog højst 7
      // (svarer til Medierådets "frarådes under 7"). Uden dansk alder overhovedet bruges nabolandenes alder uden loft.
      const base = strengere ? dk : r.min_age;
      const nAlder = r.nord?.alder == null ? null : (base == null && dk == null ? r.nord.alder : Math.min(7, r.nord.alder));
      const nord = (r.kind === "film" || r.kind === "serie") && !(base > 0) && nAlder > 0 ? r.nord : null;
      const beggeMaerker = r.kind === "spil" && r.pegi != null && base != null && /^App Store/.test(r.age_source || "") && r.pegi !== base
        && (r.platforms || []).some((p: any) => ["nintendo", "playstation", "xbox", "pc"].includes(p.p));
      const alder = beggeMaerker ? r.pegi : nord ? nAlder : base;
      const asrc = beggeMaerker ? `PEGI ${r.pegi} · App Store ${base}+` : nord ? `${base == null && dk == null ? "Ingen dansk mærkning" : "Tilladt for alle i DK"}, men nabolandene sætter højere alder: ${nord.tekst} (via TMDB)` : strengere ? `Dansk mærkning via TMDB · DR: ${r.min_age ? r.min_age + "+" : "alle"}` : r.age_source;
      const bil = r.bil && r.bil.url ? r.bil : null;
      return {
        id: r.id.slice(0, 8), sl, k: r.kind, t: r.title_da, o: r.original_title || undefined, a: alder, as: asrc, aa: beggeMaerker ? base : undefined,
        d: (r.description || "").slice(0, r.kind === "app" || r.kind === "spil" ? 1200 : 400), ds: r.description_source, s: r.summary || undefined,
        w: r.watch ? K.map((k) => lv(r.watch, k)) : undefined,
        wg: r.watch ? K.map((k) => why(r.watch, k)) : undefined,
        p: r.positives ? ["laererigt", "roligt_tempo", "faelles", "dansk_tale", "foelelser", "kreativt", "bevaegelse"].filter((k) => r.positives[k]?.ja === true) : [],
        src: r.sources || [], pl: r.platforms || [], y: r.tmdb?.year || undefined, g: r.tmdb?.genres || undefined, c: r.category || undefined,
        vs: r.tmdb?.vote_count >= 20 ? [Math.round(r.tmdb.vote_average * 10) / 10, r.tmdb.vote_count, r.tmdb_url] : undefined,
        // Kendthed til sortering: antal stemmer på TMDB (film/serier) eller bedømmelser i App Store (apps). Ingen vurdering, kun hvor mange der kender titlen.
        pop: r.kind === "app" || r.kind === "spil" ? (Number(r.app_votes) > 0 ? Number(r.app_votes) : undefined) : (r.tmdb?.vote_count > 0 ? r.tmdb.vote_count : undefined),
        // v29: brugernes bedømmelse i App Store (Danmark): [gennemsnit af 5, antal, link, hentet]. Kun visning under "Hvad siger andre?", påvirker ikke dommen.
        av: (r.kind === "app" || r.kind === "spil") && Array.isArray(r.app_score) && r.app_score[0] != null && Number(r.app_score[1]) >= 20
          ? [Math.round(Number(r.app_score[0]) * 10) / 10, Number(r.app_score[1]), r.app_score[2] || null, r.app_score[3] ? String(r.app_score[3]).slice(0, 10) : null] : undefined,
        x: r.dr_extra || undefined,
        img: r.icon || (card ? (card === r.dr_images?.poster ? size(card, 360, 540) : size(card, 540, 540)) : bil?.url),
        hero: r.icon ? undefined : (hero ? size(hero, 960, 540) : (bil?.baggrund || undefined)),
        // v15: billedkilde når billedet ikke er DR's eget (TMDB kræver kreditering); ikon-type for avatarer/ikoner.
        ik: !r.icon && !card && bil ? bil.kilde : undefined,
        it: !r.icon && !card && bil && (bil.type === "avatar" || bil.type === "ikon") ? 1 : undefined,
        ss: r.enr && Array.isArray(r.shots) && r.shots.length ? r.shots.slice(0, 3) : undefined,
        da: r.app ? r.app.sprog_dansk : undefined, pr: r.app ? r.app.pris_tekst : undefined,
        e: r.enr || undefined, es: r.enr ? r.enr_src : undefined,
        vm: r.varighed?.min || undefined, va: r.varighed?.afsnit || undefined,
        ld: Array.isArray(r.land) && r.land.length ? r.land : undefined, ol: r.osprog || undefined,
        fv: r.forsvinder && r.forsvinder >= today ? r.forsvinder : undefined,
        lk: r.lk?.length ? r.lk : undefined,
        u: r.univers || undefined,
        mr: r.maalalder?.til != null ? [r.maalalder.fra ?? 0, r.maalalder.til] : undefined,
        kb: typeof r.koeb === "boolean" ? r.koeb : undefined,
        ak: Array.isArray(r.aktuel) && r.aktuel.length ? r.aktuel.map((a: any) => ({ l: a.liste, u: a.univers, b: a.badge || undefined })) : undefined,
        // v13: sociale medier: tjenestens egen mindstealder (vilkår), link og navn.
        sm: Array.isArray(r.sm) && r.sm[0] != null ? [Number(r.sm[0]), r.sm[1], r.sm[2]] : undefined,
        yt: r.yt || undefined,
        // v19: officielle App Store-oplysninger til app-siden: udgiver, indholdsadvarsler, privatlivsetiketter.
        ap: r.app ? { u: r.app.udgiver || undefined, adv: Array.isArray(r.app.advarsler) && r.app.advarsler.length ? r.app.advarsler : undefined, pv: Array.isArray(r.priv) ? r.priv : undefined, ag: r.app.aldersgraense || undefined } : undefined,
        // v21: handling fra Wikipedia (ikke officiel): p = [emne, tekst, kilde, url, dato], n = forslag til niveau [uhygge, vold].
        ib: Array.isArray(r.ib2?.punkter) && r.ib2.punkter.length ? { p: r.ib2.punkter.filter((x: any) => x?.tekst && x?.kilde).slice(0, 8).map((x: any) => [x.emne || "andet", String(x.tekst).slice(0, 400), x.kilde, x.url || null, x.dato || null]), n: [r.ib2.niveau?.uhygge ?? null, r.ib2.niveau?.vold ?? null] } : undefined,
        // v22: DR's egne afsnitsbeskrivelser: [titel, tekst, nr].
        af: Array.isArray(r.af2) && r.af2.length ? r.af2.filter((x: any) => x?.tekst || x?.titel).slice(0, 8).map((x: any) => [x.titel || null, x.tekst ? String(x.tekst).slice(0, 300) : null, x.nr ?? null]) : undefined,
        ig: Array.isArray(r.ig2) && r.ig2[0] ? [String(r.ig2[0]).slice(0, 1500), r.ig2[1] || null] : undefined,
        tw: r.tw2?.url ? { u: r.tw2.url, k: r.tw2.kan_stoettes ? 1 : 0, m: Array.isArray(r.tw2.maerker) ? r.tw2.maerker : [], n: r.tw2.udsendelser_30d ?? null, h: r.tw2.timer_30d ?? null, c: r.tw2.seneste_kategori || null, s: r.tw2.sidste_stream || null } : undefined,
        // v17: kanal-oplysninger med kilde (officielle fra YouTube og ikke-officielle, fx medieomtale): [emne, tekst, kilde, url, dato, officiel 1/0].
        yb: Array.isArray(r.kb2) && r.kb2.length ? r.kb2.filter((x: any) => x?.tekst && x?.kilde).slice(0, 20).map((x: any) => [x.emne || "andet", String(x.tekst).slice(0, 400), x.kilde, x.url || null, x.dato || null, x.officiel ? 1 : 0]) : undefined,
        // v16: ét enkelt naboland er strengere end alderen (fx Norge 6): appen viser "Se sammen" for de mindste.
        nm: (r.kind === "film" || r.kind === "serie") && r.nmax?.maks > (alder ?? 0) ? [r.nmax.maks, r.nmax.hvem] : undefined,
        ks: r.ks || undefined, al: (r.aliases || []).filter((x: string) => x && x !== r.title_da).slice(0, 6), ch: r.checked, nu: r.created_at,
      };
    });
    if (items.length < 200) throw new Error(`Kun ${items.length} titler - eksport stoppet`);
    const body = JSON.stringify({ updated: new Date().toISOString(), items });
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { error } = await sb.storage.from("site").upload("katalog.json", new Blob([body], { type: "application/json" }), { upsert: true, cacheControl: "600", contentType: "application/json" });
    if (error) throw error;

    // v25: let udgave til forsiden, lister og søgning. Felter, der kun vises på titelsiden, ligger i detaljer/<c>.json.
    const DETAIL = ["ds", "src", "vs", "av", "x", "hero", "ss", "es", "ld", "ol", "lk", "ap", "af", "ig", "tw", "yb", "ch"];
    const lite = items.map((it: any) => {
      const o: any = { ...it, lt: 1 };
      for (const k of DETAIL) delete o[k];
      // d bevares helt: søgning og sæsonhylder (jul, påske, julekalender) læser beskrivelsen.
      if (o.e) {
        const e = o.e;
        o.e = { kort: e.kort, temaer: e.temaer, situationer: e.situationer, app: e.app, tempo: e.tempo,
          opmaerksom: Array.isArray(e.opmaerksom) ? e.opmaerksom.map((n: any) => ({ kategori: n?.kategori, titel: n?.titel, tekst: n?.tekst })) : undefined };
      }
      if (o.ib) o.ib = { n: o.ib.n };
      // v31: de to første skærmbilleder følger med, så kortet på "Kom godt i gang" kan vise et rigtigt billede fra appen.
      if (Array.isArray(it.ss) && it.ss.length) o.ss = it.ss.slice(0, 2);
      if (o.yt) { const { sen, ...yt } = o.yt; o.yt = yt; }
      return o;
    });
    const updated = JSON.parse(body).updated;
    const liteBody = JSON.stringify({ updated, items: lite });
    const up = async (name: string, txt: string) => {
      const { error: err } = await sb.storage.from("site").upload(name, new Blob([txt], { type: "application/json" }), { upsert: true, cacheControl: "600", contentType: "application/json" });
      if (err) throw err;
    };
    const shards = new Map<string, Record<string, any>>();
    for (const it of items) { const c = it.id[0]; if (!shards.has(c)) shards.set(c, {}); shards.get(c)![it.id] = it; }
    // Detaljer skrives før den lette fil, så appen aldrig peger på detaljer, der ikke findes endnu.
    for (const [c, part] of shards) await up(`detaljer/${c}.json`, JSON.stringify({ updated, items: part }));
    await up("katalog-lite.json", liteBody);

    const msg = `${items.length} titler, ${Math.round(body.length / 1024)} KB (let: ${Math.round(liteBody.length / 1024)} KB), ${placeholders} pladsholderbilleder fravalgt (${h.size}/${urls.length} billeder tjekket; sql ${Math.round(tSql / 1000)} s, billeder ${Math.round(tHash / 1000)} s, i alt ${Math.round((Date.now() - tStart) / 1000)} s)`;
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${items.length}, message=${msg} where id=${run.id}`;
    return Response.json({ ok: true, titler: items.length, kb: Math.round(body.length / 1024), let_kb: Math.round(liteBody.length / 1024), pladsholdere: placeholders });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e?.message || e)} where id=${run.id}`;
    return Response.json({ error: String(e?.message || e) }, { status: 500 });
  } finally { await sql.end(); }
});
