// How foes think. Common foes: each kind has its own way to run, wait and come in, and the room shares a few turns to
// attack, so a crowd circles and strikes instead of walking in a line. Guardians: one order of attacks per floor.
export type BossAtk = 'slam' | 'summon' | 'charge' | 'volley' | 'ring' | 'leap' | 'combo' | 'rain' | 'burrow' | 'fissure' | 'bounce' | 'spiral' | 'roar'
  // v127: the six new bodies' own: fire poured out of a furnace, a ring run round the hero, thrown webs, glass doubles, running gears, the pull of a heart
  | 'bellows' | 'coil' | 'net' | 'mirror' | 'gears' | 'beat';

/** What a mover needs to know about itself between frames. */
export interface Mind {
  /** The speed it really has (px/s): it speeds up, slows down and turns in curves. */
  wx?: number; wy?: number;
  /** Which way round it circles, until when it backs off after a strike, and until when it dodges. */
  side?: number; awayT?: number; dodgeT?: number; dodgeCd?: number; dgx?: number; dgy?: number;
  /** It keeps its eyes on the hero while it steps sideways or back. */
  look?: boolean; /** 0..1: it runs rather than walks. */ run?: number;
}
export interface Mover extends Mind { k: string; x: number; y: number; t: number; dead?: boolean; atkCd?: number; intent?: string; d: { r: number; spd: number; fly?: boolean } }
export interface Room { px: number; py: number; hvx: number; hvy: number; w: number; top: number; bottom: number; mates: Mover[]; see: boolean }
export interface Step { x: number; y: number; k: number }

/** orbit: where it waits its turn; run: how fast it comes in; wait: how fast it moves while it waits; back: seconds it runs off after a strike; acc: how sharply it turns. */
interface Way { orbit: number; run: number; wait: number; back: number; acc: number; dodge?: boolean }
const WAY: Record<string, Way> = {
  shard: { orbit: 0, run: 1.4, wait: 1.23, back: 0, acc: 5 },
  hound: { orbit: 185, run: 1.35, wait: 0.95, back: 0.52, acc: 4.5, dodge: true },
  imp: { orbit: 170, run: 1.3, wait: 0.9, back: 0.49, acc: 3.6, dodge: true },
  spider: { orbit: 200, run: 1.46, wait: 1.12, back: 0.32, acc: 11, dodge: true },
  sling: { orbit: 260, run: 1.46, wait: 1.12, back: 0.35, acc: 7 },
  serpent: { orbit: 275, run: 1.4, wait: 1.01, back: 0.21, acc: 3.5 },
  geode: { orbit: 225, run: 1.35, wait: 0.78, back: 0, acc: 4 },
  husk: { orbit: 0, run: 1.89, wait: 1.12, back: 0, acc: 3 },
  brute: { orbit: 0, run: 2.27, wait: 1.12, back: 0, acc: 2.2 },
  shield: { orbit: 130, run: 1.73, wait: 1.01, back: 0, acc: 4 },
  beetle: { orbit: 230, run: 1.84, wait: 1.4, back: 0.21, acc: 4 },
  wisp: { orbit: 0, run: 1.46, wait: 1.12, back: 0, acc: 2.6 },
  jelly: { orbit: 0, run: 1.3, wait: 1.12, back: 0, acc: 2 },
  boar: { orbit: 255, run: 1.75, wait: 1.15, back: 0.3, acc: 3 },
  archer: { orbit: 330, run: 1.5, wait: 1.0, back: 0.5, acc: 6, dodge: true },
  sapper: { orbit: 0, run: 1.45, wait: 1.1, back: 0, acc: 4.5 },
  scorpion: { orbit: 240, run: 1.4, wait: 1.1, back: 0.3, acc: 8 },
  crab: { orbit: 150, run: 1.9, wait: 1.6, back: 0, acc: 6 },
  chanter: { orbit: 340, run: 1.5, wait: 0.9, back: 0.4, acc: 3 },
  gargoyle: { orbit: 215, run: 1.4, wait: 1.0, back: 0.5, acc: 3, dodge: true },
  stag: { orbit: 290, run: 1.45, wait: 1.05, back: 0.4, acc: 3.2, dodge: true },
};
export const accOf = (k: string) => WAY[k]?.acc ?? 5;
export const backOf = (k: string) => WAY[k]?.back ?? 0;
/** How many foes may wind up an attack at the same moment; the others keep moving until a turn is free. */
export const turnsFor = (n: number) => 2 + Math.floor((n + 1) / 3);

/** Kinds that watch the hero while they wait, and kinds that fight from where they stand. */
const FACING = new Set(['sling', 'shield', 'geode', 'archer', 'scorpion', 'chanter', 'crab']), KEEPS = new Set(['sling', 'serpent', 'geode', 'archer', 'scorpion', 'chanter', 'stag']);

