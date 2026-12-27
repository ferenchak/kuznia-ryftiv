// v102: what last week's boss still owes. The prizes used to go into the stores without a word; now they wait in the week's letter, which
// opens by itself on Town (galaxy.ts resultSheet) together with Sunday's star. Paid once: a prize taken from here is gone from the save.
import { cx } from './econ';
import { CLANS, STEPS60, type ClanId } from './clan60';

export interface Owed { week: string; id: ClanId; /** steps of the boss, in percent */ steps: number[] }
const box = () => cx().S() as unknown as { post102?: Owed[] };
/** The prizes of a week that nobody has taken yet. A week told twice is kept once, with every step it names. */
export function owe102(week: string, id: ClanId, steps: number[]) {
  if (!steps.length) return; const l = box().post102 = owed102(), had = l.find(x => x.week === week);
  if (had) had.steps = [...new Set([...had.steps, ...steps])].sort((a, b) => a - b); else l.push({ week, id, steps: [...steps].sort((a, b) => a - b) });
}
/** Everything owed, in a good shape: a save may come from anywhere. */
export function owed102(): Owed[] {
  const l = box().post102; if (!Array.isArray(l)) return []; const ok = l.filter(x => x && typeof x.week === 'string' && Object.hasOwn(CLANS, String(x.id)) && Array.isArray(x.steps)).map(x => ({ week: x.week, id: x.id, steps: [...new Set(x.steps)].filter(n => STEPS60.some(s => s.at === n)) })).filter(x => x.steps.length);
  return ok;
}
/** Takes it all out; the caller pays. */
export function takeOwed(): (typeof STEPS60)[number][] { const l = owed102().flatMap(x => x.steps.map(n => STEPS60.find(s => s.at === n)!)); delete box().post102; return l; }
