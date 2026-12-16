// "Hvad laver vi i stedet?": skærmfri aktiviteter (PO 16/12-2026).
// Data ligger i beta/aktiviteter.json, så indholdet senere kan flyttes ud til en egen platform. Tegninger i aktiviteter-tegninger.js.
// Bruger app, esc og backSvg fra app.js (indlæses efter denne fil, men før en visning kaldes).
// Regler: ingen aldersgrænser (ingen kilde), tid er vores skøn, sikkerhedsråd kun med navngiven kilde.
let AKT = null;
const AKT_F = { sted: '', tid: '', hvem: '' };
const AKT_FARVE = ['#F27B5A', '#7A62C4', '#2F6B5A', '#3D7BD9', '#E0A21B'];
const aktData = () => AKT ? Promise.resolve(AKT) : fetch('/beta/aktiviteter.json', { cache: 'no-cache' }).then(r => r.json()).then(d => (AKT = d));
const aktSted = s => s === 'begge' ? 'Inde og ude' : s === 'inde' ? 'Inde' : 'Ude';
const aktHvem = h => h[0] === h[1] ? `${h[0]} barn` : `${h[0]}–${h[1]} børn`;
const aktKilde = (d, k) => { const s = d.kilder[k]; return s ? `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>` : ''; };
const aktFarve = (d, a) => AKT_FARVE[d.aktiviteter.indexOf(a) % AKT_FARVE.length];
const aktMatch = a => (!AKT_F.sted || a.sted === AKT_F.sted || a.sted === 'begge')
  && (!AKT_F.tid || (AKT_F.tid === 'kort' ? a.tid <= 15 : a.tid > 15))
  && (!AKT_F.hvem || (AKT_F.hvem === 'en' ? a.hvem[0] === 1 : a.hvem[1] >= 2));
const AKT_VALG = [['sted', 'Sted', [['inde', '🏠 Inde'], ['ude', '🌳 Ude']]], ['tid', 'Tid', [['kort', '⏱ Højst 15 min.'], ['lang', '⏳ Længere']]], ['hvem', 'Hvem', [['en', 'Ét barn'], ['flere', 'Flere børn']]]];
const aktTags = a => `<span class="akt-tags"><span>${aktSted(a.sted)}</span><span>ca. ${a.tid} min.</span><span>${aktHvem(a.hvem)}</span></span>`;
const aktTile = (d, a) => `<a class="akt-tile" href="/beta/#/aktiviteter/${a.id}" style="--c:${aktFarve(d, a)}"><span class="akt-pic">${tegn(TEGN[a.id]?.hero)}</span><span class="akt-tb"><b>${esc(a.t)}</b>${aktTags(a)}</span></a>`;

function aktListe(d) {
  const r = d.aktiviteter.filter(aktMatch);
  app.innerHTML = `<header class="akt-top"><a href="/beta/#/viden" aria-label="Tilbage" class="back">${backSvg}</a><h1 class="display">Hvad laver vi i stedet?</h1><p>${d.aktiviteter.length} skærmfri idéer til ét barn eller få børn derhjemme. Vælg, hvad der passer lige nu.</p><button type="button" class="akt-btn akt-lys" id="akt-tilf">🎲 Giv mig en tilfældig idé</button></header>
  <div class="akt-filter">${AKT_VALG.map(([k, l, o]) => `<div role="group" aria-label="${l}"><span class="lbl">${l}</span>${o.map(([v, t]) => `<button type="button" class="chip" data-k="${k}" data-v="${v}" aria-pressed="${AKT_F[k] === v}">${t}</button>`).join('')}</div>`).join('')}</div>
  <p class="muted" style="margin:4px 20px 0;font-size:13px" aria-live="polite">${r.length} af ${d.aktiviteter.length} idéer</p>
  <div class="akt-grid">${r.map(a => aktTile(d, a)).join('') || '<p class="empty">Ingen idéer passer. Fjern et valg.</p>'}</div>
  <section class="sec"><h2 class="display">Flere idéer og steder</h2><div class="glist" style="padding:0">${d.links.map(l => `<a class="gcard" href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.t)} ↗</b><span>${esc(l.d)}</span></a>`).join('')}</div></section>
  <p class="src" style="margin:20px">Forslag fra Skærmtjek. Tiderne er vores skøn. Vi skriver ingen aldersgrænser, fordi ingen kilde angiver dem: vælg sværhedsgrad efter barnet. Sikkerhedsråd har altid en navngiven kilde.</p>`;
  app.querySelectorAll('.akt-filter .chip').forEach(b => b.onclick = () => { const k = b.dataset.k; AKT_F[k] = AKT_F[k] === b.dataset.v ? '' : b.dataset.v; aktListe(d); });
  document.getElementById('akt-tilf').onclick = () => { const p = r.length ? r : d.aktiviteter; location.href = `/beta/#/aktiviteter/${p[Math.floor(Math.random() * p.length)].id}`; };
  document.title = 'Hvad laver vi i stedet? Skærmfri idéer – skærmtjek';
}

