// v44 (owner): the Legends. Seven heroes are a caste of their own: they come only out of a Hero chest's Legendary draw,
// always at Legendary rarity with every skill open, and each has a gift no other hero can learn. Every other hero can be
// raised to Legendary in rarity, but not to a Legend. This file is the list, the words and the gifts themselves in a run;
// arts.ts runs them beside the ordinary skills.
import type { ArtHost, GlowPut } from './arts';
import type { Put } from './powerfx';
import { HEROES, type HeroDef } from './data';

export type LegendId = 'kael' | 'vira' | 'zoryana' | 'vovk' | 'svit' | 'oles' | 'alder';
export interface Gift { name: string; text: string; /** /img/v44/lg-<id>.webp?v=1 */ col: string }
export const GIFTS: Record<LegendId, Gift> = {
  kael: { name: 'The gate holds', text: 'When a blow takes him under 40% health, crystal closes round him: nothing hurts him for 4\u00a0s, then it bursts for 300%. Once in 30\u00a0s.', col: '#8f7bff' },
  vira: { name: 'Struck from the page', text: 'Every 5\u00a0s she crosses out the weakest foe in sight: under 40% health it is simply gone, others take 200%.', col: '#c06bff' },
  zoryana: { name: 'Handful of stars', text: 'Each fallen foe and every sixth hit leaves a spark in her hand. At seven she throws them all: stars fall on up to five foes for 200% each.', col: '#ffd45e' },
  vovk: { name: 'The pack runs too', text: 'A Rift wolf always hunts beside him, in every hall, and bites for 60%.', col: '#a9c4e6' },
  svit: { name: 'First light', text: 'Every 11\u00a0s light fills the whole hall: 120% to every foe, all of them slow for 2\u00a0s, and 4% of full health comes back.', col: '#7ff0ff' },
  oles: { name: 'Steps aside', text: 'Every third blow passes through his shadow. The shadow stays a moment and bursts for 180%.', col: '#8b5cff' },
  alder: { name: 'Roots of the Crack', text: 'While he stands still, roots spread around him: foes on them slow down and lose 60% a second, and he heals 1% of full health.', col: '#8fce4a' },
};
export const isLegend = (hid?: string): hid is LegendId => !!hid && hid in GIFTS;
export const LEGENDS: HeroDef[] = HEROES.filter(h => isLegend(h.id)), REST: HeroDef[] = HEROES.filter(h => !isLegend(h.id));
/** How often each of the other heroes turns up at any tier a chest rolls below Legendary. */
export const chestWeight = (d: HeroDef) => [6, 3, 2][d.rarity] ?? 0;
/** One hero for a tier: Legendary gives one of the seven Legends at even odds, any other tier one of the rest. */
export function drawHero(rar: number, rnd: () => number): HeroDef {
  if (rar >= 4) return LEGENDS[Math.floor(rnd() * LEGENDS.length)];
  let y = rnd() * REST.reduce((a, d) => a + chestWeight(d), 0);
  for (const d of REST) { if (y < chestWeight(d)) return d; y -= chestWeight(d); } return REST[0];
}

