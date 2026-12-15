-- Sikkerhedsrettelser (15. dec 2026). Retter Supabases sikkerhedsrådgiver og lukker det gamle sites åbne tabeller.
-- Ændrer ingen data. Kan rulles tilbage med kommandoerne nederst.
--
-- Kørt i produktionen 15. dec 2026 kl. 13:29 UTC efter ejerens ok (version 20261215132920 i Supabases historik).

-- 1. Fast search_path på funktioner, der manglede det (rådgiverens "Function Search Path Mutable").
--    Alle tabeller i funktionerne er allerede skrevet med skema (v2.…), så en tom search_path ændrer ikke deres virkning.
alter function v2.cert_alder(text)                        set search_path = '';
alter function v2.nabo_max(uuid)                          set search_path = '';
alter function v2.nordisk_alder(uuid)                     set search_path = '';
alter function v2.kanal_watch_youtube(uuid)               set search_path = '';
alter function v2.kanal_watch(uuid)                       set search_path = '';
alter function v2.kanal_punkter_saet(text, jsonb)         set search_path = '';
alter function v2.wiki_noegle(uuid)                       set search_path = '';
alter function v2.indhold_saet(text, jsonb, jsonb)        set search_path = '';
alter function v2.e2_saet(text, text, jsonb)              set search_path = '';
-- Det gamle sites trigger-funktion bruger tabelnavne uden skema, så den får public.
alter function public.update_parent_scores()             set search_path = public;

-- 2. Viewet public.pending_enrichment (det gamle site) kørte med ejerens rettigheder og omgik dermed RLS
--    (rådgiverens "Security Definer View", niveau ERROR). Nu bruger det den spørgendes rettigheder.
alter view public.pending_enrichment set (security_invoker = true);

-- 3. Det gamle sites tabeller i public kunne skrives i af alle med den offentlige anon-nøgle:
--    ratings (indsæt OG ret), articles, parent_submissions og reports (indsæt). Den nye app læser kun
--    katalog.json fra Storage og bruger ingen af dem. Data bevares (og findes også i skemaet archive).
drop policy if exists "Allow all inserts"           on public.ratings;
drop policy if exists "Allow all updates"           on public.ratings;
drop policy if exists "Allow all inserts on articles" on public.articles;
drop policy if exists "Alle kan indsende"           on public.parent_submissions;
drop policy if exists "Alle kan indsende rapporter" on public.reports;
revoke insert, update, delete, truncate on public.ratings, public.articles, public.parent_submissions, public.reports
  from anon, authenticated;
revoke all on public.pending_enrichment from anon, authenticated;

-- Tilbagerulning (kun hvis noget uventet holder op med at virke):
--   alter function v2.cert_alder(text) reset search_path;   -- osv. for hver funktion
--   alter view public.pending_enrichment set (security_invoker = false);
--   create policy "Allow all inserts" on public.ratings for insert with check (true);
--   create policy "Allow all updates" on public.ratings for update using (true) with check (true);
--   create policy "Allow all inserts on articles" on public.articles for insert with check (true);
--   create policy "Alle kan indsende" on public.parent_submissions for insert to anon with check (true);
--   create policy "Alle kan indsende rapporter" on public.reports for insert to anon with check (true);
--   grant insert, update on public.ratings, public.articles, public.parent_submissions, public.reports to anon, authenticated;
