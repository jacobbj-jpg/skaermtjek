-- Hvor film og serier kan ses, skifter og tjekkes nu hver dag. Facitlisten skal derfor kun holde øje med alder og vurdering for dem,
-- ellers giver hver titel, der forlader DR eller en tjeneste, falsk alarm.
update v2.facitliste f set forventet_platforme = '{}' from v2.titles t where t.id = f.title_id and t.kind in ('film', 'serie');
