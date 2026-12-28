// v43: what a guardian's blow does to the hall. v124: the guardian's body and what gathers on it are the warning (foefx.ts); this is the answer
// that follows, in the guardian's own colour: stone that breaks up, a wall of light that runs out, a storm it stands in.
import type { At, PowerFx } from './powerfx';
import { worldAt } from './worlds';

/** One colour a body, the light a guardian carries (the order of STYLES in foeai.ts). Never red: that is for ground that harms. */
const HUES = [0x35d6ff, 0x7be04a, 0xff9a2c, 0x9a5cff, 0xb06bff, 0x2fe0c0, 0xffb52e, 0x5fd08a, 0x6f8cff, 0xd98cff];
export const guardHue = (depth: number) => HUES[worldAt(depth).body];
type Body = At & { dead?: boolean; dig?: number; d: { r: number; mini?: boolean } };
const c01 = (v: number) => Math.max(0, Math.min(1, v));

/** `calm`: reduced motion, stone stands still. `full`: so much light is up already that a mark gets one stone, not three. */
export function guardFx(fx: PowerFx, depth: () => number, calm: () => boolean, full: () => boolean) {
  const G = { get hue() { return guardHue(depth()); } }, up = (e: Body) => !e.dead && !(e.dig! > 0);
  /** one fang of stone, out in a blink, then it sinks back */
  const fang = (x: number, y: number, size: number, life: number, i: number, delay = 0) => { const hue = G.hue; fx.add(life, (k, t, put) => { const u = calm() ? 1 : c01(t / 0.09) * (1 - c01((k - 0.6) / 0.4)); put('spike', hue, x, y, 0, size * u, i * 1.7, 0.16 * Math.sin(i * 2.3), 0.16 * Math.cos(i * 1.9)); }, delay); };
  return {
    fang,
    /** it draws its next blow: the circle it stands in while the mark on the floor is young */
    tell: (e: Body, life: number) => fx.circle(e, e.d.r * 2.1, G.hue, life + 0.15, 14, () => up(e)),
    /** the floor breaks where a mark was */
    crag: (x: number, y: number, r: number, i: number) => { for (let j = 0; j < (full() ? 1 : 3); j++) { const a = i + j * 2.1, d = j ? r * 0.55 : 0; fang(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (j ? 1.1 : 1.7), 0.7, i + j, j * 0.03); } },
    /** a body or a fist comes down */
    slam: (e: At, r: number) => { const o = { x: e.x, y: e.y }; fx.wall(o, 'burst', r * 1.25, 0, G.hue, 0.5); fx.wall(o, 'thorn', r, 62, G.hue, 0.55); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3; fang(o.x + Math.cos(a) * r * 0.8, o.y + Math.sin(a) * r * 0.72, 58 + i * 7 % 22, 0.65, i, 0.05); } },
    /** half its health is gone: it calls out, and carries its fire from then on */
    rage: (e: Body) => { fx.wall({ x: e.x, y: e.y }, 'storm', 230, 120, G.hue, 0.85); fx.stand(e, 'fire', e.d.r * 1.55, 58, G.hue, 600, 0.75, () => !e.dead); },
    /** it turns on the spot and throws its light round itself */
    spin: (e: Body & { spin?: number }, life: number) => fx.stand(e, 'storm', e.d.r * 2, 120, G.hue, life, 1, () => !e.dead && e.spin! > 0),
    /** it calls others up out of the floor */
    call: (e: At) => fx.wall({ x: e.x, y: e.y }, 'rise', 150, 170, G.hue, 0.9),
    /** it is over: its light leaves it */
    fall: (e: Body) => { const o = { x: e.x, y: e.y }, big = e.d.mini ? 0.75 : 1; fx.wall(o, 'burst', 420 * big, 0, G.hue, 0.9); fx.stand(o, 'rise', 90 * big, 330 * big, G.hue, 1.5, 1.2); fx.circle(o, 150 * big, G.hue, 1.4); },
  };
}
