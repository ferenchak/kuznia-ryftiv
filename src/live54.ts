// v54: the living powers at work (the list is powers54.ts, their light lights54.ts). This file times them, moves them, deals
// their harm through the run's own hit() and draws them; rift.ts asks it at a few points: a blow lands, a foe falls, the hero is hurt.
// Everything that comes and goes lives in fixed pools; nothing is allocated from frame to frame.
import type { GlowPut } from './arts';
import type { Put } from './powerfx';
import type { Made } from './foes108';
import { BY54 } from './powers54';
import { K54, type Kind54, type Lights54 } from './lights54';

export interface Foe54 { x: number; y: number; hp: number; max: number; dead?: boolean; k: string; d: { r: number; fly?: boolean; boss?: boolean; mini?: boolean; elite?: boolean }; stun: number; slow: number; poison: number; poisonT: number; burn?: number; burnT?: number; emerge?: number;
  /** when each power may touch it again */ w54?: Float64Array; /** the clock at which its ice breaks */ fz?: number }
interface Shot54 { x: number; y: number; vx: number; vy: number; life: number; foe?: boolean; ice?: boolean; h?: number; r: number; pow?: string; kind?: string; chain?: number; /** the light of the power that sent it */ tint?: number }
export interface Host54<E extends Foe54> {
  P: { x: number; y: number; hp: number; max: number; inv: number; moving: boolean; pace: number; face: number; atk: number }; foes: E[]; shots: Shot54[];
  /** the hero's attack now, every bonus in it */ atk(): number; area(): number; calm(): boolean; /** a duel holds powers back */ k: number; box: { x0: number; x1: number; y0: number; y1: number };
  hit(e: E, dmg: number, o: Hit54): void; open(e: E): boolean;
  /** one more shot of the hero's own weapon from (x, y); a melee hero sends a blade of light */ shot(x: number, y: number, a: number, mul: number, tint: number, life?: number): void;
  /** foe shots within r of the hero fly back; how many */ turn(r: number, dmg: number): number;
  heal(n: number): void; shake(n: number): void; stop(s: number): void; sound(k: 'thump' | 'go' | 'item'): void; say(text: string, col: string): void; wolf(n: number, dmg: number): void;
  /** the hero's shadow in the hall, `dx, dy` away; false when the hall cannot draw one */ ghost(i: number, dx: number, dy: number, a: number): boolean; heroPx(): number;
}
export interface Hit54 { noProc: true; soft?: boolean; kb?: number; fromX?: number; fromY?: number; col?: string; el?: Made }

const PI2 = Math.PI * 2, c01 = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v, ss = (v: number) => { v = c01(v); return v * v * (3 - 2 * v); }, out3 = (v: number) => 1 - (1 - c01(v)) ** 3;
const HUE = Object.fromEntries(Object.entries(BY54).map(([k, p]) => [k, parseInt(p.hue.slice(1), 16)])) as Record<string, number>;
const FIRE = 0xff7a2c, EMBER = 0xff5a1e, ICE = 0x8fdcff, POISON = 0x7ad13a;
/** which clock of a foe a power uses */
const W = { ring: 0, frost: 1, steam: 2, step: 3, crown: 4, freeze: 5, boom: 6, cloud: 7, hole: 8, wyrm: 9, blade: 10, ice: 11, nova: 12 } as const;
/** harm as a share of the hero's attack (rates are in the code beside them): tuned with art-src/balance/autopilot.js */
export const DMG = { ring: 0.28, frost: 0.13, steam: 0.24, wave: 0.32, side: 0.36, back: 0.6, chain: 0.34, step: 0.16, thunder: 0.9, sprite: 0.27, mirror: 0.8, mine: 0.8, leech: 0.1, hammer: 1.6, nova: 0.75, star: 0.8, hole: 0.12, holeEnd: 0.9, blade: 0.5, crown: 0.19, bolt: 0.34, shard: 0.4, phoenix: 3.5, double: 0.42, wyrm: 1.2, gem: 0.24, cloud: 0.13, burst: 0.65, wolf: 0.3 };

interface Dart<E> { on: boolean; x: number; y: number; h: number; vx: number; vy: number; t: number; dmg: number; hue: number; to: E | null; ice: boolean; col: string }
interface Mote { x: number; y: number; h: number; vx: number; vy: number; vh: number; g: number; t: number; life: number; s: number; hue: number; k: Kind54; rot: number; seed: number }
interface Zap { x: number; y: number; h: number; x2: number; y2: number; h2: number; t: number; life: number; w: number; hue: number; k: Kind54; seed: number }
interface Mark { x: number; y: number; r: number; t: number; life: number; hue: number; k: Kind54; a: number; grow: number; rot: number }
interface Spot { on: boolean; x: number; y: number; t: number; a: number; b: number; r: number }
const pool = <T>(n: number, f: () => T): T[] => Array.from({ length: n }, f);
const spot = (): Spot => ({ on: false, x: 0, y: 0, t: 0, a: 0, b: 0, r: 0 });
/** the first free place, or the one that has lain longest */
const take = (a: Spot[]) => { let o = a[0]; for (const s of a) { if (!s.on) { o = s; break; } if (s.t > o.t) o = s; } o.on = true; o.t = 0; o.a = o.b = 0; return o; };

