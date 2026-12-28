// Facitliste-test: sammenligner de håndtjekkede titler i tests/facitliste.json med katalog.json, som siden bygger på.
// Det er samme sammenligning som v2.facit_afvigelser() i databasen, men på det, der faktisk er udgivet.
// Bemærk: app.js kan hæve et niveau, når siden vises (mergeW ud fra "Værd at vide"-punkter, ibW ud fra Wikipedia),
// men aldrig sænke det. Testen tjekker de rå niveauer, så en ændring i dataene opdages, før den når forældrene.
// Fejler (og skriver afvigelser.md), hvis
//  - en titel mangler på siden eller kun findes i søgningen (ks),
//  - siden viser en LAVERE alder end facitlisten (en højere er i orden: eksporten bruger den strengeste mærkning),
//  - et opmærksomhedspunkt (uhygge, vold, sprog, køb/reklamer, kontakt med fremmede) har fået et andet niveau,
//  - en forventet tjeneste ikke længere er med.
// Brug: node scripts/tjek-facitliste.mjs
import { readFile, writeFile, rm } from 'node:fs/promises';

const DATA_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/katalog.json';
const NAVNE = ['uhygge', 'vold', 'sprog', 'køb/reklamer', 'kontakt med fremmede'];
const vis = (v) => (v == null ? 'ikke vurderet' : String(v));

await rm('afvigelser.md', { force: true });
const facit = JSON.parse(await readFile(new URL('../tests/facitliste.json', import.meta.url), 'utf8')).titler;
let items;
try {
  const r = await fetch(DATA_URL);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  items = (await r.json()).items || [];
} catch (e) {
  const tekst = `Facitlisten kunne ikke tjekkes, fordi katalog.json ikke kunne hentes (${e.message}). Er Supabase-projektet sat på pause?\n`;
  await writeFile('afvigelser.md', tekst);
  console.error(tekst);
  process.exit(1);
}

function afvigelser(it, [, , alder, watch, platforme]) {
  const ud = [];
  if (alder != null && (it.a ?? -1) < alder) ud.push(`alder: forventet mindst ${alder}, siden viser ${vis(it.a)}`);
  watch.forEach((v, i) => {
    const faktisk = it.w ? it.w[i] ?? null : null;
    if (faktisk !== v) ud.push(`${NAVNE[i]}: forventet ${vis(v)}, siden viser ${vis(faktisk)}`);
  });
  const pl = new Set((it.pl || []).map((p) => p.p));
  const mangler = platforme.filter((p) => !pl.has(p));
  if (mangler.length) ud.push(`tjeneste mangler: ${mangler.join(', ')}`);
  return ud;
}

const linjer = [];
for (const f of facit) {
  const [k, t] = f;
  const kandidater = items.filter((x) => x.k === k && x.t === t);
  if (!kandidater.length) { linjer.push(`- **${t}** (${k}): findes ikke længere på siden`); continue; }
  // Film og serier må gerne miste deres tjeneste (så vises de kun i søgningen). Alder og vurdering skal stadig passe.
  const maaSkifte = k === 'film' || k === 'serie';
  if (!maaSkifte && kandidater.every((it) => it.ks)) { linjer.push(`- **${t}** (${k}): vises kun i søgningen (${kandidater[0].ks})`); continue; }
  // Findes titlen flere gange (fx to udgaver af Roblox), er det nok, at én af dem passer.
  const res = kandidater.filter((it) => maaSkifte || !it.ks).map((it) => afvigelser(it, f)).sort((a, b) => a.length - b.length)[0];
  for (const a of res) linjer.push(`- **${t}** (${k}): ${a}`);
}

if (linjer.length) {
  const tekst = `Facitlisten fandt ${linjer.length} afvigelse(r) mellem de håndtjekkede titler og det, skaermtjek.dk viser:\n\n${linjer.join('\n')}\n`;
  await writeFile('afvigelser.md', tekst);
  console.error(tekst);
  process.exit(1);
}
console.log(`✓ Alle ${facit.length} titler på facitlisten passer med siden.`);
