// v110: a rarity that stands alone beside ore ("Common 9" on a tab, "Rare" on a tile) agrees with the word "ore" where the language asks for it.
// Everything else is written with its thing ("Rare weapon"), and the books translate the two together. Mark the element with data-of="ore".
const FORMS: Record<string, [hero: string[], ore: string[]]> = {
  uk: [['Звичайний', 'Рідкісний', 'Міфічний', 'Легендарний'], ['Звичайна', 'Рідкісна', 'Міфічна', 'Легендарна']],
  pl: [['Zwykły', 'Rzadki', 'Mityczny', 'Legendarny'], ['Zwykła', 'Rzadka', 'Mityczna', 'Legendarna']],
};
export const bend = (lang: string, text: string) => { const f = FORMS[lang]; return f ? f[0].reduce((t, w, i) => t.replaceAll(w, f[1][i]), text) : text; };
