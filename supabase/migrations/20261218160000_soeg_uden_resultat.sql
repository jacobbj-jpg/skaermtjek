-- Anonym tælling af søgninger uden resultat (PO ja 18/12-2026).
-- Gemmer kun det normaliserede søgeord og et antal pr. måned. Intet om hvem der søgte: ingen IP, ingen id, intet tidspunkt pr. søgning.
-- Appen kalder public.tael_soegning, når en søgning ikke giver noget. Tabellen kan kun læses med service-nøglen (fx SQL i Supabase).
-- Erstatter den ubrugte v2.search_misses (som gemte hver søgning med tidspunkt); den slettes ikke her.
create table if not exists v2.soeg_uden_resultat (
  maaned date not null,
  soeg text not null,
  antal integer not null default 1,
  primary key (maaned, soeg)
);
alter table v2.soeg_uden_resultat enable row level security; -- ingen policies: anon/authenticated kan hverken læse eller skrive direkte
revoke all on v2.soeg_uden_resultat from anon, authenticated;

create or replace function public.tael_soegning(soeg text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  n text := lower(btrim(regexp_replace(coalesce(soeg, ''), '\s+', ' ', 'g')));
  m date := date_trunc('month', now() at time zone 'Europe/Copenhagen')::date;
begin
  -- Kun korte søgeord, der ligner titler. Mailadresser, lange tal og links smides væk (kan være personoplysninger).
  if length(n) < 2 or length(n) > 60 or n ~ '@' or n ~ '\d{4,}' or n ~ '(https?:|www\.|\.dk|\.com)' then return; end if;
  -- Loft: højst 5.000 forskellige søgeord pr. måned (mod misbrug).
  if not exists (select 1 from v2.soeg_uden_resultat s where s.maaned = m and s.soeg = n)
     and (select count(*) from v2.soeg_uden_resultat s where s.maaned = m) >= 5000 then return; end if;
  insert into v2.soeg_uden_resultat as s (maaned, soeg) values (m, n)
  on conflict (maaned, soeg) do update set antal = s.antal + 1;
  -- Gem højst 13 måneder.
  delete from v2.soeg_uden_resultat s where s.maaned < (m - interval '13 months');
end $$;
revoke all on function public.tael_soegning(text) from public;
grant execute on function public.tael_soegning(text) to anon, authenticated;
