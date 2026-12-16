// Bygger én statisk side pr. titel (beta/titel/<slug>/index.html) ud fra katalog.json,
// så søgemaskiner og deling på fx Messenger kan se titel, alder og kort tekst.
// Web-appen (app.js) overtager siden, når den er indlæst. Fejler aldrig buildet.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';

const DATA_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/katalog.json';
const SITE = 'https://skaermtjek.dk';
const INDEX = true; // /beta er åben for søgemaskiner (facitliste med 0 afvigelser, 14/12-2026)

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PLATFORM = { drtv: 'DR TV', netflix: 'Netflix', disney: 'Disney+', viaplay: 'Viaplay', tv2play: 'TV 2 Play', hbomax: 'HBO Max', skyshowtime: 'SkyShowtime', primevideo: 'Prime Video', appletv: 'Apple TV+', nordiskfilmplus: 'Nordisk Film+', filmstriben: 'Filmstriben', appstore: 'App Store', playstation: 'PlayStation', xbox: 'Xbox', nintendo: 'Nintendo Switch', pc: 'PC', youtube: 'YouTube', googleplay: 'Google Play' };
const KIND = { film: 'Film', serie: 'Serie', app: 'App', spil: 'Spil', kanal: 'YouTube-kanal' };
const BEST = { film: 'filmen', serie: 'serien', app: 'appen', spil: 'spillet', kanal: 'kanalen' };
const ROMAN = { II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
// Navne, forældre søger på: "GTA 6" for "Grand Theft Auto VI", plus aliaser fra kataloget.
function aliases(it) {
  const out = new Set(it.al || []);
  let t = it.t.replace(/\b(II|III|IV|V|VI|VII|VIII|IX|X)\b\s*$/, (m) => ROMAN[m]);
  if (t !== it.t) out.add(t);
  if (/^Grand Theft Auto/i.test(it.t)) out.add(t.replace(/^Grand Theft Auto/i, 'GTA'));
  if (/^EA SPORTS FC/i.test(it.t)) out.add(it.t.replace(/^EA SPORTS /i, ''));
  out.delete(it.t);
  return [...out].sort((a, b) => a.length - b.length).slice(0, 3);
}
const W = ['uhygge', 'vold', 'sprog', 'koeb_reklamer', 'kontakt_fremmede'];
const op = (it, k) => (it.e?.opmaerksom || []).filter((n) => n.kategori === k);
const lvl = (it, k) => (it.w || [])[W.indexOf(k)];
// Spørgsmål og svar til FAQ (vises på siden og som FAQPage-data). Kun svar, vi har kilder til.
function faq(it) {
  const t = it.t, out = [], al = aliases(it);
  out.push([`Hvilken alder er ${t}${al.length ? ` (${al[0]})` : ''} til?`, `${ageText(it)}.${it.a >= 15 ? ` ${t} er ikke lavet til børn.` : ''}${it.e?.kort ? ' ' + it.e.kort : ''}`]);
  const kb = op(it, 'koeb_reklamer');
  if (kb.length) out.push([`Er der køb i ${t}?`, kb.map((n) => `${n.titel}: ${n.tekst || ''}`).join(' ')]);
  else if (it.kb != null) out.push([`Er der køb i ${t}?`, it.kb ? 'Ja, App Store oplyser køb i appen.' : 'Nej, App Store oplyser ingen køb i appen.']);
  const ko = op(it, 'kontakt_fremmede');
  if (ko.length) out.push([`Kan man chatte med fremmede i ${t}?`, ko.map((n) => `${n.titel}: ${n.tekst || ''}`).join(' ')]);
  const vo = [...op(it, 'vold'), ...op(it, 'uhygge')];
  if (vo.length) out.push([`Er ${t} voldsomt eller uhyggeligt?`, vo.map((n) => `${n.titel}: ${n.tekst || ''}`).join(' ')]);
  if ((it.e?.tryg || []).length) out.push([`Hvordan gør jeg ${t} trygt for mit barn?`, it.e.tryg.join(' ')]);
  return out;
}
const tags = (x) => new Set([...(x.g || []), ...(x.e?.temaer || [])].map((s) => String(s).toLowerCase()));
function similar(it, items) {
  const mine = tags(it);
  return items.filter((x) => x !== it && x.sl && x.k === it.k && Math.abs((x.a ?? 0) - (it.a ?? 0)) <= 4)
    .map((x) => [x, [...tags(x)].filter((t) => mine.has(t)).length + (x.pop || 0) / 10]).filter(([, n]) => n >= 1)
    .sort((a, b) => b[1] - a[1]).slice(0, 6).map(([x]) => x);
}

function ageText(it) {
  const r = it.k === 'app' ? it.e?.app?.maalalder : null;
  if (r) return `Lavet til ${r[0]}–${r[1]} år`;
  if (it.a == null) return 'Ingen aldersmærkning';
  return it.a === 0 && it.k !== 'app' ? 'Mærket til alle' : `Mærket fra ${it.a} år (${it.as || ''})`;
}

function body(it, items) {
  const e = it.e || {}, al = aliases(it);
  const list = (h, xs) => xs?.length ? `<h2>${h}</h2><ul>${xs.map((n) => `<li><b>${esc(n.titel || n)}</b>${n.tekst ? ` – ${esc(n.tekst)}` : ''}</li>`).join('')}</ul>` : '';
  const sim = similar(it, items);
  return `<article class="seo">
  <p><a href="/beta/">skærmtjek</a> › ${esc(KIND[it.k] || '')}</p>
  <h1>${esc(it.t)}${al.length ? ` (${esc(al.join(', '))})` : ''}: alder og hvad forældre skal vide</h1>
  <p>${esc(KIND[it.k] || '')}${it.y ? ` · ${esc(it.y)}` : ''} · ${esc(ageText(it))}</p>
  <p>${esc(e.kort || it.s || it.d || '')}</p>
  ${(e.om || []).length ? `<h2>Om ${BEST[it.k] || 'titlen'}</h2>${e.om.map((x) => `<p>${esc(x)}</p>`).join('')}` : ''}
  ${(it.pl || []).length ? `<p>Findes på: ${[...new Set(it.pl.map((p) => PLATFORM[p.p] || p.p))].map(esc).join(', ')}</p>` : ''}
  ${(it.lk || []).length ? `<p>Kan lejes eller købes hos: ${esc(it.lk.join(', '))}</p>` : ''}
  ${list('Det gode', e.godt)}${list('Værd at vide', e.opmaerksom)}${list('Gør det trygt', e.tryg)}
  <h2>Spørgsmål fra forældre</h2>${faq(it).map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}
  ${sim.length ? `<h2>Lignende ${esc((KIND[it.k] || '').toLowerCase())}</h2><ul>${sim.map((x) => `<li><a href="/beta/titel/${x.sl}/">${esc(x.t)}</a> – ${esc(ageText(x))}</li>`).join('')}</ul>` : ''}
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
    const al = aliases(it), nm = al.length ? `${it.t} (${al[0]})` : it.t;
    const desc = `Hvilken alder er ${al[0] || it.t} til? ${ageText(it)}. ${(it.e?.kort || it.s || '')}`.slice(0, 158);
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'FAQPage', mainEntity: faq(it).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'skærmtjek', item: SITE + '/beta/' }, { '@type': 'ListItem', position: 2, name: it.t, item: url }] }] };
    const head = `<title>${esc(nm)} – alder og hvad forældre skal vide | skærmtjek</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(it.t)} – skærmtjek">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(it.hero || it.img || SITE + '/beta/og.png')}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head)
      .replace('<p class="loading">Henter udvalg …</p>', body(it, items));
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir(`beta/titel/${it.sl}`, { recursive: true });
    await writeFile(`beta/titel/${it.sl}/index.html`, html);
  }
  // Delbare lister: /beta/liste/<se|apps|spil>/<alder>/ med egen forhåndsvisning (filtre ligger i ?-delen).
  const ROWS = { se: 'Film og serier', apps: 'Apps', kanaler: 'YouTube-kanaler', spil: 'Spil', jul: 'Jul på skærmen', aktuelt: 'Aktuelt på DR', start: 'Kom godt i gang', naeste: 'Klar til næste alder', nyt: 'Nyt' };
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
  // Vidensider som statiske sider til søgemaskiner (indholdet hentes fra VIDEN i app.js).
  const appSrc = await readFile('beta/app.js', 'utf8');
  const blk = appSrc.slice(appSrc.indexOf('const SST ='), appSrc.indexOf('const TJEKKET'));
  const VIDEN = new Function(`${blk}; return VIDEN;`)();
  await rm('beta/viden', { recursive: true, force: true });
  for (const v of VIDEN) {
    const url = `${SITE}/beta/viden/${v.k}/`, d = `${v.kort}. Med kilder fra Sundhedsstyrelsen, Børns Vilkår, Medierådet og PEGI.`;
    const head = `<title>${esc(v.t)} – ${esc(v.kort.charAt(0).toLowerCase() + v.kort.slice(1))} | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(v.t)} – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/beta/og.png">`;
    const art = `<article class="seo"><p><a href="/beta/">skærmtjek</a> › Godt at vide</p><h1>${esc(v.t)}</h1><p>${esc(v.kort)}.</p>${v.afsnit.map((a) => `<h2>${esc(a.h)}</h2>${a.p.map((x) => `<p>${esc(x)}</p>`).join('')}${a.kilder.length ? `<p>Kilde: ${a.kilder.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join(' · ')}</p>` : ''}`).join('')}</article>`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head).replace('<p class="loading">Henter udvalg …</p>', art);
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir(`beta/viden/${v.k}`, { recursive: true });
    await writeFile(`beta/viden/${v.k}/index.html`, html);
  }
  // Skærmfri idéer (beta/aktiviteter.json) som én statisk side til søgemaskiner.
  const AK = JSON.parse(await readFile('beta/aktiviteter.json', 'utf8'));
  {
    const url = `${SITE}/beta/aktiviteter/`, d = `${AK.aktiviteter.length} skærmfri idéer til ét barn eller få børn derhjemme: ${AK.aktiviteter.slice(0, 4).map((x) => x.t).join(', ')} og flere. Med sikkerhedsråd fra Sikkerhedsstyrelsen.`;
    const head = `<title>Hvad laver vi i stedet? Skærmfri idéer til børn | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="Hvad laver vi i stedet? – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/beta/og.png">`;
    const src = (k) => AK.kilder[k] ? ` Kilde: <a href="${esc(AK.kilder[k][1])}">${esc(AK.kilder[k][0])}</a>` : '';
    const art = `<article class="seo"><p><a href="/beta/">skærmtjek</a> › Godt at vide</p><h1>Hvad laver vi i stedet?</h1><p>Skærmfri idéer til ét barn eller få børn derhjemme. Forslag fra Skærmtjek. Tiderne er vores skøn.</p>${AK.aktiviteter.map((x) => `<h2>${esc(x.t)}</h2><p>${esc(x.lead)} Ca. ${x.tid} min. I skal bruge: ${esc(x.ting)}.</p><ol>${x.trin.map(([h, t]) => `<li>${esc(h)}: ${esc(t)}</li>`).join('')}</ol>${x.sikkerhed.map((k) => `<p>Sikkerhed: ${esc(k.p)}${src(k.k)}</p>`).join('')}`).join('')}</article>`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head).replace('<p class="loading">Henter udvalg …</p>', art);
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir('beta/aktiviteter', { recursive: true });
    await writeFile('beta/aktiviteter/index.html', html);
  }
  const vurls = `<url><loc>${SITE}/beta/aktiviteter/</loc></url>` + VIDEN.map((v) => `<url><loc>${SITE}/beta/viden/${v.k}/</loc></url>`).join('');
  const urls = items.filter((i) => i.sl).map((i) => `<url><loc>${SITE}/beta/titel/${i.sl}/</loc>${i.ch ? `<lastmod>${String(i.ch).slice(0, 10)}</lastmod>` : ''}</url>`).join('');
  await writeFile('beta/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${vurls}${urls}</urlset>`);
  console.log(`build-titles: ${items.length} titelsider bygget`);
} catch (e) {
  console.log(`build-titles: sprunget over (${e.message})`);
}
