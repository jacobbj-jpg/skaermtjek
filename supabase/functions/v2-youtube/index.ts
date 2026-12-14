// v2-youtube: YouTube-kanaler, som danske børn ser, med officielle data fra YouTube Data API v3.
// Kanaler hentes fra v2.daekningsliste (kind='kanal'; soeg = @handle eller kanalnavn).
// For hver kanal: beskrivelse, land, abonnenter, emner, YouTubes "lavet til børn"-mærke for kanalen og for de seneste 25 videoer,
// samt titlerne på de seneste videoer (så en forælder kan se, hvad kanalen laver lige nu). Ingen vurdering her: kun kildedata.
// Alder: lavet til børn → 0 (YouTube Kids-egnet ifølge YouTube); ellers 13 (YouTubes vilkår; yngre kun via forældrestyret konto).
// Kategori ud fra YouTubes egne emner (topicCategories) og "lavet til børn": småbørn, leg og legetøj, gaming, sport og udfordringer, underholdning.
// ?opdag=1 finder først flere danske kanaler via YouTube-søgning (land DK, mindst 50.000 abonnenter) og føjer dem til listen.
// Nøglen ligger i vault som 'skaermtjek_youtube_api_key'. ?max=N begrænser antal kanaler pr. kørsel (standard 40; ældst opdaterede først).
import postgres from "npm:postgres@3.4.5";

const API = "https://www.googleapis.com/youtube/v3";
const SOEG = ["dansk roblox", "minecraft dansk", "fortnite dansk", "dansk gaming", "danske youtubere", "børnesange på dansk",
  "dansk tegnefilm for børn", "legetøj dansk", "dansk vlog familie", "dansk fodbold udfordring", "dansk challenge", "dansk tiktok youtuber"];

function kategori(emner: string[], forKids: boolean) {
  const has = (re: RegExp) => emner.filter((e) => re.test(e)).length;
  if (forKids && has(/Music|Television program|Film/)) return "Småbørn: sange, tegnefilm og læring";
  if (forKids) return "Leg og legetøj";
  if (has(/video game|Video game culture/i) >= 2) return "Gaming";
  if (has(/Sport|Boxing|football/i)) return "Sport og udfordringer";
  if (has(/Television program|Film/) && has(/Humour|Television program/)) return "Tv og humor";
  return "Underholdning og vlogs";
}

const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9æøå]+/g, "");

