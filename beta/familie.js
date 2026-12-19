// Familie og vej videre (etape 4, 17.–19/12-2026): søskende, huskeliste og "Flere til N-årige på tjenesten". Indlæses før app.js og bruger dens funktioner, når siden kører.
// Alt gemmes kun på enheden (localStorage): ingen konto, ingen cookies, intet sendes til os.
//  - Søskende: 'alder' er barn 1, 'alder2' og 'alder3' er søskende. 'hvem' er, hvem udvalget vises til: '1', '2', '3' eller 'begge' (alle).
//  - Huskeliste: 'huskeliste' er titlernes id'er, nyeste først.
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch {} };

// ---------- Søskende ----------
// Op til tre børn (PO 19/12): 'alder' er barn 1, 'alder2' og 'alder3' er søskende. Aldre fra 2 til 15 år.
const KIDS_MAX = 3;
const okAge = v => { const a = +v; return v != null && a >= MIN_AGE && a <= MAX_AGE ? a : null; };
const kidAt = n => n === 1 ? getOwnAge() : okAge(lsGet('alder' + n));
const getAge2 = () => kidAt(2);
const kidNums = () => [1, 2, 3].filter(n => kidAt(n) != null);
// Børnenes forskellige aldre, yngste først (tvillinger tæller én gang).
const kidAges = () => [...new Set(kidNums().map(kidAt))].sort((x, y) => x - y);
// Kun forælderens egne valg (ikke delte links eller lister pr. alder), og kun når der er mindst to forskellige aldre.
const kidsOn = () => !SHARED && !SIDE_AGE && hasAge() && kidAges().length > 1;
// 'hvem': '1', '2', '3' (et bestemt barn) eller 'begge' (alle børnene; navnet er bevaret fra to børn).
const hvem = () => { const h = lsGet('hvem'); return h === 'begge' || (/^[23]$/.test(h || '') && kidAt(+h) != null) ? h : '1'; };
const kidsAge = () => { const h = hvem(); return h === 'begge' ? kidAges()[0] : kidAt(+h); };
// "Alle": udvalget bygges til den yngste, og titlen skal også passe til den ældste (og dermed til dem imellem).
const bothAge = () => kidsOn() && hvem() === 'begge' ? kidAges().at(-1) : null;
// Det barn, en ny alder i hurtigvalget gemmes på: det viste barn, eller den yngste ved "Alle".
const kidKey = () => { const h = hvem(), n = h === 'begge' ? kidNums().find(n => kidAt(n) === kidAges()[0]) : +h; return n === 1 ? 'alder' : 'alder' + n; };
const ogListe = xs => xs.length < 2 ? String(xs[0]) : `${xs.slice(0, -1).join(', ')} og ${xs.at(-1)}`;
const aarige = xs => xs.length < 2 ? `${xs[0]}-årige` : `${xs.slice(0, -1).map(a => a + '-').join(', ')} og ${xs.at(-1)}-årige`;
const hvemTxt = age => bothAge() ? aarige(kidAges()) : `${age}-årige`;
const kidsTxt = () => `${ogListe(kidAges())} år`;
const kidsPill = () => `<button class="agepill" data-agepick aria-haspopup="dialog" aria-label="Børn ${kidsTxt()} – skift alder"><span class="muted" style="font-size:12px;font-weight:600">Børn</span> ${kidsTxt()} ${chev}</button>`;
// Valg over udvalget: et af børnene eller alle (titler, der passer til dem alle).
function kidsRow() {
  if (!kidsOn()) return '';
  const h = hvem(), cur = h === 'begge' ? null : kidAt(+h), seen = new Set(), ages = kidAges();
  const btns = kidNums().map(n => ({ n, a: kidAt(n) })).filter(x => !seen.has(x.a) && seen.add(x.a)).sort((x, y) => x.a - y.a)
    .map(x => `<button class="chip" data-hvem="${x.n}" aria-pressed="${x.a === cur}">${x.a} år</button>`).join('');
  return `<div class="kidsrow" role="group" aria-label="Vis udvalget til"><span class="lbl">Udvalg til</span>${btns}<button class="chip" data-hvem="begge" aria-pressed="${h === 'begge'}">${ages.length > 2 ? 'Alle' : 'Begge'}</button></div>`;
}
function bindKids(rerender) {
  app.querySelectorAll('[data-hvem]').forEach(b => b.onclick = () => { lsSet('hvem', b.dataset.hvem); rerender(); });
}
// I aldersvalget: barn 2 og 3, og en knap til at tilføje en søskende (højst tre børn).
function kidsSheet() {
  const ns = kidNums().filter(n => n > 1), next = ns.length + 2;
  return ns.map(n => `<h3 class="kidh">Barn ${n}</h3>${ageGrid(kidAt(n), true, 'age' + n, `Alder på barn ${n}`)}<button type="button" class="linkbtn" data-rmkid="${n}" style="margin-top:10px">Fjern barn ${n}</button>`).join('')
    + (next <= KIDS_MAX ? `<div data-kidbox><button type="button" class="chip" data-addkid="${next}" style="width:100%;margin-top:10px">+ Tilføj søskende</button></div>` : '');
}
function bindKidsSheet(d, rerender) {
  const pick = n => d.querySelectorAll(`[data-age${n}]`).forEach(x => x.onclick = () => {
    const ny = kidAt(n) == null; lsSet('alder' + n, x.dataset['age' + n]); if (ny) lsSet('hvem', 'begge');
    d.close(); rerender(); if (ny && kidsOn()) toast(`Udvalget viser nu titler, der passer til jeres ${aarige(kidAges())}`);
  });
  for (let n = 2; n <= KIDS_MAX; n++) pick(n);
  const add = d.querySelector('[data-addkid]');
  if (add) add.onclick = () => { const n = +add.dataset.addkid; d.querySelector('[data-kidbox]').innerHTML = `<h3 class="kidh">Hvor gammel er søskende?</h3>${ageGrid(0, false, 'age' + n, 'Søskendes alder')}`; pick(n); d.querySelector(`[data-age${n}]`).focus(); };
  d.querySelectorAll('[data-rmkid]').forEach(rm => rm.onclick = () => {
    const n = +rm.dataset.rmkid, h = lsGet('hvem');
    // Barn 3 rykker op som barn 2, så numrene altid er 1, 2, 3 uden huller.
    if (n === 2 && kidAt(3) != null) { lsSet('alder2', lsGet('alder3')); lsDel('alder3'); if (h === '3') lsSet('hvem', '2'); else if (h === '2') lsDel('hvem'); }
    else { lsDel('alder' + n); if (h === String(n)) lsDel('hvem'); }
    if (kidNums().length < 2) lsDel('hvem');
    d.close(); rerender();
  });
}
// Titelsiden: dommen for hvert barn. Børn med samme dom vises samlet.
const kidOther = (it, age) => kidsOn() && it.a != null ? kidAges().filter(a => a !== age) : [];
function kidLabel(it, age, v) {
  const o = kidOther(it, age); if (!o.length) return '';
  return `<p class="kidlbl">Jeres ${aarige([age, ...o.filter(a => verdict(it, a).t === v.t)].sort((x, y) => x - y))}</p>`;
}
function kidVerdicts(it, age, v) {
  return kidOther(it, age).map(a => { const w = verdict(it, a); if (w.t === v.t) return '';
    return `<p class="kidlbl">Jeres ${a}-årige</p><div class="verdict" style="background:${w.bg}"><span class="dot" aria-hidden="true" style="background:${w.dot};color:#fff;font-weight:800">${w.icon}</span><div><div style="font-weight:700;font-size:16px;color:${w.ink}">${esc(w.t)}</div><div style="font-size:12px;color:${w.ink}">${esc(w.sub)}</div></div></div>`; }).join('');
}
// Lister og søgning: en kort dom for hvert barn.
const kidPills = it => kidAges().map(a => { const sv = shortV(it, a); const t = sv.t.includes(`${a} år`) ? sv.t : `${a} år: ${sv.t}`; return `<span class="vpill ${sv.c}">${esc(t)}</span>`; }).join('');

