// v53: the look a number gives its hero (owner of this file: art). For now a stand-in with the final shape.
import { G } from './ctx';
import type { Hero } from './state';
/** Paints the hero's own casting into an <img> whose src shows the plain figure until it is ready. */
export function castInto(_img: HTMLImageElement, _h: Pick<Hero, 'born' | 'hid'>): void { /* art */ }
/** The same as a picture to draw on a canvas (plates, share pictures). */
export async function castImage(h: Hero): Promise<HTMLImageElement | HTMLCanvasElement> { const i = new Image(); i.src = G.ART(G.heroCut(h, false).replace(/^h-/, 'c-')); await i.decode(); return i; }
