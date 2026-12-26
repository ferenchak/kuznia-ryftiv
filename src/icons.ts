// The tabs of the game (names, icons) and the small line icons.
export type Tab = 'rift' | 'home' | 'map' | 'forge' | 'squad' | 'chests' | 'market' | 'book' | 'story' | 'faq' | 'profile' | 'relics' | 'arena' | 'clan';
export const TABS: Tab[] = ['rift', 'home', 'forge', 'map', 'squad', 'chests', 'market', 'book', 'story', 'faq', 'profile', 'relics', 'arena', 'clan'];
// The phone bar holds the core loop; the rest is reached from Home.
export const PHONE_TABS: Tab[] = ['home', 'forge', 'map', 'squad', 'chests'];
export const TAB_NAME: Record<Tab, string> = { rift: 'Rift', home: 'Town', map: 'Raids', forge: 'Forge', squad: 'Heroes', chests: 'Temple', market: 'Market', book: 'Book', story: 'Story', faq: 'Help', profile: 'Profile', relics: 'Relic Hall', arena: 'Arena', clan: 'Clan' };
export const TAB_ICON: Record<Tab, string> = {
  clan: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',
  rift: '<path d="M12 3l2 6 6 1-5 4 2 7-5-4-5 4 2-7-5-4 6-1z"/>',
  home: '<path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10"/>',
  market: '<path d="M4 9l2-5h12l2 5M4 9h16v11H4zM4 9c0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0M10 20v-5h4v5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  forge: '<path d="M4 15h11l3-4H8L6 8H3zM9 15v5m6-5v5M7 20h10"/>',
  squad: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c1-4 4-6 6-6s5 2 6 6M10 20c1-4 4-6 6-6s5 2 6 6"/>',
  chests: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3"/>',
  arena: '<path d="M4 4l12 12M20 4L8 16M6 14l4 4M18 14l-4 4"/>',
  relics: '<path d="M12 3l7 4v6c0 4-3 7-7 8-4-1-7-4-7-8V7zM9 12l3-3 3 3-3 3z"/>',
  book: '<path d="M4 4h7v16H4zM13 4h7v16h-7"/>',
  story: '<path d="M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4"/>',
  faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 17h.01"/>',
};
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