// ---------- Huskeliste ----------
const husk = () => { try { const a = JSON.parse(lsGet('huskeliste')); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch { return []; } };
const isHusket = id => husk().includes(id);
function toggleHusk(id) { const a = husk(), i = a.indexOf(id); if (i < 0) a.unshift(id); else a.splice(i, 1); lsSet('huskeliste', JSON.stringify(a.slice(0, 300))); return i < 0; }
const heart = on => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 20s-7-4.4-9.2-9A5 5 0 0112 6a5 5 0 019.2 5C19 15.6 12 20 12 20z"/></svg>`;
const huskBtn = it => { const on = isHusket(it.id); return `<button class="chip huskbtn" data-husk aria-pressed="${on}">${heart(on)}<span>${on ? 'På huskelisten' : 'Husk'}</span></button>`; };
function bindHusk(it) {
  const b = app.querySelector('[data-husk]'); if (!b) return;
  b.onclick = () => { const on = toggleHusk(it.id); b.outerHTML = huskBtn(it); bindHusk(it); toast(on ? 'Gemt på huskelisten' : 'Fjernet fra huskelisten'); };
}
const huskItems = () => { const by = new Map(DB.alle.map(x => [x.id, x])); return husk().map(id => by.get(id)).filter(Boolean); };
// Forsiden: en lille hylde øverst, når der er noget på listen.
function huskShelf() {
  const items = huskItems(); if (!items.length) return '';
  return `<section class="row"><div class="row-h"><span class="badge" aria-hidden="true" style="background:var(--coral);color:#fff">${heart(true)}</span><h2 class="display">Jeres huskeliste</h2><a href="/#/huskeliste">Se alle</a></div><div class="rail">${items.slice(0, 12).map(tile).join('')}</div></section>`;
}
function huskView() {
  const items = huskItems(), gone = husk().length - items.length;
  document.title = 'Huskeliste – skærmtjek';
  app.innerHTML = `<header style="padding:22px 20px 0;display:flex;align-items:center;justify-content:space-between;gap:12px"><h1 class="display" style="margin:0;font-size:32px">Huskeliste</h1>${hasAge() ? agePill(getAge()) : ''}</header>
  <p class="muted" style="margin:6px 20px 0;font-size:14px">Titler, I vil prøve. Listen gemmes kun på denne enhed, uden konto.</p>
  ${items.length ? `<div class="list" style="margin-top:16px">${items.map(it => `<div class="hrow">${li(it)}<button type="button" class="sheetx" data-unhusk="${esc(it.id)}" aria-label="Fjern ${esc(kortTitel(it.t))} fra huskelisten"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('')}</div>`
    : `<p class="empty">Huskelisten er tom. Tryk på <b>${heart(false)} Husk</b> på en titel for at gemme den her, fx til weekenden.</p>`}
  ${gone > 0 ? `<p class="muted" style="margin:12px 20px 0;font-size:13px">${gone === 1 ? '1 titel' : `${gone} titler`} på listen er ikke længere med i kataloget.</p>` : ''}`;
  app.querySelectorAll('[data-unhusk]').forEach(b => b.onclick = () => { toggleHusk(b.dataset.unhusk); huskView(); toast('Fjernet fra huskelisten'); });
  bindAge(huskView);
  window.scrollTo(0, 0);
}

// ---------- Vej videre fra en titel ----------
// Film og serier: "Flere til 6-årige på Netflix" viser det, der passer til alderen på samme tjeneste.
// Forælderens egne "Tilpas"-valg (jeres tjenester) ændres ikke; listen viser kun den ene tjeneste.
const paaTjeneste = (p, age) => { const b = bothAge(); return picks(['film', 'serie'], age).filter(x => (x.pl || []).some(y => y.p === p) && (!b || fits(x, b))); };
function flereLink(it) {
  if (!hasAge() || SHARED || !isSee(it)) return '';
  const age = getAge(), p = ((it.pl || []).find(x => MINE.includes(x.p)) || (it.pl || [])[0] || {}).p;
  if (!STREAM.includes(p) || paaTjeneste(p, age).filter(x => x.id !== it.id).length < 3) return '';
  return `<a class="flere" href="/#/tjeneste/${p}">Flere til ${hvemTxt(age)} på ${esc(svc(p))} <span aria-hidden="true">→</span></a>`;
}
function tjenesteView(p) {
  if (!STREAM.includes(p) || !hasAge()) { location.hash = '#/'; return; }
  const age = getAge(), items = sortBy(paaTjeneste(p, age)), name = `Film og serier til ${hvemTxt(age)} på ${svc(p)}`;
  document.title = `${name} – skærmtjek`;
  app.innerHTML = `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="/#/" onclick="if(document.referrer.includes(location.host)&&history.length>1){history.back();return false}" aria-label="Tilbage" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)">${backSvg}</a><h1 class="display" style="margin:0;font-size:26px;flex:1">${esc(name)}</h1>${agePill(age)}</header>
  ${kidsRow()}<p class="muted" style="margin:12px 20px">${items.length} ${items.length === 1 ? 'titel' : 'titler'} · sorteret efter ${SORTS[SORT].toLowerCase()}</p><div class="list">${items.map(li).join('') || '<p class="empty">Ingen titler til denne alder endnu.</p>'}</div>`;
  bindAge(() => tjenesteView(p));
  window.scrollTo(0, 0);
}
