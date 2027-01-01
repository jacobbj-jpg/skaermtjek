// Skærmaftalen (1/1-2027). Familien svarer på ét spørgsmål ad gangen, og svarene bliver til en aftale på papir.
// Alt gemmes kun på enheden (localStorage). Råd med link er fra kilden; valgmulighederne er skærmtjeks egne idéer.
(() => {
  const { DELE, tegn } = VAGT;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const SST = '<a href="https://www.sst.dk/vidensbase/forebyggelse/anbefalinger-om-brug-af-skaerm/skaermbrug-i-fritiden-saadan-kan-du-goere" target="_blank" rel="noopener">Sundhedsstyrelsen</a>';
  const BV = '<a href="https://bornsvilkar.dk/skaermguiden/6-9-aar/" target="_blank" rel="noopener">Børns Vilkår</a>';
  const MR = '<a href="https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf" target="_blank" rel="noopener">Medierådet</a>';
  const NOEGLE = 'skaermaftale';
  const ny = () => ({ trin: 0, boern: [{ id: 1, n: '', a: '' }], voksne: [{ id: 2, n: '' }], nr: 2, dato: '', vagt: { form: 'tv', farve: 'koral', oejne: 'to', mund: 'smil', top: 'antenne', navn: '' },
    valg: {}, egne: {}, steder: {}, tegning: {} });
  let s = ny();
  try { s = { ...ny(), ...JSON.parse(localStorage.getItem(NOEGLE) || '{}') }; } catch { /* ny aftale */ }
  s.voksne = s.voksne.map(v => typeof v === 'string' ? { n: v } : v);
  for (const p of [...s.boern, ...s.voksne]) p.id ||= ++s.nr; // hver person har et nummer, så to med samme navn har hver sin underskrift
  for (const p of [...s.boern, ...s.voksne]) if (s.tegning[p.n.trim()]) { s.tegning[p.id] = s.tegning[p.n.trim()]; delete s.tegning[p.n.trim()]; }
  const gem = () => { try { localStorage.setItem(NOEGLE, JSON.stringify(s)); } catch { /* privat vindue */ } };

  const og = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} og ${xs.at(-1)}`;
  const boern = () => s.boern.map(b => b.n.trim()).filter(Boolean);
  const voksne = () => s.voksne.map(v => v.n.trim()).filter(Boolean);
  const folk = () => [...s.boern, ...s.voksne].filter(p => p.n.trim());
  // Hvem reglen gælder: navnet, når der er ét barn, ellers "børnene". Aldrig "jeg", så man ikke er i tvivl om, hvem der menes.
  const barn = () => s.boern.filter(b => b.n.trim() || b.a).length > 1 ? 'børnene' : boern()[0] || 'barnet';
  const barnet = () => og(boern()) || 'Barnet';

  const tidsraad = () => {
    const a = s.boern.map(b => +b.a).filter(Boolean), smaa = a.some(x => x < 5), store = a.some(x => x > 4);
    const r = [];
    if (smaa || !a.length) r.push('højst 1 time om dagen for børn på 2–4 år');
    if (store || !a.length) r.push('højst 1–2 timer om dagen for børn på 5–17 år, afhængigt af alder');
    return `${SST} siger ${og(r)}. Det gælder al skærm i fritiden, og mindre er bedre.`;
  };
  // Steder, hvor familien ser og spiller. Hvert sted får en grad af frihed, og titler er valgfri. steder: { navn: { frihed, titler } }.
  const STEDER = ['Film og serier', 'YouTube', 'YouTube Kids', 'Spil på telefonen', 'Spil på tablet', 'PlayStation', 'Nintendo Switch', 'Xbox', 'Computer'];
  const FRIHED = ['Vælger selv', 'Spørger først', 'Kun sammen med en voksen'];
  const steder = () => [...STEDER, ...Object.keys(s.steder).filter(x => !STEDER.includes(x))].filter(x => s.steder[x] && !s.steder[x].af); // af = valgt fra igen, men svarene er gemt
  const MAX = 3; // familiens egne idéer pr. spørgsmål og egne steder, så aftalen kan være på ét ark
  const TID = ['1 afsnit', '2 afsnit', '2 spil', 'En halv time', '1 time', '1½ time', '2 timer', 'Ingen skærm'];

  // hvem: 'barn' = barnet bestemmer, ellers vælger de sammen. papir = overskriften i aftalen.
  const TRIN = [
    { k: 'hvem', farve: '#FBF7F0' },
    { k: 'vagt', farve: '#F6C552', hvem: 'barn' },
    { k: 'hvornaar', farve: '#A9D8C8', ting: 'sol', q: 'Hvornår må skærmen være tændt?', papir: 'Skærmen må være tændt',
      valg: ['Efter skole eller børnehave', 'Mens maden bliver lavet', 'Efter aftensmaden', 'Weekendmorgen', 'Når vi ser noget sammen', 'På lange køreture'] },
    { k: 'tid', farve: '#F9B9A5', ting: 'ur', q: 'Hvor længe må skærmen være tændt?', raad: tidsraad,
      grupper: [['hverdag', 'På en hverdag'], ['weekend', 'På en weekenddag']] },
    { k: 'fri', farve: '#CDBFF2', ting: 'gaffel', q: 'Hvor og hvornår er der skærmfrit?', papir: 'Her er der skærmfrit', raad: () => `${BV} råder til skærmfri måltider og ingen skærm den sidste time før sengetid.`,
      valg: ['Ved bordet, når vi spiser', 'I sengen', 'Den sidste time før sengetid', 'På badeværelset', 'Når vi har gæster', 'Når vi leger udenfor'] },
    { k: 'hvad', farve: '#F6C552', ting: 'popcorn', q: () => `Hvad må ${barn()} se og spille?`, under: 'Vælg alt det, familien bruger. I behøver ikke nævne bestemte spil eller film.', papir: 'Når der kommer noget nyt',
      valg: ['Spørg en voksen, før det bliver hentet', 'Prøv det sammen med en voksen første gang', 'Køb kun noget, når en voksen har sagt ja', 'Spil kun med nogen, man kender'] },
    { k: 'stop', farve: '#A9C9EC', ting: 'maane', q: 'Hvordan slukker vi skærmen?', papir: 'Sådan slukker vi', raad: () => `${BV} råder til at aftale antal spil eller runder med barnet og bruge spillets egne pauser til at stoppe.`,
      valg: ['En voksen siger til lidt før', 'Afsnittet eller banen må gøres færdig', () => `${barn()} trykker selv på sluk`, 'Alle siger “Godnat, skærm!” i kor', 'Alle giver high five', () => `${barn()} vælger, hvad familien laver bagefter`] },
    { k: 'voksen', farve: '#F9B9A5', ting: 'mobil', hvem: 'barn', q: 'Hvad skal de voksne love?', papir: 'De voksne lover at', raad: () => `${MR} råder til regler, der gælder for hele familien, også de voksne.`,
      valg: ['lægge telefonen væk, når vi spiser', () => `kigge op, når ${barn()} siger noget`, () => `se eller spille med, når ${barn()} spørger`, () => `spørge, før de deler billeder af ${barn()}`, () => `holde de samme skærmfri tider som ${barn()}`] },
    { k: 'glem', farve: '#A9D8C8', ting: 'kylling', hvem: 'barn', q: 'Hvad skal man gøre, hvis man glemmer aftalen?', under: 'Det gælder også de voksne.', papir: 'Den, der glemmer aftalen, skal',
      valg: ['danse kyllingedans', 'synge en sang, de andre vælger', 'fortælle en vittighed', 'gå baglæns ud i køkkenet', 'sige undskyld som en robot', 'give alle et kram'] },
    { k: 'skriv', farve: '#F6C552' },
    { k: 'faerdig', farve: '#FBF7F0' },
  ];
  const tekst = v => typeof v === 'function' ? v() : v;
  // Et valg gemmes som nummer (sidens egne) eller tekst (familiens egne), så navne kan rettes bagefter.
  const valgte = t => (s.valg[t.k] || []).map(x => typeof x === 'number' ? tekst(t.valg[x]) : x).filter(Boolean).map(x => t.k === 'stop' ? stor(x) : x);
  const stor = x => x.charAt(0).toUpperCase() + x.slice(1);

  const el = id => document.getElementById(id);
  const knap = (attr, label, paa, kl = 'valg') => `<button type="button" class="${kl}" ${attr} aria-pressed="${!!paa}">${esc(label)}</button>`;
  const hvemMaerke = t => `<p class="tur${t.hvem === 'barn' ? ' barn' : ''}">${t.hvem === 'barn' ? `${esc(barnet())} bestemmer` : 'Bestem det sammen'}</p>`;

  // Prikkerne på knapperne viser, hvor mange slags der er, og hvilken man er nået til.
  const slags = k => `<span class="slags" aria-hidden="true">${DELE[k][1].map(x => `<i class="${x === s.vagt[k] ? 'her' : ''}"></i>`).join('')}</span>`;

  const vaek = (k, i) => s[k].length > 1 ? `<button type="button" class="vaek" data-vaek="${k}" data-nr="${i}" aria-label="Fjern ${esc(s[k][i].n.trim()) || (k === 'boern' ? `barn ${i + 1}` : `voksen ${i + 1}`)}">×</button>` : '';
  const SIDER = {
    hvem: () => `<div class="figur">${tegn(s.vagt)}</div>
      <h1 tabindex="-1">Lav jeres egen skærmaftale</h1>
      <p class="intro">I svarer på syv spørgsmål sammen. Børnene bestemmer nogle af dem, også hvad de voksne skal love. Til sidst skriver alle under, og I kan hænge aftalen op.</p>
      <fieldset><legend>Hvilke børn er med?</legend>${s.boern.map((b, i) => `<div class="person"><input data-barn="${i}" value="${esc(b.n)}" maxlength="20" placeholder="Navn" aria-label="Barn ${i + 1}, navn" autocomplete="off"><select data-alder="${i}" aria-label="Barn ${i + 1}, alder"><option value="">Alder</option>${Array.from({ length: 16 }, (_, n) => `<option${+b.a === n + 2 ? ' selected' : ''} value="${n + 2}">${n + 2} år</option>`).join('')}</select>${vaek('boern', i)}</div>`).join('')}
      ${s.boern.length < 4 ? '<button type="button" class="plus" data-plus="boern">+ Et barn mere</button>' : ''}</fieldset>
      <fieldset><legend>Hvilke voksne er med?</legend>${s.voksne.map((v, i) => `<div class="person"><input data-voksen="${i}" value="${esc(v.n)}" maxlength="20" placeholder="Fx mor, far eller et navn" aria-label="Voksen ${i + 1}, navn" autocomplete="off">${vaek('voksne', i)}</div>`).join('')}
      ${s.voksne.length < 4 ? '<button type="button" class="plus" data-plus="voksne">+ En voksen mere</button>' : ''}</fieldset>
      <p class="lille">Det, I skriver, bliver på jeres egen enhed. Vi kan ikke se det.</p>`,
    vagt: t => `${hvemMaerke(t)}<h1 tabindex="-1">Byg jeres skærmvagt</h1><p class="intro">Figuren passer på aftalen og følger med jer hele vejen.</p>
      <div class="figur stor" id="vagten">${tegn(s.vagt)}</div>
      <p class="vink" id="vink">Tryk flere gange på en knap for at se flere slags.</p>
      <div class="dele">${Object.entries(DELE).map(([k, [navn]]) => `<button type="button" data-del="${k}" aria-describedby="vink">${navn}${slags(k)}</button>`).join('')}<button type="button" class="tilf" data-tilf>Bland det hele</button></div>
      <label class="navn">Hvad hedder den?<input data-vagtnavn value="${esc(s.vagt.navn)}" maxlength="18" placeholder="Fx Blinke eller Bøvsbox" autocomplete="off"></label>`,
    skriv: () => `<div class="figur">${tegn(s.vagt, { ting: 'blyant' })}</div><h1 tabindex="-1">Skriv under</h1><p class="intro">Brug en finger. En krusedulle eller en tegning gælder også.</p>
      ${folk().map(({ n }, i) => `<div class="under"><b>${esc(n)}</b><canvas data-under="${i}" width="640" height="260" role="img" aria-label="Felt til underskrift fra ${esc(n)}. Kan også skrives i hånden på papiret."></canvas><button type="button" class="ryd" data-ryd="${i}">Prøv igen</button></div>`).join('') || '<p class="intro">I har ikke skrevet navne på. Så kan I skrive under i hånden på papiret.</p>'}
      <fieldset><legend>Hvornår ser vi på aftalen igen?</legend><div class="valgene">${IGEN.map(x => knap(`data-en="igen" data-v="${esc(x)}"`, x, s.valg.igen === x)).join('')}</div></fieldset>`,
    faerdig: () => `<h1 tabindex="-1">Sådan! Aftalen er klar</h1><p class="intro">${s.vagt.navn.trim() ? esc(s.vagt.navn.trim()) : 'Skærmvagten'} passer på den nu. Hæng den op, hvor alle kan se den.</p><p class="intro" id="langt" hidden><b>Aftalen er meget lang, så skriften bliver lille på papir.</b> Gå tilbage, og vælg lidt færre ting, hvis den skal være let at læse.</p>`,
  };
  // Under den færdige aftale. Send og print står også i bunden af skærmen hele tiden.
  const efter = () => `<div class="slut"><p class="lille" id="sendinfo" role="status">“Send aftalen” giver en pdf med navne, svar og underskrifter. Send den til jer selv, fx på mail.</p>
        <button type="button" class="tilbage" data-print="tom">Print en tom til at tegne på</button></div>
      <section class="del"><h2>Vis jeres skærmvagt frem</h2><img id="delbillede" alt="Billede med jeres skærmvagt og teksten: Vi har lavet vores egen skærmaftale" width="1080" height="1350"><div><p>Kun billedet her, fx til sociale medier. Aftalen, navne og underskrifter er ikke med.</p><button type="button" class="tilbage" data-delbillede>Del kun billedet</button></div></section>
      <button type="button" class="plus" data-gaa="-1">Tilbage og ret noget</button><button type="button" class="plus" data-forfra>Slet og begynd forfra</button>`;
  const IGEN = ['Om 2 uger', 'Om 1 måned', 'I næste ferie', 'Ved næste fødselsdag'];

  const hent = (blob, navn) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = navn; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
  // Billedet til deling tegnes forfra og får kun vagtens udseende med: aldrig navne (heller ikke vagtens), svar eller underskrifter.
  const svgUrl = v => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tegn(v).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="780" height="738" '))}`;
  // Telefonens delemenu, ellers hentes filen. Filerne laves på forhånd, for Safari kræver, at der deles med det samme, der trykkes.
  const del = f => { if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') hent(f, f.name); }); else hent(f, f.name); };
  let pdffil = null;
  const lavPdf = async () => { pdffil = null; pdffil = new File([await aftalePdf(el('papir').querySelector('.ark'), svgUrl(s.vagt))], 'vores-skaermaftale.pdf', { type: 'application/pdf' }); return pdffil; };
  let delfil = null;
  const delbillede = async () => {
    delfil = null;
    const c = document.createElement('canvas'), x = c.getContext('2d'), v = { ...s.vagt, navn: '' }; c.width = 1080; c.height = 1350;
    const svg = new Image(); svg.src = svgUrl(v);
    await Promise.all([svg.decode(), document.fonts.load('800 100px "Bricolage Grotesque"')]);
    x.fillStyle = v.farve === 'sol' ? '#A9D8C8' : v.top === 'krone' ? (v.farve === 'koral' ? '#A9D8C8' : '#F9B9A5') : '#F6C552'; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = '#1E2A24'; x.textAlign = 'center'; x.font = '800 104px "Bricolage Grotesque"';
    x.fillText('Vi har lavet vores', 540, 210); x.fillText('egen skærmaftale', 540, 318);
    x.drawImage(svg, 180, 440, 780, 738);
    x.font = '800 50px "Bricolage Grotesque"'; x.fillText('skaermtjek.dk', 540, 1270);
    const b = await new Promise(f => c.toBlob(f, 'image/png')); if (!el('delbillede')) return;
    delfil = new File([b], 'vores-skaermvagt.png', { type: 'image/png' }); el('delbillede').src = URL.createObjectURL(b);
  };

  const stedvalg = () => {
    const alle = [...STEDER, ...Object.keys(s.steder).filter(x => !STEDER.includes(x))];
    return `<div class="valgene">${alle.map(x => knap(`data-sted="${esc(x)}"`, x, s.steder[x] && !s.steder[x].af)).join('')}</div>
      ${alle.length - STEDER.length < MAX ? '<form class="egen" data-nytsted><input maxlength="30" placeholder="Et andet sted eller en app" aria-label="Et andet sted eller en app" autocomplete="off"><button>Tilføj</button></form>' : ''}
      ${steder().map(x => `<fieldset class="sted"><legend>${esc(x)}</legend><div class="frihed">${FRIHED.map((f, i) => `<button type="button" data-frihed="${i}" data-hos="${esc(x)}" aria-pressed="${s.steder[x].frihed === i}">${f}</button>`).join('')}</div>
        <input data-titler="${esc(x)}" value="${esc(s.steder[x].titler)}" maxlength="60" placeholder="Skriv titler, hvis I vil" aria-label="${esc(x)}: titler, hvis I vil" autocomplete="off"></fieldset>`).join('')}
      <p class="lille">I tvivl om en titel? <a href="/#/soeg" target="_blank" rel="noopener">Slå den op på skærmtjek</a>.</p>
      <h2 class="mellem">Når der kommer noget nyt</h2>`;
  };

  const spoerg = t => {
    const egne = s.egne[t.k] || [], v = s.valg[t.k] || [];
    return `<div class="figur" id="vagten">${tegn(s.vagt, { ting: t.ting, sover: t.k === 'stop' && v.length > 0 })}</div>${hvemMaerke(t)}
      <h1 tabindex="-1">${esc(tekst(t.q))}</h1>${t.under ? `<p class="intro">${t.under}</p>` : ''}
      ${t.k === 'hvad' ? stedvalg() : ''}
      ${t.grupper ? t.grupper.map(([k, navn]) => `<fieldset><legend>${navn}</legend><div class="valgene">${TID.map(x => knap(`data-en="${k}" data-v="${esc(x)}"`, x, s.valg[k] === x)).join('')}</div></fieldset>`).join('')
        : `<div class="valgene">${t.valg.map((x, i) => knap(`data-valg="${i}"`, stor(tekst(x)), v.includes(i))).join('')}${egne.map(x => knap(`data-egen="${esc(x)}"`, stor(x), v.includes(x))).join('')}</div>
      ${egne.length < MAX ? '<form class="egen"><input maxlength="60" placeholder="Jeres egen idé" aria-label="Jeres egen idé" autocomplete="off"><button>Tilføj</button></form>' : ''}`}
      ${t.raad ? `<p class="raad">${t.raad()}</p>` : ''}`;
  };

  // Aftalen på papir. Tomme felter får streger, så familien kan skrive i hånden.
  const papir = tom => {
    const streger = n => '<i class="streg"></i>'.repeat(n);
    const liste = xs => xs.length && !tom ? `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : streger(3);
    const felt = (h, inde, kl = '') => `<div class="felt ${kl}"><h3>${h}</h3>${inde}</div>`;
    const af = k => TRIN.find(t => t.k === k), punkt = k => felt(af(k).papir, liste(valgte(af(k))), k);
    const tid = (k, n) => `<p>${n}: ${s.valg[k] && !tom ? `<b>${esc(s.valg[k])}</b>` : '<i class="kort"></i>'}</p>`;
    const under = tom ? [{}, {}, {}, {}] : folk().length ? folk() : [{}, {}, {}];
    const stedliste = () => !steder().length || tom ? streger(3) : `<ul>${steder().map(x => { const { frihed, titler } = s.steder[x]; return `<li><b>${esc(x)}</b>${typeof frihed === 'number' ? `: ${FRIHED[frihed].toLowerCase()}` : ''}${titler.trim() ? ` (${esc(titler.trim())})` : ''}</li>`; }).join('')}</ul>`;
    const dato = new Date(s.dato || Date.now()).toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' });
    el('papir').innerHTML = `<div class="ark"><header><div><h2>Vores skærmaftale</h2><p>${tom || !boern().length ? 'Mellem <i class="kort lang"></i>' : `Mellem ${esc(og([...boern(), ...voksne()]))}`}</p></div>
      <figure>${tegn(s.vagt, { tom })}<figcaption>${s.vagt.navn.trim() && !tom ? `${esc(s.vagt.navn.trim())} passer på aftalen` : 'Skærmvagten hedder <i class="kort"></i>'}</figcaption></figure></header>
      <div class="felter">${punkt('hvornaar')}${felt('Så længe om dagen', tid('hverdag', 'Hverdag') + tid('weekend', 'Weekend'), 'tid')}${punkt('fri')}${felt(esc(`Det må ${tom ? 'børnene' : barn()} se og spille`), stedliste(), 'maa')}${punkt('hvad')}${punkt('stop')}${punkt('voksen')}${punkt('glem')}</div>
      <p class="altid">Hvis noget på skærmen føles forkert, siger man det altid til en voksen.</p>
      <div class="navne">${under.map(({ n, id }) => `<div>${s.tegning[id] ? `<img src="${s.tegning[id]}" alt="">` : ''}<span>${esc(n) || '&nbsp;'}</span></div>`).join('')}</div>
      <footer><span>Dato: ${tom ? '<i class="kort"></i>' : dato}</span><span>Vi ser på den igen: ${s.valg.igen && !tom ? esc(s.valg.igen.toLowerCase()) : '<i class="kort"></i>'}</span><span>skaermtjek.dk</span></footer></div>`;
    tilpas();
  };
  // Måler arket med papirets mål og gør skriften mindre, indtil det hele kan være på 190 x 246 mm (se @media print).
  const tilpas = () => {
    const a = el('papir').firstElementChild, b = a.offsetWidth; if (!b) return;
    a.classList.add('maal');
    for (let n = 180; n <= 560; n += 5) { a.style.setProperty('--n', n); if (a.offsetHeight <= b * 246 / 190) break; }
    if (el('langt')) el('langt').hidden = +a.style.getPropertyValue('--n') < 320;
    a.classList.remove('maal');
  };

  // Gul figur eller krone på gul baggrund forsvinder, så dér bliver baggrunden lys. Det samme for de andre farver.
  const SAMME = { sol: '#F6C552', mint: '#A9D8C8', lilla: '#CDBFF2', himmel: '#A9C9EC', koral: '#F9B9A5' };
  const baggrund = () => { const f = TRIN[s.trin].farve; document.documentElement.style.setProperty('--trin', f === SAMME[s.vagt.farve] || (s.vagt.top === 'krone' && f === SAMME.sol) ? '#FBF7F0' : f); };

  const vis = (fokus = true) => {
    const t = TRIN[s.trin];
    if (t.k === 'faerdig') s.dato ||= new Date().toISOString();
    const kladder = fokus ? [] : [...document.querySelectorAll('.egen')].map(f => ['nytsted' in f.dataset, f.querySelector('input').value]); // halvt skrevne idéer overlever, at siden tegnes igen
    baggrund(); document.body.dataset.trin = t.k;
    el('prikker').innerHTML = s.trin && s.trin < TRIN.length - 1 ? `<span role="img" aria-label="Trin ${s.trin} af ${TRIN.length - 2}">${TRIN.slice(1, -1).map((_, i) => `<i class="${i < s.trin ? 'naaet' : ''}"></i>`).join('')}</span>` : '';
    el('trin').innerHTML = `<div class="kort-trin">${(SIDER[t.k] || spoerg)(t)}</div>
      <div class="bund">${t.k === 'faerdig' ? '<button type="button" class="frem" data-send>Send aftalen</button><button type="button" class="tilbage" data-print>Print</button>' : s.trin ? '<button type="button" class="tilbage" data-gaa="-1">Tilbage</button>' : ''}${s.trin < TRIN.length - 1 ? `<button type="button" class="frem" data-gaa="1">${s.trin === 0 ? 'Begynd' : t.k === 'skriv' ? 'Se aftalen' : 'Næste'}</button>` : ''}</div>`;
    for (const [sted, v] of kladder) { const f = [...document.querySelectorAll('.egen')].find(f => 'nytsted' in f.dataset === sted); if (f) f.querySelector('input').value = v; }
    el('efter').innerHTML = t.k === 'faerdig' ? efter() : '';
    if (t.k === 'skriv') underskrifter();
    papir(); gem();
    if (t.k === 'faerdig') { delbillede(); lavPdf().catch(() => {}); }
    if (fokus) { scrollTo(0, 0); document.querySelector('#trin h1').focus({ preventScroll: true }); }
  };
  const nyVagt = o => { baggrund(); document.querySelectorAll('[data-del]').forEach(b => { b.querySelector('.slags').outerHTML = slags(b.dataset.del); }); el('vagten').innerHTML = tegn(s.vagt, o); el('vagten').classList.remove('hop'); void el('vagten').offsetWidth; el('vagten').classList.add('hop'); };

  function underskrifter() {
    const alle = folk();
    document.querySelectorAll('canvas[data-under]').forEach(c => {
      // Der tegnes på et større, usynligt felt (kant P hele vejen rundt), så intet går tabt, når fingeren ryger uden for rammen.
      const { id } = alle[c.dataset.under], x = c.getContext('2d'), P = 400, B = c.width, H = c.height, stort = document.createElement('canvas'), y = stort.getContext('2d'); let nede = false, kasse = [0, 0, B, H];
      stort.width = B + 2 * P; stort.height = H + 2 * P;
      Object.assign(y, { lineWidth: 7, lineCap: 'round', lineJoin: 'round', strokeStyle: '#1E2A24' });
      const vis = () => { x.clearRect(0, 0, B, H); x.drawImage(stort, -P, -P); };
      if (s.tegning[id]) { const b = new Image(); b.onload = () => { y.drawImage(b, P, P); vis(); }; b.src = s.tegning[id]; }
      const streg = e => {
        const r = c.getBoundingClientRect(), px = (e.clientX - r.left) * B / r.width, py = (e.clientY - r.top) * H / r.height;
        kasse = [Math.min(kasse[0], px - 6), Math.min(kasse[1], py - 6), Math.max(kasse[2], px + 6), Math.max(kasse[3], py + 6)];
        y.lineTo(px + P, py + P); y.stroke(); vis();
      };
      c.onpointerdown = e => { nede = true; c.setPointerCapture(e.pointerId); y.beginPath(); streg(e); streg(e); e.preventDefault(); };
      c.onpointermove = e => { if (nede) streg(e); };
      c.onpointerup = c.onpointercancel = () => {
        if (!nede) return; nede = false;
        const [l, o, r, u] = [Math.max(kasse[0], -P), Math.max(kasse[1], -P), Math.min(kasse[2], B + P), Math.min(kasse[3], H + P)], k = Math.min(B / (r - l), H / (u - o));
        // Kun den gemte udgave gøres mindre. Det, man ser, mens man skriver, bliver stående.
        const ud = document.createElement('canvas'); ud.width = B; ud.height = H;
        ud.getContext('2d').drawImage(stort, l + P, o + P, r - l, u - o, 0, 0, (r - l) * k, (u - o) * k);
        s.tegning[id] = ud.toDataURL(); s.dato = new Date().toISOString(); papir(); gem();
      };
      c.ryd = () => { kasse = [0, 0, B, H]; y.clearRect(0, 0, stort.width, stort.height); vis(); };
    });
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, t = TRIN[s.trin];
    if (d.gaa) { document.querySelectorAll('.egen').forEach(tilfoej); s.trin += +d.gaa; vis(); }
    else if (d.plus) { s[d.plus].push({ id: ++s.nr, n: '', a: '' }); vis(false); [...document.querySelectorAll(d.plus === 'boern' ? '[data-barn]' : '[data-voksen]')].at(-1).focus(); }
    else if (d.vaek) { const [p] = s[d.vaek].splice(+d.nr, 1); delete s.tegning[p.id]; vis(false); document.querySelector(d.vaek === 'boern' ? '[data-barn]' : '[data-voksen]').focus(); }
    else if (d.del) { const xs = DELE[d.del][1]; s.vagt[d.del] = xs[(xs.indexOf(s.vagt[d.del]) + 1) % xs.length]; nyVagt(); papir(); gem(); }
    else if ('tilf' in d) { for (const [k, [, xs]] of Object.entries(DELE)) s.vagt[k] = xs[Math.floor(Math.random() * xs.length)]; nyVagt(); papir(); gem(); }
    else if (d.valg || d.egen) {
      const v = s.valg[t.k] ||= [], x = d.valg ? +d.valg : d.egen, i = v.indexOf(x);
      if (i < 0) v.push(x); else v.splice(i, 1);
      b.setAttribute('aria-pressed', i < 0); nyVagt({ ting: t.ting, sover: t.k === 'stop' && v.length > 0 }); papir(); gem();
    }
    else if (d.sted) { const x = s.steder[d.sted]; if (x) x.af = !x.af; else s.steder[d.sted] = { titler: '' }; vis(false); [...document.querySelectorAll('[data-sted]')].find(x => x.dataset.sted === d.sted)?.focus({ preventScroll: true }); }
    else if (d.hos) { const x = s.steder[d.hos], i = +d.frihed; x.frihed = x.frihed === i ? null : i; b.parentNode.querySelectorAll('button').forEach((k, n) => k.setAttribute('aria-pressed', x.frihed === n)); papir(); gem(); }
    else if (d.en) { s.valg[d.en] = s.valg[d.en] === d.v ? '' : d.v; document.querySelectorAll(`[data-en="${d.en}"]`).forEach(k => k.setAttribute('aria-pressed', k.dataset.v === s.valg[d.en])); if (el('vagten')) nyVagt({ ting: t.ting }); papir(); gem(); }
    else if (d.ryd) { const c = document.querySelector(`[data-under="${d.ryd}"]`); c.ryd(); delete s.tegning[folk()[d.ryd].id]; papir(); gem(); }
    else if ('print' in d) { papir(d.print === 'tom'); print(); }
    else if ('delbillede' in d) { if (delfil) del(delfil); }
    else if ('send' in d) { if (pdffil) del(pdffil); else lavPdf().then(del).catch(() => { el('sendinfo').textContent = 'Det lykkedes ikke at lave pdf’en på denne enhed. Prøv “Print” i stedet.'; el('sendinfo').scrollIntoView({ block: 'center' }); }); }
    else if ('forfra' in d) { if (d.forfra) { s = ny(); vis(); } else { b.dataset.forfra = '1'; b.textContent = 'Tryk igen for at slette aftalen'; } }
  });
  addEventListener('afterprint', () => papir());
  addEventListener('resize', tilpas); document.fonts.ready.then(tilpas); // mål igen, når skrifterne er hentet
  // Lægger teksten i et "egen idé"-felt til aftalen. Kaldes også ved Næste, så en idé ikke går tabt, hvis man glemmer Tilføj.
  function tilfoej(form) {
    const f = form.querySelector('input'), x = f.value.trim(), k = TRIN[s.trin].k; f.value = ''; if (!x) return false;
    if ('nytsted' in form.dataset) { (s.steder[x] ||= { titler: '' }).af = false; return true; }
    if (!(s.egne[k] ||= []).includes(x)) s.egne[k].push(x);
    if (!(s.valg[k] ||= []).includes(x)) s.valg[k].push(x);
    return true;
  }
  document.addEventListener('submit', e => {
    e.preventDefault(); const sted = 'nytsted' in e.target.dataset;
    if (!tilfoej(e.target)) return;
    vis(false); document.querySelector(sted ? '[data-nytsted] input' : '.egen:not([data-nytsted]) input')?.focus();
  });
  document.addEventListener('input', e => {
    const d = e.target.dataset, v = e.target.value;
    if (d.barn) s.boern[d.barn].n = v; else if (d.alder) s.boern[d.alder].a = v; else if (d.voksen) s.voksne[d.voksen].n = v;
    else if (d.titler) s.steder[d.titler].titler = v; else if ('vagtnavn' in d) s.vagt.navn = v; else return;
    papir(); gem();
  });
  vis(false);
})();
