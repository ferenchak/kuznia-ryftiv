// v124: every kind of foe attacks in its own way, and the attack itself is the warning. There are no red marks on the floor any more:
// a wind-up shows in the body (foes3d.ts) and in what gathers on it (wind), a blow leaves its own trace (strike), a shot is a thing with
// a shape (shot), and what falls or comes up throws a shadow, sends stones, runs as a crack (haz). Red is kept for one thing: ground that
// still harms whoever stands on it (spill). Pictures only; rift.ts moves the bodies and deals the harm.
import { K54, type Kind54, type Lights54 } from './lights54';
import type { Put } from './powerfx';
import type { Cue } from './cues';
import { worldAt } from './worlds';

/** What a foe throws. */
export type FoeShot = 'fire' | 'gem' | 'bolt' | 'storm' | 'void' | 'slag' | 'ghost' | 'glass' | 'rivet' | 'venom' | 'fang' | 'brood';
/** What a body of its own kind sends over or under the floor: a ball of acid, a sting from below, a bell from above. */
export type FoeHaz = 'glob' | 'sting' | 'bell' | 'net';
/** What stays on the floor. */
export type Spilt = 'acid' | 'fire' | 'web';
export interface Spill { x: number; y: number; r: number; t: number; t0: number; dmg: number; k: Spilt; seed: number }
interface At { x: number; y: number }
export interface FxFoe extends At { k: string; t: number; vx?: number; vy?: number; tx?: number; ty?: number; d: { r: number; boss?: boolean; mini?: boolean } }

const ACID = 0x86b51c, FIRE = 0xff7a2c, EMBER = 0xff5a1e, GEM = 0xa03cff, STORM = 0x5aa8ff, STEEL = 0xd6dde8, VOID = 0x8a5cff, GHOST = 0x22cfa8, GLASS = 0x58b4ff, DUST = 0xa8916a, STONE = 0xc9bca4, BONE = 0xffeccb, WATER = 0x7fe2f5, BRASS = 0xffc45a, SAND = 0xa8743c, HEART = 0xff6fa0;
/** Each body of a guardian throws a thing of its own (the order of STYLES in foeai.ts). */
const GUARD: FoeShot[] = ['gem', 'glass', 'fire', 'void', 'slag', 'fang', 'storm', 'glass', 'rivet', 'brood'];
export const guardShot = (depth: number) => GUARD[worldAt(depth).body];
export const SHOT_OF: Record<string, FoeShot> = { serpent: 'fire', geode: 'gem', archer: 'bolt', stag: 'storm' };
export const SHOT_HUE: Record<FoeShot, number> = { fire: FIRE, gem: GEM, bolt: STEEL, storm: STORM, void: VOID, slag: EMBER, ghost: GHOST, glass: GLASS, rivet: 0xffa24a, venom: ACID, fang: ACID, brood: HEART };
export const SPILL_HUE: Record<Spilt, number> = { acid: ACID, fire: EMBER, web: 0xd9d2c0 };
const SHOT_CUE: Record<FoeShot, Cue> = { fire: 'foeFire', gem: 'foeGem', bolt: 'foeBow', storm: 'foeStorm', void: 'foeVoid', slag: 'foeFire', ghost: 'foeVoid', glass: 'foeGem', rivet: 'foeBow', venom: 'foeAcid', fang: 'foeAcid', brood: 'foeVoid' };

const TAU = Math.PI * 2, c01 = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v, ss = (v: number) => { v = c01(v); return v * v * (3 - 2 * v); }, out3 = (v: number) => 1 - (1 - c01(v)) ** 3;
/** a steady number 0..1 out of two others */
const h1 = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
interface Mote { x: number; y: number; h: number; vx: number; vy: number; vh: number; g: number; t: number; life: number; s: number; hue: number; k: Kind54; rot: number; spin: number; seed: number; a: number }
interface Mark { x: number; y: number; r0: number; r1: number; t: number; life: number; hue: number; k: Kind54; a: number; rot: number; h: number }

export interface FoeFxHost { /** the hall's lights, or their flat twin */ lights(): Lights54; /** the hall's solid things; null while it has none */ put(): Put | null; calm(): boolean; /** how tall a foe stands, px */ tall(e: FxFoe): number; hero: At; cue(c: Cue, x: number, k?: number, rate?: number): void }

