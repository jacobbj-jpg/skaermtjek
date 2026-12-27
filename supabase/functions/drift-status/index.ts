// drift-status: fortæller, om SkærmTjeks automatiske kørsler er gået godt. Bruges af drift-vagten i GitHub Actions
// (.github/workflows/drift-vagt.yml), som opretter et issue (og dermed en mail til ejeren), hvis listen "problemer" ikke er tom.
// Kun læsning. Svaret indeholder ingen nøgler eller persondata, kun jobnavne, status og tidspunkter.
// Deployes med verify_jwt = false, så vagten kan kalde den uden nøgle.
//
// Tjek:
// 1. Seneste kørsel af hvert job (v2.sync_runs, 35 dage) endte med fejl eller sikkerhedsstop.
// 2. En kørsel har stået som "kører" i over 3 timer (funktionen blev stoppet af tidsgrænsen).
// 3. Fra den 7. i måneden: hvert månedligt job skal have mindst én vellykket kørsel siden den 1. (qa fra den 11.)
// 4. De ugentlige jobs (mandag) skal have kørt vellykket inden for 8 dage.
// 5. De daglige jobs (hvor titlerne kan ses, og eksporten) skal have kørt vellykket inden for 2 dage.
// 6. pg_cron selv meldte fejl på et af SkærmTjeks jobs inden for 8 dage.
import postgres from "npm:postgres@3.4.5";

// Navnene er v2.sync_runs.job, som funktionerne skriver dem. Tiderne står i supabase/cron.sql.
const MAANEDLIGE = [
  "appstore", "appstore-side", "tmdb-enrich", "tmdb-discover", "tmdb-dansk", "tmdb-musthave",
  "tmdb-certs", "felter", "youtube", "billeder", "tmdb-verify", "tmdb-refresh", "wiki", "dr-afsnit",
  "igdb-tekst", "twitch",
];
// Kører først den 10. (kvalitetstjek før eksporten), så de tjekkes fra den 11.
const DEN_10 = ["qa"];
const UGENTLIGE = ["dr-aktuelt"];
const DAGLIGE = ["dr-catalog", "streaming", "export-site"];
// Jobs, der ikke længere kører automatisk, eller kun startes i hånden.
const IGNORER = ["ai-rate", "tmdb-ids", "tmdb-revalidate"];
// Kendte fejl, som ikke skal give alarm. pegi.info afviser kald fra Supabase (403, siden 15/12-2026);
// PEGI-mærker hentes derfor i hånden via browseren, og de gemte mærker bliver stående.
const kendt = (job: string, msg: string) => job === "pegi" && /PEGI 403/.test(msg);
// Svaret er offentligt: fjern alt, der kunne ligne en nøgle, fra fejlbeskederne.
const rens = (m: string) => (m || "")
  .replace(/([?&](api_?key|key|token|access_token|client_secret|client_id)=)[^&\s"']+/gi, "$1***")
  .replace(/(bearer\s+)\S+/gi, "$1***")
  .replace(/[A-Za-z0-9_\-.]{32,}/g, "***");

Deno.serve(async () => {
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  try {
    const problemer: string[] = [];
    const noter: string[] = [];
    const seneste = await sql`
      select distinct on (job) job, status, started_at, finished_at, left(coalesce(message, ''), 200) as message
      from v2.sync_runs where started_at > now() - interval '35 days' order by job, id desc`;
    for (const r of seneste) {
      if (IGNORER.includes(r.job)) continue;
      if (r.status === "fejl" || r.status === "stoppet") {
        const besked = rens(r.message);
        if (kendt(r.job, besked)) noter.push(`${r.job}: ${besked} (kendt, giver ikke alarm)`);
        else problemer.push(`Jobbet ${r.job} fejlede ${dato(r.started_at)}: ${besked || r.status}`);
      }
    }
    const haenger = await sql`
      select job, started_at from v2.sync_runs
      where status = 'kører' and started_at between now() - interval '8 days' and now() - interval '3 hours'
      order by id desc`;
    for (const r of haenger) {
      if (IGNORER.includes(r.job)) continue;
      const senereOk = seneste.find((s) => s.job === r.job && s.status === "ok" && s.started_at > r.started_at);
      if (!senereOk) problemer.push(`Jobbet ${r.job} startede ${dato(r.started_at)}, men blev aldrig færdigt (sandsynligvis stoppet af tidsgrænsen på 150 sekunder).`);
    }
    const dag = new Date().getUTCDate();
    if (dag >= 7) {
      const ok = await sql`select distinct job from v2.sync_runs where status = 'ok' and started_at >= date_trunc('month', now())`;
      const har = new Set(ok.map((r) => r.job));
      const mangler = [...MAANEDLIGE, ...(dag >= 11 ? DEN_10 : [])].filter((j) => !har.has(j));
      if (mangler.length) problemer.push(`Disse månedlige jobs har ikke kørt vellykket siden den 1.: ${mangler.join(", ")}. Tjek cron-jobbene i Supabase (select * from cron.job).`);
    }
    const uge = await sql`select distinct job from v2.sync_runs where status = 'ok' and started_at > now() - interval '8 days'`;
    const harUge = new Set(uge.map((r) => r.job));
    for (const j of UGENTLIGE) if (!harUge.has(j)) problemer.push(`Det ugentlige job ${j} har ikke kørt vellykket i over 8 dage.`);
    const dage = await sql`select distinct job from v2.sync_runs where status = 'ok' and started_at > now() - interval '2 days'`;
    const harDag = new Set(dage.map((r) => r.job));
    for (const j of DAGLIGE) if (!harDag.has(j)) problemer.push(`Det daglige job ${j} har ikke kørt vellykket i over 2 dage.`);
    const cronFejl = await sql`
      select j.jobname, count(*)::int as n, max(d.start_time) as sidst, left(max(d.return_message), 200) as besked
      from cron.job_run_details d join cron.job j using (jobid)
      where j.jobname like 'v2-%' and d.status = 'failed' and d.start_time > now() - interval '8 days'
      group by j.jobname`;
    for (const r of cronFejl) problemer.push(`Cron-jobbet ${r.jobname} fejlede ${r.n} gang(e), senest ${dato(r.sidst)}: ${rens(r.besked)}`);
    return Response.json({
      tid: new Date().toISOString(),
      problemer,
      noter,
      seneste: seneste.map((r) => ({ job: r.job, status: r.status, start: r.started_at, slut: r.finished_at })),
    });
  } catch (e) {
    return Response.json({ problemer: [`drift-status kunne ikke læse databasen: ${rens(String((e as Error)?.message || e))}`] }, { status: 500 });
  } finally {
    await sql.end();
  }
});

function dato(d: Date | string) {
  return new Date(d).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", dateStyle: "short", timeStyle: "short" });
}
