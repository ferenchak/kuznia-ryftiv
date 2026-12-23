// How each hero's superpower looks in the hall (v37). A cast leaves "pieces": things that rise, fall, circle or fly for a
// moment. They are pictures only; rift.ts deals the damage. The same looks serve a rival in a duel, in the rival's colour.
import type { PKind, Power } from './data';
import type { PowKind } from './powers3d';
import type { GlowPut } from './arts';
import type { GlowKind } from './auras3d';

export interface Look { prop: PowKind; hue: number }
const L = (prop: PowKind, hue: number): Look => ({ prop, hue });
const GOLD = 0xff9a2c, CYAN = 0x2fd8ff, VIOLET = 0x9a5cff, GREEN = 0x3fe08a, ICE = 0x7fd4ff, FIRE = 0xff5a1e, MOSS = 0x7ad13a;
/** One thing for every hero, the one their power is named after. */
export const LOOK: Record<string, Look> = {
  bor: L('hammer', GOLD), hnat: L('lantern', FIRE), ostap: L('hammer', FIRE), lira: L('stone', CYAN), mia: L('mine', CYAN), vira: L('stone', VIOLET), wren: L('blade', GOLD), danka: L('spike', CYAN), vixen: L('harpoon', GOLD),
  eos: L('frost', 0xffcc2e), nyx: L('blade', VIOLET), alder: L('spike', GREEN), tor: L('plate', CYAN), bohdan: L('bell', GOLD), kael: L('plate', GOLD), olena: L('leaf', GREEN), ruzha: L('bee', GOLD), marta: L('leaf', CYAN), pylyp: L('mine', CYAN),
  yevka: L('spike', FIRE), taras: L('frost', ICE), zoryana: L('frost', VIOLET), kit: L('mine', FIRE), myron: L('stone', CYAN), lesya: L('stone', VIOLET), yarko: L('stake', GOLD), bila: L('lantern', ICE), vovk: L('spike', ICE), zina: L('leaf', VIOLET),
  iryna: L('blade', CYAN), svit: L('lantern', GOLD), stepan: L('mill', GOLD), halyna: L('stake', GOLD), fedir: L('leaf', GREEN), lada: L('leaf', MOSS), ivo: L('harpoon', CYAN), orysia: L('lantern', VIOLET), mykyta: L('spike', GOLD), oles: L('blade', VIOLET), sava: L('stone', GOLD),
};
const BY_KIND: Record<PKind, Look> = { burst: L('spike', GOLD), cone: L('harpoon', GOLD), fan: L('blade', GOLD), zone: L('stone', FIRE), summon: L('blade', CYAN), shield: L('plate', CYAN), control: L('stone', CYAN), dash: L('mine', FIRE), heal: L('leaf', GREEN), buff: L('lantern', GOLD) };
export const lookOf = (hid: string | undefined, kind: PKind): Look => (hid && LOOK[hid]) || BY_KIND[kind];
export const ROSE = 0xff4f7d;

/** Puts one thing in the hall this frame: game px on the floor, h and size in game px, then its turns. */
export type Put = (kind: PowKind, hue: number, x: number, y: number, h: number, size: number, yaw: number, pitch?: number, roll?: number) => void;
export interface At { x: number; y: number }
/** t: its age (below 0 it still waits); k: 0..1 of its life. */
interface Piece { worn?: boolean; shell?: At; t: number; life: number; end?: () => boolean; draw(k: number, t: number, put: Put, glow: GlowPut): void }

const c01 = (v: number) => Math.max(0, Math.min(1, v)), ss = (v: number) => { v = c01(v); return v * v * (3 - 2 * v); };
const back = (v: number) => { v = c01(v); const u = v - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; }; // comes up a little too far, then settles
const inOut = (k: number, a = 0.12, b = 0.2) => back(k / a) * (1 - ss((k - 1 + b) / b));