const c01 = (v: number) => Math.max(0, Math.min(1, v)), FEET = 20;
interface LFoe { x: number; y: number; hp: number; max: number; dead?: boolean; d: { r: number; boss?: boolean }; slow: number; k: string }
export interface LegendHost<E extends LFoe> extends ArtHost<never> { near(x: number, y: number, r: number): E[]; /** a star falls here */ star(x: number, y: number, dmg: number): void; /** a wolf that stays with the hero for this many seconds */ wolf(t: number, dmg: number): void; strike(e: E, dmg: number, col: string): void }
export function legendRun<E extends LFoe>(id: LegendId, H: LegendHost<E>) {
  const G = GIFTS[id], hue = parseInt(G.col.slice(1), 16);
  let cd = id === 'vira' ? 2.5 : id === 'svit' ? 4 : 0, on = 0, clock = 0, count = 0, hits = 0, tick = 0, px = 0, py = 0, still = 0, flash = 0;
  const marks: { x: number; y: number; t: number }[] = [];
  const burst = (x: number, y: number, r: number, dmg: number) => { for (const e of H.near(x, y, r)) H.strike(e, dmg, G.col); H.ring(x, y, r, G.col); H.spark(x, y, G.col, 14); H.shake(4); };
  return {
    /** true: this blow does no harm */
    block() {
      if (id === 'kael') return on > 0;
      if (id === 'oles' && ++count >= 3) { count = 0; marks.push({ x: H.P.x, y: H.P.y, t: 0 }); H.say('Missed', G.col); return true; }
      return false;
    },
    onHurt() { if (id === 'kael' && cd <= 0 && H.P.hp < H.P.max * 0.4) { cd = 30; on = 4; H.say(G.name, G.col); H.ring(H.P.x, H.P.y, 130, G.col); H.shake(5); } },
    onKill() { if (id === 'zoryana' && count < 7) count++; },
    onHit() { if (id === 'zoryana' && count < 7 && ++hits >= 6) { hits = 0; count++; } },
    now() { cd = 0; if (id === 'zoryana') count = 7; if (id === 'kael') { on = 4; } if (id === 'oles') count = 2; },
    leave() { marks.length = 0; still = 0; tick = 0; },
    tick(dt: number, fight: boolean) {
      clock += dt; cd -= dt; flash -= dt; const P = H.P, A = H.atk() * H.k;
      if (on > 0 && (on -= dt) <= 0) burst(P.x, P.y, 220 * H.area(), A * 3);
      for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i], was = m.t; m.t += dt; if (was < 0.45 && m.t >= 0.45) burst(m.x, m.y, 150 * H.area(), A * 1.8); if (m.t > 0.9) marks.splice(i, 1); }
      if (id === 'vovk' && (tick -= dt) <= 0) { tick = 5; H.wolf(5.2, A * 0.6); }
      if (id === 'alder') { still = Math.hypot(P.x - px, P.y - py) < 1.5 ? Math.min(2.2, still + dt) : Math.max(0, still - dt * 4); px = P.x; py = P.y; }
      if (!fight) return;
      if (id === 'vira' && cd <= 0) { const e = H.near(P.x, P.y, 520).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (e) { cd = 5; marks.push({ x: e.x, y: e.y, t: 0.46 }); const gone = !e.d.boss && e.k !== 'rival' && e.hp < e.max * 0.4; H.strike(e, gone ? e.hp + 1 : A * 2, G.col); H.spark(e.x, e.y - 20, G.col, 12); } }
      if (id === 'zoryana' && count >= 7) { const f = H.near(P.x, P.y, 700).sort((a, b) => b.hp - a.hp).slice(0, 5); if (f.length) { count = 0; H.say(G.name, G.col); for (const e of f) H.star(e.x, e.y, A * 2); } }
      if (id === 'svit' && cd <= 0) { const f = H.near(P.x, P.y, 1400); if (f.length) { cd = 11; flash = 0.9; H.heal(P.max * 0.04); for (const e of f) { e.slow = Math.max(e.slow, 2); H.strike(e, A * 1.2, G.col); } H.ring(P.x, P.y, 420, G.col); } }
      if (id === 'alder' && still > 0.5 && (tick -= dt) <= 0) { tick = 0.5; H.heal(P.max * 0.005); for (const e of H.near(P.x, P.y, rootR())) { e.slow = Math.max(e.slow, 0.8); H.strike(e, A * 0.3, G.col); } }
    },
    draw(glow: GlowPut, put: Put) {
      const P = H.P, y = P.y + FEET, t = H.calm() ? 0.7 : clock;
      if (on > 0) { const a = c01(on / 0.25), g = c01((4 - on) / 0.3); glow('dome', hue, P.x, y, 74, 150, a, t); glow('rune', hue, P.x, y, 104, 0, a, t * 2); for (let i = 0; i < 7; i++) { const q = i / 7 * 6.2832 + 0.3; put('frost', hue, P.x + Math.cos(q) * 78, y + Math.sin(q) * 78, 0, (40 + (i % 3) * 14) * g, q * 3, Math.sin(q) * 0.35, -Math.cos(q) * 0.35); } }
      if (id === 'oles') for (const m of marks) { const k = c01(m.t / 0.45), a = m.t < 0.45 ? 0.5 + 0.5 * k : c01((0.9 - m.t) / 0.45); glow('rise', hue, m.x, m.y + FEET, 44, 150, a, t); glow('rune', hue, m.x, m.y + FEET, 150 * H.area() * (m.t < 0.45 ? 0.5 + 0.5 * k : 1), 0, a, t * 3, { k }); if (m.t >= 0.45) glow('storm', hue, m.x, m.y + FEET, 150, 80, a, t); }
      if (id === 'vira') for (const m of marks) { const k = c01((m.t - 0.46) / 0.44); put('blade', hue, m.x - 50 + 100 * k, m.y, 60, 90 * (1 - k * 0.6), 0.5, Math.PI / 2, 0.6); glow('rune', hue, m.x, m.y + 14, 70, 0, 1 - k, t * 4, { k: 1 }); }
      if (id === 'zoryana' && count) { for (let i = 0; i < count; i++) { const q = (H.calm() ? 0 : clock * 1.6) + i / count * 6.2832; put('frost', hue, P.x + Math.cos(q) * 46, P.y + Math.sin(q) * 46, 96, 24, clock * 3 + i, 0.3, 0); } }
      if (flash > 0) { const a = c01(flash / 0.6), r = 120 + 480 * (1 - flash / 0.9); glow('rise', hue, P.x, y, 90, 320, a, t); glow('burst', hue, P.x, y, r, 0, a, t); glow('rune', hue, P.x, y, 190, 0, a, t * 2); }
      if (id === 'alder' && still > 0.1) { const r = rootR(), a = c01(still / 0.5); glow('rune', hue, P.x, y, r, 0, a * 0.8, t, { k: c01(still / 2.2) }); const n = 9; for (let i = 0; i < n; i++) { const q = i / n * 6.2832 + (i % 2) * 0.2, d = r * (0.55 + 0.4 * ((i * 37 % 10) / 10)); put('leaf', hue, P.x + Math.cos(q) * d, y + Math.sin(q) * d, 6, 44 * a, q, -0.5, 0); put('spike', 0x6b4a2c, P.x + Math.cos(q + 0.3) * d * 0.8, y + Math.sin(q + 0.3) * d * 0.8, 0, 46 * a, q, 0.5 * Math.sin(q), 0.5 * Math.cos(q)); } }
    },
  };
  function rootR() { return (90 + 60 * still) * H.area(); }
}
