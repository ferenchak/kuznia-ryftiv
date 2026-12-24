// v53: the night the capital fell, beat by beat (owner of this file: story-lead). The hundred moments and the arithmetic are in
// shared/night.mjs, so the server can read them too. Here: what this guild remembers of the night, and what the world says as
// the ten thousand grow fewer. The pictures are in nightview.ts.
import { beatOf, momentAt } from '../shared/night.mjs';
import { SUPPLY } from '../shared/places.mjs';
import { S, type Hero } from './state';
import { onWorld, world } from './ledger';
import { HEROES } from './data';
import { G } from './ctx';

export interface Moment { /** 1 to 10,000 */ beat: number; /** 1 to 10 */ floor: number; /** "01:08" */ time: string; line: string; /** 0 to 9: which of the floor's ten moments */ part: number; /** the floor's name */ name: string }
/** The moment of the night a number is. A place that does not exist has no line. */
export const momentOf = (t: number, n: number): Moment => SUPPLY[t] && n >= 1 && n <= SUPPLY[t] ? momentAt(t, n) : { beat: 0, floor: 0, time: '', line: '', part: 0, name: '' };

// ---------- who remembers ----------
/** A beat this guild let go: the beat, who it was, and who carries it now. */
export type Quiet = [number, string, string];
const okHid = (h: unknown) => h === '' || HEROES.some(d => d.id === h);
if (S.quiet) S.quiet = Array.isArray(S.quiet) ? S.quiet.filter(q => Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 1 && q[0] <= 10000 && okHid(q[1]) && okHid(q[2])).slice(-2000) : [];
/** Called by toAsh: the beats of numbered heroes that are gone go quiet, and whoever took their fire carries them. */
export function keepQuiet(gone: Pick<Hero, 'born' | 'hid'>[], heir?: Pick<Hero, 'hid'>) {
  const list = gone.filter(h => h.born && SUPPLY[h.born.t]).map(h => [beatOf(h.born!.t, h.born!.n), h.hid ?? '', heir?.hid ?? ''] as Quiet);
  if (list.length) S.quiet = [...(S.quiet ?? []), ...list].slice(-2000);
}
export interface Witness { beat: number; hero?: Hero; quiet?: Quiet }
/** The guild's witnesses, moment by moment: key = floor * 10 + part. */
export function witnesses(): Map<number, Witness[]> {
  const m = new Map<number, Witness[]>(), put = (w: Witness) => { const i = w.beat - 1, k = (Math.floor(i / 1000) + 1) * 10 + Math.floor(i % 1000 / 100); m.set(k, [...(m.get(k) ?? []), w]); };
  for (const h of S.heroes) if (h.born && SUPPLY[h.born.t]) put({ beat: beatOf(h.born.t, h.born.n), hero: h });
  for (const q of S.quiet ?? []) put({ beat: q[0], quiet: q });
  return m;
}

// ---------- the world, as the count falls ----------
/** From how many quiet beats on, and what the Marches notice. It never says which of the two endings is coming. */
const STAGES: [number, string][] = [
  [0, 'The heart below has every beat it ever had.'],
  [1, 'The heart has begun to miss a beat here and there. Orindel heard the first one go. So did the dogs.'],
  [100, 'The hum in the well comes a moment late now. Nobody mentions it. Everybody waits for it.'],
  [500, 'The Crack looks a hand narrower over the Spire, on clear nights, to people who have had to look at it for seven years.'],
  [1000, 'Streets show in the Rift at low light. Some of them have lamps.'],
  [2500, 'A quarter of the night is quiet. The guardians have begun to look up.'],
  [5000, 'Half the night is quiet. You can hear the rest of it better.'],
  [9000, 'You could learn the names of all who are left. Some people have.'],
  [10000, 'The night is over.'],
];
const stageAt = (gone: number) => STAGES.reduce((a, x, i) => (gone >= x[0] ? i : a), 0);
/** The true state of the world's night, or null while the record can not be read. */
export function worldNight(): { gone: number; left: number; line: string } | null {
  const w = world(); if (!w) return null; const gone = w.ash.reduce((a, b) => a + b, 0);
  return { gone, left: Math.max(0, 10000 - gone), line: STAGES[stageAt(gone)][1] };
}
/** The toll: when the world passes a mark this guild has not heard of yet, the bell in Town rings once. */
function toll() {
  const w = worldNight(); if (!w) return; const at = stageAt(w.gone), was = S.flags.toll53;
  if (was === at) return; S.flags.toll53 = at; G.save?.();
  if (typeof was === 'number' && at > was) setTimeout(() => G.toast?.(`The bell in Town rings once. ${w.left.toLocaleString('en')} still beat. ${w.line}`, 'epic'), 1200);
}
onWorld(toll);