const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU);

/** One foe's next step: a direction and a share of its own speed. */
export function think(e: Mover, r: Room, out: Step): Step {
  const w = WAY[e.k]; e.look = false; e.side ??= e.t % 1 < 0.5 ? 1 : -1;
  // It heads for where the hero will be, not for where the hero was.
  const lead = Math.min(0.5, Math.hypot(r.px - e.x, r.py - e.y) / 700), hx = r.px + r.hvx * lead, hy = r.py + r.hvy * lead;
  const dx = hx - e.x, dy = hy - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  if (!w) { out.x = ux; out.y = uy; out.k = 1; e.run = 0; return out; }
  if ((e.dodgeT ?? 0) > 0) { out.x = e.dgx!; out.y = e.dgy!; out.k = 1; e.run = 1; return out; }
  const near = Math.hypot(r.px - e.x, r.py - e.y), ready = (e.atkCd ?? 0) < 0.35, away = (e.awayT ?? 0) > 0;
  // A wall in the way turns it round; so it never slides along one.
  if ((e.x < 95 && -uy * e.side < 0) || (e.x > r.w - 95 && -uy * e.side > 0) || (e.y > r.bottom - 60 && ux * e.side > 0) || (e.y < r.top + 60 && ux * e.side < 0)) e.side = -e.side;
  let tx = -uy * e.side, ty = ux * e.side, fwd = 1, turn = 0, k = w.run;
  if (away) { fwd = -0.85; turn = 0.7; k = w.run; } // struck: out of reach again, at a run
  else if (w.orbit && !(ready && r.see) ) { // waiting: a ring around the hero, drifting in and out
    const ring = w.orbit + 26 * Math.sin(e.t * 1.7), off = (near - ring) / 70;
    fwd = Math.max(-1, Math.min(1, off)); turn = 1 - 0.75 * Math.abs(fwd); k = off > 1.2 ? w.run : w.wait;
    if (!r.see) { fwd = 1; turn = 0.5; k = w.run; }
    e.look = off < 1.2 && (FACING.has(e.k) || (e.k === 'spider' && off < 0));
  } else if (w.orbit && KEEPS.has(e.k)) { fwd = near > w.orbit + 60 ? 1 : near < w.orbit - 80 ? -1 : 0; turn = 0.6; e.look = near < w.orbit + 60; }
  else if (!w.orbit) k = near > 170 ? w.run : 1; // heavy ones run to close the distance, then walk the last steps
  // They come from all sides: each leaves room for the ones already at that angle.
  if (!away && near > 80) {
    const a = Math.atan2(e.y - r.py, e.x - r.px); let push = 0;
    for (const o of r.mates) { if (o === e || o.dead || Math.abs(o.x - e.x) + Math.abs(o.y - e.y) > 420) continue; const da = wrap(a - Math.atan2(o.y - r.py, o.x - r.px)); if (Math.abs(da) < 0.75) push += (da >= 0 ? 1 : -1) * (0.75 - Math.abs(da)); }
    push = Math.max(-0.9, Math.min(0.9, push)); tx += -Math.sin(a) * push; ty += Math.cos(a) * push; turn = Math.max(turn, Math.min(0.9, Math.abs(push)));
  }
  if (e.k === 'shard') turn += 0.35 * Math.sin(e.t * 3.3); // a loose swarm
  if (e.k === 'spider') { const u = (e.t * 1.15) % 1; if (u > 0.66 && !away && !ready) k = 0; else k *= 1.35; } // scuttle, stop, scuttle
  if (e.k === 'crab' && near < 330) { e.look = true; if (!ready) k *= Math.sin(e.t * 1.9) > -0.35 ? 1.25 : 0.1; } // always claws first: it runs sideways, stops, runs again
  if (e.k === 'sapper') turn += 0.5 * Math.sin(e.t * 5.2); // bent under the keg, it weaves
  if (e.k === 'wisp') k *= 0.65 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(e.t * 2.6), 3); // it drifts, then darts
  if (e.k === 'jelly') k *= 0.45 + 1.1 * Math.pow(0.5 + 0.5 * Math.sin(e.t * 2.6 - 0.5), 2); // each pulse pushes it on
  if (e.k === 'serpent') turn += 0.55 * Math.sin(e.t * 2.4);
  const x = ux * fwd + tx * turn, y = uy * fwd + ty * turn, l = Math.hypot(x, y) || 1;
  out.x = x / l; out.y = y / l; out.k = k * Math.min(1, l * 1.6); e.run = k > 1.15 ? 1 : 0; return out;
}

