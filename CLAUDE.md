# SkærmTjek

Dansk forældreguide (skaermtjek.dk) til film, serier, apps, spil og YouTube: alder, indhold og hvor titlen findes.
Ejeren er ikke udvikler. Forklar kort og på dansk, hvad du gør, og vis, at det virker.

## Regler (vigtigst først)

1. **Fakta kommer fra navngivne kilder, aldrig fra AI.** Det gælder titel, år, alder, tjeneste, pris, køb, varighed, medvirkende og niveauer for uhygge, vold og sprog. Hvert faktum har kilde og dato (`v2.facts`). AI må kun omskrive titlens egen gemte kildetekst til korte beskrivelser og foreslå spørgsmål til "Snak om det". Teksten skrives på forhånd, tjekkes mod kilden og mærkes "AI, ud fra kilden" med link. Mangler en kilde, står der "Ikke vurderet" (ejeren 31/12-2026: hellere undlade end gætte).
2. **Netlify bygger kun produktion, når commit-beskeden indeholder `[udgiv]`** (eller "Månedlig genopbygning"). Netlify Free giver 300 credits/md, og hver udgivelse koster 15. Skriv ALDRIG `[udgiv]` i en commit, medmindre ejeren beder om det. Normalt går ændringer live ved den ugentlige udgivelse mandag. Se `scripts/netlify-ignore.sh`.
3. **Tæl service workerens version op** (`CACHE` i `beta/sw.js`, fx `skaermtjek-beta-v67` til `v68`), når `beta/app.js`, `beta/index.html` eller andre filer i appens shell ændres. Ellers ser brugerne den gamle udgave.
4. **Intet deployes til Supabase, før det ligger i en commit.** Edge functions ligger i `supabase/functions/<navn>/index.ts`. Databaseændringer skal fremover ligge som migrationer i `supabase/migrations/`.
5. **Større ændringer laves som pull request.** Netlify bygger en gratis forhåndsvisning af hver PR. Kør `/code-review`, før der merges. Små tekstrettelser må gå direkte på `main`.
6. **Rør ikke `saxo-bro` og `stemning*`.** De deler Supabase-projekt med SkærmTjek, men er et andet projekt, som skal flyttes ud.

## Arkitektur

```
Kilder (DR, TMDB/JustWatch, App Store, PEGI, IGDB, YouTube, Wikipedia)
  -> Supabase Edge Functions (pg_cron, dagligt/ugentligt/månedligt)
  -> skemaet v2 (titles, title_aliases, platform_items, facts, sync_runs, search_misses, facitliste)
  -> export-site (hver dag 06:13 UTC) -> Storage: site/katalog.json
  -> beta/app.js (web-appen) + scripts/build-titles.mjs (statiske titelsider ved Netlify-build)
```

- **Supabase-projekt:** `numlafmwxgffshqcjxuc`. Cron-jobbene (`select * from cron.job`) kalder funktionerne med anon-nøglen fra Vault (`skaermtjek_anon_key`).
- **Netlify:** mappen `beta/` udgives som sidens rod (`publish = "beta"`), så `beta/app.js` ligger på `skaermtjek.dk/app.js`. Gamle `/beta/...`-adresser sendes videre med 301, og `beta/beta/sw.js` afmelder gamle service workers (se `netlify.toml`). skærmtjek.dk (med æ) sendes videre til skaermtjek.dk. Ukendte adresser giver 404 med `beta/404.html` (bygges af `build-titles.mjs`), som indlæser appen, så nye titler virker før næste udgivelse.
- **Web-app:** `beta/index.html`, `beta/app.js` (én stor fil, ca. 120 KB), `beta/sw.js`, `beta/fonts/`.
- **GitHub Actions:**
  - `ugentlig-udgivelse.yml`: mandag 08:00 UTC, tom commit med `[udgiv]`.
  - `maanedlig-genopbygning.yml`: den 10. kl. 08:00 UTC.
  - `drift-vagt.yml`: mandag, den 2.-7. og den 11. Tjekker siden, katalog.json, Supabases kørsler (edge function `drift-status`, læser `v2.sync_runs` og `cron.job_run_details`) og antal Netlify-udgivelser i måneden. Opretter et issue (mail til ejeren) ved fejl. Nye månedlige jobs skal tilføjes i `MAANEDLIGE` i `supabase/functions/drift-status/index.ts`.
  - `check-guides.yml`: den 11. Tjekker links i opsætningsguiderne (`GUIDES` i `beta/app.js`).