export function livePowers<E extends Foe54>(H: Host54<E>, lv: Record<string, number>, perk: Record<string, number>) {
  const L = (id: string) => lv[id] ?? 0, P = H.P, rnd = Math.random;
  const motes = pool<Mote>(260, () => ({ x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, g: 0, t: 1, life: 1, s: 0, hue: 0, k: 0, rot: 0, seed: 0 })), zaps = pool<Zap>(56, () => ({ x: 0, y: 0, h: 0, x2: 0, y2: 0, h2: 0, t: 1, life: 1, w: 0, hue: 0, k: 5, seed: 0 })), marks = pool<Mark>(28, () => ({ x: 0, y: 0, r: 0, t: 1, life: 1, hue: 0, k: 0, a: 0, grow: 0, rot: 0 }));
  const darts = pool<Dart<E>>(48, () => ({ on: false, x: 0, y: 0, h: 0, vx: 0, vy: 0, t: 0, dmg: 0, hue: 0, to: null, ice: false, col: '' }));
  const mines = pool(10, spot), prints = pool(28, spot), leaves = pool(3, spot), hammers = pool(3, spot), stars = pool(10, spot), waves = pool(6, spot), clouds = pool(8, spot), holes = pool(1, spot), wyrms = pool(2, spot), echoes = pool(8, spot);
  const sprites = pool(3, spot), orbs = [0, 0, 0, 0], ghosts = pool(2, spot);
  let mi = 0, zi = 0, ki = 0, clock = 0, hits = 0, attacks = 0, ice = false, wasAlive = false;
  const cd: Record<string, number> = { leaf: 7, thunder: 1.6, mirror: 0, mines: 1.2, leech: 0, hammer: 2.6, nova: 2.2, stars: 2, hole: 3, blades: 2, slow: 0, crown: 0, wyrm: 2.5, step: 0, venomFx: 0, steam: 0 };
  let mirrorT = -1, slowT = 0, slowAt = 0, bladesT = -1, wings = 0, risen = 0, lived = false, bladeHits = 0;
  const soft: Hit54 = { noProc: true, soft: true, col: '' }, hard: Hit54 = { noProc: true, kb: 0, fromX: 0, fromY: 0, col: '' };
  /** v108: a power's colour tells what it is made of (foes108.ts) */ const MADE: Record<string, Made> = { '#ffb35a': 'fire', '#ff9a3c': 'fire', '#bfe9ff': 'ice', '#8fdcff': 'ice', '#c8f2ff': 'ice', '#bfe0ff': 'storm', '#dff4ff': 'storm', '#a8e05a': 'venom', '#b8ec5a': 'venom' };
  const ping = (e: E, d: number, col: string) => { soft.col = col; soft.el = MADE[col]; H.hit(e, d * H.k, soft); };
  const strike = (e: E, d: number, col: string, x: number, y: number, kb = 0) => { hard.col = col; hard.el = MADE[col]; hard.fromX = x; hard.fromY = y; hard.kb = kb; H.hit(e, d * H.k, hard); };
  /** a foe may be touched by this power again only after `gap` seconds */
  const may = (e: E, i: number, gap: number) => { const w = e.w54 ??= new Float64Array(13); if (w[i] > clock) return false; w[i] = clock + gap; return true; };
  const live = (e: E) => !e.dead && !((e.emerge ?? 0) > 0.12) && H.open(e);
  const big = (e: E) => !!(e.d.boss || e.d.mini) || e.k === 'rival';
  const dist = (e: { x: number; y: number }, x: number, y: number) => Math.hypot(e.x - x, e.y - y);
  const seen: E[] = [];
  const near = (x: number, y: number, max: number, skip = false): E | null => { let b: E | null = null, bd = max; for (const e of H.foes) { if (!live(e) || (skip && seen.includes(e))) continue; const d = dist(e, x, y); if (d < bd) { bd = d; b = e; } } return b; };
  const any = () => { let n = 0; for (const e of H.foes) if (live(e)) n++; if (!n) return null; n = Math.floor(rnd() * n); for (const e of H.foes) if (live(e) && n-- === 0) return e; return null; };

  // ---------- the small lights ----------
  const mote = (k: Kind54, hue: number, x: number, y: number, h: number, s: number, life: number, vx = 0, vy = 0, vh = 0, g = 0, rot = 0) => { const m = motes[mi = (mi + 1) % motes.length]; m.k = k; m.hue = hue; m.x = x; m.y = y; m.h = h; m.s = s; m.life = life; m.t = 0; m.vx = vx; m.vy = vy; m.vh = vh; m.g = g; m.rot = rot; m.seed = rnd(); };
  const zap = (k: Kind54, hue: number, x: number, y: number, h: number, x2: number, y2: number, h2: number, w: number, life: number) => { const z = zaps[zi = (zi + 1) % zaps.length]; z.k = k; z.hue = hue; z.x = x; z.y = y; z.h = h; z.x2 = x2; z.y2 = y2; z.h2 = h2; z.w = w; z.life = life; z.t = 0; z.seed = rnd(); };
  const mark = (k: Kind54, hue: number, x: number, y: number, r: number, a: number, life: number, grow = 0, rot = 0) => { const m = marks[ki = (ki + 1) % marks.length]; m.k = k; m.hue = hue; m.x = x; m.y = y; m.r = r; m.a = a; m.life = life; m.t = 0; m.grow = grow; m.rot = rot; };
  const spray = (k: Kind54, hue: number, x: number, y: number, h: number, n: number, sp: number, s: number, life = 0.5, up = 120, g = -260) => { if (H.calm()) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = rnd() * PI2, v = sp * (0.35 + 0.65 * rnd()); mote(k, hue, x, y, h, s * (0.6 + 0.6 * rnd()), life * (0.7 + 0.5 * rnd()), Math.cos(a) * v, Math.sin(a) * v * 0.8, up * (0.3 + rnd()), g, k === K54.shard ? rnd() * PI2 : 0); } };
  const dart = (x: number, y: number, h: number, a: number, sp: number, dmg: number, hue: number, to: E | null, icy = false, t = 0.9) => { for (const d of darts) if (!d.on) { d.on = true; d.x = x; d.y = y; d.h = h; d.vx = Math.cos(a) * sp; d.vy = Math.sin(a) * sp; d.t = t; d.dmg = dmg; d.hue = hue; d.to = to; d.ice = icy; d.col = '#' + hue.toString(16).padStart(6, '0'); return; } };

  // ---------- what powers do to a foe ----------
  function freeze(e: E, s: number) {
    if (!may(e, W.freeze, s + 1.8)) return; if (big(e)) s *= 0.35;
    e.stun = Math.max(e.stun, s); e.fz = clock + s; spray(K54.shard, ICE, e.x, e.y, 24, 5, 90, 11, 0.45, 90); mark(K54.rime, ICE, e.x, e.y + e.d.r * 0.6, e.d.r * 2.1, 0.8, s + 0.3);
  }
  const frozen = (e: E) => (e.fz ?? 0) > clock;
  const burn = (e: E, share: number, t = 2) => { e.burn = Math.max(e.burn ?? 0, P.atk * share * H.k); e.burnT = Math.max(e.burnT ?? 0, t); };
  /** fire meets poison (Venom + Burning steps) */
  function fire(e: E) { if (e.poisonT <= 0 || !L('venom') || !L('steps') || !may(e, W.boom, 1.6)) return; e.poisonT = 0; const x = e.x, y = e.y; boom(x, y, 78, DMG.burst, 0x9be04a, '#b8ec5a'); }
  /** a blast: everyone in r is struck */
  function boom(x: number, y: number, r: number, share: number, hue: number, col: string, icy = false) {
    mark(K54.crescent, hue, x, y + 10, r, 0.9, 0.34, 1); mark(K54.scorch, hue, x, y + 10, r * 0.8, 0.8, 1.6); mote(K54.glow, hue, x, y, 22, r * 0.9, 0.24); spray(icy ? K54.shard : K54.flame, hue, x, y, 14, 9, r * 1.7, 17, 0.42, 110, -160); mote(K54.smoke, 0x8a7f78, x, y, 30, r * 0.5, 0.7, 0, 0, 50);
    const A = H.atk() * share; for (const e of H.foes) if (live(e) && dist(e, x, y) < r + e.d.r) { strike(e, A, col, x, y, 10); if (icy) freeze(e, 1.1); }
  }
  /** lightning from one body to the next */
  function arc(from: E, dmg: number, jumps: number) {
    seen.length = 0; seen.push(from); let x = from.x, y = from.y, cold = L('ice') > 0 && frozen(from), n = jumps + (cold ? 2 : 0);
    for (; n > 0; n--) { const q = near(x, y, cold ? 330 : 210, true); if (!q) break; seen.push(q); zap(K54.bolt, HUE.chain, x, y, 34, q.x, q.y, 34, 15, 0.24); mote(K54.flare, HUE.chain, q.x, q.y, 34, 24, 0.2); x = q.x; y = q.y; const wasCold = frozen(q); strike(q, dmg, '#bfe0ff', x, y); if (L('ice') && wasCold && !cold) { n += 2; cold = true; } }
  }
  const sky = (x: number, y: number, dmg: number) => { zap(K54.bolt, HUE.thunder, x + 34, y - 20, 430, x, y, 6, 34, 0.26); if (!H.calm()) { zap(K54.bolt, 0x9fc8ff, x - 20, y, 420, x, y, 6, 22, 0.18); mote(K54.glow, HUE.thunder, x, y, 26, 74, 0.16); } mark(K54.scorch, 0x9fc8ff, x, y + 8, 46, 0.9, 1.1); mark(K54.crescent, HUE.thunder, x, y + 8, 54, 0.8, 0.24, 1); spray(K54.flare, HUE.thunder, x, y, 12, 5, 150, 9, 0.3); for (const e of H.foes) if (live(e) && dist(e, x, y) < 44 + e.d.r) strike(e, dmg, '#dff4ff', x, y); };

  const spin = (w: number) => clock * (H.calm() ? w * 0.3 : w), ringN = () => L('ring') ? 1 + L('ring') : 0, ringR = () => 84 * H.area(), frostR = () => (128 + 14 * L('frost')) * H.area(), orbN = () => Math.min(4, L('orb') + (perk.orb ? 1 : 0)), novaL = () => Math.max(L('nova'), perk.nova ? 1 : 0);
  const crownN = () => L('crown') ? 2 + 2 * L('crown') : 0, crownR = () => (104 + 20 * L('crown')) * H.area(), mirrorR = () => 74, holeR = (o: Spot) => o.r * ss(o.t / 0.35), HOLE_T = 2.3, STAR_T = 0.55, HAM_T = 0.42, BLADES_T = 0.95;
  /** a wyrm's body: the point s px along its way */
  const way = { x: 0, y: 0 }; function wyrmAt(w: Spot, s: number) { const dir = w.b > 0 ? 1 : -1, x = (dir > 0 ? H.box.x0 - 60 : H.box.x1 + 60) + dir * s; way.x = x; way.y = w.y + Math.sin(s / 92 + w.a) * 62 + Math.sin(s / 37 + w.a) * 9; }
  const WYRM_N = 17, WYRM_V = 560, thread: (E | null)[] = [null, null, null]; let drained = 0, hammerOn: E | null = null;
  const bladeR = () => (24 + 176 * Math.sin(Math.PI * c01(bladesT / BLADES_T))) * H.area(), bladeA = (i: number, n: number) => i / n * PI2 + bladeHits * 0.7 + (H.calm() ? 0 : bladesT * 1.5);

  return {
    any: () => Object.keys(lv).length > 0 || !!perk.orb || !!perk.nova,
    /** this attack is ice, so are the shots it sends */ get ice() { return ice; }, bounce: () => L('bounce'), pierce: () => [0, 1, 3, 99][L('pierce')] ?? 99,
    /** how fast the hall's time runs for foes and what they throw */ foeTime: () => slowT > 0 ? L('slow') > 2 ? 0.22 : 0.38 : 1, magnet: () => 1 + [0, 1.6, 6][L('magnet')], arc,
    /** the hero lets an attack go at angle a0. `blunt`: it has no shot of its own (a swing, a beam) */
    onAttack(a0: number, blunt: boolean) {
      attacks++; ice = L('ice') > 0 && attacks % (4 - L('ice')) === 0; const x = P.x, y = P.y;
      if (blunt && (L('bounce') || L('pierce'))) H.shot(x, y, a0, DMG.wave + 0.06 * (L('bounce') + L('pierce')), HUE[L('bounce') ? 'bounce' : 'pierce'], 1.3);
      for (let i = 0; i < L('sides'); i++) for (const s of [-1, 1]) H.shot(x, y, a0 + s * (Math.PI / 2 + (i === 1 ? 0.35 : i === 2 ? -0.35 : 0)), DMG.side, HUE.sides, 0.75);
      for (let i = 0, n = L('back'); i < n; i++) H.shot(x, y, a0 + Math.PI + (i - (n - 1) / 2) * 0.24, DMG.back, HUE.back, 0.9);
      for (let i = 0; i < L('double'); i++) { const g = take(echoes); g.a = a0; g.b = i; }
      if (L('quick')) for (let i = 0; i <= Math.min(3, L('quick')); i++) { const a = a0 + (i - 1) * 0.16, r = 58 + 10 * L('quick'); zap(K54.streak, HUE.quick, x - Math.cos(a) * 14, y + 6 - Math.sin(a) * 14, 26 + i * 7, x + Math.cos(a) * r, y + 6 + Math.sin(a) * r, 26 + i * 7, 15, 0.2 + 0.04 * i); }
    },
    /** a blow of the hero's own weapon has landed */
    onHit(e: E) {
      hits++; if (L('venom')) { e.poison = Math.max(e.poison, (0.05 + 0.045 * L('venom')) * P.atk * H.k); e.poisonT = 3; }
      if (L('chain') && hits % (L('chain') > 2 ? 3 : 4) === 0) arc(e, H.atk() * DMG.chain, L('chain') + 1);
      if (L('winter') && rnd() < 0.09 + 0.05 * L('winter')) freeze(e, 1.5);
    },
    /** an icy shot or swing reached it */
    onIce(e: E) { if (!may(e, W.ice, 0.3)) return; spray(K54.shard, ICE, e.x, e.y, 28, 4, 110, 9, 0.35); if (rnd() < 0.28 + 0.06 * L('ice')) freeze(e, 1.2 + 0.15 * L('ice')); else e.slow = Math.max(e.slow, 1.1); },
    onLeap(x: number, y: number, x2: number, y2: number) { zap(K54.streak, HUE.rico, x, y, 34, x2, y2, 34, 17, 0.3); zap(K54.streak, 0xfff0c0, x, y, 34, x2, y2, 34, 7, 0.22); mote(K54.flare, HUE.rico, x, y, 34, 44, 0.24); mark(K54.crescent, HUE.rico, x, y, 40, 0.9, 0.26, 1); },
    onBounce(x: number, y: number, h: number) { mote(K54.flare, HUE.bounce, x, y, h, 60, 0.3); mark(K54.crescent, HUE.bounce, x, y, 52, 1, 0.32, 1); spray(K54.flare, HUE.bounce, x, y, h, 4, 120, 6, 0.25); },
    onKill(e: E) {
      if (e.poisonT > 0 && L('venom') > 1) { const c = take(clouds); c.x = e.x; c.y = e.y; c.r = (44 + 14 * L('venom')) * H.area(); }
      if (L('winter') && frozen(e)) { e.fz = 0; mote(K54.glow, HUE.winter, e.x, e.y, 26, 60, 0.2); mark(K54.crescent, HUE.winter, e.x, e.y, 70, 0.9, 0.3, 1); for (let i = 0; i < 8; i++) dart(e.x, e.y, 30, i / 8 * PI2 + 0.2, 430, H.atk() * DMG.shard, HUE.winter, null, L('winter') > 1, 0.55); }
    },
    /** a gem reached the hero */
    onGem() { if (!L('magnet')) return; const e = near(P.x, P.y, 420); if (e) dart(P.x, P.y, 50, rnd() * PI2, 260, H.atk() * DMG.gem * (L('magnet') > 1 ? 1.7 : 1), HUE.magnet, e); },
    /** true: this hit is taken by a glass orb or the ward */
    block(src?: E) {
      if (src && L('mirror') && cd.mirror <= 0) { cd.mirror = 10.5 - 2.5 * L('mirror'); mirrorT = 0; H.turn(170, H.atk() * DMG.mirror); for (const e of H.foes) if (live(e) && !big(e) && dist(e, P.x, P.y) < 105) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.x += Math.cos(a) * 46; e.y += Math.sin(a) * 46; e.stun = Math.max(e.stun, 0.35); } return true; }
      for (let i = 0; i < orbN(); i++) if (orbs[i] <= clock) { orbs[i] = clock + (perk.orb && i === 0 ? 4 : 9); const a = spin(1.5) + i / orbN() * PI2, x = P.x + Math.cos(a) * 44, y = P.y + Math.sin(a) * 40; spray(K54.shard, HUE.orb, x, y, 44, 9, 170, 11, 0.5); mote(K54.flare, HUE.orb, x, y, 44, 44, 0.22); mark(K54.crescent, HUE.orb, P.x, P.y + 14, 62, 0.8, 0.28, 1); return true; }
      return false;
    },
    onHurt() { if (L('slow') && cd.slow <= 0) { cd.slow = 9; slowT = 1.2 + 0.7 * L('slow'); slowAt = 0; H.say('Slow time', BY54.slow.hue); } },
    /** the hero falls: the share of health it rises with, or 0 */
    onFall(): number {
      if (L('life') && !lived) { lived = true; cd.rise = 1.4; mark(K54.glow, HUE.life, P.x, P.y + 10, 130, 0.9, 1.2); spray(K54.flare, HUE.life, P.x, P.y, 20, 16, 90, 12, 1, 210, -40); H.say('Second life', BY54.life.hue); return 0.35; }
      if (risen < L('phoenix')) { risen++; wings = 3.4; const w = take(waves); w.x = P.x; w.y = P.y; w.r = 330; w.a = DMG.phoenix; w.b = 1; H.shake(9); H.stop(0.12); H.sound('go'); spray(K54.flame, HUE.phoenix, P.x, P.y, 20, 30, 330, 30, 0.8, 200, -120); H.say('Phoenix', BY54.phoenix.hue); return 0.5; }
      return 0;
    },
    /** another room: what was lying about stays behind */
    leave() { for (const a of [mines, prints, leaves, hammers, stars, waves, clouds, holes, wyrms, echoes]) for (const s of a) s.on = false; for (const d of darts) d.on = false; for (const m of motes) m.t = m.life; for (const m of marks) m.t = m.life; for (const z of zaps) z.t = z.life; slowT = 0; bladesT = -1; for (const s of sprites) s.on = false; },
    /** test hook: what comes in turns comes now */ now() { for (const k in cd) cd[k] = Math.min(cd[k], 0.1); }, clock: () => clock,

    tick(dt: number, fight: boolean) {
      clock += dt; const calm = H.calm(), A = H.atk(), px = P.x, py = P.y; for (const k in cd) cd[k] -= dt;
      if (fight && !wasAlive) for (const k of ['nova', 'stars', 'hole', 'blades', 'hammer', 'wyrm', 'thunder']) cd[k] = Math.max(cd[k], 0.8 + rnd() * 0.8); wasAlive = fight; // a breath before the show
      if (slowT > 0) { slowT -= dt; slowAt += dt; cd.nova -= dt * 2; } if (mirrorT >= 0 && (mirrorT += dt) > 0.5) mirrorT = -1; if (wings > 0) wings -= dt;
      // ---------- rings ----------
      const rn = ringN(), rr = ringR(), fl = L('frost'), fr = frostR();
      if (fight && rn) { const a0 = spin(2.7); for (let i = 0; i < rn; i++) { const a = a0 + i / rn * PI2, x = px + Math.cos(a) * rr, y = py + 8 + Math.sin(a) * rr * 0.94; for (const e of H.foes) if (live(e) && dist(e, x, y) < e.d.r + 22 && may(e, W.ring, 0.5)) { ping(e, A * DMG.ring, '#ffb35a'); burn(e, 0.12 + 0.03 * L('ring')); fire(e); spray(K54.flame, FIRE, x, y, 26, 3, 90, 12, 0.3); } } }
      if (fight && fl) for (const e of H.foes) { if (!live(e)) continue; const d = dist(e, px, py + 8); if (d < fr + e.d.r + 8) { e.slow = Math.max(e.slow, 0.3); if (d > fr - 34 - e.d.r && may(e, W.frost, 0.7)) { ping(e, A * DMG.frost * (1 + 0.3 * fl), '#bfe9ff'); mote(K54.shard, ICE, e.x, e.y, 30, 14, 0.3, 0, 0, 60, 0, rnd() * 3); if (fl > 2 && rnd() < 0.3) freeze(e, 1.1); } } }
      if (rn && fl) { // Ember ring + Frost ring
        if (fight) for (const e of H.foes) if (live(e) && dist(e, px, py) < fr + e.d.r && dist(e, px, py) > 46 && may(e, W.steam, 0.55)) ping(e, A * DMG.steam, '#ffffff');
        if (cd.steam <= 0) { cd.steam = calm ? 0.3 : 0.05; const a = rnd() * PI2, r = rr + (fr - rr) * rnd(); mote(K54.smoke, 0xe8f2f6, px + Math.cos(a) * r, py + 8 + Math.sin(a) * r * 0.94, 8, 46, 1.1, Math.cos(a) * 12, Math.sin(a) * 8, 62); } }
      const cn = crownN(); if (fight && cn) { const R = crownR(); for (const e of H.foes) if (live(e) && dist(e, px, py) < R + e.d.r && may(e, W.crown, 0.45)) { ping(e, A * DMG.crown, '#bfe0ff'); }
        if (cd.crown <= 0) { cd.crown = 0.95; const a = spin(1.1) + Math.floor(rnd() * cn) / cn * PI2, x = px + Math.cos(a) * R, y = py + Math.sin(a) * R, e = near(x, y, 270); if (e) { zap(K54.bolt, HUE.crown, x, y, 92, e.x, e.y, 26, 17, 0.24); mote(K54.flare, HUE.crown, e.x, e.y, 26, 28, 0.2); strike(e, A * DMG.bolt, '#bfe0ff', x, y); } } }
      // ---------- what follows the hero ----------
      if (L('steps') && P.pace > 0.25 && cd.step <= 0) { cd.step = 0.17; const s = take(prints); s.x = px + (rnd() - 0.5) * 8; s.y = py + 20; s.a = 1.5 + 0.7 * L('steps'); s.r = 22 + 8 * L('steps'); s.b = rnd(); }
      for (const s of prints) if (s.on) { s.t += dt; if (s.t > s.a) { s.on = false; continue; } for (const e of H.foes) if (live(e) && !e.d.fly && dist(e, s.x, s.y - 8) < s.r + e.d.r && may(e, W.step, 0.34)) { ping(e, A * DMG.step, '#ff9a3c'); burn(e, 0.12, 1.2); fire(e); } }
      if (L('leaf') && cd.leaf <= 0) { cd.leaf = 19 - 4 * L('leaf'); const s = take(leaves), a = rnd() * PI2; s.x = Math.max(H.box.x0 + 30, Math.min(H.box.x1 - 30, px + Math.cos(a) * 105)); s.y = Math.max(H.box.y0 + 50, Math.min(H.box.y1 - 20, py + Math.sin(a) * 90)); s.a = rnd() * 6; }
      for (const s of leaves) if (s.on) { s.t += dt; if (s.t > 14) s.on = false; else if (s.t > 1.3 && P.hp < P.max * 0.995 && dist(P, s.x, s.y) < (L('magnet') ? 130 : 46)) { s.on = false; H.heal(P.max * (0.045 + 0.015 * L('leaf'))); spray(K54.flare, HUE.leaf, px, py, 30, 9, 60, 10, 0.7, 130, -30); H.sound('item'); } }
      for (let i = 0; i < L('sprite'); i++) { const s = sprites[i], a = spin(0.7) + i * 2.1, x = px + Math.cos(a) * 58, y = py - 4 + Math.sin(a) * 34; if (!s.on) { s.on = true; s.x = x; s.y = y; s.t = 0.4 + i * 0.3; s.b = 9; } const q = Math.min(1, dt * 5); s.x += (x - s.x) * q; s.y += (y - s.y) * q; s.t -= dt; s.b += dt;
        if (fight && s.t <= 0) { const e = near(s.x, s.y, 430); if (e) { s.t = 0.95; s.b = 0; s.a = Math.atan2(e.y - s.y, e.x - s.x); dart(s.x, s.y, 66, s.a, 480, A * DMG.sprite, HUE.sprite, e); mote(K54.flare, HUE.sprite, s.x, s.y, 66, 18, 0.12); } } }
      if (L('wolf')) H.wolf(L('wolf'), A * DMG.wolf * H.k);
      if (L('mirror') && cd.mirror <= 0) { let on = false; for (const s of H.shots) if (s.foe && s.life > 0 && Math.hypot(s.x - px, s.y - py) < mirrorR()) { on = true; break; } if (on) { cd.mirror = 10.5 - 2.5 * L('mirror'); mirrorT = 0; H.turn(130 + 25 * L('mirror'), A * DMG.mirror); H.sound('go'); } }
      for (let i = 0; i < L('double'); i++) { const g = ghosts[i], a = P.face + Math.PI + (i ? -1 : 1) * 0.95, x = Math.cos(a) * 62, y = Math.sin(a) * 50, q = Math.min(1, dt * 4); if (!g.on) { g.on = true; g.x = x; g.y = y; } g.x += (x - g.x) * q; g.y += (y - g.y) * q; }
      for (const g of echoes) if (g.on && (g.t += dt) > 0.2) { g.on = false; const s = ghosts[g.b], e = near(px + s.x, py + s.y, 900), a = e ? Math.atan2(e.y - py - s.y, e.x - px - s.x) : g.a; H.shot(px + s.x, py + s.y, a, DMG.double, HUE.double, 0.9); mote(K54.glow, HUE.double, px + s.x, py + s.y, 30, 40, 0.18); }
      // ---------- what comes in turns ----------
      if (fight) {
        if (L('thunder') && cd.thunder <= 0) { cd.thunder = 3; for (let i = 0; i < L('thunder'); i++) { const e = any(); if (e) sky(e.x, e.y, A * DMG.thunder); } }
        if (L('mines') && cd.mines <= 0) { cd.mines = 3.2 - 0.7 * L('mines'); const m = take(mines), a = rnd() * PI2, r = 20 + rnd() * 60; m.x = Math.max(H.box.x0 + 20, Math.min(H.box.x1 - 20, px + Math.cos(a) * r)); m.y = Math.max(H.box.y0 + 30, Math.min(H.box.y1 - 16, py + 10 + Math.sin(a) * r)); }
        if (L('leech') && cd.leech <= 0) { cd.leech = 0.45; seen.length = 0; for (let i = 0; i < L('leech'); i++) { const e = near(px, py, 230, true); if (!e) break; seen.push(e); ping(e, A * DMG.leech, '#ff6b8a'); H.heal(P.max * 0.0014); } drained = seen.length; for (let i = 0; i < drained; i++) thread[i] = seen[i]; }
        if (L('hammer') && cd.hammer <= 0) { cd.hammer = 7.6 - 0.8 * L('hammer'); for (let i = 0; i < (L('hammer') > 2 ? 2 : 1); i++) { let b: E | null = null; for (const e of H.foes) if (live(e) && dist(e, px, py) < 560 && (!b || e.hp > b.hp) && !(i && e === hammerOn)) b = e; b ??= hammerOn; if (b && !b.dead) { hammerOn = b; const s = take(hammers); s.x = b.x; s.y = b.y; s.t = -0.38 * i; s.r = (66 + 14 * L('hammer')) * H.area(); s.b = 1; } } }
        if (novaL() && cd.nova <= 0) { cd.nova = perk.nova && !L('nova') ? 6 : 5; for (let i = 0; i < novaL(); i++) { const w = take(waves); w.t = -0.3 * i; w.x = px; w.y = py; w.r = (170 + 24 * novaL()) * H.area(); w.a = Math.max(L('nova') ? DMG.nova * (i ? 0.6 : 1) : 0, i ? 0 : (perk.nova ?? 0) / H.k); w.b = 0; } }
        if (L('stars') && cd.stars <= 0) { cd.stars = 4.6; const h = holes[0].on ? holes[0] : null; for (let i = 0; i < 2 + L('stars'); i++) { const e = any(); if (!e) break; const s = take(stars); s.t = -0.13 * i; s.x = h ? h.x + (rnd() - 0.5) * 60 : e.x + (rnd() - 0.5) * 20; s.y = h ? h.y + (rnd() - 0.5) * 50 : e.y + (rnd() - 0.5) * 20; s.r = 60 * H.area(); s.b = h ? 1.35 : 1; } }
        if (L('hole') && cd.hole <= 0) { let b: E | null = null, bn = 0; for (const e of H.foes) if (live(e) && dist(e, px, py) < 420) { let n = 0; for (const q of H.foes) if (live(q) && dist(q, e.x, e.y) < 190) n++; if (n > bn) { bn = n; b = e; } } if (b) { cd.hole = 8.5; const h = take(holes); h.x = b.x; h.y = b.y; h.r = (150 + 38 * L('hole')) * H.area(); if (L('stars')) cd.stars = Math.min(cd.stars, 0.9); } }
        if (L('blades') && cd.blades <= 0) { cd.blades = 5.6; bladesT = 0; bladeHits++; }
        if (L('wyrm') && cd.wyrm <= 0) { let y = 0, n = 0; for (const e of H.foes) if (live(e)) { y += e.y; n++; } if (n) { cd.wyrm = 7.5; for (let i = 0; i < L('wyrm'); i++) { const w = take(wyrms); w.y = Math.max(H.box.y0 + 90, Math.min(H.box.y1 - 80, y / n + (i ? 70 : 0))); w.b = (rnd() < 0.5) === !i ? 1 : -1; w.a = rnd() * 6; w.r = clock; w.t = -0.12; } H.shake(3); H.sound('thump'); } }
      }
      for (const m of mines) if (m.on) { m.t += dt; if (m.t > 12) { m.on = false; continue; } if (m.t > 0.4) for (const e of H.foes) if (live(e) && !e.d.fly && dist(e, m.x, m.y) < e.d.r + 30) { m.on = false; boom(m.x, m.y, (62 + 14 * L('mines')) * H.area(), DMG.mine, HUE.mines, '#ffb35c'); H.shake(2); break; } }
      for (const s of hammers) if (s.on) { const was = s.t; s.t += dt; if (was < HAM_T && s.t >= HAM_T) { boom(s.x, s.y, s.r, DMG.hammer, HUE.hammer, '#ffd27a'); for (const e of H.foes) if (live(e) && !big(e) && dist(e, s.x, s.y) < s.r + e.d.r) e.stun = Math.max(e.stun, 0.5); H.shake(6); H.sound('thump'); if (L('thunder')) for (let i = 0; i < 3; i++) { const e = near(s.x + (rnd() - 0.5) * 160, s.y + (rnd() - 0.5) * 160, 260); if (e) sky(e.x, e.y, A * DMG.thunder * 0.6); } } if (s.t > HAM_T + 0.75) s.on = false; }
      for (const w of waves) if (w.on) { w.t += dt; if (w.t < 0) { w.x = px; w.y = py; continue; } const life = 0.62, r = w.r * out3(w.t / (life * 0.8)), was = w.r * out3((w.t - dt) / (life * 0.8)); for (const e of H.foes) if (live(e)) { const d = dist(e, w.x, w.y) - e.d.r; if (d < r && d >= was - (w.t <= dt ? 1e3 : 40) && may(e, W.nova, 0.24)) { strike(e, A * w.a, w.b ? '#ffb35a' : '#8ff5e8', w.x, w.y, 16); if (w.b) burn(e, 0.5, 3); } } if (w.t > life) w.on = false; }
      for (const s of stars) if (s.on) { const was = s.t; s.t += dt; if (was < STAR_T && s.t >= STAR_T) { boom(s.x, s.y, s.r, DMG.star * s.b, HUE.stars, '#d5b8ff'); H.shake(2); s.on = false; } }
      for (const h of holes) if (h.on) { h.t += dt; const R = holeR(h); for (const e of H.foes) { if (!live(e)) continue; const d = dist(e, h.x, h.y) || 1; if (d > R + e.d.r) continue; if (!big(e)) { const q = Math.min(d, (e.d.elite ? 90 : 190) * dt * (1.2 - d / (R + 60))); e.x += (h.x - e.x) / d * q; e.y += (h.y - e.y) / d * q; e.slow = Math.max(e.slow, 0.2); } if (may(e, W.hole, 0.32)) ping(e, A * DMG.hole, '#b79bff'); } if (!calm && rnd() < dt * 26) { const a = rnd() * PI2, r = R * (0.7 + 0.4 * rnd()); mote(K54.flare, HUE.hole, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, 10 + rnd() * 30, 9, 0.45, -Math.cos(a + 0.6) * r * 1.9, -Math.sin(a + 0.6) * r * 1.9); } if (h.t > HOLE_T) { h.on = false; boom(h.x, h.y, R * 0.8, DMG.holeEnd, HUE.hole, '#c9b0ff'); H.shake(5); } }
      if (bladesT >= 0) { bladesT += dt; const n = 4 + 2 * L('blades'), r = bladeR(); for (let i = 0; i < n; i++) { const a = bladeA(i, n), x = px + Math.cos(a) * r, y = py + 6 + Math.sin(a) * r; for (const e of H.foes) if (live(e) && dist(e, x, y) < e.d.r + 24 && may(e, W.blade, 0.4)) { strike(e, A * DMG.blade, '#e6f0ff', x, y, 6); if (L('leech')) H.heal(P.max * 0.002); } } if (bladesT > BLADES_T) bladesT = -1; }
      for (const w of wyrms) if (w.on) { w.t += dt; if (w.t < 0) continue; const s = w.t * WYRM_V, len = H.box.x1 - H.box.x0 + 120; for (let i = 0; i < WYRM_N; i += 2) { const q = s - i * 26; if (q < 0 || q > len) continue; wyrmAt(w, q); for (const e of H.foes) if (live(e) && dist(e, way.x, way.y) < e.d.r + 42 && may(e, W.wyrm, 0.9)) { strike(e, A * DMG.wyrm, '#ffb35a', way.x, way.y, 14); burn(e, 0.35, 3); fire(e); spray(K54.flame, HUE.wyrm, e.x, e.y, 24, 4, 120, 18, 0.4); } } if (!calm && rnd() < dt * 40) { wyrmAt(w, s - rnd() * 380); mote(K54.flare, 0xffa040, way.x, way.y, 40, 7, 0.7, (rnd() - 0.5) * 60, (rnd() - 0.5) * 60, 90, -60); } if (s - WYRM_N * 26 > len) w.on = false; }
      for (const c of clouds) if (c.on) { c.t += dt; if (c.t > 1.9) { c.on = false; continue; } for (const e of H.foes) if (live(e) && dist(e, c.x, c.y) < c.r + e.d.r && may(e, W.cloud, 0.4)) { ping(e, A * DMG.cloud, '#a8e05a'); e.poison = Math.max(e.poison, (0.05 + 0.045 * L('venom')) * P.atk * H.k); e.poisonT = Math.max(e.poisonT, 2); } if (rnd() < dt * (calm ? 5 : 15)) { const a = rnd() * PI2, r = c.r * Math.sqrt(rnd()) * 0.8; mote(K54.smoke, POISON, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.85, 10, 34, 1, 0, 0, 34); } }
      if (L('venom') && cd.venomFx <= 0) { cd.venomFx = calm ? 0.5 : 0.16; let n = 0; for (const e of H.foes) if (!e.dead && e.poisonT > 0 && n++ < 8) mote(K54.drop, POISON, e.x + (rnd() - 0.5) * e.d.r * 1.4, e.y, 26 + e.d.r + rnd() * 14, 6, 0.55, 0, 0, 0, -190); }
      // ---------- darts ----------
      for (const d of darts) if (d.on) { d.t -= dt; if (d.to && (d.to.dead || d.to.hp <= 0)) d.to = near(d.x, d.y, 300);
        if (d.to) { const a = Math.atan2(d.to.y - d.y, d.to.x - d.x), sp = Math.min(620, Math.hypot(d.vx, d.vy) + 900 * dt), q = Math.min(1, dt * 11); d.vx += (Math.cos(a) * sp - d.vx) * q; d.vy += (Math.sin(a) * sp - d.vy) * q; }
        d.x += d.vx * dt; d.y += d.vy * dt; d.h += (32 - d.h) * Math.min(1, dt * 5); if (d.t <= 0) { d.on = false; continue; }
        for (const e of H.foes) if (live(e) && dist(e, d.x, d.y) < e.d.r + 12) { d.on = false; strike(e, d.dmg, d.col, d.x - d.vx * 0.05, d.y - d.vy * 0.05); mote(K54.flare, d.hue, d.x, d.y, d.h, 20, 0.16); if (d.ice) freeze(e, 1.1); break; } }
      for (const m of motes) if (m.t < m.life) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.h = Math.max(2, m.h + m.vh * dt); m.vh += m.g * dt; const q = 1 - Math.min(1, dt * 1.6); m.vx *= q; m.vy *= q; }
      for (const z of zaps) if (z.t < z.life) z.t += dt; for (const m of marks) if (m.t < m.life) m.t += dt;
    },

    /** real: the hall can show modelled things (blades, ice, mines) */
    draw(D: Lights54, glow: GlowPut, put: Put, real: boolean) {
      const calm = H.calm(), t = calm ? clock * 0.35 : clock, px = P.x, py = P.y, fy = py + 14;
      // ---------- on the floor ----------
      for (const m of marks) if (m.t < m.life) { const k = m.t / m.life, r = m.grow ? m.r * (calm ? 1 : 0.35 + 0.65 * out3(k)) : m.r; if (m.k === K54.crescent) glow('burst', m.hue, m.x, m.y, r, 0, m.a * (1 - k), t); else D.on(m.k, m.hue, m.x, m.y, r, m.a * (m.k === K54.rime ? c01((m.life - m.t) / 0.3) * ss(m.t / 0.1) : (1 - k)), m.rot, m.r % 1); }
      for (const s of prints) if (s.on) { const a = ss(s.t / 0.12) * c01((s.a - s.t) / 0.7); D.on(K54.scorch, EMBER, s.x, s.y, s.r * 1.15, 0.75 * a, s.b * 6, s.b); D.at(K54.flame, FIRE, s.x - 7, s.y, 12, s.r * 0.75, 0.85 * a, 0, s.b); D.at(K54.flame, EMBER, s.x + 9, s.y + 4, 9, s.r * 0.55, 0.8 * a, 0, s.b + 0.4); }
      for (const m of mines) if (m.on) { const u = out3(m.t / 0.25), b = calm ? 0.6 : 0.45 + 0.4 * Math.sin(m.t * 7); D.on(K54.glow, HUE.mines, m.x, m.y + 4, 42, 0.5 * b, 0); if (real) put('mine', HUE.mines, m.x, m.y, 40 * (1 - u) * (1 - u), 40 * u, m.t); else D.at(K54.orb, HUE.mines, m.x, m.y, 12, 14, 1); D.at(K54.glow, HUE.mines, m.x, m.y, 30, 16, b); }
      for (const s of leaves) if (s.on) { const f = c01(s.t / 1.3), sw = calm ? 0 : Math.sin(s.t * 3.2 + s.a) * 26 * (1 - f), h = 14 + 250 * (1 - f) ** 1.4 + (f < 1 || calm ? 0 : 5 * Math.sin(s.t * 2.4)), x = s.x + sw, a = c01((14 - s.t) / 1.2); D.on(K54.glow, HUE.leaf, s.x, s.y, 44, 0.55 * f * a); D.at(K54.glow, HUE.leaf, x, s.y, h, 28, 0.55 * a); if (real) put('leaf', HUE.leaf, x, s.y, h, 54 * a, s.t * 1.6 + s.a, 0.5 * (1 - f) + 0.35, sw * 0.02); else D.at(K54.drop, HUE.leaf, x, s.y, h, 15, a); if (s.t > 1.3) glow('rise', HUE.leaf, s.x, s.y, 20, 76, 0.55 * a, t); }
      // ---------- rings ----------
      const rn = ringN(), rr = ringR(), fl = L('frost'), fr = frostR();
      if (fl) { const n = 5 + 2 * fl, a0 = -spin(0.75); D.on(K54.rime, HUE.frost, px, fy, fr + 16, 0.5, a0 * 0.6); for (let i = 0; i < n; i++) { const a = a0 + i / n * PI2, x = px + Math.cos(a) * fr, y = fy + Math.sin(a) * fr * 0.94, s = 38 + 14 * ((i * 7) % 3) / 2; if (real) put('frost', HUE.frost, x, y, 0, s, a * 2, 0.22 * Math.sin(a), -0.22 * Math.cos(a)); else D.at(K54.shard, HUE.frost, x, y, 20, 24, 0.9); D.at(K54.glow, HUE.frost, x, y, 18, 30, 0.34); if (!calm && (Math.floor(t * 3) + i * 5) % 7 === 0) D.at(K54.flare, 0xffffff, x, y, 34, 13, 0.8 * Math.sin((t * 3 % 1) * Math.PI)); } }
      if (rn) { const a0 = spin(2.7), s = 24 + 2.4 * L('ring'); glow('arc', FIRE, px, fy, rr + 20, 0, 0.75, -a0, { n: rn, up: 22 }); for (let i = 0; i < rn; i++) { const a = a0 + i / rn * PI2; for (let j = 5; j >= 0; j--) { const b = a - j * 0.15, k = 1 - j / 6, x = px + Math.cos(b) * rr, y = fy + Math.sin(b) * rr * 0.94; D.at(K54.flame, j > 2 ? EMBER : FIRE, x, y, 24 + (calm ? 0 : 3 * Math.sin(t * 5 + i * 2 - j)), s * (0.5 + 0.75 * k), 0.4 + 0.5 * k, Math.cos(b) * 0.5, i * 0.31 + j * 0.13); } const x = px + Math.cos(a) * rr, y = fy + Math.sin(a) * rr * 0.94; D.at(K54.glow, 0xffb050, x, y, 18, s * 0.6, 0.75); D.on(K54.glow, EMBER, x, y, 58, 0.55); } }
      const cn = crownN(); if (cn) { const R = crownR(), a0 = spin(1.1); for (let i = 0; i < cn; i++) { const a = a0 + i / cn * PI2, b = a0 + (i + 1) / cn * PI2, x = px + Math.cos(a) * R, y = fy + Math.sin(a) * R * 0.94, h = 84 + (calm ? 0 : 6 * Math.sin(t * 2.2 + i * 2)); D.at(K54.orb, HUE.crown, x, y, h, 17, 1, 0, i * 0.3); D.at(K54.glow, HUE.crown, x, y, h, 38, 0.55); D.on(K54.glow, HUE.crown, x, y, 40, 0.3); D.line(K54.bolt, HUE.crown, x, y, h, px + Math.cos(b) * R, fy + Math.sin(b) * R * 0.94, h, 20, calm ? 0.6 : 0.95, i * 0.37); } }
      const on = orbN(); for (let i = 0; i < on; i++) { const a = spin(1.5) + i / on * PI2, x = px + Math.cos(a) * 42, y = fy + Math.sin(a) * 38, back = c01((clock - orbs[i] + 0.4) / 0.4); if (back > 0) { D.at(K54.orb, HUE.orb, x, y, 40, 15 * back, 1, 0, i * 0.2); D.at(K54.glow, HUE.orb, x, y, 40, 27, 0.4 * back); } else D.at(K54.flare, HUE.orb, x, y, 40, 8, 0.35); }
      // ---------- followers ----------
      for (let i = 0; i < L('sprite'); i++) { const s = sprites[i]; if (!s.on) continue; const a = s.b < 0.5 ? s.a : P.face, h = 66 + (calm ? 0 : 5 * Math.sin(t * 3 + i * 2)), kick = Math.max(0, 1 - s.b / 0.14) * 6; if (real) put('bee', HUE.sprite, s.x - Math.cos(a) * kick, s.y - Math.sin(a) * kick, h, 38, Math.atan2(Math.cos(a), Math.sin(a)), 0, calm ? 0 : 0.1 * Math.sin(t * 7 + i)); else D.at(K54.orb, HUE.sprite, s.x, s.y, h, 12, 1); D.at(K54.glow, HUE.sprite, s.x, s.y, h, 24, 0.45); D.at(K54.orb, HUE.sprite, s.x + Math.cos(a) * 17, s.y + Math.sin(a) * 15, h, 11, 1); D.at(K54.flare, HUE.sprite, s.x + Math.cos(a) * 18, s.y + Math.sin(a) * 16, h, 17, 1); D.on(K54.glow, HUE.sprite, s.x, s.y + 4, 26, 0.28); }
      for (let i = 0; i < L('double'); i++) { const g = ghosts[i]; if (!g.on) continue; const x = px + g.x, y = fy + g.y; D.on(K54.glow, HUE.double, x, y, 46, 0.55); if (!H.ghost(i, g.x, g.y, 0.8)) { const hp = H.heroPx(); D.at(K54.smoke, HUE.double, x, y, hp * 0.35, hp * 0.42, 0.9, 0, i * 0.4 + 0.2); D.at(K54.smoke, HUE.double, x, y, hp * 0.75, hp * 0.24, 0.9, 0, 0.7); } if (!calm) D.at(K54.flame, HUE.double, x, y, 16, 26, 0.5, 0, i * 0.5); }
      if (L('mirror')) { const ready = cd.mirror <= 0, u = ready ? ss(-cd.mirror / 0.3) : 0; if (u > 0) for (let i = 0; i < 2; i++) { const a = P.face + (i ? 0.62 : -0.62), x = px + Math.cos(a) * 40, y = fy + Math.sin(a) * 36; if (real) put('plate', HUE.mirror, x, y, 34, 36 * u, Math.atan2(Math.cos(a), Math.sin(a))); D.at(K54.glow, HUE.mirror, x, y, 34, 26, (real ? 0.4 : 0.9) * u); } if (mirrorT >= 0) glow('dome', HUE.mirror, px, fy, 60 + 70 * out3(mirrorT / 0.4), 110 + 60 * mirrorT, 1 - mirrorT / 0.5, t, { k: 0.5 * (1 - mirrorT / 0.5) }); }
      if (L('leech') && wasAlive && cd.leech > -0.2) for (let i = 0; i < drained; i++) { const e = thread[i]; if (!e || e.dead) continue; glow('strand', HUE.leech, e.x, e.y, 0, 22, 0.95, t, { up: 36, up2: 46, x2: px, y2: py }); D.line(K54.streak, HUE.leech, e.x, e.y, 34, px, py, 46, 11, 0.95); D.at(K54.glow, HUE.leech, e.x, e.y, 30, 34, 0.8); const k = (clock * 1.5 + i * 0.33) % 1; D.at(K54.drop, 0xff5a78, e.x + (px - e.x) * k, e.y + (py - e.y) * k, 36 + 12 * Math.sin(k * Math.PI), 11, 1, Math.PI / 2); }
      // ---------- in turns ----------
      for (const s of hammers) if (s.on && s.t > 0) { const f = c01(s.t / HAM_T), o = ss((s.t - HAM_T - 0.35) / 0.4), h = 330 * (1 - f * f); D.on(K54.glow, HUE.hammer, s.x, s.y + 8, s.r * (0.5 + 0.5 * f), 0.6 * f * (1 - o)); if (real) put('hammer', HUE.hammer, s.x, s.y, h, 104 * (1 - o), 0.5, Math.PI - 0.24); else D.at(K54.flare, HUE.hammer, s.x, s.y, h + 40, 50, 1 - o); if (f < 1) D.line(K54.streak, HUE.hammer, s.x, s.y, h + 260, s.x, s.y, h + 50, 34, 0.7); }
      for (const w of waves) if (w.on && w.t >= 0) { const k = w.t / 0.62, r = Math.max(10, w.r * (calm ? 0.9 : out3(k / 0.8))), a = 1 - ss((k - 0.4) / 0.6), hue = w.b ? HUE.phoenix : HUE.nova; glow('burst', hue, w.x, w.y + 14, r, 0, a, t); glow(w.b ? 'fire' : 'rise', hue, w.x, w.y + 14, r * 0.97, w.b ? 120 : 62, a, t); if (w.b === 0) glow('rune', hue, w.x, w.y + 14, r * 0.62, 0, a * 0.6, t * 2); }
      for (const s of stars) if (s.on && s.t > 0) { const f = s.t / STAR_T, h = 560 * (1 - f * f), x = s.x + 150 * (1 - f); D.on(K54.glow, HUE.stars, s.x, s.y, s.r * (1.3 - 0.4 * f), 0.5 * f); D.line(K54.streak, HUE.stars, x + 90, s.y, h + 230, x, s.y, h, 24, 0.95); D.at(K54.flare, 0xe8d8ff, x, s.y, h, 40, 1, t * 3); D.at(K54.flame, HUE.stars, x, s.y, h + 12, 26, 0.9, -0.5, s.r % 1); }
      for (const h of holes) if (h.on) { const R = holeR(h), u = R / h.r * c01((HOLE_T - h.t) / 0.12), rr2 = Math.min(74, R * 0.42); glow('blood', HUE.hole, h.x, h.y + 10, R, 0, 0.75 * u, -t * 2.4); D.on(K54.glow, 0x4a20c0, h.x, h.y + 8, rr2 * 2.2, 0.6 * u); D.at(K54.hole, HUE.hole, h.x, h.y, 46, rr2 * u, 1); D.at(K54.glow, HUE.hole, h.x, h.y, 46, rr2 * 1.5, 0.45 * u); }
      if (bladesT >= 0) { const n = 4 + 2 * L('blades'), r = bladeR(), u = c01(bladesT / 0.1) * c01((BLADES_T - bladesT) / 0.1), outw = bladesT < BLADES_T / 2; for (let i = 0; i < n; i++) { const a = bladeA(i, n), x = px + Math.cos(a) * r, y = fy + Math.sin(a) * r, ca = Math.cos(a), sa = Math.sin(a), q = outw ? 1 : -1; if (real) put('blade', HUE.blades, x, y, 38, 62 * u, Math.atan2(ca * q, sa * q), Math.PI / 2, 0); else D.line(K54.streak, HUE.blades, x - ca * 20, y - sa * 20, 38, x + ca * 26, y + sa * 26, 38, 9, u); const back = Math.min(r * 0.7, 86) * q; D.line(K54.streak, 0x9cc4f0, x - ca * back, y - sa * back, 38, x, y, 38, 13, 0.75 * u); } }
      for (const w of wyrms) if (w.on && w.t >= 0) { const s0 = w.t * WYRM_V, len = H.box.x1 - H.box.x0 + 120, dir = w.b > 0 ? 1 : -1; for (let i = WYRM_N - 1; i >= 0; i--) { const s = s0 - i * 26; if (s < 0 || s > len) continue; wyrmAt(w, s); const x = way.x, y = way.y, k = 1 - i / WYRM_N, h = 40 + 13 * Math.sin(s / 48 + w.a), sz = 22 + 40 * Math.sqrt(k), e = c01(s / 60) * c01((len - s) / 60); if (i % 2 === 0) D.on(K54.glow, EMBER, x, y + 10, 70, 0.45 * e); D.at(K54.flame, i > 9 ? 0xff4a14 : HUE.wyrm, x, y, h + sz * 0.35, sz, 0.95 * e, dir * 0.95, i * 0.17); D.at(K54.glow, 0xffc070, x, y, h, sz * 0.62, 0.85 * e); if (i % 3 === 1) D.at(K54.flame, 0xffa040, x, y, h + sz * 0.8, sz * 0.5, 0.9 * e, dir * 0.35, i * 0.29); }
        if (s0 < len) { wyrmAt(w, s0 + 16); const x = way.x, y = way.y, h = 46 + 13 * Math.sin(s0 / 48 + w.a), e = c01(s0 / 60) * c01((len - s0) / 60); D.at(K54.glow, 0xffe0a0, x, y, h, 46, e); D.line(K54.streak, 0xffd080, x - dir * 34, y, h + 6, x + dir * 52, y, h + 14, 17, e); D.line(K54.streak, 0xffa040, x - dir * 34, y, h, x + dir * 42, y, h - 14, 13, e); D.line(K54.streak, HUE.wyrm, x + dir * 10, y, h + 12, x - dir * 46, y, h + 58, 13, e); D.line(K54.streak, HUE.wyrm, x + dir * 4, y - 8, h + 12, x - dir * 54, y - 8, h + 40, 11, e); D.at(K54.eye, 0xffffff, x + dir * 6, y + 3, h + 14, 13, e, -dir * 0.35); } }
      if (L('phoenix') > risen && !calm) for (let i = 0; i < 2; i++) { const k = (clock * 0.7 + i * 0.5) % 1; D.at(K54.flare, HUE.phoenix, px + Math.sin(clock * 2 + i * 3) * 24, fy + Math.cos(clock * 2 + i * 3) * 12, 14 + 70 * k, 7, 0.8 * Math.sin(k * Math.PI)); }
      if (wings > 0) { const u = ss(wings / 0.5) * ss((3.4 - wings) / 0.25), beat = calm ? 0.3 : 0.32 + 0.28 * Math.sin(clock * 7); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { // the bone of a wing goes up and out, the feathers hang from it
        const q = i / 7, bx = 8 + q * 104, bh = 58 + Math.sin(q * 2.5) * 62 + beat * 70 * q - 16, f = -1.15 + q * (1.35 + beat), l = (40 - 14 * Math.abs(q - 0.55)) * (j ? 0.62 : 1); D.at(K54.flame, j ? 0xffb040 : q > 0.6 ? EMBER : FIRE, px + s * (bx + Math.cos(f) * l * 0.8) * u, fy - 8, (bh + Math.sin(f) * l * 0.8) * u, l * u, (j ? 0.75 : 0.9) * u, s * (f - Math.PI / 2), i * 0.23 + j * 0.4); } D.on(K54.glow, HUE.phoenix, px, fy, 130, 0.7 * u); D.at(K54.glow, 0xffd080, px, fy, 56, 40, 0.7 * u); }
      if (cd.rise > 0) glow('rise', HUE.life, px, fy, 60, 230, c01(cd.rise / 0.5) * 1.2, t);
      if (slowT > 0) { const u = ss(slowAt / 0.2) * c01(slowT / 0.35); D.on(K54.dial, HUE.slow, px, fy, 230 * (0.8 + 0.2 * ss(slowAt / 0.25)), 0.85 * u); for (const s of H.shots) if (s.foe) D.line(K54.streak, HUE.slow, s.x - s.vx * 0.16, s.y - s.vy * 0.16, s.h ?? 34, s.x, s.y, s.h ?? 34, 9, 0.6 * u); }
      for (const c of clouds) if (c.on) D.on(K54.glow, POISON, c.x, c.y + 6, c.r * 1.15, 0.5 * ss(c.t / 0.2) * c01((1.9 - c.t) / 0.4));
      const lo = L('quick') ? 0.05 + 0.022 * L('quick') : 0, br = L('bounce') > 0, pi = L('pierce') > 0, vn = L('venom') > 0, rc = L('rico') > 0, sx = L('split') > 0;
      // ---------- foes in ice, shots with a tail ----------
      for (const e of H.foes) if (frozen(e) && !e.dead) { const r = e.d.r; if (real) for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; put('frost', ICE, e.x + Math.cos(a) * r * 0.95, e.y + r * 0.7 + Math.sin(a) * r * 0.7, -2, r * (i % 2 ? 2.5 : 3.3), a * 2, 0.26 * Math.sin(a), -0.26 * Math.cos(a)); } else D.at(K54.shard, ICE, e.x, e.y, r * 0.8, r * 1.8, 0.75); D.at(K54.glow, 0x4aa8ff, e.x, e.y, r * 1.2, r * 2.6, 0.7); D.on(K54.rime, ICE, e.x, e.y + r * 0.6, r * 2.6, 0.7, r); }
      if (vn) for (const e of H.foes) if (!e.dead && e.poisonT > 0) { const a = c01(e.poisonT); D.on(K54.glow, POISON, e.x, e.y + e.d.r * 0.7, e.d.r * 3.2, 0.95 * a); D.at(K54.flame, 0x5fd02a, e.x, e.y, e.d.r * 1.6, e.d.r * 2.1, 0.85 * a, 0, e.d.r); }
      for (const s of H.shots) if (!s.foe && s.life > 0) { const h = s.h ?? 40; if (s.tint && !s.ice) { D.line(K54.streak, s.tint, s.x - s.vx * 0.12, s.y - s.vy * 0.12, h, s.x, s.y, h, 15, 1); D.at(K54.glow, s.tint, s.x, s.y, h, 22, 0.8); } if (s.ice) { D.line(K54.streak, 0x58b8ff, s.x - s.vx * 0.16, s.y - s.vy * 0.16, h, s.x, s.y, h, 22, 1); D.at(K54.glow, 0x4aa8ff, s.x, s.y, h, 34, 0.8); D.at(K54.shard, 0xbfeaff, s.x, s.y, h, 31, 1, Math.atan2(-s.vy, s.vx) - Math.PI / 2); D.at(K54.flare, ICE, s.x, s.y, h, 26, 0.7, clock * 5); } else if (sx && s.kind && !s.tint) { D.line(K54.streak, HUE.split, s.x - s.vx * 0.12, s.y - s.vy * 0.12, h, s.x, s.y, h, 15, 0.95); D.at(K54.glow, HUE.split, s.x, s.y, h, 22, 0.6); } else if (lo) { D.line(K54.streak, 0xffa830, s.x - s.vx * lo * 2, s.y - s.vy * lo * 2, h, s.x, s.y, h, 14, 0.95); D.at(K54.flare, HUE.quick, s.x, s.y, h, 18, 0.7); } if (pi) D.line(K54.streak, HUE.pierce, s.x - s.vx * 0.16, s.y - s.vy * 0.16, h, s.x + s.vx * 0.045, s.y + s.vy * 0.045, h, 14, 1); if (br) { D.line(K54.streak, HUE.bounce, s.x - s.vx * 0.17, s.y - s.vy * 0.17, h, s.x, s.y, h, 15, 0.95); D.at(K54.orb, HUE.bounce, s.x, s.y, h, 17, 0.9); } if (vn) { D.at(K54.glow, POISON, s.x, s.y, h, 26, 0.75); D.line(K54.streak, POISON, s.x - s.vx * 0.09, s.y - s.vy * 0.09, h, s.x, s.y, h, 13, 0.9); } if (rc && s.chain) D.at(K54.flare, HUE.rico, s.x, s.y, h, 22, 0.8, clock * 7); }
      // ---------- the small lights ----------
      for (const d of darts) if (d.on) { D.line(K54.streak, d.hue, d.x - d.vx * 0.075, d.y - d.vy * 0.075, d.h, d.x, d.y, d.h, 9, 0.95); if (d.ice || d.hue === HUE.winter) D.at(K54.shard, d.hue, d.x, d.y, d.h, 15, 1, Math.atan2(-d.vy, d.vx) - Math.PI / 2); else D.at(K54.flare, d.hue, d.x, d.y, d.h, 14, 1); }
      for (const z of zaps) if (z.t < z.life) { const k = z.t / z.life; D.line(z.k, z.hue, z.x, z.y, z.h, z.x2, z.y2, z.h2, z.w, 1.1 * (1 - k * k), calm ? z.seed : z.seed + Math.floor(k * 3) * 0.31); }
      for (const m of motes) if (m.t < m.life) { const k = m.t / m.life, a = m.k === K54.smoke ? Math.sin(Math.PI * Math.min(1, k * 1.05)) * 0.55 : 1 - k * k; D.at(m.k, m.hue, m.x, m.y, m.h, m.s * (m.k === K54.smoke ? 0.6 + 0.8 * k : m.k === K54.flame ? 1 - 0.55 * k : 1), a, m.rot + (m.k === K54.shard ? k * 3 : 0), m.seed); }
    },
  };
}
