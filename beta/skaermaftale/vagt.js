// Skærmvagten: det væsen, barnet selv bygger. Kun tegning, ingen data.
(() => {
  const I = '#1E2A24', H = '#fff';
  const FARVER = { koral: '#F27B5A', sol: '#F6C552', mint: '#7CC9AE', lilla: '#9C86E2', himmel: '#82B9EA' };
  const DELE = {
    form: ['Krop', ['tv', 'mobil', 'klat', 'sky']],
    farve: ['Farve', Object.keys(FARVER)],
    oejne: ['Øjne', ['to', 'en', 'tre', 'briller']],
    mund: ['Mund', ['smil', 'tand', 'tunge', 'oh']],
    top: ['Hat', ['antenne', 'krone', 'kasket', 'horn', 'haar', 'propel']],
  };
  const KROP = {
    tv: ['M52 74h136a20 20 0 0 1 20 20v76a20 20 0 0 1-20 20H52a20 20 0 0 1-20-20V94a20 20 0 0 1 20-20z', 74],
    mobil: ['M86 54h68a22 22 0 0 1 22 22v98a22 22 0 0 1-22 22H86a22 22 0 0 1-22-22V76a22 22 0 0 1 22-22z', 54],
    klat: ['M120 62c50 0 78 30 76 72-2 40-26 60-76 60s-78-18-78-58c0-44 30-74 78-74z', 62],
    sky: ['M76 92c2-26 26-38 46-28 20-12 46 0 48 24 26 2 38 24 30 44 6 30-14 54-44 54-14 10-38 12-50 2-32 8-62-10-62-38-16-24-2-56 32-58z', 62],
  };
  const P = `fill="none" stroke="${I}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
  const TOP = {
    antenne: `<path d="M120 6L98-28M120 6l24-32" ${P}/><circle cx="97" cy="-30" r="7" fill="#F27B5A" stroke="${I}" stroke-width="5"/><circle cx="145" cy="-28" r="7" fill="#F6C552" stroke="${I}" stroke-width="5"/>`,
    krone: `<path d="M86 4l-6-36 22 16 18-26 18 26 22-16-6 36z" fill="#F6C552" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    kasket: `<path d="M82 4c0-44 76-44 76 0h34c0 8-8 10-16 10H82z" fill="#2F6B5A" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    horn: `<path d="M78 10c-16-10-18-26-12-38 6 12 18 14 30 30zM162 10c16-10 18-26 12-38-6 12-18 14-30 30z" fill="${H}" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    haar: `<path d="M84 6c-10-14-8-24-6-32 8 10 14 14 20 24-2-16 2-28 10-36 4 12 8 22 8 34 4-14 14-24 24-30-2 12-4 22-8 32 8-8 16-10 26-10-8 6-14 12-18 20z" fill="#7A62C4" stroke="${I}" stroke-width="6" stroke-linejoin="round"/>`,
    propel: `<path d="M88 6c0-30 64-30 64 0z" fill="#F27B5A" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M120-18v-14" ${P}/><g class="propel"><ellipse cx="103" cy="-34" rx="17" ry="6" fill="#F6C552" stroke="${I}" stroke-width="5"/><ellipse cx="137" cy="-34" rx="17" ry="6" fill="#82B9EA" stroke="${I}" stroke-width="5"/></g>`,
  };
  const oeje = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${H}" stroke="${I}" stroke-width="5"/><g class="pupil"><circle cx="${x + 2}" cy="${y + 2}" r="${r * .48}" fill="${I}"/><circle cx="${x + 4}" cy="${y - 2}" r="${r * .17}" fill="${H}"/></g>`;
  const lukket = (x, y, r) => `<path d="M${x - r} ${y}q${r} ${r} ${2 * r} 0" ${P}/>`;
  const steder = { to: [[97, 116, 17], [143, 116, 17]], en: [[120, 112, 26]], tre: [[84, 120, 13], [120, 106, 15], [156, 120, 13]], briller: [[97, 116, 13], [143, 116, 13]] };
  const MUND = {
    smil: `<path d="M98 152q22 20 44 0" ${P}/>`,
    tand: `<path d="M94 148h52q-4 26-26 26t-26-26z" fill="${I}"/><path d="M106 148h12v11h-12z" fill="${H}"/>`,
    tunge: `<path d="M98 150h44" ${P}/><path d="M118 152h20v10a10 10 0 0 1-20 0z" fill="#F27B5A" stroke="${I}" stroke-width="5"/>`,
    oh: `<ellipse cx="120" cy="158" rx="10" ry="12" fill="${I}"/>`,
  };
  // Det, vagten holder eller laver på hvert trin. Ligger oven på kroppen nederst til højre.
  const TING = {
    sol: `<g transform="translate(204 92)"><path d="M0-34v-10M0 34v10M-34 0h-10M34 0h10M-24-24l-7-7M24 24l7 7M24-24l7-7M-24 24l-7 7" ${P}/><circle r="21" fill="#F6C552" stroke="${I}" stroke-width="6"/></g>`,
    ur: `<g transform="translate(202 150)"><circle r="32" fill="${H}" stroke="${I}" stroke-width="6"/><path d="M0-17V0l12 9" ${P}/></g>`,
    gaffel: `<g transform="translate(212 140)"><path d="M0 64V-6M-13-44v24c0 10 6 14 13 14s13-4 13-14v-24M0-44v36" ${P}/></g>`,
    popcorn: `<g transform="translate(200 158)"><g fill="${H}" stroke="${I}" stroke-width="5"><circle cx="-16" cy="-28" r="11"/><circle cx="2" cy="-37" r="12"/><circle cx="18" cy="-27" r="11"/></g><path d="M-28-22h58l-8 56h-42z" fill="#F27B5A" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M-9-18l3 48M11-18l-3 48" stroke="${H}" stroke-width="7"/></g>`,
    maane: `<g transform="translate(206 52)"><path d="M6-28a29 29 0 1 0 20 42A26 26 0 0 1 6-28z" fill="#F6C552" stroke="${I}" stroke-width="6" stroke-linejoin="round"/></g>`,
    mobil: `<g transform="translate(206 146) rotate(12)"><rect x="-20" y="-34" width="40" height="68" rx="9" fill="${I}"/><rect x="-13" y="-25" width="26" height="46" rx="3" fill="${H}"/><path d="M-9-15l18 26M9-15l-18 26" stroke="#F27B5A" stroke-width="6" stroke-linecap="round"/></g>`,
    kylling: `<g transform="translate(200 158)"><path d="M-8-32c-2-12 8-14 8-5 4-9 13-5 8 5" fill="#F27B5A" stroke="${I}" stroke-width="5"/><path d="M-10 32v12M10 32v12" ${P}/><ellipse rx="30" ry="33" fill="#FDEBC4" stroke="${I}" stroke-width="6"/><circle cx="-9" cy="-9" r="4" fill="${I}"/><circle cx="11" cy="-9" r="4" fill="${I}"/><path d="M-6 0h14l-7 10z" fill="#F6C552" stroke="${I}" stroke-width="4" stroke-linejoin="round"/></g>`,
    blyant: `<g transform="translate(204 138) rotate(28)"><path d="M-10-46h20v70L0 46l-10-22z" fill="#F6C552" stroke="${I}" stroke-width="6" stroke-linejoin="round"/><path d="M-10 24h20" stroke="${I}" stroke-width="5"/></g>`,
  };
  // sover: lukkede øjne. tom: uden farve, så barnet kan farvelægge den på papiret.
  const tegn = (v, { ting, sover, tom } = {}) => {
    const [d, y] = KROP[v.form], fyld = tom ? H : FARVER[v.farve];
    const o = steder[v.oejne];
    const top = tom ? TOP[v.top].replace(/fill="#[0-9A-Fa-f]{6}"/g, `fill="${H}"`) : TOP[v.top];
    return `<svg class="vagt${sover ? ' sover' : ''}" viewBox="0 0 260 246" aria-hidden="true">
      <path d="M92 186v34h-14M148 186v34h14" ${P}/>
      <path class="arm" d="M${v.form === 'mobil' ? 64 : 42} 140q-26 2-26-30" ${P}/>
      <path d="${d}" fill="${fyld}" stroke="${I}" stroke-width="6"/>
      <g transform="translate(0 ${y})">${top}</g>
      ${o.map(p => sover ? lukket(...p) : oeje(...p)).join('')}
      ${v.oejne === 'briller' ? `<path d="M114 116h12" ${P}/><g fill="none" stroke="${I}" stroke-width="5"><rect x="72" y="94" width="44" height="44" rx="12"/><rect x="124" y="94" width="44" height="44" rx="12"/></g>` : ''}
      ${sover ? `<path d="M110 156q10 7 20 0" ${P}/><g class="zzz" font-family="Bricolage Grotesque" font-weight="800" fill="${I}"><text x="14" y="62" font-size="34">z</text><text x="38" y="38" font-size="24">z</text></g>` : MUND[v.mund]}
      ${ting ? TING[ting] : ''}</svg>`;
  };
  globalThis.VAGT = { DELE, FARVER, tegn };
})();
