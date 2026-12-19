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
for (const f of ['beta/index.html', 'beta/app.js', 'beta/familie.js', 'beta/sw.js', 'beta/manifest.webmanifest']) {
  try { await access(f); } catch { fejl.push(`Filen ${f} mangler`); }
}
for (const f of ['beta/app.js', 'beta/familie.js', 'beta/sw.js']) {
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

if (fejl.length) {
  console.error(`\nRøgtesten fandt ${fejl.length} problem(er):\n- ${fejl.join('\n- ')}`);
  process.exit(1);
}
console.log('\nRøgtest bestået.');