export function powerFx(calm: () => boolean) {
  const list: Piece[] = [], add = (life: number, draw: Piece['draw'], delay = 0, end?: Piece['end'], worn = false) => { if (list.length < 90) list.push({ t: -delay, life, draw, end, worn }); };
  /** fangs of stone run outwards from a point */
  const spikes = (o: At, r: number, hue: number, kind: PowKind = 'spike', rings = 2) => {
    const R = Math.min(r, 300), x = o.x, y = o.y;
    for (let j = 0; j < rings; j++) { const n = 6 + j * 4, d = R * (0.42 + 0.46 * j / Math.max(1, rings - 1)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + j * 0.4 + 0.2, sz = (j ? 66 : 84) * (0.8 + 0.35 * ((i * 37 + j * 11) % 10) / 10); add(0.85, (k, _t, put) => { const u = inOut(k, 0.16, 0.34); put(kind, hue, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, -sz * (1 - u), sz, a * 2, 0.28 * Math.sin(a), -0.28 * Math.cos(a)); }, 0.02 + j * 0.07); } }
  };
  /** a great thing drops on a spot, stands a moment and goes */
  const drop = (o: At, look: Look, size: number, stay = 0.75) => { const x = o.x, y = o.y;
    add(stay + 0.16, (k, t, put) => { const f = c01(t / 0.16), out = ss((k - 0.8) / 0.2), ring = look.prop === 'bell' && t > 0.16 && !calm() ? 0.24 * Math.sin((t - 0.16) * 17) * Math.exp(-(t - 0.16) * 3) : 0; put(look.prop, look.hue, x, y, 330 * (1 - f * f), size * (1 - out), look.prop === 'hammer' ? 0.5 : 0.2, look.prop === 'hammer' ? Math.PI - 0.24 : 0, ring); }); };
  /** things that circle someone while a state lasts */
  const orbit = (o: At, look: Look, n: () => number, r: number, h: number, size: number, life: number, on: () => boolean, spin = 1.9, face = true) =>
    add(life, (_, t, put, glow) => { const c = n(), u = back(t / 0.35) * c01((life - t) / 0.25); if (c && spin > 1 && !calm()) glow('arc', look.hue, o.x, o.y + 14, (r + 20) * u, 0, 0.6 * u, -t * spin, { n: c, up: h + size * 0.35 }); for (let i = 0; i < c; i++) { const a = (calm() ? 0.4 : t * spin) + i / c * 6.283, ca = Math.cos(a), sa = Math.sin(a); put(look.prop, look.hue, o.x + ca * r * u, o.y + 14 + sa * r * 0.92 * u, h + (calm() ? 0 : 5 * Math.sin(t * 3 + i * 2)), size * u, face ? Math.atan2(ca, sa) : t * 3); } }, 0, () => !on(), true);
  /** marks that stand round a stretch of ground */
  const posts = (o: At, look: Look, r: number, n: number, size: number, life: number, h = 0) => { const R = Math.min(r, 260);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.3; add(life, (k, t, put) => { const u = inOut(k, 0.35 / life, 0.4 / life), b = calm() || !h ? 0 : 7 * Math.sin(t * 2.2 + i); put(look.prop, look.hue, o.x + Math.cos(a) * R, o.y + Math.sin(a) * R * 0.92, h ? h * u + b : -size * (1 - u), size * (h ? u : 1), Math.atan2(Math.cos(a), Math.sin(a)) + (h && !calm() ? t * 1.6 : 0)); }, i * 0.035); } };
  /** a foe held where it stands */
  const hold = (e: At & { dead?: boolean }, look: Look, size: number, r: number, life: number) => { const n = look.prop === 'frost' ? 1 : 3;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.5; add(life, (k, t, put) => { const u = inOut(k, 0.18 / life, 0.25 / life), d = n > 1 ? r : 0; if (look.prop === 'stone') put('stone', look.hue, e.x + Math.cos(a + (calm() ? 0 : t)) * d, e.y + Math.sin(a + (calm() ? 0 : t)) * d * 0.9, 4, size * u, a + t); else put(look.prop, look.hue, e.x + Math.cos(a) * d, e.y + 12 + Math.sin(a) * d * 0.9, -size * (1 - u), size, a, n > 1 ? -0.3 * Math.sin(a) : 0, n > 1 ? 0.3 * Math.cos(a) : 0); }, 0, () => !!e.dead); } };
  /** leaves of light wind up round someone */
  const rise = (o: At, look: Look, n = 12) => { for (let i = 0; i < n; i++) { const a = i * 2.4; add(1.05, (k, _t, put) => put(look.prop, look.hue, o.x + Math.cos(a + k * 4) * (66 - 30 * k), o.y + 14 + Math.sin(a + k * 4) * (60 - 28 * k), 10 + 150 * k, 34 * Math.sin(Math.PI * c01(k * 1.02)), a + k * 5, 0.4), i * 0.045); } };
  /** a foe is struck from above */
  const fall = (o: At, look: Look, size: number, wait: number) => { const x = o.x, y = o.y; add(wait + 0.5, (_, t, put) => { const f = c01(t / wait), out = ss((t - wait - 0.2) / 0.3); put(look.prop, look.hue, x, y, 420 * (1 - f * f), size * (1 - out), x, 0, f < 1 ? 0.2 : 0.1); }); };

  // ---------- v42: the light of a cast (auras3d.ts) ----------
  /** the circle a power is written in: it draws itself round, turns under the caster and fades */
  const circle = (o: At, r: number, hue: number, life = 1.1, dy = 16, on?: () => boolean) => add(life, (_k, t, _p, glow) => glow('rune', hue, o.x, o.y + dy, r * (0.86 + 0.14 * back(t / 0.3)), 0, ss(t / 0.12) * ss((life - t) / Math.min(0.5, life * 0.4)), calm() ? 0.5 : t * 2.2, { k: calm() ? 1.1 : 1.1 * ss(t / 0.32) }), 0, on && (() => !on()), !!on);
  /** a wall of light runs out from a point over a wave on the floor */
  const wall = (o: At, kind: GlowKind, r: number, h: number, hue: number, life = 0.6, delay = 0) => { const at = () => ({ x: o.x, y: o.y }); let p: At | null = null;
    add(life, (k, t, _p, glow) => { p ??= at(); const u = calm() ? 0.9 : 1 - (1 - c01(k / 0.75)) ** 3, a = 1 - ss((k - 0.45) / 0.55); glow(kind, hue, p.x, p.y + 16, Math.max(12, r * u), h * (0.5 + 0.5 * Math.sin(Math.PI * c01(k * 1.1))), a, calm() ? 0.6 : t + 3); glow('burst', hue, p.x, p.y + 16, Math.max(12, r * u * 1.03), 0, a * 0.9, calm() ? 0.6 : t); }, delay); };
  /** a wall that stands round a stretch of ground, or round someone, while something lasts */
  const stand = (o: At, kind: GlowKind, r: number, h: number, hue: number, life: number, a0 = 0.9, on?: () => boolean, dy = 16) => add(life, (_, t, _p, glow) => glow(kind, hue, o.x, o.y + dy, r * (0.7 + 0.3 * back(t / 0.35)), h * ss(t / 0.3), a0 * ss(t / 0.2) * ss((life - t) / 0.4), calm() ? 0.6 : t), 0, on && (() => !on()), !!on);

  /** the power's thing rises over the hero, turns once and is gone */
  const emblem = (o: At, look: Look) => add(0.85, (k, _, put) => { const u = back(k / 0.22) * (1 - ss((k - 0.72) / 0.28)); put(look.prop, look.hue, o.x, o.y + 6, 66 + 46 * ss(k / 0.5), 118 * u, calm() ? 0.5 : 0.5 + 5.5 * ss(k), 0.12); });

  return {
    circle, wall, stand,
    /** the one shield dome a hero wears: a new cast takes the old one's place */
    shell: (o: At, r: number, h: number, hue: number, life: number, a: number, on: () => boolean) => { for (let i = list.length - 1; i >= 0; i--) if (list[i].shell === o) list.splice(i, 1); stand(o, 'dome', r, h, hue, life, a, on); const p = list[list.length - 1]; if (p) p.shell = o; },
    emblem, list, spikes, drop, orbit, posts, hold, rise, fall, add,
    /** a line of things left on the ground until they go off */
    marks: (pts: At[], look: Look, life: number) => pts.forEach((q, i) => add(life, (k, t, put) => { const u = back(k / 0.25), b = 1 + (calm() ? 0 : 0.10 * Math.sin(t * 26) * k); put(look.prop, look.hue, q.x, q.y, 0, 58 * u * b, i + t * 2); })),
    tick(dt: number) { for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.t += dt; if (p.end?.() && p.t < p.life - 0.25) p.t = Math.max(p.t, p.life - 0.25), p.end = undefined; if (p.t >= p.life) list.splice(i, 1); } },
    draw(put: Put, glow: GlowPut) { for (const p of list) if (p.t >= 0) p.draw(p.t / p.life, p.t, put, glow); },
    clear() { list.length = 0; },
    /** another room: only what a hero wears comes along */
    leave() { for (let i = list.length - 1; i >= 0; i--) if (!list[i].worn) list.splice(i, 1); },
  };
}
export type PowerFx = ReturnType<typeof powerFx>;

