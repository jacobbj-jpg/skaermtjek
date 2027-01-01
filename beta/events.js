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
  const kortDag = (s) => { const d = dato(s), m = MD[d.getMonth()]; return `${d.getDate()}. ${m.length > 4 ? `${m.slice(0, 3)}.` : m}`; };
  const stort = (s) => s[0].toUpperCase() + s.slice(1);
  // Det event, der vises på dagen (højst ét: det, der sendes først), med de udsendelser, der mangler.
  const nu = (idag) => globalThis.EVENTS
    .filter((e) => mellem(idag, dato(e.dele[0].dato)) <= FOER)
    .map((e) => ({ ...e, dele: e.dele.filter((x) => dato(x.dato) >= idag && mellem(dato(e.tjekket), dato(x.dato)) <= FRISK) }))
    .filter((e) => e.dele.length).sort((a, b) => a.dele[0].dato.localeCompare(b.dele[0].dato))[0] || null;
  const kort = (idag, esc) => {
    const e = nu(idag); if (!e) return '';
    const [x, ...rest] = e.dele, d = dato(x.dato), t = dato(e.tjekket);
    return `<section class="evt" aria-label="${esc(e.navn)} i tv" style="--evt:${e.farve}"><div class="evt-d" aria-hidden="true"><b>${d.getDate()}</b>${MD[d.getMonth()].slice(0, 3)}</div><div class="evt-t">
  <p class="evt-n">${esc(e.navn)} · direkte i tv</p><h2 class="display">${esc(x.titel)}</h2>
  <p class="evt-k">${stort(dagTekst(x.dato, idag))} kl. ${esc(x.kl)} på ${esc(x.kanal)}</p>
  ${rest.length ? `<ul>${rest.map((r) => `<li><b>${kortDag(r.dato)} kl. ${esc(r.kl)} på ${esc(r.kanal)}</b>${esc(r.titel)}</li>`).join('')}</ul>` : ''}
  <p class="evt-s">${x.note ? `${esc(x.note)}. ` : ''}Direkte tv er ikke vurderet. Kilder: ${e.kilder.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' og ')}, tjekket ${t.getDate()}. ${MD[t.getMonth()]}.</p></div></section>`;
  };
  globalThis.EVENT = { nu, kort, dato, mellem, FRISK };
})();
