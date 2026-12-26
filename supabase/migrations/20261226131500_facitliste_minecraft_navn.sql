-- Spillet hedder nu Minecraft på siden (migration 20261216210000). Facitlistens navn følger med.
update v2.facitliste set titel = 'Minecraft'
where title_id = '00d62566-f1c9-4f97-9e4e-6d70e31b6c24' and titel = 'Minecraft: Dream it, Build it!';
