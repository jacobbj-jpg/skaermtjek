// Reglerne for, hvilke tjenester en titel står på. Ingen netværk eller database her, så de kan testes (tests/streaming.test.mjs).

// Navne hos JustWatch/TMDB -> vores koder. Gælder kun abonnement og gratis (flatrate/free/ads).
export const SUBS: Record<string, string> = {
  "Netflix": "netflix", "Netflix Kids": "netflix", "Netflix basic with Ads": "netflix", "Netflix Standard with Ads": "netflix",
  "Disney Plus": "disney", "Viaplay": "viaplay", "TV 2": "tv2play", "TV 2 Play": "tv2play",
  "HBO Max": "hbomax", "Max": "hbomax", "SkyShowtime": "skyshowtime", "TV2 Skyshowtime": "skyshowtime",
  "Amazon Prime Video": "primevideo", "Prime Video": "primevideo",
  "Apple TV Plus": "appletv", "Apple TV+": "appletv", "Apple TV": "appletv",
  "Nordisk Film+": "nordiskfilmplus", "Nordisk Film Plus": "nordiskfilmplus", "Filmstriben": "filmstriben",
};
// Rene leje-/købstjenester. Vises med "leje/køb" i appen.
export const LEJE: Record<string, string> = { "SF Anytime": "sfanytime", "Blockbuster": "blockbuster", "Rakuten TV": "rakuten" };

export type Titel = { id: string; navn: string; type: string; tmdb: number; andet: boolean; havde: boolean };
export type Item = { platform: string; ext: string; set: string };

const dage = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export function beregn(titler: Titel[], items: Item[], svar: Map<string, any>, idag: string) {
  const tom = { stop: "", facts: [] as any[], findes: [] as any[], nye: [] as any[], vaek: [] as any[], venter: [] as any[], holdt: [] as { platform: string; vaek: number; foer: number }[] };
  const fejl = titler.length - svar.size;
  if (!titler.length || fejl > titler.length * 0.1) return { ...tom, stop: `${fejl} af ${titler.length} opslag hos TMDB fejlede.` };
  const havde = titler.filter((t) => t.havde && svar.has(t.id));
  const mistet = havde.filter((t) => !Object.keys(svar.get(t.id)).some((k) => k !== "link"));
  if (mistet.length > havde.length * 0.2) return { ...tom, stop: `${mistet.length} af ${havde.length} titler har pludselig ingen danske data.` };

  const aktive = new Map<string, Item[]>();
  for (const i of items) aktive.set(i.ext, [...(aktive.get(i.ext) || []), i]);
  const foer = new Map<string, number>();
  for (const i of items) foer.set(i.platform, (foer.get(i.platform) || 0) + 1);

  const ud = { ...tom, facts: [] as any[], findes: [] as any[], nye: [] as any[], vaek: [] as any[], venter: [] as any[] };
  const forsvundet: any[] = [];
  for (const t of titler) {
    const dk = svar.get(t.id);
    if (!dk) continue; // opslaget fejlede: rør ikke titlen
    const ext = `tmdb:${t.type}:${t.tmdb}`, har = aktive.get(ext) || [];
    const oensket = new Map<string, any>();
    const med = (typer: string[], navne: Record<string, string>) => {
      for (const k of typer) for (const p of dk[k] || []) { const c = navne[p.provider_name]; if (c && !oensket.has(c)) oensket.set(c, p); }
    };
    med(["flatrate", "free", "ads"], SUBS);
    const kanSes = oensket.size > 0 || t.andet;
    med(["rent", "buy", "ads"], LEJE);
    if (kanSes) for (const c of Object.values(LEJE)) if (!har.some((i) => i.platform === c)) oensket.delete(c);

    ud.facts.push({ title_id: t.id, value: dk, url: dk.link || null });
    for (const [platform, raw] of oensket) {
      const r = { platform, ext, title_id: t.id, navn: t.navn, type: t.type, url: dk.link || null, raw };
      ud.findes.push(r);
      if (!har.some((i) => i.platform === platform)) ud.nye.push(r);
    }
    for (const i of har) if (!oensket.has(i.platform)) (dage(i.set, idag) >= 2 ? forsvundet : ud.venter).push({ platform: i.platform, ext, navn: t.navn });
  }
  // Mister én tjeneste mange titler på én gang, er den nok omdøbt i kilden: fjern intet fra den.
  for (const [platform, n] of foer) {
    const v = forsvundet.filter((x) => x.platform === platform);
    if (v.length >= 10 && v.length > n * 0.3) ud.holdt = [...ud.holdt, { platform, vaek: v.length, foer: n }];
    else ud.vaek.push(...v);
  }
  return ud;
}
