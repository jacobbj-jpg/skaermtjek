// v2-dr-afsnit: DR's egne afsnitsbeskrivelser (officiel tekst) for DR-serier.
// Nyeste sæson, op til 5 afsnit (først tilgængelige). Medvirkende-linjer ("Bella: Navn."), "Udløber: …",
// seriens faste beskrivelse og afklippede sætninger fjernes. Afsnit, der kun er titler ("A + B"), får tekst null.
// Har DR ingen afsnitstekster, gemmes op til 8 afsnitstitler (tekst null), så man kan se, hvad afsnittene handler om.
// Gemmes som fact 'dr_afsnit' value [{titel, tekst, nr, saeson}], source 'DR', source_url = serien på DR TV.
// ?max=N serier pr. kørsel (standard 60). ?alle=1 opdaterer alle. ?tomme=1 kun serier uden afsnitstekst.
import postgres from "npm:postgres@3.4.5";

const API = "https://api.drtv-platform.dr.dk/api";
const Q = "device=web_browser&ff=idp%2Cldp%2Crpt&geoLocation=dk&isDeviceAbroad=false&lang=da&segments=drtv%2Coptedout&sub=Anonymous2";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function item(id: string) {
  const r = await fetch(`${API}/items/${id}?expand=all&${Q}`, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`DR ${r.status} ${id}`);
  return await r.json();
}

function grund(t: string | null | undefined): string {
  if (!t) return "";
  let s = t.replace(/\r/g, "");
  s = s.split("\n").filter((l) => !/^[A-ZÆØÅa-zæøå .'´-]{1,40}:\s/.test(l.trim()) && !/^(udløber|sendt|produceret|tekstet)/i.test(l.trim())).join(" ");
  return s.replace(/\s*Udløber:.*$/i, "").replace(/\s+/g, " ").trim();
}

function rens(t: string | null | undefined, serie: string[]): string {
  let s = grund(t);
  for (const x of serie) if (x && x.length > 30) s = s.replace(x, "").trim();
  s = s.replace(/\s+/g, " ").trim();
  if (s.length >= 200 && !/[.!?…"”)]$/.test(s)) { const i = Math.max(s.lastIndexOf(". "), s.lastIndexOf("! "), s.lastIndexOf("? ")); s = i > 40 ? s.slice(0, i + 1) : ""; }
  if (/^ingen beskrivelse/i.test(s)) return "";
  if (/^[^.!?]{0,90}\+[^.!?]{0,90}[.!]?$/.test(s)) return "";
  return s.length >= 40 ? s : "";
}

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const max = Math.min(+(q.get("max") || 60), 200);
  const alle = q.get("alle") === "1";
  const tomme = q.get("tomme") === "1";
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('dr-afsnit') returning id`;
  const n = { serier: 0, med: 0, kun_titler: 0, uden: 0, fejl: 0 };
  try {
    const rows = await sql`select distinct on (t.id) t.id, p.external_id, p.url,
        coalesce((select (f.value->>'vote_count')::int from v2.facts f where f.title_id=t.id and f.field='tmdb_detaljer' limit 1), 0) vc
      from v2.titles t join v2.platform_items p on p.title_id=t.id and p.platform='drtv' and p.active and p.item_type='show'
      where t.kind='serie' and t.status<>'skjult'
        and (${alle}
          or (${tomme} and exists (select 1 from v2.facts f where f.title_id=t.id and f.field='dr_afsnit' and f.value='[]'::jsonb))
          or (not ${tomme} and not exists (select 1 from v2.facts f where f.title_id=t.id and f.field='dr_afsnit')))
      order by t.id, p.last_seen desc`;
    rows.sort((a: any, b: any) => b.vc - a.vc);
    for (const r of rows.slice(0, max)) {
      n.serier++;
      try {
        const show = await item(r.external_id);
        const serie = [grund(show.description), grund(show.shortDescription)];
        const seasons = (show.seasons?.items || []).slice().sort((a: any, b: any) => (+b.seasonNumber || 0) - (+a.seasonNumber || 0));
        let afsnit: any[] = [];
        let titler: any[] = [];
        for (const s of seasons.slice(0, 3)) {
          const se = await item(s.id);
          serie.push(grund(se.description), grund(se.shortDescription));
          const eps = (se.episodes?.items || []).slice().sort((a: any, b: any) => (+a.episodeNumber || 0) - (+b.episodeNumber || 0));
          const tilg = eps.filter((e: any) => (e.offers || []).some((o: any) => o.availability === "Available"));
          const alleAfs = (tilg.length ? tilg : eps).map((e: any) => ({
            titel: String(e.title || "").replace(new RegExp(`^${esc(show.title || "")}\\s*[:–-]\\s*`), "").trim() || null,
            tekst: rens(e.description || e.shortDescription, serie) || null, nr: +e.episodeNumber || null, saeson: +s.seasonNumber || null,
          }));
          if (!titler.length) titler = alleAfs.filter((a: any) => a.titel && a.titel !== show.title && !/^(afsnit|episode)\s*\d+$/i.test(a.titel)).slice(0, 8);
          const valg = alleAfs.filter((a: any) => a.tekst);
          const unik = valg.filter((a: any, i: number) => valg.findIndex((b: any) => b.tekst === a.tekst) === i);
          if (unik.length > afsnit.length) afsnit = unik.slice(0, 5);
          if (afsnit.length >= 3) break;
          await new Promise((x) => setTimeout(x, 150));
        }
        const v = afsnit.length ? afsnit : titler;
        await sql`delete from v2.facts where title_id=${r.id} and field='dr_afsnit'`;
        await sql`insert into v2.facts(title_id, field, value, source, source_url) values (${r.id}, 'dr_afsnit', ${sql.json(v)}, 'DR', ${r.url})`;
        if (afsnit.length) n.med++; else if (titler.length) n.kun_titler++; else n.uden++;
      } catch (_e) { n.fejl++; }
      await new Promise((x) => setTimeout(x, 150));
    }
    await sql`update v2.sync_runs set finished_at=now(), status=${n.fejl ? "delvis" : "ok"}, items_seen=${n.serier}, new_items=${n.med + n.kun_titler},
      message=${`${n.serier} DR-serier: ${n.med} med afsnitstekster, ${n.kun_titler} kun afsnitstitler, ${n.uden} uden, ${n.fejl} fejl`} where id=${run.id}`;
    return Response.json({ ok: true, ...n });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
