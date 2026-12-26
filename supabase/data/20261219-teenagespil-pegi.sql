-- 19. dec. 2026 (PO: "flere titler" til teenagere i "Det taler de om"): kendte 16/18-spil på must-have-listen.
-- Alder og indhold hentes fra PEGI med metoden i 20261219-pegi-via-pgnet.sql (pg_net), derefter v2.qa_run(), v2-billeder og export-site.
insert into v2.daekningsliste(navn, kind, gruppe, aldersgruppe, soeg) values
('Mortal Kombat 1', 'spil', 'Teenagere dec. 2026', 'ældre', array['Mortal Kombat 1']),
('Resident Evil 4', 'spil', 'Teenagere dec. 2026', 'ældre', array['Resident Evil 4']),
('Dead by Daylight', 'spil', 'Teenagere dec. 2026', 'ældre', array['Dead by Daylight']),
('PUBG: BATTLEGROUNDS', 'spil', 'Teenagere dec. 2026', 'ældre', array['PUBG: BATTLEGROUNDS','PUBG Battlegrounds','PLAYERUNKNOWN''S BATTLEGROUNDS']),
('Cyberpunk 2077', 'spil', 'Teenagere dec. 2026', 'ældre', array['Cyberpunk 2077']),
('Fallout 4', 'spil', 'Teenagere dec. 2026', 'ældre', array['Fallout 4']),
('Helldivers 2', 'spil', 'Teenagere dec. 2026', 'ældre', array['Helldivers 2','HELLDIVERS 2']),
('Destiny 2', 'spil', 'Teenagere dec. 2026', 'ældre', array['Destiny 2']),
('Ghost of Tsushima', 'spil', 'Teenagere dec. 2026', 'ældre', array['Ghost of Tsushima','Ghost of Tsushima Director''s Cut']),
('Call of Duty: Modern Warfare III', 'spil', 'Teenagere dec. 2026', 'ældre', array['Call of Duty: Modern Warfare III','Call of Duty Modern Warfare III']),
('Dying Light 2 Stay Human', 'spil', 'Teenagere dec. 2026', 'ældre', array['Dying Light 2 Stay Human','Dying Light 2']),
('Rust', 'spil', 'Teenagere dec. 2026', 'ældre', array['Rust','Rust Console Edition']),
('THE FINALS', 'spil', 'Teenagere dec. 2026', 'ældre', array['THE FINALS']),
('Phasmophobia', 'spil', 'Teenagere dec. 2026', 'ældre', array['Phasmophobia']),
('Far Cry 6', 'spil', 'Teenagere dec. 2026', 'ældre', array['Far Cry 6']),
('Black Myth: Wukong', 'spil', 'Teenagere dec. 2026', 'ældre', array['Black Myth: Wukong']),
('Silent Hill 2', 'spil', 'Teenagere dec. 2026', 'ældre', array['Silent Hill 2']),
('Ghost of Yōtei', 'spil', 'Teenagere dec. 2026', 'ældre', array['Ghost of Yōtei','Ghost of Yotei']),
('Mafia: The Old Country', 'spil', 'Teenagere dec. 2026', 'ældre', array['Mafia: The Old Country'])
on conflict do nothing;
