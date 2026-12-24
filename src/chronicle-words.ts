// v53: small signs in the chronicle's margin for lines without a hero, and the few names it needs.
export { HERO_POOL, HEROES, shortName, TIER } from './data';
const s = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const WHERE: Record<string, string> = {
  book: s('<path d="M4 5c3-1.500 6-1.500 8 0 2-1.500 5-1.500 8 0v14c-3-1.500-6-1.500-8 0-2-1.500-5-1.500-8 0zM12 5v14"/>'), letter: s('<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>'),
  road: s('<path d="M9 21L11 3M15 21L13 3M12 7v2M12 13v2M12 19v1"/>'), season: s('<path d="M6 21V4M6 4h12l-3 4 3 4H6"/>'), floor: s('<path d="M5 21V10a7 7 0 0 1 14 0v11M3 21h18"/>'), duel: s('<path d="M4 4l12 12M20 4L8 16M6 14l4 4M18 14l-4 4"/>'),
};
