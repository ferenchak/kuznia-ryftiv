// v100 (round 38): the three tasks of a day pay one thing more, the one this base lacks right now: ore the next Keep level still wants, Mythic
// ore for a Legendary piece that waits to be tempered, or else gold or dust, whichever is further from what the next level asks.
import { bDust, bGold, bOre, B_MAX, type BId, type El, type Rarity } from './data';
import { S } from './state';
import { heatCheck } from './temper100';

export type Lack = { kind: 'ore'; el: El; r: Rarity; n: number; why: 'keep' | 'heat' } | { kind: 'gold' | 'dust'; n: number };
export function lack(d: { level: number; keepEl: El; have: (el: El, r: Rarity) => number }): Lack {
  const next = (S.bld?.keep ?? 1) + 1, id: BId = 'keep';
  if (next <= B_MAX) {
    const o = bOre(next, id), miss = o ? o[1] - d.have(d.keepEl, o[0]) : 0;
    if (o && miss > 0) return { kind: 'ore', el: d.keepEl, r: o[0], n: Math.min(o[0] > 1 ? 1 : 2, miss), why: 'keep' };
  } else {
    const it = S.items.filter(i => i.rarity === 3 && S.heroes.some(h => Object.values(h.gear ?? {}).includes(i.id))).map(i => ({ i, c: heatCheck(i) })).filter(x => x.c.why !== 'Max' && d.have(x.c.el, 2) < 1).sort((a, b) => (a.i.heat ?? 0) - (b.i.heat ?? 0))[0];
    if (it) return { kind: 'ore', el: it.c.el, r: 2, n: 1, why: 'heat' };
  }
  const gold = 60 + 20 * d.level, dust = 20 + 6 * d.level, l = Math.min(next, B_MAX);
  return S.gold / Math.max(1, bGold(id, l)) <= (S.dust ?? 0) / Math.max(1, bDust(id, l)) ? { kind: 'gold', n: gold } : { kind: 'dust', n: dust };
}
