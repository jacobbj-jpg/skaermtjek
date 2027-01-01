// Tilgængelighedstest (etape 4, 19/12-2026): kører axe-core (WCAG 2.1 A og AA) på appens vigtigste sider i en rigtig browser.
// Fejler ved alvorlige fejl (impact "serious" eller "critical"); mindre fund skrives kun ud.
// Køres i GitHub Actions ved hver pull request (roegtest.yml). Lokalt:
//   npm i --no-save playwright axe-core && node scripts/tilgaengelighed.mjs
// Med KATALOG_FILE=sti/til/katalog.json bruges en lokal fil i stedet for Supabase (fx uden net).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AXE = require.resolve('axe-core/axe.min.js');
const ROOT = 'beta';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

// Lille statisk server som Netlify: findes filen ikke, vises 404.html med svaret 404.
const server = createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let f = join(ROOT, p), kode = 200;
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); } catch { f = join(ROOT, '404.html'); kode = 404; }
  try { const b = await readFile(f); res.writeHead(kode, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

// Siderne, der testes. "alder" sættes, så forsiden viser udvalget (ikke kun aldersvalget).
const SIDER = [
  ['Forside uden alder', '/', null],
  ['Forside med alder', '/#/', 6],
  ['Søgning uden resultat', '/#/soeg/xqzxqz', 6],
  ['Liste', '/#/liste/se', 6],
  ['Huskeliste', '/#/huskeliste', 6],
  ['Guider', '/#/guider', 6],
  ['Guide', '/#/viden/passiv', 6],
  ['Skærmaftale', '/skaermaftale/', 6],
  ['Om', '/#/om', 6],
  ['Privatliv', '/#/privatliv', 6],
  ['Ukendt adresse', '/findes-ikke/', 6],
];

const browser = await chromium.launch();
const fejl = [], noter = [];
let titelUrl = null;
for (const vp of [{ width: 390, height: 844, navn: 'mobil' }, { width: 1280, height: 900, navn: 'pc' }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, serviceWorkers: 'block' });
  if (process.env.KATALOG_FILE) await ctx.route(/supabase\.co\/storage/, (r) => r.fulfill({ path: process.env.KATALOG_FILE, contentType: 'application/json' }));
  await ctx.route(/supabase\.co\/rest/, (r) => r.fulfill({ status: 204, body: '' })); // tæl ikke testens søgninger
  const page = await ctx.newPage();
  const sider = [...SIDER];
  for (let i = 0; i < sider.length; i++) {
    const [navn, url, alder] = sider[i];
    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await page.evaluate((a) => { localStorage.clear(); if (a) localStorage.setItem('alder', String(a)); }, alder);
    await page.goto(base + url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.querySelector('.loading') && !/Henter/.test(document.getElementById('app')?.textContent || ''), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(500);
    // Første titel fra forsiden testes også (titelsiden er den vigtigste side).
    if (navn === 'Forside med alder') { if (!titelUrl) titelUrl = await page.$eval('a.nkort[href], a.tile[href^="/titel/"]', (a) => a.getAttribute('href')).catch(() => null); if (titelUrl) sider.push(['Titelside', titelUrl, 6]); else fejl.push(`Forsiden har ingen titelkort (${vp.navn}), så titelsiden kunne ikke testes`); }
    await page.addScriptTag({ path: AXE });
    const r = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }));
    for (const v of r.violations) {
      const linje = `${navn} (${vp.navn}): ${v.id} – ${v.help} [${v.impact}], ${v.nodes.length} sted(er), fx ${v.nodes[0]?.target?.join(' ')}`;
      (v.impact === 'serious' || v.impact === 'critical' ? fejl : noter).push(linje);
    }
    console.log(`${r.violations.length ? '•' : '✓'} ${navn} (${vp.navn}): ${r.violations.length} fund`);
  }
  await ctx.close();
}
await browser.close();
server.close();

if (noter.length) console.log('\nMindre fund (fejler ikke testen):\n' + noter.map((n) => '  - ' + n).join('\n'));
if (fejl.length) { console.error('\nAlvorlige tilgængelighedsfejl:\n' + fejl.map((f) => '  ✗ ' + f).join('\n')); process.exit(1); }
console.log('\nIngen alvorlige tilgængelighedsfejl.');
