// skærmtjek web-app. Læser det månedlige dataudtræk og viser udvalg, søgning og titelsider.
const STORE = 'https://numlafmwxgffshqcjxuc.supabase.co/storage/v1/object/public/site/';
// Let katalog til forside, lister og søgning; titelsidens tunge felter hentes fra detaljer/<c>.json, når en titel åbnes.
// Findes den lette fil ikke (fx før første eksport), bruges det fulde katalog.
const DATA_URL = STORE + 'katalog-lite.json', FULL_URL = STORE + 'katalog.json';
const app = document.getElementById('app');
let DB = null;

const PALETTE = [['#8FC1E3','#3F7FB8'],['#F4B6C2','#D6698F'],['#F6C552','#E08A2E'],['#B9D59A','#6E9E4A'],['#B7A6E0','#7A62C4'],['#F7A48C','#E0503A'],['#A8D8D2','#3E8E8A'],['#F3D3A6','#C98A3B']];
const PLATFORM = { drtv:'DR TV · gratis', netflix:'Netflix', disney:'Disney+', viaplay:'Viaplay', tv2play:'TV 2 Play', hbomax:'HBO Max', skyshowtime:'SkyShowtime', primevideo:'Prime Video', appletv:'Apple TV+', nordiskfilmplus:'Nordisk Film+', filmstriben:'Filmstriben · gratis via biblioteket', appstore:'App Store', sfanytime:'SF Anytime · leje/køb', blockbuster:'Blockbuster · leje/køb', rakuten:'Rakuten TV · leje/køb', googleplay:'Google Play', youtube:'YouTube', playstation:'PlayStation', xbox:'Xbox', nintendo:'Nintendo Switch', pc:'PC', web:'Hjemmeside' };
const WATCH = ['Uhygge','Vold','Sprog','Køb og reklamer','Kontakt med fremmede'];
const WKEY = ['uhygge','vold','sprog','koeb_reklamer','kontakt_fremmede'];
const WATCH_ICON = [['!','#E8E1F7','#5B46A8'],['✕','#FBE0D8','#B4472D'],['“','#DCEBF6','#2F6C99'],['kr','#FDEBC4','#7A4E00'],['@','#E4F1EC','#2F6B5A']];
const POS = { laererigt:'Lærerigt', roligt_tempo:'Roligt tempo', faelles:'Godt sammen', dansk_tale:'Dansk tale', foelelser:'Følelser og venskab', kreativt:'Kreativt', bevaegelse:'Bevægelse' };
const LEVEL = ['Intet','Lidt','Tydeligt'];
// Lister pr. type og alder til søgemaskiner (fx /film-til-5-aarige/). Siderne bygges af scripts/build-titles.mjs.
const KIND_ROWS = { film:{ key:'film', name:'Film', kinds:['film'] }, serier:{ key:'serier', name:'Serier', kinds:['serie'] }, apps:{ key:'apps', name:'Apps', kinds:['app'] }, spil:{ key:'spil', name:'Spil', kinds:['spil'] } };
const HOME_TITLE = 'skærmtjek – film, serier, apps og spil til børn efter alder';
const ROWS = [ { key:'se', name:'Film og serier', kinds:['film','serie'], color:'#2F6B5A', icon:'▶' }, { key:'apps', name:'Apps', kinds:['app'], color:'#F27B5A', icon:'◆' }, { key:'kanaler', name:'YouTube-kanaler', kinds:['kanal'], color:'#D93025', icon:'▶', note:'Kun kanaler, som YouTube selv mærker som lavet til børn. Søg for at se andre kanaler.' }, { key:'spil', name:'Spil', kinds:['spil'], color:'#7A62C4', icon:'●' } ];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').toLowerCase().replace(/æ/g,'ae').replace(/ø/g,'oe').replace(/å/g,'aa').normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
// Løs søgning: "bjergkobing", "bjergkoebing" og "Bjergkøbing" skal finde det samme.
const loose = s => norm(s).replace(/ae/g,'a').replace(/oe/g,'o').replace(/aa/g,'a');
const hash = s => [...s].reduce((h,c) => (h*31 + c.charCodeAt(0)) >>> 0, 7);
const colors = it => PALETTE[hash(it.id) % PALETTE.length];
// Laveste alder er 2 år: vi vurderer ikke indhold til de helt små (Sundhedsstyrelsen fraråder skærm før 2 år).
const MIN_AGE = 2;
// Højeste alder (PO 19/12: op til 15 år, hvor dansk mærkning 15 og PEGI 16 skiller).
const MAX_AGE = 15;
// Delt udvalg: et delt link bærer alder, filtre og sortering i adressen. Det vises uden at røre modtagerens egne gemte valg.
let SHARED = null;
// Lister pr. alder (fx /film-til-5-aarige/) viser sidens alder, men gemmer stadig forælderens egne valg.
let SIDE_AGE = null;
// Søskende (familie.js): med op til tre børn gemt vises udvalget til det valgte barn eller til den yngste, når det er "alle".
const getAge = () => SHARED?.alder ? SHARED.alder : SIDE_AGE || (kidsOn() ? kidsAge() : getOwnAge());
const getOwnAge = () => { try { return Math.max(MIN_AGE, +localStorage.getItem('alder') || 3); } catch { return 3; } };
const hasAge = () => { if (SHARED?.alder || SIDE_AGE) return true; try { return !!localStorage.getItem('alder'); } catch { return false; } };
const clearAge = () => { try { ['alder', 'alder2', 'alder3', 'hvem'].forEach(k => localStorage.removeItem(k)); } catch {} };
const setAge = a => { if (SHARED) { SHARED.alder = a; return; } if (SIDE_AGE) SIDE_AGE = a; try { localStorage.setItem(kidsOn() ? kidKey() : 'alder', a); } catch {} };
// Alder i navnet, fx [2, 5] for "Games for Kids 2-5", [2, 99] for "2+" og [0, 4] for "Toddler" og "Baby".
const navnAlder = t => { const s = String(t || ''), m = s.match(/(?:^|[^\d.])(\d{1,2})\s*(?:-|–|to|til)\s*(\d{1,2})(?![\d.])/i), y = s.match(/(\d{1,2})(?:\s*,\s*\d{1,2})*\s*,\s*(\d{1,2})\s*(?:year|år)/i) || m; if (y && +y[1] < +y[2] && +y[2] <= 17) return [+y[1], +y[2]]; const p = s.match(/(?:^|\s)(\d{1,2})\+/); return p && +p[1] <= 17 ? [+p[1], 99] : /\b(toddlers?|bab(y|ies))\b/i.test(s) ? [0, 4] : null; };
// Appens navn og App Stores målalder modsiger hinanden (fx "Kids 2-5" med målalderen 9–11 år): titlen holdes ude af hylder og lister,
// til nogen har set efter. Er den set efter, og passer App Stores målalder, skrives titlens adresse (sl) i ALDER_SET.
const ALDER_SET = [];
const uenigAlder = it => { if (it.k !== 'app' || !it.mr || ALDER_SET.includes(it.sl)) return false; const n = navnAlder(it.t); return !!n && (n[1] < it.mr[0] || n[0] > it.mr[1]); };
// Apps: målalder fra berigelsen (fx 3–6 år). Uden målalder bruges App Stores 4+.
// Apps: målalder fra App Store ("Made for Ages"), ellers fra berigelsen.
const range = it => { const r = it.k === 'app' && !uenigAlder(it) ? (it.mr || it.e?.app?.maalalder) : null; return r ? [Math.max(MIN_AGE, r[0]), Math.max(MIN_AGE, r[1])] : null; };
// Øvre alder for DR-titler ud fra DR's egen kanal: Minisjang (de mindste), Ramasjang (yngre børn), Ultra (7–12 år).
// Ramasjang-titler mærket fra 7 år hører til de lidt ældre. Uden kanal (fx DR1) er der ingen øvre grænse.
// YouTube-kanaler: øvre alder med grund og kilde fra kanaler.js.
const maxAge = it => { const r = range(it); if (r) return r[1]; if (it.k === 'kanal') return (globalThis.KANALER || {})[it.sl]?.[0] ?? null; return { Minisjang:3, Ramasjang: it.a >= 7 ? 11 : 8, Ultra:12 }[it.u] ?? null; };
// Nedre alder ud fra DR-kanal: DR Ultra er lavet til større børn (7–12 år), også når titlen er mærket "til alle".
const minU = it => ({ Ultra:7 }[it.u] ?? 0);
// Sociale medier (sm = [alder, vilkår-link, tjeneste]): tjenestens egen mindstealder gælder, hvis den er mindst lige så høj som App Store-mærket.
const eff = it => { const r = range(it); return r ? r[0] : it.a == null ? null : Math.max(it.a, minU(it), it.sm ? it.sm[0] : 0); };
// Sociale medier og YouTube-kanaler, der ikke er til børn, får 13 år fra tjenestens egen tilmeldingsgrænse, ikke fra en indholdsmærkning: kun i søgning.
// Sværhedsgrad (svaerhed.js): [trin, grund, kilde, link] eller undefined. Trin 3 er for svært til børn under 7 år og er da kun med i søgning.
const svaer = it => (globalThis.SVAERHED || {})[it.sl];
const forSvaer = (it, age) => age < 7 && svaer(it)?.[0] === 3;
const fits = (it, age) => { if (forSvaer(it, age) || uenigAlder(it) || (it.sm && it.sm[0] >= 13) || (it.k === 'kanal' && it.a >= 13)) return false; const r = range(it); if (r) return age >= r[0] && age <= r[1] + 1; const m = maxAge(it); return it.a != null && eff(it) <= age && (m == null || age <= m + 1); };
// Titlens alderslister (fx "Film til 7-årige"): de første fem aldre, hvor titlen selv står på listen. Bruges også af build-titles.mjs.
const LISTENAVN = { film: ['film', 'Film'], serie: ['serier', 'Serier'], app: ['apps', 'Apps'], spil: ['spil', 'Spil'] };
const alderslister = it => { const l = LISTENAVN[it.k]; if (!l || it.ks) return []; return Array.from({ length: 14 }, (_, i) => i + 2).filter(a => fits(it, a) && !(a < 7 && (it.w || []).some(n => n === 2))).slice(0, 5).map(a => [`/${l[0]}-til-${a}-aarige/`, `${l[1]} til ${a}-årige`]); };
// Apple skriver "from eight to one-hundred-and-eight" om Swift Playground: en så høj øvre alder vises som "fra 8 år".
const spaend = r => r[1] >= 99 ? `fra ${r[0]} år` : `${r[0]}–${r[1]} år`;
const lavet = r => r[1] >= 99 ? `Lavet til børn og voksne fra ${r[0]} år` : `Lavet til ${spaend(r)}`;
const ageText = it => { const r = range(it); return r ? spaend(r) : it.a == null ? 'Ukendt' : `${Math.max(MIN_AGE, eff(it))}+`; };
// Titler for unge og voksne (mærket 15+, fx PEGI 18). De vises kun i søgningen, ikke i børneudvalget.
// Mærket 15 år passer dog til en 15-årig (MAX_AGE); PEGI 16/18 og App Store 16+/18+ er altid "Ikke til børn".
const sammenVerb = it => it.k === 'spil' ? 'Spil' : it.k === 'app' ? 'Brug' : 'Se';
const voksen = (it, age = getAge()) => it.a != null && it.a >= 15 && (it.a > MAX_AGE || age < it.a);
const maerke = it => /PEGI/i.test(it.as || '') ? `PEGI ${it.a}` : `${it.a}+`;
// Intern betegnelse for berigelseslaget vises ikke; kilderne står nederst på siden.
// Spil med både PEGI og App Store-mærke (aa = App Stores alder, a = PEGI): PEGI gælder på konsol og pc, App Store på iPhone og iPad.
const toMaerker = it => it.aa == null ? '' : `PEGI ${it.a} på ${(it.pl || []).filter(p => KONSOL_KORT[p.p]).map(p => KONSOL_KORT[p.p]).join(', ').replace(/, ([^,]*)$/, ' og $1')} · App Store ${it.aa}+ på iPhone og iPad`;
const KONSOL_KORT = { nintendo:'Switch', playstation:'PlayStation', xbox:'Xbox', pc:'pc' };
const uklar = it => ({ t:'Alderen er uklar', sub:`Navnet siger ${navnAlderTxt(it)}, men App Store siger ${it.mr[0]}–${it.mr[1]} år`, bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'?', kort:['Uklar alder', ''] });
const navnAlderTxt = it => { const n = navnAlder(it.t); return n[1] === 99 ? `fra ${n[0]} år` : n[0] === 0 ? 'småbørn' : `${n[0]}–${n[1]} år`; };
const clean = t => String(t ?? '').replace(/\s*\(Berigelse\)/g, '').replace(/^Berigelse$/, 'Egen gennemgang af kilderne');
const fmtDate = d => d ? new Date(d).toLocaleDateString('da-DK', { day:'numeric', month:'short', year:'numeric' }) : '';

