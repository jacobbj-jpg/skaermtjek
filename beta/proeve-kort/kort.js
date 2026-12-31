// PRØVE (31/12-2026): nyt kort på hylden "Kom godt i gang". Lægges oven på den rigtige app i en ramme (se index.html her)
// og bruger appens egne data og regler (verdict, eff, startList ...). Intet i app.js er ændret.
(() => {
  const TYPE = { film: 'Film', serie: 'Serie', app: 'App', spil: 'Spil', kanal: 'YouTube-kanal' };
  const TEKST = globalThis.KORTTEKST || {};
  const tid = m => m < 60 ? `${m} min.` : `${Math.floor(m / 60)} t.${m % 60 ? ` ${m % 60} min.` : ''}`;
  const meta = it => [TYPE[it.k], it.vm ? (it.k === 'serie' ? `afsnit på ${it.vm} min.` : tid(it.vm)) : (it.k === 'app' || it.k === 'spil') && it.pr ? (isFree(it) ? 'gratis at hente' : it.pr) : ''].filter(Boolean).join(' · ');
  const godt = it => (it.e?.situationer || [])[0] || POS[(it.p || [])[0]] || '';
  const hvor = it => { const p = (it.pl || [])[0]; return p ? svc(p.p) + (/gratis/.test(PLATFORM[p.p] || '') ? ' · gratis' : '') : ''; };
  const alder = it => { const r = range(it); if (r) return spaend(r); return /PEGI/i.test(it.as || '') ? `PEGI ${it.a}` : it.a === 0 ? 'Til alle' : it.a == null ? '' : `Fra ${eff(it)} år`; };
  // Sprog er en oplysning, ikke et forbehold.
  const erSprog = n => /^engelsk$|ikke på dansk/i.test(`${n.titel}`) || /^Appen er ikke på dansk/.test(n.tekst || '');
  // Feltet regnes KUN ud af gemte felter. Rød: over barnets alder. Gul: mindst ét kendt forbehold.
  // Grå: det vigtigste er ikke vurderet. Grøn: kun når det vigtigste er vurderet, og der intet er. Manglende data er aldrig grøn.
  function felt(it, age) {
    const v = verdict(it, age), w = it.w || [], op = (it.e?.opmaerksom || []).filter(n => !erSprog(n));
    if (v.icon === '✋') return { c: 'roed', ic: '✋', t: voksen(it, age) ? `Ikke til børn · ${maerke(it)}` : `Ikke til ${age} år endnu`, m: v.sub };
    if (['↓', '↑', '?'].includes(v.icon)) return { c: 'graa', ic: v.icon, t: v.t, m: v.sub };
    const se = it.k === 'film' || it.k === 'serie', fund = [];
    const navne = [[0, 'uhygge'], [1, 'vold'], [2, 'groft sprog']], staerk = navne.filter(([i]) => w[i] === 2), lidt = navne.filter(([i]) => w[i] === 1);
    const og = a => a.map(x => x[1]).join(' og ');
    if (staerk.length) fund.push(`Tydelig ${og(staerk)}`); else if (lidt.length) fund.push(`Lidt ${og(lidt)}`);
    if (it.kb === true) fund.push('Køb i appen'); else if (w[3] >= 1) fund.push(it.kb === false ? 'Reklamer' : 'Køb eller reklamer');
    if (w[4] >= 1) fund.push('Kontakt med andre');
    if (!fund.length && op.length) fund.push(op[0].titel);
    if (!fund.length && v.icon === '♥') fund.push(v.sub);
    if (fund.length) return { c: 'gul', ic: '!', t: fund.slice(0, 2).join(' · ') };
    if (se && (w[0] == null || w[1] == null)) return { c: 'graa', ic: '?', t: 'Uhygge og vold er ikke vurderet', m: 'Vi har ingen kilde, der siger noget om det. Det betyder ikke, at der ikke er noget.' };
    if (!se && w[3] == null) return { c: 'graa', ic: '?', t: it.kb === false ? 'Reklamer er ikke vurderet' : 'Køb og reklamer er ikke vurderet', m: it.kb === false ? 'App Store siger, at der ikke er køb i appen. Vi har ingen oplysning om reklamer.' : 'Vi har ingen kilde, der siger noget om det.' };
    return se ? { c: 'groen', ic: '✓', t: 'Ingen kendt uhygge eller vold' } : { c: 'groen', ic: '✓', t: 'Ingen køb eller reklamer', m: (it.wg || [])[3] || '' };
  }
  const stor = u => String(u).replace(/\/\d+x\d+bb\.(jpg|png|webp)$/, '/600x600bb.$1').replace('/t/p/w1280/', '/t/p/w780/').replace('Width=960&Height=540', 'Width=640&Height=360');
  // Kun rigtige billeder fra kilden: bredt billede (film/serier), ellers skærmbilleder og ikon fra App Store.
  function billede(it) {
    if (it.hero) return `<img class="nb" src="${esc(stor(it.hero))}" alt="" onerror="this.remove()">`;
    const ss = it.ss || [], m = /\/(\d+)x(\d+)bb/.exec(ss[0] || ''), liggende = m && +m[1] > +m[2];
    const bag = `<img class="nslor" src="${esc(it.img || '')}" alt="">`;
    const ikon = it.k === 'app' || it.it ? `<img class="nikon" src="${esc(it.img)}" alt="">` : '';
    if (ss.length && liggende) return `${bag}<img class="nb" src="${esc(stor(ss[0]))}" alt="" onerror="this.remove()">${ikon}`;
    if (ss.length) return `${bag}<span class="n3">${ss.slice(0, 3).map(u => `<img src="${esc(stor(u))}" alt="">`).join('')}</span>${ikon}`;
    return `${bag}<img class="nmidt" src="${esc(it.img || '')}" alt="">`;
  }
  const feltHtml = f => `<span class="nfelt ${f.c}"><i aria-hidden="true">${f.ic}</i>${esc(f.t)}</span>`;
  const nytKort = age => it => `<a class="nkort" href="${href(it)}" data-nyt="${it.id}"><span class="nart">${billede(it)}${godt(it) ? `<em>${esc(godt(it))}</em>` : ''}${alder(it) ? `<em class="nald">${esc(alder(it))}</em>` : ''}</span>
    <span class="nbody"><img class="nton" src="${esc(it.img || '')}" alt=""><b>${esc(navn(it))}</b><small>${esc([meta(it), hvor(it)].filter(Boolean).join(' · '))}</small><span class="nlinje">${esc(it.s || it.e?.kort || '')}</span>${feltHtml(felt(it, age))}</span></a>`;

  function hurtigtKig(it) {
    const age = getAge(), v = verdict(it, age), f = felt(it, age), T = TEKST[it.sl], e = it.e || {}, app = it.k === 'app' || it.k === 'spil';
    const op = e.opmaerksom || [], ib = it.ib?.p || [], p = (it.pl || [])[0];
    const hTekst = T?.h || e.kort || it.s || '';
    const kilde = T?.k ? `<a href="${esc(T.u)}" target="_blank" rel="noopener">${esc(T.k)}</a>${T.l ? `, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.da" target="_blank" rel="noopener">${T.l}</a>` : ''}` : app && p ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">udviklerens tekst i App Store</a>` : esc((it.src || []).join(', '));
    const faner = [
      [app ? (it.k === 'spil' ? 'Om spillet' : 'Om appen') : 'Handlingen', hTekst && `<p>${app && T ? '<b>Ifølge udvikleren:</b> ' : ''}${esc(hTekst)}</p><small>AI, ud fra kilden: ${kilde}</small>`],
      ['Værd at vide', op.length || ib.length ? `${op.map(n => `<p><b>${esc(clean(n.titel))}</b><br>${esc(clean(n.tekst || ''))}</p>`).join('')}${ib.length ? `<details><summary>Vis, hvad der sker (afslører handlingen)</summary>${ib.map(x => `<p>${esc(x[1])}</p>`).join('')}<small>AI, ud fra <a href="${esc(ib[0][3])}" target="_blank" rel="noopener">${esc(ib[0][2])}</a>. Ikke en officiel vurdering</small></details>` : ''}` : ''],
      ['Snak om det', (e.snak_om || []).length ? `${e.snak_om.map(q => `<p>${esc(q)}</p>`).join('')}<small>Forslag fra AI, ud fra kilderne</small>` : ''],
    ].filter(x => x[1]);
    const mere = f.m || (f.c === 'gul' ? (app ? 'Se "Værd at vide" herunder.' : ib.length ? `Skærmtjeks niveau ud fra handlingen på ${ib[0][2]}. Ikke officielt.` : '') : '');
    document.getElementById('nkig')?.remove();
    const d = document.createElement('dialog'); d.id = 'nkig'; d.className = 'sheet nkig'; d.setAttribute('aria-label', navn(it));
    d.innerHTML = `<div class="nart">${billede(it)}${godt(it) ? `<em>${esc(godt(it))}</em>` : ''}</div><div class="nkb"><h2 class="display">${esc(navn(it))}</h2><small class="nmeta">${esc([meta(it), hvor(it)].filter(Boolean).join(' · '))}</small>
      <div class="ndom" style="background:${v.bg};color:${v.ink}"><b>${esc(v.t)}</b><span>${esc(v.sub)}</span></div>
      <div class="ndom ${f.c}"><b>${esc(f.t)}</b>${mere && f.c !== 'roed' ? `<span>${esc(mere)}</span>` : ''}</div>
      <div class="nfaner" role="tablist">${faner.map(([t], i) => `<button type="button" role="tab" id="nf${i}" aria-controls="npanel" aria-selected="${!i}">${esc(t)}</button>`).join('')}</div><div id="npanel" class="npanel" role="tabpanel" aria-labelledby="nf0">${faner[0]?.[1] || ''}</div>
      <a class="cta" style="justify-content:center" href="${href(it)}" target="_top">Se hele titlen</a></div>`;
    const tabs = [...d.querySelectorAll('[role=tab]')], panel = d.querySelector('#npanel');
    tabs.forEach((b, i) => { b.onclick = () => { tabs.forEach(x => x.setAttribute('aria-selected', x === b)); panel.innerHTML = faner[i][1]; panel.setAttribute('aria-labelledby', b.id); };
      b.onkeydown = ev => { const n = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : -1; if (tabs[n]) { tabs[n].focus(); tabs[n].click(); } }; });
    d.addEventListener('close', () => d.remove()); showSheet(d); d.scrollTop = 0;
  }

  const find = sl => DB.alle.find(x => x.sl === sl);
  const FARVER = ['my-town-airport', 'coco', 'klassen', 'fortnite'];
  let igang = false;
  async function saet() {
    const sek = [...app.querySelectorAll('section.row')].find(s => /^Kom godt i gang/.test(s.querySelector('h2')?.textContent || ''));
    if (!sek || sek.dataset.ny || igang) return; igang = true;
    const age = getAge(), liste = byGodt(startList(age)).slice(0, 12), ekstra = FARVER.map(find).filter(Boolean);
    await Promise.all([...liste, ...ekstra].map(it => it.lt ? loadDetail(it).catch(() => {}) : 0));
    igang = false; if (!sek.isConnected) return saet();
    sek.dataset.ny = '1';
    const rk = l => { const r = document.createElement('div'); r.className = 'rail nrail'; r.innerHTML = l.map(nytKort(age)).join(''); return r; };
    (sek.querySelector('.hylde') || sek.querySelector('.rail')).replaceWith(rk(liste));
    const s2 = document.createElement('section'); s2.className = 'row'; s2.dataset.ny = '1';
    s2.innerHTML = '<div class="row-h"><h2 class="display">Feltets fire farver</h2></div><p class="muted" style="margin:-6px 20px 10px;font-size:13px">Kun til prøven: grøn, gul, grå og rød ved siden af hinanden.</p>';
    s2.append(rk(ekstra)); sek.after(s2);
    bindPile();
  }
  app.addEventListener('click', ev => { const a = ev.target.closest('[data-nyt]'); if (!a || ev.ctrlKey || ev.metaKey) return; ev.preventDefault(); hurtigtKig(DB.alle.find(x => x.id === a.dataset.nyt)); });
  new MutationObserver(saet).observe(app, { childList: true }); saet();
})();