/** A quick step out of the way of a shot; not every time, and never twice within three seconds. */
export function dodge(e: Mover, sx: number, sy: number, vx: number, vy: number, roll: number): boolean {
  if (!WAY[e.k]?.dodge || (e.dodgeCd ?? 0) > 0 || e.intent) return false;
  const dx = e.x - sx, dy = e.y - sy, l = Math.hypot(vx, vy) || 1, along = (dx * vx + dy * vy) / l, off = (dx * -vy + dy * vx) / l;
  if (along < 20 || along > 170 || Math.abs(off) > e.d.r + 12) return false;
  e.dodgeCd = 3; if (roll > 0.35) return false;
  const s = off >= 0 ? 1 : -1; e.dgx = -vy / l * s; e.dgy = vx / l * s; e.dodgeT = 0.2; return true;
}

/** v127: ten bodies, and the order of attacks belongs to the body (worlds.ts says which floor has which). Each guardian: its order of attacks, the one it adds below half health, and how it moves between them.
 *  stalk: circles close and runs in; prowl: keeps away and gives ground; scuttle: fast, sideways; march: straight on, never stops. */
export interface Style { seq: BossAtk[]; extra: BossAtk; gait: 'stalk' | 'prowl' | 'scuttle' | 'march' }
export const STYLES: Style[] = [
  { seq: ['combo', 'leap', 'summon', 'charge'], extra: 'ring', gait: 'stalk' }, // The Breachguard
  { seq: ['volley', 'rain', 'summon', 'slam'], extra: 'burrow', gait: 'prowl' }, // Mother Geode
  { seq: ['charge', 'fissure', 'bounce', 'slam'], extra: 'volley', gait: 'scuttle' }, // The Carapace Tyrant
  { seq: ['fissure', 'combo', 'spiral', 'charge'], extra: 'leap', gait: 'march' }, // The Hollow Colossus
  { seq: ['bellows', 'leap', 'combo', 'rain'], extra: 'fissure', gait: 'march' }, // The Slag Marshal
  { seq: ['coil', 'summon', 'burrow', 'volley'], extra: 'ring', gait: 'prowl' }, // The Reliquary Mother
  { seq: ['net', 'bounce', 'spiral', 'charge'], extra: 'fissure', gait: 'scuttle' }, // The Lamp-Eater
  { seq: ['mirror', 'combo', 'spiral', 'charge'], extra: 'rain', gait: 'march' }, // The Glass Abbot
  { seq: ['gears', 'charge', 'combo', 'fissure'], extra: 'bounce', gait: 'stalk' }, // The Engine Knight (v98: every guardian opens with a move of its own)
  { seq: ['beat', 'ring', 'summon', 'volley'], extra: 'spiral', gait: 'prowl' }, // The Heartmother
];
/** How near it wants to be before it starts an attack; it runs in for this. */
export const CLOSE: Partial<Record<BossAtk, number>> = { slam: 150, combo: 170, bellows: 260, beat: 230 };
/** How long each attack is announced, seconds (a mini-guardian is 15% quicker). */
export const TELL: Record<BossAtk, number> = { slam: 0.95, summon: 1, charge: 0.95, volley: 0.95, ring: 1, leap: 0.8, combo: 0.6, rain: 0.8, burrow: 0.55, fissure: 0.85, bounce: 0.85, spiral: 0.9, roar: 0.9, bellows: 1, coil: 0.8, net: 0.8, mirror: 0.8, gears: 0.95, beat: 0.95 };

export function prowl(e: Mover, gait: Style['gait'], r: Room, haste: boolean, out: Step): Step {
  const dx = r.px - e.x, dy = r.py - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; e.side ??= 1; e.look = true;
  if (haste) { out.x = ux; out.y = uy; out.k = 3.1; e.look = false; e.run = 1; return out; }
  if (e.x < 130) e.side = uy > 0 ? -1 : 1; else if (e.x > r.w - 130) e.side = uy > 0 ? 1 : -1;
  const ring = gait === 'stalk' ? 215 : gait === 'prowl' ? 330 : gait === 'scuttle' ? 280 : 120, off = Math.max(-1, Math.min(1, (d - ring) / 90));
  const turn = gait === 'march' ? 0.15 : 1 - 0.6 * Math.abs(off); const x = ux * off - uy * e.side * turn, y = uy * off + ux * e.side * turn, l = Math.hypot(x, y) || 1;
  out.x = x / l; out.y = y / l; out.k = (gait === 'scuttle' ? 2.1 * (((e.t * 0.8) % 1) < 0.7 ? 1 : 0.15) : gait === 'stalk' ? 1.35 : gait === 'prowl' ? 1.1 : 1.05) * Math.min(1, l * 1.5); e.run = 0; return out;
}