export function foeFx(H: FoeFxHost) {
  const motes: Mote[] = Array.from({ length: 260 }, () => ({ x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, g: 0, t: 1, life: 1, s: 0, hue: 0, k: 0, rot: 0, spin: 0, seed: 0, a: 1 })), marks: Mark[] = Array.from({ length: 64 }, () => ({ x: 0, y: 0, r0: 0, r1: 0, t: 1, life: 1, hue: 0, k: 0, a: 0, rot: 0, h: -1 }));
  let mi = 0, ki = 0, now = 0; const rnd = Math.random;
  const mote = (k: Kind54, hue: number, x: number, y: number, h: number, s: number, life: number, vx = 0, vy = 0, vh = 0, g = 0, rot = 0, a = 1) => { const m = motes[mi = (mi + 1) % motes.length]; Object.assign(m, { k, hue, x, y, h, s, life, t: 0, vx, vy, vh, g, rot, a, spin: k === K54.rock || k === K54.shard ? (rnd() - 0.5) * 14 : 0, seed: rnd() }); };
  /** h < 0: on the floor; else it faces the eye at that height */
  const mark = (k: Kind54, hue: number, x: number, y: number, r0: number, r1: number, a: number, life: number, rot = 0, h = -1) => { const m = marks[ki = (ki + 1) % marks.length]; Object.assign(m, { k, hue, x, y, r0, r1, a, life, t: 0, rot, h }); };
  /** What gathers on a guardian is drawn to its size: the figures below were set beside a body of radius 28, a guardian in the hall is nearly twice that. */
  let gL: Lights54, gS = 1; const big: Lights54 = { at: (k, c, x, y, h, z, a, r, q) => gL.at(k, c, x, y, h, z * gS, a, r, q), on: (k, c, x, y, r, a, t, q) => gL.on(k, c, x, y, r * (1 + (gS - 1) * 0.5), a, t, q), line: (k, c, x, y, h, X, Y, H2, w, a, q) => gL.line(k, c, x, y, h, X, Y, H2, w * gS, a, q) };
  const lightsOf = (e: FxFoe) => { gL = H.lights(); gS = Math.min(1.7, e.d.r / 28); return (e.d.boss || e.d.mini) && gS > 1 ? big : gL; };
  const few = (n: number) => H.calm() ? Math.ceil(n / 4) : n;
  const spray = (k: Kind54, hue: number, x: number, y: number, h: number, n: number, sp: number, s: number, life = 0.5, up = 130, g = -420, a0 = 0, arc = TAU) => { for (let i = few(n); i > 0; i--) { const a = a0 + (rnd() - 0.5) * arc, v = sp * (0.35 + 0.65 * rnd()); mote(k, hue, x, y, h, s * (0.6 + 0.7 * rnd()), life * (0.7 + 0.5 * rnd()), Math.cos(a) * v, Math.sin(a) * v * 0.8, up * (0.4 + 0.8 * rnd()), g, rnd() * TAU); } };
  const dust = (x: number, y: number, r: number, n: number, hue = DUST) => { for (let i = 0, m = few(n); i < m; i++) { const a = i / m * TAU + rnd() * 0.4; mote(K54.smoke, hue, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.4, 8, r * 0.30 + 6, 0.55 + 0.25 * rnd(), Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.3, 26, 0, 0, 0.7); } };
  /** a heavy thing meets the floor: a cracked plate, a low wave, stones thrown up, dust */
  const quake = (x: number, y: number, r: number, hue: number, n = 10, big = 11 + r * 0.06, stone = STONE) => { mark(K54.scorch, hue, x, y, r * 0.95, r, 0.95, big === 9 ? 2.4 : 1.3, rnd() * 6); mark(K54.ripple, BONE, x, y, r * 0.2, r * 1.06, 0.3, 0.3); spray(K54.rock, stone, x, y, 8, n, r * 1.7, big, 0.6, 210, -620); dust(x, y, r, 8); };
  const fang = (hue: number, x: number, y: number, s: number, a: number) => mote(K54.shard, hue, x, y, s * 0.6, s, 0.42, 0, 0, 0, 0, a, 1);

  /** A toothed iron wheel standing on its edge towards the eye. */
  const gear = (x: number, y: number, h: number, s: number, turn: number) => { const L = H.lights(), put = H.put(); if (s < 2) return; if (put) put('gear', 0xc98a3a, x, y, h, s * 2, 0, 0, turn); else { for (let i = 0; i < 9; i++) { const a = turn + i / 9 * TAU; L.at(K54.rock, BRASS, x + Math.cos(a) * s, y, h + Math.sin(a) * s, s * 0.3, 1, a, 0.3); } L.at(K54.ripple, BRASS, x, y, h, s, 1); } };
  /** The hound's jaws, drawn a little nearer to the eye than its head: a dark mouth and two rows of teeth. They stay open all the way through its leap and shut on the bite. */
  const jaws = (x: number, y: number, tall: number, u: number, late: number) => { const L = H.lights(), h = tall * 0.44 + 26; y += 26; L.at(K54.smoke, 0x3a1030, x, y - 1, h, 16 + 14 * late, u); for (const v of [-1, 1]) for (let i = -1; i < 2; i++) L.at(K54.shard, BONE, x + i * 12, y, h + v * (9 + 9 * u + 9 * late), 13 + 7 * late, u, v > 0 ? Math.PI : 0, i * 0.3); };
  /** From the first moment of a wind-up to the blow. w: 0..1. The nearer the blow, the more there is of it. */
  function wind(e: FxFoe, act: string, w: number, depth: number, dx: number, dy: number) {
    const L = lightsOf(e), tall = H.tall(e), r = e.d.r, fy = e.y + r * 0.8, u = ss(w * 1.25), T = H.calm() ? 0.4 : e.t, late = ss((w - 0.62) / 0.38);
    /** something that is drawn in from round about to one point */
    const gather = (k: Kind54, hue: number, x: number, y: number, h: number, n: number, R: number, s: number) => { for (let i = 0; i < few(n); i++) { const p = (T * 1.7 + i / n) % 1, a = i * 2.4 + 1, q = (1 - p) * R; L.at(k, hue, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.7, h + (1 - p) * R * 0.35 * Math.sin(i * 1.7), s * (0.4 + 0.6 * p), u * Math.sin(Math.PI * p), a, i * 0.13); } };
    const mx = e.x + dx * r * 0.9, my = fy + dy * r * 0.7;
    if (e.d.boss || e.d.mini || e.k === 'echo') {
      const sh = guardShot(depth), hue = SHOT_HUE[sh];
      if (act === 'volley' || act === 'ring' || act === 'spiral') { gather(sh === 'glass' || sh === 'gem' ? K54.shard : sh === 'fire' || sh === 'slag' ? K54.flame : K54.flare, hue, e.x, fy, tall * 0.6, 10, 120, 17); const n = act === 'volley' ? (e.k === 'echo' ? 3 : 5) : act === 'ring' ? 10 : 2, a0 = Math.atan2(dy, dx); for (let i = 0; i < n; i++) { const moths = sh === 'brood' && act === 'volley', a = act === 'volley' ? a0 + (i - (n >> 1)) * (moths ? 0.50 : 0.22) : act === 'ring' ? i / n * TAU + e.t : a0 + T * 5 + i * Math.PI, q = r * 1.45 + 38 + 12 * late + (moths ? 26 * Math.sin(T * 5 + i * 1.9) - (i % 2) * 22 : 0); shot({ x: e.x + Math.cos(a) * q, y: fy - 20 + Math.sin(a) * q * 0.9, vx: Math.cos(a), vy: Math.sin(a), r: (moths ? 7.4 + 1.6 * h1(i) : 9.5 + (sh === 'fang' ? 5.5 * late : 0)) * u, life: 1, foe: true, fs: sh, seed: i * 0.37 }, 0); } }
      else if (act === 'fissure') for (let i = 0; i < few(7); i++) { const p = (T * 1.2 + i / 7) % 1; L.at(K54.rock, STONE, e.x + dx * 40 + Math.cos(i * 2.1) * 46, fy + dy * 30 + Math.sin(i * 2.1) * 34, p * 60, 9, u * (1 - p), i, i * 0.17); }
      else if (act === 'rain') gather(K54.shard, hue, e.x, fy, tall * 1.15, 8, 90, 18);
      else if (act === 'charge' || act === 'bounce' || act === 'leap') for (let i = 0; i < few(10); i++) { const p = (T * 1.9 + i / 10) % 1, w = (h1(i) - 0.5) * r * 2.4, q = r * 1.5 + p * 80, all = act === 'leap', a = i * 2.4, x = all ? e.x + Math.cos(a) * (r * 1.3 + 40 * p) : e.x - dx * q - dy * w, y = all ? fy + Math.sin(a) * (r * 1.1 + 34 * p) : fy - dy * q + dx * w; if (i % 2) L.at(K54.smoke, DUST, x, y, 10 + 20 * p, 26 + 26 * p, u * (1 - p) * 0.9, 0, i * 0.3); else L.at(K54.rock, STONE, x, y, 150 * p * (1 - p), 7 + 4 * h1(i), u * (1 - p * p) * (1 - p), p * 6, i * 0.19); } // it digs in before it goes
      if ((act === 'charge' || act === 'bounce') && worldAt(depth).body === 8) for (let i = 0; i < few(12); i++) { const p = (T * 2 + i / 12) % 1, v = i % 2 ? 1 : -1; L.at(K54.smoke, 0xe6e2da, e.x - dy * v * r * (0.7 + 1.3 * p) - dx * r * 0.6, fy + dx * v * r * (0.7 + 1.3 * p) - dy * r * 0.6, tall * 0.35 + 50 * p, 20 + 44 * p + 34 * late * p, u * (1 - p * p), 0, i * 0.3); } // steam from both flanks, from the first moment
      if ((act === 'charge' || act === 'bounce') && worldAt(depth).body === 7) for (let i = 0; i < 7; i++) { const v = i - 3, q = r * (1.3 + 0.7 * u + 0.9 * late) - Math.abs(v) * (13 + 9 * late); L.at(K54.shard, v ? GLASS : 0xd8ecff, e.x + dx * q - dy * v * (32 - 10 * u - 13 * late), fy + dy * q * 0.85 + dx * v * (28 - 9 * u - 11 * late), tall * 0.42, (v ? 20 + 6 * late : 34 + 14 * late) * u, u, Math.atan2(-dy * 0.8, dx) - Math.PI / 2 - v * 0.10 * (1 - late), i * 0.17); } // seven splinters close into one spearhead that points where it will go
      if ((act === 'charge' || act === 'bounce') && worldAt(depth).body === 8) for (let i = 0; i < few(8); i++) { const p = (T * 3 + i / 8) % 1, v = i % 2 ? 1 : -1; L.at(K54.flare, 0xffc27a, e.x - dy * v * r * 0.9 - dx * (10 + 50 * p), fy + dx * v * r * 0.8 - dy * (10 + 44 * p), 4 + 70 * p * (1 - p), 9 * (1 - p), u, i); } // iron hooves scrape sparks out of the plates
      if ((act === 'charge' || act === 'bounce') && !late) { /* the first beat is in the body */ } else if (act === 'charge' || act === 'bounce') { const b = worldAt(depth).body; // the second beat has a light of its own
        if (b === 6) { L.at(K54.glow, BRASS, e.x - dx * r * 0.7, fy - dy * r * 0.7, tall * 0.7, 30 + 34 * late, 0.7 * late); L.on(K54.glow, BRASS, e.x, fy, 150 * late, 0.3 * late); L.on(K54.shade, 0, H.hero.x, H.hero.y, 30 + 34 * late, 0.5 * late); }
        else if (b === 8) { const lx = e.x + dx * r * 4.9 - dy * r * 1.08, ly = fy + dy * r * 4.5 + dx * r * 0.95; L.at(K54.flare, 0xffffff, lx, ly, tall * 0.30, 9 + 17 * late, late, T * 3); }
        else if (b === 5) L.at(K54.glow, GHOST, mx, my, tall * 0.6, 30 + 40 * late, 0.8 * late); }

      else if (act === 'bellows') { gather(K54.flame, FIRE, mx, my, tall * 0.4, 9, 130, 19); L.at(K54.glow, EMBER, mx, my, tall * 0.42, 44 + 66 * late, u); L.at(K54.glow, 0xffe2a0, mx, my, tall * 0.40, 16 + 40 * late, 0.4 * u + 0.6 * late); L.on(K54.glow, EMBER, mx + dx * 40, my + dy * 40, 60 + 130 * late, 0.5 * u); for (let i = 0; i < few(8); i++) { const p = (T * 1.8 + i / 8) % 1; L.at(K54.glob, 0xff9a3a, e.x + (i % 2 ? 1 : -1) * r * 0.45 + (h1(i) - 0.5) * 30 * p, fy, tall * 1.05 + 100 * p, 3.5 * (1 - p), u, p * 6); } for (let i = 0; i < few(8); i++) { const p = (T * 1.4 + i / 8) % 1, s = i % 2 ? 1 : -1; L.at(K54.smoke, 0x3a332e, e.x + s * r * 0.45, fy, tall * 1.05 + 110 * p, 28 + 46 * p, Math.min(1, w * 3) * (1 - p), 0, i * 0.3); } } // the belly draws the air in, the stacks smoke
      else if (act === 'coil') for (let i = 0; i < few(9); i++) { const p = (T * 1.6 + i / 9) % 1, a = i * 2.4; if (i % 2) L.at(K54.glob, ACID, mx + Math.cos(a) * 12, my + Math.sin(a) * 9, tall * 0.8 * (1 - p), 5, u * (1 - p * p), 0, i * 0.2); else L.at(K54.smoke, DUST, e.x + Math.cos(a) * r * (1.2 + p), fy + Math.sin(a) * r * (1 + p), 8, 20 + 20 * p, 0.8 * u * (1 - p), 0, i * 0.2); }
      else if (act === 'net') { const h = tall * (0.34 + 0.16 * late), x = e.x + dx * r * (1.75 + 0.2 * late), y = fy + dy * r * (1.5 + 0.2 * late), s = 14 + 34 * u; for (const v of [-1, 1]) for (const g of [0.9, 1.5]) L.line(K54.thread, SPILL_HUE.web, x, y, h, e.x - dy * v * r * g + dx * r * 0.8, fy + dx * v * r * g + dy * r * 0.7, h * 0.8, 1.5, 0.7 * u); const ball = 11 + 13 * u; L.at(K54.shade, 0, x, y - 1, h, ball * 1.5, 0.45 * u); L.at(K54.silk, 0xe9e2d4, x, y, h, ball * 0.86, u, T * 5, 0.3); if (late > 0) L.at(K54.web, SPILL_HUE.web, x, y - 2, h, s * late * 1.1, 0.5 * late, T * 2.2, 0.3); }
      else if (act === 'mirror') { for (let i = 0; i < 6; i++) { const v = i - 2.5, ax = e.x + v * r * 0.92, hh = tall * (0.62 - 0.07 * Math.abs(v)), g = ss(w * 1.5 - i * 0.07); L.at(K54.shard, i % 2 ? GLASS : 0xcfe6ff, ax, fy - 26 + Math.abs(v) * 6, hh, (44 - 5 * Math.abs(v)) * g, 0.85 * g, -v * 0.17 + 0.05 * Math.sin(T * 3 + i), i * 0.17); } /* tall panes grow up round it: one for each of the bodies to come */ gather(K54.shard, GLASS, e.x, fy, tall * 0.55, 12, 130, 20); L.at(K54.glow, 0x7a4cff, e.x, fy, tall * 0.6, 30 + 40 * late, 0.55 * late); L.at(K54.flare, 0xd9c8ff, e.x, fy, tall * 0.6, 12 + 20 * late, 0.7 * late, T * 2); }
      else if (act === 'gears') { for (let i = 0; i < few(12); i++) { const p = (T * 1.8 + i / 12) % 1, v = i % 2 ? 1 : -1; L.at(K54.smoke, 0xe6e2da, e.x - dy * v * r * (0.8 + 0.9 * p), fy + dx * v * r * (0.7 + 0.8 * p) - 4, tall * 0.55 + 60 * p, 14 + (30 + 26 * late) * p, 0.8 * u * (1 - p * p), 0, i * 0.3); } for (const v of [-1, 1]) { const X = e.x - dy * v * r * 2.05 + dx * r * 0.4, Y = fy + dx * v * r * 1.7 + 6, HH = tall * (0.30 + 0.22 * u); L.at(K54.glow, 0xffb45a, X, Y - 1, HH, 34 * u, 0.4 * u); gear(X, Y, HH, 23 * u * gS, T * 16 * u * v); L.at(K54.crescent, 0xffe9c0, X, Y + 1, HH, 27 * u, 0.6 * late, -T * 22 * v); } for (let i = 0; i < few(4); i++) { const p = (T * 4 + i / 4) % 1; L.at(K54.glob, 0xffc060, mx + (h1(i) - 0.5) * 70, my, 40 + 60 * p, 3 * (1 - p), late, i); } }
      else if (act === 'beat') { const b = Math.pow(0.5 + 0.5 * Math.cos(T * 12.57), 5); L.at(K54.glow, HEART, e.x, fy + 6, tall * 0.68, 26 + 26 * u + 22 * b * u, (0.22 + 0.26 * b) * u); for (let i = 0; i < few(18); i++) { const p = (T * 1.3 + h1(i)) % 1, g = i * 2.4 + p * 1.6, q = 150 * (1 - p) + 14; L.at(i % 3 ? K54.smoke : K54.flare, i % 3 ? (i % 2 ? 0x8a3050 : 0xc99a4a) : 0xffc0d4, e.x + Math.cos(g) * q, fy + Math.sin(g) * q * 0.8, 12 + tall * 0.55 * p, (i % 3 ? 20 : 7) * (0.5 + 0.5 * p), 0.75 * u * Math.sin(Math.PI * p), g, i * 0.13); } }
      else if ((act === 'slam' || act === 'combo') && worldAt(depth).body === 4) { const s = act === 'slam' ? 1 : 0.4, x = e.x - dy * r * (2.6 + 0.3 * late) + dx * r * 0.4, y = fy + dx * r * 1.6, h = tall * (0.45 + 0.68 * u * s); L.at(K54.glow, EMBER, x, y, h, 30 + 34 * late, u); for (let i = 0; i < few(6); i++) L.at(K54.flame, i % 2 ? FIRE : 0xffb04a, x + (h1(i) - 0.5) * r, y, h + (h1(i, 3) - 0.3) * r, (14 + 16 * late) * u, u, 0, i * 0.23); } // the fist itself is red hot
      else if (act === 'slam' || act === 'combo') { L.at(K54.flare, hue, e.x + dx * 10, fy, tall * (act === 'slam' ? 1.12 : 0.62), 24 + 40 * late, 0.9 * u, T * 2); }
      return;
    }
    switch (e.k) {
      case 'shard': for (const s of [-1, 1]) L.at(K54.flare, GEM, e.x - dy * s * r * 0.9 + dx * 5, fy + dx * s * r * 0.7, tall * 0.55, 8 + 9 * u, 0.7 * u, T * 2); break;
      case 'hound': jaws(mx + dx * r, my + dy * r, tall, u, late); // its jaws open wider and wider
        for (let i = 0; i < few(6); i++) { const p = (T * 3 + i / 6) % 1; if (i % 2) L.at(K54.rock, STONE, e.x - dx * (r * 1.9 + p * 44) + (h1(i) - 0.5) * 44, fy - dy * (r * 1.9 + p * 38), 5 + 90 * p * (1 - p), 8, u * (1 - p * p), i, i * 0.21); else L.at(K54.smoke, DUST, e.x - dx * (r * 1.9 + p * 40) + (h1(i) - 0.5) * 44, fy - dy * (r * 1.9 + p * 34), 6, 18 + 14 * p, 0.8 * u * (1 - p), 0, i * 0.2); } break;
      case 'imp': L.at(K54.flame, FIRE, mx, my, tall * 0.62 + 12 * u, 8 + 15 * u, u, 0, 0.3); gather(K54.flare, FIRE, mx, my, tall * 0.6, 5, 46, 7); break;
      case 'spider': { const q = 200 * u; { const g = (v: number) => tall * 0.5 * (1 - v) ** 1.7 + 4 + 20 * Math.sin(T * 9 + v * 5) * v * (1 - v), ex = e.x + dx * q - mx, ey = fy + dy * q - my; for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4; L.line(K54.thread, 0xe6e9f5, mx + ex * a, my + ey * a, g(a), mx + ex * b, my + ey * b, g(b), 2.4, u); } } break; } // the thread runs out first, and the spider follows it
      case 'sling': { const s = 6 + 15 * u; L.at(K54.glob, ACID, mx, my, tall * 0.72, s, u, 0, 0.4); L.at(K54.glow, ACID, mx, my, tall * 0.72, s * 2.2, 0.45 * u); if (late > 0) L.at(K54.drop, ACID, mx, my, tall * 0.72 - 14 - 22 * ((T * 2.4) % 1), 6, late * (1 - (T * 2.4) % 1)); break; }
      case 'serpent': for (let i = 0; i < 3; i++) L.at(K54.flame, i ? FIRE : 0xffb04a, mx + (i - 1) * 6, my, tall * 0.8 + 44, (10 + 15 * u) * (i ? 0.75 : 1), u, (i - 1) * 0.5, i * 0.3); gather(K54.flare, FIRE, mx, my, tall * 0.8 + 40, 6, 60, 9); break;
      case 'husk': for (let i = 0; i < few(6); i++) { const a = i / 6 * TAU + 0.4, q = r * 1.5; L.at(K54.rock, STONE, e.x + Math.cos(a) * q, fy + Math.sin(a) * q * 0.8, 6 + 46 * u * (0.6 + 0.4 * h1(i)), 13, u, T + i, i * 0.17); } break; // the plates rise with its fists
      case 'brute': for (let i = 0; i < few(5); i++) { const p = (T * 2 + i / 5) % 1, a = i * 1.26; L.at(K54.smoke, DUST, e.x + Math.cos(a) * (r + 26 * p), fy + Math.sin(a) * (r + 20 * p), 6, 20 + 16 * p, 0.85 * u * (1 - p), 0, i * 0.2); } break;
      case 'geode': { const a0 = Math.atan2(dy, dx); for (let i = 0; i < 6; i++) { const a = a0 + i / 6 * TAU, q = r * 0.4 + r * 1.1 * u; L.at(K54.shard, GEM, e.x + Math.cos(a) * q, fy + Math.sin(a) * q * 0.85, tall * 0.55 + 10 * u, 9 + 10 * u, u, Math.atan2(-Math.sin(a) * 0.8, Math.cos(a)) - Math.PI / 2, i * 0.13); } L.at(K54.glow, GEM, e.x, fy, tall * 0.7, 20 + 16 * late, 0.7 * u); break; } // the crystals turn to where they will fly
      case 'shield': if (late > 0) L.at(K54.flare, STEEL, mx - dy * r, my + dx * r * 0.7, tall * 0.8, 4 + 9 * late, late, T * 3); break; // one glint on the rim of the shield
      case 'beetle': for (const s of [-1, 1]) { const x = e.x - dy * s * r * 1.1, y = fy + dx * s * r * 0.9; L.line(K54.bolt, STORM, x, y, tall * (0.9 + 0.3 * u), mx, my, tall * 0.35, 24, u, s); L.at(K54.flare, STORM, x, y, tall * (0.9 + 0.3 * u), 16 + 14 * late, u); } for (let i = 0; i < few(3); i++) { const a = i * 2.1 + Math.floor(T * 11) * 1.7; L.line(K54.bolt, STORM, e.x, fy, tall * 0.4, e.x + Math.cos(a) * r * 2, fy + Math.sin(a) * r * 1.6, 3, 16, u * 0.9, i * 0.3); } break;
      case 'boar': { const sx = e.x + dx * r * 2, sy = fy + dy * r * 2; for (let i = 0; i < few(4); i++) { const p = (T * 1.9 + i / 4) % 1, v = i % 2 ? 1 : -1; L.at(K54.smoke, 0xf4efe6, sx - dy * v * (5 + 26 * p) + dx * 20 * p, sy + dx * v * (5 + 22 * p) + dy * 14 * p, tall * 0.3 + 12 * p, 10 + 18 * p, u * (1 - p * p), 0, i * 0.4); }
        for (let i = 0; i < few(7); i++) { const p = (T * 2.2 + i / 7) % 1, q = r * 2 + p * 60, x = e.x - dx * q + (h1(i) - 0.5) * 50, y = fy - dy * q; if (i % 2) L.at(K54.rock, STONE, x, y, 130 * p * (1 - p), 11, u * (1 - p * p), p * 6, i * 0.3); else L.at(K54.smoke, DUST, x, y, 8, 22 + 18 * p, 0.9 * u * (1 - p), 0, i * 0.3); } break; } // steam from the snout, stones from the hooves
      case 'archer': { // v125: the bow is as wide as the archer is tall: the limbs bend back, the string goes back in a long V with the arrow on it
        const put = H.put(), h = tall * 0.56, q = 14 * u + 8 * late, W = 34, cx = e.x + dx * (r + 8), cy = fy + dy * (r + 6) + 16, up = h + 16, nx = cx - dx * q, ny = cy - dy * q;
        for (const v of [-1, 1]) { const ex = cx - dy * v * W - dx * (5 + 12 * u), ey = cy + dx * v * W * 0.8 - dy * (4 + 10 * u); // the tip of a limb, pulled back by the string
          for (let n = 0; n < 13; n++) { const g = n / 12, b = g * g * (5 + 12 * u); L.at(K54.glob, 0x7a3f14, cx - dy * v * W * g - dx * b, cy + dx * v * W * 0.8 * g - dy * b * 0.8, up, 7 - 3 * g, Math.min(1, u * 3), 0, 0.3); }
          L.line(K54.thread, 0xfffdf4, ex, ey, up, nx, ny, up, 3.4, u); }
        if (put && u > 0.15) put('harpoon', 0xd8a24a, cx + dx * (12 - q), cy + dy * (10 - q), up, 46, Math.atan2(dx, dy), Math.PI / 2, 0); if (late > 0) L.at(K54.flare, STEEL, cx + dx * (34 - q), cy + dy * (28 - q), up, 5 + 11 * late, late, T * 3); break; }
      case 'scorpion': { const h = tall * (1.05 + 0.25 * u); L.at(K54.flare, GEM, e.x - dx * 6, fy - dy * 6, h, 9 + 14 * u, u, T); L.at(K54.drop, GEM, e.x - dx * 6, fy - dy * 6, h - 16 - 20 * ((T * 2) % 1), 6, u * (1 - (T * 2) % 1)); break; }
      case 'crab': for (let i = 0; i < few(8); i++) { const p = (T * 1.6 + i / 8) % 1, a = i * 2.4; L.at(K54.glob, WATER, e.x + Math.cos(a) * (r * 1.9 * (1 - p) + 6), fy + Math.sin(a) * (r * 1.5 * (1 - p) + 4), tall * (0.1 + 0.95 * p), 5 + 3 * p, u * 0.95, 0, i * 0.12); } break; // water runs up the great claw
      case 'chanter': { gather(K54.flare, BRASS, e.x, fy, tall * 0.95, 6, 58, 7); L.at(K54.glow, BRASS, e.x, fy, tall * 0.95, 16 + 12 * late, 0.7 * u); break; }
      case 'gargoyle': for (let i = 0; i < few(5); i++) { const p = (T * 2.1 + i / 5) % 1, a = i * 1.26; L.line(K54.streak, 0xdfe6f2, e.x + Math.cos(a) * r * 1.5, fy + Math.sin(a) * r * 1.2, 4 + 40 * p, e.x + Math.cos(a) * r * 1.3, fy + Math.sin(a) * r, 34 + 60 * p, 5, 0.6 * u * (1 - p)); } break; // the air it climbs on
      case 'stag': { const h = tall * 1.02; L.line(K54.bolt, STORM, e.x - 17, fy, h, e.x + 17, fy, h + 6, 15, u, 0.2); for (let i = 0; i < 8; i++) { const a = Math.atan2(dy, dx) + i / 8 * TAU, q = 12 + r * 1.2 * u; L.at(K54.flare, STORM, e.x + Math.cos(a) * q, fy + Math.sin(a) * q * 0.85, h * (1 - 0.45 * u), 5 + 8 * u, u, T * 3 + i); } break; }
      default: L.at(K54.flare, BONE, mx, my, tall * 0.5, 8 + 14 * u, u);
    }
  }

  /** The moment a foe lets go. */
  function strike(e: FxFoe, R = 60) {
    const tall = H.tall(e), r = e.d.r, fy = e.y + r * 0.8, l = Math.hypot(e.vx ?? 0, e.vy ?? 1) || 1, dx = (e.vx ?? 0) / l, dy = (e.vy ?? 1) / l, a = Math.atan2(dy, dx), mx = e.x + dx * r, my = fy + dy * r * 0.8;
    switch (e.k) {
      case 'shard': H.cue('foeClaw', e.x, 0.8, 1.2); break;
      case 'hound': H.cue('foeClaw', e.x, 1, 0.8); dust(e.x, fy, r, 4); break;
      case 'imp': H.cue('foeFire', e.x, 0.7, 1.15); break;
      case 'spider': H.cue('foeWeb', e.x); dust(e.x, fy, r, 4); break;
      case 'sling': H.cue('foeAcid', e.x); spray(K54.glob, ACID, mx, my, tall * 0.7, 5, 90, 5, 0.4, 80, -420, a, 1.6); break;
      case 'serpent': H.cue('foeFire', e.x); spray(K54.flame, FIRE, mx, my, tall * 0.75, 7, 190, 15, 0.34, 20, 0, a, 1.1); break;
      case 'husk': quake(e.x, fy, R, 0xffb35a, 11); break;
      case 'brute': dust(e.x, fy, r * 1.6, 9); spray(K54.rock, STONE, e.x, fy, 6, 6, 120, 8, 0.5, 160, -520); break;
      case 'geode': H.cue('foeGem', e.x); mark(K54.ripple, GEM, e.x, fy, r, r * 2.6, 0.7, 0.26); break;
      case 'shield': H.cue('foeClaw', e.x, 0.9, 0.6); break;
      case 'beetle': H.cue('foeStorm', e.x, 0.9, 0.9); break;
      case 'boar': dust(e.x - dx * r, fy - dy * r, r * 1.4, 8); spray(K54.rock, STONE, e.x, fy, 6, 6, 170, 8, 0.45, 130, -520, a + Math.PI, 1.6); break;
      case 'archer': H.cue('foeBow', e.x); mote(K54.flare, STEEL, e.x + dx * (r + 14), fy + dy * (r + 10), tall * 0.62, 30, 0.12); break;
      case 'scorpion': H.cue('foeClaw', e.x, 1, 0.6); mark(K54.scorch, SAND, mx, my, 26, 30, 1, 0.9); spray(K54.rock, STONE, mx, my, 5, 6, 90, 7, 0.45, 170, -560); break;
      case 'crab': quake(e.x, fy, R, WATER, 5); spray(K54.glob, WATER, e.x, fy, 12, 30, R * 1.9, 8, 0.75, 380, -900); spray(K54.smoke, 0xcdeff5, e.x, fy, 14, 8, R * 1.3, 24, 0.45, 60, 0); mark(K54.ripple, WATER, e.x, fy, R * 0.3, R * 1.1, 0.4, 0.4); for (const s of [-1, 1]) mark(K54.crescent, 0xfff0e0, mx, my, 40, 46, 1, 0.22, a + s * 1.2); break;
      case 'chanter': H.cue('foeBell', e.x); mark(K54.ripple, BRASS, e.x, fy, r, 120, 0.6, 0.6); break;
      case 'gargoyle': H.cue('foeClaw', e.x, 0.8, 0.5); break;
      case 'stag': H.cue('foeStorm', e.x); mark(K54.ripple, STORM, e.x, fy, r, r * 3, 0.7, 0.28); mote(K54.glow, STORM, e.x, fy, tall, 60, 0.14); break;
    }
  }

  /** Every frame of a lunge, a charge or a dive. k: 0 at its start, 1 at its end. */
  function dash(e: FxFoe, k: number, dt: number, depth = 1) {
    const L = lightsOf(e), tall = H.tall(e), r = e.d.r, fy = e.y + r * 0.8, dx = e.vx ?? 0, dy = e.vy ?? 1, back = (q: number) => [e.x - dx * q, fy - dy * q] as const, often = rnd() < dt * 40 && !H.calm();
    const tail = (hue: number, h: number, w: number, a: number, len = 90) => { const [x, y] = back(len * Math.min(1, k * 4)); L.line(K54.streak, hue, x, y, h, e.x, fy, h, w, a); };
    if ((e.d.boss || e.d.mini) && worldAt(depth).body > 3) { // v133: what each of the six new bodies leaves along its run
      const b = worldAt(depth).body, side = (rnd() - 0.5) * r * 1.6, x = e.x - dx * r - dy * side, y = fy - dy * r + dx * side; for (const v of [-1, 1]) L.line(K54.streak, b === 7 ? GLASS : b === 9 ? 0xc05a7a : DUST, e.x - dx * 170 - dy * v * r * 0.8, fy - dy * 170 + dx * v * r * 0.8, 12, e.x - dy * v * r * 0.8, fy + dx * v * r * 0.8, 14, 30, 0.6);
      if (b === 7) for (let i = -2; i < 3; i++) L.at(K54.shard, i ? GLASS : 0xe6f2ff, e.x + dx * (r * 1.9 - Math.abs(i) * 20) - dy * i * 17, fy + dy * (r * 1.7 - Math.abs(i) * 18) + dx * i * 15, tall * 0.42, i ? 27 : 50, 1, Math.atan2(-dy * 0.8, dx) - Math.PI / 2, i * 0.17 + 0.5); // the spearhead flies before it
      if (b === 8) { const lx = e.x + dx * r * 4.9 - dy * r * 1.08, ly = fy + dy * r * 4.5 + dx * r * 0.95; L.line(K54.streak, 0xfff1d6, lx - dx * 120, ly - dy * 120, tall * 0.3, lx, ly, tall * 0.3, 15, 0.9); L.at(K54.flare, 0xffffff, lx, ly, tall * 0.30, 24, 1, e.t * 3); } // the point of the lance draws a line
      if (often) { if (b === 7) mote(K54.shard, GLASS, x, y, 24, 17, 0.5, -dx * 60, -dy * 60, 90, -420, rnd() * 6); else if (b === 9) mote(K54.smoke, 0x8a3050, x, y, 40, 30, 0.6, 0, 0, 20, 0, 0, 0.8); else { mote(K54.smoke, b === 8 ? 0xe6e2da : b === 4 ? 0x3a302a : DUST, x, y, 12, 40, 0.65, 0, 0, 40, 0, 0, 0.9); mote(K54.rock, STONE, x, y, 4, 10, 0.55, -dx * 120, -dy * 110, 190, -560, rnd() * 6); if (b === 8 || b === 4) mote(K54.flare, 0xffb35a, x, y, 5, 12, 0.35, -dx * 160 + (rnd() - 0.5) * 120, -dy * 160, 110, -460); if (rnd() < 0.4) mark(K54.scorch, b === 4 ? EMBER : 0x8d8272, x, y, 26, 32, 0.8, 1.1, rnd() * 6); } }
      return; }
    switch (e.k) {
      case 'shard': for (const s of [-1, 1]) L.line(K54.streak, GEM, e.x - dx * 54 - dy * s * r * 0.8, fy - dy * 54 + dx * s * r * 0.7, tall * 0.5, e.x - dy * s * r * 0.8, fy + dx * s * r * 0.7, tall * 0.42, 8, 0.9); break;
      case 'hound': jaws(e.x + dx * r * 1.7, fy + dy * r * 1.5, tall, 1, 1); tail(GEM, tall * 0.55, 15, 0.8, 110); break;
      case 'imp': tail(FIRE, tall * 0.6, 16, 0.8); if (often) mote(K54.flame, FIRE, e.x, fy, tall * 0.45, 17, 0.4, 0, 0, 26); break;
      case 'spider': L.line(K54.thread, 0xf4f6ff, e.x, fy, tall * 0.4, e.x + dx * 200 * (1 - k), fy + dy * 200 * (1 - k), 4, 3.2, 1 - k * 0.5); break;
      case 'shield': L.on(K54.crescent, BRASS, e.x + dx * r * 0.5, fy + dy * r * 0.5, r * 2.3, 1, Math.atan2(dy, dx)); if (often) mote(K54.flare, BRASS, e.x + dx * r, fy + dy * r, 8, 9, 0.25, (rnd() - 0.5) * 120, (rnd() - 0.5) * 90, 70, -300); break;
      case 'beetle': { for (let i = 0; i < 5; i++) { const v = i - 2, q = 60 + (i % 2) * 44; L.line(K54.bolt, STORM, e.x - dx * q - dy * v * 24, fy - dy * q + dx * v * 22, 4, e.x + dx * r * 0.6 - dy * v * r * 0.45, fy + dy * r * 0.6 + dx * v * r * 0.4, tall * 0.9, 18, 0.95, i * 0.4); } L.at(K54.glow, 0x3a7cff, e.x + dx * r, fy + dy * r, tall * 0.4, r * 1.6, 0.6); if (often) mote(K54.flare, STORM, e.x + (rnd() - 0.5) * r * 2, fy, 10, 10, 0.25, 0, 0, 90, -300); break; }
      case 'boar': if (often) { const [x, y] = back(r); mote(K54.smoke, DUST, x, y, 10, 30, 0.6, 0, 0, 30, 0, 0, 0.9); mote(K54.rock, STONE, x + (rnd() - 0.5) * 24, y, 4, 7, 0.5, -dx * 90, -dy * 80, 150, -520, rnd() * 6); } tail(BONE, tall * 0.42, 18, 0.55, 120); break;
      case 'gargoyle': tail(0xdfe6f2, tall * 0.6, 22, 0.75, 130); break;
      default: tail(BONE, tall * 0.5, 14, 0.5);
    }
  }
  /** The shadow under a body that is coming down, so the eye finds the spot. k: 0..1 */
  function shadow(x: number, y: number, r: number, k: number) { H.lights().on(K54.shade, 0, x, y, r * (1.25 - 0.35 * k), 0.25 + 0.55 * k); }
  /** A lunge, a charge, a dive or a jump is over. hit: it reached the hero. */
  function land(e: FxFoe, R: number, hit: boolean) {
    const tall = H.tall(e), r = e.d.r, fy = e.y + r * 0.8, dx = e.vx ?? 0, dy = e.vy ?? 1, x = e.x + dx * (r + 12), y = fy + dy * (r + 10), a = Math.atan2(-dy * 0.8, dx), top = y + 34, up = tall * 0.45 + 34; // top, up: the same place on the picture, but in front of the hero, so that the bite is seen
    switch (e.k) {
      case 'shard': mark(K54.claw, GEM, x, top, 34, 44, 1, 0.34, a * 0.4, up); mark(K54.claw, 0xffe9ff, x, top + 1, 22, 28, 1, 0.2, a * 0.4 + 0.12, up); break;
      case 'hound': for (const s of [-1, 1]) for (let i = -1; i < 2; i++) mote(K54.shard, BONE, x + i * 13, top, up + s * 32, 17, 0.26, 0, 0, -s * 120, 0, s > 0 ? Math.PI : 0); mote(K54.smoke, 0x3a1030, x, top - 1, up, 34, 0.24, 0, 0, 0, 0, 0, 0.9); mote(K54.flare, GEM, x, top + 1, up, 26, 0.18); break; // two rows of teeth shut
      case 'imp': spray(K54.flame, FIRE, x, y, 14, 6, 100, 16, 0.4, 70, 0); break;
      case 'spider': mark(K54.claw, 0xf4f6ff, x, y, 24, 28, 0.9, 0.2, 0.6, tall * 0.4); break;
      case 'brute': quake(e.x, fy, R, 0xffa24a, 16); H.cue('slam', e.x, 1, 0.85); break;
      case 'gargoyle': quake(e.x, fy, R, 0xc9d2e2, 9); mark(K54.claw, 0xdfe6f2, e.x, fy, 40, 46, 1, 0.26, 0.3, tall * 0.4); H.cue('slam', e.x, 0.8, 1.2); break;
      case 'shield': mark(K54.crescent, BRASS, e.x, fy, r * 2.2, r * 3.4, 0.9, 0.24, Math.atan2(dy, dx)); mote(K54.flare, 0xfff3d6, x, top, up, hit ? 52 : 26, 0.16); spray(K54.flare, BRASS, x, top, up, hit ? 10 : 4, 210, 9, 0.32, 60, -420); H.cue('slam', e.x, 0.5, 1.6); break;
      case 'beetle': mark(K54.scorch, STORM, e.x, fy, r * 1.4, r * 1.5, 0.8, 0.7); break;
      case 'boar': dust(e.x, fy, r * 1.5, 8); break;
    }
    if (hit) mote(K54.flare, BONE, H.hero.x, H.hero.y, 40, 34, 0.14);
  }

  interface ShotLike extends At { vx: number; vy: number; r: number; life: number; foe?: boolean; fs?: FoeShot; seed?: number }
  const LIFE = 4;
  /** One foe shot, at `age` seconds of its flight. */
  function shot(s: ShotLike, age = LIFE - s.life) {
    const L = H.lights(), k = s.fs ?? 'gem', hue = SHOT_HUE[k], l = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / l, dy = s.vy / l, h = 34, R = s.r, T = H.calm() ? 0 : now, sd = s.seed ?? 0, run = Math.min(1, age / 0.12) * c01(s.life / 0.25), put = H.put(), a = Math.atan2(-dy * 0.8, dx), show = Math.min(1, R / 6);
    if (R < 0.5) return; L.on(K54.shade, 0, s.x, s.y, R * 1.7, 0.55 * show);
    const tail = (w: number, len: number, al: number, c = hue) => { if (run > 0.05) L.line(K54.streak, c, s.x - dx * len * run, s.y - dy * len * run, h, s.x, s.y, h, w, al); };
    switch (k) {
      case 'fire': tail(R * 1.5, 62, 0.8); for (let i = 3; i >= 0; i--) L.at(K54.flame, i ? FIRE : 0xffc05a, s.x - dx * i * 11 * run, s.y - dy * i * 11 * run, h + 5 + i * 2, R * (2 - i * 0.32), 1 - i * 0.14, Math.sin(T * 9 + i + sd * 9) * 0.25, sd + i * 0.21); L.at(K54.glow, FIRE, s.x, s.y, h, R * 2.6, 0.5); break;
      case 'gem': tail(R * 1.1, 46, 0.7); L.at(K54.smoke, 0x5a14b8, s.x, s.y - 1, h, R * 1.7, 1, 0, sd); L.at(K54.shard, 0x7a1fe0, s.x, s.y, h, R * 2.7, 1, a - Math.PI / 2 + Math.sin(T * 7 + sd * 9) * 0.35, sd); L.at(K54.shard, 0xa845ff, s.x, s.y, h, R * 1.5, 1, a + Math.PI / 2, sd); break;
      case 'glass': tail(R, 54, 0.6); for (let i = 0; i < 3; i++) L.at(K54.shard, i ? hue : 0xbfe4ff, s.x - dx * i * 5, s.y - dy * i * 5, h, R * (2.2 - i * 0.4), 1, a - Math.PI / 2 + (i - 1) * 0.5, sd + i); L.at(K54.flare, 0xffffff, s.x + dx * R, s.y + dy * R, h, R * 0.9, 0.5 + 0.5 * Math.sin(T * 14 + sd * 9)); break;
      case 'bolt': tail(R * 0.5, 60, 0.45, 0xd8b98a); if (put && show === 1) put('harpoon', 0xd8a24a, s.x, s.y, h, 42, Math.atan2(dx, dy), Math.PI / 2, 0); else L.line(K54.thread, 0xc9a06a, s.x - dx * 22, s.y - dy * 22, h, s.x + dx * 8, s.y + dy * 8, h, 3, 1); break;
      case 'storm': { L.at(K54.glow, hue, s.x, s.y, h, R * 2.6, 0.35); L.at(K54.glow, 0x2f6cff, s.x, s.y, h, R * 1.7, 0.8); L.at(K54.flare, hue, s.x, s.y, h, R * 1.5, 1, T * 6 + sd * 9); for (let i = 0; i < 2; i++) { const b = T * 7 + sd * 9 + i * 2.6; L.line(K54.bolt, STORM, s.x + Math.cos(b) * R * 1.9, s.y + Math.sin(b) * R * 1.6, h + Math.sin(b * 1.3) * R, s.x - dx * 26 * run, s.y - dy * 26 * run, h, R * 0.9, 1, sd + i); } break; }
      case 'void': L.at(K54.smoke, 0x3a2466, s.x - dx * 12 * run, s.y - dy * 12 * run, h, R * 2, 0.8, 0, sd); tail(R * 1.4, 56, 0.6); L.at(K54.hole, hue, s.x, s.y, h, R * 2.2, 1, 0, sd); break;
      case 'slag': tail(R * 1.6, 58, 0.8); L.at(K54.glow, hue, s.x, s.y, h, R * 2.6, 0.6); L.at(K54.rock, 0x4a3530, s.x, s.y, h, R * 1.5, 1, T * 4 + sd * 9, sd); L.at(K54.flame, 0xffb04a, s.x, s.y, h + 6, R * 1.35, 0.9, a, sd); for (let i = 1; i < 3; i++) L.at(K54.glob, 0xff8a2c, s.x - dx * i * 17 * run, s.y - dy * i * 17 * run, h - i * 9, R * (0.55 - i * 0.12), 1, 0, sd + i); break;
      case 'ghost': for (let i = 3; i > 0; i--) L.at(K54.smoke, hue, s.x - dx * i * 12 * run - dy * Math.sin(T * 6 + i) * 5, s.y - dy * i * 12 * run + dx * Math.sin(T * 6 + i) * 5, h, R * (1.7 - i * 0.28), 0.75 - i * 0.14, 0, sd + i * 0.3); L.at(K54.glow, hue, s.x, s.y, h, R * 2.2, 0.35); L.at(K54.eye, hue, s.x, s.y, h, R * 1.6, 1, 0, sd); break;
      case 'rivet': tail(R * 1.1, 78, 0.95); L.at(K54.glow, 0xff7a1e, s.x - dx * 6, s.y - dy * 6, h, R * 2, 0.75); L.at(K54.rock, 0x565d6a, s.x, s.y, h, R * 1.35, 1, a, sd); L.at(K54.glob, 0xff8a2c, s.x + dx * R * 0.9, s.y + dy * R * 0.9, h, R * 0.6, 1, 0, sd); break;
      case 'fang': for (let i = 1; i < 5; i++) L.at(K54.glob, ACID, s.x - dx * i * 13 * run - dy * Math.sin(T * 8 + i + sd * 9) * 3, s.y - dy * i * 13 * run + dx * Math.sin(T * 8 + i + sd * 9) * 3, h - i * 2.4, R * (0.72 - i * 0.12), 0.95, 0, sd + i * 0.2); tail(R * 1.9, 84, 0.85, 0x7d9e24); L.at(K54.glow, 0xb4e84a, s.x, s.y, h, R * 2.6, 0.7); L.at(K54.tooth, BONE, s.x, s.y, h, R * 2.5, 1, a - Math.PI / 2, sd); break; // a bone tooth, wet with acid
      case 'brood': { // a small moth of the brood: four wings that beat, a lit body, dust off the scales behind it
        for (let i = 1; i < 6; i++) L.at(K54.smoke, i % 2 ? 0xa8405e : 0xd9a24a, s.x - dx * i * 11 * run - dy * Math.sin(T * 9 + i * 2 + sd * 9) * 5, s.y - dy * i * 11 * run + dx * Math.sin(T * 9 + i * 2 + sd * 9) * 5, h - i, R * (1.05 - i * 0.14), 0.75 - i * 0.12, 0, sd + i * 0.3);
        L.at(K54.glow, 0xffa9b8, s.x, s.y, h - 2, R * 3.2, 0.6); for (const g of [1, 2]) L.at(K54.moth, 0x5a1830, s.x - dx * g * 24 * run - dy * Math.sin(T * 7 + g * 2 + sd * 20) * 12, s.y - dy * g * 24 * run + dx * Math.sin(T * 7 + g * 2 + sd * 20) * 12, h - 5 * g, R * (1.7 - 0.35 * g) * run, 0.9, a - Math.PI / 2 + Math.sin(T * 8 + g + sd * 30) * 0.5, sd + g * 0.31); { const v = (h1(sd * 9, 2) - 0.5) * 22 * run; L.at(K54.moth, h1(sd * 9) < 0.5 ? 0x8e2a40 : 0x6e2036, s.x - dy * Math.sin(T * 6 + sd * 40) * 8 + dx * v, s.y + dx * Math.sin(T * 6 + sd * 40) * 8 + dy * v, h + 16 * Math.sin(T * 5 + sd * 30), R * (2.5 + 0.8 * h1(sd * 9, 5)), 1, a - Math.PI / 2 + Math.sin(T * 6 + sd * 40) * 0.6, sd); }; break; }
      case 'venom': for (let i = 1; i < 4; i++) L.at(K54.glob, hue, s.x - dx * i * 12 * run, s.y - dy * i * 12 * run, h - i * i * 1.4, R * (0.85 - i * 0.18), 0.95, 0, sd + i * 0.2); L.at(K54.glow, hue, s.x, s.y, h, R * 2.4, 0.4); L.at(K54.glob, hue, s.x, s.y, h, R * 1.5, 1, 0, sd); break;
    }
  }
  /** A shot ends: on the hero, on a pillar. */
  function burst(s: ShotLike) {
    const k = s.fs ?? 'gem', hue = SHOT_HUE[k], x = s.x, y = s.y;
    if (k === 'fire' || k === 'slag') { spray(K54.flame, hue, x, y, 28, 6, 110, 15, 0.35, 50, 0); mote(K54.smoke, 0x6a5f58, x, y, 34, 18, 0.5, 0, 0, 50); }
    else if (k === 'gem' || k === 'glass') spray(K54.shard, hue, x, y, 32, 6, 150, 10, 0.4, 110, -480);
    else if (k === 'fang') { spray(K54.tooth, BONE, x, y, 30, 5, 130, 9, 0.4, 110, -480); spray(K54.glob, ACID, x, y, 28, 4, 110, 5, 0.4, 90, -480); }
    else if (k === 'brood') { spray(K54.shard, 0xc23a66, x, y, 32, 5, 90, 8, 0.5, 60, -160); mote(K54.smoke, 0xb8486e, x, y, 32, 26, 0.55, 0, 0, 24); }
    else if (k === 'venom') spray(K54.glob, hue, x, y, 30, 7, 120, 6, 0.45, 110, -560);
    else if (k === 'bolt' || k === 'rivet') spray(K54.flare, 0xffd9a0, x, y, 34, 5, 170, 8, 0.25, 80, -400);
    else if (k === 'storm') { for (let i = 0; i < 3; i++) mote(K54.flare, hue, x + (rnd() - 0.5) * 24, y, 24 + rnd() * 24, 14, 0.2); mark(K54.scorch, hue, x, y, 26, 28, 0.8, 0.5); }
    else { mote(K54.smoke, hue, x, y, 34, 26, 0.45, 0, 0, 20); mark(K54.ripple, hue, x, y, 8, 40, 0.6, 0.25); }
  }

  interface HazLike extends At { r: number; t: number; t0: number; k: string; sx?: number; sy?: number; sh?: number; seed?: number }
  /** What is on its way to a spot, by air or under the floor. hue: the guardian's own light. */
  function haz(z: HazLike, hue: number) {
    if (z.t > z.t0) return; const L = H.lights(), put = H.put(), k = 1 - z.t / z.t0, sd = z.seed ?? 0, calm = H.calm(), sx = z.sx ?? z.x, sy = z.sy ?? z.y;
    if (z.k === 'glob') { // thrown high; its shadow runs along the floor under it
      const x = sx + (z.x - sx) * k, y = sy + (z.y - sy) * k, h = (z.sh ?? 40) * (1 - k) + 6 + Math.sin(Math.PI * k) * 150; L.on(K54.shade, 0, x, y, 20 + 8 * k, 0.4 + 0.3 * k); shadow(z.x, z.y, z.r * (0.35 + 0.5 * k), 0.4 * k);
      for (let i = 3; i > 0; i--) { const q = Math.max(0, k - i * 0.035); L.at(K54.glob, ACID, sx + (z.x - sx) * q, sy + (z.y - sy) * q, (z.sh ?? 40) * (1 - q) + 6 + Math.sin(Math.PI * q) * 150, 10 - i * 2, 0.95, 0, sd + i * 0.2); } L.at(K54.glow, ACID, x, y, h, 38, 0.45); L.at(K54.glob, ACID, x, y, h, 19, 1, 0, sd); return; }
    if (z.k === 'net') { // a bundle of web, thrown high, that opens as it comes down
      const x = sx + (z.x - sx) * k, y = sy + (z.y - sy) * k, h = (z.sh ?? 60) * (1 - k) + 8 + Math.sin(Math.PI * k) * 64; shadow(z.x, z.y, z.r * (0.4 + 0.5 * k), 0.4 * k); const ob = c01((k - 0.42) / 0.46); L.at(K54.glow, 0xffc070, x, y - 1, h, 34 + 16 * ob, 0.35);
      if (!calm) for (let i = 0; i < 7; i++) { const lag = 0.10 + 0.05 * (i % 3), q = Math.max(0, k - lag), w = (i - 3) * 5, X = sx + (z.x - sx) * q, Y = sy + (z.y - sy) * q, Hh = (z.sh ?? 60) * (1 - q) + 8 + Math.sin(Math.PI * q) * 64; L.line(K54.thread, i % 2 ? 0xfaf6ee : 0xd9d0bf, X + w * 1.6 + Math.sin(now * 11 + i * 2) * 5, Y, Hh + Math.cos(now * 9 + i) * 6, x + w * 0.5, y, h, 1.6 + (i % 3) * 0.6, 0.8); } if (!calm) for (const v of [-1, 1]) L.line(K54.thread, 0xe6dfcf, sx + v * 9, sy, z.sh ?? 60, x + v * 4, y, h, 2.2, 0.75 * (1 - ob)); /* wet strands drawn out behind it, two still at the fangs */ if (ob < 1) L.at(K54.shade, 0, x, y, h, 40 * (1 - ob * 0.8), 0.6); if (ob < 1) L.at(K54.silk, 0xe9e2d4, x, y + 1, h, 21 * (1 - ob * 0.55), 1 - ob * 0.35, calm ? 0 : now * 9, sd); if (ob > 0) { L.at(K54.shade, 0, x, y - 2, h, (14 + z.r * 0.8 * ob) * 1.05, 0.28); L.at(K54.web, 0xfaf4e6, x, y, h, 14 + z.r * 0.95 * ob, 1, calm ? 0 : now * 2.4, sd); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + (calm ? 0 : now * 2.4), q = (14 + z.r * 0.95 * ob); L.line(K54.thread, 0xe6dfcf, x + Math.cos(a) * q, y, h + Math.sin(a) * q, sx + (x - sx) * 0.55, sy + (y - sy) * 0.55, h * 0.75 + 12, 1.8, 0.55 * (1 - ob * 0.6)); } } /* it spins open on its way, trailing the threads it was thrown by */; for (let i = 1; i < 6; i++) { const q = k - i * 0.05; if (q > 0) L.at(K54.silk, 0xcfc7b6, sx + (z.x - sx) * q, sy + (z.y - sy) * q, (z.sh ?? 60) * (1 - q) + 8 + Math.sin(Math.PI * q) * 64, 6 - i * 0.8, 0.9, i, sd + i * 0.1); } L.line(K54.thread, SPILL_HUE.web, x, y, h, sx + (z.x - sx) * Math.max(0, k - 0.2), sy + (z.y - sy) * Math.max(0, k - 0.2), h * 0.92 + 8, 2.4, 0.8); return; }
    if (z.k === 'sting') { // it runs under the floor from the tail to the spot: plates jump along its way, then the place itself shakes
      const u = c01(k / 0.72), x = sx + (z.x - sx) * u, y = sy + (z.y - sy) * u; for (let i = 0; i < 7; i++) { const q = u - i * 0.05; if (q <= 0) continue; const px = sx + (z.x - sx) * q, py = sy + (z.y - sy) * q; L.on(K54.scorch, SAND, px, py, 34 - i * 2.4, 1 - i * 0.12, i, sd + i * 0.31); }
      if (u < 1) for (let i = 0; i < few(4); i++) { const p = (now * 4 + i / 4) % 1; L.at(K54.rock, STONE, x + (h1(i, sd) - 0.5) * 30, y + (h1(i, sd + 1) - 0.5) * 22, 34 * p * (1 - p) * 3, 8, 1 - p * 0.4, p * 5, i * 0.23); }
      else { const v = c01((k - 0.72) / 0.28); L.on(K54.scorch, SAND, z.x, z.y, z.r * (0.5 + 0.45 * v), 1, 0, sd); for (let i = 0; i < few(6); i++) { const a = i * 1.05; L.at(K54.rock, STONE, z.x + Math.cos(a) * z.r * 0.6, z.y + Math.sin(a) * z.r * 0.5, calm ? 6 : 5 + 9 * Math.abs(Math.sin(now * 26 + i * 2)), 8, 1, i, i * 0.19); } } return; }
    if (z.k === 'bell') { // a great bell hangs over the spot, swings once and falls
      const f = c01((k - 0.62) / 0.38), h = 250 * (1 - f * f), u = ss(k / 0.25); shadow(z.x, z.y, z.r, k); L.on(K54.ripple, BRASS, z.x, z.y, z.r * (1.1 - 0.5 * ((k * 3) % 1)), 0.4 * u); L.at(K54.glow, BRASS, z.x, z.y, h + 40, 70, 0.5 * u);
      if (put) put('bell', 0xa8702c, z.x, z.y, h, 92 * u, 0.3, 0, calm || f > 0 ? 0 : 0.28 * Math.sin(k * 16)); else L.at(K54.orb, BRASS, z.x, z.y, h + 30, 34 * u, 1); return; }
    if (z.k === 'fall') { // rock from the ceiling: it is seen falling all the way, and its shadow tightens
      const u = c01(z.t / Math.min(0.6, z.t0)), h = 520 * (1 - (1 - u) ** 2); shadow(z.x, z.y, z.r, k); L.on(K54.glow, hue, z.x, z.y, z.r * 0.8, 0.35 * k); if (u < 1 || z.t0 <= 0.6) { if (put) put('frost', hue, z.x, z.y, h + z.r * 1.2, z.r * 1.35, sd * 6, Math.PI); else L.at(K54.shard, hue, z.x, z.y, h + 30, z.r * 0.8, 1, Math.PI); L.line(K54.streak, hue, z.x, z.y, h + 190, z.x, z.y, h + 50, 16, 0.6); } return; }
    // crag and blast: the floor gives way from below, in the guardian's own light
    L.on(K54.scorch, hue, z.x, z.y, z.r * (0.45 + 0.55 * out3(k)), 0.4 + 0.6 * k, 0, sd); const n = few(z.k === 'blast' ? 7 : 2); for (let i = 0; i < n; i++) { const a = i / n * TAU + sd * 6; L.at(K54.rock, STONE, z.x + Math.cos(a) * z.r * 0.7, z.y + Math.sin(a) * z.r * 0.6, 4 + (calm ? 6 : 14 * k * Math.abs(Math.sin(now * 22 + i * 2))), 8, k, i, i * 0.19); }
  }
  /** It arrives. */
  function arrive(z: HazLike) {
    if (z.k === 'glob') { spray(K54.glob, ACID, z.x, z.y, 10, 12, 170, 7, 0.5, 170, -640); mark(K54.ripple, ACID, z.x, z.y, 10, z.r * 1.2, 0.8, 0.28); H.cue('foeAcid', z.x, 1.1, 0.8); }
    else if (z.k === 'net') { mark(K54.ripple, 0xdfe4ff, z.x, z.y, 10, z.r * 1.2, 0.7, 0.26); H.cue('foeWeb', z.x, 1.1, 0.8); }
    else if (z.k === 'sting') { const put = H.put(); mark(K54.scorch, SAND, z.x, z.y, z.r, z.r, 1, 1); spray(K54.rock, STONE, z.x, z.y, 8, 8, 150, 9, 0.5, 230, -680); if (put) stings.push({ x: z.x, y: z.y, r: z.r, t: 0, seed: z.seed ?? 0 }); else for (let i = 0; i < 3; i++) fang(GEM, z.x + (i - 1) * 20, z.y, 34, (i - 1) * -0.25); H.cue('foeGem', z.x, 1.2, 0.7); }
    else if (z.k === 'bell') { bells.push({ x: z.x, y: z.y, r: z.r, t: 0, seed: 0 }); quake(z.x, z.y, z.r, BRASS, 6); mark(K54.ripple, BRASS, z.x, z.y, 20, z.r * 2.1, 0.8, 0.5); H.cue('foeBell', z.x, 1.2, 0.8); }
  }
  interface Stay extends At { r: number; t: number; seed: number }
  const stings: Stay[] = [], bells: Stay[] = [], STING = 0.6, BELL = 0.75;

  /** Ground that still harms. The red edge is the one red thing a foe leaves. */
  function spill(z: Spill) {
    const L = H.lights(), age = z.t0 - z.t, r = z.r * 1.4 * (0.35 + 0.65 * out3(age / 0.25)), a = c01(z.t / 0.5);
    if (z.k === 'acid') { L.on(K54.pool, ACID, z.x, z.y, r, a, 0, z.seed); const p = (now * 1.1 + z.seed * 7) % 1; if (!H.calm()) L.at(K54.smoke, ACID, z.x + (z.seed - 0.5) * z.r, z.y, 8 + 34 * p, 12 + 10 * p, 0.35 * a * (1 - p), 0, z.seed); }
    else if (z.k === 'web') { L.on(K54.shade, 0, z.x + 5, z.y + 8, r * 0.95, 0.34 * a); L.on(K54.web, SPILL_HUE.web, z.x, z.y, r, a, z.seed * 3, z.seed); }
    else { L.on(K54.ember, EMBER, z.x, z.y, r, a, 0, z.seed); for (let i = 0; i < 5; i++) { const b = i * 2.4 + z.seed * 6, q = z.r * (0.15 + 0.6 * h1(i, z.seed)); L.at(K54.flame, i % 2 ? FIRE : 0xffa83a, z.x + Math.cos(b) * q, z.y + Math.sin(b) * q * 0.8, 15, (13 + 7 * h1(i + 5, z.seed)) * (0.5 + 0.5 * a), 0.95 * a, 0, z.seed + i * 0.27); } }
  }
  /** v133: an act that goes on for a while: k: 0..1 of it, (dx, dy): where it is turned. */
  function hold(e: FxFoe, act: string, k: number, dt: number, dx: number, dy: number) {
    const L = lightsOf(e), tall = H.tall(e), r = e.d.r, fy = e.y + r * 0.8, mx = e.x + dx * r * 1.0, my = fy + dy * r * 0.8, calm = H.calm();
    if (act === 'bellows') { // a tongue of fire as long as its reach: small and white at the grate, wide and red at the end
      const n = calm ? 8 : 26, on = Math.min(1, k * 8) * c01((1 - k) * 8); for (let i = 0; i < n; i++) { const p = ((calm ? 0 : now * 2.1) + i / n) % 1, q = -34 + 354 * p * on, side = Math.sin(i * 2.4 + (calm ? 0 : now * 5)) * 62 * p; L.at(K54.flame, p < 0.25 ? 0xffd27a : p < 0.6 ? FIRE : EMBER, mx + dx * q - dy * side, my + dy * q + dx * side, tall * 0.40 * (1 - p) + 16, (19 + 40 * p) * on, 1 - p * p * 0.6, Math.sin(i * 1.7 + (calm ? 0 : now * 6)) * 0.4, i * 0.13); if (i % 3 === 0) L.at(K54.smoke, 0x3a2620, mx + dx * q - dy * side, my + dy * q + dx * side, 60 + 50 * p, 46 * p + 10, 0.85 * p * on, 0, i * 0.2); }
      L.line(K54.streak, 0xffb45a, mx + dx * 270 * on, my + dy * 270 * on, 14, mx, my, tall * 0.42, 66, 0.9 * on); L.line(K54.streak, 0xfff0c8, mx + dx * 120 * on, my + dy * 120 * on, 22, mx, my, tall * 0.42, 22, on);
      L.at(K54.glow, FIRE, mx + dx * 60, my + dy * 60, 40, 110 * on, 0.55); L.on(K54.glow, EMBER, mx + dx * 170, my + dy * 170, 170 * on, 0.4); if (!calm && rnd() < dt * 14) { const q = 90 + 210 * rnd(); mark(K54.glow, EMBER, mx + dx * q, my + dy * q, 46, 30, 0.45, 1.1); } if (!calm && rnd() < dt * 60) mote(K54.glob, 0xff9a3a, mx + dx * 200 * rnd(), my + dy * 200 * rnd(), 30, 3 + 3 * rnd(), 0.6, dx * 160, dy * 160, 130, -260); }
    else if (act === 'coil') { if (!calm && rnd() < dt * 80) { const v = rnd() - 0.5; mote(K54.smoke, rnd() < 0.5 ? 0xcfc4ac : DUST, e.x - dx * r - dy * v * 90, fy - dy * r + dx * v * 90, 8, 26 + 22 * rnd(), 0.75, -dy * v * 80, dx * v * 80, 26, 0, 0, 0.75); mote(K54.glob, ACID, e.x - dx * r, fy - dy * r, 20, 6, 0.5, -dx * 60, -dy * 60, 90, -420); } if (!calm && rnd() < dt * 26) { const w = 14 + 20 * rnd(); mark(K54.splat, 0x5f7d1c, e.x - dx * r * 1.2 + (rnd() - 0.5) * 44, fy - dy * r * 1.2 + (rnd() - 0.5) * 34, w, w * 1.25, 0.9, 1.5, rnd() * 6); } L.line(K54.streak, 0x7d9e24, e.x - dx * 150, fy - dy * 150, 8, e.x, fy, 10, 26, 0.5); }
    else if (act === 'beat') { const b = calm ? 0.4 : Math.exp(-((k * 4) % 1) * 5); L.at(K54.glow, HEART, e.x, fy + 6, tall * 0.68, 40 + 34 * b, 0.25 + 0.3 * b); { const ang = Math.atan2(-(fy - H.hero.y) * 0.8, e.x - H.hero.x) + Math.PI; for (let i = 0; i < 4; i++) { const p = ((calm ? 0.2 : k * 4) + i / 4) % 1; const wx = H.hero.x + (e.x - H.hero.x) * p, wy = H.hero.y + (fy - H.hero.y) * p, wh = 30 + (tall * 0.68 - 30) * p, ws = 124 - 74 * p, wa = Math.sin(Math.PI * p); L.at(K54.crescent, 0xb01848, wx, wy, wh, ws * 1.10, 0.8 * wa, ang); L.at(K54.crescent, 0xff6f98, wx, wy + 1, wh, ws, 0.55 * wa, ang); L.at(K54.crescent, 0xffd9e4, wx, wy + 2, wh, ws * 0.93, 0.22 * wa, ang); } } // each beat is a wave that runs in to the heart
      const hx = H.hero.x, hy = H.hero.y; for (let i = 0, n = few(34); i < n; i++) { const p = ((calm ? 0.3 : now * 1.25) + h1(i)) % 1, v = (h1(i, 4) - 0.5) * 2, wd = (70 * (1 - p) + 8) * v, l = Math.hypot(e.x - hx, fy - hy) || 1, nx = -(fy - hy) / l, ny = (e.x - hx) / l, st = -0.35 + 1.35 * p, X = hx + (e.x - hx) * st + nx * wd, Y = hy + (fy - hy) * st + ny * wd, hh = 14 + tall * 0.6 * p * p, al = Math.sin(Math.PI * p); if (i % 3) L.line(K54.streak, i % 2 ? 0xd86a8c : 0xe0b070, X - (e.x - hx) / l * 46, Y - (fy - hy) / l * 46, hh, X, Y, hh + 6, 9, 0.75 * al); else L.at(K54.smoke, 0x8a3050, X, Y, hh, 20 + 14 * (1 - p), 0.8 * al, 0, i * 0.13); } for (let i = 0; i < 3; i++) { const p = ((calm ? 0.2 : now * 1.6) + i / 3) % 1; L.at(K54.flare, HEART, hx + (e.x - hx) * p, hy + (fy - hy) * p, 36 + (tall * 0.68 - 36) * p + 14 * Math.sin(p * 9 + i), 13 * Math.sin(Math.PI * p), 1, p * 4 + i); L.line(K54.thread, HEART, hx + (e.x - hx) * i / 3, hy + (fy - hy) * i / 3, 36 + (tall * 0.68 - 36) * i / 3, hx + (e.x - hx) * (i + 1) / 3, hy + (fy - hy) * (i + 1) / 3, 36 + (tall * 0.68 - 36) * (i + 1) / 3, 3 + 4 * b, 0.35 + 0.5 * b); } L.line(K54.streak, 0xd03a64, hx, hy, 34, e.x, fy, tall * 0.66, 20 + 22 * b, 0.65); }
  }
  /** v133: a heavy blow of one of the six new bodies: the hall answers with what that body is made of. False: an old body, guardfx.ts answers. */
  function smash(e: FxFoe, r: number, depth: number) {
    const b = worldAt(depth).body, x = e.x, y = e.y + e.d.r * 0.5; if (b < 4) return false;
    quake(x, y, r, b === 4 ? 0xff6a1e : b === 5 ? 0x9ad04a : b === 9 ? HEART : 0xffc98a, 16, 9, 0x8d8272); mark(K54.ripple, BONE, x, y, r * 0.35, r * 1.3, 0.35, 0.4); { const l = Math.hypot(H.hero.x - x, H.hero.y - y) || 1, q = b === 4 || b === 8 ? Math.min(l, e.d.r * 1.7) : 0; mark(K54.crack, b === 4 ? 0xff7a2c : b === 5 ? 0x86a83a : b === 9 ? 0xff6a8c : b === 7 ? 0xb9a0ff : 0x8a7a68, x + (H.hero.x - x) / l * q, y + (H.hero.y - y) / l * q, r * 0.72, r * 0.9, 1, 2.6, rnd() * 6); }
    if (b === 4) { for (let i = 0, n = few(30); i < n; i++) { const a = i * 2.4 + rnd() * 0.5, q = r * (0.75 + 0.45 * h1(i)), z = h1(i, 2), s = 24 + 84 * z * z, fist = i % 5 > 1, X_ = fist ? H.hero.x - x : 0, Y_ = fist ? H.hero.y - y : 0, d_ = Math.hypot(X_, Y_) || 1, b_ = Math.min(d_, e.d.r * 1.9), w_ = fist ? 0.5 : 1.05; mote(K54.flame, i % 4 ? (i % 2 ? FIRE : EMBER) : 0xffb04a, x + X_ / d_ * b_ + Math.cos(a) * q * w_, y + Y_ / d_ * b_ + Math.sin(a) * q * w_ * 0.85 + 12, s * 0.55, s, 0.30 + 0.5 * h1(i, 3), Math.cos(a) * r * (0.3 + 0.8 * rnd()), Math.sin(a) * r * (0.25 + 0.65 * rnd()), 10 + 40 * z, 0, (rnd() - 0.5) * 0.9, fist ? 0.6 : 0.95); if (i % 6 === 0) mote(K54.smoke, 0x2a221e, x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 0.7, 30 + s, 26 + 30 * z, 0.8, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.4, 60, 0, 0, 0.85); } mark(K54.ember, EMBER, x, y, r * 0.8, r * 1.35, 1, 1.7, 0); { const l_ = Math.hypot(H.hero.x - x, H.hero.y - y) || 1, q_ = Math.min(l_, e.d.r * 1.9), hx = x + (H.hero.x - x) / l_ * q_, hy = y + (H.hero.y - y) / l_ * q_; mark(K54.ember, EMBER, hx, hy, r * 0.35, r * 0.6, 1, 1.8, 1); mark(K54.scorch, 0xffc27a, hx, hy, r * 0.6, r * 0.75, 1, 2, rnd() * 6); spray(K54.rock, 0x9a8474, hx, hy, 10, 9, r * 1.9, 11, 0.7, 300, -700); spray(K54.glob, 0xff5a14, hx, hy, 12, 10, r * 1.8, 7, 0.7, 300, -700); mark(K54.ripple, 0xffa04a, x, y, r * 0.4, r * 1.35, 0.8, 0.3); mote(K54.glow, 0xffd9a0, hx, hy, 22, r * 0.7, 0.16); dust(hx, hy, r * 0.8, 9, 0x5a4c44); } mark(K54.scorch, 0xff7a2c, x, y + 10, r * 1.05, r * 1.3, 1, 2.2, rnd() * 6); dust(x, y, r * 1.35, 16, 0x6a5a50); spray(K54.flare, 0xffb04a, x, y, 14, 18, r * 2, 9, 0.8, 300, -520); for (let i = 0; i < few(6); i++) mote(K54.smoke, 0x2a2420, x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r * 0.7, 20, 34, 0.9, 0, 0, 80, 0, 0, 0.8); }
    else if (b === 5) { spray(K54.tooth, BONE, x, y, 14, 14, r * 1.7, 17, 0.65, 260, -640); spray(K54.glob, ACID, x, y, 14, 12, r * 1.5, 8, 0.6, 240, -700); }
    else if (b === 6) { spray(K54.flare, BRASS, x, y, 14, 16, r * 2, 10, 0.6, 220, -560); mark(K54.web, SPILL_HUE.web, x, y, r * 0.5, r * 1.05, 0.8, 0.7, rnd() * 6); mote(K54.glow, BRASS, x, y, 40, r, 0.2); }
    else if (b === 7) { shatter(x, y, 20); for (let i = 0, n = few(12); i < n; i++) { const a = i / n * TAU + 0.2; mote(K54.shard, i % 2 ? GLASS : 0xd8ecff, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.72, 26, 34 + 12 * h1(i), 0.55, 0, 0, 0, 0, Math.cos(a) * -0.4, 1); } }
    else if (b === 8) { spray(K54.flare, BRASS, x, y, 14, 18, r * 2.2, 10, 0.55, 200, -560); for (let i = 0, n = few(12); i < n; i++) { const a = i / n * TAU; mote(K54.smoke, 0xe9e5dc, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.34, 14, 30, 0.6, Math.cos(a) * r * 1.7, Math.sin(a) * r * 1.4, 30, 0, 0, 0.85); } }
    else { spray(K54.flare, HEART, x, y, 30, 14, r * 1.8, 12, 0.6, 160, -300); for (let i = 0, n = few(10); i < n; i++) { const a = i / n * TAU; mote(K54.smoke, 0x7a2a4c, x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.34, 14, 32, 0.8, Math.cos(a) * r * 1.2, Math.sin(a) * r, 40, 0, 0, 0.75); } }
    return true;
  }
  /** v130: a guardian of the six new bodies runs into the hero: what it is made of breaks on him. */
  function crash(e: FxFoe, depth: number) {
    const b = worldAt(depth).body; if (b < 4) return; const x = (e.x + H.hero.x) / 2, y = (e.y + H.hero.y) / 2 + 30, h = 44, a = Math.atan2(H.hero.y - e.y, H.hero.x - e.x);
    mote(K54.flare, 0xfff1d6, x, y, h, 74, 0.16); mark(K54.ripple, BONE, x, y, 24, 120, 0.7, 0.3); dust(x, y, 74, 9, 0x8d8272);
    if (b === 7) shatter(x, y, 26); else if (b === 9) { spray(K54.flare, HEART, x, y, h, 14, 260, 12, 0.5, 110, -240); spray(K54.smoke, 0x7a2a4c, x, y, h, 9, 170, 28, 0.6, 50, 0); }
    else if (b === 5) { spray(K54.tooth, BONE, x, y, h, 9, 240, 17, 0.55, 190, -560); spray(K54.glob, ACID, x, y, h, 10, 200, 7, 0.5, 170, -600); }
    else { spray(K54.flare, b === 6 ? BRASS : 0xffe2b0, x, y, h, 24, 380, 13, 0.45, 160, -480, a, 3.4); if (b === 6) for (const v of [-1, 1]) mark(K54.claw, 0xffe9c0, x + v * 20, y + 6, 44, 56, 1, 0.3, v * 0.35, h); else { spray(K54.smoke, 0xe6e2da, x, y, h, 10, 240, 32, 0.6, 60, 0); mark(K54.crescent, 0xffffff, x, y, 40, 78, 1, 0.22, a); } }
  }
  /** One beat of the heart: a ring of light that runs in to it, not out. */
  function throb(e: FxFoe, last: boolean) { const fy = e.y + e.d.r * 0.8; if (last) { quake(e.x, fy, 165, HEART, 8); mote(K54.glow, HEART, e.x, fy, 60, 190, 0.22); spray(K54.flare, HEART, e.x, fy, 50, 16, 420, 15, 0.5, 90, -120); H.cue('foeBell', e.x, 1.4, 0.7); } else { for (let i = 0, n = few(26); i < n; i++) { const g = i / n * TAU + rnd() * 0.2, q = 250 + 90 * rnd(); mote(i % 4 ? K54.smoke : K54.flare, i % 4 ? (i % 2 ? 0x8a3050 : 0xc99a4a) : 0xffc0d4, e.x + Math.cos(g) * q, fy + Math.sin(g) * q * 0.85, 14, i % 4 ? 22 : 8, 0.46, -Math.cos(g) * q * 1.9 - Math.sin(g) * 90, -Math.sin(g) * q * 1.6 + Math.cos(g) * 90, 60, 0, 0, 0.75); } H.cue('foeBell', e.x, 1.1, 0.5); } }
  /** A body of glass goes out of a place, or comes into one. */
  function shatter(x: number, y: number, n = 12) { spray(K54.shard, GLASS, x, y, 50, n, 230, 17, 0.55, 150, -480); spray(K54.shard, 0xd8ecff, x, y, 70, n >> 1, 150, 11, 0.5, 190, -480); mote(K54.flare, 0xe8f6ff, x, y, 60, 70, 0.2); mark(K54.ripple, GLASS, x, y, 20, 90, 0.7, 0.3); }
  /** Splinters fly from the broken body and close into a new one. */
  function gatherGlass(x: number, y: number, x0: number, y0: number) { for (let i = few(22); i > 0; i--) { const a = rnd() * TAU, q = 60 + 70 * rnd(), t = 0.34; mote(K54.shard, i % 3 ? GLASS : 0xd8ecff, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, 20 + 110 * rnd(), 15 + 9 * rnd(), t, -Math.cos(a) * q / t, -Math.sin(a) * q * 0.8 / t, 0, 0, a, 1); } for (let i = few(7); i > 0; i--) { const s = 0.3 + 0.2 * rnd(); mote(K54.shard, GLASS, x0 + (rnd() - 0.5) * 40, y0 + (rnd() - 0.5) * 30, 60, 16, s, (x - x0) / s, (y - y0) / s, 40, 0, rnd() * 6, 1); } mark(K54.ripple, GLASS, x, y, 90, 20, 0.6, 0.34); }
  interface Saw extends At { vx: number; vy: number; r: number; t: number; turn: number; lit?: boolean }
  /** The gears that run about the hall: a wheel on its edge, sparks where it cuts the plates. */
  function saw(z: Saw, dt: number) { if (!z.lit) { z.lit = true; spray(K54.glob, 0xffc060, z.x, z.y, 8, 14, 240, 4, 0.4, 150, -560); mark(K54.scorch, 0xffb45a, z.x, z.y + 6, 34, 40, 1, 1.6, rnd() * 6); } const L = H.lights(), u = c01(z.t / 0.35), l = Math.hypot(z.vx, z.vy) || 1; L.on(K54.shade, 0, z.x, z.y, z.r * 1.1, 0.6 * u); gear(z.x, z.y, z.r * 0.85, z.r * 0.82 * u, H.calm() ? 0 : z.turn); { const q = z.r * 1.05 * u, w = H.calm() ? 0 : -z.turn * 1.6; L.at(K54.glow, 0xffc27a, z.x, z.y, z.r * 0.85, q * 1.6, 0.28); for (let i = 0; i < 2; i++) L.at(K54.crescent, 0xe9edf4, z.x, z.y + 2, z.r * 0.85, q * 1.08, 0.42, w + i * Math.PI); if (!H.calm() && rnd() < dt * 16) mark(K54.scorch, 0xffa04a, z.x, z.y + 6, 15, 17, 0.9, 1.1, rnd() * 6); } L.line(K54.streak, BRASS, z.x - z.vx / l * 80, z.y - z.vy / l * 80, 10, z.x, z.y, 10, 16, 0.6 * u); if (!H.calm() && rnd() < dt * 55) mote(K54.glob, 0xffc060, z.x, z.y, 6, 2.6 + 2 * rnd(), 0.38, -z.vx * 0.5 + (rnd() - 0.5) * 90, -z.vy * 0.5 + (rnd() - 0.5) * 90, 120, -500); }
  /** A stone of the hall broken by a body going through it. */
  const rubble = (x: number, y: number) => { spray(K54.rock, 0x9a9488, x, y, 24, 14, 210, 15, 0.8, 260, -720); for (let i = 0; i < 6; i++) mote(K54.smoke, 0xb9b3a4, x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 26, 10 + 20 * rnd(), 20 + 14 * rnd(), 0.6 + 0.3 * rnd(), (rnd() - 0.5) * 70, (rnd() - 0.5) * 50, 40, 0, 0, 0.7); H.cue('slam', x, 0.6, 1.3); };
  const clank = (x: number, y: number) => { spray(K54.glob, 0xffc060, x, y, 26, 12, 260, 3.5, 0.35, 90, -420); H.cue('foeBow', x, 1.1, 0.5); };
  /** A guardian under the plates: a hill of dust and stones that travels. */
  function mound(e: FxFoe, hue: number) {
    const L = H.lights(), T = H.calm() ? 0.3 : e.t; L.on(K54.scorch, hue, e.x, e.y, 66, 0.9, T, 0.4);
    for (let i = 0; i < few(9); i++) { const p = (T * 2.4 + i / 9) % 1, a = i * 2.4, q = 14 + 44 * p; if (i % 3) L.at(K54.rock, STONE, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q * 0.8, 60 * p * (1 - p) * 2, 10, 1 - p * 0.5, p * 5, i * 0.19); else L.at(K54.smoke, DUST, e.x + Math.cos(a) * q, e.y + Math.sin(a) * q * 0.8, 10 + 14 * p, 24 + 16 * p, 0.8 * (1 - p), 0, i * 0.2); }
  }
  /** A body about to go up. w: 0..1; R: how far the blast reaches. */
  function fuse(e: FxFoe, w: number, R: number) {
    const L = H.lights(), tall = H.tall(e), fy = e.y + e.d.r * 0.8, u = ss(w * 1.3), T = H.calm() ? 0.3 : e.t;
    if (e.k === 'jelly') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.floor(T * 9) * 0.5, q = R * (0.35 + 0.55 * w); L.line(K54.bolt, GHOST, e.x, fy, tall * 0.7, e.x + Math.cos(a) * q, fy + Math.sin(a) * q * 0.8, 4, 14, u, i * 0.2); } L.at(K54.glow, GHOST, e.x, fy, tall * 0.7, 26 + 26 * w, 0.7 * u); } // its threads feel out the ground they will burn
    else if (e.k === 'sapper') { for (let i = 0; i < few(5); i++) { const p = (T * 4 + i / 5) % 1, a = i * 2.4 + Math.floor(T * 4); L.at(K54.flare, 0xffc45a, e.x + Math.cos(a) * 26 * p, fy, tall * 1.12 + 26 * p - 30 * p * p, 9 * (1 - p), 1, a); } L.at(K54.glow, FIRE, e.x, fy, tall * 0.8, 18 + 34 * w * (0.7 + 0.3 * Math.sin(T * 30)), 0.8 * u); }
    else { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + T * 5; L.at(K54.flame, i % 2 ? VOID : FIRE, e.x + Math.cos(a) * (12 + 24 * w), fy + Math.sin(a) * (10 + 18 * w), tall * 0.5, 14 + 20 * w, u, 0, i * 0.2); } L.at(K54.glow, FIRE, e.x, fy, tall * 0.6, 26 + 40 * w, 0.7 * u); }
  }
  function blast(e: FxFoe, R: number) {
    const x = e.x, y = e.y + e.d.r * 0.8;
    if (e.k === 'jelly') { for (let i = 0; i < few(8); i++) { const a = i / 8 * TAU; mote(K54.flare, GHOST, x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.55, 14, 18, 0.25); } mark(K54.scorch, GHOST, x, y, R * 0.95, R, 0.9, 0.8); mark(K54.ripple, GHOST, x, y, R * 0.3, R * 1.05, 0.9, 0.3); mote(K54.glow, GHOST, x, y, 34, R * 0.9, 0.18); H.cue('foeStorm', x, 1.2, 0.8); }
    else { const col = e.k === 'sapper' ? FIRE : VOID; quake(x, y, R, FIRE, e.k === 'sapper' ? 10 : 3); spray(K54.flame, FIRE, x, y, 16, 12, R * 1.7, 24, 0.5, 90, 0); spray(K54.flame, col, x, y, 20, 6, R, 28, 0.55, 120, 0); mote(K54.smoke, 0x5a5048, x, y, 40, 46, 0.9, 0, 0, 60); mote(K54.glow, EMBER, x, y, 30, R * 0.8, 0.14, 0, 0, 0, 0, 0, 0.6); spray(K54.smoke, 0x4a4038, x, y, 30, 7, 70, 34, 0.9, 70, 0); H.cue('foeFire', x, 1.5, 0.8); }
  }

  return {
    wind, rubble, crash, strike, dash, shadow, land, shot, burst, haz, arrive, spill, mound, fuse, blast, hold, smash, throb, shatter, gatherGlass, saw, clank,
    /** the voice of a shot */ voice: (k: FoeShot, x: number) => H.cue(SHOT_CUE[k], x, 0.8),
    tick(dt: number) {
      now += dt; for (const m of motes) if (m.t < m.life) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.h += m.vh * dt; m.vh += m.g * dt; m.rot += m.spin * dt; if (m.h < 3 && m.g < 0) { m.h = 3; m.vh *= -0.25; m.vx *= 0.6; m.vy *= 0.6; m.spin *= 0.5; } }
      for (const m of marks) if (m.t < m.life) m.t += dt; for (const [l, n] of [[stings, STING], [bells, BELL]] as const) for (let i = l.length - 1; i >= 0; i--) if ((l[i].t += dt) > n) l.splice(i, 1);
    },
    draw() {
      const L = H.lights(), put = H.put();
      for (const m of marks) if (m.t < m.life) { const k = m.t / m.life, r = m.r0 + (m.r1 - m.r0) * out3(k), a = m.a * (1 - ss((k - 0.35) / 0.65)); if (m.h < 0) L.on(m.k, m.hue, m.x, m.y, r, a, m.rot, m.k === K54.scorch || m.k === K54.ember || m.k === K54.web ? m.rot * 0.1 : k); else L.at(m.k, m.hue, m.x, m.y, m.h, r, a, m.rot, Math.min(1, k * 2.2)); }
      for (const m of motes) if (m.t < m.life) { const k = m.t / m.life; L.at(m.k, m.hue, m.x, m.y, m.h, m.s * (m.k === K54.smoke ? 0.7 + 0.7 * k : 1 - 0.55 * k), m.a * (1 - ss((k - 0.5) / 0.5)), m.rot, m.seed); }
      if (put) { for (const s of stings) { const u = out3(s.t / 0.08) * (1 - ss((s.t - 0.32) / 0.28)); for (let i = 0; i < 4; i++) { const a = i * 2.1 + s.seed * 6, q = i ? s.r * 0.5 : 0, z = s.r * (i ? 1.0 : 1.75); put('spike', 0xd08a4e, s.x + Math.cos(a) * q, s.y + Math.sin(a) * q * 0.85, -z * (1 - u), z, a, 0.2 * Math.sin(a), -0.2 * Math.cos(a)); } }
        for (const b of bells) { const u = 1 - ss((b.t - 0.5) / 0.25); put('bell', 0xa8702c, b.x, b.y, 0, 92 * u, 0.3, 0, H.calm() ? 0 : 0.16 * Math.sin(b.t * 22) * Math.exp(-b.t * 5)); } }
    },
    clear() { for (const m of motes) m.t = m.life; for (const m of marks) m.t = m.life; stings.length = bells.length = 0; },
  };
}
