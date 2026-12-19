-- 19/12-2026: telefonnumre med mellemrum eller bindestreg ("12 34 56 78") slap igennem filteret. Nu afvises søgeord med
-- 6 eller flere cifre i alt eller 5 cifre i træk (uden mellemrum, punktum og bindestreg). Årstal som "2024" tælles stadig.
create or replace function public.tael_soegning(soeg text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  n text := lower(btrim(regexp_replace(coalesce(soeg, ''), '\s+', ' ', 'g')));
  m date := date_trunc('month', now() at time zone 'Europe/Copenhagen')::date;
begin
  -- Kun korte søgeord, der ligner titler. Mailadresser, lange tal og links smides væk (kan være personoplysninger).
  if length(n) < 2 or length(n) > 60 or n ~ '@' or length(regexp_replace(n, '\D', '', 'g')) >= 6 or regexp_replace(n, '[\s.-]', '', 'g') ~ '\d{5,}' or n ~ '(https?:|www\.|\.dk|\.com)' then return; end if;
  -- Loft: højst 5.000 forskellige søgeord pr. måned (mod misbrug).
  if not exists (select 1 from v2.soeg_uden_resultat s where s.maaned = m and s.soeg = n)
     and (select count(*) from v2.soeg_uden_resultat s where s.maaned = m) >= 5000 then return; end if;
  insert into v2.soeg_uden_resultat as s (maaned, soeg) values (m, n)
  on conflict on constraint soeg_uden_resultat_pkey do update set antal = s.antal + 1;
  -- Gem højst 13 måneder.
  delete from v2.soeg_uden_resultat s where s.maaned < (m - interval '13 months');
end $$;
revoke all on function public.tael_soegning(text) from public;
grant execute on function public.tael_soegning(text) to anon, authenticated;
