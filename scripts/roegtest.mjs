// Røgtest: tjekker hurtigt, at SkærmTjek stadig hænger sammen. Køres i GitHub Actions ved hver pull request.
//  1. katalog.json kan hentes og har over 200 titler.
//  2. Web-appens filer findes, og beta/app.js, beta/familie.js og beta/sw.js er gyldig JavaScript.
//  3. Titelsiderne er bygget (node scripts/build-titles.mjs), og 10 kendte titler har en side med titlen i.
//  4. Listerne pr. alder (fx /film-til-5-aarige/) er bygget og har titler.
// Brug: node scripts/build-titles.mjs && node scripts/roegtest.mjs
import { readFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const DATA_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/katalog.json';
// Kendte titler fra facitlisten, på tværs af typer. Siden skal findes for hver af dem.
const KENDTE = [
  ['serie', 'Bluey'], ['serie', 'Gurli Gris'], ['serie', 'Paw Patrol'], ['serie', 'Dragerytterne'],
  ['film', 'Jungledyret Hugo'], ['film', 'Sneglen og Hvalen'],
  ['app', 'Toca Boca World'], ['app', 'YouTube Kids'],
  ['spil', 'Brawl Stars'], ['spil', 'Among Us!'],
];

const fejl = [];
const ok = (m) => console.log(`✓ ${m}`);

// 1. Kataloget
let items = [];
try {
  const r = await fetch(DATA_URL);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  items = d.items || [];
  if (items.length > 200) ok(`katalog.json har ${items.length} titler (opdateret ${d.updated})`);
  else fejl.push(`katalog.json har kun ${items.length} titler (skal være over 200)`);
} catch (e) {
  fejl.push(`katalog.json kunne ikke hentes: ${e.message}`);
}

// 2. Appens filer
for (const f of ['beta/index.html', 'beta/app.js', 'beta/svaerhed.js', 'beta/kanaler.js', 'beta/events.js', 'beta/familie.js', 'beta/guider.js', 'beta/sw.js', 'beta/manifest.webmanifest', 'beta/skaermaftale/index.html', 'beta/skaermaftale/aftale.css', 'beta/skaermaftale/og.png']) {
  try { await access(f); } catch { fejl.push(`Filen ${f} mangler`); }
}
for (const f of ['beta/app.js', 'beta/svaerhed.js', 'beta/kanaler.js', 'beta/events.js', 'beta/familie.js', 'beta/guider.js', 'beta/sw.js', 'beta/skaermaftale/vagt.js', 'beta/skaermaftale/pdf.js', 'beta/skaermaftale/aftale.js']) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); ok(`${f} er gyldig JavaScript`); }
  catch (e) { fejl.push(`${f} har en syntaksfejl:\n${String(e.stderr || e.message).slice(0, 500)}`); }
}
try {
  const html = await readFile('beta/index.html', 'utf8');
  if (/app\.js/.test(html)) ok('beta/index.html indlæser app.js');
  else fejl.push('beta/index.html henviser ikke til app.js');
} catch { /* mangler, allerede meldt */ }

