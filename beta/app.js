// skærmtjek web-app (beta). Læser det månedlige dataudtræk og viser udvalg, søgning og titelsider.
const DATA_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/katalog.json';
const app = document.getElementById('app');
let DB = null;

const PALETTE = [['#8FC1E3','#3F7FB8'],['#F4B6C2','#D6698F'],['#F6C552','#E08A2E'],['#B9D59A','#6E9E4A'],['#B7A6E0','#7A62C4'],['#F7A48C','#E0503A'],['#A8D8D2','#3E8E8A'],['#F3D3A6','#C98A3B']];
const PLATFORM = { drtv:'DR TV · gratis', netflix:'Netflix', disney:'Disney+', viaplay:'Viaplay', tv2play:'TV 2 Play', hbomax:'HBO Max', skyshowtime:'SkyShowtime', appstore:'App Store' };
const WATCH = ['Uhygge','Vold','Sprog','Køb og reklamer','Kontakt med fremmede'];
const WATCH_ICON = [['!','#E8E1F7','#5B46A8'],['✕','#FBE0D8','#B4472D'],['“','#DCEBF6','#2F6C99'],['kr','#FDEBC4','#7A4E00'],['@','#E4F1EC','#2F6B5A']];
const POS = { laererigt:'Lærerigt', roligt_tempo:'Roligt tempo', faelles:'Godt sammen' };
const LEVEL = ['Intet','Lidt','Tydeligt'];
const ROWS = [ { key:'se', name:'Se', kinds:['film','serie'], color:'#2F6B5A', icon:'▶' }, { key:'apps', name:'Apps', kinds:['app'], color:'#F27B5A', icon:'◆' }, { key:'spil', name:'Spil', kinds:['spil'], color:'#7A62C4', icon:'●' } ];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'oe').replace(/å/g,'aa').normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const hash = s => [...s].reduce((h,c) => (h*31 + c.charCodeAt(0)) >>> 0, 7);
const colors = it => PALETTE[hash(it.id) % PALETTE.length];
const getAge = () => { try { return +localStorage.getItem('alder') || 3; } catch { return 3; } };
const setAge = a => { try { localStorage.setItem('alder', a); } catch {} };
const ageText = it => it.a == null ? 'Ukendt' : it.k === 'app' ? `${it.a}+` : it.a === 0 ? 'For alle' : `${it.a}+`;
// App Store 4+ betyder 'intet anstødeligt indhold' og bruges for alle aldre.
const eff = it => (it.k === 'app' && it.a === 4) ? 0 : it.a;
const fmtDate = d => d ? new Date(d).toLocaleDateString('da-DK', { day:'numeric', month:'short', year:'numeric' }) : '';

function verdict(it, age) {
  if (it.a == null) return { t:'Ingen aldersmærkning', sub:'Vurder selv ud fra beskrivelsen', bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'?' };
  if (eff(it) > age) return { t:`Vent til ${it.a} år`, sub:`Mærket fra ${it.a} år`, bg:'var(--coral-soft)', dot:'var(--coral)', ink:'#8A2F17', icon:'✋' };
  if ((it.w || []).some(l => l === 2)) return { t:`Se sammen med ${age}-årige`, sub:'Har tydelige opmærksomhedspunkter', bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'♥' };
  return { t:`Trygt valg til ${age} år`, sub: it.k === 'app' ? `App Store: ${it.a}+` : it.a === 0 ? 'Mærket til alle' : `Mærket fra ${it.a} år`, bg:'var(--green-soft)', dot:'var(--green)', ink:'#1F4D40', icon:'✓' };
}
function score(it, age) { return (it.p.length * 2) + (it.da ? 1 : 0) + (it.s ? 1 : 0) - Math.max(0, age - (eff(it) ?? age)) * 0.15 - ((it.w || []).filter(l => l === 2).length * 3); }
function picks(kinds, age) {
  return DB.items.filter(it => kinds.includes(it.k) && it.a != null && eff(it) <= age && !(age < 7 && (it.w || []).some(l => l === 2)))
    .sort((a,b) => score(b, age) - score(a, age) || a.t.localeCompare(b.t, 'da'));
}
function tagline(it) {
  const bits = [];
  if (it.k === 'app') { if (it.da) bits.push('Dansk'); if (it.pr) bits.push(it.pr === '0,00 kr.' || /gratis|free/i.test(it.pr) ? 'Gratis at hente' : it.pr); }
  else { const p = (it.pl || [])[0]; if (p) bits.push(PLATFORM[p.p] || p.p); }
  if (it.p[0]) bits.unshift(POS[it.p[0]]);
  return bits.slice(0, 2).join(' · ');
}
function art(it, extra = '') {
  const [bg, sh] = colors(it);
  return `<div class="art" style="background:${bg}${extra}"><i style="left:18px;bottom:-26px;width:96px;height:96px;background:${sh}"></i><i style="right:16px;top:18px;width:30px;height:30px;border-radius:9px;background:rgba(255,255,255,.55)"></i>`;
}
const tile = it => `<a class="tile" href="#/t/${it.id}">${art(it)}<em class="age">${ageText(it)}</em></div><b>${esc(it.t)}</b><span>${esc(tagline(it))}</span></a>`;
const li = it => `<a class="li" href="#/t/${it.id}">${art(it)}</div><div><b>${esc(it.t)}</b><span>${esc(ageText(it))} · ${esc(tagline(it))}</span></div></a>`;

