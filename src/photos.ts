// The photographed buildings: sizes and motion (photos.json, written by art-src/town45) and where their pictures are.
// Kept apart from photoplaza.ts, so the Town can place the stills before the drawing code has loaded.
import PHOTOS from './photos.json';

/** x, y are shares of the picture's width and height. fx: [kind, x, y, half width, half height, how far, how fast, phase] */
export type Fx = [string, number, number, number, number, number, number, number?];
/** emit: [what, x, y, a second, spread]; glow: [x, y, radius / width, colour, strength, more in the moment] */
export interface Photo { k: number; ar: number; foot: number; fx?: Fx[]; emit?: [string, number, number, number, number?][]; glow?: [number, number, number, string, number, number][]; /** the Keep: the shards' orbit x, y, half width, half height */ orbit?: number[] }
export const photo = (name: string): Photo => (PHOTOS as unknown as Record<string, Photo>)[name];
/** phones get the 640 px picture */
export const photoSrc = (name: string) => `/img/v45/${name}${innerWidth <= 480 ? '-s' : ''}.webp?v=1`;
