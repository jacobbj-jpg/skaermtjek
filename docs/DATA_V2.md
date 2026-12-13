# Data v2 – overdragelse (13. december 2026)

Den gamle side er lukket med en "under ombygning"-side. Den nye datamodel bygges i Supabase-skemaet `v2`.
Princip: fakta kommer fra navngivne kilder, aldrig fra AI. Hver faktum har kilde og dato.

## Status

| Del | Status |
| --- | --- |
| Gammel side | Arkiveret: GitHub-grenen `arkiv-gammel-side-2026-12-13`, Supabase-skemaet `archive`, Dropbox `Claude/Skærm Børn (skaermtjek.dk)/Arkiv gammel side` |
| Forside | "Under ombygning" på `main` (index.html og vurdering.html), `noindex` |
| v2-tabeller | Oprettet i skemaet `v2`, ikke eksponeret i API'et |
| DR-katalog | 317 titler hentet fra DR's API med DR's beskrivelse og aldersmærkning |
| Månedlig DR-kørsel | pg_cron-job `v2-dr-catalog-monthly`, den 1. kl. 03:17 UTC |
| TMDB-berigelse | Funktionen er klar; pg_cron-job `v2-tmdb-enrich-daily` kl. 04:23 UTC. Venter på hemmeligheden `TMDB_API_KEY` |

Koden til de to kørsler ligger som Supabase Edge Functions: `dr-catalog-sync` og `tmdb-enrich`.

## Tabeller i `v2`

- `titles` – én række per titel: type, dansk titel, `min_age` + kilde, beskrivelse + kilde, TMDB-id, status (`kandidat`, `godkendt`, `skjult`).
- `title_aliases` – andre navne (originaltitel, engelsk titel). Bruges til søgning og dubletkontrol.
- `platform_items` – hvad der ligger på hver tjeneste, med `first_seen`, `last_seen`, `active`.
- `facts` – hvert faktum med kilde, URL og hentetidspunkt.
- `sync_runs` – log over hver kørsel (antal set, nye, forsvundne, status).
- `search_misses` – søgninger uden resultat (til senere).
- `platforms` – koder for tjenesterne.

## Kilder

- **DR**: `https://api.drtv-platform.dr.dk/api/page?path=/ramasjang_a-aa` giver bogstavlisterne; `/api/lists/{id}?page_size=200` giver titlerne. Felterne `shortDescription` og `customFields.ClassificationRating` (fx `MRAM-ALL`, `MRAM-07`) bruges. Siden viser kun 24 titler per bogstav, API'et giver alle.
- **TMDB**: søgning på dansk titel. Kun ét eksakt navnematch kobles automatisk (`tmdb_match = 'auto'`). Ellers gemmes kandidater i `facts` (`tmdb_kandidater`) til godkendelse. Streamingdata for Danmark kommer fra JustWatch via TMDB og skal krediteres "JustWatch" på sitet. TMDB er gratis uden kommercielt formål og skal krediteres.

## Sikkerhedstjek i DR-kørslen

Kørslen stopper uden ændringer, hvis den finder under 200 titler, eller hvis over 20 % af sidste måneds titler er forsvundet. Status ses i `v2.sync_runs`.

## Næste skridt

1. Opret en gratis TMDB-konto og API-nøgle, og gem den som Supabase-hemmelighed `TMDB_API_KEY` (Edge Functions → Secrets).
2. Kør `tmdb-enrich` og gennemgå kandidaterne.
3. Lav en facitliste på 50 håndtjekkede titler til månedlig kvalitetsmåling.

Nyttige forespørgsler:

```sql
select * from v2.sync_runs order by id desc limit 10;
select title_da, min_age, age_source, tmdb_match from v2.titles order by title_da;
```
