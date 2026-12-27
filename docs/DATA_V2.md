# Data v2 (opdateret 15. december 2026)

SkærmTjeks data ligger i Supabase-skemaet `v2` (projekt `numlafmwxgffshqcjxuc`).
Princip: fakta kommer fra navngivne kilder, aldrig fra AI. Hvert faktum har kilde, URL og dato i `v2.facts`.

## Sådan hænger det sammen

```
Kilder (DR, TMDB/JustWatch, App Store, PEGI, IGDB, Steam, YouTube, Wikipedia, tjenesternes vilkår)
  -> Edge functions (pg_cron, se supabase/cron.sql)
  -> skemaet v2
  -> v2.qa_run() sætter status (godkendt/kandidat) den 10.
  -> export-site (hver dag 06:13 UTC) -> Storage: site/katalog.json
  -> beta/app.js og de statiske titelsider (scripts/build-titles.mjs ved Netlify-build)
```

Kun titler med `status = 'godkendt'` og en aktiv tjeneste (eller `kun_soegning`) kommer med i katalog.json.

## Status

| Del | Status |
| --- | --- |
| Titler | 1073 i katalog.json. I `v2.titles`: 497 serier, 299 film, 131 apps, 87 YouTube-kanaler, 59 spil godkendt; 95 kandidater; 28 skjulte |
| Den gamle side | Lukket. Arkiv: GitHub-grenen `arkiv-gammel-side-2026-12-13`, skemaet `archive` og tabellerne i `public` (`ratings`, `articles`, `parent_submissions`, `reports`), som den nye app ikke bruger |
| Skema i repoet | `supabase/migrations/` (baseline af `v2` fra 15/12). Supabases egen migrationshistorik er ufuldstændig, se baseline-filen |
| Edge functions i repoet | Alle 15 i `supabase/functions/` |
| Cron-jobs | `supabase/cron.sql` (22 jobs; `v2-ai-rate-monthly` er slået fra) |
| Kvalitet | `v2.qa_run()` (den 10.), `v2.facitliste` (50 håndtjekkede titler, også i `tests/facitliste.json`), `v2.qa_smaa()` (eftersyn af titler til 2-6-årige), `v2.daekning()` (must-have-listen) |
| Overvågning | GitHub Actions: Drift-vagt, Facitliste (mandag), Røgtest (hver PR), guide-links (den 11.) |

## Tabeller i `v2`

- `titles`: én række pr. titel. Type (`film`, `serie`, `spil`, `app`, `platform`, `kanal`), dansk titel, `min_age` + kilde, beskrivelse + kilde, TMDB-, IGDB-, App Store- og YouTube-id, status og QA-fejl (`qa_fejl`).
- `title_aliases`: andre navne til søgning og dubletkontrol.
- `platform_items`: hvad der ligger på hver tjeneste, med `first_seen`, `last_seen` og `active`. TMDB-koblede tjenester har `external_id` som `tmdb:<type>:<id>`.
- `platforms`: koder for tjenesterne (21 stk., fx `drtv`, `netflix`, `appstore`, `youtube`).
- `facts`: hvert faktum med kilde, URL og hentetidspunkt. Vigtige felter: `beskrivelse`, `billede`, `tmdb_detaljer`, `streaming_dk`, `varighed`, `dk_alder`, `pegi`, `app_fakta`, `privatliv`, `youtube_kanal`, `indhold_berigelse` (Wikipedia, ikke officiel), `kun_soegning`.
- `ai_ratings`: opmærksomhedspunkter (uhygge, vold, sprog, køb/reklamer, kontakt med fremmede) og "godt til"-mærker. Skrives med `v2.r2_set` og `v2.godt_saet`, som kræver en kilde i hver begrundelse. Bygger kun på hentede fakta.
- `enrichment`: tekster til titelsiden (handling, temaer, praktisk), adskilt fra stamdata. Skrives med `v2.e2_saet`.
- `facitliste`: forventede værdier for de håndtjekkede titler. `v2.facit_afvigelser()` viser forskelle.
- `daekningsliste`: must-have-titler blandt danske børn (235). `v2.daekning()` viser, hvilke der mangler.
- `wiki_handling`: handlingsresuméer fra Wikipedia til berigelse.
- `sync_runs`: log over hver kørsel (`ok`, `advarsel`, `delvis`, `stoppet`, `fejl`).
- `search_misses`: søgninger uden resultat.
- `*_backup_2026_12_14`: sikkerhedskopier fra før r2-vurderingerne.

Kun `service_role` (edge functions) har adgang til `v2`. Skemaet er ikke åbent i API'et.

## Kilder og funktioner

| Kilde | Funktion | Hvad |
| --- | --- | --- |
| DR | `dr-catalog-sync`, `v2-dr-afsnit` | Katalog, beskrivelse, aldersmærkning (`MRAM-ALL`, `MRAM-07`), univers, DR's aktuelle lister, afsnitstekster |
| TMDB / JustWatch | `tmdb-enrich`, `v2-tmdb-discover`, `v2-tmdb-certs`, `v2-felter` | Kobling, år, genrer, stemmer, danske og nordiske mærkninger, streamingtjenester i DK, varighed, originalsprog |
| App Store | `appstore-sync` | Apps og mobilspil: aldersgrænse, målalder, køb i appen, privatliv, udgiver |
| PEGI, IGDB, Steam | `v2-pegi`, `v2-igdb-tekst`, `v2-billeder` | Spil: alder og indholdsbeskrivelser, beskrivelser, billeder |
| YouTube Data API | `v2-youtube` | Kanaler: lavet til børn, #reklame, seneste videoer |
| Wikipedia | `v2-wiki` | Handlingsresuméer (vises som ikke officielle) |
| JustWatch via TMDB | `v2-streaming` | Dagligt: hvor film og serier kan ses i DK, nye og forladte tjenester, leje/køb |
| Alle | `export-site` | Skriver katalog.json |

`ai-rate` (Anthropic API) og `v2-proeve-felter` (prøve, læser kun) ligger i repoet, men bruges ikke i den løbende drift.

Streamingdata kommer fra JustWatch via TMDB og skal krediteres JustWatch og TMDB på sitet.

## Sikkerhedsstop

- DR-kørslen stopper uden ændringer ved under 200 titler, eller hvis over 20 % af sidste måneds titler er forsvundet.
- export-site skriver ikke, hvis der er under 200 titler.
- v2-streaming skriver intet, hvis over 10 % af opslagene fejler, eller over 20 % af titlerne pludselig mangler danske data. Mister én tjeneste over 30 % (mindst 10 titler), fjernes intet fra den, og drift-vagten sender mail.
- Drift-vagten opretter et issue, hvis siden er nede, kataloget er over 8 dage gammelt eller har under 800 titler.

## Regler for ændringer

1. Ret først i repoet (PR), og deploy derefter. Intet deployes til Supabase, før det ligger i en commit.
2. Databaseændringer laves som en ny fil i `supabase/migrations/`.
3. Rør ikke `saxo-bro` og `stemning*`. De deler Supabase-projekt, men er et andet projekt.

## Nyttige forespørgsler

```sql
select * from v2.sync_runs order by id desc limit 10;
select * from v2.facit_afvigelser();
select * from v2.qa_smaa() where skal_ses_efter;
select * from v2.daekning() where title_id is null;
select title_da, kind, qa_fejl from v2.titles where status = 'kandidat' order by title_da;
select jobname, schedule, active from cron.job order by jobname;
```
