// Familie og vej videre (etape 4, 17.–19/12-2026): søskende, huskeliste og "Flere til N-årige på tjenesten". Indlæses før app.js og bruger dens funktioner, når siden kører.
// Alt gemmes kun på enheden (localStorage): ingen konto, ingen cookies, intet sendes til os.
//  - Søskende: 'alder' er barn 1, 'alder2' er barn 2. 'hvem' er, hvem udvalget vises til: '1', '2' eller 'begge'.
//  - Huskeliste: 'huskeliste' er titlernes id'er, nyeste først.
const lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const lsDel = k => { try { localStorage.removeItem(k); } catch {} };

// ---------- Søskende ----------
const getAge2 = () => { const a = +lsGet('alder2'); return a >= MIN_AGE && a <= 12 ? a : null; };
// Kun forælderens egne valg (ikke delte links eller lister pr. alder), og kun når de to aldre er forskellige.
const kidsOn = () => !SHARED && !SIDE_AGE && hasAge() && getAge2() != null && getAge2() !== getOwnAge();
const hvem = () => { const h = lsGet('hvem'); return h === '2' || h === 'begge' ? h : '1'; };
const kidAges = () => [getOwnAge(), getAge2()];
const kidsAge = () => { const [a, b] = kidAges(), h = hvem(); return h === '2' ? b : h === 'begge' ? Math.min(a, b) : a; };
// "Begge": udvalget bygges til den yngste, og titlen skal også passe til den ældste.
const bothAge = () => kidsOn() && hvem() === 'begge' ? Math.max(...kidAges()) : null;
const kidsTxt = () => { const [a, b] = kidAges().sort((x, y) => x - y); return `${a} og ${b} år`; };
const kidsPill = () => `<button class="agepill" data-agepick aria-haspopup="dialog" aria-label="Børnenes alder: ${kidsTxt()}. Skift alder"><span class="muted" style="font-size:12px;font-weight:600">Børn</span> ${kidsTxt()} ${chev}</button>`;
// Valg over udvalget: barn 1, barn 2 eller begge (titler, der passer til dem begge).
function kidsRow() {
  if (!kidsOn()) return '';
  const [a, b] = kidAges(), h = hvem(), btn = (k, t) => `<button class="chip" data-hvem="${k}" aria-pressed="${h === k}">${t}</button>`;
  return `<div class="kidsrow" role="group" aria-label="Vis udvalget til"><span class="lbl">Udvalg til</span>${btn('1', `${a} år`)}${btn('2', `${b} år`)}${btn('begge', 'Begge')}</div>`;
}
function bindKids(rerender) {
  app.querySelectorAll('[data-hvem]').forEach(b => b.onclick = () => { lsSet('hvem', b.dataset.hvem); rerender(); });
}
// I aldersvalget: barn 2, eller en knap til at tilføje en søskende.
const kidsSheet = b => b
  ? `<h3 class="kidh">Barn 2</h3>${ageGrid(b, true, 'age2', 'Søskendes alder')}<button type="button" class="linkbtn" data-nokid2 style="margin-top:10px">Fjern barn 2</button>`
  : `<div data-kid2box><button type="button" class="chip" data-addkid style="width:100%;margin-top:10px">+ Tilføj søskende</button></div>`;
function bindKidsSheet(d, rerender) {
  const pick2 = () => d.querySelectorAll('[data-age2]').forEach(x => x.onclick = () => {
    const ny = getAge2() == null; lsSet('alder2', x.dataset.age2); if (ny) lsSet('hvem', 'begge');
    d.close(); rerender(); if (ny && kidsOn()) toast(`Udvalget viser nu titler til både ${kidsTxt()}`);
  });
  pick2();
  const add = d.querySelector('[data-addkid]');
  if (add) add.onclick = () => { d.querySelector('[data-kid2box]').innerHTML = `<h3 class="kidh">Hvor gammel er søskende?</h3>${ageGrid(0, false, 'age2', 'Søskendes alder')}`; pick2(); d.querySelector('[data-age2]').focus(); };
  const rm = d.querySelector('[data-nokid2]');
  if (rm) rm.onclick = () => { lsDel('alder2'); lsDel('hvem'); d.close(); rerender(); };
}
// Titelsiden: dommen for hvert barn. Er dommen ens for begge, vises den én gang.
const kidOther = (it, age) => kidsOn() && it.a != null ? kidAges().filter(a => a !== age) : [];
function kidLabel(it, age, v) {
  const o = kidOther(it, age); if (!o.length) return '';
  const same = verdict(it, o[0]).t === v.t;
  return `<p class="kidlbl">${same ? `Jeres ${Math.min(age, o[0])}- og ${Math.max(age, o[0])}-årige` : `Jeres ${age}-årige`}</p>`;
}
function kidVerdicts(it, age, v) {
  return kidOther(it, age).map(a => { const w = verdict(it, a); if (w.t === v.t) return '';
    return `<p class="kidlbl">Jeres ${a}-årige</p><div class="verdict" style="background:${w.bg}"><span class="dot" aria-hidden="true" style="background:${w.dot};color:#fff;font-weight:800">${w.icon}</span><div><div style="font-weight:700;font-size:16px;color:${w.ink}">${esc(w.t)}</div><div style="font-size:12px;color:${w.ink}">${esc(w.sub)}</div></div></div>`; }).join('');
}
// Lister og søgning: en kort dom for hvert barn.
const kidPills = it => kidAges().sort((x, y) => x - y).map(a => { const sv = shortV(it, a); const t = sv.t.includes(`${a} år`) ? sv.t : `${a} år: ${sv.t}`; return `<span class="vpill ${sv.c}">${esc(t)}</span>`; }).join('');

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
  const hvem = bothAge() ? `${age}- og ${bothAge()}-årige` : `${age}-årige`;
  return `<a class="flere" href="/#/tjeneste/${p}">Flere til ${hvem} på ${esc(svc(p))} <span aria-hidden="true">→</span></a>`;
}
function tjenesteView(p) {
  if (!STREAM.includes(p) || !hasAge()) { location.hash = '#/'; return; }
  const age = getAge(), items = sortBy(paaTjeneste(p, age)), name = `Film og serier til ${bothAge() ? `${age}- og ${bothAge()}-årige` : `${age}-årige`} på ${svc(p)}`;
  document.title = `${name} – skærmtjek`;
  app.innerHTML = `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="/#/" onclick="if(document.referrer.includes(location.host)&&history.length>1){history.back();return false}" aria-label="Tilbage" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)">${backSvg}</a><h1 class="display" style="margin:0;font-size:26px;flex:1">${esc(name)}</h1>${agePill(age)}</header>
  ${kidsRow()}<p class="muted" style="margin:12px 20px">${items.length} ${items.length === 1 ? 'titel' : 'titler'} · sorteret efter ${SORTS[SORT].toLowerCase()}</p><div class="list">${items.map(li).join('') || '<p class="empty">Ingen titler til denne alder endnu.</p>'}</div>`;
  bindAge(() => tjenesteView(p));
  window.scrollTo(0, 0);
}
