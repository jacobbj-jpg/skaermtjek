// Tegninger til "Hvad laver vi i stedet?" (fra AI Udviklings prototype 16/12-2026, tegnet fra bunden, ingen fotos).
// TEGN[id] = { hero, trin: [én tegning pr. trin i aktiviteter.json] }. Alle tegninger er 400×280.
const TEGN = (() => {
  const K = 'stroke="#1E2A24" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const kid = (x, y, c = '#ffd8a8', arms = 'up') => `<g ${K} fill="none"><circle cx="${x}" cy="${y - 52}" r="10" fill="${c}"/><path d="M${x} ${y - 42}v24M${x} ${y - 18}l-10 18M${x} ${y - 18}l10 18${arms === 'up' ? `M${x} ${y - 34}l-16-12M${x} ${y - 34}l16-12` : `M${x} ${y - 34}l-16 6M${x} ${y - 34}l16 6`}"/></g>`;
  const bob = s => `<g class="akt-bob">${s}</g>`;
  const floor = '<rect y="200" width="400" height="80" fill="#f1dcc8"/>';
  const grass = '<rect y="190" width="400" height="90" fill="#8ccf7e"/>';
  const sky = '<rect width="400" height="190" fill="#cfe8ff"/>';
  const wall = '<rect width="400" height="200" fill="#ffe7d4"/>';
  const sun = '<circle cx="340" cy="50" r="26" fill="#F6C552"/>';
  const flise = '<rect y="190" width="400" height="90" fill="#9aa3ad"/>';
  const txt = (x, y, t, s = 38) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-size="${s}" font-weight="700" fill="#E8501F">${t}</text>`;
  const pillow = (x, y, c, w = 70) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="13" fill="${c}" ${K}/>`;
  const lava = '<path d="M0 200c40-14 80 8 120-4s80-14 120 2 80 12 120-2 40-6 40-6v90H0Z" fill="#E8501F"/>';
  const sofa = `<rect x="10" y="150" width="90" height="50" rx="14" fill="#3d7bd9" ${K}/>`;
  const door = `<rect x="320" y="70" width="64" height="130" rx="6" fill="#b88a62" ${K}/>`;
  const oer = pillow(140, 215, '#F6C552') + pillow(220, 232, '#7cc68a') + pillow(290, 212, '#c58ae0');
  const plane = (x, y, s = 1, r = -10) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-40 0 40-14-10 12Z" fill="#fff" ${K}/><path d="M-10 12-4 0 40-14" fill="#dfe9f5" ${K}/></g>`;
  const chairs = `<rect x="70" y="120" width="16" height="80" fill="#b88a62" ${K}/><rect x="314" y="120" width="16" height="80" fill="#b88a62" ${K}/>`;
  const tag = `<path d="M60 120Q200 70 340 120L330 200H70Z" fill="#c58ae0" ${K}/>`;
  const aabning = '<path d="M160 200q40-70 80 0Z" fill="#1E2A24" opacity=".85"/><circle cx="200" cy="180" r="8" fill="#F6C552"/>';
  const sock = (x, y, c) => `<circle cx="${x}" cy="${y}" r="13" fill="${c}" ${K}/><path d="M${x - 8} ${y - 4}q8 6 16 0" stroke="#1E2A24" stroke-width="2" fill="none"/>`;
  const bucket = `<path d="M250 140h80l-10 60h-60Z" fill="#3d7bd9" ${K}/><ellipse cx="290" cy="140" rx="40" ry="9" fill="#2a5fb0" ${K}/>`;
  const note = (x, y, t) => `<g transform="translate(${x} ${y}) rotate(-6)"><rect x="-34" y="-26" width="68" height="52" rx="6" fill="#fff8c6" ${K}/><text x="0" y="9" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-size="24" fill="#1E2A24">${t}</text></g>`;
  const chest = `<rect x="250" y="160" width="90" height="50" rx="6" fill="#b88a62" ${K}/><path d="M250 175h90" ${K}/><rect x="286" y="168" width="18" height="16" rx="3" fill="#F6C552" ${K}/>`;
  const hop = [0, 1, 2, 3, 4].map(i => `<rect x="${120 + i * 36}" y="215" width="34" height="34" fill="none" stroke="#fff" stroke-width="4"/><text x="${137 + i * 36}" y="240" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#fff">${i + 1}</text>`).join('');
  const flod = '<path d="M40 225q20-20 40 0t40 0" stroke="#F6C552" stroke-width="4" fill="none"/>';
  const tray = `<rect x="80" y="150" width="240" height="70" rx="10" fill="#e9c79f" ${K}/>`;
  const items = (n = 4) => [['#E8501F', 'c'], ['#3d7bd9', 'r'], ['#8ccf7e', 't'], ['#F6C552', 'c'], ['#c58ae0', 'r']].slice(0, n).map(([c, t], i) => { const x = 115 + i * 44, y = 185; return t === 'c' ? `<circle cx="${x}" cy="${y}" r="14" fill="${c}" ${K}/>` : t === 'r' ? `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="4" fill="${c}" ${K}/>` : `<path d="M${x} ${y - 15}l15 26h-30Z" fill="${c}" ${K}/>`; }).join('');
  const leaf = (x, y, c = '#5fae54', r = 0) => `<path transform="rotate(${r} ${x} ${y})" d="M${x} ${y}c0-26 16-38 36-38 0 24-12 38-36 38Z" fill="${c}" ${K}/>`;
  const bingo = (t = 'translate(110 40)') => `<g transform="${t}"><rect width="180" height="180" rx="10" fill="#fff" ${K}/>${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${12 + c * 56}" y="${12 + r * 56}" width="48" height="48" rx="6" fill="#f3f7ec" stroke="#1E2A24" stroke-width="2"/>`).join('')).join('')}</g>`;
  const pande = (x) => `<rect x="${x - 20}" y="122" width="40" height="8" fill="#E8501F"/>`;
  const traer = `<circle cx="80" cy="110" r="40" fill="#5fae54" ${K}/>`;
  return {
    lava: { hero: wall + sofa + door + lava + oer + bob(kid(230, 232)),
      trin: [wall + sofa + door + floor + oer, wall + sofa + door + lava + oer + txt(200, 90, '5… 4… 3…'), wall + sofa + door + lava + oer + kid(220, 226),
        wall + sofa + door + lava + pillow(150, 215, '#F6C552') + pillow(290, 212, '#c58ae0') + '<path d="M205 210l30 30M235 210l-30 30" stroke="#d6336c" stroke-width="6" stroke-linecap="round"/>'] },
    hule: { hero: wall + floor + chairs + tag + aabning + pillow(120, 212, '#F6C552', 60),
      trin: [wall + floor + chairs + pillow(160, 225, '#F6C552') + pillow(240, 225, '#7cc68a'), wall + floor + chairs + tag, wall + floor + chairs + tag + aabning,
        wall + floor + chairs + tag + kid(200, 200, '#ffd8a8', 'down'), wall + floor + chairs + tag + note(200, 60, 'Løsen?')] },
    skattejagt: { hero: wall + floor + door + note(90, 90, '?') + note(200, 120, '1') + chest + bob(kid(150, 232)),
      trin: [wall + floor + chest, wall + floor + note(110, 110, 'stol') + note(200, 90, 'sko') + note(290, 110, 'skab'),
        wall + floor + door + note(200, 100, '2') + kid(160, 232) + '<path d="M180 150q40 20 70 0" stroke="#E8501F" stroke-width="4" stroke-dasharray="6 6" fill="none"/>', wall + floor + chest + kid(200, 232)] },
    papirflyver: { hero: sky + sun + grass + plane(220, 90, 1.6, -12) + bob(kid(90, 240)),
      trin: [wall + floor + `<rect x="130" y="40" width="140" height="190" fill="#fff" ${K}/><path d="M200 40v190" stroke="#E8501F" stroke-width="3" stroke-dasharray="8 7"/>`,
        wall + floor + `<rect x="40" y="225" width="80" height="10" fill="#F6C552" ${K}/>` + kid(80, 222),
        wall + floor + `<rect x="40" y="225" width="80" height="10" fill="#F6C552" ${K}/>` + plane(300, 210, 1, 10) + '<path d="M80 255h220" stroke="#3d7bd9" stroke-width="4"/>',
        wall + floor + plane(150, 120, 1.2, -8) + plane(270, 150, 1, -20)] },
    kridtbane: { hero: sky + sun + flise + hop + flod + bob(kid(80, 222)),
      trin: [sky + sun + flise, sky + sun + flise + hop + flod, sky + sun + flise + hop + kid(160, 222),
        sky + sun + flise + '<path d="M120 230c40-30 80 30 160 0" stroke="#c58ae0" stroke-width="5" fill="none"/>' + kid(300, 222, '#f2c29b', 'down')] },
    statuer: { hero: wall + floor + kid(130, 232) + kid(220, 232, '#f2c29b', 'down') + kid(300, 232, '#e8c39e') + txt(200, 80, 'FRYS!', 40),
      trin: [wall + floor + kid(140, 232) + kid(260, 232, '#f2c29b', 'down'), wall + floor + kid(140, 232) + kid(260, 232, '#f2c29b', 'down') + txt(200, 80, 'FRYS!', 40), wall + floor + kid(200, 232, '#ffd8a8', 'down')] },
    sokkebasket: { hero: wall + floor + bucket + sock(200, 110, '#E8501F') + sock(150, 80, '#3d7bd9') + bob(kid(90, 232)),
      trin: [wall + floor + sock(150, 150, '#E8501F') + sock(200, 150, '#3d7bd9') + sock(250, 150, '#8ccf7e'), wall + floor + bucket, wall + floor + bucket + sock(210, 110, '#E8501F') + kid(90, 232)] },
    'hvad-mangler': { hero: wall + tray + items(5) + txt(200, 100, '?', 56),
      trin: [wall + tray + items(5), wall + tray + `<path d="M70 150h260l-10 72H80Z" fill="#9fd3c7" ${K}/>`, wall + tray + items(4) + txt(290, 200, '?', 40)] },
    naturbingo: { hero: sky + sun + grass + `<path d="M60 190V110" stroke="#7a5230" stroke-width="12"/><circle cx="60" cy="100" r="40" fill="#5fae54" ${K}/>` + bingo('translate(170 30) scale(.8)') + leaf(240, 240, '#5fae54', 20) + bob(kid(120, 250)),
      trin: [wall + bingo(), sky + sun + grass + traer + kid(220, 250),
        wall + bingo() + '<path d="M135 65l30 30M165 65l-30 30M191 121l30 30M221 121l-30 30M247 177l30 30M277 177l-30 30" stroke="#E8501F" stroke-width="6" stroke-linecap="round"/>'] },
    ninja: { hero: wall + floor + pande(170) + kid(170, 232) + kid(270, 232, '#f2c29b', 'down') + txt(300, 90, 'Snig!', 28),
      trin: [wall + floor + pande(200) + kid(200, 232), wall + floor + kid(140, 232) + kid(260, 232, '#f2c29b') + txt(200, 80, 'Hop!', 32), wall + floor + kid(200, 232, '#f2c29b', 'down') + pande(200)] }
  };
})();
const tegn = s => `<svg viewBox="0 0 400 280" aria-hidden="true" focusable="false">${s || ''}</svg>`;