// Uden valgt alder: vis kun den officielle mærkning, uden at sammenligne med et barn.
function neutral(it) {
  if (voksen(it, MAX_AGE)) return verdict(it, MIN_AGE);
  if (uenigAlder(it)) return uklar(it);
  const r = range(it), t = r ? lavet(r) : it.a == null ? 'Ingen dansk aldersmærkning' : `Fra ${Math.max(MIN_AGE, eff(it))} år`;
  if (it.ks && it.a == null) return { t, sub: 'Kan findes i søgning, men er ikke med i udvalget, fordi den hverken har dansk mærkning eller en dansk tjeneste', bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'i' };
  return { t, sub: (it.as || '') + ' · vælg barnets alder for et konkret svar', bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'i' };
}
function verdict(it, age) {
  if (voksen(it, age)) return { t:`Ikke til børn – ${maerke(it)}`, sub:`Officiel mærkning: ${it.as || it.a + '+'}`, bg:'var(--coral-soft)', dot:'var(--coral)', ink:'#8A2F17', icon:'✋' };
  if (uenigAlder(it)) return uklar(it);
  const r = range(it), made = r ? lavet(r) : '';
  if (r && age < r[0]) return { t:`Vent til ${r[0]} år`, sub:made, bg:'var(--coral-soft)', dot:'var(--coral)', ink:'#8A2F17', icon:'✋' };
  if (r && age > r[1] + 1) return { t:'Mest til yngre børn', sub:made, bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'↓' };
  if (r) return groen(age, it.mr ? `App Store: lavet til ${r[0]}–${r[1]} år` : made);
  if (it.a == null) return { t:'Ingen aldersmærkning', sub:'Vurder selv ud fra beskrivelsen', bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'?' };
  if (maxAge(it) != null && age > maxAge(it) + 1) return { t:'Mest til yngre børn', sub: it.u ? `Fra DR ${it.u}, der er lavet til yngre børn` : it.k === 'kanal' ? KANALER[it.sl][1] : '', bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'↓' };
  if (it.a < minU(it) && age < minU(it)) return { t:'Mest til større børn', sub:`Fra DR ${it.u}, der er lavet til ${minU(it)}–12 år`, bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'↑' };
  // YouTube-kanaler: YouTubes eget mærke "lavet til børn" og YouTubes 13-årsgrænse for alt andet.
  if (it.k === 'kanal' && it.a >= 13 && age < 13) return { t:'Vent til 13 år', sub:'Ikke lavet til børn ifølge YouTube · YouTube kræver selv 13 år', bg:'var(--coral-soft)', dot:'var(--coral)', ink:'#8A2F17', icon:'✋' };
  if (it.k === 'kanal' && it.a === 0) return (it.w || []).some(l => l === 2) ? { t:`${sammenVerb(it)} sammen med ${age}-årige`, sub:'Lavet til børn ifølge YouTube, men har tydelige opmærksomhedspunkter', bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'♥' } : groen(age, `YouTube: lavet til børn${it.yt?.sb ? ` (${it.yt.sb} seneste videoer)` : ''}`);
  if (it.sm && it.sm[0] > age && it.sm[0] >= (it.a || 0)) return { t:`Vent til ${it.sm[0]} år`, sub:`${it.sm[2]} kræver selv mindst ${it.sm[0]} år (App Store: ${it.a}+)`, bg:'var(--coral-soft)', dot:'var(--coral)', ink:'#8A2F17', icon:'✋' };
  if (eff(it) > age) return { t:`Vent til ${it.a} år`, sub:`Mærket fra ${it.a} år`, bg:'var(--coral-soft)', dot:'var(--coral)', ink:'#8A2F17', icon:'✋' };
  // Mærket passer, men titlen er svær (PO 29/12): PEGI og App Stores 4+ handler kun om indholdet.
  const mrk = `${maerkeKilde(it)} ${it.a}${maerkeKilde(it) === 'App Store' ? '+' : ''}`;
  if (forSvaer(it, age)) return { t:`Svært for en ${age}-årig`, sub:`${mrk} handler om indholdet, ikke om hvor svært det er`, bg:'#ECE6DA', dot:'#5C665F', ink:'#1E2A24', icon:'↑' };
  // Mellem de to mærker, fx Minecraft til en 7-årig: i orden på konsol og pc, men ikke efter App Stores mærke.
  if (it.aa > age) return { t:`Passer til ${age} år på konsol og pc`, sub:`App Store siger ${it.aa}+ på iPhone og iPad${(it.w || []).some(l => l === 2) ? ' · Har tydelige opmærksomhedspunkter' : ''}`, bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'!', kort:['Kun konsol og pc', 'mid'] };
  if ((it.w || []).some(l => l === 2)) return { t:`${sammenVerb(it)} sammen med ${age}-årige`, sub:'Har tydelige opmærksomhedspunkter', bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'♥' };
  // De mindste (2–4 år): selv lidt uhygge eller vold gør det til noget, man ser sammen.
  if (age <= 5 && it.nm && it.nm[0] > age) return { t:`${sammenVerb(it)} sammen med ${age}-årige`, sub:`${it.a ? `Mærket fra ${it.a} år i Danmark` : "Tilladt for alle i Danmark"}, men ${it.nm[1]} mærker den fra ${it.nm[0]} år`, bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'♥' };
  if (age <= 4 && smaaFlag(it)) return { t:`${sammenVerb(it)} sammen med ${age}-årige`, sub:`Lidt ${[(it.w || [])[0] >= 1 && 'uhygge', (it.w || [])[1] >= 1 && 'vold'].filter(Boolean).join(' og ')} ifølge kilderne`, bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'♥' };
  if (age < 7 && svaer(it)?.[0] === 2) return { t:`${sammenVerb(it)} sammen med ${age}-årige`, sub:`Kræver hjælp fra en voksen · ${mrk}`, bg:'var(--sun-soft)', dot:'#E3A21A', ink:'#7A4E00', icon:'♥' };
  // DR's "til alle" gemmes som alder 0. Det er ikke en vurdering af, at titlen passer til et 1-årigt barn.
  if (it.k !== 'app' && it.a === 0) return groen(age, `${maerkeKilde(it)}: til alle`);
  return groen(age, maerkeKilde(it) === 'App Store' ? `App Store: ${it.a}+ · ingen målalder oplyst` : `${maerkeKilde(it)}: fra ${it.a} år`);
}
// Én grøn dom for alt (etape 3): samme overskrift, og kilden til mærket står i underteksten.
function groen(age, sub) { return { t:`Aldersmærket passer til ${age} år`, sub, bg:'var(--green-soft)', dot:'var(--green)', ink:'#1F4D40', icon:'✓' }; }
const maerkeKilde = it => { const s = it.as || ''; return /PEGI/i.test(s) ? 'PEGI' : /^App Store/.test(s) ? 'App Store' : /nabolandene/i.test(s) ? 'Nabolandene' : /Europæiske/i.test(s) ? 'Europæisk mærkning' : /Medierådet|Dansk mærkning/i.test(s) ? 'Medierådet' : /^DR/.test(s) ? 'DR' : 'Mærket'; };
const smaaFlag = it => (it.w || [])[0] >= 1 || (it.w || [])[1] >= 1;
function score(it, age) { return (age <= 4 && smaaFlag(it) ? -3 : 0) + (it.e ? 4 : 0) + (it.p.length * 2) + (it.da ? 1 : 0) + (it.s ? 1 : 0) - Math.max(0, age - (eff(it) ?? age)) * 0.15 - ((it.w || []).filter(l => l === 2).length * 3) - (age < 7 && svaer(it)?.[0] === 2 ? 10 : 0); }
function picks(kinds, age) {
  return DB.items.filter(it => kinds.includes(it.k) && fits(it, age) && !(age < 7 && (it.w || []).some(l => l === 2)))
    .sort((a,b) => score(b, age) - score(a, age) || a.t.localeCompare(b.t, 'da'));
}
function tagline(it) {
  const bits = [];
  if (it.k === 'app') { if (it.da) bits.push('På dansk'); if (it.pr) bits.push(it.pr === '0,00 kr.' || /gratis|free/i.test(it.pr) ? 'Gratis at hente' : it.pr); }
  else { const p = (it.pl || []).find(x => MINE.includes(x.p)) || (it.pl || [])[0]; if (p) bits.push(PLATFORM[p.p] || p.p); }
  if (it.ks) bits.unshift(it.ks);
  if ((it.p || [])[0]) bits.unshift(POS[it.p[0]]);
  return bits.slice(0, 2).join(' · ');
}
function art(it, extra = '') {
  const [bg, sh] = colors(it);
  if (it.img) return `<div class="art" style="background:${bg}${extra}"><img class="${it.k === 'app' || it.it ? 'icon' : 'cover'}" src="${esc(it.img)}" alt="" loading="lazy" onload="helPlakat(this)" onerror="this.remove()">`;
  return `<div class="art" style="background:${bg}${extra}"><i style="left:18px;bottom:-26px;width:96px;height:96px;background:${sh}"></i><i style="right:16px;top:18px;width:30px;height:30px;border-radius:9px;background:rgba(255,255,255,.55)"></i>`;
}
// Hele billedet på hylderne (PO 29/12): plakater (2:3) fylder kortet. Andre formater (DR's kvadrater, brede spilbilleder) vises hele oven på en sløret udgave af sig selv.
function helPlakat(img) {
  if (!img.classList.contains('cover') || !img.closest('.tile')) return;
  const f = img.naturalWidth / img.naturalHeight; if (f > .62 && f < .71) return;
  const b = img.cloneNode(); b.removeAttribute('onload'); b.className = 'slor'; img.classList.add('hel'); img.before(b);
}
const href = it => it.sl ? `/titel/${it.sl}/${SHARED?.alder ? '?alder=' + SHARED.alder : ''}` : `/#/t/${it.id}`;
// Kort dom i barnets alder på kort og i lister (samme farver som titelsiden). Uden alder: den officielle mærkning.
function shortV(it, age = getAge()) {
  if (it.ks && it.a == null) return { t: 'Ingen dansk aldersmærkning', c: '' };
  if (!hasAge()) return { t: uenigAlder(it) ? 'Uklar alder' : ageText(it), c: '' };
  const v = verdict(it, age);
  if (v.kort) return { t: v.kort[0], c: v.kort[1] };
  if (v.icon === '✋') return { t: voksen(it, age) ? `Ikke til børn · ${maerke(it)}` : `Ikke til ${age} år`, c: 'no' };
  if (v.icon === '♥') return { t: `${sammenVerb(it)} sammen`, c: 'mid' };
  if (v.icon === '✓') return { t: `Passer til ${age} år`, c: 'ok' };
  if (v.icon === '↓') return { t: 'Til yngre børn', c: '' };
  if (v.icon === '↑') return { t: forSvaer(it, age) ? `Svært for ${age} år` : 'Til større børn', c: '' };
  return { t: 'Ingen mærkning', c: '' };
}
// Kort: titel uden DR's undertitel efter "|" (PO 15/12). Når alderen er valgt, siger "Passer til N år" intet nyt; vis i stedet "Forsvinder snart" eller intet.
const kortTitel = t => String(t || '').replace(/\s*\|.*$/, '') || t;
// Apps (etape 3): kort navn uden butikkens undertitel, fx "TikTok" for "TikTok - Videos, Music & LIVE". Udledes af App Store-navnet;
// bruges kun, når det korte navn ikke er det samme for to apps (fx "Hey Duggee: The Big Badge App" og "...: The Exploring App").
const APPNAVN = { 'Learn to Read - Duolingo ABC': 'Duolingo ABC', 'Learn to read - Crack the Code': 'Crack the Code' };
const appNavn = t => APPNAVN[t] || String(t || '').replace(/\s*NETFLIX\s*$/, '').replace(/[™®]/g, '').split(/\s+[-–|]\s+|\s*:\s*|\s*\|\s*/)[0].trim();
function setKortNavne(items) {
  const n = new Map(), apps = items.filter(it => it.k === 'app');
  apps.forEach(it => { const k = appNavn(it.t).toLowerCase(); n.set(k, (n.get(k) || 0) + 1); });
  apps.forEach(it => { const kt = appNavn(it.t); if (kt.length >= 3 && kt !== it.t && n.get(kt.toLowerCase()) === 1) it.kt = kt; });
}
const navn = it => it.kt || kortTitel(it.t);
const soonGone = it => it.fv && (new Date(it.fv) - Date.now()) < 21 * 864e5;
function tileBadge(it) { const sv = shortV(it); if (sv.c === 'ok') return soonGone(it) ? { t: 'Forsvinder snart', c: 'mid' } : null; return sv; }
// Køb i appen står på kortet (PO 31/12), når App Store oplyser det.
const koebLinje = it => it.kb === true ? '<span>Køb i appen</span>' : '';
const tile = it => { const tb = tileBadge(it); return `<a class="tile" href="${href(it)}">${art(it)}${tb ? `<em class="age ${tb.c}">${esc(tb.t)}</em>` : ''}</div><b>${esc(navn(it))}</b><span>${esc(tagline(it))}</span>${koebLinje(it)}</a>`; };
const li = it => { const sv = shortV(it); return `<a class="li" href="${href(it)}">${art(it)}</div><div><b>${esc(navn(it))}</b>${kidsOn() ? kidPills(it) : `<span class="vpill ${sv.c}">${esc(sv.t)}</span>`}<span>${esc(tagline(it))}</span>${koebLinje(it)}</div></a>`; };
// Kanalens øvre alder på titelsiden, med kilde (kanaler.js).
const kanalRow = it => { const [m, g, k, u] = KANALER[it.sl], l = u || (it.pl || []).find(p => p.p === 'youtube')?.url; return `<span class="muted">Mest til børn op til ${m} år: ${esc(g)} · Skærmtjeks vurdering ud fra ${l ? `<a href="${esc(l)}" target="_blank" rel="noopener">${esc(k)}</a>` : esc(k)}</span>`; };
// Hylde: én række. Er alle billeder ikoner (apps, kanaler), er kortene lavere.
const rail = (items, kort = tile) => `<div class="rail${items.some(it => it.img && it.k !== 'app' && !it.it) ? '' : ' lav'}">${items.map(kort).join('')}</div>`;
// Pc: pile til at bladre i hylderne (PO 29/12). På mobil er de skjult i CSS, dér swiper man.
function bindPile() {
  app.querySelectorAll('.rail').forEach(el => {
    if (!el.querySelector('.tile,.gcard') || el.parentElement.classList.contains('hylde')) return;
    const box = document.createElement('div'); box.className = 'hylde'; el.before(box); box.append(el);
    const navn = box.closest('section')?.querySelector('h2')?.textContent || 'hylden';
    const [til, frem] = [[-1, 'Forrige i ', 'M15 6l-6 6 6 6'], [1, 'Flere i ', 'M9 6l6 6-6 6']].map(([d, t, sti]) => {
      const k = document.createElement('button'); k.type = 'button'; k.className = `pil ${d < 0 ? 'til' : 'frem'}`; k.setAttribute('aria-label', t + navn);
      k.innerHTML = `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${sti}"/></svg>`;
      k.onclick = () => el.scrollBy({ left: d * (el.clientWidth - 20), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return k;
    });
    const vis = () => {
      const fokus = document.activeElement, x = el.scrollLeft, maks = el.scrollWidth - el.clientWidth;
      til.hidden = x < 8; frem.hidden = x > maks - 8;
      if (fokus === til && til.hidden) frem.focus(); else if (fokus === frem && frem.hidden) til.focus();
    };
    box.prepend(til); box.append(frem); el.addEventListener('scroll', vis, { passive: true }); new ResizeObserver(vis).observe(el);
  });
}

// Alder vælges én gang. Bagefter står den som en lille knap øverst, der åbner et valg.
const AGES = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);
const chev = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const agePill = age => kidsOn() ? kidsPill() : `<button class="agepill" data-agepick aria-haspopup="dialog" aria-label="Barn ${age} år – skift alder"><span class="muted" style="font-size:12px;font-weight:600">Barn</span> ${age} år ${chev}</button>`;
const ageGrid = (age, sel, attr = 'age', label = 'Barnets alder') => `<div class="agegrid" role="group" aria-label="${label}">${AGES.map(a => `<button class="chip" data-${attr}="${a}" aria-pressed="${sel && a === age}">${a} år</button>`).join('')}</div>`;
// Alle dialoger: lille kryds øverst til højre, og et tryk udenfor lukker (PO 15/12). Lukning uden "Vis" gemmer intet.
function showSheet(d) {
  const x = document.createElement('button'); x.type = 'button'; x.className = 'sheetx'; x.setAttribute('aria-label', 'Luk');
  x.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.onclick = () => d.close(); d.prepend(x);
  d.addEventListener('click', ev => { if (ev.target !== d) return; const r = d.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) d.close(); });
  document.body.append(d); d.showModal();
}
function openAge(rerender) {
  document.getElementById('agesheet')?.remove();
  const d = document.createElement('dialog'); d.id = 'agesheet'; d.className = 'sheet';
  // Egne valg (ikke delt link eller liste pr. alder): her kan der også tilføjes en søskende (familie.js).
  const own = !SHARED && !SIDE_AGE && hasAge(), b = own && kidNums().length > 1;
  d.innerHTML = `<h2 class="display" style="margin:0 0 6px;font-size:24px">${b ? 'Hvor gamle er børnene?' : 'Hvor gammelt er barnet?'}</h2><p class="muted" style="margin:0 0 14px;font-size:14px">Gemmes kun på denne enhed.</p>${b ? '<h3 class="kidh">Barn 1</h3>' : ''}${ageGrid(own ? getOwnAge() : getAge(), true)}${own ? kidsSheet() : ''}<button type="button" class="chip" data-noage style="width:100%;margin-top:10px">Ryd alder – vis alle aldre</button>`;
  showSheet(d);
  d.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { if (own) { try { localStorage.setItem('alder', b.dataset.age); } catch {} } else setAge(+b.dataset.age); d.close(); rerender(); });
  if (own) bindKidsSheet(d, rerender);
  d.querySelector('[data-noage]').onclick = () => { clearAge(); d.close(); location.hash = '#/'; rerender(); };
  d.addEventListener('close', () => d.remove());
}
function bindAge(rerender) {
  app.querySelectorAll('[data-agepick]').forEach(b => b.onclick = () => openAge(rerender));
  app.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { setAge(+b.dataset.age); rerender(); });
  bindKids(rerender);
}
// "Godt til"-filter: ét valg ad gangen, gemmes i adressen (#/...?godt=laererigt), så linket kan deles.
let GODT = '';
const POS_KORT = { foelelser:'Følelser' };
const NYE_POS = ['dansk_tale', 'foelelser', 'kreativt', 'bevaegelse'];
const POS_ICON = { faelles:'♥', laererigt:'✎', roligt_tempo:'☾', dansk_tale:'💬', foelelser:'☺', kreativt:'✿', bevaegelse:'⚑' };
// "Vis kun": familiens egne valg (gratis, jeres tjenester). Gemmes kun på telefonen og sorterer kun fra.
const STREAM = ['drtv','tv2play','netflix','viaplay','disney','primevideo','skyshowtime','hbomax','appletv','nordiskfilmplus','filmstriben'];
const svc = k => (PLATFORM[k] || k).split(' · ')[0];
const pref = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const savePref = (k, v) => { if (SHARED) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let CUR_ALL = [];
let MINE = pref('tjenester', []), GRATIS = pref('gratis', false), UKOEB = pref('udenkoeb', false);
const isSee = it => it.k === 'film' || it.k === 'serie';
const isFree = it => it.k === 'kanal' ? true : isSee(it) ? (it.pl || []).some(p => p.p === 'drtv' || p.p === 'filmstriben') : it.pr === '0,00 kr.' || /gratis|free/i.test(it.pr || '');
// Apps og spil påvirkes ikke af "jeres tjenester"; de hentes i App Store.
const onMine = it => !MINE.length || !isSee(it) || (it.pl || []).some(p => MINE.includes(p.p));
// Uden køb: apps og spil, som App Store siger ikke har køb i appen (eller spil, hvor PEGI ikke nævner køb). Film, serier og kanaler påvirkes ikke.
const noBuy = it => isSee(it) || it.k === 'kanal' || it.kb === false || (it.kb == null && it.k === 'spil' && (it.w || [])[3] === 0);
// Søskende "begge": titlen skal også passe til den ældste (udvalget bygges til den yngste).
// "Til hele familien" (PO 19/12): kun film og serier og spil mærket "Godt sammen"; apps og YouTube-kanaler bruges oftest alene.
const familieOk = it => it.k === 'film' || it.k === 'serie' || (it.k === 'spil' && (it.p || []).includes('faelles'));
const visKun = items => { const b = bothAge(); return items.filter(it => onMine(it) && (!GRATIS || isFree(it)) && (!UKOEB || noBuy(it)) && (!b || (fits(it, b) && familieOk(it)))); };
const byGodt = items => { const v = visKun(items); return GODT ? v.filter(it => it.p.includes(GODT)) : v; };
// Sortering. Standard er "Mest kendte": hvor mange der kender titlen ifølge kilderne (stemmer på TMDB, DR's liste over populære serier).
// Det er ikke en vurdering af kvalitet. Titler uden tal fra kilderne kommer bagefter i udvalgets rækkefølge.
const SORTS = { kendte:'Mest kendte', nyeste:'Nyeste', forsvinder:'Forsvinder snart', korteste:'Korteste først', az:'A–Å' };
let SORT = pref('sortering', 'kendte'); if (!SORTS[SORT]) SORT = 'kendte';
// Med en alder kommer apps lavet til alderen (App Stores målalder) først, og for 2–6 år derefter apps og spil i roligt tempo.
// Ellers står fx Duolingo og Geometry Dash øverst for 4-årige, fordi mange voksne og større børn har bedømt dem.
const kendt = (it, age) => Math.log10(1 + (it.pop || 0)) + ((it.ak || []).some(a => /popul/i.test(a.l)) ? 2.5 : 0) + (age && (it.k === 'app' || it.k === 'spil') ? (range(it) ? 20 : (age <= 6 && svaer(it) ? (svaer(it)[0] === 1 ? 15 : 0) : age <= 6 && it.e?.tempo?.niveau === 1 ? 10 : 0)) : 0);
function sortBy(items) {
  const a = [...items], idx = new Map(items.map((x, i) => [x.id, i])), keep = (x, y) => idx.get(x.id) - idx.get(y.id);
  const age = hasAge() ? getAge() : null;
  if (SORT === 'kendte') return a.sort((x, y) => kendt(y, age) - kendt(x, age) || keep(x, y));
  if (SORT === 'nyeste') return a.sort((x, y) => (y.y || 0) - (x.y || 0) || +new Date(y.nu || 0) - +new Date(x.nu || 0) || keep(x, y));
  if (SORT === 'forsvinder') return a.sort((x, y) => (x.fv || '9999') .localeCompare(y.fv || '9999') || keep(x, y));
  if (SORT === 'korteste') return a.sort((x, y) => (x.vm || 1e4) - (y.vm || 1e4) || keep(x, y));
  return a.sort((x, y) => x.t.localeCompare(y.t, 'da'));
}
// Spil fra 7 år: hvert andet konsol eller pc, hvert andet kun mobil. "Mest kendte" bygger på bedømmelser i App Store, som konsolspil ikke har,
// så ellers fylder mobilspil hele hylden. Yngre børn har allerede en blandet hylde (sværhedsgraden kommer først).
function blandSpil(items) {
  if (SORT !== 'kendte' || !hasAge() || getAge() < 7) return items;
  const kon = items.filter(paaKonsol), mob = items.filter(it => !paaKonsol(it)), ud = [];
  for (let i = 0; i < Math.max(kon.length, mob.length); i++) { if (mob[i]) ud.push(mob[i]); if (kon[i]) ud.push(kon[i]); }
  return ud;
}
const paaKonsol = it => (it.pl || []).some(p => KONSOL_KORT[p.p]);
function openSort(rerender) {
  document.getElementById('sortsheet')?.remove();
  const d = document.createElement('dialog'); d.id = 'sortsheet'; d.className = 'sheet';
  d.innerHTML = `<form method="dialog"><h2 class="display" style="margin:0 0 6px;font-size:24px">Sortér</h2><p class="muted" style="margin:0 0 14px;font-size:13px;line-height:1.45">"Mest kendte" bygger på, hvor mange der kender titlen ifølge kilderne. Det siger ikke noget om kvalitet.</p><div class="opts" style="grid-template-columns:1fr">${Object.entries(SORTS).map(([k, v]) => `<label><input type="radio" name="sort" value="${k}"${k === SORT ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></form>`;
  showSheet(d);
  d.querySelectorAll('input').forEach(i => i.onchange = () => { SORT = i.value; savePref('sortering', SORT); d.close(); rerender(); });
  d.addEventListener('close', () => d.remove());
}
const sortChip = () => `<button class="chip" data-sort aria-haspopup="dialog" aria-label="Sortering: ${SORTS[SORT]}. Skift"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px;vertical-align:-2px"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>${SORTS[SORT]}</button>`;
function applyShared(sp) {
  const n = +sp.get('alder');
  SHARED = { alder: n >= MIN_AGE && n <= MAX_AGE ? n : null };
  MINE = (sp.get('tj') || '').split(',').filter(k => STREAM.includes(k)); GRATIS = sp.get('gratis') === '1'; UKOEB = sp.get('udenkoeb') === '1';
  SORT = SORTS[sp.get('sort')] ? sp.get('sort') : 'kendte';
}
function ownChoices() { SHARED = null; MINE = pref('tjenester', []); GRATIS = pref('gratis', false); UKOEB = pref('udenkoeb', false); SORT = pref('sortering', 'kendte'); if (!SORTS[SORT]) SORT = 'kendte'; }
const sharedBar = () => SHARED ? `<p class="sharedbar">Du ser et delt udvalg. Dine egne valg er ikke ændret. <button class="linkbtn" data-own>Brug mine egne valg</button></p>` : '';
function shareQs() {
  const q = new URLSearchParams();
  if (SORT !== 'kendte') q.set('sort', SORT); if (GRATIS) q.set('gratis', '1'); if (UKOEB) q.set('udenkoeb', '1'); if (MINE.length) q.set('tj', MINE.join(',')); if (GODT) q.set('godt', GODT);
  return q.toString() ? '?' + q : '';
}
const shareSvg = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>';
const shareBtn = (label = 'Del') => `<button class="chip sharebtn" data-share aria-label="${label}">${shareSvg}<span>Del</span></button>`;
async function doShare(data) {
  try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(data.url); toast('Link kopieret'); } catch { toast('Kopiér linket: ' + data.url); }
}
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2200); }
const nFilter = () => (MINE.length ? 1 : 0) + (GRATIS ? 1 : 0) + (UKOEB ? 1 : 0);
// Række 1: "Tilpas" (jeres tjenester, gratis, uden køb) og sortering. Række 2: alle "Godt til"-valg synlige (ombrydes), så fx Dansk tale kan ses (PO 15/12).
function filterRow(items) {
  const n = nFilter();
  const godt = Object.keys(POS).map(k => ({ k, n: items.filter(it => it.p.includes(k)).length })).filter(c => c.n || c.k === GODT);
  return `<div class="rail" style="margin-top:14px" role="group" aria-label="Tilpas udvalget"><button class="chip" data-mine aria-haspopup="dialog" aria-pressed="${n > 0}"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="margin-right:6px;vertical-align:-2px"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>Tilpas${n ? ` <span class="n">${n}</span>` : ''}</button>${sortChip()}</div>${godt.length ? `<div class="godtrow" role="group" aria-label="Godt til"><span class="lbl">Godt til</span><div class="godtscroll">${godt.map(c => `<button class="chip" data-godt="${c.k}" aria-pressed="${c.k === GODT}"><span aria-hidden="true" style="margin-right:5px">${POS_ICON[c.k]}</span>${POS_KORT[c.k] || POS[c.k]}</button>`).join('')}</div></div>` : ''}`;
}
function filterSummary() {
  const bits = [MINE.length && `${MINE.length} ${MINE.length === 1 ? 'tjeneste' : 'tjenester'}`, GRATIS && 'kun gratis', UKOEB && 'apps og spil uden køb'].filter(Boolean);
  return bits.length ? `<p class="muted" style="margin:8px 20px 0;font-size:13px">Viser ${bits.join(', ')} · <button class="linkbtn" data-clearall>Nulstil</button></p>` : '';
}
function openMine(rerender) {
  document.getElementById('mine')?.remove();
  const d = document.createElement('dialog'); d.id = 'mine'; d.className = 'sheet';
  d.innerHTML = `<form method="dialog"><h2 class="display" style="margin:0 0 6px;font-size:24px">Tilpas udvalget</h2><p class="muted" style="margin:0 0 14px;font-size:14px;line-height:1.45">Gemmes kun på denne enhed.</p>
  <div class="opts" style="grid-template-columns:1fr;margin-bottom:14px"><label style="padding-top:12px;padding-bottom:12px"><input type="checkbox" name="gratis"${GRATIS ? ' checked' : ''}><span>Kun gratis<small class="muted" style="display:block;font-size:12px;line-height:1.35;margin-top:2px">Gælder alt: film og serier på DR TV og Filmstriben, gratis apps og spil og YouTube-kanaler</small></span></label><label style="padding-top:12px;padding-bottom:12px"><input type="checkbox" name="udenkoeb"${UKOEB ? ' checked' : ''}><span>Uden køb i apps og spil<small class="muted" style="display:block;font-size:12px;line-height:1.35;margin-top:2px">Gælder kun apps og spil (ifølge App Store og PEGI). Film, serier og kanaler vises stadig</small></span></label></div>
  <h3 style="margin:0 0 4px;font-size:16px">Jeres tjenester</h3><p class="muted" style="margin:0 0 10px;font-size:13px;line-height:1.45">Gælder kun film og serier: de vises kun, hvis de findes på noget, I har. Apps, spil og kanaler vises stadig. Vælg ingen for at se alt.</p><div class="opts">${STREAM.map(k => `<label><input type="checkbox" name="svc" value="${k}"${MINE.includes(k) ? ' checked' : ''}><span>${esc(svc(k))}</span></label>`).join('')}</div><div style="display:flex;gap:10px;margin-top:16px"><button type="button" class="chip" data-clear>Ryd</button><button class="chip" value="ok" style="flex:1;background:var(--ink);color:#fff;border-color:var(--ink);font-weight:600">Vis udvalg</button></div></form>`;
  showSheet(d);
  // Vis, hvor mange titler valget giver, før man trykker.
  const ok = d.querySelector('button[value=ok]');
  const count = () => { const keep = [MINE, GRATIS, UKOEB]; MINE = [...d.querySelectorAll('input[name=svc]:checked')].map(i => i.value); GRATIS = d.querySelector('[name=gratis]').checked; UKOEB = d.querySelector('[name=udenkoeb]').checked;
    const n = visKun(CUR_ALL).length; [MINE, GRATIS, UKOEB] = keep; ok.textContent = n ? `Vis ${n} ${n === 1 ? 'titel' : 'titler'}` : 'Ingen titler med de valg'; };
  d.addEventListener('change', count); count();
  d.querySelector('[data-clear]').onclick = () => { d.querySelectorAll('input').forEach(i => i.checked = false); count(); };
  d.addEventListener('close', () => { if (d.returnValue === 'ok') { MINE = [...d.querySelectorAll('input[name=svc]:checked')].map(i => i.value); GRATIS = d.querySelector('[name=gratis]').checked; UKOEB = d.querySelector('[name=udenkoeb]').checked; savePref('tjenester', MINE); savePref('gratis', GRATIS); savePref('udenkoeb', UKOEB); rerender(); } d.remove(); });
}
const godtQs = () => GODT ? `?godt=${GODT}` : '';
function bindGodt(rerender) {
  bindAge(rerender);
  app.querySelectorAll('[data-own]').forEach(b => b.onclick = () => { ownChoices(); location.href = '/#/'; });
  app.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => openSort(rerender));
  app.querySelectorAll('[data-clearall]').forEach(b => b.onclick = () => { MINE = []; GRATIS = false; UKOEB = false; savePref('tjenester', MINE); savePref('gratis', false); savePref('udenkoeb', false); rerender(); });
  app.querySelectorAll('[data-mine]').forEach(b => b.onclick = () => openMine(rerender));
  app.querySelectorAll('[data-godt]').forEach(b => b.onclick = () => {
    GODT = GODT === b.dataset.godt ? '' : b.dataset.godt;
    history.replaceState(null, '', location.pathname + location.hash.split('?')[0] + godtQs());
    rerender();
  });
}
// Temahylder: fuld liste pr. alder (forsiden viser de første, "Se alle" viser resten).
// Sæsonhylder (PO 15/12): kører automatisk efter datoen. Højst én ad gangen, den første aktive i SEASONS.
// Kun i Netlifys forhåndsvisning og lokalt: ?dag=2027-01-15 viser forsiden, som den ser ud den dag.
const TESTDAG = /(^localhost|\.netlify\.app)$/.test(location.hostname) ? (new URLSearchParams(location.search).get('dag') || '').match(/^\d{4}-\d\d-\d\d$/)?.[0] : null;
const today0 = () => { const n = TESTDAG ? new Date(`${TESTDAG}T12:00`) : new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const isoUge = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); };
const paaskeDag = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); };
const isVinterNu = () => { const w = isoUge(today0()); return today0().getMonth() <= 2 && (w === 7 || w === 8); };
const isPaaskeNu = () => { const t = today0(), p = paaskeDag(t.getFullYear()); return t >= new Date(+p - 7 * 864e5) && t <= new Date(+p + 864e5); };
const isEfteraarNu = () => { const t = today0(); return (isoUge(t) === 42 && t.getMonth() === 9) || (t.getMonth() === 9 && t.getDate() >= 25); };
const isSommerNu = () => { const t = today0(), md = (t.getMonth() + 1) * 100 + t.getDate(); return md >= 627 && md <= 809; };
const SEASONS = ['jul', 'vinter', 'paaske', 'efteraar', 'sommer'];
const isFamilie = it => (it.g || []).includes('Familie');
// Julehylden vises 15/11-26/12 og er væk fra 27/12 (PO 1/1-2027).
const isJulNu = () => { const t = today0(), md = (t.getMonth() + 1) * 100 + t.getDate(); return md >= 1115 && md <= 1226; };
const isEfterJul = () => { const t = today0(), md = (t.getMonth() + 1) * 100 + t.getDate(); return md >= 1227 || md <= 131; };
const JUL = /(^|[^a-zæøå])jul(?!i)/i;
const erJul = it => JUL.test(it.t) || JUL.test(it.d || '') || JUL.test(it.s || '');
// Uden for julen: titler med jul i navnet vises ikke på forsidens hylder (de findes stadig i søgning og under "Se alle").
// DR har julens programmer forrest et stykke ind i januar, så i Aktuelt på DR tæller beskrivelsen også med til og med 31/1.
const julVaek = (it, k) => !isJulNu() && (JUL.test(it.t) || (k === 'aktuelt' && isEfterJul() && erJul(it)));
const kal = it => /julekalender/i.test((it.d || '') + ' ' + (it.s || '')) ? 1 : 0;
// Kom godt i gang: kendte, alderssvarende titler uden tydelige punkter. Blandet, så hver slags er repræsenteret.
function startList(age) {
  // Kun titler med grøn dom for alderen: intet "Se sammen med" (fx Biler, som nabolandene mærker højere) i en liste, der skal være let at starte på.
  const ok = it => it.k !== 'kanal' && fits(it, age) && verdict(it, age).icon === '✓' && !(it.k === 'app' && it.kb === true && age <= 6) && (eff(it) ?? 0) >= Math.min(age - 4, 6);
  // Samme kendthed som "Mest kendte" (lavet til alderen og roligt tempo først for de mindste), plus apps uden køb.
  const rank = it => kendt(it, age) + (it.e ? 0.5 : 0) + (it.kb === false ? 1 : 0);
  const groups = [['film', 'serie'], ['app'], ['spil']].map(ks => DB.items.filter(it => ks.includes(it.k) && ok(it)).sort((a, b) => rank(b) - rank(a)));
  const out = []; for (let i = 0; out.length < 30 && groups.some(g => g[i]); i++) groups.forEach(g => g[i] && out.push(g[i]));
  return out;
}
const THEMES = {
  jul: { name: 'Jul på skærmen', badge: ['#C8423A', '#fff', '❄'], on: isJulNu,
    all: age => DB.items.filter(it => it.k !== 'kanal' && erJul(it) && fits(it, age)).sort((a,b) => kal(b) - kal(a) || score(b, age) - score(a, age)) },
  vinter: { name: 'Vinterferie', title: () => 'Vinterferie: til hele familien', badge: ['#3F7CC4', '#fff', '❅'], on: isVinterNu,
    note: () => 'Film og spil, der er mærket "Godt sammen", eller som er familiefilm. Udvalgt automatisk.',
    all: age => DB.items.filter(it => (it.k === 'film' || it.k === 'spil') && fits(it, age) && (it.p.includes('faelles') || (it.k === 'film' && isFamilie(it)))).sort((a,b) => (b.p.includes('faelles') - a.p.includes('faelles')) || score(b, age) - score(a, age) || (b.pop || 0) - (a.pop || 0)) },
  paaske: { name: 'Påskeferie', badge: ['#E3B23C', '#1E2A24', '✿'], on: isPaaskeNu,
    note: () => 'Titler om påske og forår først, derefter film og spil til hele familien. Udvalgt automatisk.',
    all: age => { const P = /påske|kylling|forår/i; return DB.items.filter(it => it.k !== 'kanal' && fits(it, age) && (P.test(it.t + ' ' + (it.d || '') + ' ' + (it.s || '')) || it.p.includes('faelles'))).sort((a,b) => (P.test(b.t + (b.s || '')) - P.test(a.t + (a.s || ''))) || score(b, age) - score(a, age)); } },
  efteraar: { name: 'Efterårsferie', title: age => age <= 4 ? 'Efterårsferie: hyggeligt til de mindste' : 'Efterårsferie: lidt uhygge', badge: ['#C8682E', '#fff', '☾'], on: isEfteraarNu,
    note: age => age <= 4 ? 'Rolige titler, man kan se sammen. Udvalgt automatisk.' : 'Lidt uhygge, der passer til alderen ifølge kilderne. Til jer, der vil hygge med Halloween.',
    all: age => DB.items.filter(it => it.k !== 'kanal' && fits(it, age) && (age <= 4 ? it.p.includes('faelles') && !(it.w || [])[0] : (it.w || [])[0] === 1 && !voksen(it, age))).sort((a,b) => score(b, age) - score(a, age) || (b.pop || 0) - (a.pop || 0)) },
  sommer: { name: 'Sommerferie', title: () => 'Sommerferie: til regnvejr og lange ture', badge: ['#E07A3F', '#fff', '☀'], on: isSommerNu,
    note: () => 'Film til hele familien og apps og spil uden køb. Udvalgt automatisk.',
    all: age => DB.items.filter(it => fits(it, age) && ((it.k === 'film' && (it.p.includes('faelles') || isFamilie(it))) || ((it.k === 'app' || it.k === 'spil') && it.kb === false))).sort((a,b) => score(b, age) - score(a, age) || (b.pop || 0) - (a.pop || 0)) },
  // Fælles udvalg for flere børn (PO 19/12): det, man kan være flere om, først. byGodt/visKun sikrer, at titlen også passer til den ældste.
  sammen: { name: 'Det kan I se sammen', title: () => 'Det kan I se sammen', badge: ['var(--green)', '#fff', '♥'], on: () => !!bothAge(),
    note: () => 'Familiefilm og film og serier mærket "Godt sammen", som passer til alle børnene ifølge mærkningen.',
    all: age => DB.items.filter(it => (it.k === 'film' || it.k === 'serie') && fits(it, age) && (it.p.includes('faelles') || (it.k === 'film' && isFamilie(it)))).sort((a,b) => (b.p.includes('faelles') - a.p.includes('faelles')) || (b.pop || 0) - (a.pop || 0) || score(b, age) - score(a, age)) },
  // Kun som "Se alle"-liste; på forsiden vises den af spoergerShelf().
  spoerger: { name: 'Det spørger børnene om', badge: ['#E4E0D8', '#1E2A24', '?'], title: age => spoergerNavn(age),
    note: age => `Kendte titler, som er over ${age} år ifølge den officielle mærkning. Ikke forslag, men så I kan se hvorfor og tage snakken.`, all: age => spoergerList(age) },
  mgp: { name: 'MGP', title: () => 'MGP: sange, danse og shows', badge: ['#CDBFF2', '#1E2A24', '♪'], on: () => eventNu() === 'mgp', note: () => 'Titler med MGP i navnet.',
    all: age => DB.items.filter(it => it.k !== 'kanal' && /\bMGP\b/.test(it.t) && fits(it, age)).sort((a,b) => score(b, age) - score(a, age)) },
  kvindevm: { name: 'Fodbold', title: () => 'Mere fodbold', badge: ['#A9D8C8', '#1E2A24', '⚽'], on: () => eventNu() === 'kvindevm', note: () => 'Serier og spil om fodbold.',
    all: age => DB.items.filter(it => FODBOLD.includes(it.sl) && fits(it, age)).sort((a,b) => FODBOLD.indexOf(a.sl) - FODBOLD.indexOf(b.sl)) },
  aktuelt: { name: 'Aktuelt på DR', badge: ['#C8423A', '#fff', 'DR'],
    all: age => DB.items.filter(it => it.ak && fits(it, age)).sort((a,b) => score(b, age) - score(a, age)) },
  start: { name: 'Kom godt i gang', title: age => `Kom godt i gang: ${age} år`, badge: ['var(--coral)', '#fff', '◆'], kort: age => `Kendte titler til ${age} år uden tydelige forbehold.`, note: age => `Kendte film, serier, apps og spil, der passer til ${age} år uden tydelige opmærksomhedspunkter.${age <= 5 ? ' Rolige titler og apps lavet til alderen står først.' : ''} Apps uden køb går forud for apps med køb.`,
    all: age => startList(age) },
  naeste: { name: 'Klar til næste alder', title: age => `Når barnet bliver ${age + 1}`, badge: ['var(--green)', '#fff', '↗'], on: () => getAge() < MAX_AGE, note: age => `Det her bliver tilladt ved ${age + 1} år ifølge den officielle mærkning. Godt at kende, før ønskerne kommer.`,
    all: age => DB.items.filter(it => it.k !== 'kanal' && !voksen(it, age + 1) && eff(it) === age + 1 && fits(it, age + 1) && (it.k !== 'app' || eff(it) >= 9)).sort((a,b) => (b.pop || 0) - (a.pop || 0)) },
  nyt: { name: 'Nyt denne måned', badge: ['var(--sun)', '#1E2A24', '★'],
    all: age => { const t0 = Math.min(...DB.items.map(it => +new Date(it.nu || 0)).filter(Boolean)) + 864e5, since = Date.now() - 31 * 864e5;
      return DB.items.filter(it => it.k !== 'kanal' && it.nu && +new Date(it.nu) > Math.max(t0, since) && fits(it, age)).sort((a,b) => +new Date(b.nu) - +new Date(a.nu)); } },
};
// Hylde under tv-eventet (events.js), når mindst fire titler passer til alderen.
const eventNu = () => globalThis.EVENT?.nu(today0())?.key;
const FODBOLD = ['broendbypigerne', 'fodboldstjernerne', 'fodboldtalenterne', 'dronningen-af-panna', 'jeg-vil-vaere-fodboldstjerne', 'fodboldhaderne', 'ea-sports-fc-27', 'mario-strikers-battle-league-football', 'rocket-league', 'nintendo-switch-sports', 'football-manager-27', 'ea-sports-fc-football-mobile'];
// Temalister har deres egen rækkefølge; vælger man en anden sortering end standarden, bruges den.
const themeSort = items => SORT === 'kendte' ? items : sortBy(items);
const shelf = (key, title, badge, items, note = '') => `<section class="row"><div class="row-h"><span class="badge" aria-hidden="true" style="background:${badge[0]};color:${badge[1]};font-weight:800;font-size:${badge[2].length > 1 ? 13 : 14}px">${badge[2]}</span><h2 class="display">${title}</h2><a href="/#/liste/${key}${godtQs()}">Se alle</a></div>${note ? `<p class="muted" style="margin:-6px 20px 10px;font-size:13px">${note}</p>` : ''}${rail(items)}</section>`;
// Rækkefølge efter forælderens behov: sæson først, når den er aktuel. For de mindste (2–5 år) er det vigtigste
// at finde trygge apps og sætte enheden op; for større børn kommer film/serier og spil før apps.
// "Det spørger børnene om" (PO 15/12): de mest omtalte titler OVER barnets alder, så forældre kan slå dem op uden at kende navnet.
// Aldrig forslag: kortene viser "Vent til N år", ingen "Passer til", dæmpet stil. Rækkefølge = hvor meget børn typisk taler om dem.
const SPOERGER = [/^TikTok/i, /^Snapchat/i, /^YouTube$/i, /^Instagram/i, /^Roblox$/i, /^Fortnite$/i, /^Discord/i, /^Brawl Stars/i, /^Grand Theft Auto/i, /^Call of Duty/i, /^EA SPORTS FC/i, /^WhatsApp/i, /^Among Us/i, /^Counter-Strike/i, /^Minecraft/i, /^Subway Surfers/i, /^BeReal/i, /^Twitch/i,
  // PO 19/12: teenagere taler især om skydespil og de store 16/18-spil. De mangler tit et "kendthed"-tal, så rækkefølgen står her.
  /^Valorant/i, /^Call of Duty: Warzone/i, /^Red Dead/i, /^Apex Legends/i, /^Reddit/i, /^The Last of Us/i, /^Rainbow Six/i, /^Marvel Rivals/i, /^ELDEN RING/i, /^Overwatch/i, /^Battlefield/i, /^God of War/i, /^Marvel.s Spider-Man/i, /^Halo/i, /^Assassin/i, /^Genshin/i];
