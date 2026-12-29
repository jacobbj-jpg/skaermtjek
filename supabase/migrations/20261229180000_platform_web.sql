-- Platformen "web" til gratis, lærerige hjemmesider som Scratch, der ikke findes i App Store.
insert into v2.platforms(code, name) values ('web', 'Hjemmeside') on conflict (code) do nothing;
