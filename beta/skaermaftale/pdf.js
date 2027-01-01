// Aftalen som pdf (ét A4-ark), lavet på enheden. Indholdet læses fra papiret på siden (.ark), så pdf og skærm altid siger det samme.
// Arket tegnes på et canvas og lægges som billede i en lille pdf. Intet sendes nogen steder hen, før familien selv deler filen.
(() => {
  const B = 1654, H = 2339, M = 100, INK = '#1E2A24', STREG = '#8b948e';
  const DISPLAY = (px) => `800 ${px}px "Bricolage Grotesque"`, TEKST = (px, v = 400) => `${v} ${px}px Inter, sans-serif`;
  const billede = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

  // En linje består af stykker [tekst, fed]. Returnerer linjer, der passer i bredden.
  const bryd = (x, stykker, bredde, px) => {
    const linjer = [[]]; let w = 0;
    for (const [t, fed] of stykker) for (let ord of t.match(/\S+\s*|\s+/g) || []) {
      x.font = TEKST(px, fed ? 700 : 400);
      while (x.measureText(ord).width > bredde) { // ét meget langt ord
        let n = ord.length; while (n > 1 && x.measureText(ord.slice(0, n)).width > bredde) n--;
        if (w) linjer.push([]); linjer.at(-1).push([ord.slice(0, n), fed]); linjer.push([]); w = 0; ord = ord.slice(n);
      }
      const o = x.measureText(ord.trimEnd()).width;
      if (w && w + o > bredde) { linjer.push([]); w = 0; }
      linjer.at(-1).push([ord, fed]); w += x.measureText(ord).width;
    }
    return linjer;
  };
  const skriv = (x, linje, l, y, px) => { for (const [t, fed] of linje) { x.font = TEKST(px, fed ? 700 : 400); x.fillText(t, l, y); l += x.measureText(t).width; } };
  const vandret = (x, l, y, b, tyk = 2, farve = STREG) => { x.fillStyle = farve; x.fillRect(l, y, b, tyk); x.fillStyle = INK; };

  // Tegner arket og returnerer, hvor langt ned indholdet når (skala: 1 = normal skrift).
  const tegnArk = (x, ark, vagt, under, k) => {
    const px = 37 * k, lh = 52 * k, tx = (s) => ark.querySelector(s)?.textContent.trim() || '';
    x.fillStyle = '#fff'; x.fillRect(0, 0, B, H); x.fillStyle = INK; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.font = DISPLAY(124); x.fillText('Vores skærmaftale', M, M + 130);
    const navne = tx('header p'); let y = M + 210;
    if (ark.querySelector('header p i')) { x.font = TEKST(42, 600); x.fillText('Mellem', M, y); vandret(x, M + 165, y + 6, 640); }
    else for (const l of bryd(x, [[navne, true]], B - 2 * M - 400, 42)) { skriv(x, l, M, y, 42); y += 56; }
    x.drawImage(vagt, B - M - 370, M - 20, 340, 322);
    x.textAlign = 'center'; x.font = TEKST(32, 600); x.fillText(tx('figcaption') === 'Skærmvagten hedder' ? '' : tx('figcaption'), B - M - 200, M + 345, 400); x.textAlign = 'left';
    y = Math.max(y + 20, M + 400);
    const felter = [...ark.querySelectorAll('.felt')], bredde = (B - 2 * M - 80) / 2;
    for (let r = 0; r < felter.length; r += 2) {
      let bund = y;
      felter.slice(r, r + 2).forEach((f, i) => {
        const l = M + i * (bredde + 80); let yy = y + 62 * k; vandret(x, l, y, bredde, 6, INK);
        x.font = DISPLAY(48 * k); x.fillText(f.querySelector('h3').textContent, l, yy, bredde); yy += 60 * k;
        for (const p of f.querySelectorAll('li, p')) {
          const punkt = p.tagName === 'LI', ind = punkt ? 34 * k : 0;
          const stykker = [...p.childNodes].filter((n) => n.nodeName !== 'I').map((n) => [n.textContent, n.nodeName === 'B']);
          if (p.querySelector('i')) { x.font = TEKST(px); vandret(x, l + x.measureText(stykker[0][0]).width + 8, yy + 6, 220); }
          if (punkt) { x.fillStyle = '#F27B5A'; x.beginPath(); x.arc(l + 9 * k, yy - 12 * k, 7 * k, 0, 7); x.fill(); x.fillStyle = INK; }
          for (const linje of bryd(x, stykker, bredde - ind, px)) { skriv(x, linje, l + ind, yy, px); yy += lh; }
        }
        for (const _ of f.querySelectorAll('.streg')) { vandret(x, l, yy, bredde); yy += 72 * k; }
        bund = Math.max(bund, yy);
      });
      y = bund + 20 * k;
    }
    x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.roundRect ? x.roundRect(M + 3, y, B - 2 * M - 6, 96 * k, 32) : x.rect(M + 3, y, B - 2 * M - 6, 96 * k); x.stroke();
    x.font = TEKST(px, 600); x.fillText(tx('.altid'), M + 36, y + 61 * k, B - 2 * M - 72); y += 96 * k;
    const folk = [...ark.querySelectorAll('.navne > div')], pr = Math.min(folk.length, 4), rk = Math.ceil(folk.length / 4), sb = (B - 2 * M - (pr - 1) * 50) / pr, hoejde = rk > 1 ? 165 : 210;
    const top = H - M - 70 - rk * hoejde;
    folk.forEach((d, i) => {
      const l = M + (i % 4) * (sb + 50), yy = top + (Math.floor(i / 4) + 1) * hoejde - 55, s = under[i];
      if (s) { const b = Math.min(sb, (hoejde - 60) * s.width / s.height); x.drawImage(s, l, yy - b * s.height / s.width, b, b * s.height / s.width); }
      vandret(x, l, yy, sb, 3, INK); x.font = TEKST(34, 600); x.fillText(d.textContent.trim(), l, yy + 42, sb);
    });
    x.font = TEKST(29); const [dato, igen, side] = [...ark.querySelectorAll('footer span')].map((e) => e.textContent.trim()), yb = H - M + 10;
    x.fillText(dato, M, yb); x.textAlign = 'center'; x.fillText(ark.querySelector('footer span:nth-child(2) i') ? `${igen} ____________` : igen, B / 2, yb); x.textAlign = 'right'; x.fillText(side, B - M, yb); x.textAlign = 'left';
    return y - top;
  };

  const pakPdf = (jpg) => {
    const enc = new TextEncoder(), dele = [], start = []; let n = 0;
    const ud = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; dele.push(b); n += b.length; };
    const obj = (i, t) => { start[i] = n; ud(`${i} 0 obj\n${t}\nendobj\n`); };
    const side = 'q 595.28 0 0 841.89 0 0 cm /A Do Q';
    ud('%PDF-1.4\n');
    obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(da)>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
    obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</A 5 0 R>>>>/Contents 4 0 R>>');
    obj(4, `<</Length ${side.length}>>\nstream\n${side}\nendstream`);
    start[5] = n; ud(`5 0 obj\n<</Type/XObject/Subtype/Image/Width ${B}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); ud(jpg); ud('\nendstream\nendobj\n');
    obj(6, '<</Title(Vores sk\\346rmaftale)/Creator(skaermtjek.dk)>>');
    const x = n; ud(`xref\n0 7\n0000000000 65535 f \n${start.slice(1).map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size 7/Root 1 0 R/Info 6 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(dele, { type: 'application/pdf' });
  };

  globalThis.aftalePdf = async (ark, vagtSvg) => {
    const [vagt, ...under] = await Promise.all([billede(vagtSvg), ...[...ark.querySelectorAll('.navne > div')].map((d) => { const i = d.querySelector('img'); return i ? billede(i.src) : null; })]);
    await Promise.all([document.fonts.load('800 60px "Bricolage Grotesque"', 'æøå'), ...[400, 600, 700].map((v) => document.fonts.load(`${v} 30px Inter`, 'æøå'))]);
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = B; c.height = H;
    // Skriften gøres mindre, indtil indholdet ikke rammer underskrifterne.
    for (let k = 1; k >= .28; k -= .06) if (tegnArk(x, ark, vagt, under, k) < -20) break;
    const jpg = await new Promise((f) => c.toBlob(f, 'image/jpeg', .9));
    return pakPdf(new Uint8Array(await jpg.arrayBuffer()));
  };
})();