function aktEn(d, a) {
  const NIV = [['Let', '#7CC68A'], ['Mellem', '#F6C552'], ['Svær', '#F27B5A']], T = TEGN[a.id] || { trin: [] };
  app.innerHTML = `<div class="akt-en" style="--c:${aktFarve(d, a)}">
  <header class="akt-hero"><a href="/beta/#/aktiviteter" aria-label="Alle idéer" class="back">${backSvg}</a><div><span class="akt-kick">Skærmfri idé</span><h1 class="display">${esc(a.t)}</h1><p>${esc(a.lead)}</p>
  <div class="akt-facts"><span><small>Sted</small>${aktSted(a.sted)}</span><span><small>Tid (skøn)</small>ca. ${a.tid} min.</span><span><small>Hvem</small>${aktHvem(a.hvem)}</span><span><small>I skal bruge</small>${esc(a.ting)}</span></div></div>
  <div class="akt-art">${tegn(T.hero)}</div></header>
  <section class="sec"><h2 class="display">Sådan gør I</h2><div class="akt-steps"><div class="akt-stage" id="akt-stage"></div><div><div class="akt-num" id="akt-num"></div><h3 id="akt-st"></h3><p id="akt-sp" aria-live="polite"></p>
  <div class="akt-nav"><button type="button" class="akt-btn akt-g" id="akt-prev">Forrige</button><button type="button" class="akt-btn" id="akt-next">Næste</button><span class="akt-dots" id="akt-dots">${a.trin.map(() => '<i></i>').join('')}</span></div></div></div>
  <details class="akt-alle"><summary>Vis alle trin som liste</summary><ol>${a.trin.map(([h, p]) => `<li><b>${esc(h)}</b> ${esc(p)}</li>`).join('')}</ol></details></section>
  <section class="sec"><h2 class="display">Vælg sværhedsgrad</h2><div class="akt-niv">${a.niveau.map((t, i) => `<div><span class="akt-kick" style="background:${NIV[i][1]}">${NIV[i][0]}</span><p>${esc(t)}</p></div>`).join('')}</div></section>
  ${a.sikkerhed.length ? `<section class="sec"><div class="akt-sikker"><h2 class="display">Sikkerhed</h2>${a.sikkerhed.map(s => `<p>${esc(s.p)}</p><p class="src" style="margin:-4px 0 10px">Kilde: ${aktKilde(d, s.k)}</p>`).join('')}</div></section>` : ''}
  <p class="src" style="margin:16px 20px 0">Forslag fra Skærmtjek. Om legen: ${esc(a.om)}${a.omk ? ` (${aktKilde(d, a.omk)})` : ''} Tiden er vores skøn.</p>
  <section class="sec"><h2 class="display">Flere idéer</h2><div class="akt-grid" style="padding:0 0 20px">${d.aktiviteter.filter(x => x !== a).slice(0, 4).map(x => aktTile(d, x)).join('')}</div></section></div>`;
  let i = 0; const $ = id => document.getElementById(id), S = a.trin;
  const vis = () => { $('akt-stage').innerHTML = tegn(T.trin[i] || T.hero); $('akt-num').textContent = `Trin ${i + 1} af ${S.length}`; $('akt-st').textContent = S[i][0]; $('akt-sp').textContent = S[i][1];
    $('akt-prev').disabled = i === 0; $('akt-next').textContent = i === S.length - 1 ? 'Forfra' : 'Næste'; [...$('akt-dots').children].forEach((e, k) => e.className = k === i ? 'on' : ''); };
  $('akt-prev').onclick = () => { if (i > 0) { i--; vis(); } }; $('akt-next').onclick = () => { i = i === S.length - 1 ? 0 : i + 1; vis(); };
  vis();
  document.title = `${a.t} – skærmfri idé – skærmtjek`;
}

function aktivView(id) {
  aktData().then(d => {
    const a = d.aktiviteter.find(x => x.id === id);
    if (a) aktEn(d, a); else aktListe(d);
    window.scrollTo(0, 0);
  }).catch(() => { app.innerHTML = '<p class="empty">Kunne ikke hente idéerne. Prøv igen om lidt.</p>'; });
}
