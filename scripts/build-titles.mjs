// Bygger én statisk side pr. titel (beta/titel/<slug>/index.html, på siden /titel/<slug>/) ud fra katalog.json,
// så søgemaskiner og deling på fx Messenger kan se titel, alder og kort tekst.
// Web-appen (app.js) overtager siden, når den er indlæst. Kan kataloget ikke hentes (3 forsøg), stopper buildet med vilje:
// så beholder Netlify den forrige udgave i stedet for at udgive en side, hvor alle titler giver 404.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';

const DATA_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/katalog.json';
const SITE = 'https://skaermtjek.dk';
const INDEX = true; // siden er åben for søgemaskiner (facitliste med 0 afvigelser, 14/12-2026)
// Mappen beta/ udgives som sidens rod (publish = "beta" i netlify.toml), så beta/titel/x/ er skaermtjek.dk/titel/x/.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PLATFORM = { drtv: 'DR TV', netflix: 'Netflix', disney: 'Disney+', viaplay: 'Viaplay', tv2play: 'TV 2 Play', hbomax: 'HBO Max', skyshowtime: 'SkyShowtime', primevideo: 'Prime Video', appletv: 'Apple TV+', nordiskfilmplus: 'Nordisk Film+', filmstriben: 'Filmstriben', appstore: 'App Store', playstation: 'PlayStation', xbox: 'Xbox', nintendo: 'Nintendo Switch', pc: 'PC', youtube: 'YouTube', googleplay: 'Google Play', web: 'Hjemmeside' };
const KIND = { film: 'Film', serie: 'Serie', app: 'App', spil: 'Spil', kanal: 'YouTube-kanal' };
const BEST = { film: 'filmen', serie: 'serien', app: 'appen', spil: 'spillet', kanal: 'kanalen' };
const ROMAN = { II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
// Navne, forældre søger på: "GTA 6" for "Grand Theft Auto VI", plus aliaser fra kataloget.
// Apps med lange butiksnavne vises med det korte navn (kt, fra app.js' setKortNavne); butiksnavnet bliver et alias.
const vn = (it) => it.kt || it.t;
function aliases(it) {
  const out = new Set(it.al || []);
  if (it.kt) out.add(it.t);
  let t = vn(it).replace(/\b(II|III|IV|V|VI|VII|VIII|IX|X)\b\s*$/, (m) => ROMAN[m]);
  if (t !== vn(it)) out.add(t);
  if (/^Grand Theft Auto/i.test(it.t)) out.add(t.replace(/^Grand Theft Auto/i, 'GTA'));
  if (/^EA SPORTS FC/i.test(it.t)) out.add(it.t.replace(/^EA SPORTS /i, ''));
  out.delete(vn(it));
  return [...out].sort((a, b) => a.length - b.length).slice(0, 3);
}
const W = ['uhygge', 'vold', 'sprog', 'koeb_reklamer', 'kontakt_fremmede'];
const op = (it, k) => (it.e?.opmaerksom || []).filter((n) => n.kategori === k);
const lvl = (it, k) => (it.w || [])[W.indexOf(k)];
// Spørgsmål og svar til FAQ (vises på siden og som FAQPage-data). Kun svar, vi har kilder til.
function faq(it) {
  const t = vn(it), out = [], al = aliases(it);
  out.push([`Hvilken alder er ${t}${al.length ? ` (${al[0]})` : ''} til?`, `${ageText(it)}.${it.a >= 15 ? ` ${t} er ikke lavet til børn.` : ''}${it.e?.kort ? ' ' + it.e.kort : ''}`]);
  const kb = op(it, 'koeb_reklamer');
  if (kb.length) out.push([`Er der køb i ${t}?`, kb.map((n) => `${n.titel}: ${n.tekst || ''}`).join(' ')]);
  else if (it.kb != null) out.push([`Er der køb i ${t}?`, it.kb ? 'Ja, App Store oplyser køb i appen.' : 'Nej, App Store oplyser ingen køb i appen.']);
  const ko = op(it, 'kontakt_fremmede');
  if (ko.length) out.push([`Kan man chatte med fremmede i ${t}?`, ko.map((n) => `${n.titel}: ${n.tekst || ''}`).join(' ')]);
  const vo = [...op(it, 'vold'), ...op(it, 'uhygge')];
  if (vo.length) out.push([`Er ${t} voldsomt eller uhyggeligt?`, vo.map((n) => `${n.titel}: ${n.tekst || ''}`).join(' ')]);
  const sv = globalThis.SVAERHED?.[it.sl];
  if (sv) out.push([`Er ${t} svært for små børn?`, `${['', 'Nej, det er let at gå til.', 'Små børn har brug for hjælp fra en voksen.', 'Ja, det er for svært for de fleste børn under 7 år.'][sv[0]]} ${sv[1]}. Det er Skærmtjeks vurdering ud fra ${sv[2]}. Aldersmærket handler kun om indholdet.`]);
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

// Henter appens egne aldersregler fra beta/app.js, så listerne her og i appen altid udvælger ens.
function appKortNavne(src) {
  const m = ['APPNAVN', 'appNavn'].map((n) => src.match(new RegExp(`^const ${n} = .*$`, 'm'))?.[0]);
  const f = src.match(/^function setKortNavne\(items\) \{[\s\S]*?\n\}/m)?.[0];
  if (m.some((x) => !x) || !f) return () => {}; // fejler aldrig: så bruges butiksnavnene
  return new Function(`${m.join('\n')}\n${f}\nreturn setKortNavne;`)();
}
let uenig = () => false; // sættes fra app.js (uenigAlder), når den er læst
function appFns(src) {
  const pick = (re) => { const m = src.match(re); if (!m) throw new Error(`app.js mangler ${re}`); return m[0]; };
  const consts = ['MIN_AGE', 'WKEY', 'STAERK', 'asRen', 'navnAlder', 'ALDER_SET', 'uenigAlder', 'range', 'maxAge', 'minU', 'eff', 'svaer', 'forSvaer', 'fits', 'kendt', 'LISTENAVN', 'alderslister'].map((n) => pick(new RegExp(`^const ${n} = .*$`, 'm')));
  const merge = pick(/^function mergeW\(it\) \{[\s\S]*?\n\}/m);
  return new Function(`${consts.join('\n')}\n${merge}\nreturn { fits, kendt, mergeW, alderslister, uenigAlder };`)();
}
// DR's koder (MRAM-ALL, MRAM-07 ...) og Medierådets "A" skrives i almindelige ord, som i beta/app.js.
const asRen = (s) => String(s).replace(/(Medierådet via TMDB): A$/, '$1: tilladt for alle').replace(/(Medierådet via TMDB): (\d+)$/, '$1: fra $2 år').replace(/MRAM-ALL/g, 'for alle').replace(/MRAM-0?(\d+)/g, 'fra $1 år');
function ageText(it) {
  if (uenig(it)) return `Alderen er uklar: navnet og App Stores målalder (${it.mr[0]}–${it.mr[1]} år) passer ikke sammen`;
  const r = it.k === 'app' ? it.e?.app?.maalalder : null;
  if (r) return r[1] >= 99 ? `Lavet til børn og voksne fra ${r[0]} år` : `Lavet til ${r[0]}–${r[1]} år`;
  // Sociale medier: tjenestens egen grænse er mindst lige så høj som App Stores mærke og er den, der gælder.
  if (it.sm && it.sm[0] >= (it.a ?? 0)) return `Mindst ${it.sm[0]} år ifølge ${it.sm[2]}s egne vilkår (${asRen(it.as || 'App Store')})`.replace(/([sxz])s egne/, "$1' egne");
  if (it.a == null) return 'Ingen aldersmærkning';
  return it.a === 0 && it.k !== 'app' ? 'Mærket til alle' : `Mærket fra ${it.a} år (${asRen(it.as || '')})`;
}

// "aldersgrænse" (det, forældre søger på) bruges kun, når siden viser en mærkning, der gælder i Danmark
// (Medierådet, DR, PEGI, App Store). Kun udenlandske mærkninger, YouTube-kanaler og målaldre får "alder".
const harMaerke = (it) => it.a != null && !!it.as && /^(Mærket|Mindst)/.test(ageText(it)) && !/^(Ingen dansk|Tilladt for alle i DK, men|Europæiske|YouTube)/.test(it.as);
const emne = (it) => `${harMaerke(it) ? 'aldersgrænse' : 'alder'} og hvad forældre skal vide`;

function body(it, items, smlov, lister) {
  const e = it.e || {}, al = aliases(it);
  const list = (h, xs) => xs?.length ? `<h2>${h}</h2><ul>${xs.map((n) => `<li><b>${esc(n.titel || n)}</b>${n.tekst ? ` – ${esc(n.tekst)}` : ''}</li>`).join('')}</ul>` : '';
  const sim = similar(it, items);
  return `<article class="seo" data-id="${esc(it.id)}">
  <p><a href="/">skærmtjek</a> › ${esc(KIND[it.k] || '')}</p>
  <h1>${esc(vn(it))}${al.length ? ` (${esc(al.join(', '))})` : ''}: ${emne(it)}</h1>
  <p>${esc(KIND[it.k] || '')}${it.y ? ` · ${esc(it.y)}` : ''} · ${esc(ageText(it))}</p>
  <p>${esc(e.kort || it.s || it.d || '')}</p>
  ${it.sm ? smlov(it) : ''}
  ${(e.om || []).length ? `<h2>Om ${BEST[it.k] || 'titlen'}</h2>${e.om.map((x) => `<p>${esc(x)}</p>`).join('')}` : ''}
  ${(it.pl || []).length ? `<p>Findes på: ${[...new Set(it.pl.map((p) => PLATFORM[p.p] || p.p))].map(esc).join(', ')}</p>` : ''}
  ${(it.lk || []).length ? `<p>Kan lejes eller købes hos: ${esc(it.lk.join(', '))}</p>` : ''}
  ${list('Det gode', e.godt)}${list('Værd at vide', e.opmaerksom)}${list('Gør det trygt', e.tryg)}
  <h2>Spørgsmål fra forældre</h2>${faq(it).map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}
  ${sim.length ? `<h2>Lignende ${esc((KIND[it.k] || '').toLowerCase())}</h2><ul>${sim.map((x) => `<li><a href="/titel/${x.sl}/">${esc(vn(x))}</a> – ${esc(ageText(x))}</li>`).join('')}</ul>` : ''}
  ${lister.length ? `<h2>Find mere efter alder</h2><ul>${lister.map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul>` : ''}
</article>`;
}
// 404.html: Netlify viser den med svaret 404 på alle ukendte adresser. Den indlæser appen (se ukendtView i app.js).
try {
  const html = (await readFile('beta/index.html', 'utf8')).replace(/<!--forside-->[\s\S]*?<!--\/forside-->/, '')
    .replace(/<!--og-->[\s\S]*?<!--\/og-->/, '<meta name="robots" content="noindex">').replace(/<title>[^<]*<\/title>/, '<title>Siden findes ikke – skærmtjek</title>')
    .replace('<p class="loading">Henter udvalg …</p>', '<article class="seo" data-ukendt><h1>Siden findes ikke</h1><p>Adressen er forkert, eller siden er flyttet. <a href="/">Gå til forsiden</a></p></article>');
  await writeFile('beta/404.html', html);
} catch (e) { console.log(`build-titles: 404.html sprunget over (${e.message})`); }
try {
  let data;
  if (process.env.KATALOG_FILE) data = JSON.parse(await readFile(process.env.KATALOG_FILE, 'utf8'));
  else for (let n = 1; !data; n++) {
    try { const r = await fetch(DATA_URL); if (!r.ok) throw new Error(`katalog ${r.status}`); data = await r.json(); }
    catch (e) { if (n === 3) throw e; await new Promise((ok) => setTimeout(ok, 5000)); }
  }
  const { items } = data;
  if (!process.env.KATALOG_FILE && !(items?.length > 200)) throw new Error(`kataloget har kun ${items?.length ?? 0} titler`);
  const appSrc = await readFile('beta/app.js', 'utf8');
  await import('../beta/guider.js'); // sætter globalThis.GUIDER: de nyeste guider og temaerne
  await import('../beta/svaerhed.js'); // sætter globalThis.SVAERHED, som appens fits() bruger
  await import('../beta/kanaler.js');
  appKortNavne(appSrc)(items);
  uenig = appFns(appSrc).uenigAlder;
  // Vidensider og noten om 15-årsgrænsen skrives kun ét sted: i app.js.
  const blk = appSrc.slice(appSrc.indexOf('const SMLOV ='), appSrc.indexOf('const TJEKKET'));
  const { VIDEN, SMLOV, smlovEgen } = new Function(`${blk}; return { VIDEN, SMLOV, smlovEgen };`)();
  const smlov = (it) => `<h2>${esc(SMLOV.t)}</h2><p>${esc(SMLOV.kort)} ${esc(smlovEgen(it))}</p><p>Kilder: ${SMLOV.kilder.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join(' · ')}</p>`;
  // Forsidens egen tekst (<!--forside-->) hører kun til forsiden og fjernes fra alle andre sider.
  const tpl = (await readFile('beta/index.html', 'utf8')).replace(/<!--forside-->[\s\S]*?<!--\/forside-->/, '');
  // Titlens alderslister efter appens egne regler. Fejler det, bygges titelsiderne uden links.
  let lister = () => [];
  try { const F = appFns(appSrc); lister = (it) => { const x = { ...it }; F.mergeW(x); return F.alderslister(x); }; }
  catch (e) { console.log(`build-titles: links til alderslister sprunget over (${e.message})`); }
  await rm('beta/titel', { recursive: true, force: true });
  for (const it of items) {
    if (!it.sl) continue;
    const url = `${SITE}/titel/${it.sl}/`;
    const al = aliases(it), nm = al.length ? `${vn(it)} (${al[0]})` : vn(it);
    const desc = `${harMaerke(it) ? `Aldersgrænse for ${vn(it)}:` : `Hvilken alder er ${vn(it)} til?`} ${ageText(it)}. ${(it.e?.kort || it.s || '')}`.slice(0, 158);
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'FAQPage', mainEntity: faq(it).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'skærmtjek', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: vn(it), item: url }] }] };
    const head = `<title>${esc(nm)} – ${emne(it)} | skærmtjek</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(vn(it))} – skærmtjek">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(it.hero || it.img || SITE + '/og.png')}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head)
      .replace('<p class="loading">Henter udvalg …</p>', body(it, items, smlov, lister(it)));
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir(`beta/titel/${it.sl}`, { recursive: true });
    await writeFile(`beta/titel/${it.sl}/index.html`, html);
  }
  // Delbare lister: /liste/<se|apps|spil>/<alder>/ med egen forhåndsvisning (filtre ligger i ?-delen).
  const ROWS = { se: 'Film og serier', apps: 'Apps', kanaler: 'YouTube-kanaler', spil: 'Spil', jul: 'Jul på skærmen', aktuelt: 'Aktuelt på DR', start: 'Kom godt i gang', naeste: 'Klar til næste alder', nyt: 'Nyt',
    film: 'Film', serier: 'Serier', vinter: 'Vinterferie', paaske: 'Påskeferie', efteraar: 'Efterårsferie', sommer: 'Sommerferie', mgp: 'MGP', kvindevm: 'Fodbold', spoerger: 'Det spørger børnene om' };
  await rm('beta/liste', { recursive: true, force: true });
  for (const [k, name] of Object.entries(ROWS)) for (let a = 2; a <= 15; a++) {
    const t = `${name} til ${a}-årige`, d = `${k === 'spoerger' ? `Kendte titler, som er over ${a} år,` : `${name}, der passer til ${a} år,`} med officielle aldersmærkninger og kilder.`;
    const head = `<title>${esc(t)} | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<meta property="og:title" content="${esc(t)} – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">`;
    const html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head);
    await mkdir(`beta/liste/${k}/${a}`, { recursive: true });
    await writeFile(`beta/liste/${k}/${a}/index.html`, html);
  }
  // Vidensider som statiske sider til søgemaskiner (indholdet hentes fra VIDEN i app.js).
  await rm('beta/viden', { recursive: true, force: true });
  // Strukturerede data til Google: artikel, dato for kildetjek og brødkrummer.
  const ORG = { '@type': 'Organization', name: 'skærmtjek', url: `${SITE}/`, logo: `${SITE}/icon-512.png` };
  const TJEKKET = appSrc.match(/const TJEKKET = '([^']+)'/)[1];
  const MD = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const isoDato = (s) => { const [dag, md, aar] = s.split(' '), m = MD.indexOf(md.slice(0, 3)) + 1; if (!m) throw new Error(`ukendt dato: ${s}`); return `${aar}-${String(m).padStart(2, '0')}-${String(parseInt(dag, 10)).padStart(2, '0')}`; };
  const kruemmer = (...xs) => ({ '@type': 'BreadcrumbList', itemListElement: [['skærmtjek', `${SITE}/`], ...xs].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  const ldTag = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  for (const v of VIDEN) {
    const url = `${SITE}/viden/${v.k}/`, d = `${v.kort}. Kort svar til forældre med link til kilderne.`;
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': 'Article', headline: v.t, description: `${v.kort}.`, inLanguage: 'da', mainEntityOfPage: url, image: `${SITE}/og.png`, dateModified: isoDato(v.tjekket || TJEKKET), author: ORG, publisher: ORG,
        citation: [...new Set(v.afsnit.flatMap((a) => a.kilder.map((x) => x[1])))] },
      kruemmer(['Guider', `${SITE}/guider/`], [v.t, url]) ] };
    const head = `<title>${esc(GUIDER.sogetitel[v.k] || v.t)} | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(v.t)} – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/og.png">