/** a colour that burns (red to gold) rather than freezes */
const warm = (hue: number) => (hue >> 16) > 190 && (hue & 255) < 130;
export interface Caster extends At { max?: number }
/** The picture of a cast. The parts that follow a state (a shield, a buff) ask `on` whether it still lasts. */
export function castLook(fx: PowerFx, c: Caster, sp: Power, hid: string | undefined, r: number, foes: (At & { dead?: boolean; d?: { r: number } })[], on: () => boolean, hits: () => number, hue?: number) {
  const base = lookOf(hid, sp.kind), look: Look = hue === undefined ? base : { prop: base.prop, hue }, R = Math.min(r, 290);
  // v42: the light of it. Every cast is written in a circle on the floor; what stands up from it tells the kind of power.
  const hot = warm(look.hue), W: GlowKind = look.prop === 'frost' ? 'ice' : look.prop === 'spike' || look.prop === 'stake' ? 'thorn' : look.prop === 'stone' ? 'storm' : hot ? 'fire' : 'ice';
  fx.circle(c, sp.kind === 'burst' || sp.kind === 'control' ? Math.min(R, 170) : 104, look.hue);
  switch (sp.kind) {
    case 'burst': { const d = look.prop === 'spike' ? 0 : 0.15; fx.wall(c, W, R, 96, look.hue, 0.7, d); if (r > 600) fx.wall(c, W, 520, 110, look.hue, 0.9, d + 0.12); break; }
    case 'control': fx.wall(c, W === 'fire' ? 'thorn' : W, R, 84, look.hue, 0.75); foes.slice(0, 5).forEach(e => fx.stand(e, 'thorn', (e.d?.r ?? 24) * 1.7, 40, look.hue, sp.t ?? 2, 0.7, () => !e.dead, 10)); break;
    case 'shield': fx.shell(c, 66, 132, look.hue, sp.t ?? 600, 0.95, on); break;
    case 'heal': fx.stand(c, 'rise', 66, 230, look.hue, 1.5, 1.2); break;
    case 'buff': fx.stand(c, sp.v < 1 ? 'dome' : 'rise', sp.v < 1 ? 64 : 62, sp.v < 1 ? 130 : 190, look.hue, sp.t ?? 8, 0.85, on); if (sp.v > 1) fx.stand(c, 'fire', 44, 52, look.hue, sp.t ?? 8, 0.8, on); break;
    case 'summon': case 'dash': fx.stand({ x: c.x, y: c.y }, 'rise', 58, 170, look.hue, 0.9, 1.1); break;
    default: fx.stand(c, 'rise', 54, 150, look.hue, 0.7, 1); break;
  }
  // Every cast that does not already strike the floor lifts the power's own thing over its hero, as tall as they are.
  if (sp.kind !== 'burst' && !(sp.kind === 'fan' && look.prop === 'frost')) fx.emblem(c, look);
  switch (sp.kind) {
    case 'burst':
      if (look.prop === 'spike') fx.spikes(c, R, look.hue, 'spike', 3); else { fx.drop(c, look, look.prop === 'hammer' ? 190 : 150); fx.spikes(c, R, look.prop === 'lantern' && look.hue === GOLD ? 0xffcc2e : look.hue, look.prop === 'lantern' ? 'frost' : 'spike', 2); }
      break;
    case 'control': fx.posts(c, look, Math.min(r, 230), 6, 74, 0.9); foes.slice(0, 14).forEach(e => fx.hold(e, look, (e.d?.r ?? 24) * (look.prop === 'frost' ? 3 : 2), (e.d?.r ?? 24) * 1.5, sp.t ?? 2)); break;
    case 'shield': { const n = look.prop === 'stake' ? 9 : look.prop === 'plate' ? 5 : 0; fx.orbit(c, look, () => n || Math.max(0, Math.min(6, hits())), n > 5 ? 74 : 62, look.prop === 'stake' ? 0 : 44, look.prop === 'stake' ? 70 : look.prop === 'plate' ? 74 : 72, sp.t ?? 600, on, look.prop === 'stake' ? 0.35 : 1.9); break; }
    case 'heal': fx.rise(c, look); break;
    case 'buff': if (look.prop === 'plate') fx.orbit(c, look, () => 3, 58, 44, 70, sp.t ?? 8, on); else fx.orbit(c, look, () => look.prop === 'hammer' ? 2 : 3, 52, 96, look.prop === 'hammer' ? 66 : 58, sp.t ?? 8, on, 2.6); break;
    default: break; // what flies, runs or is laid down is drawn where rift.ts moves it
  }
}
/** The ground a power holds is marked where it lies: it stays put, or walks with its owner if the zone does. */
export function zoneLook(fx: PowerFx, z: At & { r: number; t0?: number; t: number }, sp: Power, hid: string | undefined, hue?: number) {
  const base = lookOf(hid, sp.kind), look: Look = hue === undefined ? base : { prop: base.prop, hue }, leaf = look.prop === 'leaf';
  const life = z.t0 ?? z.t; if (z.r >= 100) { fx.stand(z, warm(look.hue) ? 'fire' : leaf ? 'rise' : look.prop === 'stone' ? 'storm' : 'thorn', Math.min(z.r, 260), leaf ? 90 : 62, look.hue, life, 0.85); fx.circle(z, Math.min(z.r, 260) * 0.96, look.hue, life); }
  if (z.r >= 100) fx.posts(z, look, z.r, 8, leaf ? 44 : 74, z.t0 ?? z.t, leaf ? 34 : 0); else fx.spikes(z, 130, look.hue, 'spike', 1);
}
/** What a rival's power really does in a duel (rift.ts rivalPower), in one line. */
export function rivalText(sp: Power, hid?: string): string {
  switch (sp.kind) {
    case 'burst': return 'Marks the ground around them red, then strikes it. Step out in time.';
    case 'control': return 'Slows you if you stand close when it lands.';
    case 'fan': return hid === 'lira' || lookOf(hid, sp.kind).prop === 'frost' ? 'Strikes fall on marked spots around you. Keep moving.' : 'Throws a wide fan at you. Slip between the blades.';
    case 'cone': return 'Throws one heavy blow in a straight line. Step aside.';
    case 'zone': return 'Lays burning ground for five seconds. Walk out of it.';
    case 'summon': return 'Calls helpers to fight beside them.';
    case 'shield': return 'Stops your blows for a few seconds. Wait it out.';
    case 'heal': return 'Heals when badly hurt. Finish the fight quickly.';
    case 'buff': return sp.v < 1 ? 'Takes far less damage for six seconds.' : 'Strikes faster and harder for six seconds.';
    case 'dash': return 'Dashes and leaves three marks that explode.';
  }
}
