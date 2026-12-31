-- Minecraft viste to priser: "30 kr. engangskøb" (skrevet tekst) og 52,00 kr. (App Store). Prisen fjernes fra teksten,
-- så kun App Stores egen pris står på siden. Køres først, når ejeren har sagt ja. Derefter export-site.
update v2.enrichment e set content = jsonb_set(e.content, '{praktisk}', (e.content->'praktisk') - '30 kr. engangskøb')
from v2.titles t where t.id = e.title_id and t.kind = 'spil' and t.title_da = 'Minecraft' and e.content->'praktisk' ? '30 kr. engangskøb';