// Teenagere spørger ikke, de taler om det (PO 19/12).
const spoergerNavn = age => age >= 12 ? 'Det taler de om' : 'Det spørger børnene om';
// Blandet: de kendte apps/spil (SPOERGER), kendte film og serier og YouTube-kanaler, der ikke er lavet til børn – alle over barnets alder.
function spoergerList(age) {
  const over = it => { const e = eff(it); return e != null && e > age; };
  const A = []; for (const re of SPOERGER) { const m = DB.items.filter(it => (it.k === 'app' || it.k === 'spil') && re.test(it.t) && over(it) && !A.includes(it)).sort((a, b) => (b.pop || 0) - (a.pop || 0) || (b.y || 0) - (a.y || 0))[0]; if (m) A.push(m); }
  const byPop = (a, b) => (b.pop || 0) - (a.pop || 0);
  const C = DB.items.filter(it => (it.k === 'film' || it.k === 'serie') && over(it) && it.pop).sort(byPop);
  const B = DB.items.filter(it => it.k === 'kanal' && over(it)).sort((a, b) => (+(b.yt?.ab) || 0) - (+(a.yt?.ab) || 0) || byPop(a, b));
  const out = [], seen = new Set(), add = it => { if (it && !seen.has(it.id)) { seen.add(it.id); out.push(it); } };
  for (let i = 0; i < 40; i++) { add(A[2 * i]); add(C[i]); add(A[2 * i + 1]); add(B[i]); }
  // Resten af de kendte apps og alle spil over alderen. Konsolspil fra PEGI (fra must-have-listen) har tit ingen "kendthed", så de kommer med til sidst.
  DB.items.filter(it => ((it.k === 'app' && it.pop) || it.k === 'spil') && over(it)).sort((a, b) => byPop(a, b) || (b.y || 0) - (a.y || 0)).forEach(add);
  return out.slice(0, 80);
}
const ventBadge = it => voksen(it) ? `Ikke til børn · ${maerke(it)}` : `Vent til ${eff(it)} år`;
const SP_TYPE = { film:'Film', serie:'Serie', kanal:'YouTube-kanal', spil:'Spil', app:'App' };
const spoergerTile = it => `<a class="tile dim" href="${href(it)}">${art(it)}<em class="age no">${esc(ventBadge(it))}</em></div><b>${esc(it.k === 'spil' ? kortTitel(it.t).split(/\s[-–]\s/)[0] : navn(it))}</b><span>${esc(it.sm ? 'Socialt medie' : SP_TYPE[it.k] || '')}</span></a>`;
function spoergerShelf(age) {
  const items = spoergerList(age).slice(0, 15); if (items.length < 4) return '';
  return `<section class="row"><div class="row-h"><span class="badge" aria-hidden="true" style="background:#E4E0D8;color:#1E2A24;font-weight:800;font-size:15px">?</span><h2 class="display">${spoergerNavn(age)}</h2><a href="/#/liste/spoerger">Se alle</a></div><p class="muted" style="margin:-4px 20px 10px;font-size:14px;line-height:1.45">Kendte titler, som er over ${age} år ifølge den officielle mærkning. Ikke forslag, men så I kan se hvorfor og tage snakken. Læs også <a href="/viden/sociale-medier/">Sociale medier og alder</a> og <a href="/viden/online/">Spil og chat med andre</a>.</p>${rail(items, spoergerTile)}</section>`;
}
// Sæsonhylden øverst; er der ingen sæson, står Aktuelt på DR på dens plads (PO 29/12).
function shelfOrder(age) {
  const o = basisOrder(age), i = o.indexOf('saeson');
  if (SEASONS.some(k => THEMES[k].on())) return o;
  const ud = o.filter(k => k !== 'saeson' && k !== 'aktuelt'); ud.splice(i, 0, 'aktuelt');
  return ud;
}
function basisOrder(age) {
  // Fælles udvalg for flere børn: ingen "Kom godt i gang", "Næste alder" eller "Det spørger børnene om", som kun handler om den yngste.
  if (bothAge()) return ['sammen', 'saeson', 'se', 'aktuelt', 'spil', 'nyt', 'viden'];
  // PO 15/12: for 6–12 år kommer Kom godt i gang lige efter sæsonen, og Aktuelt på DR efter Se, Spil og Apps.
  // PO 19/12: fra 10 år fylder det, børnene taler om (og ikke må endnu), meget hos forældrene, så den hylde kommer højt op.
  return age <= 5 ? ['saeson', 'start', 'se', 'kanaler', 'aktuelt', 'apps', 'viden', 'spil', 'naeste', 'spoerger', 'nyt']
       : age >= 10 ? ['saeson', 'spoerger', 'start', 'se', 'spil', 'apps', 'aktuelt', 'kanaler', 'naeste', 'viden', 'nyt']
                  : ['saeson', 'start', 'se', 'spil', 'apps', 'aktuelt', 'kanaler', 'naeste', 'spoerger', 'viden', 'nyt'];
}
function home() {
  const age = getAge(), first = !hasAge();
  const all = ROWS.flatMap(r => picks(r.kinds, age)); CUR_ALL = all;
  const html = {}, used = new Set();
  for (const k of ['mgp', 'kvindevm', ...SEASONS, 'sammen', 'aktuelt', 'start', 'naeste', 'nyt']) {
    const T = THEMES[k], sz = SEASONS.includes(k); if (T.on && !T.on()) continue; if ((k === 'start' || k === 'naeste') && (first || bothAge())) continue; if (sz && html.saeson) continue;
    const items = byGodt(T.all(age)).filter(it => !julVaek(it, k) && !(k === 'aktuelt' && used.has(it.id))).slice(0, sz || k === 'aktuelt' ? 15 : 12);
    if (sz) items.forEach(x => used.add(x.id));
    if (items.length >= 4) html[sz ? 'saeson' : k] = shelf(k, T.title ? T.title(age) : T.name, T.badge, items, T.kort ? T.kort(age) : typeof T.note === 'function' ? T.note(age) : T.note);
  }
  for (const r of ROWS) { let items = sortBy(byGodt(picks(r.kinds, age))).filter(it => !julVaek(it)); if (r.key === 'spil') items = blandSpil(items); items = items.slice(0, 12);
    // Under 4 kanaler til alderen: ingen hylde (PO 31/12).
    if (items.length >= (r.key === 'kanaler' ? 4 : 1)) html[r.key] = bothAge() && r.key === 'spil' ? shelf(r.key, 'Spil, I kan spille sammen', [r.color, '#fff', r.icon], items, 'Kun spil mærket "Godt sammen", som passer til alle børnene.') : shelf(r.key, r.name, [r.color, '#fff', r.icon], items, r.note); }
  const guider = GUIDE.forside(guideHvem()); // tom, hvis guider.js ikke er hentet
  if (guider) html.viden = `<section class="row"><div class="row-h"><span class="badge" aria-hidden="true" style="background:var(--sun);color:#1E2A24;font-weight:800;font-size:14px">i</span><h2 class="display">Guider til forældre</h2><a href="/#/guider">Se alle</a></div>${first || bothAge() ? '' : `<p class="muted" style="margin:-4px 20px 10px;font-size:14px">Skærmtid for ${age}-årige: ${esc(tidFor(age))}.</p>`}${guider}</section>`;
  if (!first) html.spoerger = spoergerShelf(age);
  const anyRow = ROWS.some(r => html[r.key]);
  app.innerHTML = `
  ${first ? `<div aria-hidden="true" style="position:absolute;top:-90px;right:-70px;width:240px;height:240px;border-radius:50%;background:var(--sun);opacity:.55"></div>
  <div aria-hidden="true" style="position:absolute;top:60px;right:40px;width:70px;height:70px;border-radius:50%;background:var(--coral);opacity:.8"></div>` : `<div aria-hidden="true" style="position:absolute;top:-110px;right:-80px;width:200px;height:200px;border-radius:50%;background:var(--sun);opacity:.5"></div>`}
  <header style="position:relative;padding:22px 20px 0;display:flex;align-items:center;justify-content:space-between;gap:10px"><a href="/#/" onclick="return goHome(event)" class="display brand${!first && kidsOn() ? ' fam' : ''}" style="display:inline-flex;align-items:center;gap:9px;font-size:22px;color:inherit;text-decoration:none" aria-label="skærmtjek, start forfra"><img src="/icon.svg" width="32" height="32" alt=""><span>skærm<span style="color:var(--green)">tjek</span></span></a>${first ? '' : agePill(age)}</header>
  ${first ? `<section style="position:relative;padding:30px 20px 0"><h1 class="display" style="margin:0;font-size:34px;line-height:1.05;max-width:320px">Hvad kan mit barn se?</h1><p style="margin:10px 0 16px;font-size:15px;line-height:1.45;color:var(--muted);max-width:330px">Vælg barnets alder, så viser vi film, serier og apps, der passer. Eller søg efter en titel, I overvejer.</p>${ageGrid(age, false)}</section>` : `<section style="position:relative;padding:14px 20px 0">${bothAge() ? `<h1 class="display" style="margin:0;font-size:23px;line-height:1.1">Til hele familien</h1><p class="muted" style="margin:6px 0 0;font-size:14px;line-height:1.45">Film og serier, der passer til alle jeres børn (${kidsTxt()}) ifølge aldersmærkningen, og spil I kan spille sammen. Apps vises, når I vælger ét barn.</p>` : `<h1 class="display" style="margin:0;font-size:23px;line-height:1.1">Udvalg til jeres <span style="white-space:nowrap">${hvemTxt(age)}</span></h1>`}</section>`}
  <form class="search" action="#/soeg" onsubmit="location.href='/#/soeg/'+encodeURIComponent(this.q.value);return false"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#5C665F" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><label for="q" style="position:absolute;left:-9999px">Søg</label><input id="q" name="q" placeholder="Søg en titel, fx Bluey" autocomplete="off"></form>
  ${first ? '' : sharedBar() + kidsRow() + filterRow(visKun(all)) + filterSummary()}
  ${globalThis.EVENT?.kort(today0(), esc) || ''}${html.mgp || html.kvindevm || ''}
  ${first ? '' : huskShelf()}${shelfOrder(age).map(k => html[k] || '').join('')}
  ${anyRow ? '' : `<p class="empty">${GODT ? 'Intet i udvalget med det valg til denne alder.' : 'Intet udvalg til denne alder endnu.'}</p>`}
  <p class="muted" style="margin:28px 20px 0;font-size:13px;line-height:1.6">Lister til ${age} år: ${Object.values(KIND_ROWS).map(r => `<a href="/${r.key}-til-${age}-aarige/">${r.name.toLowerCase()}</a>`).join(' · ')}<br>Opdateret ${fmtDate(DB.updated)} · Vurderingerne er vejledende · <a href="/#/om">Om skærmtjek</a> · <a href="/#/om/metode">Sådan vurderer vi</a> · <a href="/#/privatliv">Privatliv</a> · Ingen cookies</p>`;
  bindGodt(home); bindPile();
}
function listView(key) {
  const age = getAge(), T = THEMES[key];
  // Det fælles udvalg giver kun mening med flere børn valgt (ikke ved delte links eller ét barn).
  if (key === 'sammen' && !bothAge()) { location.hash = '#/'; return; }
  const r = T ? null : (ROWS.find(x => x.key === key) || KIND_ROWS[key] || ROWS[0]);
  const name = T ? (T.title ? T.title(age) : `${T.name} ${bothAge() ? 'til hele familien' : `til ${age} år`}`) : SIDE_AGE ? `${r.name} til ${age}-årige` : `${r.name} ${bothAge() ? 'til hele familien' : `til ${age} år`}`;
  const lower = T ? T.name.toLowerCase() : r.name.toLowerCase();
  const all = T ? T.all(age) : picks(r.kinds, age); CUR_ALL = all;
  const items = T ? themeSort(byGodt(all)) : r.key === 'spil' ? blandSpil(sortBy(byGodt(all))) : sortBy(byGodt(all));
  const k = T ? key : r.key;
  document.title = `${name} – skærmtjek`;
  app.innerHTML = `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="/#/${godtQs()}" aria-label="Tilbage" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)">${backSvg}</a><h1 class="display" style="margin:0;font-size:28px;flex:1">${esc(name)}</h1>${agePill(age)}</header>
  ${(T || r).note ? `<p class="muted" style="margin:4px 20px 0;font-size:13px">${typeof (T || r).note === 'function' ? (T || r).note(age) : (T || r).note}</p>` : ''}
  ${sharedBar()}${kidsRow()}${filterRow(visKun(all))}${filterSummary()}<div style="display:flex;align-items:center;justify-content:space-between;margin:12px 20px 12px"><p class="muted" style="margin:0">${items.length} ${items.length === 1 ? 'titel' : 'titler'}</p>${bothAge() ? '' : shareBtn(`Del listen: ${items.length} titler`)}</div><div class="list">${items.map(li).join('') || `<p class="empty">${bothAge() && (k === 'apps' || k === 'kanaler') ? 'Apps og YouTube-kanaler vises, når I vælger ét barn øverst.' : 'Ingen titler endnu.'}</p>`}</div>`;
  bindGodt(() => listView(key));
  const shb = app.querySelector('[data-share]'); if (shb) shb.onclick = () => doShare({ title: `${name} – skærmtjek`, text: `${items.length} ${T ? 'titler: ' + lower : lower} til ${age} år på skærmtjek`, url: `${location.origin}/liste/${k}/${age}/${shareQs()}` });
}
function searchView(q = '') {
  app.innerHTML = `<header style="padding:22px 20px 0"><h1 class="display" style="margin:0;font-size:32px">Søg</h1><p class="muted" style="margin:6px 0 0">Film, serier, apps og spil</p></header>
  <div class="search"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#5C665F" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><label for="q2" style="position:absolute;left:-9999px">Søg</label><input id="q2" placeholder="Fx Bluey, LEGO, Pokémon" value="${esc(q)}" autocomplete="off"></div>
  <div id="res" class="list" style="margin-top:16px"></div>`;
  const inp = document.getElementById('q2'), res = document.getElementById('res');
  const run = () => { const q0 = inp.value.trim(), n = norm(q0); if (n.length < 2) { res.innerHTML = '<p class="empty">Skriv mindst to bogstaver.</p>'; return; }
    const r = searchAll(q0), sec = (h, xs) => xs.length ? `<p class="muted" style="margin:14px 0 6px;font-weight:600;font-size:13px">${h}</p>${xs.map(li).join('')}` : '';
    res.innerHTML = r.titles.length || r.fuzzy.length || r.about.length
      ? r.titles.map(li).join('') + (r.fuzzy.length ? sec(r.titles.length ? 'Lignende stavning' : `Mente du ${esc(r.fuzzy[0].t)}?`, r.fuzzy) : '') + sec(`Handler om "${esc(q0)}"`, r.about)
      : (taelMiss(q0), noHits(q0)); if (r.titles.length || r.fuzzy.length || r.about.length) clearTimeout(taelTimer); };
  inp.oninput = run; run(); if (!q) inp.focus();
}
// Søgning: titler og andre navne (også uden mellemrum og forkortelser), så stavefejl (1–2 bogstaver),
// og til sidst titler, hvis resumé, temaer, genrer eller "Godt til" handler om ordet (fx "dinosaur", "godnat").
const SYN = { godnat:['godnat','sengetid','putte','sove','sovetid','rolig'], dinosaur:['dinosaur','dino'], bil:['bil','biler'], jul:['jul'], heste:['hest'], hest:['hest'] };
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
    if (best > max) return max + 1; prev = cur; }
  return prev[b.length];
}
function searchAll(q) {
  const n = norm(q), l = loose(q), ns = l.replace(/ /g, '');
  const names = it => [it.t, ...(it.al || [])];
  const ini = t => norm(t).split(' ').map(w => w[0]).join('');
  const exact = it => names(it).some(a => norm(a).includes(n) || loose(a).includes(l) || loose(a).replace(/ /g, '').includes(ns)) || (n.length >= 2 && !n.includes(' ') && ini(it.t).startsWith(n));
  const titles = DB.alle.filter(exact).sort((a, b) => (norm(b.t) === n ? 1 : 0) - (norm(a.t) === n ? 1 : 0) || (norm(b.t).startsWith(n) ? 1 : 0) - (norm(a.t).startsWith(n) ? 1 : 0) || kendt(b) - kendt(a)).slice(0, 40);
  const seen = new Set(titles.map(x => x.id)), max = ns.length >= 7 ? 2 : ns.length >= 4 ? 1 : 0;
  const dist = it => Math.min(...names(it).flatMap(a => { const w = loose(a), c = w.replace(/ /g, ''); return [lev(ns, c.slice(0, ns.length), max), lev(ns, c, max), ...w.split(' ').map(x => lev(ns, x, max))]; }));
  // Hele navnet tæt på søgningen ("bluy" → Bluey) går forud for titler, hvor kun begyndelsen ligner (Bluey: Let's Play!).
  const whole = it => Math.min(...names(it).map(a => lev(ns, loose(a).replace(/ /g, ''), max)));
  const fuzzy = max ? DB.alle.filter(it => !seen.has(it.id)).map(it => [it, dist(it)]).filter(([, d]) => d <= max).map(([it, d]) => [it, d, whole(it)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || kendt(b[0]) - kendt(a[0])).map(x => x[0]).slice(0, 10) : [];
  fuzzy.forEach(x => seen.add(x.id));
  const words = l.split(' ').filter(w => w.length >= 3);
  const txt = it => loose([it.s, it.e?.kort, ...(it.e?.temaer || []), ...(it.g || []), ...(it.e?.situationer || []), ...it.p.map(k => POS[k]), it.d].filter(Boolean).join(' '));
  const about = words.length ? DB.items.filter(it => !seen.has(it.id) && !voksen(it)).filter(it => { const t = txt(it); return words.every(w => (SYN[w] || [w]).some(x => t.includes(loose(x)))); })
    .sort((a, b) => (hasAge() ? (fits(b, getAge()) ? 1 : 0) - (fits(a, getAge()) ? 1 : 0) : 0) || kendt(b) - kendt(a)).slice(0, 30) : [];
  return { titles, fuzzy, about };
}
// Ingen resultater: sig det ærligt, og vis hvor man selv kan slå alderen op. "Meld titlen" åbner en mail.
// Anonym tælling (PO ja 18/12): når en søgning ikke giver noget, og forælderen holder pause i 2 sek., sendes kun søgeordet
// til public.tael_soegning (antal pr. måned, intet om hvem). Intet gemmes på enheden; hvert ord sendes højst én gang pr. besøg.
const TAEL_URL = 'https://numlafmwxgffshqcjxuc.supabase.co/rest/v1/rpc/tael_soegning', TAEL_KEY = 'sb_publishable_GmrdOgMzsy3OB4E6nDXjkg_SEGHZGGr';
const TALT = new Set(); let taelTimer = null;
function taelMiss(q) {
  clearTimeout(taelTimer); const n = norm(q); if (n.length < 2 || TALT.has(n)) return;
  taelTimer = setTimeout(() => { TALT.add(n); fetch(TAEL_URL, { method: 'POST', keepalive: true, headers: { apikey: TAEL_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ soeg: q.trim().slice(0, 60) }) }).catch(() => {}); }, 2000);
}
function noHits(q) {
  return `<div class="w" style="padding:18px;gap:12px"><b style="font-size:17px">Vi har ikke vurderet "${esc(q)}" endnu</b>
  <p style="margin:0;font-size:14px;line-height:1.5;color:var(--muted)">Vi tilføjer nye titler hver måned. Indtil da kan du slå den officielle aldersmærkning op her:</p>
  <div class="glinks"><a href="https://pegi.info/search-pegi?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">Spil: søg hos PEGI →</a><a href="https://medieraadet.dk" target="_blank" rel="noopener">Film og serier: Medierådet for Børn og Unge →</a></div>
  <a class="cta" href="mailto:${ANSVARLIG.href}?subject=${encodeURIComponent('Ønske om titel: ' + q)}&body=${encodeURIComponent('Hej skærmtjek\n\nI må gerne vurdere: ' + q + '\n')}">Meld titlen til os <span aria-hidden="true">✉</span></a></div>`;
}
// "Tag snakken": hjælp til forælderen, når en titel er over barnets alder. Alt bygger på kilder:
// grundene på PEGI's egne forklaringer af mærkerne og titlens kilder, rådene på Medierådets "Børn gamer",
// og sociale mediers aldersgrænse og lokationsdeling på tjenesternes egne hjælpesider.
const SRC = {
  pegi: ['PEGI: Hvad betyder mærkerne?', 'https://www.pegi.info/what-do-the-labels-mean'],
  mr: ['Medierådet: Børn gamer', 'https://cdn1.gopublic.dk/medieraadet/Media/639077052319448709/boerngamer_2026.pdf'],
  snap: ['Snapchat Hjælp: Mindstealder', 'https://help.snapchat.com/hc/en-us/articles/44260062429460-What-s-the-minimum-age-to-use-Snapchat'],
  ghost: ['Snapchat Hjælp: Spøgelsestilstand', 'https://help.snapchat.com/hc/en-us/articles/7012322854932-How-do-I-turn-on-Ghost-Mode'],
  tiktok: ['TikTok: Vilkår', 'https://support.tiktok.com/legal/terms-of-service-eea'],
  insta: ['Instagram: Vilkår', 'https://help.instagram.com/termsofuse'],
  yt: ['YouTube: Vilkår', 'https://www.youtube.com/t/terms'],
  ytmfk: ['YouTube Hjælp: Indhold lavet til børn', 'https://support.google.com/youtube/answer/9528076'],
};
// Børnevenlige forklaringer af PEGI's indholdsmærker (genfortalt fra PEGI).
const WHY = [
  [/vold|violence/i, 'Der er vold i spillet. Jo højere alder, jo mere ligner volden virkeligheden.', 'pegi'],
  [/sprog|bande|language/i, 'Der bliver bandet og brugt grimt sprog.', 'pegi'],
  [/frygt|uhygge|horror|fear/i, 'Der er scener og lyde, som kan være uhyggelige og skræmmende.', 'pegi'],
  [/k[øo]b|purchase/i, 'Man kan bruge rigtige penge i spillet. Nogle gange ved man ikke, hvad man får for pengene.', 'pegi'],
  [/gambling|hasard|spil om penge/i, 'Spillet efterligner spil om penge, som på et casino.', 'pegi'],
  [/sex|seksuel/i, 'Der er seksuelt indhold.', 'pegi'],
  [/stoffer|drugs|alkohol|tobak/i, 'Der bliver vist stoffer, alkohol eller tobak.', 'pegi'],
  [/diskrimination|discrimination/i, 'Der er indhold, der kan få nogen til at hade andre for, hvem de er.', 'pegi'],
];
const SOME = { snapchat:'snap', tiktok:'tiktok', instagram:'insta' };
const someKey = it => Object.keys(SOME).find(k => norm(it.t).replace(/ /g, '').includes(k));
// Grundene til en aldersgrænse ud fra kilderne. PEGI-forklaringer kun for spil og apps med PEGI-mærke.
function reasons(it) {
  const sm = someKey(it), why = [], used = new Set();
  const add = (t, k) => { if (!used.has(t)) { used.add(t); why.push([t, k]); } };
  if (sm) {
    add(`${it.t.split(/[:\-–]/)[0].trim()} kræver selv, at man er mindst 13 år.`, SOME[sm]);
    add('Man kan skrive og dele billeder med folk, man ikke kender.', SOME[sm]);
    if (sm === 'snapchat') add('Venner kan se på kortet (Snap Map), hvor man er, hvis man deler sin placering.', 'ghost');
  }
  if (it.k === 'kanal' && it.a >= 13) {
    add('YouTube kræver selv, at man er mindst 13 år for at have sin egen konto.', 'yt');
    add('YouTube siger, at kanalen ikke er lavet til børn. Så kan der være kommentarer, og reklamerne kan være rettet mod den, der ser.', 'ytmfk');
  }
  if (!sm && it.sm) {
    const k = 'sm_' + it.id; SRC[k] = [`${it.sm[2]}: Vilkår`, it.sm[1]];
    add(`${it.sm[2]} kræver selv, at man er mindst ${it.sm[0]} år.`, k);
    add('Man kan skrive og dele med folk, man ikke kender.', k);
  }
  if (/nabolandene/i.test(it.as || '')) {
    const m = (it.as || '').match(/: (.*?) \(via TMDB\)/), L = { SE:'Sverige', NO:'Norge', FI:'Finland' };
    const hi = m ? m[1].split(' · ').filter(x => !/^DK /.test(x)).map(x => L[x.slice(0, 2)] + ' ' + x.slice(3)) : [];
    add(`${/^Ingen dansk/.test(it.as) ? 'Der er ingen dansk mærkning' : 'I Danmark er den tilladt for alle'}, men nabolandene mærker den højere${hi.length ? ' (' + hi.join(', ') + ')' : ''}.`, null);
  }
  if (/PEGI/i.test(it.as || '')) WHY.forEach(([re, t, k]) => { if (re.test(it.as || '')) add(t, k); });
  (it.w || []).forEach((l, i) => { if (l >= 1 && (it.wg || [])[i]) add(`${WATCH[i]}: ${clean(it.wg[i])}`, null); });
  return { sm, why };
}
const SVAER_NAVN = ['', 'Let', 'Med hjælp', 'Svært'];
const svaerRow = ([n, grund, kilde, url]) => `<div class="tempo" aria-label="Sværhedsgrad for små børn: ${SVAER_NAVN[n]}"><span class="lbl">Sværhed</span><span class="seg">${[1,2,3].map(i => `<i class="${i <= n ? 'on' + n : ''}"></i>`).join('')}</span><b>${SVAER_NAVN[n]}</b></div><span class="muted" style="margin-top:-8px">For små børn: ${esc(grund.charAt(0).toLowerCase() + grund.slice(1))} · Skærmtjeks vurdering ud fra <a href="${esc(url)}" target="_blank" rel="noopener">${esc(kilde)}</a></span>`;
const whyLine = (it, lim) => { const w = reasons(it).why; return w.length ? 'Fordi: ' + w.slice(0, 2).map(x => x[0].replace(/\.$/, '')).map(t => { const w = t.split(' ')[0]; return /[A-ZÆØÅ]/.test(w.slice(1)) || norm(it.t).startsWith(norm(w)) ? t : t.replace(/^./, c => c.toLowerCase()); }).join('; ') + '.' : `${labelSrc(it)} oplyser ikke hvorfor.`; };
const labelSrc = it => (it.as || 'Kilden').split(' · ')[0].replace(/^Dansk mærkning via TMDB$/, 'Den danske mærkning').replace(/.*nabolandene.*/i, 'Nabolandenes mærkning');
// YouTube-kanaler: officielle data fra YouTube adskilt fra oplysninger fra andre kilder (medier o.l.), med tydelig disclaimer.
const YB_EMNE = { indhold:'Indhold', tone:'Tone', sprog:'Sprog', koeb_reklame:'Køb og reklamer', livechat:'Livechat og kommentarer', medier:'I medierne', udbytte:'Det kan barnet få ud af det', foraeldre:'Værd at vide for forældre', andet:'Andet' };
function kanalSec(it) {
  if (it.k !== 'kanal') return '';
  const yb = it.yb || [], off = yb.filter(x => x[5]), uoff = yb.filter(x => !x[5]), y = it.yt || {};
  const ch = (it.pl || []).find(p => p.p === 'youtube');
  const item = x => `<li>${x[0] !== 'andet' && YB_EMNE[x[0]] ? `<b>${esc(YB_EMNE[x[0]])}:</b> ` : ''}${esc(clean(x[1]))}<br><span class="muted" style="font-size:12px">Kilde: ${x[3] ? `<a href="${esc(x[3])}" target="_blank" rel="noopener">${esc(x[2])}</a>` : esc(x[2])}${x[4] ? ' · ' + fmtDate(x[4]) : ''}</span></li>`;
  const facts = [
    y.sb ? `YouTube mærker ${y.sb} seneste videoer som lavet til børn` : null,
    y.rek ? `#reklame står i ${y.rek} af de seneste videoer` : null,
  ].filter(Boolean);
  const box = (bg, badge, title, body) => `<div style="background:${bg};border-radius:16px;padding:14px 16px;margin-top:12px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b>${title}</b><span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.8)">${badge}</span></div>${body}</div>`;
  // Twitch (officiel Helix-data, PO 15/12): livechat med fremmede, betaling til creatoren, Twitchs egne mærker og aktivitet.
  const tw = it.tw, twBody = tw ? `<ul style="margin:0 0 6px;padding-left:18px;display:grid;gap:8px"><li>Streamer live på Twitch. Under udsendelserne er der livechat med fremmede.</li>${tw.k ? '<li>Seerne kan støtte med betalte abonnementer og Bits (rigtige penge).</li>' : ''}<li>${tw.m.length ? `Twitchs mærker: ${esc(tw.m.join(', '))}` : 'Twitch-mærker: ingen sat'}</li>${tw.n != null ? `<li>Sidste 30 dage: ${tw.n} ${tw.n === 1 ? 'udsendelse' : 'udsendelser'}${tw.h != null ? `, ca. ${Math.round(tw.h)} timer` : ''}${tw.c ? `, senest ${esc(tw.c)}` : ''}</li>` : ''}</ul><p style="margin:8px 0 0;font-size:13px"><a href="${esc(tw.u)}" target="_blank" rel="noopener">Se kanalen på Twitch</a></p>` : '';
  const offBody = `${facts.length ? `<ul style="margin:0 0 6px;padding-left:18px;display:grid;gap:8px">${facts.map(f => `<li>${esc(f)}</li>`).join('')}${off.map(item).join('')}</ul>` : off.length ? `<ul style="margin:0 0 6px;padding-left:18px">${off.map(item).join('')}</ul>` : ''}
    ${(y.sen || []).length ? `<div class="muted" style="font-weight:600;margin:8px 0 4px">Seneste videoer</div><ul style="margin:0;padding-left:18px">${y.sen.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${ch ? `<p style="margin:8px 0 0;font-size:13px"><a href="${esc(ch.url)}" target="_blank" rel="noopener">Se kanalen på YouTube</a></p>` : ''}`;
  const uoffBody = `<p style="margin:0 0 8px;font-size:13px">Det her kommer fra medier, andre kilder og Skærmtjeks egen gennemgang af videoerne, ikke fra YouTube eller kanalen selv. Det er vejledende og kan være forældet. Følg linket for at læse mere.</p><ul style="margin:0;padding-left:18px;display:grid;gap:8px">${uoff.map(item).join('')}</ul>`;
  return `<section class="sec"><h2 class="display">Om kanalen</h2>
    ${box('var(--green-soft)', 'Officielt', off.some(x => x[2] !== 'YouTube') ? 'Fra YouTube og kanalen selv' : 'Fra YouTube', offBody)}
    ${tw ? box('var(--green-soft)', 'Officielt', 'Fra Twitch', twBody) : ''}
    ${uoff.length ? box('var(--sun-soft)', 'Ikke officielt', 'Fra andre kilder', uoffBody) : ''}</section>`;
}
// Film og serier: handlingen kort fra Wikipedia (ikke officielt). Niveauet bruges kun, hvor vi ikke har et kildebaseret niveau, højst som 'Lidt' (så det kun giver 'Se sammen' for de mindste), og ændrer aldrig alderen.
const IB_GRUND = 'Ud fra handlingen på Wikipedia (ikke officielt)';
function ibW(it) {
  const n = it.ib?.n; if (!n) return;
  const w = [...(it.w || [null, null, null, null, null])], wg = [...(it.wg || [])];
  [0, 1].forEach(i => { if (w[i] == null && n[i] != null) { w[i] = Math.min(1, n[i]); wg[i] = IB_GRUND; } });
  it.w = w; it.wg = wg;
}
const IB_EMNE = { uhygge:'Uhygge', vold:'Vold', sprog:'Sprog', temaer:'Temaer', andet:'Andet' };
// Serier fra DR: DR's egne beskrivelser af nogle afsnit (officielt), så forældre kan se, hvad et afsnit typisk handler om.
function afsnitSec(it) {
  const a = it.af || []; if (!a.length) return '';
  const med = a.filter(x => x[1]), kun = a.filter(x => !x[1] && x[0]);
  const box = body => `<section class="sec"><h2 class="display">Fra afsnittene</h2><div style="background:var(--green-soft);border-radius:16px;padding:14px 16px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b>Fra DR</b><span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.8)">Officielt</span></div>${body}</div></section>`;
  return box(med.length ? `<ul style="margin:0;padding-left:18px;display:grid;gap:8px">${med.map(x => `<li>${x[0] ? `<b>${esc(x[0])}:</b> ` : ''}${esc(x[1])}</li>`).join('')}</ul>`
    : `<p style="margin:0 0 6px;font-size:14px">Afsnit, fx:</p><div class="facts">${kun.map(x => `<span>${esc(x[0])}</span>`).join('')}</div>`);
}
// Punkter fra handlingen (Wikipedia, ikke officielt) inde i Uhygge- og Vold-kortene, skjult bag et tryk (kan afsløre slutningen).
const IB_KAT = ['uhygge', 'vold'];
function ibFor(it, i) {
  const p = (it.ib?.p || []).filter(x => x[0] === IB_KAT[i]); if (!p.length) return '';
  return `<details class="ibd"><summary>Vis hvad der sker <span>(kan afsløre slutningen)</span></summary>${p.map(x => `<p>${esc(x[1])}</p>`).join('')}<small>Fra handlingen på Wikipedia · ikke officielt</small></details>`;
}
function ibRest(it) {
  const p = it.ib?.p || []; if (!p.length) return '';
  const rest = p.filter(x => !IB_KAT.includes(x[0]));
  const src = [...new Map(p.filter(x => x[3]).map(x => [x[2], x[3]])).entries()].map(([n, u]) => [u, n]);
  return `${rest.length ? `<details class="ibd" style="margin-top:10px"><summary>Temaer i handlingen <span>(kan afsløre slutningen)</span></summary>${rest.map(x => `<p>${esc(x[1])}</p>`).join('')}</details>` : ''}
    <p class="ibsrc"><span>Ikke officielt</span> Punkterne fra handlingen er gengivet kort ud fra ${src.length ? src.map(([u, n]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' og ') : 'Wikipedia'}${p[0][4] ? ', læst ' + fmtDate(p[0][4]) : ''}. De er vejledende og ændrer ikke den officielle alder.</p>`;
}
// Apps og spil: officielle oplysninger fra App Store, oversat og forklaret for forældre.
const ADV_EMNE = [[/Cartoon or Fantasy Violence/, 'tegnet vold'], [/Realistic Violence/, 'realistisk vold'], [/Profanity or Crude Humou?r/, 'grimt sprog eller grov humor'], [/Alcohol, Tobacco, or Drug/, 'alkohol, tobak eller stoffer'], [/Sexual Content/, 'seksuelt indhold eller nøgenhed'], [/Mature\/Suggestive/, 'voksne temaer'], [/Horror\/Fear/, 'uhygge'], [/Simulated Gambling/, 'simuleret gambling'], [/Medical\/Treatment/, 'medicinsk information'], [/Contests/, 'konkurrencer'], [/Loot Boxes/, 'lootbokse (betalte overraskelsespakker)'], [/Unrestricted Web/, 'fri adgang til internettet']];
const advDa = a => { const t = (ADV_EMNE.find(([re]) => re.test(a)) || [, a])[1]; return /^Frequent|Intense/.test(a) ? `Meget ${t}` : /^Infrequent|Mild/.test(a) ? `Lidt ${t}` : t.charAt(0).toUpperCase() + t.slice(1); };
const PRIV = { 'Data Used to Track You': ['Data bruges til at spore', 'Appen kan dele oplysninger med andre firmaer, fx til målrettede reklamer.'], 'Data Linked to You': ['Data knyttes til brugeren', 'Oplysninger gemmes sammen med brugerens konto eller enhed.'], 'Data Not Linked to You': ['Data indsamles anonymt', 'Oplysninger indsamles, men knyttes ikke til brugeren.'], 'Data Not Collected': ['Ingen data indsamles', 'Udvikleren siger, at appen ikke indsamler data.'] };
function appSec(it) {
  if (it.k !== 'app' && it.k !== 'spil') return '';
  const ap = it.ap || {}, st = (it.pl || []).find(p => p.p === 'appstore');
  if (!st && (it.pl || []).some(p => p.p === 'web')) return ''; // hjemmesider som Scratch har ingen App Store-fakta
  if (!st && !ap.u && it.kb == null) return '';
  const free = isFree(it), rows = [];
  if (ap.u) rows.push(['Udgiver', esc(ap.u)]);
  if (it.pr) rows.push(['Pris', free ? 'Gratis at hente' : esc(String(it.pr).replace(/^Free$/, 'Gratis'))]);
  if (it.kb != null) rows.push(['Køb i appen', it.kb ? '<b>Ja</b>, der kan købes ting inde i appen. Slå køb fra eller kræv godkendelse under Skærmtid.' : 'Nej, ifølge App Store']);
  if (ap.ag || it.mr) rows.push(['Alder', [ap.ag && `App Store: ${esc(ap.ag)}`, it.mr && `lavet til ${Math.max(MIN_AGE, it.mr[0])}–${it.mr[1]} år`].filter(Boolean).join(' · ')]);
  rows.push(['Indhold', (ap.adv || []).length ? esc(ap.adv.map(advDa).join(', ')) : 'App Store nævner intet særligt indhold']);
  if ((ap.pv || []).length) rows.push(['Data', `<ul style="margin:0;padding-left:18px">${ap.pv.map(x => PRIV[x] ? `<li><b>${PRIV[x][0]}</b>: ${PRIV[x][1]}</li>` : `<li>${esc(x)}</li>`).join('')}</ul>`]);
  return `<section class="sec"><h2 class="display">Fakta fra App Store</h2><div style="background:var(--green-soft);border-radius:16px;padding:14px 16px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b>Det oplyser App Store</b><span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.8)">Officielt</span></div>
    <dl style="margin:0;display:grid;grid-template-columns:auto 1fr;gap:8px 14px;font-size:14px;line-height:1.45">${rows.map(([k, v]) => `<dt class="muted" style="font-weight:600">${k}</dt><dd style="margin:0">${v}</dd>`).join('')}</dl>
    ${st ? `<p style="margin:10px 0 0;font-size:13px"><a href="${esc(st.url)}" target="_blank" rel="noopener">Se appen i App Store</a> · Data er udviklerens egne oplysninger til Apple</p>` : ''}</div></section>`;
}
function talk(it, age, lim) {
  const { sm, why } = reasons(it), game = it.k === 'spil' || it.k === 'app', small = age <= 5, hasWhy = why.length > 0;
  // Siger kilderne ikke hvorfor, så sig det ærligt.
  if (!why.length) why.push([`${labelSrc(it)} har mærket den ${lim}+, men oplyser ikke hvorfor.`, null]);
  const say = [`Sig fx: "${it.k === 'film' || it.k === 'serie' || it.k === 'kanal' ? 'Den' : 'Det'} er lavet til større børn. ${it.k === 'film' || it.k === 'serie' || it.k === 'kanal' ? 'Vi ser den' : 'Du kan prøve det'}, når du er ${lim}."`, null];
  // Medierådets råd ("Børn gamer") gælder spil og apps. For film og serier holder vi os til mærkningen.
  const ideas = game ? [
    ...(small ? [say] : []),
    ['Spørg, hvad der er sjovt ved det, og hvem der ellers bruger det.', 'mr'],
    [it.k === 'spil' ? 'Se en video af spillet sammen, før I beslutter noget.' : 'Se en video af, hvordan appen virker, sammen, før I beslutter noget.', 'mr'],
    ['Forklar grundene herover, så barnet ved, hvorfor grænsen er der. Aftal det sammen.', 'mr'],
    ...(age >= 6 ? [['Tal med de andre forældre i klassen om, hvad I gør.', 'mr']] : []),
  ] : [say, ...(hasWhy ? [['Forklar kort, hvad der står herover, med jeres egne ord.', null]] : [])];
  const deals = [[`Vi kigger på det igen, når du er ${lim} år.`, sm ? SOME[sm] : /PEGI/i.test(it.as || '') ? 'pegi' : null]];
  if (it.k === 'kanal') { deals[0][1] = 'yt'; deals.push(['Indtil da finder vi videoer til børn i YouTube Kids eller på en børneprofil.', 'ytmfk']); }
  if (sm === 'snapchat') deals.push(['Når du får Snapchat, slår vi deling af placering fra (spøgelsestilstand).', 'ghost']);
  const ref = k => k ? ` <a class="srcref" href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0].split(':')[0])}</a>` : '';
  const keys = [...new Set([...why, ...ideas, ...deals].map(x => x[1]).filter(Boolean))];
  return `<section class="sec talk2"><h2 class="display">Tag snakken med barnet</h2>
  <p class="muted" style="margin:-4px 0 12px;font-size:13.5px;line-height:1.5">Mærket er en vejledning. I bestemmer selv, men det hjælper at kunne forklare hvorfor.</p>
  <h3>Derfor er grænsen ${lim} år</h3><ul>${why.map(([t, k]) => `<li>${esc(t)}${ref(k)}</li>`).join('')}</ul>
  <h3>Sådan kan I tage snakken</h3><ul>${ideas.map(([t, k]) => `<li>${esc(t)}${ref(k)}</li>`).join('')}</ul>
  <h3>Mulige aftaler</h3><ul>${deals.map(([t, k]) => `<li>${esc(t)}${ref(k)}</li>`).join('')}</ul>
  <p class="muted" style="margin:10px 0 0;font-size:12px">Kilder: ${[`Aldersmærkning: ${esc(it.as || 'kilden')}`, ...keys.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`)].join(' · ')}</p></section>`;
}
const backSvg = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E2A24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
const SIT_ICON = { 'Før sengetid':'☾', 'Kort pause':'◷', 'Hyggestund sammen':'♥', 'Lære noget':'✎', 'Når I har god tid':'◎' };
const TEMPO = ['', 'Roligt', 'Livligt', 'Hektisk'];
const CHECK = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
// Profilens "Værd at vide"-punkter og niveau-søjlerne skal sige det samme: et punkt i en kategori løfter niveauet.
const STAERK = [/mareridt|\bgys|meget uhyggelig/i, /grov|grafisk|(?<!u)realistisk|(?<!uden |ingen )blod|lemlæst|tortur/i, /grov|fuck|racist/i, /tilfældig|lootboks|kasino|gambling|pakker|spilleautomat/i, /stemme|tale med|taler med|skrive med|skriver med|chat med fremmede|tekstchat/i];
// DR's koder (MRAM-ALL, MRAM-07 ...) og Medierådets "A" skrives i almindelige ord. Alderen (it.a) er den samme.
const asRen = s => String(s).replace(/(Medierådet via TMDB): A$/, '$1: tilladt for alle').replace(/(Medierådet via TMDB): (\d+)$/, '$1: fra $2 år').replace(/MRAM-ALL/g, 'for alle').replace(/MRAM-0?(\d+)/g, 'fra $1 år');
function mergeW(it) {
  if (it.as) it.as = asRen(it.as);
  const op = it.e?.opmaerksom || []; if (!op.length) return;
  const w = [...(it.w || [null, null, null, null, null])], wg = [...(it.wg || [])];
  op.forEach(n => { const i = WKEY.indexOf(n.kategori); if (i < 0) return;
    const lv = STAERK[i].test(`${n.titel} ${n.tekst || ''}`) ? 2 : 1;
    if (w[i] == null || w[i] < lv) { w[i] = lv; if (!wg[i]) wg[i] = n.titel; } });
  it.w = w; it.wg = wg;
}
// Hent titelsidens detaljer (én fil pr. første tegn i id). Fejler det, prøves det fulde katalog.
// Fejler begge (fx offline), vises en besked med "Prøv igen" i stedet for en halv titelside uden kilder.
const DETALJER = {};
function loadDetail(it) {
  const c = it.id[0];
  // Er detaljerne allerede ved at blive hentet (statisk titelside, se FORUD), bruges den hentning.
  const u = `${STORE}detaljer/${c}.json`, pre = FORUD[c]; delete FORUD[c];
  if (!DETALJER[c]) DETALJER[c] = (pre ? pre.then(d => d || getJSON(u)) : getJSON(u)).catch(() => getJSON(FULL_URL).then(d => ({ items: Object.fromEntries(d.items.map(x => [x.id, x])) })))
    .then(d => { DB.alle.forEach(x => { const f = d.items[x.id]; if (x.lt && f) { Object.assign(x, f); delete x.lt; mergeW(x); ibW(x); } }); })
    .catch(e => { delete DETALJER[c]; throw e; });
  return DETALJER[c];
}
function titleView(id) {
  const it = DB.alle.find(x => x.id === id || x.sl === id); if (!it) { app.innerHTML = '<p class="empty">Titlen findes ikke.</p>'; return; }
  if (it.lt) {
    app.innerHTML = '<p class="loading">Henter titlen …</p>'; const h = location.href;
    return loadDetail(it).then(() => { if (location.href === h) titleView(id); }, () => { if (location.href !== h) return;
      app.innerHTML = '<p class="empty">Kunne ikke hente titlen. Tjek forbindelsen. <button type="button" class="linkbtn" data-retry>Prøv igen</button></p>';
      app.querySelector('[data-retry]').onclick = () => titleView(id); });
  }
  const known = hasAge(), age = getAge(), v = known && it.a != null ? verdict(it, age) : neutral(it), [bg, sh] = colors(it), e = it.e || {}, r = range(it);
  const meta = [it.k === 'app' ? 'App' : it.k === 'film' ? 'Film' : it.k === 'serie' ? 'Serie' : it.k === 'kanal' ? 'YouTube-kanal' : 'Spil', it.y, it.yt?.kat, it.yt?.sp === 'dansk' ? 'På dansk' : ''].filter(Boolean).join(' · ');
  const pl = (it.pl || []).find(p => MINE.includes(p.p)) || (it.pl || [])[0];
  const watch = (it.w || []).map((l, i) => ({ l, i, g: (it.wg || [])[i] })).filter(x => !(x.i === 4 && it.k !== 'app' && it.k !== 'spil'));
  // Ét sæt opmærksomhedspunkter: kun vurderede kategorier vises som niveau; resten nævnes samlet.
  const seen = watch.filter(x => x.l != null), unseen = watch.filter(x => x.l == null);
  const perKat = WKEY.map(k => (e.opmaerksom || []).filter(n => n.kategori === k)), andre = (e.opmaerksom || []).filter(n => WKEY.indexOf(n.kategori) < 0);
  const facts = e.praktisk ? [...e.praktisk] : [...String(it.x || '').split('|').map(x => x.trim()).filter(Boolean).map(x => x.charAt(0) + x.slice(1).toLowerCase()), it.da ? 'På dansk' : null, it.pr === 'Free' ? 'Gratis' : it.pr].filter(Boolean);
  // Nye fakta fra kilderne: varighed (kun hvis DR's egen tekst mangler), produktionsland og hvornår titlen forsvinder.
  if (!it.x && it.vm) facts.push(it.va > 1 ? `${it.va} afsnit à ${it.vm} min` : `${it.vm} min`);
  if (it.ld) facts.push(it.ld.join(', '));
  if (it.yt) { if (it.yt.ab) facts.push(`${Number(it.yt.ab).toLocaleString('da-DK')} abonnenter`); }
  if (it.kb != null) facts.push(it.kb ? 'Har køb i appen' : 'Ingen køb i appen');
  if (it.ks) facts.unshift(it.ks);
  const gone = it.fv ? `Forsvinder fra DR TV ${fmtDate(it.fv)}` : '';
  const godt = e.godt || it.p.map(k => ({ titel: POS[k] }));
  // De nye mærker (dansk tale, følelser, kreativt, bevægelse) vises også, når forældreprofilen har sine egne punkter.
  const nyeGodt = e.godt ? it.p.filter(k => NYE_POS.includes(k)) : [];
  const kinds = it.k === 'film' || it.k === 'serie' ? ['film', 'serie'] : [it.k];
  // Over barnets alder: vis "Tag snakken" og lignende titler, der passer til alderen (samme slags, fælles genre).
  const lim = r ? r[0] : Math.max(it.a ?? 0, minU(it), it.sm ? it.sm[0] : 0), over = known && v.icon === '✋';
  // Lignende: samme slags med fælles genre eller tema. Er der for få, hedder rækken "Andet til N år".
  const tags = x => new Set([...(x.g || []), ...(x.e?.temaer || []), ...String(x.c || '').split(', ').filter(Boolean)].map(norm));
  const mine = tags(it), pool = picks(it.k === 'spil' ? ['spil', 'app'] : kinds, age).filter(x => x.id !== it.id);
  const close = sortBy(pool.filter(x => [...tags(x)].some(t => mine.has(t))));
  const simTitle = close.length >= 3 ? `Lignende til ${age} år` : `Andet til ${age} år`;
  const similar = (close.length >= 3 ? close : sortBy(pool.filter(x => x.k === it.k))).slice(0, 10);
  const alike = over ? similar : [];
  const hero = (it.k === 'app' || (it.it && !it.hero)) && it.img
    ? `<section class="hero" style="background:${bg}"><div aria-hidden="true" style="position:absolute;left:-40px;bottom:-80px;width:260px;height:260px;border-radius:50%;background:${sh};opacity:.7"></div><img class="bigicon" src="${esc(it.img)}" alt="" onerror="this.remove()">`
    : it.hero ? `<section class="hero" style="background:${bg}"><img class="cover" src="${esc(it.hero)}" alt="" onerror="this.remove()"><div class="shade"></div>`
    : it.img ? `<section class="hero" style="background:${bg}"><div aria-hidden="true" style="position:absolute;left:-40px;bottom:-80px;width:260px;height:260px;border-radius:50%;background:${sh};opacity:.7"></div><img class="poster" src="${esc(it.img)}" alt="" onerror="this.remove()">`
    : `<section class="hero" style="background:${bg}"><div aria-hidden="true" style="position:absolute;left:-40px;bottom:-80px;width:260px;height:260px;border-radius:50%;background:${sh}"></div><div aria-hidden="true" style="position:absolute;right:36px;top:90px;width:92px;height:92px;border-radius:50%;background:var(--sun)"></div>`;
  const note = (n, ic, b, c) => `<div class="note"><span class="ic" aria-hidden="true" style="background:${b};color:${c}">${ic}</span><div><b>${esc(clean(n.titel))}</b>${n.tekst ? `<p>${esc(clean(n.tekst))}</p>` : ''}</div></div>`;
  const srcs = it.es || (it.src || []).map(n => ({ navn: n }));
  app.innerHTML = `${hero}
  <a href="/" onclick="if(document.referrer.includes(location.host)&&history.length>1){history.back();return false}" aria-label="Tilbage" class="back">${backSvg}</a></section>
  <div class="tgrid"><div class="tmain">
  ${sharedBar() ? `<div style="position:relative;margin:-30px 0 40px">${sharedBar()}</div>` : ''}<section class="card"><div><h1 class="display" style="margin:0;font-size:32px;line-height:1.02">${esc(navn(it))}</h1><span class="muted" style="font-size:13px">${esc(meta)}${it.kt ? ` · I App Store: ${esc(it.t)}` : ''}</span></div>
  ${kidLabel(it, age, v)}<div class="verdict" style="background:${v.bg}"><span class="dot" aria-hidden="true" style="background:${v.dot};color:#fff;font-weight:800">${v.icon}</span><div><div style="font-weight:700;font-size:16px;color:${v.ink}">${esc(v.t)}</div><div style="font-size:12px;color:${v.ink}">${esc(v.sub)}</div>${over ? `<div style="font-size:13px;color:${v.ink};margin-top:4px">${esc(whyLine(it, lim))}</div>` : ''}</div></div>${it.aa != null ? `<p class="muted" style="margin:0;font-size:13px;line-height:1.45">${esc(toMaerker(it))}</p>` : ''}${kidVerdicts(it, age, v)}${smlovNote(it)}
  ${r ? `<div aria-label="${r[1] >= 99 ? lavet(r) : `Lavet til ${r[0]} til ${r[1]} år`}"><div class="agebar"><i style="left:${(Math.min(r[0], MAX_AGE) - MIN_AGE) / (MAX_AGE - MIN_AGE) * 100}%;right:${100 - (Math.min(r[1], MAX_AGE) - MIN_AGE) / (MAX_AGE - MIN_AGE) * 100}%"></i>${known ? `<b style="left:${(Math.min(age, MAX_AGE) - MIN_AGE) / (MAX_AGE - MIN_AGE) * 100}%"></b>` : ''}</div><div style="display:flex;justify-content:space-between" class="muted"><span>${MIN_AGE} år</span><span>${MAX_AGE} år</span></div></div>` : ''}
  ${e.kort || it.s ? `<p style="margin:0;font-size:16px;line-height:1.5">${esc(e.kort || it.s)}</p><small class="ai-note" style="display:block;margin-top:4px;font-size:12px;color:var(--muted)">Skærmtjeks resumé (AI, ud fra kilderne)</small>` : ''}
  ${e.temaer ? `<div class="tags">${e.temaer.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
  ${facts.length || gone ? `<div class="facts">${gone ? `<span style="background:var(--coral-soft);color:#B4472D;font-weight:700">${esc(gone)}</span>` : ''}${facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}
  ${e.tempo ? `<div class="tempo" aria-label="Tempo: ${TEMPO[e.tempo.niveau]}"><span class="lbl">Tempo</span><span class="seg">${[1,2,3].map(n => `<i class="${n <= e.tempo.niveau ? 'on' + e.tempo.niveau : ''}"></i>`).join('')}</span><b>${TEMPO[e.tempo.niveau]}</b></div><span class="muted" style="margin-top:-8px">${e.tempo.grund ? esc(e.tempo.grund) + ' · ' : ''}Skærmtjeks vurdering ud fra kilderne</span>` : ''}
  ${svaer(it) ? svaerRow(svaer(it)) : ''}
  ${it.k === 'kanal' && globalThis.KANALER?.[it.sl] ? kanalRow(it) : ''}
  ${(e.situationer || []).length ? `<div><div class="muted" style="font-weight:600;margin-bottom:6px">Godt til</div><div class="sit">${e.situationer.map(x => `<span><span aria-hidden="true">${SIT_ICON[x] || '•'}</span>${esc(x)}</span>`).join('')}</div></div>` : ''}
  ${pl ? `<a class="cta" href="${esc(pl.url || '#')}" target="_blank" rel="noopener">${pl.p === 'web' ? 'Åbn hjemmesiden' : it.k === 'app' ? 'Hent i App Store' : 'Se på ' + esc(PLATFORM[pl.p] || pl.p)}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F6C552" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg></a>` : ''}
  ${(it.pl || []).length > 1 ? `<span class="muted">Også på ${it.pl.filter(p => p !== pl).map(p => esc(PLATFORM[p.p] || p.p)).join(', ')}</span>` : ''}
  ${flereLink(it)}
  ${(it.lk || []).length ? `<span class="muted">Kan lejes eller købes hos ${esc(it.lk.join(', '))}</span>` : ''}
  ${it.k === 'app' && pl?.p !== 'web' ? `<a class="muted" href="https://play.google.com/store/search?q=${encodeURIComponent(it.t)}&c=apps&hl=da" target="_blank" rel="noopener">Har I Android? Søg efter appen i Google Play</a>` : ''}
  <div class="tbtns">${huskBtn(it)}${shareBtn('Del siden')}</div>
  ${guidesFor(it).length || videnFor(it).length ? `<div class="glinks">${guidesFor(it).map(g => `<a href="/#/guide/${g.k}"><span aria-hidden="true">✓</span> Guide: ${esc(g.t)}</a>`).join('')}${videnFor(it).map(v => `<a href="/viden/${v.k}/">Godt at vide: ${esc(v.t)}</a>`).join('')}</div>` : ''}
  </section>
  ${(e.om || []).length ? `<section class="sec om"><h2 class="display">${OM_ORD[it.k] || 'Om titlen'}</h2>${e.om.map(x => `<p>${esc(clean(x))}</p>`).join('')}${seOgsaa(e).length ? `<p class="seog">Se også: ${seOgsaa(e).map(x => `<a href="${href(x)}">${esc(x.t)}</a> (${esc(maerke(x))})`).join(', ')}</p>` : ''}</section>` : ''}
  ${(it.ss || []).length ? `<section style="margin-top:24px"><h2 class="display" style="margin:0 20px 12px;font-size:20px">Sådan ser ${it.k === 'spil' ? 'spillet' : 'appen'} ud</h2><div class="shots">${it.ss.map(u => `<img src="${esc(u)}" alt="Skærmbillede fra ${esc(it.t)}" loading="lazy" onerror="this.remove()">`).join('')}</div></section>` : ''}
  ${afsnitSec(it)}${kanalSec(it)}${appSec(it)}
  </div><div class="tside">
  ${(e.opmaerksom || []).length || watch.length || it.ib ? `<section class="sec"><h2 class="display">Værd at vide</h2>
    ${andre.length ? `<div class="stack" style="margin-bottom:10px">${andre.map(n => note(n, '!', 'var(--coral-soft)', '#B4472D')).join('')}</div>` : ''}
    ${seen.length ? `<div class="grid">${seen.map(({l,i,g}) => `<div class="w lv${l}"><div class="wh" style="display:flex;align-items:center;gap:8px"><span class="badge" aria-hidden="true" style="width:28px;height:28px;border-radius:9px;background:${WATCH_ICON[i][1]};color:${WATCH_ICON[i][2]};font-weight:800;font-size:13px">${WATCH_ICON[i][0]}</span><span style="font-weight:600;font-size:14px">${WATCH[i]}</span></div><div class="bar" aria-hidden="true"><i class="${l >= 1 ? 'on' : ''}"></i><i class="${l >= 2 ? 'on' : ''}"></i></div><span class="lvl">${l == null ? 'Ikke vurderet' : LEVEL[l]}</span>${perKat[i].length ? perKat[i].map(n => `<p class="wn"><b>${esc(clean(n.titel))}</b>${n.tekst ? ' ' + esc(clean(n.tekst)) : ''}</p>`).join('') : g && l && g !== IB_GRUND ? `<small>${esc(clean(g))}</small>` : ''}${ibFor(it, i)}</div>`).join('')}</div>` : ''}
    ${ibRest(it)}
  </section>` : ''}
  ${godt.length ? `<section class="sec"><h2 class="display">Det gode</h2>${e.godt ? `<div class="stack">${godt.map(n => note(n, CHECK, 'var(--green-soft)', 'var(--green)')).join('')}</div>${nyeGodt.length ? `<div class="facts" style="margin-top:10px">${nyeGodt.map(k => `<span style="background:var(--green-soft);color:#1F4D40">✓ ${esc(POS[k])}</span>`).join('')}</div>` : ''}` : `<div class="facts">${godt.map(n => `<span style="background:var(--green-soft);color:#1F4D40">✓ ${esc(n.titel)}</span>`).join('')}</div>`}</section>` : ''}
  ${e.app?.oever ? `<section class="sec"><h2 class="display">Barnet øver</h2><div class="facts">${e.app.oever.map(o => `<span style="background:var(--green-soft);color:#1F4D40">${esc(o)}</span>`).join('')}</div></section>` : ''}
  </div></div><div class="tpair">
  ${(e.tryg || []).length ? `<section class="sec"><h2 class="display">Gør det trygt</h2><ol class="steps">${e.tryg.map((t, i) => `<li><span aria-hidden="true">${i + 1}</span><p>${esc(t)}</p></li>`).join('')}</ol></section>` : ''}
  ${over ? talk(it, age, lim) : ''}
  ${!over && (e.snak_om || []).length ? `<section class="sec talk"><h2 class="display">Snak om det bagefter</h2>${e.snak_om.map(q => `<p>${esc(q)}</p>`).join('')}<small>Skærmtjeks forslag (AI, ud fra kilderne)</small></section>` : ''}
  </div>
  ${it.vs || it.av || (e.priser || []).length ? `<section class="sec"><h2 class="display">Hvad siger andre?</h2><div class="others">${it.vs ? `<a class="score" href="${esc(it.vs[2] || '#')}" target="_blank" rel="noopener"><strong>${String(it.vs[0]).replace('.', ',')}</strong><small>af 10 på TMDB</small><small>${it.vs[1].toLocaleString('da-DK')} stemmer</small></a>` : ''}${it.av ? `<a class="score" href="${esc(it.av[2] || '#')}" target="_blank" rel="noopener"><strong>${String(it.av[0]).replace('.', ',')}</strong><small>af 5 i App Store</small><small>${it.av[1].toLocaleString('da-DK')} bedømmelser</small></a>` : ''}${(e.priser || []).length ? `<div class="prizes">${e.priser.map(x => `<span><span aria-hidden="true">🏆</span>${esc(x)}</span>`).join('')}</div>` : it.vs ? `<div class="prizes muted" style="font-size:13px;line-height:1.45">Gennemsnit af brugernes bedømmelser på filmdatabasen TMDB. Siger noget om, hvor godt den er lavet, ikke om alder.</div>` : it.av ? `<div class="prizes muted" style="font-size:13px;line-height:1.45">Gennemsnit af brugernes egne bedømmelser i App Store${it.av[3] ? ` (hentet ${fmtDate(it.av[3])})` : ''}. Det er ikke Skærmtjeks vurdering. Siger mest om, om ${it.k === 'spil' ? 'spillet' : 'appen'} virker og er sjovt, ikke om ${it.k === 'spil' ? 'det' : 'den'} passer til alderen.</div>` : ''}</div></section>` : ''}
  ${it.d ? `<section class="sec"><details><summary>Beskrivelse fra ${esc(it.ds || 'kilden')}</summary><p style="margin:4px 0 0;font-size:14px;line-height:1.55;color:var(--muted)">${esc(it.d)}</p></details></section>` : ''}
  ${it.ig ? `<section class="sec"><details><summary>Beskrivelse fra IGDB (på engelsk)</summary><p style="margin:4px 0 0;font-size:14px;line-height:1.55;color:var(--muted)" lang="en">${esc(it.ig[0])}</p>${it.ig[1] ? `<p class="src" style="margin:6px 0 0"><a href="${esc(it.ig[1])}" target="_blank" rel="noopener">Se spillet på IGDB</a></p>` : ''}</details></section>` : ''}
  <p class="src tsrc">Kilder: ${srcs.map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(clean(s.navn))}</a>` : esc(clean(s.navn))).join(' · ')}${it.ik ? ` · Billede: ${esc(it.ik)}` : ''}<br>Titel, alder og platform kommer fra kilderne. Teksterne er skrevet af AI ud fra dem og er vejledende, ikke en officiel mærkning · <a href="/#/om/metode">Sådan vurderer vi</a> · ${fmtDate(it.ch)} · <a href="mailto:${ANSVARLIG.href}?subject=${encodeURIComponent('Fejl: ' + it.t)}">Meld en fejl</a></p>
  ${alike.length ? `<section style="padding:28px 0 0"><h2 class="display" style="margin:0 20px 12px;font-size:20px">${simTitle}</h2>${rail(alike)}</section>` : ''}
  ${known && !over && similar.length ? `<section style="padding:28px 0 0"><h2 class="display" style="margin:0 20px 12px;font-size:20px">${simTitle}</h2>${rail(similar)}</section>` : ''}
  ${alderslister(it).length ? `<nav class="sec" aria-label="Lister pr. alder"><h2 class="display">Find mere efter alder</h2><div class="glinks">${alderslister(it).map(([u, t]) => `<a href="${u}">${esc(t)}</a>`).join('')}</div></nav>` : ''}`;
  document.title = SIDE.id === it.id ? SIDE.title : `${navn(it)} – skærmtjek`;
  app.querySelector('[data-share]').onclick = () => doShare({ title: `${it.t} – skærmtjek`, text: known ? `${it.t}: ${v.t}` : `${it.t} på skærmtjek`, url: it.sl ? `${location.origin}/titel/${it.sl}/${known ? '?alder=' + age : ''}` : `${location.origin}/#/t/${it.id}` });
  app.querySelectorAll('[data-own]').forEach(b => b.onclick = () => { ownChoices(); location.href = '/#/'; });
  bindHusk(it);
  bindPile(); app.classList.add('page-title');
  window.scrollTo(0, 0);
}
// Opsætningsguides: korte trin, der hver bygger på producentens egen hjælpeside (link ved hvert trin).
// Ingen egne råd: trinnene gengiver kun, hvad hjælpesiden siger. Links tjekkes månedligt (scripts/check-guides.mjs).
const GUIDES = [
  { k:'ipad', t:'iPad og iPhone: Skærmtid', kort:'Begræns apps, indhold og tid på barnets enhed', ikon:'<svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="1" y="1" width="14" height="16" rx="2.5"/><path d="M7 13.5h2"/></svg>', kilde:'Apple Support', url:'https://support.apple.com/da-dk/108806',
    trin:['Sæt Familiedeling op, og opret en børnekonto til barnet.', 'Åbn Indstillinger på din egen enhed, tryk på Familie og derefter på barnets navn.', 'Tryk på Skærmtid, og følg vejledningen på skærmen.'] },
  { k:'koeb', t:'iPad og iPhone: Spørg før køb', kort:'Barnet skal spørge dig, før det henter eller køber', ikon:'kr', kilde:'Apple Support', url:'https://support.apple.com/da-dk/105055',
    trin:['Åbn Indstillinger på din egen enhed, og tryk på Familie.', 'Tryk på barnets navn.', 'Find Spørg før køb, og slå godkendelse af køb til.'] },
  { k:'youtubekids', t:'YouTube Kids', kort:'Vælg indholdsniveau og slå søgning fra', ikon:'▶', kilde:'Hjælp til YouTube Kids', url:'https://support.google.com/youtubekids/answer/7554371?hl=da',
    trin:['Opret en profil til barnet i YouTube Kids med din egen Google-konto.', 'Vælg indholdsniveau: De mindste børn, Mindre børn, Større børn eller Godkend indholdet selv.', 'Slå søgning fra i profilens indstillinger, hvis barnet kun skal se det, appen viser.'],
    ekstra:{ navn:'Om indholdsniveauerne', url:'https://support.google.com/youtubekids/answer/6172308?hl=da' } },
  { k:'switch', t:'Nintendo Switch: forældrekontrol', kort:'Alder, chat, spilletid og køb på Switch', ikon:'N', kilde:'Nintendo Support (engelsk)', url:'https://www.nintendo.com/en-gb/Support/Nintendo-Switch/How-to-Set-Up-Adjust-or-Remove-Parental-Controls-on-Nintendo-Switch-1494771.html',
    trin:['Hent appen Nintendo Switch Parental Controls på din egen telefon, og forbind den med barnets Switch.', 'Tryk på Parental Controls i appen, og vælg barnets niveau: Young Child, Child, Teen eller Custom (vælg selv aldersgrænsen).', 'Slå fri kommunikation med andre fra, og vælg om barnet må dele billeder og videoer.', 'Sæt en daglig spilletid (højst 6 timer) og evt. sengetid. Vælg om spillet skal stoppe, når tiden er brugt.', 'Tryk på Save efter hver ændring. Grænsen for køb i eShop sætter du i stedet i din egen Nintendo-konto under familiegruppe.'] },
  { k:'playstation', t:'PlayStation: PlayStation Family', kort:'Alder, chat, beløbsgrænse og spilletid på PS4 og PS5', ikon:'P', kilde:'PlayStation Support', url:'https://www.playstation.com/da-dk/support/account/ps-family-app/',
    trin:['Hent appen PlayStation Family, og log på med din egen konto (eller opret en).', 'Tryk på Konfigurer din familie, og opret en børnekonto til barnet.', 'Vælg barnet øverst, og tryk på indstillinger. Vælg aldersniveau for spil og apps under Forældrekontrol.', 'Begræns kommunikation og indhold fra andre brugere under Onlinekommunikation.', 'Den månedlige beløbsgrænse står som standard på 0 kr. Lad den stå, eller sæt et beløb.', 'Sæt hvor længe og hvornår barnet må spille under Spilletid. Barnet kan bede om mere tid, og du kan sige ja eller nej.'],
    ekstra:{ navn:'Sådan undgår du, at barnet ændrer forældrekontrollen', url:'https://www.playstation.com/da-dk/support/account/prevent-parental-control-change/' } },
  { k:'xbox', t:'Xbox: Xbox Family Settings', kort:'Skærmtid, venner, onlinespil og køb på Xbox', ikon:'X', kilde:'Xbox (engelsk)', url:'https://www.xbox.com/en-US/apps/family-settings-app',
    trin:['Hent appen Xbox Family Settings på din egen telefon, og log på med din Microsoft-konto.', 'Tilføj barnet til familien. Barnet skal logge på Xbox med netop den Microsoft-konto.', 'Lav en skærmtidsplan for hver dag. Du kan også sætte spilletiden på pause.', 'Godkend barnets venneanmodninger, og vælg om barnet må spille online med andre.', 'Slå Spørg om at købe til, så barnet skal have lov, før det køber.'] },
  { k:'epic', t:'Fortnite og Epic Games: forældrekontrol', kort:'PIN, chat, køb, aldersgrænse og spilletid i Epic-kontoen', ikon:'E', kilde:'Epic Games Sikkerhed (engelsk)', url:'https://safety.epicgames.com/parental-controls',
    trin:['Log ind på barnets Epic-konto, og åbn Forældrekontrol. Det kan også gøres inde i Fortnite.', 'Lav en forældre-PIN. Den skal bruges til køb for rigtige penge, nye venner og spil med højere aldersgrænse.', 'Slå PIN til for køb, og vælg om barnet må bruge V-Bucks på tilfældige genstande.', 'Vælg hvem barnet må tale og skrive med. Under 10 år er det kun venner.', 'Sæt en ugentlig grænse for spilletid, og få en ugentlig rapport på mail.', 'Epic styrer ikke chatten på selve konsollen. Sæt også forældrekontrol på PlayStation, Xbox, Switch eller telefonen.'] },
  { k:'netflix', t:'Netflix: børneprofil', kort:'En profil, der kun viser børneindhold', ikon:'N', kilde:'Netflix Hjælpecenter', url:'https://help.netflix.com/da/node/114275',
    trin:['Gå til Administrer profiler. På tv finder du det på skærmen, hvor man vælger profil.', 'Vælg Tilføj profil.', 'Giv profilen et navn, og vælg indstillingen, der gør den til en børneprofil.', 'Vælg Fortsæt.'] },
  { k:'disney', t:'Disney+: junior-tilstand', kort:'En profil med kun børnevenligt indhold', ikon:'D', kilde:'Disney+ Hjælp', url:'https://help.disneyplus.com/da/article/disneyplus-kids-profiles',
    trin:['Åbn Disney+ i mobilappen eller en browser, og gå til din profil.', 'Åbn redigering af profiler, og vælg barnets profil. Den primære profil kan ikke bruges.', 'Slå junior-tilstand til under forældrekontrol, og tryk på Færdig.'] },
];
const seOgsaa = e => (e.se_ogsaa || []).map(id => DB.alle.find(x => x.id === id || x.id === String(id).slice(0, 8))).filter(Boolean);
const OM_ORD = { spil:'Om spillet', app:'Om appen', film:'Om filmen', serie:'Om serien', kanal:'Om kanalen' };
const KONSOL = { nintendo:'switch', playstation:'playstation', xbox:'xbox' };
const guidesFor = it => [...((it.k === 'app' && !(it.pl || []).some(p => p.p === 'web')) || (it.k === 'spil' && (it.pl || []).some(p => p.p === 'appstore')) ? ['ipad', 'koeb'] : []), ...(it.k === 'spil' ? (it.pl || []).map(p => KONSOL[p.p]).filter(Boolean) : []), ...(it.pl || []).map(p => p.p).filter(p => p === 'netflix' || p === 'disney'), ...(/fortnite|fall guys|rocket league/i.test(it.t) || /Epic Games/.test((it.e?.tryg || []).join(' ')) ? ['epic'] : []), ...(/youtube/i.test(it.t) || it.k === 'kanal' ? ['youtubekids'] : [])].map(k => GUIDES.find(g => g.k === k)).filter(Boolean);
const guideCard = g => `<a class="gcard" href="/#/guide/${g.k}"><span class="badge" aria-hidden="true">${g.ikon}</span><b>${esc(g.t)}</b><span>${esc(g.kort)}</span></a>`;
// Vidensider: kun det, kilderne selv siger, med link og dato for hvornår vi sidst har tjekket dem.
// Kommende dansk aldersgrænse for sociale medier (PO 26/12-2026). Et forslag, ikke en regel: siger derfor aldrig,
// at en bestemt tjeneste er omfattet, og ændrer ikke tjenestens egen grænse. Ét sted at rette, når der er nyt:
// bruges på titelsider (it.sm), vidensiden om sociale medier og de statiske sider (scripts/build-titles.mjs).
const SMLOV = { t:'Forslag om 15-årsgrænse: gælder ikke endnu', tjekket:'26. dec. 2026',
  kort:'Regeringen vil indføre en dansk aldersgrænse for sociale medier. Den er ikke vedtaget, og datoen er usikker.',
  p:['Regeringen vil indføre en dansk aldersgrænse på 15 år for sociale medier. Den er ikke vedtaget, og det er ikke sikkert, hvilke apps den kommer til at gælde for.', 'Planen var 1. juli 2027, men datoen er usikker. EU-Kommissionen vil ifølge Ritzau og Politiken ikke godkende den slags nationale love i 12 måneder.'],
  kilder:[['Forsknings-, Uddannelses- og Digitaliseringsministeriet, 7. sept. 2026', 'https://fudm.dk/aktuelt/pressemeddelelser/2026/september/nu-kommer-aldersgraense-regering-og-aftalepartier-saetter-haardt-ind-mod-sociale-medier/'], ['Ritzau i Kristeligt Dagblad, 2. nov. 2026', 'https://www.kristeligt-dagblad.dk/danmark/minister-vil-udfordre-eu-stop-dansk-aldersgraense-paa-sociale-platforme']] };
const smlovEgen = it => `Indtil videre gælder ${it.sm[2]}s egen grænse på ${it.sm[0]} år.`.replace(/([sxz])s egen/, "$1' egen");
const SST = ['Sundhedsstyrelsen: Skærmbrug i fritiden', 'https://www.sst.dk/vidensbase/forebyggelse/anbefalinger-om-brug-af-skaerm/skaermbrug-i-fritiden-saadan-kan-du-goere'];
const SST2 = ['Sundhedsstyrelsen: Brug af skærm', 'https://www.sst.dk/vidensbase/forebyggelse/anbefalinger-om-brug-af-skaerm'];
const BV = a => [`Børns Vilkår: Skærmguiden ${a} år`, `https://bornsvilkar.dk/skaermguiden/${a}-aar/`];
const VIDEN = [
  { k:'skaermtid', t:'Hvor meget skærm?', kort:'Det siger Sundhedsstyrelsen og Børns Vilkår om skærmtid for hver alder', ikon:'◷',
    afsnit:[
      { h:'Sundhedsstyrelsen', p:['Børn under 2 år bør ikke bruge skærm uden aktivt samvær med en voksen.', 'Børn mellem 2 og 4 år bør højst bruge 1 time om dagen på skærm i fritiden. Mindre er bedre.', 'Børn og unge fra 5 til 17 år bør, afhængigt af alder, højst bruge 1–2 timer om dagen på skærm i fritiden. Mindre er bedre.', 'Til hele familien: ingen skærm op til sovetid, telefon og tablet uden for soveværelset, og aftaler om skærm, der gælder både børn og voksne.'], kilder:[SST, SST2] },
      { h:'Børns Vilkår, alder for alder', p:['2 år: højst en halv time om dagen og højst fire timer om ugen, og helst sammen med en voksen.', '3–6 år: højst 45 minutter om dagen og højst 5 timer om ugen, helst mindre. Vælg indhold uden reklamer, tilkøb og tidspres, og slå autoplay fra.', '6–9 år: aftal grænser sammen med barnet. Spil kun i lukkede grupper med folk, I kender. Ingen profiler på sociale medier.', '9–12 år: aftal grænser for forskellige slags skærm. Kend dem, barnet spiller og chatter med. Ingen egen profil på sociale medier, og hvis der alligevel er en, så skal den være lukket.', 'For alle aldre: skærmfri måltider og ingen skærm den sidste time før sengetid.'], kilder:[BV('0-2'), BV('3-6'), BV('6-9'), BV('9-12')] },
    ] },
  { k:'maerker', t:'Sådan læser du aldersmærkerne', kort:'Film, spil, apps og sociale medier bruger hver deres mærker', ikon:'7+',
    afsnit:[
      { h:'Film og serier', p:['Medierådet for Børn og Unge mærker film i Danmark: Tilladt for alle, Frarådes børn under 7 år, Tilladt fra 11 år og Tilladt fra 15 år.', '"Frarådes under 7" betyder, at yngre børn må se filmen, men at Medierådet som udgangspunkt fraråder det.', 'Mærket siger, om filmen kan være skadelig for et barn, ikke om barnet vil kunne lide den.', 'Fra 7 år må et barn se alle film i biografen sammen med en voksen. Medierådet råder til, at børn under 4 år ikke går i biografen, heller ikke til film for alle.', 'Mangler en dansk mærkning, viser skærmtjek nabolandenes mærkning og skriver det.'], kilder:[['Medierådet: Aldersmærker', 'https://cdn.medieraadet.dk/medieraadet/Media/639014799846835709/tekst-om-aldersmaerker-til-biografens-hjemmeside.pdf']] },
      { h:'Spil', p:['Spil mærkes med PEGI 3, 7, 12, 16 eller 18. Mærket handler om indholdet, ikke om hvor svært spillet er.', 'Ved siden af alderen viser PEGI små ikoner for fx vold, frygt, sprog, gambling og køb i spillet.', 'Køb i spillet hæver ikke alderen, men står som en advarsel. Står der også tilfældige genstande, kan man købe noget, hvor man ikke ved, hvad man får.'], kilder:[['PEGI: Aldersmærker', 'https://pegi.info/page/pegi-age-ratings']] },
      { h:'Apps og sociale medier', p:['App Store sætter en alder ud fra udviklerens egne svar om indholdet. Det er ikke en uafhængig vurdering.', 'Sociale medier som TikTok, Snapchat og Instagram kræver i deres egne vilkår, at man er mindst 13 år. Det gælder, selvom App Store skriver en lavere alder.', 'Børns Vilkår siger, at børn under 13 år ikke bør være på sociale medier.'], kilder:[['Børns Vilkår om skærmbrug', 'https://bornsvilkar.dk/nyheder/boerns-vilkaar-her-er-vores-anbefalinger-til-boern-og-unges-skaermbrug']] },
    ] },
  { k:'online', t:'Spil og chat med andre', kort:'Fremmede, køb og gode aftaler, når barnet spiller online', ikon:'@',
    afsnit:[
      { h:'Hvem spiller barnet med?', p:['Lad barnet spille i lukkede grupper med familie og venner, så fremmede ikke kan skrive.', 'Kend dem, barnet spiller og chatter med, og spørg ind løbende. Det beskytter mod ubehagelige oplevelser og grooming.', 'Tal om tonen i spillet, og om nogen bliver holdt udenfor.'], kilder:[BV('6-9'), BV('9-12')] },
      { h:'Penge i spil', p:['Undgå spil med tilkøb til de yngste.', 'Inddrag større børn i beløbsgrænser for køb i spil og i aftaler om, hvor mange runder de må spille.', 'Sæt beløbsgrænse og godkendelse af køb på konsollen eller telefonen. Se guiderne herunder.'], kilder:[BV('3-6'), BV('9-12')] },
      { h:'Prøv det selv', p:['Prøv spillet selv først, gerne sammen med barnet, og tjek at det passer til alderen.', 'Aldersmærker er ikke altid lavet ud fra børns behov, så brug også din egen vurdering.'], kilder:[BV('9-12'), ['Medierådet: Børn gamer', 'https://cdn1.gopublic.dk/medieraadet/Media/639077052319448709/boerngamer_2026.pdf']] },
    ] },
  { k:'sociale-medier', t:'Sociale medier og alder', kort:'13 år, algoritmer, influencere og hvad børn møder', ikon:'#',
    afsnit:[
      { h:'Aldersgrænsen', p:['TikTok, Snapchat og Instagram kræver i deres egne vilkår, at man er mindst 13 år. Børns Vilkår siger, at børn under 13 år ikke bør være på sociale medier.', 'I virkeligheden har næsten alle børn en profil før de fylder 13: 94 % i Børns Vilkårs undersøgelse fra 2024, og knap halvdelen fik den før 10 år.'], kilder:[['Børns Vilkår: Børns liv med sociale medier (2024)', 'https://bornsvilkar.dk/wp-content/uploads/2024/05/Boern-og-unges-liv-paa-sociale-medier_enkeltsidet.pdf'], ['Børns Vilkår om skærmbrug', 'https://bornsvilkar.dk/nyheder/boerns-vilkaar-her-er-vores-anbefalinger-til-boern-og-unges-skaermbrug']] },
      { h:'15-årsgrænsen er kun et forslag', p:[...SMLOV.p, 'Indtil videre er det tjenesternes egne grænser, der gælder.'], kilder:SMLOV.kilder },
      { h:'Det møder børnene', p:['34 % af børn i 4. klasse og 62 % i 7. klasse har set noget, der gav dem bekymring eller ubehag. Mange fortæller det ikke til nogen.', 'Algoritmerne viser indhold, barnet ikke selv har søgt, og det kan være svært at stoppe.', 'Mange børn ser influencere og siger selv, at de let lader sig påvirke til at købe ting. 77 % af børnene på Snapchat har prøvet at chatte med chatbotten My AI.'], kilder:[['Børns Vilkår: Børns liv med sociale medier (2024)', 'https://bornsvilkar.dk/wp-content/uploads/2024/05/Boern-og-unges-liv-paa-sociale-medier_enkeltsidet.pdf']] },
      { h:'Det kan I gøre', p:['Sig til barnet, at det aldrig er dets skyld at se noget ubehageligt, og at det altid må fortælle det.', 'Vis barnet, hvordan man blokerer og anmelder, og brug appens egne filtre og indstillinger.', 'Tal om, hvad influencere tjener penge på, og forklar at My AI er en chatbot, ikke et menneske.', 'Aftal alder og regler med de andre forældre i klassen, så ingen står alene med et nej.'], kilder:[['Børns Vilkår: Børns liv med sociale medier (2024)', 'https://bornsvilkar.dk/wp-content/uploads/2024/05/Boern-og-unges-liv-paa-sociale-medier_enkeltsidet.pdf']] },
    ] },
  { k:'uhygge', t:'Når film og spil bliver for uhyggelige', kort:'Det gode gys, og hvad de mindste har svært ved', ikon:'☾',
    afsnit:[
      { h:'De mindste ser anderledes', p:['Børn på 3–5 år har svært ved at følge en hel film som en sammenhængende historie.', 'Hurtige klip, høj lyd og pludselige skift virker ekstra voldsomt. Ved et hurtigt zoom kan de yngste tro, at det før og efter er to forskellige ting.', 'Aldersmærket siger, om en film kan skræmme børn, ikke om den passer til netop dit barn.'], kilder:[['Medierådet: Det gode gys', 'https://cdn.medieraadet.dk/medieraadet/Media/638412513137704588/Det%20gode%20gys%20folder.pdf']] },
      { h:'Sådan hjælper du', p:['Se de skræmmende scener sammen, og tal om hvordan de er lavet.', 'Lad barnet se den gode slutning, gerne flere gange.', 'Se hellere filmen derhjemme, hvor I kan holde pause, skrue ned for lyden og snakke undervejs.', 'Lyt og vis forståelse. Medierådet skriver, at man hverken skal overdramatisere eller gøre angsten mindre, end den er.', 'Store, gode filmoplevelser, også lidt uhyggelige, er med til at udvide børns verden.'], kilder:[['Medierådet: Det gode gys', 'https://cdn.medieraadet.dk/medieraadet/Media/638412513137704588/Det%20gode%20gys%20folder.pdf']] },
      { h:'På skærmtjek', p:['Står der "Se sammen med" ved en titel for de mindste, er det fordi kilderne nævner uhygge eller vold, eller fordi et naboland mærker den højere end Danmark.'], kilder:[] },
    ] },
  { k:'de-mindste', t:'Skærm for de mindste', kort:'Gode vaner for børn på 2–4 år: kort tid, sammen og uden stress', ikon:'◔',
    afsnit:[
      { h:'Hvor meget?', p:['Børn under 2 år bør ikke bruge skærm uden en voksen, der er aktivt med.', 'Børn på 2–4 år bør højst bruge 1 time om dagen på skærm i fritiden. Mindre er bedre.', 'Børns Vilkår siger højst en halv time om dagen for 2-årige og højst 45 minutter for 3–6-årige.'], kilder:[SST, BV(2), BV('3-6')] },
      { h:'Sammen er bedst', p:['Vær med, når barnet bruger skærm, og tal om det, I ser.', 'Vælg gerne indhold, der får barnet til at danse, hoppe eller synge med.', 'Vælg indhold uden reklamer, tilkøb og tidspres, og slå autoplay fra, så det næste afsnit ikke bare starter.'], kilder:[SST, BV('3-6')] },
      { h:'Faste vaner', p:['Ingen skærm under måltider.', 'Brug ikke skærm til godnatlæsning. Lyset gør barnet mindre søvnigt. Læs en bog eller syng i stedet.', 'Børn gør, som de voksne gør. Læg også selv telefonen væk, når I er sammen.'], kilder:[SST] },
      { h:'Små børn ser anderledes', p:['Hurtige klip, høj lyd og pludselige skift kan virke voldsomt for de mindste. Står der "Se sammen med" på skærmtjek, er det derfor.'], kilder:[['Medierådet: Det gode gys', 'https://cdn.medieraadet.dk/medieraadet/Media/638412513137704588/Det%20gode%20gys%20folder.pdf']] },
    ] },
  { k:'soevn', t:'Skærm og søvn', kort:'Derfor skal skærmen ud af soveværelset, og sådan gør I', ikon:'☽',
    afsnit:[
      { h:'Det siger Sundhedsstyrelsen', p:['Ingen skærm op til sovetid. Lyset fra skærmen gør det sværere at blive søvnig.', 'Brug et almindeligt vækkeur i stedet for telefonen, så telefonen kan blive uden for soveværelset.', 'For de 5–17-årige: lav en rutine før sengetid uden skærm, fx at pakke skoletasken eller læse.'], kilder:[SST, SST2] },
      { h:'Spil og beskeder om aftenen', p:['Mange spil og apps er lavet til, at man bliver ved. Aftal på forhånd, hvornår spillet slutter, fx efter en bestemt runde.', 'Brug telefonens eller konsollens skærmtid til at lukke apps en time før sengetid.', 'Aftal, hvor sent man skriver beskeder, gerne sammen med de andre forældre i klassen.'], kilder:[SST, BV('9-12'), ['Medierådet m.fl.: Der er så meget forældre ikke forstår (2025)', 'https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf']] },
    ] },
  { k:'aftaler', t:'Aftaler og regler i familien', kort:'Lav aftaler sammen med barnet, og med de andre forældre', ikon:'✎',
    afsnit:[
      { h:'Lav aftalerne sammen', p:['Tal jævnligt om, hvad familien forventer af skærmbrug, og lav aftaler, som alle kan følge, også de voksne.', 'Børns Vilkår siger, at det handler mere om, hvad barnet laver på skærmen, end om hvor længe. Er det socialt eller alene? Får barnet sin søvn?', 'Faste skærmfri tider hjælper, fx ved måltider og før sengetid.'], kilder:[SST, ['Børns Vilkår: Råd om skærmbrug for 0–18 år', 'https://bornsvilkar.dk/nyheder/boerns-vilkaar-her-er-vores-anbefalinger-til-boern-og-unges-skaermbrug']] },
      { h:'Sammen med de andre forældre', p:['Det er lettere at holde en aftale, når vennerne har den samme. Tal om telefoner og skærm i klassens forældregruppe.', 'Trivselskommissionen foreslår forældreaftaler i klassen og aftaler om skærm i hjemmet.'], kilder:[['Medierådet m.fl.: Der er så meget forældre ikke forstår (2025)', 'https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf'], ['Regeringen: Trivselskommissionen kort fortalt (2025)', 'https://regeringen.dk/media/13642/250224-kort-om-trivselskommissionens-afrapportering.pdf']] },
      { h:'Gode spørgsmål til aftalen', p:['Hvornår og hvor må skærmen bruges? Hvad sker der, når tiden er gået?', 'Hvilke spil og apps er ok, og hvem må barnet spille og skrive med?', 'Må barnet købe noget? Aftal et beløb, eller sæt en grænse for køb.', 'Hvad gør barnet, hvis det ser noget ubehageligt? Svaret skal altid være: kom til en voksen.'], kilder:[['Medierådet m.fl.: Der er så meget forældre ikke forstår (2025)', 'https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf'], BV('6-9')] },
    ] },
  { k:'foerste-telefon', t:'Barnets første telefon', kort:'Hvornår, hvilken slags, og hvad I skal aftale først', ikon:'<svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="1" width="10" height="16" rx="2.5"/><path d="M7 13.5h2"/></svg>',
    afsnit:[
      { h:'Hvornår?', p:['Trivselskommissionen og regeringen siger, at børn først bør få en smartphone, når de er fyldt 13 år. Målet er, at det bliver normalt at vente.', 'I virkeligheden får danske børn deres første mobil, når de er godt 8 år i gennemsnit. Forældrene i samme undersøgelse synes selv, at 10 år ville være bedre.'], kilder:[['Regeringen: Trivselskommissionen kort fortalt (2025)', 'https://regeringen.dk/media/13642/250224-kort-om-trivselskommissionens-afrapportering.pdf'], ['Digitaliseringsministeriet: En tryg barndom i en digital virkelighed (2025)', 'https://www.digmin.dk/Media/638954161947353382/Publikation%20-%20En%20tryg%20barndom%20i%20en%20digital%20virkelighed.pdf'], ['YouSee/Wilke-undersøgelse (2025)', 'https://via.ritzau.dk/pressemeddelelse/14531004/for%C3%A6ldre-giver-deres-born-den-forste-mobiltelefon-to-ar-tidligere-end-de-faktis']] },
      { h:'Hvilken slags?', p:['Overvej, om barnet er klar til en telefon, og om en telefon uden internet er nok i starten.', 'Det er lettere at vente, når flere i klassen gør det. Tag snakken i forældregruppen.'], kilder:[['Medierådet m.fl.: Der er så meget forældre ikke forstår (2025)', 'https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf']] },
      { h:'Aftal det her fra start', p:['Barnet må altid komme til dig, hvis det oplever noget ubehageligt.', 'Skriv kun det, du også ville sige ansigt til ansigt.', 'Send aldrig billeder af dig selv til nogen, du ikke kender, og spørg før du deler billeder af andre.', 'Mød aldrig nogen fra nettet uden at fortælle det til en voksen først.'], kilder:[['Børns Vilkår: Gode mobilvaner', 'https://bornsvilkar.dk/?p=3738']] },
    ] },
  { k:'youtube', t:'YouTube og algoritmer', kort:'Derfor bliver barnet ved, og sådan styrer I det', ikon:'▶',
    afsnit:[
      { h:'Sådan virker det', p:['YouTube holder øje med, hvad barnet klikker på, søger efter og liker, og viser mere af det samme. Det meste, man ser, er noget YouTube har foreslået.', 'Videoerne under "Næste" starter af sig selv (autoplay). Det gør det svært at stoppe.', 'Man skal være 13 år for at have sin egen Google-konto. YouTube Kids er lavet til børn under 13 år. Der er stadig reklamer, men med strengere regler.'], kilder:[['Medierådet: Taler du med dit barn om YouTube?', 'https://cdn.medieraadet.dk/medieraadet/Media/638381577349146809/TALER%20DU%20MED%20DIT%20BARN%20OM%20YOUTUBE.pdf']] },
      { h:'Det kan I gøre', p:['Slå autoplay og notifikationer fra.', 'Spørg jævnligt, hvad barnet har set, og se en video sammen. Tal om, at ikke alt på YouTube er sandt.', 'Forklar, at youtubere kan få penge for at vise et produkt. Står der "betalt samarbejde" eller "annonce", er det reklame.', 'Begrænset tilstand kan hjælpe, men den kan ikke erstatte samtalen.', 'Vil barnet selv lægge videoer op, så sæt dem til "Privat" til at begynde med.', 'Ser barnet noget skræmmende, så lad være med at skælde ud. Find videoen sammen, og anmeld den evt.'], kilder:[['Medierådet: Taler du med dit barn om YouTube?', 'https://cdn.medieraadet.dk/medieraadet/Media/638381577349146809/TALER%20DU%20MED%20DIT%20BARN%20OM%20YOUTUBE.pdf'], ['Medierådet m.fl.: Der er så meget forældre ikke forstår (2025)', 'https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf']] },
    ] },
  { k:'koeb-i-spil', t:'Køb i spil og lootbokse', kort:'Mønter, skins og tilfældige pakker, og hvordan I sætter en grænse', ikon:'¤',
    afsnit:[
      { h:'Hvad er en lootboks?', p:['En lootboks er en pakke i et spil, som man køber uden at vide, hvad der er i. Forbrugerrådet Tænk og flere organisationer kalder det tæt på hasardspil.', 'Spillets egne mønter eller krystaller kan gøre det svært at se, hvad tingene koster i rigtige penge. Tidsbegrænsede tilbud presser på.', 'Står der "køb i spillet" eller "tilfældige genstande" ved PEGI-mærket, har spillet den slags køb.', 'Regeringen vil arbejde for et forbud mod visse typer lootbokse i EU.'], kilder:[['Forbrugerrådet Tænk: Børn skal ikke plyndres i computerspil', 'https://taenk.dk/forbrugerliv/familieliv/boern-skal-ikke-plyndres-i-computerspil'], ['Digitaliseringsministeriet: En tryg barndom i en digital virkelighed (2025)', 'https://www.digmin.dk/Media/638954161947353382/Publikation%20-%20En%20tryg%20barndom%20i%20en%20digital%20virkelighed.pdf']] },
      { h:'Det kan I gøre', p:['Sæt en grænse for køb, eller aftal et beløb med barnet.', 'Slå godkendelse af køb til på telefon, tablet og konsol. Se guiderne herunder.', 'Undgå spil med tilkøb til de yngste.', 'På tjekspillet.dk fra IT-Universitetet og Center for Ludomani kan du læse om konkrete spil.'], kilder:[['Medierådet m.fl.: Der er så meget forældre ikke forstår (2025)', 'https://cdn.medieraadet.dk/medieraadet/Media/639045811368970308/der-er-saa-meget_2025.pdf'], BV('3-6'), ['Tjek spillet', 'https://www.tjekspillet.dk/']] },
    ] },
  { k:'chatbots', t:'AI-chatbots og børn', kort:'Når børn spørger en chatbot om venner, familie og følelser', ikon:'✦',
    afsnit:[
      { h:'Det viser undersøgelsen', p:['Børns Vilkår spurgte knap 2.700 børn i 6. og 9. klasse i 2026. Næsten halvdelen af dem, der bruger AI-chatbots, har spurgt om noget personligt.', '11 % af børnene i 6. klasse har brugt en chatbot som en ven. Over hver fjerde synes, at chatbots giver troværdige råd om venskaber, familie og kærlighed.', 'Børns Vilkår mener, at aldersgrænsen på 15 år for visse sociale medier og spil også bør gælde AI-chatbots.'], kilder:[['Børns Vilkår: Mellem mig og chatbotten (2026)', 'https://via.ritzau.dk/pressemeddelelse/15215045/ny-rapport-ai-chatbots-er-blevet-en-mellemmand-i-born-og-unges-relationer']] },
      { h:'Det kan I tale om', p:['En chatbot er et program, ikke et menneske.', 'Svære samtaler og konflikter lærer man bedst med mennesker. Børns Vilkår siger det samme.', 'Mange apps har en indbygget chatbot, fx My AI i Snapchat. Spørg, om barnet bruger dem, og til hvad.', 'Barnet bestemmer selv, hvad det fortæller om sig selv på nettet. Tænk dig om, før du fx skriver dit fulde navn.'], kilder:[['Børns Vilkår: Gode mobilvaner', 'https://bornsvilkar.dk/?p=3738'], ['Børns Vilkår: Mellem mig og chatbotten (2026)', 'https://via.ritzau.dk/pressemeddelelse/15215045/ny-rapport-ai-chatbots-er-blevet-en-mellemmand-i-born-og-unges-relationer'], ['Børns Vilkår: Børns liv med sociale medier (2024)', 'https://bornsvilkar.dk/wp-content/uploads/2024/05/Boern-og-unges-liv-paa-sociale-medier_enkeltsidet.pdf']] },
    ] },
  { k:'mobning', t:'Når barnet bliver mobbet online', kort:'Tegn, hvad du kan gøre, og hvor I kan få hjælp', ikon:'♡',
    afsnit:[
      { h:'Lyt først', p:['Start samtalen og vis, at du er der. Lyt i stedet for at tro, at du har svaret.', 'Lad være med at dømme, når der er sket noget ubehageligt.', 'Tjek ikke barnets telefon uden lov. Børn oplever det som manglende tillid.'], kilder:[['Børns Vilkår: Digital mobning', 'https://bornsvilkar.dk/digital-mobning']] },
      { h:'Det kan I gøre', p:['Find sammen ud af, hvor man anmelder i appen, når barnet får en ny app, og tal om, hvornår man skal hente en voksen.', 'Inddrag skolen. Det er svært at stoppe digital mobning alene som forælder. Lad barnet være med til at bestemme, hvordan I kontakter skolen.', 'Har barnet oplevet noget ulovligt, så hjælp barnet med at sige fra og anmelde det.'], kilder:[['Børns Vilkår: Digital mobning', 'https://bornsvilkar.dk/digital-mobning']] },
      { h:'Her kan I få hjælp', p:['BørneTelefonen er døgnåben for børn og unge på 116 111.', 'Red Barnets SletDet hjælper med krænkende billeder og opslag på nettet.', 'Tager skolen det ikke alvorligt, kan I klage til Dansk Center for Undervisningsmiljø (DCUM).'], kilder:[['Børns Vilkår: BørneTelefonen', 'https://bornsvilkar.dk/?p=80317'], ['Red Barnet: SletDet', 'https://sletdet.redbarnet.dk/'], ['DCUM', 'https://dcum.dk/']] },
    ] },
];
// De nyeste artikler og temaerne på /guider/ ligger i guider.js.
const GUIDE = globalThis.GUIDER || { nye: [], temaer: [], top: () => [], forside: () => '', tegning: () => '', sogetitel: {}, aftale: '', AFTALE_HOS: [] }; // uden guider.js virker resten af appen stadig
VIDEN.push(...GUIDE.nye);
// Vidensider, der passer til en titel: sociale medier, online spil, uhygge for de mindste.
const AIBOT = /chatgpt|gemini|copilot|character\.ai|snapchat|my ai|replika|talkie/i;
const videnFor = it => {
  const ks = [it.sm && 'sociale-medier', AIBOT.test(it.t || '') && 'chatbots', (it.k === 'spil' || it.k === 'app') && (it.w || [])[4] >= 1 && 'online',
    (it.k === 'spil' || it.k === 'app') && (it.kb === true || (it.w || [])[3] >= 1) && 'koeb-i-spil',
    (it.k === 'kanal' || (it.pl || []).some(p => p.p === 'youtube') || /youtube/i.test(it.t || '')) && 'youtube',
    (it.k === 'film' || it.k === 'serie') && (it.w || [])[0] >= 1 && 'uhygge',
    (it.k === 'film' || it.k === 'serie' || it.k === 'app') && (maxAge(it) ?? 99) <= 4 && 'de-mindste'];
  return [...new Set(ks.filter(Boolean))].slice(0, 3).map(k => VIDEN.find(v => v.k === k)).filter(Boolean);
};
const TJEKKET = '14. dec. 2026';
// Kort tal til forsiden for den valgte alder (fra Sundhedsstyrelsen og Børns Vilkår ovenfor).
const tidFor = age => age <= 2 ? 'Højst en halv time om dagen, helst sammen med en voksen' : age <= 4 ? 'Højst 1 time om dagen (SST), helst under 45 minutter (Børns Vilkår)' : age <= 6 ? 'Højst 1–2 timer om dagen i fritiden (SST), helst under 45 minutter (Børns Vilkår)' : 'Højst 1–2 timer om dagen i fritiden ifølge Sundhedsstyrelsen';
// Boblen på titelsider for sociale medier.
const smlovNote = it => !it.sm ? '' : `<aside class="smlov" aria-label="${esc(SMLOV.t)}"><b><span aria-hidden="true">15</span>${esc(SMLOV.t)}</b><p>${esc(SMLOV.kort)} ${esc(smlovEgen(it))}</p><small><a href="/viden/sociale-medier/">Læs mere</a> · Kilde: <a href="${esc(SMLOV.kilder[0][1])}" target="_blank" rel="noopener">ministeriet</a> og <a href="${esc(SMLOV.kilder[1][1])}" target="_blank" rel="noopener">Ritzau</a> · Tjekket ${SMLOV.tjekket}</small></aside>`;
const videnCard = v => `<a class="gcard" href="/viden/${v.k}/"><span class="badge" aria-hidden="true">${v.ikon}</span><b>${esc(v.t)}</b><span>${esc(v.kort)}</span></a>`;
// Vidensider (etape 3): lettere at læse. Samme tekst fra kilderne, men som punkter i kort, tal fremhævet,
// afsnit med råd ("Det kan I gøre" o.l.) i grønt, og "På siden" øverst med genveje til afsnittene.
const GOER = /gøre|hjælper|aftal|tale om|spørgsmål|lyt først|sammen er bedst|faste vaner|få hjælp|prøv det selv/i;
const tal = x => esc(x).replace(/(\d+(?:[,.–-]\d+)?\s?(?:%|år|timer?|minutter|klasse|kr\.?)|\d+\s111|en halv time)/g, '<b>$1</b>');
const videnKort = v => v.afsnit.length < 2 ? '' : `<nav class="vkort" aria-label="På siden"><h2 class="display">På siden</h2><div class="vhop">${v.afsnit.map((a, i) => `<button type="button" class="chip" onclick="document.getElementById('va${i}').scrollIntoView({behavior:'smooth'})">${esc(a.h)}</button>`).join('')}</div></nav>`;
function videnView(key) {
  const one = VIDEN.find(v => v.k === key);
  if (!one) return guiderView();
  const tema = GUIDE.temaer.find(t => t[2].some(x => x[0] === key)), mere = VIDEN.filter(v => v !== one && tema?.[2].some(x => x[0] === v.k));
  app.innerHTML = `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="/#/guider" aria-label="Alle guider" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)">${backSvg}</a><h1 class="display" style="margin:0;font-size:28px">${esc(one.t)}</h1></header>
  <p class="muted" style="margin:6px 20px 0;font-size:14px;line-height:1.5">${esc(one.kort)}${/[.?]$/.test(one.kort) ? '' : '.'} Alt bygger på kilderne, der linkes til. Sidst tjekket ${one.tjekket || TJEKKET}.</p>
  ${videnKort(one) + one.afsnit.map((a, i) => { const g = GOER.test(a.h); return `<section class="sec vcard${g ? ' goer' : ''}" id="va${i}" style="scroll-margin-top:16px"><h2 class="display"><span aria-hidden="true">${g ? '✓' : i + 1}</span>${esc(a.h)}</h2><ul class="vlist">${a.p.map(x => `<li>${tal(x)}</li>`).join('')}</ul>${a.kilder.length ? `<p class="src" style="margin:12px 0 0">Kilde: ${a.kilder.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>` : ''}</section>`; }).join('')
      + (key === 'online' || key === 'koeb-i-spil' ? `<section class="sec"><div class="glist">${GUIDES.filter(g => ['switch', 'playstation', 'xbox', 'epic', 'koeb'].includes(g.k)).map(guideCard).join('')}</div></section>` : '')
      + (GUIDE.AFTALE_HOS.includes(key) ? GUIDE.aftale : '')
      + (mere.length ? `<section class="sec"><h2 class="display">Mere om ${esc(tema[0].toLowerCase())}</h2></section><div class="glist">${mere.map(videnCard).join('')}</div>` : '')
      + `<p style="margin:20px"><a class="flere" href="/#/guider">Se alle guider</a></p>`}`;
  document.title = `${GUIDE.sogetitel[one.k] || one.t} | skærmtjek`;
  window.scrollTo(0, 0);
}
// Guider (menupunkt): forældrenes spørgsmål samlet i temaer, opsætningsguiderne og linkene til Om.
const guideHvem = () => bothAge() || !hasAge() ? 0 : getAge();
function guiderView(hop) {
  const age = guideHvem(), find = k => VIDEN.find(v => v.k === k);
  app.innerHTML = `<header style="padding:22px 20px 0"><h1 class="display" style="margin:0;font-size:32px;line-height:1.05">Hvad er I i tvivl om?</h1><p class="muted" style="margin:8px 0 0;font-size:15px;line-height:1.5;max-width:560px">Korte svar til forældre fra bl.a. Sundhedsstyrelsen, Børns Vilkår og Medierådet. Der er link til kilden ved hvert svar.</p></header>
  <section aria-label="${age ? `Udvalgt til ${age} år` : 'Udvalgte guider'}"><p class="gtop-l">${age ? `Udvalgt til ${age} år` : 'Begynd her'}</p><div class="gtop">${GUIDE.top(age).map(find).map(v => `<a href="/viden/${v.k}/"><b class="display">${esc(v.t)}</b><span>${esc(v.kort)}</span>${GUIDE.tegning(v.k)}</a>`).join('')}</div></section>
  ${GUIDE.aftale}
  <div class="gtemaer">${GUIDE.temaer.map(([navn, farve, xs]) => `<section class="gtema ${farve}"><h2 class="display">${esc(navn)}</h2>${xs.map(([k, q]) => `<a href="/viden/${k}/">${esc(q)}<span aria-hidden="true">›</span></a>`).join('')}</section>`).join('')}<section class="gtema hvid" id="trygt"><h2 class="display">Sæt enheden trygt op</h2><p class="muted">Trin for trin efter producentens egen vejledning.</p>${GUIDES.map(g => `<a href="/#/guide/${g.k}">${esc(g.t)}<span aria-hidden="true">›</span></a>`).join('')}</section></div>
  <section class="sec gom"><h2 class="display">Om skærmtjek</h2><p><a href="/#/om">Hvem står bag</a><a href="/#/om/metode">Sådan vurderer vi</a><a href="/#/privatliv">Privatliv</a><a href="/#/tilgaengelighed">Tilgængelighed</a></p></section>`;
  document.title = 'Guider til forældre om børn og skærm | skærmtjek';
  if (hop) document.getElementById(hop)?.scrollIntoView(); else window.scrollTo(0, 0);
}
function guideView(key) {
  const one = GUIDES.find(g => g.k === key);
  if (!one) return guiderView('trygt');
  const list = one ? [one] : GUIDES;
  app.innerHTML = `<header style="padding:22px 20px 4px;display:flex;align-items:center;gap:12px"><a href="/#/guider/trygt" aria-label="Alle guider" class="back" style="position:static;box-shadow:0 1px 0 rgba(30,42,36,.08)${one ? '' : ';display:none'}">${backSvg}</a><h1 class="display" style="margin:0;font-size:28px">${one ? esc(one.t) : 'Sæt enheden trygt op'}</h1></header>
  <p class="muted" style="margin:6px 20px 0;font-size:14px;line-height:1.5">${one ? esc(one.kort) + '.' : 'Korte trin for de mest brugte enheder og tjenester.'} Trinnene bygger på producentens egen hjælpeside, som der linkes til.</p>
  ${one ? list.map(g => `<section class="sec"><ol class="steps">${g.trin.map((t, i) => `<li><span aria-hidden="true">${i + 1}</span><p>${esc(t)}</p></li>`).join('')}</ol>
    <p class="src" style="margin:12px 0 0">Kilde: <a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.kilde)}</a>${g.ekstra ? ` · <a href="${esc(g.ekstra.url)}" target="_blank" rel="noopener">${esc(g.ekstra.navn)}</a>` : ''}. Menuernes navne kan variere lidt efter version.</p></section>`).join('')
  : `<div class="glist">${GUIDES.map(guideCard).join('')}</div>`}`;
  document.title = `${one ? one.t : 'Sæt enheden trygt op'} – skærmtjek`;
  window.scrollTo(0, 0);
}
// Hvem står bag (vises i Om og Privatliv). Udfyldes med navn, når PO har bekræftet det.
const ANSVARLIG = { navn: 'Jacob Benedictus Jørgensen', mail: 'hej@skærmtjek.dk', href: 'hej@xn--skrmtjek-k0a.dk' };
const bag = () => `${ANSVARLIG.navn ? esc(ANSVARLIG.navn) + ', ' : ''}<a href="mailto:${ANSVARLIG.href}">${ANSVARLIG.mail}</a>`;
const page = (title, body) => { app.innerHTML = `<header style="padding:22px 20px 0"><h1 class="display" style="margin:0;font-size:32px">${title}</h1></header><section class="sec prose">${body}</section>`; window.scrollTo(0, 0); };
function about() {
  page('Om skærmtjek', `<p>En gratis guide til forældre om film, serier, apps, spil og YouTube-kanaler til børn. Ingen konto, ingen reklamer og ingen sporing.</p>
  <h2>Hvem står bag?</h2>
  <p>Skærmtjek er lavet af Jacob Benedictus Jørgensen, en forælder, der manglede ét samlet overblik over, hvad børn kan se, spille og hente.</p>
  <h2>Hvorfor?</h2>
  <p>Svarene findes allerede, men de er spredt ud over Medierådet, PEGI, App Store og streamingtjenesterne. Skærmtjek samler dem ét sted, så du hurtigt kan se, om noget passer til dit barns alder, og hvorfor.</p>
  <h2 id="metode">Sådan vurderer vi</h2>
  <p><b>1. Den officielle mærkning kommer altid først</b>, fra DR, Medierådet, PEGI og App Store. Den ændrer vi aldrig.</p>
  <p><b>2. Fakta</b> som beskrivelse, alder og hvor titlen findes, hentes automatisk fra DR, TMDB, JustWatch, App Store, PEGI og YouTube. Hvor film og serier kan ses, tjekkes hver dag. Resten opdateres hver måned, og nogle lister hver uge.</p>
  <p><b>3. Ovenpå skriver AI</b> korte tekster og vurderinger ud fra kilderne. Kilden står altid ved. Siger kilderne intet, står der "Ikke vurderet". Er en kilde ikke officiel, står det tydeligt.</p>
  <p><b>4. Sværhed på spil og apps</b> er vores egen vurdering af, om et lille barn kan være med. PEGI og App Stores mærker handler om indholdet, ikke om hvor svært noget er. Er et spil eller en app svær, viser vi den ikke på lister til børn under 7 år, men den kan stadig findes i søgningen.</p>
  <p>Vurderingerne er vejledende og kan indeholde fejl. De er ikke en officiel aldersmærkning. Du kender selv dit barn bedst.</p>
  <h2>Uafhængig</h2>
  <p>Ingen reklamer, ingen betaling fra udbydere, ingen affiliate-links og ingen sporing. Skærmtjek tjener ikke penge på, hvad du vælger.</p>
  <h2>Kontakt</h2>
  <p>Skriv til ${bag()}, eller brug "Meld en fejl" på hver titelside.</p>
  <p><a href="/#/privatliv">Privatlivspolitik og cookies</a> · <a href="/#/tilgaengelighed">Tilgængelighed</a> · <a href="/#/guider">Guider til forældre</a></p>
  <h2>Rettigheder og kilder</h2>
  <p class="muted">Beskrivelser og billeder fra DR tilhører DR. App-ikoner, skærmbilleder og beskrivelser fra App Store tilhører de enkelte udviklere. Apple og App Store er varemærker tilhørende Apple Inc. Streamingdata: JustWatch. Film- og seriedata: <a href="https://www.themoviedb.org/" target="_blank" rel="noopener">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB. <a href="https://www.themoviedb.org/" target="_blank" rel="noopener" style="display:inline-block;vertical-align:middle;margin-left:4px"><img src="/assets/tmdb.svg" alt="TMDB" width="40" height="40" style="display:block"></a> Skrifttyper: Inter og Bricolage Grotesque (SIL Open Font License). Opdateret ${fmtDate(DB.updated)}.</p>`);
}
function privacy() {
  page('Privatliv og cookies', `<p><b>Kort fortalt:</b> skærmtjek bruger ingen cookies, ingen sporing og ingen konti. Vi indsamler ikke oplysninger om dig.</p>
  <h2>Hvem er ansvarlig?</h2>
  <p>skaermtjek.dk drives af ${bag()}.</p>
  <h2>Hvad gemmes på din enhed?</h2>
  <p>Dine valg gemmes kun i browseren på din egen enhed (localStorage), så siden kan huske dem næste gang. De sendes ikke til os og kan ikke ses af andre:</p>
  <ul><li>Barnets alder (fx 3 år) og eventuelle søskendes alder (op til tre børn)</li><li>Jeres huskeliste med titler</li><li>Jeres streamingtjenester</li><li>Jeres skærmaftale, hvis I laver en: navne, alder, svar og underskrifter. Den forlader kun enheden, hvis I selv sender eller deler den, og I kan slette den på aftalens sidste side</li><li>Filtrene "Kun gratis" og "Apps uden køb"</li><li>Antal besøg og om du har lukket tippet om at gemme siden som app (så tippet kun vises én gang)</li></ul>
  <p>Siden gemmer også en kopi af sig selv i browseren, så den virker hurtigt og uden net. Det er ikke cookies, og det kræver ikke samtykke, fordi det kun bruges til at levere den tjeneste, du selv beder om. Du kan slette det hele ved at rydde browserdata for skaermtjek.dk.</p>
  <h2>Hvem ser, at du besøger siden?</h2>
  <p>Når du åbner siden, sender din browser din IP-adresse til de servere, der leverer indholdet. Det sker ved alle hjemmesider. Vi bruger ikke oplysningerne til noget:</p>
  <ul><li><b>Netlify</b> leverer selve siden (hosting). Netlify gemmer tekniske logfiler i kort tid af hensyn til drift og sikkerhed.</li><li><b>Supabase</b> leverer kataloget med titler og modtager de anonyme søgeord.</li><li><b>DR</b> og <b>Apple</b> leverer billeder og app-ikoner direkte fra deres egne servere.</li></ul>
  <h2>Søgninger uden resultat</h2>
  <p>Finder en søgning ingen titler, tæller vi søgeordet anonymt, så vi kan se, hvilke titler forældre savner. Vi gemmer kun ordet og hvor mange gange det er søgt i måneden. Vi gemmer ikke, hvem der søgte, IP-adresse eller tidspunkt, og der gemmes intet på din enhed. Søgeord, der ligner mailadresser, telefonnumre eller links, bliver ikke gemt. Tallene slettes efter 13 måneder.</p>
  <p>Netlify og Supabase behandler data på vores vegne. Data kan blive behandlet i USA, under EU's standardkontraktbestemmelser og EU-US Data Privacy Framework. Skrifttyperne ligger på vores egen server, så der sendes intet til Google.</p>
  <h2>Links til andre sider</h2>
  <p>Når du klikker videre til fx DR TV, App Store eller Netflix, gælder deres egne regler for privatliv og cookies.</p>
  <h2>Dine rettigheder</h2>
  <p>Du har ret til at spørge, om vi har oplysninger om dig, og få dem rettet eller slettet. Du kan klage til <a href="https://www.datatilsynet.dk/" target="_blank" rel="noopener">Datatilsynet</a>. Skriv til ${bag()}, hvis du har spørgsmål.</p>
  <p class="muted">Senest opdateret 1. januar 2027.</p>`);
  document.title = 'Privatliv og cookies – skærmtjek';
}
function a11y() {
  page('Tilgængelighed', `<p>Vi vil gerne have, at alle kan bruge skærmtjek. Siden er lavet med tydelig kontrast, kan bruges med tastatur og skærmlæser, og tekst kan forstørres.</p>
  <p>Vi tester løbende med automatiske værktøjer ud fra WCAG 2.1 niveau AA. Billeder fra DR og App Store har ikke altid en beskrivende tekst, og nogle udenlandske titler har kun engelske oplysninger.</p>
  <p>Oplever du problemer med at bruge siden, så skriv til ${bag()}.</p>
  <p class="muted">Senest opdateret 14. december 2026.</p>`);
  document.title = 'Tilgængelighed – skærmtjek';
}
let firstRoute = true;
// Den statiske side, browseren hentede: titelsidens egen <title> (den, Google ser) beholdes, og 404.html vises som "findes ikke".
const SIDE = { id: document.querySelector('#app>.seo[data-id]')?.dataset.id, title: document.title, ukendt: !!document.querySelector('#app>.seo[data-ukendt]') };
function ukendtView() {
  document.querySelectorAll('[data-nav]').forEach(n => n.removeAttribute('aria-current'));
  app.innerHTML = `<section class="sec"><h1 class="display" style="margin:24px 0 8px;font-size:28px">Siden findes ikke</h1><p>Adressen er forkert, eller siden er flyttet.</p><div class="glinks"><a href="/#/soeg">Søg efter en titel</a><a href="/">Gå til forsiden</a></div></section>`;
  document.title = 'Siden findes ikke – skærmtjek';
}
// Logo og "Udvalg": start forfra på forsiden (alder og Tilpas-valg bevares; delte links, Godt til-filter og søgning nulstilles).
function goHome(e) {
  if (e) e.preventDefault();
  if (location.pathname !== '/' || location.search) { location.href = '/#/'; return false; }
  if (SHARED) ownChoices(); GODT = '';
  if (location.hash && location.hash !== '#/') history.pushState(null, '', '/#/');
  route(); window.scrollTo(0, 0); document.getElementById('q')?.blur();
  return false;
}
window.goHome = goHome;
function route() {
  app.classList.remove('page-title'); document.title = HOME_TITLE;
  if (firstRoute) { firstRoute = false; const sp = new URLSearchParams(location.search); if (sp.has('alder') || /^\/liste\//.test(location.pathname)) { applyShared(sp); const lm = location.pathname.match(/^\/liste\/(\w+)\/(\d+)/); if (lm) { SHARED.alder = Math.min(MAX_AGE, Math.max(MIN_AGE, +lm[2])); GODT = POS[sp.get('godt')] ? sp.get('godt') : ''; if (!location.hash) return listView(lm[1]); } } }
  const lp = location.pathname.match(/^\/(film|serier|apps|spil)-til-(\d+)-aarige\/?$/);
  if (lp && !location.hash) { document.querySelectorAll('[data-nav]').forEach(n => n.removeAttribute('aria-current')); SIDE_AGE = Math.min(MAX_AGE, Math.max(MIN_AGE, +lp[2])); return listView(lp[1]); }
  const m = location.pathname.match(/^\/titel\/([^/]+)/);
  const mv = location.pathname.match(/^\/viden\/([^/]+)/);
  if ((mv || /^\/guider\/?$/.test(location.pathname)) && !location.hash) { document.querySelectorAll('[data-nav]').forEach(n => n.dataset.nav === 'guider' ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current')); return mv ? videnView(mv[1]) : guiderView(); }
  if (m && !location.hash) { document.querySelectorAll('[data-nav]').forEach(n => n.removeAttribute('aria-current')); return titleView(decodeURIComponent(m[1])); }
  if (SIDE.ukendt && !location.hash) return ukendtView();
  const [h0, qs] = location.hash.slice(1).split('?'); const h = h0 || '/'; const [, a, b] = h.split('/');
  const g = new URLSearchParams(qs || '').get('godt'); GODT = POS[g] ? g : '';
  document.querySelectorAll('[data-nav]').forEach(n => n.removeAttribute('aria-current'));
  const cur = a === 'soeg' ? 'soeg' : a === 'om' || a === 'privatliv' || a === 'tilgaengelighed' ? '' : a === 'guider' || a === 'guide' || a === 'viden' ? 'guider' : a === 'huskeliste' ? 'husk' : 'home'; document.querySelector(`[data-nav="${cur}"]`)?.setAttribute('aria-current', 'page');
  if (a === 't') titleView(b); else if (a === 'liste') listView(b); else if (a === 'soeg') searchView(decodeURIComponent(b || '')); else if (a === 'om') { about(); if (b === 'metode') document.getElementById('metode')?.scrollIntoView(); } else if (a === 'privatliv') privacy(); else if (a === 'huskeliste') huskView(); else if (a === 'tjeneste') tjenesteView(b); else if (a === 'tilgaengelighed') a11y(); else if (a === 'guide') guideView(b); else if (a === 'viden') videnView(b); else if (a === 'guider') guiderView(b); else home();
}
// Tip: gem siden som app (PO 15/12). Kun på mobil, fra andet besøg, ikke når den allerede kører som app, og aldrig igen efter luk.
let installEv = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
function appTip() {
  try {
    if (!sessionStorage.getItem('talt')) { sessionStorage.setItem('talt', '1'); localStorage.setItem('besoeg', String((+localStorage.getItem('besoeg') || 0) + 1)); }
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    // Styresystemet afgør det: en pc med trykskærm ligner ellers en telefon (PO 29/12).
    const mobil = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (standalone || !mobil || localStorage.getItem('apptip') || (+localStorage.getItem('besoeg') || 0) < 2) return;
  } catch { return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const share = '<svg aria-label="Del" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>';
  const how = ios ? `Tryk på ${share} Del og vælg <b>Føj til hjemmeskærm</b>.` : `Åbn menuen <b>⋮</b> i browseren og vælg <b>Føj til startskærm</b> eller <b>Installer app</b>.`;
  const d = document.createElement('div'); d.className = 'apptip'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Tip');
  d.innerHTML = `<div style="flex:1"><b style="display:block;margin-bottom:2px">Gem skærmtjek som app</b><span>${how}</span>${!ios && installEv ? '<button type="button" class="chip" data-install style="height:34px;margin-top:8px;background:var(--ink);color:#fff;border-color:var(--ink)">Installer</button>' : ''}</div><button type="button" class="sheetx" aria-label="Luk tip" style="position:static;flex:0 0 auto;width:36px;height:36px"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  const luk = () => { try { localStorage.setItem('apptip', '1'); } catch {} d.remove(); };
  d.querySelector('.sheetx').onclick = luk;
  const ib = d.querySelector('[data-install]'); if (ib) ib.onclick = async () => { installEv.prompt(); await installEv.userChoice.catch(() => {}); luk(); };
  setTimeout(() => document.body.append(d), 1500);
}
appTip();
// Pc: når man ruller, får topmenuen en rolig bund, så den ikke dækker halvt over "Se alle" (se .rullet i index.html).
const rullet = () => document.documentElement.classList.toggle('rullet', scrollY > 12);
addEventListener('scroll', rullet, { passive: true }); rullet();
const getJSON = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
// Statisk titelside (/titel/<navn>/): hent titlens detaljer samtidig med kataloget, så siden vises på én gang.
const FORUD = {};
{ const id = document.querySelector('#app>.seo[data-id]')?.dataset.id; if (id) FORUD[id[0]] = getJSON(`${STORE}detaljer/${id[0]}.json`).catch(() => null); }
getJSON(DATA_URL).catch(() => getJSON(FULL_URL)).then(d => { DB = d; DB.items.forEach(it => { mergeW(it); ibW(it); }); setKortNavne(DB.items); DB.alle = DB.items; DB.items = DB.alle.filter(it => !it.ks); route(); window.addEventListener('hashchange', route); })
  .catch(() => { app.innerHTML = '<p class="empty">Kunne ikke hente data. Prøv igen om lidt.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
