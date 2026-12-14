// Bygger én statisk side pr. titel (beta/titel/<slug>/index.html) ud fra katalog.json,
// så søgemaskiner og deling på fx Messenger kan se titel, alder og kort tekst.
// Web-appen (app.js) overtager siden, når den er indlæst. Fejler aldrig buildet.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';

const DATA_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/katalog.json';
const SITE = 'https://skaermtjek.dk';
const INDEX = true; // /beta er åben for søgemaskiner (facitliste med 0 afvigelser, 14/12-2026)

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PLATFORM = { drtv: 'DR TV', netflix: 'Netflix', disney: 'Disney+', viaplay: 'Viaplay', tv2play: 'TV 2 Play', hbomax: 'HBO Max', skyshowtime: 'SkyShowtime', primevideo: 'Prime Video', appletv: 'Apple TV+', nordiskfilmplus: 'Nordisk Film+', filmstriben: 'Filmstriben', appstore: 'App Store' };
const KIND = { film: 'Film', serie: 'Serie', app: 'App', spil: 'Spil' };

function ageText(it) {
  const r = it.k === 'app' ? it.e?.app?.maalalder : null;
  if (r) return `Lavet til ${r[0]}–${r[1]} år`;
  if (it.a == null) return 'Ingen aldersmærkning';
  return it.a === 0 && it.k !== 'app' ? 'Mærket til alle' : `Mærket fra ${it.a} år (${it.as || ''})`;
}

function body(it) {
  const e = it.e || {};
  const list = (h, xs) => xs?.length ? `<h2>${h}</h2><ul>${xs.map((n) => `<li><b>${esc(n.titel || n)}</b>${n.tekst ? ` – ${esc(n.tekst)}` : ''}</li>`).join('')}</ul>` : '';
  return `<article class="seo">
  <p><a href="/beta/">skærmtjek</a></p>
  <h1>${esc(it.t)}</h1>
  <p>${esc(KIND[it.k] || '')}${it.y ? ` · ${esc(it.y)}` : ''} · ${esc(ageText(it))}</p>
  <p>${esc(e.kort || it.s || it.d || '')}</p>
  ${(it.pl || []).length ? `<p>Kan ses/hentes på: ${it.pl.map((p) => esc(PLATFORM[p.p] || p.p)).join(', ')}</p>` : ''}
  ${(it.lk || []).length ? `<p>Kan lejes eller købes hos: ${esc(it.lk.join(', '))}</p>` : ''}
  ${list('Det gode', e.godt)}${list('Værd at vide', e.opmaerksom)}${list('Gør det trygt', e.tryg)}
</article>`;
}

try {
  let data;
  if (process.env.KATALOG_FILE) data = JSON.parse(await readFile(process.env.KATALOG_FILE, 'utf8'));
  else { const r = await fetch(DATA_URL); if (!r.ok) throw new Error(`katalog ${r.status}`); data = await r.json(); }
  const { items } = data;
  const tpl = await readFile('beta/index.html', 'utf8');
  await rm('beta/titel', { recursive: true, force: true });
  for (const it of items) {
    if (!it.sl) continue;
    const url = `${SITE}/beta/titel/${it.sl}/`;
    const desc = `${it.t}: ${ageText(it)}. ${(it.e?.kort || it.s || '').slice(0, 140)}`;
    const head = `<title>${esc(it.t)} – er det okay for børn? | skærmtjek</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(it.t)} – skærmtjek">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(it.hero || it.img || SITE + '/beta/og.png')}">
<meta name="twitter:card" content="summary_large_image">`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head)
      .replace('<p class="loading">Henter udvalg …</p>', body(it));
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir(`beta/titel/${it.sl}`, { recursive: true });
    await writeFile(`beta/titel/${it.sl}/index.html`, html);
  }
  // Delbare lister: /beta/liste/<se|apps|spil>/<alder>/ med egen forhåndsvisning (filtre ligger i ?-delen).
  const ROWS = { se: 'Film og serier', apps: 'Apps', kanaler: 'YouTube-kanaler', spil: 'Spil', jul: 'Jul på skærmen', aktuelt: 'Aktuelt på DR', start: 'Kom godt i gang: apps', nyt: 'Nyt' };
  await rm('beta/liste', { recursive: true, force: true });
  for (const [k, name] of Object.entries(ROWS)) for (let a = 2; a <= 12; a++) {
    const t = `${name} til ${a}-årige`, d = `${name}, der passer til ${a} år, med officielle aldersmærkninger og kilder.`;
    const head = `<title>${esc(t)} | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<meta property="og:title" content="${esc(t)} – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/beta/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">`;
    const html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head);
    await mkdir(`beta/liste/${k}/${a}`, { recursive: true });
    await writeFile(`beta/liste/${k}/${a}/index.html`, html);
  }
  const urls = items.filter((i) => i.sl).map((i) => `<url><loc>${SITE}/beta/titel/${i.sl}/</loc></url>`).join('');
  await writeFile('beta/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  console.log(`build-titles: ${items.length} titelsider bygget`);
} catch (e) {
  console.log(`build-titles: sprunget over (${e.message})`);
}
