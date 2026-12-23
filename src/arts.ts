// v42: the skills that work by themselves in a run (skills.ts ARTS, opened by a hero's rarity or worn on a weapon),
// and Awakening. This file times them, deals their harm through the run's own hit(), and draws their light; rift.ts
// hands over what they need once and calls tick() in its step and draw() in its frame.
import { ARTS, AWAKE, BLOOD_HEAL, ECHO_N, HEAT_HITS, HEAT_T, type ArtId } from './skills';
import { legendRun, type LegendId } from './legends';
import type { GlowKind } from './auras3d';
import type { Put } from './powerfx';

interface Foe { x: number; y: number; hp: number; max: number; dead?: boolean; k: string; d: { r: number; fly?: boolean; boss?: boolean; elite?: boolean }; slow: number; burn?: number; burnT?: number }
export type GlowPut = (kind: GlowKind, hue: number, x: number, y: number, r: number, h: number, a: number, t: number, o?: { k?: number; n?: number; up?: number; x2?: number; y2?: number; up2?: number }) => void;
export interface ArtHost<E extends Foe> {
  P: { x: number; y: number; hp: number; max: number }; foes: E[];
  /** the hero's attack now, with every bonus */ atk(): number; area(): number; calm(): boolean;
  hit(e: E, dmg: number, o?: { kb?: number; fromX?: number; fromY?: number; noProc?: boolean; col?: string }): void;
  /** false while a foe steps out of the ground or a rival's shield is up: small steady harm would only wear it away */ open(e: E): boolean;
  ring(x: number, y: number, r: number, col: string): void; spark(x: number, y: number, col: string, n: number): void;
  bolt(x: number, y: number): void; blade(ang: number, dmg: number, col: string): void; heal(n: number): void; say(text: string, col: string): void; /** a wolf that runs with the hero (legends.ts) */ wolf?(t: number, dmg: number): void; shake(n: number): void;
  /** how much of their strength skills keep here (a duel holds them back) */ k: number;
}
interface Wave<E> { kind: 'fire' | 'ice' | 'thorn' | 'storm'; hue: number; x: number; y: number; r: number; h: number; t: number; life: number; struck: Set<E>; dmg: number; on?(e: E): void; col: string }
const n16 = (c: string) => parseInt(c.slice(1), 16), c01 = (v: number) => Math.max(0, Math.min(1, v)), out = (v: number) => 1 - (1 - c01(v)) ** 3;
const HUE = Object.fromEntries(Object.entries(ARTS).map(([k, a]) => [k, n16(a.col)])) as Record<ArtId, number>;
/** where the feet stand under the hero's point, game px */
const FEET = 20;

