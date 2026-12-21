-- PEGI-matchet havde givet Minecraft (App Store 479516143) et forkert alias "(fejl) Minecraft Dungeons II".
-- Det endte i titlen på den statiske side /beta/titel/minecraft/. Fjern det.
delete from v2.title_aliases
where alias = '(fejl) Minecraft Dungeons II'
  and title_id = '00d62566-f1c9-4f97-9e4e-6d70e31b6c24';