${ldTag(ld)}`;
    const art = `<article class="seo"><p><a href="/">skærmtjek</a> › <a href="/guider/">Guider</a></p><h1>${esc(v.t)}</h1><p>${esc(v.kort)}.</p>${v.afsnit.map((a) => `<h2>${esc(a.h)}</h2>${a.p.map((x) => `<p>${esc(x)}</p>`).join('')}${a.kilder.length ? `<p>Kilde: ${a.kilder.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join(' · ')}</p>` : ''}`).join('')}${GUIDER.AFTALE_HOS.includes(v.k) ? '<p><a href="/skaermaftale/">Lav jeres egen skærmaftale, og print den gratis</a></p>' : ''}</article>`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head).replace('<p class="loading">Henter udvalg …</p>', art);
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir(`beta/viden/${v.k}`, { recursive: true });
    await writeFile(`beta/viden/${v.k}/index.html`, html);
  }
  // Guider: samlet side med forældrenes spørgsmål i temaer (samme indhold som guiderView i app.js).
  {
    const t = 'Guider til forældre om børn og skærm', d = 'Hvor meget skærm er okay? Bliver børn passive? Korte svar til forældre med kilder fra bl.a. Sundhedsstyrelsen, Børns Vilkår og Medierådet.';
    const head = `<title>${t} | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${SITE}/guider/">
