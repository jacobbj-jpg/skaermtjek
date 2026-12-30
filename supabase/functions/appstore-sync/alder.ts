// Læser aldersmærket på en App Store-side. Apples datafeed (itunes.apple.com/lookup) giver stadig den gamle skala
// (4+, 9+, 12+, 17+), som kun gælder enheder før version 26. Siderne viser den nye: 4+, 9+, 13+, 16+, 18+.
// Kilde: https://developer.apple.com/help/app-store-connect/reference/age-ratings
const SKALA = [4, 9, 13, 16, 18];

// Kun appens eget mærke: siden nævner også andre apps' aldre ("ageRating") og aldre i beskrivelsen (fx "IGRS Rating 15+").
// Returnerer null, hvis mærket ikke findes, ikke er på den nye skala, eller sidens to steder er uenige.
export function alderFraSide(html: string): number | null {
  const fund = [
    html.match(/"title":"Age Rating","summary":"(\d{1,2})\+"/),
    html.match(/>Age Rating<\/dt>\s*<dd[^>]*>(?:\s*<(?:details|summary)[^>]*>)*\s*(\d{1,2})\+/),
  ].filter((m) => m).map((m) => Number(m![1]));
  return fund.length && fund.every((a) => a === fund[0]) && SKALA.includes(fund[0]) ? fund[0] : null;
}
