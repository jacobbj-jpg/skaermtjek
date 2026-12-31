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
  // Kun rigtige billeder fra kilden. Forsiden fyldes af plakaten (film/serier) eller af skærmbilleder fra App Store (apps/spil).
  function forside(it) {
    const ss = it.ss || [], m = /\/(\d+)x(\d+)bb/.exec(ss[0] || ''), liggende = m && +m[1] > +m[2];
    const bag = `<img class="nslor" src="${esc(it.img || '')}" alt="">`;
    if (it.k === 'film' || it.k === 'serie') return `<img class="nb" src="${esc(it.img || it.hero || '')}" alt="" onerror="this.remove()">`;
    if (ss.length && liggende) return `${bag}<span class="n2">${ss.slice(0, 2).map(u => `<img src="${esc(stor(u))}" alt="">`).join('')}</span>`;
    if (ss.length) return `<img class="nb top" src="${esc(stor(ss[0]))}" alt="" onerror="this.remove()">`;
    return `${bag}<img class="nmidt" src="${esc(it.img || '')}" alt="">`;
  }
  const feltHtml = f => `<span class="nfelt ${f.c}"><i aria-hidden="true">${f.ic}</i>${esc(f.t)}</span>`;
  const VEND = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0115.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 01-15.5 6.2L3 16M3 21v-5h5"/></svg>';
  const nytKort = age => it => `<div class="nkort" data-nyt="${it.id}"><div class="nflip"><a class="nfor" href="${href(it)}" aria-label="${esc(navn(it))}. Vend kortet og læs mere">${forside(it)}<span class="nskyg"></span>${godt(it) ? `<em>${esc(godt(it))}</em>` : ''}${alder(it) ? `<em class="nald">${esc(alder(it))}</em>` : ''}
    <span class="ntxt"><span class="ntit">${it.k === 'app' || it.it ? `<img src="${esc(it.img)}" alt="">` : ''}<b>${esc(navn(it))}</b></span><small>${esc([meta(it), hvor(it)].filter(Boolean).join(' · '))}</small><span class="nlinje">${esc(it.s || it.e?.kort || '')}</span><span class="nrk">${feltHtml(felt(it, age))}<span class="nvend">${VEND}</span></span></span></a><div class="nbag" inert></div></div></div>`;

  // Bagsiden: handling, forbehold og "Snak om det" i felter, der skifter ét stort felt.
  function bagside(it) {
    const age = getAge(), v = verdict(it, age), f = felt(it, age), T = TEKST[it.sl], e = it.e || {}, app = it.k === 'app' || it.k === 'spil';
    const op = e.opmaerksom || [], ib = it.ib?.p || [], p = (it.pl || [])[0];
    const hTekst = T?.h || e.kort || it.s || '';
    const kilde = T?.k ? `<a href="${esc(T.u)}" target="_blank" rel="noopener">${esc(T.k)}</a>${T.l ? `, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.da" target="_blank" rel="noopener">${T.l}</a>` : ''}` : app && p ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">udviklerens tekst i App Store</a>` : esc((it.src || []).join(', '));
    const faner = [
      [app ? (it.k === 'spil' ? 'Om spillet' : 'Om appen') : 'Handlingen', hTekst && `<p>${app && T ? '<b>Ifølge udvikleren:</b> ' : ''}${esc(hTekst)}</p><small>AI, ud fra kilden: ${kilde}</small>`],
      ['Værd at vide', op.length || ib.length || f.m ? `${f.m && f.c === 'graa' ? `<p>${esc(f.m)}</p>` : ''}${op.map(n => `<p><b>${esc(clean(n.titel))}</b><br>${esc(clean(n.tekst || ''))}</p>`).join('')}${ib.length ? `<details><summary>Vis, hvad der sker (afslører handlingen)</summary>${ib.map(x => `<p>${esc(x[1])}</p>`).join('')}<small>AI, ud fra <a href="${esc(ib[0][3])}" target="_blank" rel="noopener">${esc(ib[0][2])}</a>. Ikke en officiel vurdering</small></details>` : ''}` : ''],
      ['Snak om det', (e.snak_om || []).length ? `${e.snak_om.map(q => `<p>${esc(q)}</p>`).join('')}<small>Forslag fra AI, ud fra kilderne</small>` : ''],
    ].filter(x => x[1]);
    const html = `<img class="nton" src="${esc(it.img || '')}" alt=""><button type="button" class="nluk" aria-label="Vend kortet tilbage">${VEND}</button><b class="nbt">${esc(navn(it))}</b>
      <span class="nv" style="background:${v.bg};color:${v.ink}"><b>${esc(v.t)}</b> ${esc(v.sub)}</span>${feltHtml(f)}
      <div class="nfaner" role="tablist">${faner.map(([t], i) => `<button type="button" role="tab" aria-selected="${!i}">${esc(t)}</button>`).join('')}</div><div class="npanel" role="tabpanel" tabindex="0">${faner[0]?.[1] || ''}</div>
      <a class="cta" href="${href(it)}" target="_top">Se hele titlen<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F6C552" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></a>`;
    return { html, faner };
  }
  function vend(k, om) {
    const bag = k.querySelector('.nbag'), forS = k.querySelector('.nfor');
    if (om && !bag.dataset.klar) {
      const { html, faner } = bagside(DB.alle.find(x => x.id === k.dataset.nyt)); bag.innerHTML = html; bag.dataset.klar = '1';
      const tabs = [...bag.querySelectorAll('[role=tab]')], panel = bag.querySelector('.npanel');
      tabs.forEach((b, i) => { b.onclick = () => { tabs.forEach(x => x.setAttribute('aria-selected', x === b)); panel.innerHTML = faner[i][1]; panel.scrollTop = 0; };
        b.onkeydown = ev => { const n = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : -1; if (tabs[n]) { tabs[n].focus(); tabs[n].click(); } }; });
      bag.querySelector('.nluk').onclick = () => vend(k, false);
    }
    if (om) app.querySelectorAll('.nkort.vendt').forEach(x => x !== k && vend(x, false));
    k.classList.toggle('vendt', om); bag.inert = !om; forS.inert = om;
    (om ? bag.querySelector('.nluk') : forS).focus({ preventScroll: true });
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
  app.addEventListener('click', ev => { const a = ev.target.closest('.nfor'); if (!a || ev.ctrlKey || ev.metaKey) return; ev.preventDefault(); vend(a.closest('.nkort'), true); });
  app.addEventListener('keydown', ev => { if (ev.key === 'Escape') { const k = ev.target.closest('.nkort.vendt'); if (k) vend(k, false); } });
  new MutationObserver(saet).observe(app, { childList: true }); saet();
})();
