-- Fjerner den tomme bankopsætning (skemaet bank og cron-jobbet jyske-bank-daglig-synk).
-- Den hørte til et andet projekt og har aldrig indeholdt data. Ejeren har sagt ja 26/12-2026.
-- Stopper uden at ændre noget, hvis der mod forventning ligger rækker i tabellerne.
do $$
begin
  if to_regnamespace('bank') is null then
    return;
  end if;

  lock table bank.auth_state, bank.sessions, bank.transactions, bank.sync_log in access exclusive mode;

  if exists (select 1 from bank.auth_state)
     or exists (select 1 from bank.sessions)
     or exists (select 1 from bank.transactions)
     or exists (select 1 from bank.sync_log) then
    raise exception 'Skemaet bank er ikke tomt. Intet er slettet.';
  end if;

  perform cron.unschedule(jobid) from cron.job where jobname = 'jyske-bank-daglig-synk';

  -- Uden cascade: fejler, hvis noget andet afhænger af tabellerne.
  drop table bank.auth_state, bank.sessions, bank.transactions, bank.sync_log;
  drop schema bank;
end $$;
