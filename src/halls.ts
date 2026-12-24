// Which photographed hall each floor of the Rift has, and its pictures (v48). No three.js here: the main screen asks too.
// Pictures: public/img/v48, made by art-src/halls48. They are cached for a year: raise V when one changes.
const V = 1, DIR = '/img/v48/';
export type HallName = 'citadel' | 'cinder' | 'crypt' | 'drowned' | 'glass' | 'engine';
/** Where the doorway stands in every wall picture (parts of its width and height, from the bottom left). */
export const DOOR = { x0: 0.389, x1: 0.612, spring: 0.41, top: 0.611 };
export interface HallArt { crystal: 'violet' | 'ember' | 'ice'; accent: number; sky: number; /** How much light the deck's stone gives back: every deck ends up darker than the figures on it. */ deck: number }
export const HALLS: Record<HallName, HallArt> = {
  citadel: { crystal: 'ice', accent: 0x3fe6ff, sky: 0x9fb0d0, deck: 0.42 },
  cinder: { crystal: 'ember', accent: 0xff8a3a, sky: 0xc0a898, deck: 0.8 },
  crypt: { crystal: 'violet', accent: 0x5fe0c8, sky: 0xb8b0a0, deck: 0.24 },
  drowned: { crystal: 'ice', accent: 0x4fd8ff, sky: 0x90b8c0, deck: 0.8 },
  glass: { crystal: 'violet', accent: 0xb06bff, sky: 0xb0a0d8, deck: 0.62 },
  engine: { crystal: 'ember', accent: 0xffb35a, sky: 0xa8b0bc, deck: 0.75 },
};
/** The hall of each of the ten floors, in the order of FLOORS (main.ts). */
const BY_FLOOR: HallName[] = ['citadel', 'cinder', 'crypt', 'crypt', 'cinder', 'drowned', 'citadel', 'glass', 'engine', 'glass'];
export const hallAt = (floor: number): HallName => BY_FLOOR[(Math.max(1, Math.round(floor)) - 1) % BY_FLOOR.length];

const url = (n: string) => `${DIR}${n}.webp?v=${V}`;
export const files = (h: HallName) => [`${h}-deck`, `${h}-wall`, `pillar-${h}`, h === 'cinder' || h === 'engine' ? 'block-dark' : 'block-light', `crystal-${HALLS[h].crystal}`, 'brazier'];
const kept = new Map<string, Promise<HTMLImageElement>>();
export const pic = (n: string) => { let p = kept.get(n); if (!p) { p = new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = url(n); }); kept.set(n, p); p.catch(() => kept.delete(n)); } return p; };
/** Asks for a hall's pictures ahead of time and keeps them. */
export function warmHall(h: HallName) { for (const n of files(h)) void pic(n).catch(() => { /* asked for again when needed */ }); }
