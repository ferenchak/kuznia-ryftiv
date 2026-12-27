// The tabs of the game (names, icons) and the small line icons.
export type Tab = 'rift' | 'home' | 'map' | 'forge' | 'squad' | 'chests' | 'market' | 'book' | 'story' | 'faq' | 'profile' | 'relics' | 'arena' | 'clan';
export const TABS: Tab[] = ['rift', 'home', 'forge', 'map', 'squad', 'chests', 'market', 'book', 'story', 'faq', 'profile', 'relics', 'arena', 'clan'];
export const TAB_NAME: Record<Tab, string> = { rift: 'Rift', home: 'Town', map: 'Raids', forge: 'Forge', squad: 'Heroes', chests: 'Temple', market: 'Market', book: 'Book', story: 'Story', faq: 'Help', profile: 'Profile', relics: 'Relic Hall', arena: 'Arena', clan: 'Clan' };
export const svg = (d: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 010 8"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>',
  sword: '<path d="M14 4h6v6L9 21l-6-6zM5 13l6 6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  wallet: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H3zM3 7l13-4v4M16 13h.01"/>',
};
