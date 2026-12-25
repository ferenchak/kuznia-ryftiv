// v58: which sound goes with what happens in a fight. rift.ts says what happened and where; the kinds are sorted here.
import { loadFight, sfx, type Cue } from './sound';
import { muffled, play } from './music';
import { air } from './air';
import type { Look } from './powerfx';
type Body = 'flesh' | 'stone' | 'shell' | 'ghost' | 'slime' | 'shard';
/** What a foe is made of, and how deep its voice is (1: as recorded). */
const FOE: Record<string, [Body, number]> = {
  shard: ['shard', 1.1], hound: ['flesh', 1.1], husk: ['stone', 0.95], sling: ['slime', 1], geode: ['stone', 1.1], wisp: ['ghost', 1.15], shield: ['stone', 1.15], imp: ['ghost', 1.25], spider: ['shell', 1.15], beetle: ['shell', 0.8],
  jelly: ['slime', 1.15], serpent: ['slime', 0.85], brute: ['stone', 0.75], boar: ['flesh', 0.8], archer: ['shard', 0.95], sapper: ['flesh', 1.3], scorpion: ['shell', 1], crab: ['shell', 0.7], chanter: ['ghost', 0.85], gargoyle: ['stone', 1.25], stag: ['flesh', 0.95], rival: ['flesh', 1],
};
const DIES: Record<Body, Cue> = { flesh: 'dieBeast', stone: 'dieStone', shell: 'dieBug', ghost: 'dieGhost', slime: 'dieSlime', shard: 'dieShard' };
const HITS: Record<Body, Cue> = { flesh: 'hitFlesh', slime: 'hitFlesh', ghost: 'hitFlesh', shell: 'hitShell', stone: 'hitStone', shard: 'hitStone' };
const SHOT: Record<string, Cue> = { smith: 'hammer', warden: 'blade', scout: 'pistol', hunter: 'bow', medic: 'flask', oracle: 'orb', hacker: 'rune' };
export const swingOf = (cls: string): Cue => SHOT[cls] ?? 'orb';
interface Foe { k: string; x: number; d: { boss?: boolean; mini?: boolean; elite?: boolean } }

export function fightSound(o: { /** where on the screen it is, -1..1 */ pan(x: number): number; duel: boolean; deep: boolean }) {
  loadFight(); air('cave');
  const calm = o.duel ? 'duel' as const : o.deep ? 'deep' as const : 'run' as const; let steps = 0;
  const big = (e: Foe) => !!(e.d.boss || e.d.mini), of = (e: Foe) => FOE[e.k] ?? ['stone', big(e) ? 0.7 : 1] as [Body, number];
  return {
    /** the hero's weapon; near: a scout strikes with the daggers. The rival's sounds a little lower and from its place. */
    swing(cls: string, near = false, rival?: number) { sfx(near && cls === 'scout' ? 'dagger' : SHOT[cls] ?? 'orb', rival === undefined ? undefined : { pan: o.pan(rival), k: 0.7, rate: 0.9 }); },
    hit(e: Foe, crit: boolean) { const [b, r] = of(e), pan = o.pan(e.x); sfx(HITS[b], { pan, rate: r }); if (crit) sfx('crit', { pan }); },
    die(e: Foe) { const pan = o.pan(e.x), [b, r] = of(e); if (e.k === 'rival') sfx('fallen', { k: 0.8, rate: 1.1 }); else if (big(e)) sfx('dieBig', { rate: e.d.boss ? 0.92 : 1.12 }); else sfx(DIES[b], { pan, rate: r, k: e.d.elite ? 1.15 : 0.9 }); },
    fell(e: Foe) { if (big(e) && e.k !== 'rival') sfx('fallBig', { rate: e.d.boss ? 0.9 : 1.1 }); },
    burst(x: number, glass: boolean) { sfx(glass ? 'glass' : 'slam', { pan: o.pan(x), k: glass ? 1 : 0.7 }); },
    slam(x: number, k = 1) { sfx('slam', { pan: o.pan(x), k }); },
    spit(x: number) { sfx('foeShot', { pan: o.pan(x) }); },
    /** a foe draws itself up to strike */
    growl(e: Foe) { if (e.k === 'rival') return; if (big(e)) sfx('foeGrowl', { rate: 0.6, k: 1.7 }); else { const [b, r] = of(e); if (b !== 'shard') sfx('foeGrowl', { pan: o.pan(e.x), rate: r }); } },
    roar(e: Foe) { sfx('roar', { rate: e.d.boss ? 0.92 : 1.1 }); },
    rise(x: number) { sfx('rise', { pan: o.pan(x) }); },
    wound(share: number) { sfx('wound', { k: 0.8 + Math.min(0.5, share * 2) }); },
    ward() { sfx('ward'); }, step() { if (steps++ % 2 === 0) sfx('step'); },
    /** a superpower: by its thing and its colour */
    power(l: Look, k = 1) {
      const r = l.hue >> 16, g = (l.hue >> 8) & 255, b = l.hue & 255, c: Cue = l.prop === 'leaf' || l.prop === 'bee' ? 'powLight' : l.prop === 'frost' ? 'powIce' : ['hammer', 'plate', 'blade', 'harpoon', 'mill', 'bell', 'stake'].includes(l.prop) ? 'powSteel' : r > 190 && b < 130 ? 'powFire' : b > 200 && r > 130 && g < 150 ? 'powVoid' : 'powStorm';
      sfx(c, { k });
    },
    music(guardian: boolean) { play(guardian ? 'guardian' : calm); }, muffled,
    fallen() { play(null); sfx('fallen'); }, done() { muffled(false); },
  };
}