function ageChips(age) {
  return `<div class="rail" style="margin-top:20px" role="group" aria-label="Barnets alder">${[1,2,3,4,5,6,7,8,9,10,11,12].map(a => `<button class="chip" data-age="${a}" aria-pressed="${a === age}">${a} år</button>`).join('')}</div>`;
}
function home() {
  const age = getAge();
  const rows = ROWS.map(r => ({ ...r, items: picks(r.kinds, age).slice(0, 12) })).filter(r => r.items.length);
  app.innerHTML = `
  <div aria-hidden="true" style="position:absolute;top:-90px;right:-70px;width:240px;height:240px;border-radius:50%;background:var(--sun);opacity:.55"></div>
  <div aria-hidden="true" style="position:absolute;top:60px;right:40px;width:70px;height:70px;border-radius:50%;background:var(--coral);opacity:.8"></div>
  <header style="position:relative;padding:22px 20px 0"><span class="display" style="font-size:22px">skærmtjek</span></header>
  <section style="position:relative;padding:34px 20px 0"><p style="margin:0 0 6px;font-size:14px;font-weight:600;color:var(--green)">Udvalg til jer</p>
  <h1 class="display" style="margin:0;font-size:38px;line-height:1.02;max-width:300px">Godt til en <span style="white-space:nowrap">${age}-årig</span></h1></section>
  ${ageChips(age)}
  <form class="search" action="#/soeg" onsubmit="location.hash='#/soeg/'+encodeURIComponent(this.q.value);return false"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#5C665F" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><label for="q" style="position:absolute;left:-9999px">Søg</label><input id="q" name="q" placeholder="Er det okay? Søg en titel" autocomplete="off"></form>
  ${rows.map(r => `<section><div class="row-h"><span class="badge" aria-hidden="true" style="background:${r.color};color:#fff;font-weight:800;font-size:14px">${r.icon}</span><h2 class="display">${r.name}</h2><a href="#/liste/${r.key}">Se alle</a></div><div class="rail">${r.items.map(tile).join('')}</div></section>`).join('') || `<p class="empty">Intet udvalg til denne alder endnu.</p>`}
  <p class="muted" style="margin:28px 20px 0">Opdateret ${fmtDate(DB.updated)}</p>`;
  app.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { setAge(+b.dataset.age); home(); });
}
function listView(key) {
  const r = ROWS.find(x => x.key === key) || ROWS[0]; const age = getAge(); const items = picks(r.kinds, age);
  app.innerHTML = `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="#/" aria-label="Tilbage" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)">${backSvg}</a><h1 class="display" style="margin:0;font-size:28px">${r.name} til ${age} år</h1></header>
  ${ageChips(age)}<p class="muted" style="margin:14px 20px 12px">${items.length} titler</p><div class="list">${items.map(li).join('') || '<p class="empty">Ingen titler endnu.</p>'}</div>`;
  app.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { setAge(+b.dataset.age); listView(key); });
}
function searchView(q = '') {
  app.innerHTML = `<header style="padding:22px 20px 0"><h1 class="display" style="margin:0;font-size:32px">Søg</h1><p class="muted" style="margin:6px 0 0">Film, serier og apps</p></header>
  <div class="search"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#5C665F" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><label for="q2" style="position:absolute;left:-9999px">Søg</label><input id="q2" placeholder="Fx Bluey, LEGO, Pokémon" value="${esc(q)}" autocomplete="off"></div>
  <div id="res" class="list" style="margin-top:16px"></div>`;
  const inp = document.getElementById('q2'), res = document.getElementById('res');
  const run = () => { const n = norm(inp.value); if (n.length < 2) { res.innerHTML = '<p class="empty">Skriv mindst to bogstaver.</p>'; return; }
    const hits = DB.items.filter(it => norm(it.t).includes(n) || (it.al || []).some(a => norm(a).includes(n))).sort((a,b) => (norm(a.t).startsWith(n) ? -1 : 0) - (norm(b.t).startsWith(n) ? -1 : 0)).slice(0, 40);
    res.innerHTML = hits.length ? hits.map(li).join('') : `<p class="empty">Ingen titler fundet for "${esc(inp.value)}".<br>Vi tilføjer nye titler hver måned.</p>`; };
  inp.oninput = run; run(); if (!q) inp.focus();
}
const backSvg = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E2A24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
function titleView(id) {
  const it = DB.items.find(x => x.id === id); if (!it) { app.innerHTML = '<p class="empty">Titlen findes ikke.</p>'; return; }
  const age = getAge(), v = verdict(it, age), [bg, sh] = colors(it);
  const meta = [it.k === 'app' ? 'App' : it.k === 'film' ? 'Film' : it.k === 'serie' ? 'Serie' : 'Spil', it.c, it.y].filter(Boolean).join(' · ');
  const pl = (it.pl || [])[0];
  const watch = (it.w || []).map((l, i) => ({ l, i })).filter(x => !(x.i === 4 && it.k !== 'app' && it.k !== 'spil'));
  const pos = [...it.p.map(k => POS[k]), ...(it.da ? ['Dansk'] : [])];
  const similar = picks([it.k === 'film' || it.k === 'serie' ? 'film' : it.k, it.k === 'film' || it.k === 'serie' ? 'serie' : it.k], age).filter(x => x.id !== it.id && x.p.some(p => it.p.includes(p))).slice(0, 8);
  app.innerHTML = `
  <section class="hero" style="background:${bg}"><div aria-hidden="true" style="position:absolute;left:-40px;bottom:-80px;width:260px;height:260px;border-radius:50%;background:${sh}"></div><div aria-hidden="true" style="position:absolute;right:36px;top:90px;width:92px;height:92px;border-radius:50%;background:var(--sun)"></div>
  <a href="javascript:history.length>1?history.back():location.hash='#/'" aria-label="Tilbage" class="back">${backSvg}</a></section>
  <section class="card"><div><h1 class="display" style="margin:0;font-size:32px;line-height:1.02">${esc(it.t)}</h1><span class="muted" style="font-size:13px">${esc(meta)}</span></div>
  <div class="verdict" style="background:${v.bg}"><span class="dot" aria-hidden="true" style="background:${v.dot};color:#fff;font-weight:800">${v.icon}</span><div><div style="font-weight:700;font-size:16px;color:${v.ink}">${esc(v.t)}</div><div style="font-size:12px;color:${v.ink}">${esc(v.sub)}</div></div></div>
  ${it.s ? `<p style="margin:0;font-size:15px;line-height:1.5">${esc(it.s)}</p>` : ''}
  ${pl ? `<a class="cta" href="${esc(pl.url || '#')}" target="_blank" rel="noopener">${it.k === 'app' ? 'Hent i App Store' : 'Se på ' + esc(PLATFORM[pl.p] || pl.p)}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F6C552" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg></a>` : ''}
  ${(it.pl || []).length > 1 ? `<span class="muted">Også på ${it.pl.slice(1).map(p => esc(PLATFORM[p.p] || p.p)).join(', ')}</span>` : ''}
  </section>
  ${watch.length ? `<section class="sec"><h2 class="display">Værd at vide</h2><div class="grid">${watch.map(({l,i}) => `<div class="w"><div style="display:flex;align-items:center;gap:8px"><span class="badge" aria-hidden="true" style="width:28px;height:28px;border-radius:9px;background:${WATCH_ICON[i][1]};color:${WATCH_ICON[i][2]};font-weight:800;font-size:13px">${WATCH_ICON[i][0]}</span><span style="font-weight:600;font-size:14px">${WATCH[i]}</span></div><div class="bar" aria-hidden="true"><i class="${l >= 1 ? 'on' : ''}"></i><i class="${l >= 2 ? 'on' : ''}"></i></div><span class="muted" style="font-size:13px">${l == null ? 'Ikke vurderet' : LEVEL[l]}</span></div>`).join('')}</div></section>` : ''}
  ${pos.length ? `<section class="sec" style="display:flex;flex-wrap:wrap;gap:8px">${pos.map(p => `<span class="pos"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="#E3A21A"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>${esc(p)}</span>`).join('')}</section>` : ''}
  ${it.d ? `<section class="sec"><details><summary>Beskrivelse fra ${esc(it.ds || 'kilden')}</summary><p style="margin:4px 0 0;font-size:14px;line-height:1.55;color:var(--muted)">${esc(it.d)}</p></details></section>` : ''}
  <p class="muted" style="margin:10px 20px 0">Vurderet ud fra ${esc((it.src || []).join(', ') || 'kildedata')} · tjekket ${fmtDate(it.ch)}</p>
  ${similar.length ? `<section style="padding:28px 0 0"><h2 class="display" style="margin:0 20px 12px;font-size:20px">Også godt til ${age} år</h2><div class="rail">${similar.map(tile).join('')}</div></section>` : ''}`;
  window.scrollTo(0, 0);
}
function about() {
  app.innerHTML = `<header style="padding:22px 20px 0"><h1 class="display" style="margin:0;font-size:32px">Om skærmtjek</h1></header>
  <section class="sec" style="font-size:15px;line-height:1.6"><p style="margin:0 0 12px">En gratis guide til forældre om film, serier og apps til børn.</p>
  <p style="margin:0 0 12px"><b>Fakta</b> som alder, beskrivelse og hvor titlen kan ses, hentes automatisk hver måned fra DR, TMDB, JustWatch og App Store.</p>
  <p style="margin:0 0 12px"><b>Vurderingen</b> skrives af AI, men kun ud fra de hentede fakta. Siger kilderne intet om noget, står der "Ikke vurderet".</p>
  <p style="margin:0 0 12px">Ser du en fejl? Skriv til <a href="mailto:kontakt@skaermtjek.dk">kontakt@skaermtjek.dk</a>.</p></section>
  <section class="sec muted" style="line-height:1.6">Streamingdata: JustWatch. Film- og seriedata: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. App-data: Apple App Store. Beta-version, opdateret ${fmtDate(DB.updated)}.</section>`;
}
function route() {
  const h = location.hash.slice(1) || '/'; const [, a, b] = h.split('/');
  document.querySelectorAll('[data-nav]').forEach(n => n.removeAttribute('aria-current'));
  const cur = a === 'soeg' ? 'soeg' : a === 'om' ? 'om' : 'home'; document.querySelector(`[data-nav=${cur}]`).setAttribute('aria-current', 'page');
  if (a === 't') titleView(b); else if (a === 'liste') listView(b); else if (a === 'soeg') searchView(decodeURIComponent(b || '')); else if (a === 'om') about(); else home();
}
fetch(DATA_URL).then(r => r.json()).then(d => { DB = d; route(); window.addEventListener('hashchange', route); })
  .catch(() => { app.innerHTML = '<p class="empty">Kunne ikke hente data. Prøv igen om lidt.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/beta/sw.js', { scope: '/beta/' }).catch(() => {});
