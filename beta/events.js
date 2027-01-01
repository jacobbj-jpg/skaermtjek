// Store tv-events for børn, øverst på forsiden. Kun events, hvor vi har mindst fire titler til barnets alder at vise sammen med kortet
// (PO 1/1-2027: ingen almindelige sportskampe, siden er ikke en tv-guide). Datoer, tider og kanaler kommer fra de navngivne kilder, aldrig fra AI.
// Kortet og hylden vises fra 7 dage før udsendelsen og er væk dagen efter. Det kræver ingen udgivelse.
// tjekket = den dag, tid og kanal sidst blev tjekket. Er det mere end 21 dage før udsendelsen, vises kortet ikke, før det er tjekket igen.
// Direkte tv har ingen aldersmærkning, så kortet siger "ikke vurderet". Tjekkes om fredagen, se docs/REDAKTION.md.
// Hver key skal have en hylde med samme navn i THEMES (app.js), en tegning i TEGN og en linje i ROWS (build-titles.mjs).
globalThis.EVENTS = [
  { key: 'mgp', navn: 'MGP', farve: '#CDBFF2', tjekket: '2027-01-01', dato: '2027-02-20', kl: '19.00', titel: 'MGP for børn', kanal: 'DR', note: 'Varer cirka 2 timer', hylde: 'Se sange, danse og tidligere shows herunder.',
    kilder: [['DR Koncerthuset', 'https://www.drkoncerthuset.dk/kalender/2027/mgp-2027/'], ['Eurovision Ireland', 'https://eurovisionireland.net/2026/03/06/%f0%9f%87%a9%f0%9f%87%b0-denmark-kolding-to-host-dmgp-2027-dmgp-junior-2027']] },
];
(() => {
  const DAG = 864e5, FOER = 7, FRISK = 21;
  const MD = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
  const UGE = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const dato = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const mellem = (a, b) => Math.round((b - a) / DAG); // hele dage, også hen over sommertid
  const dagTekst = (s, nu) => { const d = dato(s), n = mellem(nu, d); return n === 0 ? 'i dag' : n === 1 ? 'i morgen' : `${UGE[d.getDay()]} den ${d.getDate()}. ${MD[d.getMonth()]}`; };
  const stort = (s) => s[0].toUpperCase() + s.slice(1);
  // Højst ét event ad gangen: det, der sendes først.
  // proeve = forhåndsvisning med ?dag=: vises, selv om tiderne skal tjekkes igen først.
  const nu = (idag, proeve) => globalThis.EVENTS
    .filter((e) => { const n = mellem(idag, dato(e.dato)); return n >= 0 && n <= FOER && (proeve || mellem(dato(e.tjekket), dato(e.dato)) <= FRISK); })
    .sort((a, b) => a.dato.localeCompare(b.dato))[0] || null;
  // Egne, enkle tegninger i samme stil som guiderne. Aldrig programmets logo.
  const I = '#1E2A24', H = '#FFFDF8', S = '#F6C552', L = '#7A62C4';
  const ansigt = (x, y) => `<circle cx="${x - 7}" cy="${y}" r="2.8" fill="${I}"/><circle cx="${x + 7}" cy="${y}" r="2.8" fill="${I}"/><path d="M${x - 6} ${y + 7}q6 6 12 0" fill="none" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`;
  const mikrofon = `<path d="M-9 20h18l-4 44h-10z" fill="${I}"/><circle r="26" fill="${H}" stroke="${I}" stroke-width="5"/><path d="M-25 12h50" stroke="${I}" stroke-width="5"/>${ansigt(0, -6)}`;
  const node = (x, y, c) => `<path d="M${x} ${y}v-22l14-4v20" fill="none" stroke="${c}" stroke-width="4"/><circle cx="${x - 4}" cy="${y}" r="5" fill="${c}"/><circle cx="${x + 10}" cy="${y - 5}" r="5" fill="${c}"/>`;
  const stjerne = (x, y, r, c) => `<path d="M${x} ${y - r}q${r * .2} ${r * .8} ${r} ${r}q-${r * .8} ${r * .2}-${r} ${r}q-${r * .2}-${r * .8}-${r}-${r}q${r * .8}-${r * .2} ${r}-${r}z" fill="${c}"/>`;
  const TEGN = { mgp: `${stjerne(24, 30, 12, S)}${stjerne(100, 92, 10, S)}${node(92, 46, L)}<g transform="translate(56 50) rotate(14)">${mikrofon}</g>` };
  const kort = (idag, esc, proeve) => {
    const e = nu(idag, proeve), t = dato(e.tjekket);
    return `<section class="evt" aria-label="${esc(e.navn)} i tv" style="--evt:${e.farve}"><div class="evt-t"><h2 class="display">${esc(e.titel)}</h2><p class="evt-k">${stort(dagTekst(e.dato, idag))}<br>kl. ${esc(e.kl)} på ${esc(e.kanal)}</p><p class="evt-h">${esc(e.hylde)}</p></div><svg aria-hidden="true" viewBox="0 0 120 120">${TEGN[e.key]}</svg>
  <details><summary>Om udsendelsen</summary><p>${esc(e.note)}. Direkte tv er ikke vurderet. Kilder: ${e.kilder.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' og ')}, tjekket ${t.getDate()}. ${MD[t.getMonth()]}.</p></details></section>`;
  };
  globalThis.EVENT = { nu, kort, dato, mellem, FRISK };
})();