// Fakta om kanalens seneste (op til 50) videoer, direkte fra YouTube: længde, hyppighed, reklame/køb, livestream og kommentarer.
const sek = (d: string) => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || "") || []; return (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)); };
function autoPunkter(vids: any[], url: string) {
  const n = vids.length;
  if (!n) return [];
  const dato = new Date().toISOString().slice(0, 10);
  const kilde = `YouTube (kanalens ${n} seneste videoer)`, link = url + "/videos";
  const p = (emne: string, tekst: string) => ({ emne, tekst, kilde, url: link, dato, officiel: true, auto: true });
  const korte = vids.filter((v: any) => sek(v.contentDetails?.duration) <= 180);
  const lange = vids.filter((v: any) => sek(v.contentDetails?.duration) > 180).map((v: any) => sek(v.contentDetails.duration)).sort((a, b) => a - b);
  const median = lange.length ? Math.round(lange[Math.floor(lange.length / 2)] / 60) : null;
  const md = Date.now() - 30 * 864e5;
  const sidsteMd = vids.filter((v: any) => Date.parse(v.snippet?.publishedAt || "") >= md).length;
  const live = vids.filter((v: any) => v.liveStreamingDetails).length;
  // Betalt reklame: YouTubes eget mærke for betalt produktplacering, eller reklame/sponsor nævnt i titlen.
  const reklame = vids.filter((v: any) => v.paidProductPlacementDetails?.hasPaidProductPlacement || /#reklame|reklame for|#annonce|#ad\b|sponsor|i samarbejde med|betalt partnerskab/i.test(v.snippet?.title || "")).length;
  // Links i beskrivelsen, som kanalen selv mærker som reklame (fx egen merchandise eller betalte shows).
  const reklameLinks = vids.filter((v: any) => /reklame|annonce|sponsor|affiliate|i samarbejde med/i.test(v.snippet?.description || "")).length;
  const merch = vids.filter((v: any) => /merch|webshop|butik|\bshop\b|store\./i.test(v.snippet?.description || "")).length;
  const donation = vids.filter((v: any) => /patreon|donat|super ?thanks|streamlabs|mobilepay|bliv medlem|kanalmedlem|\/join\b/i.test(v.snippet?.description || "")).length;
  const kommentarer = vids.filter((v: any) => v.statistics && "commentCount" in v.statistics).length;
  const ud: any[] = [];
  ud.push(p("indhold", `${sidsteMd} nye videoer den seneste måned.${median ? ` Almindelige videoer varer typisk ${median} min.` : ""} ${korte.length} af ${n} er korte klip under 3 min.`.trim()));
  const kr = [`${reklame} af ${n} har betalt reklame eller sponsorat (YouTubes mærke eller nævnt i titlen)`];
  if (reklameLinks) kr.push(`${reklameLinks} har links i beskrivelsen mærket som reklame`);
  if (merch) kr.push(`${merch} linker til merchandise eller en butik`);
  if (donation) kr.push(`${donation} beder om medlemskab eller donationer`);
  ud.push(p("koeb_reklame", kr.join(", ") + "."));
  ud.push(p("livechat", `Kommentarer er slået til på ${kommentarer} af ${n} videoer. ${live ? `${live} af ${n} er livestreams med livechat.` : "Ingen livestreams blandt dem."}`));
  return ud;
}

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const max = Math.min(+(q.get("max") || 40), 200);
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = await sql`insert into v2.sync_runs(job) values ('youtube') returning id`;
  try {
    const [{ k }] = await sql`select decrypted_secret k from vault.decrypted_secrets where name='skaermtjek_youtube_api_key'`;
    const yt = async (path: string, p: Record<string, string>) => {
      const u = new URL(`${API}/${path}`);
      for (const [a, b] of Object.entries(p)) u.searchParams.set(a, b);
      u.searchParams.set("key", k);
      const r = await fetch(u);
      if (!r.ok) throw new Error(`YouTube ${r.status} ${path}: ${(await r.text()).slice(0, 200)}`);
      return await r.json();
    };
    if (q.get("opdag") === "1") {
      const known = new Set((await sql`select lower(unnest(soeg)) s from v2.daekningsliste where kind='kanal' union select lower(youtube_id) from v2.titles where youtube_id is not null`).map((r: any) => r.s));
      const ids = new Set<string>();
      for (const term of SOEG) {
        const r = await yt("search", { part: "snippet", type: "channel", q: term, maxResults: "25", regionCode: "DK", relevanceLanguage: "da" });
        for (const h of r.items || []) if (!known.has(h.snippet.channelId.toLowerCase())) ids.add(h.snippet.channelId);
      }
      const all = [...ids];
      for (let i = 0; i < all.length; i += 50) {
        const r = await yt("channels", { part: "snippet,statistics", id: all.slice(i, i + 50).join(",") });
        for (const c of r.items || []) {
          const handle = c.snippet.customUrl;
          if (c.snippet.country !== "DK" || +(c.statistics?.subscriberCount || 0) < 50000 || !handle || known.has(handle.toLowerCase())) continue;
          await sql`insert into v2.daekningsliste(navn, kind, gruppe, soeg) select ${c.snippet.title}, 'kanal', 'Kanaler dansk (fundet via YouTube)', ${[handle]}::text[]
            where not exists (select 1 from v2.daekningsliste where kind='kanal' and lower(navn)=lower(${c.snippet.title}))`;
          known.add(handle.toLowerCase());
        }
      }
    }
    // Ældst opdaterede (eller aldrig hentede) kanaler først, så flere kørsler tilsammen dækker hele listen.
    const list = await sql`select l.navn, l.soeg, l.gruppe from v2.daekningsliste l
      left join lateral (select max(f.fetched_at) t from v2.title_aliases a join v2.facts f on f.title_id=a.title_id and f.field='youtube_kanal'
        where lower(a.alias)=lower(l.navn)) x on true
      where l.kind='kanal' order by x.t nulls first, l.navn limit ${max}`;
    // (Med ?opdag=1 bliver de nye kanaler hentet i samme kørsel.)
    const done: string[] = [], missing: string[] = [];
    for (const l of list) {
      let ch: any = null;
      for (const s of l.soeg) {
        if (s.startsWith("@")) ch = (await yt("channels", { part: "snippet,status,statistics,topicDetails,contentDetails,brandingSettings", forHandle: s })).items?.[0];
        else {
          const hit = (await yt("search", { part: "snippet", type: "channel", q: s, maxResults: "5", regionCode: "DK" })).items
            ?.find((h: any) => norm(h.snippet.channelTitle) === norm(s));
          if (hit) ch = (await yt("channels", { part: "snippet,status,statistics,topicDetails,contentDetails,brandingSettings", id: hit.snippet.channelId })).items?.[0];
        }
        if (ch) break;
      }
      // Små kanaler med samme navn (fx en fan-kanal) er ikke den kendte kanal.
      if (!ch || +(ch.statistics?.subscriberCount || 0) < 10000) { missing.push(l.navn); continue; }
      const up = ch.contentDetails?.relatedPlaylists?.uploads;
      // Nogle kanaler (fx kun Shorts eller skjulte uploads) har ingen offentlig upload-liste: så er der bare ingen seneste videoer.
      const items = up ? ((await yt("playlistItems", { part: "contentDetails,snippet", maxResults: "50", playlistId: up }).catch(() => ({}))).items || []) : [];
      const ids = items.map((i: any) => i.contentDetails.videoId).filter(Boolean);
      const vids = ids.length ? (await yt("videos", { part: "status,snippet,contentDetails,statistics,liveStreamingDetails,paidProductPlacementDetails", id: ids.join(",") })).items || [] : [];
      const nye = vids.slice(0, 25);
      const kids = nye.filter((v: any) => v.status?.madeForKids).length;
      const seneste = nye.map((v: any) => ({ titel: v.snippet.title, dato: v.snippet.publishedAt?.slice(0, 10), lavet_til_boern: !!v.status?.madeForKids,
        sprog: v.snippet.defaultAudioLanguage || null, id: v.id }));
      // Lavet til børn: kanalens eget mærke, eller mindst 80 % af de seneste (mindst 10) videoer er mærket som lavet til børn.
      const kidsShare = nye.length >= 10 && kids / nye.length >= 0.8;
      const forKids = !!ch.status?.madeForKids || kidsShare;
      const url = `https://www.youtube.com/${ch.snippet.customUrl || "channel/" + ch.id}`;
      const fakta = {
        // Kanalens eget profilbillede fra YouTube (vises med kilde og link til kanalen).
        billede: ch.snippet.thumbnails?.high?.url || ch.snippet.thumbnails?.medium?.url || null,
        kanal_id: ch.id, handle: ch.snippet.customUrl || null, land: ch.snippet.country || null, oprettet: ch.snippet.publishedAt?.slice(0, 10),
        abonnenter: +(ch.statistics?.subscriberCount || 0) || null, videoer: +(ch.statistics?.videoCount || 0), visninger: +(ch.statistics?.viewCount || 0),
        kategori: kategori((ch.topicDetails?.topicCategories || []).map((u: string) => decodeURIComponent(u.split("/").pop() || "").replace(/_/g, " ")), forKids),
        sprog: ch.snippet.country === "DK" || /\b(dansk|danske)\b/i.test(ch.brandingSettings?.channel?.keywords || "") ? "dansk" : (ch.snippet.defaultLanguage || null),
        lavet_til_boern: forKids, kanal_maerket_til_boern: !!ch.status?.madeForKids, seneste_lavet_til_boern: `${kids} af ${nye.length}`,
        emner: (ch.topicDetails?.topicCategories || []).map((u: string) => decodeURIComponent(u.split("/").pop() || "").replace(/_/g, " ")),
        reklame_i_seneste: seneste.filter((s: any) => /#reklame|#ad\b|sponsored|reklame/i.test(s.titel)).length,
        seneste,
      };
      const age = forKids ? 0 : 13;
      const ageSource = ch.status?.madeForKids ? "YouTube: lavet til børn" : forKids ? `YouTube: ${kids} af ${nye.length} seneste videoer lavet til børn` : "YouTube: ikke lavet til børn · YouTubes vilkår 13 år";
      const desc = (ch.snippet.description || "").trim() || null;
      await sql.begin(async (tx: any) => {
        const [t] = await tx`insert into v2.titles(kind, title_da, original_title, description, description_source, youtube_id, min_age, age_source, status)
          values ('kanal', ${ch.snippet.title}, ${ch.snippet.title}, ${desc}, ${desc ? "YouTube" : null}, ${ch.id}, ${age}, ${ageSource}, 'kandidat')
          on conflict (youtube_id) do update set description=excluded.description, min_age=excluded.min_age, age_source=excluded.age_source
          returning id`;
        await tx`insert into v2.title_aliases(title_id, alias, source) select ${t.id}, a, 'YouTube' from unnest(${[l.navn, ch.snippet.title, ch.snippet.customUrl].filter(Boolean)}::text[]) a on conflict do nothing`;
        await tx`delete from v2.facts where title_id=${t.id} and field='youtube_kanal'`;
        await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'youtube_kanal', ${tx.json(fakta)}, 'YouTube Data API', ${url})`;
        // kanal_berigelse: automatiske punkter (auto:true) skiftes ud; håndskrevne punkter med andre kilder bevares.
        const [gl] = await tx`select value from v2.facts where title_id=${t.id} and field='kanal_berigelse' limit 1`;
        const punkter = [...((gl?.value?.punkter || []).filter((p: any) => !p.auto)), ...autoPunkter(vids, url)];
        await tx`delete from v2.facts where title_id=${t.id} and field='kanal_berigelse'`;
        if (punkter.length) await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'kanal_berigelse', ${tx.json({ punkter })}, 'flere', ${url})`;
        await tx`insert into v2.platform_items(platform, external_id, title_id, raw_title, item_type, url, raw)
          values ('youtube', ${ch.id}, ${t.id}, ${ch.snippet.title}, 'kanal', ${url}, ${tx.json({ kilde: "v2-youtube", gruppe: l.gruppe })})
          on conflict (platform, external_id) do update set last_seen=current_date, active=true, title_id=excluded.title_id`;
      });
      done.push(`${ch.snippet.title}${forKids ? " (børn)" : ""}`);
    }
    await sql`update v2.sync_runs set finished_at=now(), status='ok', items_seen=${list.length}, new_items=${done.length},
      message=${`${done.length} kanaler: ${done.join(", ")}${missing.length ? `. Ikke fundet: ${missing.join(", ")}` : ""}`} where id=${run.id}`;
    return Response.json({ ok: true, kanaler: done, ikke_fundet: missing });
  } catch (e) {
    await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
