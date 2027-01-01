# Sådan holder vi udvalget aktuelt og troværdigt

Besluttet 29. december 2026. Ejeren har overladt valget af strategi til Claude: siden skal være aktuel, have relevante titler og volumen, uden at miste troværdighed.

## Mål

1. **Det, børn taler om lige nu,** er på siden inden for en uge.
2. **Andre nye, kendte titler** er med inden for en måned.
3. **Titler, der allerede vises,** tjekkes løbende. En alder eller sværhedsgrad, der ser forkert ud, rettes samme uge.

**Kvalitet går forud for antal.** En titel uden sikker alder eller kilde bliver i køen. Udvalget må gerne vokse (ejeren, 29. december 2026). Målene i katalogplanen, fx 150 spil og 600 serier, er mindstemål og ikke et loft.

## Hver uge (fredag)

Ændringer i data er på siden, når kataloget eksporteres. Titelsiderne til Google følger med mandagens faste udgivelse. Brug aldrig `[udgiv]` til en gennemgang.

1. **Hvad taler børn om?** Kør trin 0 og 1 i `supabase/tjek/gennemgang.sql` (App Stores toplister). Søg også på nettet efter ugens nye spil, film, serier og YouTube-kanaler for børn og unge i Danmark, og efter de mest solgte spil.
2. **Tilføj det, der mangler,** de mest kendte først. Mindst fem titler om ugen, når der er fem, som kan dokumenteres. Spring reklamespil, kasinospil og voksenapps over.
3. **Mangler en vurdering?** Trin 4 og 5 i samme fil. Spil og apps til børn under 7 år skal også have en sværhedsgrad i `beta/svaerhed.js`; `scripts/roegtest.mjs` nævner dem, der mangler.
4. **Stikprøve:** Læs ti titler, der vises til børn på 2-6 år, som en forælder ville. Passer alder, tekst og sværhedsgrad til hinanden og til kilden? Skift aldersgruppe og type fra uge til uge.
5. **Temaer:** Se i temakalenderen nedenfor, om et tema starter eller slutter inden næste fredag.
   - *Før start:* Er datoerne rigtige i år? Er der mindst fire titler til 3, 7 og 12 år, og kan de stadig ses? Passer titlerne til temaet? Mangler der kendte titler, tilføjes de samme uge.
   - *Efter slut:* Åbn forsiden for 4 og 12 år, og se, at hylden er væk, og at temaets titler ikke dukker op på andre hylder.

6. **Tv-events** (`beta/events.js`): Tjek dato, tid og kanal for de næste 14 dage hos kilderne, og ret `tjekket`. Uden et tjek inden for 21 dage vises kortet ikke. Ved turneringer tilføjes Danmarks næste kamp, når modstander, tid og kanal er meldt ud. Skriv aldrig resultater.

| Event | Kortet vises | Tjek fredag |
|---|---|---|
| VM i håndbold | 8.-19. januar, længere hvis Danmark går videre | 8. og 15. januar |
| MGP for børn | 13.-20. februar | 5. og 12. februar |
| Kvindernes VM i fodbold | 18. juni-5. juli, længere hvis Danmark går videre | 11., 18. og 25. juni, 2. juli |

Forhåndsvisning af en bestemt dag: sæt `?dag=2027-01-15` efter adressen på Netlifys forhåndsvisning.

### Temakalender

Hylderne tænder og slukker selv efter datoen (`SEASONS` og `THEMES` i `beta/app.js`), og der vises højst én ad gangen. Det kræver ingen udgivelse.

| Tema | Vises | I 2027 | Tjek titler fredag |
|---|---|---|---|
| Vinterferie | uge 7 og 8 | 15.-28. februar | 12. februar |
| Påske | fra en uge før påskedag til 2. påskedag | 21.-29. marts | 19. marts |
| Sommerferie | 27. juni-9. august | samme | 25. juni |
| Efterårsferie og halloween | uge 42 og 25.-31. oktober | 18.-24. og 25.-31. oktober | 15. oktober |
| Jul | 15. november-26. december | samme | 12. november |

Uden for julen vises titler med jul i navnet ikke på forsidens hylder. De kan stadig findes i søgning og i listerne.

## Hver måned (den 8., efter dataindsamlingen og før udgivelsen den 10.)

1. **Tøm køen:** trin 3. "Klar" får et resumé. Kendte titler uden alder eller beskrivelse søges frem hos kilderne. Titler, som ingen kan se eller spørger om, bliver liggende.
2. **Hele toplisten** gennemgås (trin 1), og must-have-listen (trin 2) prøves igen. Nogle spil får først et PEGI-mærke efter udgivelsen.
3. **Tal:** trin 6. Skriv kun til ejeren, hvad der er kommet til, hvad der er rettet, og hvad ejeren skal tage stilling til.

## Sådan kommer en titel på

| Type | Vej | Alder fra |
|---|---|---|
| Spil til konsol og pc | Række i `v2.daekningsliste`, hent med metoden i `supabase/data/20261219-pegi-via-pgnet.sql` | PEGI |
| Mobilspil og apps | App-id i `WATCHLIST` eller `SMAABOERN` i `appstore-sync`. Kør den og derefter `?side=1` | App Store-siden (Apples API giver gamle aldre som 12+) |
| Film og serier | `v2-tmdb-discover?ids=movie:123,tv:456` eller must-have-listen | Medierådet eller DR, ellers nabolandene |
| YouTube-kanaler | Række i `v2.daekningsliste` med `@navn`, og en øvre alder med kilde i `beta/kanaler.js` | YouTubes eget mærke |

Derefter resumé (`v2.r2_set`), `v2.qa_run()`, `v2-billeder` og `export-site`. Et færdigt eksempel er `supabase/data/20261229-aktuelle-titler.sql`. Alt, der skrives i databasen, ligger i en commit først.

## Regler, der ikke må brydes

- Alder kommer altid fra en officiel mærkning med kilde. Er kilderne uenige, vælges den strengeste, når flertallet af landene støtter den.
- Resuméer og profiler må kun sige det, kilden siger.
- Sværhedsgrad er Skærmtjeks egen vurdering og aldrig en aldersgrænse.
- Kan en titel ikke dokumenteres, kommer den ikke på.

## Erfaringer

- **1/1-2027:** Julehylden stod til og med 6. januar. Ejeren så den 1. januar og syntes, den burde være væk. Den slutter nu den 26. december. Et tema skal hellere slutte en dag for tidligt end en uge for sent.
- **29/12-2026:** Percy Jackson og olymperne stod som "for alle". Uden dansk mærke, og når kun to nabolande har mærket, bruger `v2.nordisk_alder` det laveste (Finland "alle"), selv om Norge og det meste af Europa siger 12. Rettet for titlen, og trin 4 finder nu den slags.
- PEGI's søgning finder nogle spil bedre på et kort navn ("Modern Warfare" og ikke "Call of Duty: Modern Warfare 4"). Prøv det, før et spil markeres som ikke fundet.
- PEGI's forside viser de spil, der søges mest på. De følger med i hvert svar og er et godt tegn på, hvad der er populært.
