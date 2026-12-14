// v2-youtube: YouTube-kanaler, som danske børn ser, med officielle data fra YouTube Data API v3.
// Kanaler hentes fra v2.daekningsliste (kind='kanal'; soeg = @handle eller kanalnavn).
// For hver kanal: beskrivelse, land, abonnenter, emner, YouTubes "lavet til børn"-mærke for kanalen og for de seneste 25 videoer,
// samt titlerne på de seneste videoer (så en forælder kan se, hvad kanalen laver lige nu). Ingen vurdering her: kun kildedata.
// Alder: lavet til børn → 0 (YouTube Kids-egnet ifølge YouTube); ellers 13 (YouTubes vilkår; yngre kun via forældrestyret konto).
// Nøglen ligger i vault som 'skaermtjek_youtube_api_key'. ?max=N begrænser antal kanaler pr. kørsel (standard 60).
import postgres from "npm:postgres@3.4.5";

const API = "https://www.googleapis.com/youtube/v3";
const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9æøå]+/g, "");

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const max = Math.min(+(q.get("max") || 60), 200);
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
    const list = await sql`select navn, soeg, gruppe from v2.daekningsliste where kind='kanal' order by navn limit ${max}`;
    const done: string[] = [], missing: string[] = [];
    for (const l of list) {
      let ch: any = null;
      for (const s of l.soeg) {
        if (s.startsWith("@")) ch = (await yt("channels", { part: "snippet,status,statistics,topicDetails,contentDetails", forHandle: s })).items?.[0];
        else {
          const hit = (await yt("search", { part: "snippet", type: "channel", q: s, maxResults: "5", regionCode: "DK" })).items
            ?.find((h: any) => norm(h.snippet.channelTitle) === norm(s));
          if (hit) ch = (await yt("channels", { part: "snippet,status,statistics,topicDetails,contentDetails", id: hit.snippet.channelId })).items?.[0];
        }
        if (ch) break;
      }
      // Små kanaler med samme navn (fx en fan-kanal) er ikke den kendte kanal.
      if (!ch || +(ch.statistics?.subscriberCount || 0) < 10000) { missing.push(l.navn); continue; }
      const up = ch.contentDetails?.relatedPlaylists?.uploads;
      // Nogle kanaler (fx kun Shorts eller skjulte uploads) har ingen offentlig upload-liste: så er der bare ingen seneste videoer.
      const items = up ? ((await yt("playlistItems", { part: "contentDetails,snippet", maxResults: "25", playlistId: up }).catch(() => ({}))).items || []) : [];
      const ids = items.map((i: any) => i.contentDetails.videoId).filter(Boolean);
      const vids = ids.length ? (await yt("videos", { part: "status,snippet,contentDetails", id: ids.join(",") })).items || [] : [];
      const kids = vids.filter((v: any) => v.status?.madeForKids).length;
      const seneste = vids.map((v: any) => ({ titel: v.snippet.title, dato: v.snippet.publishedAt?.slice(0, 10), lavet_til_boern: !!v.status?.madeForKids,
        sprog: v.snippet.defaultAudioLanguage || null, id: v.id }));
      // Lavet til børn: kanalens eget mærke, eller mindst 80 % af de seneste (mindst 10) videoer er mærket som lavet til børn.
      const kidsShare = vids.length >= 10 && kids / vids.length >= 0.8;
      const forKids = !!ch.status?.madeForKids || kidsShare;
      const url = `https://www.youtube.com/${ch.snippet.customUrl || "channel/" + ch.id}`;
      const fakta = {
        kanal_id: ch.id, handle: ch.snippet.customUrl || null, land: ch.snippet.country || null, oprettet: ch.snippet.publishedAt?.slice(0, 10),
        abonnenter: +(ch.statistics?.subscriberCount || 0) || null, videoer: +(ch.statistics?.videoCount || 0), visninger: +(ch.statistics?.viewCount || 0),
        lavet_til_boern: forKids, kanal_maerket_til_boern: !!ch.status?.madeForKids, seneste_lavet_til_boern: `${kids} af ${vids.length}`,
        emner: (ch.topicDetails?.topicCategories || []).map((u: string) => decodeURIComponent(u.split("/").pop() || "").replace(/_/g, " ")),
        reklame_i_seneste: seneste.filter((s: any) => /#reklame|#ad\b|sponsored|reklame/i.test(s.titel)).length,
        seneste,
      };
      const age = forKids ? 0 : 13;
      const ageSource = ch.status?.madeForKids ? "YouTube: lavet til børn" : forKids ? `YouTube: ${kids} af ${vids.length} seneste videoer lavet til børn` : "YouTube: ikke lavet til børn · YouTubes vilkår 13 år";
      const desc = (ch.snippet.description || "").trim() || null;
      await sql.begin(async (tx: any) => {
        const [t] = await tx`insert into v2.titles(kind, title_da, original_title, description, description_source, youtube_id, min_age, age_source, status)
          values ('kanal', ${ch.snippet.title}, ${ch.snippet.title}, ${desc}, ${desc ? "YouTube" : null}, ${ch.id}, ${age}, ${ageSource}, 'kandidat')
          on conflict (youtube_id) do update set description=excluded.description, min_age=excluded.min_age, age_source=excluded.age_source
          returning id`;
        await tx`insert into v2.title_aliases(title_id, alias, source) select ${t.id}, a, 'YouTube' from unnest(${[l.navn, ch.snippet.title, ch.snippet.customUrl].filter(Boolean)}::text[]) a on conflict do nothing`;
        await tx`delete from v2.facts where title_id=${t.id} and field='youtube_kanal'`;
        await tx`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'youtube_kanal', ${tx.json(fakta)}, 'YouTube Data API', ${url})`;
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