export function artsRun<E extends Foe>(ids: ArtId[], H: ArtHost<E>, legend?: LegendId) {
  const lv = {} as Partial<Record<ArtId, number>>; for (const i of ids) lv[i] = (lv[i] ?? 0) + 1;
  // the same skill twice (from the hero and from the weapon) is one skill, half as strong again
  const mul = (i: ArtId) => (1 + 0.5 * ((lv[i] ?? 1) - 1)) * H.k, has = (i: ArtId) => !!lv[i];
  const cd = {} as Partial<Record<ArtId, number>>; for (const i of Object.keys(lv) as ArtId[]) cd[i] = i === 'ward' ? 0 : Math.min(2.2, ARTS[i].every * 0.4);
  const waves: Wave<E>[] = [], falls: { x: number; y: number; t: number; dmg: number }[] = [], seals: { x: number; y: number; t: number; tick: number; dmg: number }[] = [], cut = new Map<E, number>();
  const strands: { e: E; t: number }[] = [];
  let hits = 0, heatT = 0, attacks = 0, bloodT = 0, lightT = -1, awakeT = 0, clock = 0, wardHit = -1, wardUp = 0, strandT = 0;
  const near = (x: number, y: number, r: number) => H.foes.filter(e => !e.dead && Math.hypot(e.x - x, e.y - y) < r + e.d.r);
  const wave = (kind: Wave<E>['kind'], id: ArtId, r: number, h: number, dmg: number, on?: (e: E) => void, life = 0.55) => { waves.push({ kind, hue: HUE[id], col: ARTS[id].col, x: H.P.x, y: H.P.y, r, h, t: 0, life, struck: new Set(), dmg, on }); };
  const ready = (i: ArtId, dt: number) => { if (!has(i)) return false; cd[i] = (cd[i] ?? 0) - dt * (awakeT > 0 ? 2 : 1); return cd[i]! <= 0; };
  const swordN = () => 3 + (lv.swords ?? 1) - 1, swordA = (i: number) => (H.calm() ? clock * 0.8 : clock * 3.1) + i / swordN() * 6.2832, swordR = () => ARTS.swords.r * H.area() * (awakeT > 0 ? 1.12 : 1);

  const L = legend ? legendRun<E>(legend, { ...(H as unknown as ArtHost<never>), near, star: (x, y, dmg) => { falls.push({ x, y, t: -Math.random() * 0.25, dmg }); }, wolf: (t, d) => H.wolf?.(t, d), strike: (e, dmg, col) => { if (H.open(e)) H.hit(e, dmg, { noProc: true, col }); } }) : null;
  return {
    any: ids.length > 0 || !!L, /** a foe fell */ onKill() { L?.onKill(); }, legendNow() { L?.now(); }, get awake() { return awakeT > 0; }, get heat() { return heatT > 0; },
    dmgMul: () => (heatT > 0 ? 1 + ARTS.heat.dmg * mul('heat') : 1) * (awakeT > 0 ? 1 + AWAKE.dmg : 1),
    aspdMul: () => (heatT > 0 ? 1 + ARTS.heat.dmg * mul('heat') : 1) * (awakeT > 0 ? 1 + AWAKE.aspd : 1),
    awaken() { awakeT = AWAKE.t; H.ring(H.P.x, H.P.y, 170, '#ffc247'); },
    /** a blow of the hero's own weapon landed */
    onHit() { L?.onHit(); if (!has('heat') || heatT > 0) return; if ((hits += awakeT > 0 ? 2 : 1) >= HEAT_HITS) { hits = 0; heatT = HEAT_T; H.say(ARTS.heat.name, ARTS.heat.col); H.spark(H.P.x, H.P.y - 20, ARTS.heat.col, 10); } },
    onAttack(ang: number) { if (has('echo') && (attacks += awakeT > 0 ? 2 : 1) >= ECHO_N) { attacks = 0; H.blade(ang, H.atk() * ARTS.echo.dmg * mul('echo'), ARTS.echo.col); } },
    /** the ward takes this hit */
    block() { if (L?.block()) return true; if (!has('ward') || (cd.ward ?? 0) > 0) return false; cd.ward = ARTS.ward.every / (1 + 0.5 * ((lv.ward ?? 1) - 1)); wardHit = 0; H.spark(H.P.x, H.P.y - 30, ARTS.ward.col, 8); return true; },
    onHurt() { L?.onHurt(); if (has('stone') && (cd.stone ?? 0) <= 0) { cd.stone = ARTS.stone.every; wave('thorn', 'stone', ARTS.stone.r * H.area(), 74, H.atk() * ARTS.stone.dmg * mul('stone'), undefined, 0.42); H.shake(3); } },
    /** test hook: this skill is ready at once */ now(id: ArtId) { cd[id] = 0; },
    /** another room: nothing left lying about */
    leave() { L?.leave(); waves.length = falls.length = seals.length = strands.length = 0; cut.clear(); },
    tick(dt: number, fight: boolean) {
      L?.tick(dt, fight);
      clock += dt; heatT -= dt; awakeT -= dt; if (wardHit >= 0) { wardHit += dt; if (wardHit > 0.4) wardHit = -1; } if (lightT >= 0) { lightT += dt; if (lightT > 1.3) lightT = -1; }
      cd.stone = (cd.stone ?? 0) - dt * (awakeT > 0 ? 2 : 1); const P = H.P, A = H.atk();
      if (has('ward')) { cd.ward = (cd.ward ?? 0) - dt * (awakeT > 0 ? 2 : 1); wardUp += ((cd.ward <= 0 ? 1 : 0) - wardUp) * Math.min(1, dt * 6); }
      if (ready('light', dt) && P.hp < P.max * 0.98) { cd.light = ARTS.light.every; lightT = 0; H.heal(P.max * 0.06 * (1 + 0.5 * ((lv.light ?? 1) - 1))); }
      if (fight) {
        const by = (id: ArtId) => near(P.x, P.y, ARTS[id].r * H.area());
        if (ready('fire', dt) && by('fire').length) { cd.fire = ARTS.fire.every; wave('fire', 'fire', ARTS.fire.r * H.area(), 112, A * ARTS.fire.dmg * mul('fire'), e => { e.burn = Math.max(e.burn ?? 0, A * 0.3 * mul('fire')); e.burnT = 3; }, 0.62); }
        if (ready('frost', dt) && by('frost').length) { cd.frost = ARTS.frost.every; wave('ice', 'frost', ARTS.frost.r * H.area(), 78, A * ARTS.frost.dmg * mul('frost'), e => { e.slow = Math.max(e.slow, 3); }, 0.6); }
        if (ready('storm', dt)) { const on = by('storm').sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, 2); if (on.length) { cd.storm = ARTS.storm.every; for (const e of on) { H.bolt(e.x, e.y); H.ring(e.x, e.y, 50, ARTS.storm.col); H.hit(e, A * ARTS.storm.dmg * mul('storm'), { noProc: true, col: ARTS.storm.col }); } } }
        if (ready('star', dt)) { const on = near(P.x, P.y, 620).sort((a, b) => b.hp - a.hp)[0]; if (on) { cd.star = ARTS.star.every; falls.push({ x: on.x, y: on.y, t: 0, dmg: A * ARTS.star.dmg * mul('star') }); } }
        if (ready('seal', dt)) { const on = near(P.x, P.y, 460).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (on) { cd.seal = ARTS.seal.every; seals.push({ x: on.x, y: on.y, t: 0, tick: 0, dmg: A * ARTS.seal.dmg * mul('seal') }); } }
        if (has('swords')) { const r = swordR(); for (const [e, t] of cut) if (e.dead || t < clock) cut.delete(e);
          for (let i = 0; i < swordN(); i++) { const a = swordA(i), x = P.x + Math.cos(a) * r, y = P.y + 6 + Math.sin(a) * r; for (const e of H.foes) if (!e.dead && !cut.has(e) && H.open(e) && Math.hypot(e.x - x, e.y - y) < e.d.r + 26) { cut.set(e, clock + (awakeT > 0 ? 0.28 : 0.5)); H.hit(e, A * ARTS.swords.dmg * mul('swords'), { noProc: true, fromX: x, fromY: y, col: ARTS.swords.col }); } } }
        if (has('blood') && (bloodT -= dt) <= 0) { bloodT = awakeT > 0 ? 0.25 : 0.5; let got = 0; for (const e of by('blood')) { if (!H.open(e)) continue; const d = Math.min(e.hp, A * ARTS.blood.dmg * mul('blood') * 0.5); got += d; H.hit(e, d, { noProc: true, col: ARTS.blood.col }); if (strands.length < 6) strands.push({ e, t: 0 }); }
          if (got) H.heal(Math.min(P.max * 0.008, got * BLOOD_HEAL)); }
      }
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const r = w.r * out(w.t / (w.life * 0.72)); for (const e of [...H.foes]) if (!e.dead && !w.struck.has(e) && Math.hypot(e.x - w.x, e.y - w.y) < r + e.d.r) { w.struck.add(e); if (H.open(e)) w.on?.(e); H.hit(e, w.dmg, { noProc: true, kb: 14, fromX: w.x, fromY: w.y, col: w.col }); } if (w.t >= w.life) waves.splice(i, 1); }
      for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.t += dt; if (f.t >= 0.6 && f.dmg) { for (const e of near(f.x, f.y, ARTS.star.r * H.area())) H.hit(e, f.dmg, { noProc: true, kb: 18, fromX: f.x, fromY: f.y, col: ARTS.star.col }); f.dmg = 0; H.ring(f.x, f.y, ARTS.star.r, ARTS.star.col); H.spark(f.x, f.y, ARTS.star.col, 12); H.shake(4); } if (f.t > 1.1) falls.splice(i, 1); }
      for (let i = seals.length - 1; i >= 0; i--) { const s = seals[i]; s.t += dt; if ((s.tick -= dt) <= 0 && s.t > 0.25) { s.tick = 0.5; for (const e of near(s.x, s.y, ARTS.seal.r * H.area())) if (H.open(e)) H.hit(e, s.dmg * 0.5, { noProc: true, col: ARTS.seal.col }); } if (s.t > 3.3) seals.splice(i, 1); }
      strandT += dt; for (let i = strands.length - 1; i >= 0; i--) { strands[i].t += dt; if (strands[i].t > 0.7) strands.splice(i, 1); }
    },
    draw(glow: GlowPut, put: Put) {
      const P = H.P, calm = H.calm(), t = calm ? 0.7 : clock, y = P.y + FEET;
      L?.draw(glow, put);
      for (const w of waves) { const k = w.t / w.life, r = w.r * (calm ? 0.9 : out(k / 0.72)), a = 1 - c01((k - 0.55) / 0.45) ** 1.5; glow(w.kind, w.hue, w.x, w.y + FEET, r, w.h * (0.55 + 0.45 * Math.sin(Math.PI * c01(k * 1.15))), a, t); glow('burst', w.hue, w.x, w.y + FEET, r, 0, a * 0.85, t); }
      if (has('swords')) { const r = swordR(), n = swordN(), hue = awakeT > 0 ? 0xffc247 : HUE.swords; glow('arc', hue, P.x, P.y + 6, r + 26, 0, 0.6, -swordA(0), { n, up: 44 });
        for (let i = 0; i < n; i++) { const a = swordA(i); put('blade', hue, P.x + Math.cos(a) * r, P.y + 6 + Math.sin(a) * r, 46, 70, Math.atan2(-Math.sin(a), Math.cos(a)), Math.PI / 2, 0); } }
      if (has('blood')) { const r = ARTS.blood.r * H.area(); glow('blood', HUE.blood, P.x, y, r, 0, 0.8, t); for (const s of strands) { const u = c01(s.t / 0.12) * c01((0.7 - s.t) / 0.3); glow('strand', HUE.blood, s.e.x, s.e.y, 0, 26, u, t, { up: 40, up2: 56, x2: P.x, y2: P.y }); } }
      if (has('ward')) { if (wardUp > 0.02) glow('dome', HUE.ward, P.x, y, ARTS.ward.r, 128, 0.62 * wardUp, t); if (wardHit >= 0) glow('dome', HUE.ward, P.x, y, ARTS.ward.r * (1 + wardHit), 128 * (1 + wardHit * 0.7), 1 - wardHit / 0.4, t, { k: 0.6 * (1 - wardHit / 0.4) }); }
      if (heatT > 0) { const a = c01(heatT / 0.4); glow('fire', HUE.heat, P.x, y, 46, 58, a * 0.85, t); glow('rise', HUE.heat, P.x, y, 58, 150, a, t); }
      if (lightT >= 0) { const a = c01(lightT / 0.15) * c01((1.3 - lightT) / 0.5); glow('rise', HUE.light, P.x, y, 62, 230, a * 1.2, t); glow('rune', HUE.light, P.x, y, 92, 0, a * 0.9, t * 3); }
      for (const f of falls) { if (f.t < 0) continue; const k = c01(f.t / 0.6); if (f.t < 0.6) { glow('rune', HUE.star, f.x, f.y + 14, ARTS.star.r * H.area() * (1.15 - 0.15 * k), 0, 0.4 + 0.5 * k, t, { k }); put('frost', HUE.star, f.x, f.y, 520 * (1 - k * k), 120, f.t * 9, 0.25, 0.2); } else { const q = c01((f.t - 0.6) / 0.5); glow('fire', HUE.star, f.x, f.y + 14, ARTS.star.r * H.area() * (0.4 + 0.6 * out(q * 1.4)), 90 * (1 - q * 0.5), 1 - q, t); glow('burst', HUE.star, f.x, f.y + 14, ARTS.star.r * H.area() * (0.5 + 0.6 * out(q * 1.4)), 0, 1 - q, t); } }
      for (const s of seals) { const a = c01(s.t / 0.25) * c01((3.3 - s.t) / 0.4), r = ARTS.seal.r * H.area(); glow('rune', HUE.seal, s.x, s.y + 14, r, 0, a, t * 2, { k: c01(s.t / 0.35) * 1.1 }); glow('rise', HUE.seal, s.x, s.y + 14, r * 0.94, 96, a * 0.8, t); }
      if (awakeT > 0) { const a = c01(awakeT / 0.5) * c01((AWAKE.t - awakeT) / 0.3); glow('rune', 0xffc247, P.x, y, 108, 0, a, t * 2); glow('rise', 0xffc247, P.x, y, 70, 210, a, t);
        if (!has('swords')) { const r = 78, sp = calm ? 0.6 : clock * 2.4; glow('arc', 0xffc247, P.x, P.y + 6, r + 18, 0, a * 0.7, -sp, { n: 4, up: 62 }); for (let i = 0; i < 4; i++) { const q = sp + i * 1.5708; put('blade', 0xffc247, P.x + Math.cos(q) * r, P.y + 6 + Math.sin(q) * r, 62, 58 * a, Math.atan2(-Math.sin(q), Math.cos(q)), Math.PI / 2, 0); } } }
    },
  };
}
