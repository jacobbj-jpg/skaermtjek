// Det nye kort på hylden "Kom godt i gang" (31/12-2026): lille kort med billede, alder og forbehold. Tryk åbner et stort kort, der vender sig,
// med Tryghed (kun gemte felter, aldrig gæt), Handlingen og Snak om det. Bruger appens egne data og regler (verdict, eff, startList ...).
(() => {
  const TYPE = { film: 'Film', serie: 'Serie', app: 'App', spil: 'Spil', kanal: 'YouTube-kanal' };
  const TEKST = globalThis.KORTTEKST || {};
  const tid = m => m < 60 ? `${m} min.` : `${Math.floor(m / 60)} t.${m % 60 ? ` ${m % 60} min.` : ''}`;
  // kort: forsiden har kun plads til få ord ("Serie · 14 min.", "Film · 95 min.", "Spil · gratis"). Bagsiden siger det helt ud.
  const meta = (it, kort) => [soonGone(it) ? 'Forsvinder snart' : '', TYPE[it.k], it.vm ? (it.k === 'serie' ? (kort ? `${it.vm} min.` : `afsnit på ${it.vm} min.`) : kort ? `${it.vm} min.` : tid(it.vm)) : (it.k === 'app' || it.k === 'spil') && it.pr ? (isFree(it) ? (kort ? 'gratis' : 'gratis at hente') : kort ? it.pr.replace(/,00(?= kr)/, '') : it.pr) : ''].filter(Boolean).join(' · ');
  const godt = it => (it.e?.situationer || [])[0] || POS[(it.p || [])[0]] || '';
  const hvor = it => { const p = (it.pl || [])[0]; return p ? svc(p.p) + (/gratis/.test(PLATFORM[p.p] || '') ? ' · gratis' : '') : ''; };
  const alder = it => { const r = range(it); if (r) return spaend(r); return /PEGI/i.test(it.as || '') ? `PEGI ${it.a}` : it.a == null ? '' : eff(it) === 0 ? 'Til alle' : `Fra ${eff(it)} år`; };
  // Sprog er en oplysning, ikke et forbehold.
  const erSprog = n => /^engelsk$|ikke på dansk/i.test(`${n.titel}`) || /^Appen er ikke på dansk/.test(n.tekst || '');
  // Kildens korte grund til køb/reklamer uden kildenavnet i parentes. Er den lang, bruges den neutrale tekst.
  const kortGrund = g => { const t = String(g || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/^PEGI( \d+)?:? (for )?/, '').trim(); return t && t.length <= 22 ? t[0].toUpperCase() + t.slice(1) : 'Køb eller reklamer'; };
  // Feltet regnes KUN ud af gemte felter. Rød: over barnets alder. Gul: mindst ét kendt forbehold.
  // Grå: det vigtigste er ikke vurderet. Grøn: kun når det vigtigste er vurderet, og der intet er. Manglende data er aldrig grøn.
  // Uden valgt alder dømmes der ikke ud fra alder (samme regel som appens titelside).
  const dom = (it, age) => hasAge() && it.a != null ? verdict(it, age) : neutral(it);
  function felt(it, age) {
    const v = dom(it, age), w = it.w || [], op = (it.e?.opmaerksom || []).filter(n => !erSprog(n));
    if (v.icon === '✋') return { c: 'roed', ic: '✋', t: voksen(it, age) ? `Ikke til børn · ${maerke(it)}` : `Ikke til ${age} år endnu`, m: v.sub };
    if (['↓', '↑', '?'].includes(v.icon)) return { c: 'graa', ic: v.icon, t: v.t, m: v.sub };
    const se = it.k === 'film' || it.k === 'serie', fund = [];
    const navne = [[0, 'uhygge'], [1, 'vold'], [2, 'groft sprog']], staerk = navne.filter(([i]) => w[i] === 2), lidt = navne.filter(([i]) => w[i] === 1);
    const og = a => a.map(x => x[1]).join(' og ');
    // Det alvorligste først: feltet på forsiden har kun plads til to korte forbehold.
    if (staerk.length) fund.push(`Tydelig ${og(staerk)}`);
    if (w[4] >= 1) fund.push('Kontakt med andre');
    if (it.kb === true) fund.push('Køb i appen'); else if (w[3] >= 1) fund.push(kortGrund((it.wg || [])[3]));
    if (!staerk.length && lidt.length) fund.push(`Lidt ${og(lidt)}`);
    if (!fund.length && op.length) fund.push(op[0].titel);
    // Kort mærke på forsiden; hele forklaringen (v.sub) står på bagsiden.
    if (!fund.length && v.icon === '♥') fund.push(age <= 5 && it.nm && it.nm[0] > age ? `Fra ${it.nm[0]} år i ${String(it.nm[1]).split(' ')[0]}` : /hjælp fra en voksen/.test(v.sub) ? 'Kræver voksenhjælp' : v.sub.length <= 19 ? v.sub : 'Se sammen først');
    // Dommen "!" fra app.js (App Stores alder er højere end barnets): det skal stå først, ellers viser kortet kun PEGI's lavere alder og kan blive grønt.
    if (v.icon === '!' && v.kort) fund.unshift(v.kort[0]);
    if (fund.length) { const t = fund.slice(0, 2).join(' · '); return { c: 'gul', ic: '!', k: t.replace('Køb eller reklamer', 'Køb/reklamer'), t }; }
    if (se && (w[0] == null || w[1] == null)) return { c: 'graa', ic: '?', k: 'Ikke vurderet', t: 'Uhygge og vold er ikke vurderet', m: 'Vi har ingen kilde, der siger noget om det. Det betyder ikke, at der ikke er noget.' };
    if (!se && w[3] == null) return { c: 'graa', ic: '?', k: 'Ikke vurderet', t: it.kb === false ? 'Reklamer er ikke vurderet' : 'Køb og reklamer er ikke vurderet', m: it.kb === false ? 'App Store siger, at der ikke er køb i appen. Vi har ingen oplysning om reklamer.' : 'Vi har ingen kilde, der siger noget om det.' };
    return se ? { c: 'groen', ic: '✓', k: 'Ingen uhygge/vold', t: 'Ingen kendt uhygge eller vold' } : { c: 'groen', ic: '✓', k: 'Ingen køb/reklamer', t: 'Ingen køb eller reklamer', m: (it.wg || [])[3] || '' };
  }
  // Bjælken på bagsiden har feltets farve og siger alder og forbehold samlet: "Fra 7 år · lidt uhygge og vold". Kilden til alderen står under.
  // Siger dommen noget, feltet ikke rummer (vent, se sammen, to aldersmærker), står dommen i stedet.
  const lille = t => String(t || '').split(' · ').map(d => /^[A-ZÆØÅ][a-zæøå]/.test(d) ? d[0].toLowerCase() + d.slice(1) : d).join(' · ');
  function bjaelke(it, f, v) {
    const egen = !['✓', 'i'].includes(v.icon), vag = v.sub === 'Har tydelige opmærksomhedspunkter';
    const [t, u] = egen ? [v.t, vag ? lille(f.t) : v.sub] : [it.a == null && !range(it) ? v.t : alder(it), lille(f.t)];
    return `<div class="nv ${f.c}"><b>${esc(t)}</b>${u ? ` · ${esc(u)}` : ''}${egen || !v.sub ? '' : `<small>${esc(v.sub)}</small>`}</div>`;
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
  // Ejeren 1/1-2027: mangler vurderingen, står der "Ikke vurderet endnu" på forsiden, så et tomt kort ikke ligner "alt i orden" (ændrer valget fra 31/12).
  const forsideFelt = f => feltHtml(f.k === 'Ikke vurderet' ? { ...f, k: 'Ikke vurderet endnu' } : f);
  const feltHtml = f => `<span class="nfelt ${f.c}"><i aria-hidden="true">${f.ic}</i><span>${esc(f.k || f.t)}</span></span>`;
  const INFO = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M12 11v8M12 5v.01"/></svg>';
  const PIL = d => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}"/></svg>`;
  // Forsiden på hylden: lille kort, så man ser flere ad gangen. Billede, alder, titel, type og feltet med forbeholdet.
  const nytKort = age => it => `<a class="nkort" href="${href(it)}" data-nyt="${it.id}" >${forside(it)}<span class="nskyg"></span><span class="ninfo" aria-hidden="true">${INFO}</span>
    <span class="ntxt"><b>${esc(navn(it))}</b><span class="nlin">${alder(it) ? `<em class="nald">${esc(alder(it))}</em>` : ''}<small>${esc(meta(it, true))}</small></span>${forsideFelt(felt(it, age))}</span></a>`;
  // Bredt billede til bagsiden: scenebilledet (film/serier) eller skærmbilleder fra App Store.
  function bred(it) {
    if (it.hero) return `<img class="nb" src="${esc(stor(it.hero))}" alt="" onerror="this.remove()">`;
    const ss = it.ss || [], m = /\/(\d+)x(\d+)bb/.exec(ss[0] || ''), liggende = m && +m[1] > +m[2];
    const bag = `<img class="nslor" src="${esc(it.img || '')}" alt="">`;
    if (ss.length && liggende) return `${bag}<img class="nb" src="${esc(stor(ss[0]))}" alt="" onerror="this.remove()">`;
    if (ss.length) return `${bag}<span class="n3">${ss.slice(0, 3).map(u => `<img src="${esc(stor(u))}" alt="">`).join('')}</span>`;
    return `${bag}<img class="nmidt" src="${esc(it.img || '')}" alt="">`;
  }
  // Tryghedstjek: faste punkter, kun fra gemte felter. Mangler niveauet, står der "Ikke vurderet", aldrig "Intet".
  const IKON = { Uhygge: '👻', Vold: '💥', Sprog: '💬', 'Køb': '💳', 'Køb og reklamer': '💳', 'Kontakt med andre': '👥', Persondata: '🔒', Tempo: '⏱', 'Sværhed': '🎮' };
  function tjek(it) {
    const w = it.w || [], wg = it.wg || [], e = it.e || {}, se = it.k === 'film' || it.k === 'serie', ud = [];
    const p = (n, l, o, g) => ud.push({ n, l, o: o || (l == null ? 'Ikke vurderet' : LEVEL[l]), g: g || (l == null ? 'Ingen af vores kilder siger noget om det endnu. Det betyder ikke, at der ikke er noget.' : '') });
    // Uhygge og vold: det, der sker, kun fra de gemte punkter (it.ib) med kilde. Siger kilden ikke, hvad det er, står det ærligt.
    [0, 1, 2].forEach(i => {
      const ib = i < 2 ? (it.ib?.p || []).filter(x => x[0] === IB_KAT[i]) : [], fraIb = wg[i] === IB_GRUND;
      const tavs = i < 2 && w[i] > 0 && !ib.length && (fraIb || /^PEGI|genren/.test(wg[i] || ''));
      p(WATCH[i], w[i], '', ib.length && fraIb ? '' : fraIb ? (w[i] > 0 ? 'Handlingen på Wikipedia peger på det, men vi har ikke gemt, hvad der sker.' : 'Handlingen på Wikipedia nævner det ikke. Det er ikke en officiel vurdering.') : wg[i] && tavs ? `${clean(wg[i])}. Kilden siger ikke, hvad der sker.` : clean(wg[i]));
      if (ib.length) Object.assign(ud.at(-1), { g: fraIb || !wg[i] ? '' : clean(wg[i]), ib });
    });
    if (!se) {
      if (w[3] == null && it.kb != null) p('Køb', it.kb ? 1 : 0, it.kb ? 'Køb i appen' : 'Ingen køb', 'Ifølge App Store. Reklamer er ikke vurderet.');
      else p('Køb og reklamer', it.kb === true ? Math.max(1, w[3] ?? 1) : w[3], it.kb === true && !(w[3] > 1) ? 'Køb i appen' : '', wg[3]);
      p('Kontakt med andre', w[4], '', wg[4]);
      const pv = it.ap?.pv;
      if (!pv || !pv.some(x => /^Data (Used to Track You|Linked to You|Not Linked to You|Not Collected)$/.test(x))) p('Persondata', null);
      else if (pv.includes('Data Used to Track You')) p('Persondata', 2, 'Følger på tværs', 'Udvikleren oplyser i App Store, at data bruges til at følge brugeren på tværs af apps og sider.');
      else if (pv.some(x => /Linked/.test(x))) p('Persondata', 1, 'Indsamler data', 'Udvikleren oplyser i App Store, at appen indsamler data' + (pv.includes('Data Linked to You') ? ', der er knyttet til brugeren.' : ', som ikke er knyttet til brugeren.'));
      else p('Persondata', 0, 'Indsamler ikke', 'Udvikleren oplyser i App Store, at appen ikke indsamler data.');
    }
    const t = e.tempo; p('Tempo', t ? t.niveau - 1 : null, t && TEMPO[t.niveau], t?.grund);
    if (!se) { const sv = svaer(it); p('Sværhed', sv ? sv[0] - 1 : null, sv && SVAER_NAVN[sv[0]], sv && `${sv[1]}. Skærmtjeks vurdering, kilde: ${sv[2]}.`); }
    return ud;
  }
  const svarHtml = x => `<p class="ngrund" role="status"><b>${esc(x.n)}:</b> ${esc([x.g, ...(x.ib || []).map(y => y[1])].filter(Boolean).join(' ') || 'Ingen uddybning fra kilden.')}${x.ib ? `<small>Kan afsløre noget af handlingen. AI, ud fra <a href="${esc(x.ib[0][3])}" target="_blank" rel="noopener">${esc(x.ib[0][2])}</a>. Ikke en officiel vurdering</small>` : ''}</p>`;
  const tjekHtml = T => `<p class="ntael"><b>${T.filter(x => x.l != null).length} af ${T.length}</b> punkter er vurderet. Tryk på et punkt.</p><div class="ngit">${T.map((x, i) => `<button type="button" class="nm lv${x.l ?? 'x'}" data-i="${i}" aria-pressed="false" style="--i:${i}"><i aria-hidden="true">${IKON[x.n] || '•'}</i><span><small>${esc(x.n)}</small><b>${esc(x.o)}</b></span></button>`).join('')}</div><div class="nsvar" aria-live="polite"></div>`;
  // Råd før start: faste sætninger valgt ud fra punkterne. Ikke skrevet af AI og ikke fakta om titlen.
  function raad(it, f) {
    const w = it.w || [], r = [];
    if (w[0] >= 1 || w[1] >= 1) r.push('Sig på forhånd, at der er spændende eller uhyggelige steder, og at I kan holde pause.');
    if (it.kb === true || w[3] >= 1) r.push('Aftal før start, om der må købes noget.');
    if (w[4] >= 1) r.push('Aftal, hvem barnet må skrive og tale med.');
    if (f.c === 'graa') r.push('Vær med første gang, for ikke alt er vurderet.');
    if (!r.length) r.push('Sid med de første minutter, og spørg, hvad barnet bedst kan lide.');
    return r.slice(0, 3);
  }
  function bagside(it) {
    const age = getAge(), v = dom(it, age), f = felt(it, age), T = TEKST[it.sl], e = it.e || {}, app = it.k === 'app' || it.k === 'spil';
    const op = e.opmaerksom || [], ib = it.ib?.p || [], p = (it.pl || []).find(x => x.p === 'appstore' && x.url);
    const hTekst = T?.h || e.kort || it.s || '', dele = /^(.+?[.!?])\s+(.+)$/s.exec(hTekst) || [0, hTekst, ''];
    const kilde = T?.k ? `<a href="${esc(T.u)}" target="_blank" rel="noopener">${esc(T.k)}</a>${T.l ? `, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.da" target="_blank" rel="noopener">${T.l}</a>` : ''}` : app && p ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">udviklerens tekst i App Store</a>` : esc((it.src || []).join(', '));
    // Ejeren 31/12-2026: handling må kun stå ét sted. Tryghed viser, hvad der er uhyggeligt eller voldsomt, når man trykker på feltet. Handlingen har ét tryk ("Læs mere"):
    // med forskrevet tekst vises den lange tekst og til sidst de gemte punkter, der afslører mere, med deres egen kilde.
    // Punkterne udelades aldrig: de kan rumme noget, en forælder skal vide (fx at forældrene dør i Frost).
    // Ejeren 31/12-2026 ("er det lidt tyndt her?"): spil og apps viser titlens gemte beskrivelse (e.om) som linje og punkter.
    // Sætninger, der kun gentager aldersmærket (står allerede i feltet øverst), udelades. Intet nyt skrives her.
    const saet2 = t => { const r = []; for (const d of String(t || '').split(/\s+/)) { const f = r[r.length - 1]; if (f && /[.!?]$/.test(f) && /^[A-ZÆØÅ0-9]/.test(d) && !/(^|\s)(Dr|Bros|St|Mr|Mrs|vs|ca|nr|fx|bl\.a|f\.eks)\.$/.test(f)) r.push(d); else if (f) r[r.length - 1] = f + ' ' + d; else if (d) r.push(d); } return r; };
    const kortS = saet2(hTekst).filter(x => !/^(PEGI|App Store)\b[^.]*\d/.test(x)), omS = app && !T?.p ? saet2((e.om || [])[0]) : [];
    const omP = []; for (const x of omS.length ? [...kortS.slice(1), ...omS] : []) { if (omP.length === 3 || omP.join('').length + x.length > 330) break; omP.push(x); }
    const omRest = [omS.filter(x => !omP.includes(x)).join(' '), ...(e.om || []).slice(1)].filter(Boolean);
    const omKilde = [...(it.es || []), ...(it.ig?.[1] ? [{ navn: 'IGDB', url: it.ig[1] }] : [])].filter(x => /^(PEGI|App Store|Google Play|Wikipedia|IGDB|Steam|Nintendo)/.test(x.navn) && x.url).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.navn)}</a>`).join(', ');
    const omHtml = app && !T?.p && (kortS.length || omP.length) ? `<p class="nlead">${esc(kortS[0] || omP.shift())}</p>${omP.length ? `<ul class="npkt">${omP.map(x => `<li>${esc(x.replace(/\.$/, ''))}</li>`).join('')}</ul>` : kortS.length > 1 ? `<p>${esc(kortS.slice(1).join(' '))}</p>` : ''}${omRest.length ? `<details><summary>Læs mere</summary>${omRest.map(x => `<p>${esc(x)}</p>`).join('')}</details>` : ''}<small>AI, ud fra ${omS.length && omKilde ? 'kilderne: ' + omKilde : 'kilden: ' + kilde}</small>` : '';
    const ibH = ib.filter(x => !IB_KAT.includes(x[0])), ibA = ibH.filter(x => !/^Ingen /.test(x[1]));
    const skjult = (titel, l) => l.length ? `<details><summary>${titel}</summary>${l.map(x => `<p>${esc(x[1])}</p>`).join('')}<small>AI, ud fra <a href="${esc(l[0][3])}" target="_blank" rel="noopener">${esc(l[0][2])}</a>. Ikke en officiel vurdering</small></details>` : '';
    const guider = [...videnFor(it).slice(0, 2).map(v => [`/viden/${v.k}/`, v.t]), ...guidesFor(it).slice(0, 2).map(g => [`/#/guide/${g.k}`, 'Guide: ' + g.t])];
    // Ejeren 31/12-2026: et åbnet kort skal give noget. En fane med kun én linje vises ikke; linjen flyttes op over Tryghed.
    // "Snak om det" vises kun, når der er spørgsmål eller guider. Tryghed skjules aldrig: at noget ikke er vurderet, er vigtigt at vide.
    const linje = kortS[0] || (app ? '' : dele[1]) || '';
    const tynd = !T?.p && !omP.length && !omRest.length && !ibH.length && (app ? kortS.length <= 1 : !dele[2]);
    const temaH = (e.temaer || []).length ? `<p class="ntema">${e.temaer.map(t => `<span>${esc(t)}</span>`).join('')}</p>` : '';
    const oeverst = tynd ? `${linje ? `<p class="nlead">${esc(linje)}</p>${kilde ? `<small class="nkil">AI, ud fra kilden: ${kilde}</small>` : ''}` : ''}${temaH}` : '';
    const punkter = tjek(it);
    const faner = [
      ['Tryghed', `${oeverst}${tjekHtml(punkter)}${f.m && f.c === 'graa' ? `<p><b>${esc(f.t)}</b><br>${esc(f.m)}</p>` : ''}${op.map(n => `<p><b>${esc(clean(n.titel))}</b><br>${esc(clean(n.tekst || ''))}</p>`).join('')}`],
      [app ? (it.k === 'spil' ? 'Om spillet' : 'Om appen') : 'Handlingen', !tynd && (hTekst || T?.p || ibH.length) && `${app && T ? '<small class="nifl">Ifølge udvikleren</small>' : ''}${T?.p ? `<p class="nlead">${esc(T.i)}</p><ul class="npkt">${T.p.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${T.h || ibA.length ? `<details><summary>Læs mere</summary>${T.h ? `<p>${esc(T.h)}</p>` : ''}${ibA.length ? `<p class="nafs"><b>Afslører mere:</b> ${ibA.map(x => esc(x[1])).join(' ')}</p><small>Punkterne under "Afslører mere" er skrevet af AI, ud fra <a href="${esc(ibA[0][3])}" target="_blank" rel="noopener">${esc(ibA[0][2])}</a>. Ikke en officiel vurdering</small>` : ''}</details>` : ''}` : omHtml ? omHtml : hTekst ? `<p class="nlead">${esc(dele[1])}</p>${dele[2] ? `<p>${esc(dele[2])}</p>` : ''}` : ''}${(hTekst || T?.p) && !omHtml && kilde ? `<small>AI, ud fra kilden: ${kilde}</small>` : ''}${temaH}${T?.p ? '' : skjult('Læs mere (kan afsløre slutningen)', ibH)}`],
      ['Snak om det', ((e.snak_om || []).length || guider.length) && `<h3>Før I går i gang</h3>${raad(it, f).map(x => `<p class="nraad">${esc(x)}</p>`).join('')}${(e.snak_om || []).length ? `<h3>Spørg bagefter</h3>${e.snak_om.map(q => `<p class="nboble">${esc(q)}</p>`).join('')}<small>Spørgsmålene er forslag fra AI, ud fra kilderne</small>` : ''}${guider.length ? `<h3>Læs mere</h3>${guider.map(([u, t]) => `<a class="nguide" href="${u}">${esc(t)}<span aria-hidden="true">›</span></a>`).join('')}` : ''}`],
    ].filter(x => x[1]);
    const html = `<img class="nton" src="${esc(it.img || '')}" alt=""><div class="nhero">${bred(it)}<span class="nskyg"></span>${godt(it) ? `<em>${esc(godt(it))}</em>` : ''}<div><h2 class="display">${esc(navn(it))}</h2><small>${esc([meta(it), hvor(it), alder(it)].filter(Boolean).join(' · '))}</small></div></div>
      <button type="button" class="nhjerte" aria-pressed="${isHusket(it.id)}" aria-label="Gem ${esc(navn(it))} på huskelisten">${heart(isHusket(it.id))}</button>
      <button type="button" class="nluk" aria-label="Luk kortet"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="nind">${bjaelke(it, f, v)}
      <div class="nfaner" role="tablist"${faner.length < 2 ? ' hidden' : ''}>${faner.map(([t], i) => `<button type="button" role="tab" aria-selected="${!i}">${esc(t)}</button>`).join('')}</div><div class="npanel" role="tabpanel" tabindex="0">${faner[0]?.[1] || ''}</div></div>
      <div class="nfodb"><button type="button" data-gaa="-1" aria-label="Forrige titel">${PIL(-1)}</button><a class="cta" href="${href(it)}">Se hele titlen</a><button type="button" data-gaa="1" aria-label="Næste titel">${PIL(1)}</button></div>`;
    return { html, faner, punkter };
  }
  // Tryk: kortet løfter sig, vokser og vender. Tryk udenfor, på krydset eller Esc vender det tilbage. Pile og swipe bladrer til næste titel.
  const rolig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function aabn(k) {
    document.getElementById('nlag')?.remove();
    let cur = k; const kort = [...k.parentElement.querySelectorAll(TRYK)].filter(idAf);
    const d = document.createElement('dialog'); d.id = 'nlag'; d.className = 'nlag';
    d.innerHTML = '<div class="nstor"><div class="nflip"><div class="nface"></div><div class="nbag"></div></div></div>';
    const st = d.firstChild, fl = st.firstChild, face = fl.firstChild, bag = fl.lastChild;
    const fyld = () => { const it = DB.alle.find(x => x.id === cur.dataset.nyt), { html, faner, punkter } = bagside(it);
      face.innerHTML = forside(it); bag.innerHTML = html; d.setAttribute('aria-label', navn(it));
      const tabs = [...bag.querySelectorAll('[role=tab]')], panel = bag.querySelector('.npanel');
      tabs.forEach((b, i) => { b.onclick = () => { tabs.forEach(x => x.setAttribute('aria-selected', x === b)); panel.innerHTML = faner[i][1]; panel.scrollTop = 0; };
        
        b.onkeydown = ev => { const n = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : -1; if (/^Arrow(Left|Right)$/.test(ev.key)) ev.stopPropagation(); if (tabs[n]) { tabs[n].focus(); tabs[n].click(); } }; });
      // Svaret står under felterne, så det felt, man trykker på, bliver stående.
      panel.onclick = ev => { const m = ev.target.closest('.nm'); if (!m) return; const g = panel.querySelector('.nsvar'), til = m.getAttribute('aria-pressed') !== 'true'; panel.querySelectorAll('.nm').forEach(x => x.setAttribute('aria-pressed', x === m && til)); g.innerHTML = til ? svarHtml(punkter[+m.dataset.i]) : ''; if (til) g.scrollIntoView({ block: 'nearest', behavior: rolig() ? 'auto' : 'smooth' }); };
      const hj = bag.querySelector('.nhjerte'); hj.onclick = () => { const on = toggleHusk(it.id); hj.setAttribute('aria-pressed', on); hj.innerHTML = heart(on); };
      bag.querySelector('.nluk').onclick = luk;
      bag.querySelectorAll('[data-gaa]').forEach(b => { const n = kort[kort.indexOf(cur) + +b.dataset.gaa]; b.disabled = !n; b.onclick = () => gaa(+b.dataset.gaa); }); };
    const fra = () => { const r = cur.getBoundingClientRect(), c = st.getBoundingClientRect(); return `translate(${r.left - c.left}px,${r.top - c.top}px) scale(${r.width / c.width},${r.height / c.height})`; };
    let skifter = false;
    async function gaa(dx) { const n = kort[kort.indexOf(cur) + dx]; if (!n || skifter) return; skifter = true;
      try { await hent(DB.alle.find(x => x.id === n.dataset.nyt)); } catch { skifter = false; return; }
      skifter = false; if (!d.isConnected) return; cur.style.visibility = ''; cur = n; if (cur.matches('.nkort')) { const r = cur.parentElement; r.scrollLeft = cur.offsetLeft - r.offsetLeft - (r.clientWidth - cur.offsetWidth) / 2; } else cur.scrollIntoView({ block: 'center' }); cur.style.visibility = 'hidden'; fyld();
      if (!rolig()) bag.animate([{ opacity: 0, transform: `rotateY(180deg) translateX(${dx * 46}px)` }, { opacity: 1, transform: 'rotateY(180deg)' }], { duration: 240, easing: 'ease-out' });
      (bag.querySelector(`[data-gaa="${dx}"]:not(:disabled)`) || bag.querySelector('.nluk')).focus(); }
    let lukker = false;
    function luk() { if (lukker) return; lukker = true; const slut = () => { document.documentElement.classList.remove('nlaas'); cur.style.visibility = ''; d.close(); d.remove(); cur.focus({ preventScroll: true }); };
      if (rolig()) return slut(); d.classList.remove('aaben'); st.style.transform = fra(); fl.style.transform = ''; setTimeout(slut, 520); }
    fyld(); document.body.append(d); d.showModal(); document.documentElement.classList.add('nlaas');
    st.style.transition = fl.style.transition = 'none'; st.style.transform = fra(); st.offsetWidth; st.style.transition = fl.style.transition = '';
    cur.style.visibility = 'hidden'; st.style.transform = 'none'; fl.style.transform = 'rotateY(180deg)'; d.classList.add('aaben'); setTimeout(() => d.style.setProperty('--d', '0s'), 1100);
    d.addEventListener('cancel', ev => { ev.preventDefault(); luk(); });
    d.addEventListener('click', ev => { if (ev.target === d) luk(); });
    d.addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return; if (ev.key === 'ArrowRight') gaa(1); if (ev.key === 'ArrowLeft') gaa(-1); });
    let x0 = null, y0 = 0; d.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
    d.addEventListener('touchend', ev => { if (x0 == null) return; const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) gaa(dx < 0 ? 1 : -1); }, { passive: true });
    d.addEventListener('click', ev => { const a = ev.target.closest('a[href]'); if (a && !a.target) { cur.style.visibility = ''; d.close(); d.remove(); document.documentElement.classList.remove('nlaas'); } }, true);
    bag.querySelector('.nluk').focus({ preventScroll: true });
  }

  // Forsiden tegnes straks ud fra den lette katalogfil. Detaljerne hentes først, når et kort åbnes.
  // Alle hylder med film, serier, apps og spil får det nye kort, i appens egen rækkefølge. Hylder med kanaler og guider røres ikke.
  const TITEL = { film: 1, serie: 1, app: 1, spil: 1 };
  function saet() {
    const age = getAge();
    for (const r of app.querySelectorAll('section.row .rail:not([data-ny])')) {
      const t = [...r.children]; if (!t.length || !t.every(x => x.matches('a.tile[href]'))) continue;
      const liste = t.map(x => DB.alle.find(it => href(it) === x.getAttribute('href')));
      if (!liste.every(it => it && TITEL[it.k])) continue;
      r.dataset.ny = '1'; r.classList.add('nrail'); r.classList.remove('lav'); r.innerHTML = liste.map(nytKort(age)).join('');
    }
  }
  // Prøve 1/1-2027: også rækkerne i listerne (fx "Apps til 3 år") åbner kortet. Rækken er stadig et link til titelsiden,
  // så titelsidens adresse virker som før for Google, delte links og tryk med ctrl/cmd.
  const TRYK = '.nkort, a.li[href]';
  const idAf = el => { if (!el.dataset.nyt) { const it = DB.alle.find(x => href(x) === el.getAttribute('href')); if (it && TITEL[it.k]) el.dataset.nyt = it.id; } return el.dataset.nyt; };
  const hent = it => it.lt ? loadDetail(it) : Promise.resolve();
  app.addEventListener('click', ev => {
    const a = ev.target.closest(TRYK); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (!a.matches('.nkort') && !a.closest('[data-kort]')) return; // søgning og huskeliste går til titelsiden som før
    const id = idAf(a), it = id && DB.alle.find(x => x.id === id); if (!it) return;
    ev.preventDefault(); ev.stopPropagation(); if (a.dataset.henter) return; a.dataset.henter = '1';
    // Kan detaljerne ikke hentes (fx uden net), går vi til titelsiden, som selv viser "Prøv igen".
    hent(it).then(() => { delete a.dataset.henter; if (a.isConnected) aabn(a); }, () => { delete a.dataset.henter; location.href = a.href; });
  }, true);
  ['hashchange', 'popstate'].forEach(n => addEventListener(n, () => { document.getElementById('nlag')?.remove(); document.documentElement.classList.remove('nlaas'); }));
  new MutationObserver(saet).observe(app, { childList: true }); saet();
})();