- **Hvor titler kan ses:** `v2-streaming` tjekker alle TMDB-koblede film og serier hver dag og fjerner tjenester, de har forladt (regler og test: `regler.ts`, `tests/streaming.test.mjs`). `dr-catalog-sync` gør det samme for DR. Leje hos Viaplay, Amazon og Apple må ikke vises som abonnement.
- **Sværhedsgrad:** `beta/svaerhed.js` er Skærmtjeks egen vurdering af spil og apps til små børn (let, med hjælp, svært) med grund og kilde. Svære titler er ikke på lister under 7 år. Røgtesten nævner nye titler, der mangler en vurdering.
- **YouTube-kanaler:** `beta/kanaler.js` giver hver kanal en øvre alder med grund og kilde. Under 4 kanaler til alderen: hylden skjules. Røgtesten nævner nye kanaler, der mangler en linje.
- **Skærmaftalen:** `beta/skaermaftale/` er en selvstændig side (ikke en del af `app.js`). Svar, navne og underskrifter ligger kun i browserens localStorage, og delebilledet må aldrig få navne eller svar med. Skriv aldrig "jeg" i aftalen, og hold udskriften på ét ark: `tilpas()` måler skriften ned til 250 mm.
- **PEGI og App Store:** spil med begge mærker og en konsol- eller pc-udgave får PEGI som alder (`a`) og App Stores alder i `aa` (export-site v30). Siden viser begge. Siger appens navn og App Stores målalder noget forskelligt, holdes den ude af listerne (`uenigAlder` i `beta/app.js`).
- **Sikkerhedsstop:** DR-kørslen stopper ved under 200 titler eller over 20 % tab. Eksporten skriver ikke ved under 200 titler. Bevar disse stop.

## Nye titler og kvalitet

Mål, ugentlig og månedlig gennemgang og regler for nye titler står i `docs/REDAKTION.md`. Forespørgslerne ligger i `supabase/tjek/gennemgang.sql`. Kvalitet går forud for antal.

## Sådan tester og udgiver du

- Lokalt: kør en statisk server på mappen beta, fx `npx serve -s beta`, og gå til `/`.
- Titelsider, lister pr. alder (`/film-til-5-aarige/` osv.) og sitemap: `node scripts/build-titles.mjs` (henter katalog.json; kan det ikke hentes, stopper buildet, og Netlify beholder den forrige udgave). Listerne bruger appens egne aldersregler fra `beta/app.js`.
- Guide-links: `node scripts/check-guides.mjs`.
- Datakvalitet: `select * from v2.sync_runs order by id desc limit 10;` og facitlisten i `v2.facitliste`.
- Udgivelse: vent til mandag, eller commit med `[udgiv]` hvis ejeren beder om det.

## Kendte huller (dec 2026)

- Ingen automatiske tests. Næste skridt er en røgtest i Actions (katalog.json har over 200 titler, 10 kendte titelsider loader) og facitlisten som ugentlig test.
- Funktionerne `tmdb-enrich`, `v2-felter`, `v2-proeve-felter` og `ai-rate` findes kun i Supabase og skal hentes ind i `supabase/functions/`.
- Der er ingen `supabase/migrations/` endnu. Skemaet findes kun i Supabase.
- `beta/app.js` bør deles op i moduler (data, forside, titelside, filtre). Hold nye filer under ca. 500 linjer.
- `docs/DATA_V2.md` er delvist forældet. TMDB-nøglen er for eksempel sat op nu.
- Supabases sikkerhedsrådgiver: viewet `public.pending_enrichment` kører som SECURITY DEFINER, og 10 funktioner mangler fast `search_path`.

## Second brain

Dette projekt er en del af Jacobs second brain i Dropbox: `/Claude/Second brain/` (regler i `LÆSMIG.md`). Projektets mappe: `/Claude/Second brain/Skærmtjek/`.

- Ved start af en ny opgave: tjek `Skærmtjek/indbakke/` og håndtér beskeder (flyt dem bagefter til `indbakke/behandlet/` med en linje om, hvad der blev gjort).
- Efter større ændringer eller beslutninger: opdatér `Skærmtjek/status.md` (hvad kører, næste skridt, åbne punkter).
- Når vi lærer noget nyt (en fejl, en god løsning, noget der tog lang tid): tilføj en dateret linje øverst i `Skærmtjek/erfaringer.md`.
- Skal et andet projekt vide noget: læg en fil i dets indbakke, navn `ÅÅÅÅ-MM-DD-fra-skaermtjek-<emne>.md`.
- Ingen nøgler, adgangskoder eller koder i filerne. Kort og på dansk.
- Har sessionen ikke adgang til Dropbox: skriv i svaret, hvad der skulle have stået, så den månedlige gennemgang i "AI Udvikling (Jacob)" kan tage det med.
