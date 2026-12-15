// v2-twitch: officielle Twitch-data (Helix) for de creators, der streamer meget og er kendte blandt børn.
// Gemmes som fact 'twitch' (source 'Twitch') på creatorens kanal-titel (kind 'kanal').
// Kun det forældre skal vide: livechat, støtte med penge (abonnement/Bits), Twitchs egne indholdsmærker og hvor meget der streames.
// ?soeg=login1,login2 slår op uden at gemme (til at vælge hvem der skal med).
// Nøgler i vault (skaermtjek_twitch_client_id/_secret), samme app som IGDB.
import postgres from "npm:postgres@3.4.5";

// Kanal-titel (title_da) → Twitch-login. Kun creators, der streamer jævnligt.
const KANALER: Record<string, string> = {
  "Kai Cenat": "kaicenat",
  "IShowSpeed": "ishowspeed",
  "Ninja": "ninja",
  "KreekCraft": "kreekcraft",
  "Vercinger": "vercinger",
  "MariusCOW": "mariuscow",
};

// Twitchs indholdsmærker (Content Classification Labels) på dansk.
const MAERKER: Record<string, string> = {
  DebatedSocialIssuesAndPolitics: "politik og debat",
  DrugsIntoxication: "stoffer, alkohol eller tobak",
  Gambling: "gambling",
  ProfanityVulgarity: "grimt sprog",
  SexualThemes: "seksuelle temaer",
  ViolentGraphic: "grov vold",
  MatureGame: "spil for voksne (fx PEGI 18)",
};

const DAGE = 30;
const timer = (d: string) => {
  const m = d.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/) || [];
  return (+(m[1] || 0)) + (+(m[2] || 0)) / 60 + (+(m[3] || 0)) / 3600;
};

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const soeg = q.get("soeg");
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const [run] = soeg ? [{ id: null }] : await sql`insert into v2.sync_runs(job) values ('twitch') returning id`;
  try {
    const [cid] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_id'`;
    const [csec] = await sql`select decrypted_secret v from vault.decrypted_secrets where name='skaermtjek_twitch_client_secret'`;
    const tok = await (await fetch("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: cid.v, client_secret: csec.v, grant_type: "client_credentials" }) })).json();
    const helix = async (path: string) => {
      const r = await fetch(`https://api.twitch.tv/helix/${path}`, { headers: { "Client-ID": cid.v, Authorization: `Bearer ${tok.access_token}` } });
      if (!r.ok) throw new Error(`Twitch ${r.status} ${path}: ${(await r.text()).slice(0, 200)}`);
      return (await r.json()).data || [];
    };
    const logins = soeg ? soeg.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : Object.values(KANALER);
    const users = await helix(`users?${logins.map((l) => `login=${encodeURIComponent(l)}`).join("&")}`);
    const fra = Date.now() - DAGE * 864e5;
    const ud: any[] = [];
    for (const u of users) {
      const [ch] = await helix(`channels?broadcaster_id=${u.id}`);
      const vids = await helix(`videos?user_id=${u.id}&type=archive&first=100`);
      const nye = vids.filter((v: any) => Date.parse(v.created_at) >= fra);
      const live = (await helix(`streams?user_id=${u.id}`)).length > 0;
      const labels = (ch?.content_classification_labels || []) as string[];
      ud.push({
        login: u.login, navn: u.display_name, url: `https://www.twitch.tv/${u.login}`, beskrivelse: u.description || null,
        partner: u.broadcaster_type || null, kan_stoettes: u.broadcaster_type === "partner" || u.broadcaster_type === "affiliate",
        maerker: labels.map((l) => MAERKER[l] || l), maerker_raw: labels, branded: !!ch?.is_branded_content,
        sprog: ch?.broadcaster_language || null, seneste_kategori: ch?.game_name || null,
        udsendelser_30d: nye.length, timer_30d: Math.round(nye.reduce((s: number, v: any) => s + timer(v.duration), 0)),
        sidste_stream: vids[0]?.created_at?.slice(0, 10) || null, live_nu: live, dage: DAGE,
      });
    }
    if (soeg) return Response.json({ ok: true, fundet: ud, ikke_fundet: logins.filter((l) => !users.some((u: any) => u.login === l)) });

    let gemt = 0;
    const mangler: string[] = [];
    for (const [titel, login] of Object.entries(KANALER)) {
      const d = ud.find((x) => x.login === login);
      const [t] = await sql`select id from v2.titles where kind='kanal' and title_da=${titel} and status<>'skjult' limit 1`;
      if (!d || !t) { mangler.push(titel); continue; }
      await sql`delete from v2.facts where title_id=${t.id} and field='twitch'`;
      await sql`insert into v2.facts(title_id, field, value, source, source_url) values (${t.id}, 'twitch', ${sql.json(d)}, 'Twitch', ${d.url})`;
      gemt++;
    }
    await sql`update v2.sync_runs set finished_at=now(), status=${mangler.length ? "delvis" : "ok"}, items_seen=${Object.keys(KANALER).length}, new_items=${gemt},
      message=${`Twitch: ${gemt} gemt${mangler.length ? ", mangler: " + mangler.join(", ") : ""}`} where id=${run.id}`;
    return Response.json({ ok: true, gemt, mangler });
  } catch (e) {
    if (run.id) await sql`update v2.sync_runs set finished_at=now(), status='fejl', message=${String(e)} where id=${run.id}`;
    return Response.json({ error: String(e) }, { status: 500 });
  } finally { await sql.end(); }
});