<meta property="og:title" content="${t} – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/og.png">
${ldTag({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'CollectionPage', name: t, description: d, inLanguage: 'da', url: `${SITE}/guider/`, publisher: ORG,
    mainEntity: { '@type': 'ItemList', itemListElement: GUIDER.temaer.flatMap((x) => x[2]).map(([k, q], i) => ({ '@type': 'ListItem', position: i + 1, name: q, url: `${SITE}/viden/${k}/` })) } },
  kruemmer(['Guider', `${SITE}/guider/`]) ] })}`;
    const art = `<article class="seo"><p><a href="/">skærmtjek</a> › Guider</p><h1>${t}</h1>${GUIDER.temaer.map(([n, , xs]) => `<h2>${esc(n)}</h2><ul>${xs.map(([k, q]) => `<li><a href="/viden/${k}/">${esc(q)}</a></li>`).join('')}</ul>`).join('')}<p><a href="/skaermaftale/">Lav jeres egen skærmaftale, og print den gratis</a></p></article>`;
    let html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head).replace('<p class="loading">Henter udvalg …</p>', art);
    if (INDEX) html = html.replace('<meta name="robots" content="noindex">', '');
    await mkdir('beta/guider', { recursive: true });
    await writeFile('beta/guider/index.html', html);
  }
  // Lister pr. type og alder til søgemaskiner: /film-til-5-aarige/ osv. Samme udvalg som appens lister
  // (fits, mergeW og kendt hentes direkte fra app.js), sorteret efter "Mest kendte". Kun fakta: navn, år, mærkning og tjenester.
  const lurls = [];
  try {
  const F = appFns(appSrc);
  const alle = items.filter((it) => it.sl && !it.ks).map((it) => { const x = { ...it }; F.mergeW(x); return x; });
  const LISTER = { film: ['Film', 'film', ['film']], serier: ['Serier', 'serier', ['serie']], apps: ['Apps', 'apps', ['app']], spil: ['Spil', 'spil', ['spil']] };
  for (const [k, [Navn, navn, kinds]] of Object.entries(LISTER)) {
    for (let a = 2; a <= 15; a++) await rm(`beta/${k}-til-${a}-aarige`, { recursive: true, force: true });
    for (let a = 2; a <= 15; a++) {
      const xs = alle.filter((it) => kinds.includes(it.k) && F.fits(it, a) && !(a < 7 && (it.w || []).some((l) => l === 2)))
        .sort((x, y) => F.kendt(y, a) - F.kendt(x, a) || x.t.localeCompare(y.t, 'da'));
      const url = `${SITE}/${k}-til-${a}-aarige/`, t = `${Navn} til ${a}-årige`;
      const top = xs.slice(0, 3).map((x) => vn(x)).join(', ');
      const d = `${xs.length} ${navn}, der passer til ${a} år ifølge den officielle aldersmærkning${top ? `, fx ${top}` : ''}. Med kilder og hvor de findes.`.slice(0, 158);
      const nok = xs.length >= 5; // tynde lister indekseres ikke
      const head = `<title>${esc(t)}: ${xs.length} ${esc(navn)} med aldersmærkning | skærmtjek</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(t)} – skærmtjek">
<meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">${nok ? '' : '\n<meta name="robots" content="noindex">'}`;
      const li = (x) => `<li><a href="/titel/${x.sl}/">${esc(vn(x))}</a>${x.y ? ` (${esc(x.y)})` : ''} – ${esc(ageText(x))}${(x.pl || []).length ? ` · ${[...new Set(x.pl.map((p) => PLATFORM[p.p] || p.p))].slice(0, 3).map(esc).join(', ')}` : ''}</li>`;
      const andre = Object.entries(LISTER).filter(([kk]) => kk !== k).map(([kk, [N]]) => `<a href="/${kk}-til-${a}-aarige/">${esc(N)} til ${a}-årige</a>`).join(' · ');
      const aldre = Array.from({ length: 11 }, (_, i) => i + 2).filter((b) => b !== a).map((b) => `<a href="/${k}-til-${b}-aarige/">${b} år</a>`).join(' · ');
      const art = `<article class="seo"><p><a href="/">skærmtjek</a> › ${esc(Navn)}</p><h1>${esc(t)}</h1>
<p>${xs.length} ${esc(navn)}, der passer til ${a} år ifølge den officielle aldersmærkning (${kinds.includes('app') ? 'App Store' : kinds.includes('spil') ? 'PEGI og App Store' : 'dansk mærkning og DR'}). Titler med stærke advarsler om fx uhygge eller vold er ikke med under 7 år.${(k === 'spil' || k === 'apps') && a < 7 ? ` Det er ${navn}, vi vurderer som for svære til små børn, heller ikke.` : ''} Vælg en titel for at se indhold, kilder og hvor den findes.</p>
<ul>${xs.map(li).join('')}</ul>
<p>Andre lister: ${andre}</p><p>${esc(Navn)} til andre aldre: ${aldre}</p>
<p><a href="/guider/">Guider til forældre om børn og skærm</a> · <a href="/#/om/metode">Sådan vurderer vi</a></p></article>`;
      const html = tpl.replace(/<!--og-->[\s\S]*?<!--\/og-->/, '').replace(/<title>[^<]*<\/title>/, head).replace('<p class="loading">Henter udvalg …</p>', art);
      await mkdir(`beta/${k}-til-${a}-aarige`, { recursive: true });
      await writeFile(`beta/${k}-til-${a}-aarige/index.html`, html);
      if (nok) lurls.push(`<url><loc>${url}</loc></url>`);
    }
  }
  } catch (e) {
    console.log(`build-titles: lister pr. alder sprunget over (${e.message})`);
  }
  const vurls = `<url><loc>${SITE}/</loc></url>` + `<url><loc>${SITE}/guider/</loc></url><url><loc>${SITE}/skaermaftale/</loc></url>` + lurls.join('') + VIDEN.map((v) => `<url><loc>${SITE}/viden/${v.k}/</loc></url>`).join('');
  const urls = items.filter((i) => i.sl).map((i) => `<url><loc>${SITE}/titel/${i.sl}/</loc>${i.ch ? `<lastmod>${String(i.ch).slice(0, 10)}</lastmod>` : ''}</url>`).join('');
  await writeFile('beta/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${vurls}${urls}</urlset>`);
  console.log(`build-titles: ${items.length} titelsider bygget`);
} catch (e) {
  console.error(`build-titles: stoppet, den forrige udgave bliver liggende (${e.message})`);
  process.exitCode = 1;
}
