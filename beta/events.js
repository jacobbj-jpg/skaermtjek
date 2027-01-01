// Store tv-events: ét lille kort øverst på forsiden (PO ja 1/1-2027). Datoer, tider og kanaler kommer fra de navngivne kilder, aldrig fra AI.
// Kortet vises fra 7 dage før første udsendelse og er væk dagen efter den sidste. Det kræver ingen udgivelse.
// tjekket = den dag, tider og kanal sidst blev tjekket. Er det mere end 21 dage før udsendelsen, vises kortet ikke, før det er tjekket igen.
// Direkte tv har ingen aldersmærkning, så kortet siger "ikke vurderet". Ingen resultater. Tjekkes hver fredag, se docs/REDAKTION.md.
globalThis.EVENTS = [
  { key: 'haandbold', navn: 'VM i håndbold', farve: '#F9B9A5', tjekket: '2027-01-01',
    kilder: [['Lex', 'https://lex.dk/VM_i_h%C3%A5ndbold_for_m%C3%A6nd_2027'], ['Sportsvideo', 'https://www.sportsvideo.dk/hvor-kan-man-se-haandboldlandsholdet/']],
    dele: [
      { dato: '2027-01-15', kl: '20.30', titel: 'Danmark – USA', kanal: 'TV 2' },
      { dato: '2027-01-17', kl: '20.30', titel: 'Angola – Danmark', kanal: 'DR' },
      { dato: '2027-01-19', kl: '20.30', titel: 'Danmark – Slovenien', kanal: 'TV 2' },
    ] },
  { key: 'mgp', navn: 'MGP', farve: '#CDBFF2', tjekket: '2027-01-01',
    kilder: [['DR Koncerthuset', 'https://www.drkoncerthuset.dk/kalender/2027/mgp-2027/'], ['Eurovision Ireland', 'https://eurovisionireland.net/2026/03/06/%f0%9f%87%a9%f0%9f%87%b0-denmark-kolding-to-host-dmgp-2027-dmgp-junior-2027']],
    dele: [{ dato: '2027-02-20', kl: '19.00', titel: 'MGP for børn 2027', kanal: 'DR', note: 'Varer cirka 2 timer' }] },
  // Kanalen for hver kamp er ikke meldt ud endnu (1/1-2027).
  { key: 'kvindevm', navn: 'VM i fodbold for kvinder', farve: '#A9D8C8', tjekket: '2027-01-01',
    kilder: [['DBU', 'https://www.dbu.dk/landshold/kvindelandshold/a-landsholdet/program/'], ['Fushi Nyheder', 'https://www.fushinyheder.dk/dr-sikrer-vm-2027-rettigheder-saadan-kan-du-se-kvindelandsholdet-hele-vejen-til-brasilien/']],
    dele: [
      { dato: '2027-06-25', kl: '18.00', titel: 'Colombia – Danmark', kanal: 'DR eller TV 2' },
      { dato: '2027-06-30', kl: '20.00', titel: 'Danmark – Marokko', kanal: 'DR eller TV 2' },
      { dato: '2027-07-05', kl: '21.00', titel: 'Danmark – England', kanal: 'DR eller TV 2' },
    ] },
];
(() => {
  const DAG = 864e5, FOER = 7, FRISK = 21;
  const MD = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
  const UGE = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const dato = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const mellem = (a, b) => Math.round((b - a) / DAG); // hele dage, også hen over sommertid
  const dagTekst = (s, nu) => { const d = dato(s), n = mellem(nu, d); return n === 0 ? 'i dag' : n === 1 ? 'i morgen' : `${UGE[d.getDay()]} den ${d.getDate()}. ${MD[d.getMonth()]}`; };
  const tv = (k) => k.replace(/ (\d)/g, '\u00a0$1'); // "TV 2" deles ikke over to linjer
  const kortChip = (s, nu) => { const n = mellem(nu, dato(s)); return n < 2 ? stort(dagTekst(s, nu)) : `${stort(UGE[dato(s).getDay()].slice(0, 3))}. ${kortDag(s)}`; };
  const kortDag = (s) => { const d = dato(s), m = MD[d.getMonth()]; return `${d.getDate()}. ${m.length > 4 ? `${m.slice(0, 3)}.` : m}`; };
  const stort = (s) => s[0].toUpperCase() + s.slice(1);
  // Det event, der vises på dagen (højst ét: det, der sendes først), med de udsendelser, der mangler.
  const nu = (idag) => globalThis.EVENTS
    .filter((e) => mellem(idag, dato(e.dele[0].dato)) <= FOER)
    .map((e) => ({ ...e, dele: e.dele.filter((x) => dato(x.dato) >= idag && mellem(dato(e.tjekket), dato(x.dato)) <= FRISK) }))
    .filter((e) => e.dele.length).sort((a, b) => a.dele[0].dato.localeCompare(b.dele[0].dato))[0] || null;
  // Egne, enkle tegninger i samme stil som guiderne. Aldrig stævnets logo eller forbundenes mærker.
  const I = '#1E2A24', H = '#FFFDF8', G = '#2F6B5A', K = '#F27B5A', S = '#F6C552', L = '#7A62C4';
  const ansigt = (x, y) => `<circle cx="${x - 7}" cy="${y}" r="2.8" fill="${I}"/><circle cx="${x + 7}" cy="${y}" r="2.8" fill="${I}"/><path d="M${x - 6} ${y + 7}q6 6 12 0" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`;
  const fart = (c) => `<path d="M8 84h16M2 98h18M12 112h14" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
  const net = (x, y, b, h, c) => { let d = ''; for (let n = 12; n < b; n += 12) d += `M${x + n} ${y}v${h}`; for (let n = 12; n < h; n += 12) d += `M${x} ${y + n}h${b}`; return `<path d="${d}" stroke="${c}" stroke-width="1.6" opacity=".55"/>`; };
  const ramme = (x, y, b, h) => { const d = `M${x} ${y + h}V${y}h${b}v${h}`; return `<path d="${d}" fill="none" stroke="${I}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${H}" stroke-width="7" stroke-linejoin="round"/>`; };
  const striber = (x, y, b, h) => `<path d="M${x} ${y + h}V${y}h${b}v${h}" fill="none" stroke="${K}" stroke-width="7" stroke-dasharray="11 11" stroke-linejoin="round"/>`;
  const haandbold = `<circle r="24" fill="${S}" stroke="${I}" stroke-width="5"/><path d="M-22-8Q-8-14-6-23M22-8Q8-14 6-23M-15 18Q0 10 15 18" fill="none" stroke="${I}" stroke-width="3"/>${ansigt(0, -2)}`;
  const fodbold = `<circle r="24" fill="${H}" stroke="${I}" stroke-width="5"/><path d="M-8-22h16l-4 7h-8zM-23-3l6 2 1 9-6 3zM23-3l-6 2-1 9 6 3zM-9 21l4-5h10l4 5z" fill="${I}"/>${ansigt(0, -3)}`;
  const mikrofon = `<path d="M-9 20h18l-4 44h-10z" fill="${I}"/><circle r="26" fill="${H}" stroke="${I}" stroke-width="5"/><path d="M-25 12h50" stroke="${I}" stroke-width="5"/>${ansigt(0, -6)}`;
  const node = (x, y, c) => `<path d="M${x} ${y}v-22l14-4v20" fill="none" stroke="${c}" stroke-width="4"/><circle cx="${x - 4}" cy="${y}" r="5" fill="${c}"/><circle cx="${x + 10}" cy="${y - 5}" r="5" fill="${c}"/>`;
  const stjerne = (x, y, r, c) => `<path d="M${x} ${y - r}q${r * .2} ${r * .8} ${r} ${r}q-${r * .8} ${r * .2}-${r} ${r}q-${r * .2}-${r * .8}-${r}-${r}q${r * .8}-${r * .2} ${r}-${r}z" fill="${c}"/>`;
  const TEGN = {
    haandbold: { lille: `${net(34, 22, 76, 88, I)}${ramme(34, 22, 76, 88)}${striber(34, 22, 76, 88)}${fart(I)}<g transform="translate(58 82)">${haandbold}</g>`,
      stor: `<path d="M0 118h360v40H0z" fill="${K}" opacity=".45"/>${net(176, 26, 156, 96, I)}${ramme(176, 26, 156, 96)}${striber(176, 26, 156, 96)}<path d="M28 124Q86 30 176 62" fill="none" stroke="${I}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/><g transform="translate(214 74) rotate(10) scale(1.25)">${haandbold}</g>` },
    mgp: { lille: `${stjerne(24, 30, 12, S)}${stjerne(100, 92, 10, S)}${node(92, 46, L)}<g transform="translate(56 50) rotate(14)">${mikrofon}</g>`,
      stor: `<path d="M60 0L10 158h130zM300 0l50 158H220z" fill="${H}" opacity=".45"/>${node(84, 84, L)}${node(262, 76, L)}${stjerne(40, 44, 14, S)}${stjerne(316, 104, 14, S)}${stjerne(232, 30, 9, S)}${stjerne(124, 118, 9, S)}<g transform="translate(180 60) rotate(8) scale(1.35)">${mikrofon}</g>` },
    kvindevm: { lille: `${net(34, 22, 76, 88, I)}${ramme(34, 22, 76, 88)}${fart(I)}<g transform="translate(58 82)">${fodbold}</g>`,
      stor: `<path d="M0 118h360v40H0z" fill="${G}" opacity=".5"/>${net(150, 26, 184, 96, I)}${ramme(150, 26, 184, 96)}<path d="M28 124Q86 20 170 58" fill="none" stroke="${I}" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/><g transform="translate(212 74) rotate(-10) scale(1.25)">${fodbold}</g>` },
  };
  // PRØVE: to retninger (?stil=b). Den, der ikke vælges, fjernes før udgivelsen.
  const kort = (idag, esc) => {
    const e = nu(idag); if (!e) return '';
    const [x, ...rest] = e.dele, t = dato(e.tjekket), T = TEGN[e.key], b = new URLSearchParams(location.search).get('stil') === 'b';
    const mere = `<details><summary>${rest.length ? 'Næste kampe og kilder' : 'Om udsendelsen'}</summary>${rest.length ? `<ul>${rest.map((r) => `<li><b>${kortDag(r.dato)} kl. ${esc(r.kl)} på ${esc(tv(r.kanal))}</b>${esc(r.titel)}</li>`).join('')}</ul>` : ''}<p>${x.note ? `${esc(x.note)}. ` : ''}Direkte tv er ikke vurderet. Kilder: ${e.kilder.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' og ')}, tjekket ${t.getDate()}. ${MD[t.getMonth()]}.</p></details>`;
    const dag = stort(dagTekst(x.dato, idag)), navn = `<p class="evt-n">${esc(e.navn)}</p>`, h = `<h2 class="display">${esc(x.titel)}</h2>`;
    return b
      ? `<section class="evt evt-b" aria-label="${esc(e.navn)} i tv" style="--evt:${e.farve}"><svg aria-hidden="true" viewBox="0 0 360 158" preserveAspectRatio="xMidYMax slice">${T.stor}</svg><div class="evt-t">${navn}${h}<p class="evt-k"><span>${kortChip(x.dato, idag)}</span><span>kl. ${esc(x.kl)}</span><span>${esc(tv(x.kanal))}</span></p>${mere}</div></section>`
      : `<section class="evt evt-a" aria-label="${esc(e.navn)} i tv" style="--evt:${e.farve}"><div class="evt-t">${navn}${h}<p class="evt-k">${dag}<br>kl. ${esc(x.kl)} på ${esc(tv(x.kanal))}</p></div><svg aria-hidden="true" viewBox="0 0 120 120">${T.lille}</svg>${mere}</section>`;
  };
  globalThis.EVENT = { nu, kort, dato, mellem, FRISK };
})();
