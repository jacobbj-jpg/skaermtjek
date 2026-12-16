// "Hvad laver vi i stedet?": skærmfri aktiviteter (PO 16/12-2026).
// Data ligger i beta/aktiviteter.json, så indholdet senere kan flyttes ud til en egen platform.
// Bruger app, esc og backSvg fra app.js (indlæses efter denne fil, men før en visning kaldes).
// Regler: ingen aldersgrænser (ingen kilde), tid er vores skøn, sikkerhedsråd kun med navngiven kilde.
let AKT = null;
const AKT_F = { sted: '', tid: '', hvem: '' };
const aktData = () => AKT ? Promise.resolve(AKT) : fetch('/beta/aktiviteter.json', { cache: 'no-cache' }).then(r => r.json()).then(d => (AKT = d));
const aktSted = s => s === 'begge' ? 'Inde og ude' : s === 'inde' ? 'Inde' : 'Ude';
const aktHvem = h => h[0] === h[1] ? `${h[0]} barn` : `${h[0]}–${h[1]} børn`;
const aktKilde = (d, k) => { const s = d.kilder[k]; return s ? `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>` : ''; };
const aktMatch = a => (!AKT_F.sted || a.sted === AKT_F.sted || a.sted === 'begge')
  && (!AKT_F.tid || (AKT_F.tid === 'kort' ? a.tid <= 15 : a.tid > 15))
  && (!AKT_F.hvem || (AKT_F.hvem === 'en' ? a.hvem[0] === 1 : a.hvem[1] >= 2));
const AKT_VALG = [['sted', 'Sted', [['inde', 'Inde'], ['ude', 'Ude']]], ['tid', 'Tid', [['kort', 'Højst 15 min.'], ['lang', 'Længere']]], ['hvem', 'Hvem', [['en', 'Ét barn'], ['flere', 'Flere børn']]]];
const aktHead = (titel, tilbage) => `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="${tilbage}" aria-label="Tilbage" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)">${backSvg}</a><h1 class="display" style="margin:0;font-size:28px">${esc(titel)}</h1></header>`;
const aktTags = a => `<span class="akt-tags"><span>${aktSted(a.sted)}</span><span>ca. ${a.tid} min.</span><span>${aktHvem(a.hvem)}</span></span>`;

function aktListe(d) {
  const r = d.aktiviteter.filter(aktMatch);
  app.innerHTML = aktHead('Hvad laver vi i stedet?', '/beta/#/viden')
    + `<p class="muted" style="margin:6px 20px 0;font-size:15px;line-height:1.5">${d.aktiviteter.length} skærmfri idéer til ét barn eller få børn derhjemme. Vælg, hvad der passer lige nu.</p>
  <div class="akt-filter">${AKT_VALG.map(([k, l, o]) => `<div role="group" aria-label="${l}"><span class="lbl">${l}</span>${o.map(([v, t]) => `<button type="button" class="chip" data-k="${k}" data-v="${v}" aria-pressed="${AKT_F[k] === v}">${t}</button>`).join('')}</div>`).join('')}</div>
  <p class="muted" style="margin:4px 20px 0;font-size:13px">${r.length} af ${d.aktiviteter.length} idéer</p>
  <div class="glist">${r.map(a => `<a class="gcard" href="/beta/#/aktiviteter/${a.id}"><b>${esc(a.t)}</b><span class="akt-lead">${esc(a.lead)}</span>${aktTags(a)}</a>`).join('') || '<p class="empty">Ingen idéer passer. Fjern et valg.</p>'}</div>
  <section class="sec"><h2 class="display">Flere idéer og steder</h2><div class="glist" style="padding:0">${d.links.map(l => `<a class="gcard" href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.t)} ↗</b><span>${esc(l.d)}</span></a>`).join('')}</div></section>
  <p class="src" style="margin:20px">Forslag fra Skærmtjek. Tiderne er vores skøn. Vi skriver ingen aldersgrænser, fordi ingen kilde angiver dem: vælg sværhedsgrad efter barnet. Sikkerhedsråd har altid en navngiven kilde.</p>`;
  app.querySelectorAll('.akt-filter .chip').forEach(b => b.onclick = () => { const k = b.dataset.k; AKT_F[k] = AKT_F[k] === b.dataset.v ? '' : b.dataset.v; aktListe(d); });
  document.title = 'Hvad laver vi i stedet? Skærmfri idéer – skærmtjek';
}

function aktEn(d, a) {
  const NIV = ['Let', 'Mellem', 'Svær'];
  app.innerHTML = aktHead(a.t, '/beta/#/aktiviteter')
    + `<p style="margin:6px 20px 0;font-size:17px;line-height:1.5">${esc(a.lead)}</p>
  <p style="margin:10px 20px 0">${aktTags(a)}</p>
  <p class="muted" style="margin:10px 20px 0;font-size:15px"><b style="color:var(--ink)">I skal bruge:</b> ${esc(a.ting)}</p>
  <section class="sec om"><h2 class="display">Sådan gør I</h2><ol class="akt-trin">${a.trin.map(([h, p]) => `<li><b>${esc(h)}</b> ${esc(p)}</li>`).join('')}</ol></section>
  <section class="sec om"><h2 class="display">Vælg sværhedsgrad</h2>${a.niveau.map((t, i) => `<p><b>${NIV[i]}:</b> ${esc(t)}</p>`).join('')}</section>
  ${a.sikkerhed.length ? `<section class="sec om akt-sikker"><h2 class="display">Sikkerhed</h2>${a.sikkerhed.map(s => `<p>${esc(s.p)}</p><p class="src" style="margin:-6px 0 10px">Kilde: ${aktKilde(d, s.k)}</p>`).join('')}</section>` : ''}
  <p class="src" style="margin:20px">Forslag fra Skærmtjek. Om legen: ${esc(a.om)}${a.omk ? ` (${aktKilde(d, a.omk)})` : ''} Tiden er vores skøn.</p>
  <section class="sec"><h2 class="display">Flere idéer</h2><div class="glist" style="padding:0 0 20px">${d.aktiviteter.filter(x => x !== a).slice(0, 4).map(x => `<a class="gcard" href="/beta/#/aktiviteter/${x.id}"><b>${esc(x.t)}</b>${aktTags(x)}</a>`).join('')}</div></section>`;
  document.title = `${a.t} – skærmfri idé – skærmtjek`;
}

function aktivView(id) {
  aktData().then(d => {
    const a = d.aktiviteter.find(x => x.id === id);
    if (a) aktEn(d, a); else aktListe(d);
    window.scrollTo(0, 0);
  }).catch(() => { app.innerHTML = '<p class="empty">Kunne ikke hente idéerne. Prøv igen om lidt.</p>'; });
}