// 3. Titelsider
if (items.length) {
  let fundet = 0;
  for (const [k, t] of KENDTE) {
    const it = items.find((x) => x.k === k && x.t === t);
    if (!it) { fejl.push(`"${t}" (${k}) findes ikke i kataloget`); continue; }
    try {
      const side = await readFile(`beta/titel/${it.sl}/index.html`, 'utf8');
      if (side.includes(t.replace(/&/g, '&amp;'))) fundet++;
      else fejl.push(`Titelsiden for "${t}" nævner ikke titlen`);
    } catch {
      fejl.push(`Titelsiden for "${t}" mangler (beta/titel/${it.sl}/index.html)`);
    }
  }
  if (fundet === KENDTE.length) ok(`${fundet} kendte titelsider er bygget og indeholder titlen`);
  // 4. Lister pr. alder til søgemaskiner (fx /film-til-5-aarige/)
  let lister = 0;
  for (const k of ['film', 'serier', 'apps', 'spil']) {
    try { const side = await readFile(`beta/${k}-til-5-aarige/index.html`, 'utf8'); if (/<li><a href="\/titel\//.test(side)) lister++; else fejl.push(`Listen ${k}-til-5-aarige har ingen titler`); }
    catch { fejl.push(`Listen beta/${k}-til-5-aarige/index.html mangler`); }
  }
  if (lister === 4) ok('Lister til 5-årige (film, serier, apps, spil) er bygget med titler');
}

// 5. Google: "aldersgrænse" i titlen, links fra titel til alderslister (og tilbage), 404-side og én adresse.
if (items.length) {
  let links = 0;
  for (const [k, t] of KENDTE) {
    const it = items.find((x) => x.k === k && x.t === t);
    const side = it && await readFile(`beta/titel/${it.sl}/index.html`, 'utf8').catch(() => null);
    if (!side) continue;
    if (/ · Mærket /.test(side) && /^(DR|Medierådet|PEGI|App Store|Dansk mærkning)/.test(it.as || '') && !/<title>[^<]*aldersgrænse/.test(side)) fejl.push(`"${t}" har en mærkning, men ikke "aldersgrænse" i titlen`);
    const urls = [...side.matchAll(/<li><a href="(\/[a-z]+-til-\d+-aarige\/)">/g)].map((m) => m[1]);
    if (!urls.length) fejl.push(`"${t}" linker ikke til nogen alderslister`);
    for (const u of urls) {
      const liste = await readFile(`beta${u}index.html`, 'utf8').catch(() => '');
      if (liste.includes(`href="/titel/${it.sl}/"`)) links++; else fejl.push(`"${t}" linker til ${u}, men står ikke på listen`);
    }
  }
  if (links) ok(`${links} links fra kendte titler til alderslister, hvor titlen selv står`);
}
// 6. Sværhedsgrad: svære titler må ikke stå på lister under 7 år, og nye spil og apps uden vurdering nævnes (ikke en fejl).
if (items.length) {
  await import('../beta/svaerhed.js');
  const S = globalThis.SVAERHED, side = await readFile('beta/spil-til-3-aarige/index.html', 'utf8').catch(() => '');
  const svaere = Object.keys(S).filter((sl) => S[sl][0] === 3), paa = svaere.filter((sl) => side.includes(`"/titel/${sl}/"`));
  if (paa.length) fejl.push(`Svære spil står på listen til 3-årige: ${paa.join(', ')}`); else ok(`${svaere.length} svære titler er ikke på listen til 3-årige`);
  const ukendte = Object.keys(S).filter((sl) => !items.some((x) => x.sl === sl));
  if (ukendte.length) console.log(`! svaerhed.js har titler, der ikke er i kataloget: ${ukendte.join(', ')}`);
  const nye = items.filter((x) => x.sl && !x.ks && !S[x.sl] && x.a != null && x.a <= 6 && !x.sm && (x.k === 'spil' || (x.k === 'app' && !x.mr && !x.e?.app?.maalalder)));
  if (nye.length) console.log(`! Mangler sværhedsgrad i beta/svaerhed.js: ${nye.map((x) => x.t).join(', ')}`);
}
// 7. Øvre alder på YouTube-kanaler, og apps hvor navnet og App Stores målalder modsiger hinanden (nævnes, ikke en fejl).
if (items.length) {
  await import('../beta/kanaler.js');
  const K = globalThis.KANALER, kan = items.filter((x) => x.k === 'kanal' && !x.ks && x.a === 0);
  const nye = kan.filter((x) => !K[x.sl]);
  if (nye.length) console.log(`! Mangler øvre alder i beta/kanaler.js: ${nye.map((x) => x.t).join(', ')}`);
  const vaek = Object.keys(K).filter((sl) => !kan.some((x) => x.sl === sl));
  if (vaek.length) console.log(`! kanaler.js har kanaler, der ikke er i kataloget: ${vaek.join(', ')}`);
  const src = await readFile('beta/app.js', 'utf8'), linje = (n) => src.match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
  const uenig = new Function(`${['navnAlder', 'ALDER_SET', 'uenigAlder'].map(linje).join('\n')}\nreturn uenigAlder;`)();
  const u = items.filter((x) => uenig(x));
  if (u.length) console.log(`! Navn og App Store er uenige om alderen (holdes ude af listerne, se ALDER_SET i app.js): ${u.map((x) => `${x.t} [${x.mr}]`).join(', ')}`);
  ok(`${Object.keys(K).length} YouTube-kanaler har en øvre alder`);
}
// 8. Tv-events: kilder og gyldige datoer i rækkefølge. Events de næste 14 dage, der skal tjekkes igen, nævnes.
{
  await import('../beta/events.js');
  const { dato, mellem, FRISK } = globalThis.EVENT, idag = dato(new Date().toLocaleDateString('sv', { timeZone: 'Europe/Copenhagen' }));
  for (const e of globalThis.EVENTS) {
    const ds = e.dele.map((x) => x.dato);
    if (!e.kilder.length || !e.dele.every((x) => x.titel && x.kanal && /^\d\d\.\d\d$/.test(x.kl) && !isNaN(dato(x.dato))) || [...ds].sort().join() !== ds.join()) fejl.push(`events.js: ${e.navn} mangler kilde, tid eller kanal, eller datoerne står forkert`);
    const gl = e.dele.filter((x) => { const n = mellem(idag, dato(x.dato)); return n >= 0 && n <= 14 && mellem(dato(e.tjekket), dato(x.dato)) > FRISK; });
    if (gl.length) console.log(`! Tv-event vises ikke, før tider og kanal er tjekket igen (tjekket i events.js): ${e.navn}`);
  }
  ok(`${globalThis.EVENTS.length} tv-events har kilde, tid og kanal`);
}
// Alle lister, der kan deles fra appen (/liste/<navn>/<alder>/), skal findes som filer, ellers giver delte links 404.
const app = await readFile('beta/app.js', 'utf8');
const temaer = app.slice(app.indexOf('const THEMES = {'), app.indexOf('\n};', app.indexOf('const THEMES = {')));
const delbare = [...[...temaer.matchAll(/^  (\w+): \{ name:/gm)].map((m) => m[1]), ...[...app.matchAll(/\{ ?key: ?'(\w+)', ?name:/g)].map((m) => m[1])].filter((k) => k !== 'sammen');
if (items.length) {
  let mangler = delbare.length < 10 ? ['(kunne ikke læse listerne i app.js)'] : [];
  for (const k of new Set(delbare)) await access(`beta/liste/${k}/6/index.html`).catch(() => mangler.push(k));
  if (mangler.length) fejl.push(`Delbare lister mangler i build-titles.mjs: ${mangler.join(', ')}`); else ok(`${new Set(delbare).size} delbare lister er bygget`);
}
try {
  const side = await readFile('beta/404.html', 'utf8');
  if (/data-ukendt/.test(side) && /noindex/.test(side) && /app\.js/.test(side) && !/canonical/.test(side)) ok('404.html er bygget');
  else fejl.push('beta/404.html er ikke bygget rigtigt');
} catch { fejl.push('beta/404.html mangler'); }
const toml = await readFile('netlify.toml', 'utf8');
if (/from = "\/\*"/.test(toml)) fejl.push('netlify.toml sender alle ukendte adresser til forsiden (skal give 404)');
if (!toml.includes('from = "https://xn--skrmtjek-k0a.dk/*"')) fejl.push('netlify.toml mangler omdirigering fra skærmtjek.dk');

// 6b. Guiderne: korte titler og gyldige strukturerede data (Google)
try {
  await import('../beta/guider.js');
  const ks = GUIDER.temaer.flatMap((x) => x[2]).map((x) => x[0]);
  for (const k of ks) {
    const side = await readFile(`beta/viden/${k}/index.html`, 'utf8'), titel = side.match(/<title>([^<]*)/)[1];
    if (titel.length > 60) fejl.push(`Titlen på /viden/${k}/ er ${titel.length} tegn (højst 60)`);
    const a = JSON.parse(side.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'][0];
    if (a['@type'] !== 'Article' || !/^\d{4}-\d\d-\d\d$/.test(a.dateModified) || !a.citation.length) fejl.push(`/viden/${k}/ mangler artikeldata`);
  }
  ok(`${ks.length} guider er tjekket (titel og artikeldata)`);
} catch (e) { fejl.push(`Guiderne kunne ikke tjekkes: ${e.message}`); }

// 6c. Skærmaftalen er synlig for Google og linket fra guiderne
try {
  const side = await readFile('beta/skaermaftale/index.html', 'utf8');
  if (/noindex/.test(side)) fejl.push('/skaermaftale/ er skjult for Google (noindex)');
  if (side.match(/<title>([^<]*)/)[1].length > 60) fejl.push('Titlen på /skaermaftale/ er over 60 tegn');
  if (!(await readFile('beta/sitemap.xml', 'utf8')).includes('/skaermaftale/')) fejl.push('/skaermaftale/ mangler i sitemap');
  for (const f of ['beta/guider/index.html', 'beta/viden/aftaler/index.html']) if (!(await readFile(f, 'utf8')).includes('href="/skaermaftale/"')) fejl.push(`${f} linker ikke til skærmaftalen`);
  ok('Skærmaftalen er tjekket (Google, sitemap og links)');
} catch (e) { fejl.push(`Skærmaftalen kunne ikke tjekkes: ${e.message}`); }

if (fejl.length) {
  console.error(`\nRøgtesten fandt ${fejl.length} problem(er):\n- ${fejl.join('\n- ')}`);
  process.exit(1);
}
console.log('\nRøgtest bestået.');
