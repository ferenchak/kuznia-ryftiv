// v64 (owner 2026-12-25): one hero, one superpower. In the ring a hero uses the power they are named for, not one shared by a whole trade.
// This is the list: what each power does in a fight of five against five, step by step, and the words for it. The words are made from the
// steps, so a card can never promise what the fight does not do. clash5.ts plays the steps; tests/clash5.test.mjs keeps the powers even.
//   who    near: across, low: least health, back: the strongest behind the front, row: their front pair, most: three of them, all, ready: nearest to a full power
//          me, us: the squad, front: our front pair, weak: the worst hurt of ours
//   what   hit n blows | stun t s | drain | crack t s | ward n blows | wall n of the damage for t s | heal share | fill share | rage n times for t s | burn n blows a second for t s
//          pals n blows a second for t s | back share returned for t s
import type { HeroClass } from './data';
import { markMul } from './marks70.ts';

export type Who = 'near' | 'low' | 'back' | 'row' | 'most' | 'all' | 'ready' | 'me' | 'us' | 'front' | 'weak';
export type What = 'hit' | 'stun' | 'drain' | 'crack' | 'ward' | 'wall' | 'heal' | 'fill' | 'rage' | 'burn' | 'pals' | 'back';
export interface Step5 { who: Who; what: What; n: number; t: number }
const read = (s: string): Step5[] => s.split(' ').map(x => { const [who, what, n = '0', t = '0'] = x.split(':'); return { who: who as Who, what: what as What, n: +n, t: +t }; });

const OWN: Record<string, string> = {
  // tanks
  bor: 'row:hit:1.5 row:stun:0:1.2', hnat: 'row:burn:0.75:5', ostap: 'near:hit:1.8 me:rage:2.5:8', yevka: 'row:hit:1 row:drain', stepan: 'near:hit:2.2 back:hit:1.7', mykyta: 'row:hit:1 near:stun:0:2',
  tor: 'us:wall:0.6:4 near:hit:1', bohdan: 'all:stun:0:1.2 near:hit:1', kael: 'me:wall:0.5:6 me:back:0.3:6', halyna: 'front:wall:0.5:4', iryna: 'near:pals:0.65:6 weak:heal:0.08',
  // supports
  eos: 'us:fill:0.45 weak:heal:0.12', nyx: 'us:ward:1 near:hit:1', alder: 'all:stun:0:0.8 weak:heal:0.12', taras: 'all:stun:0:1.5', zoryana: 'most:hit:1.5', svit: 'all:hit:0.9 us:heal:0.03', orysia: 'us:ward:1 me:ward:1',
  olena: 'weak:heal:0.3', ruzha: 'most:burn:0.32:5 weak:heal:0.1', marta: 'us:heal:0.08 row:crack:0:4', zina: 'all:burn:0.12:5 us:heal:0.05', fedir: 'us:heal:0.08 us:rage:1.15:5', lada: 'row:burn:0.25:5 weak:heal:0.2',
  // damage dealers
  lira: 'all:hit:0.8', mia: 'all:stun:0:0.8 ready:drain', vira: 'ready:drain ready:hit:1.4 ready:stun:0:1.5', myron: 'row:burn:0.45:5', lesya: 'ready:drain ready:stun:0:4',
  wren: 'all:hit:0.8', danka: 'low:pals:0.5:6', vixen: 'back:hit:2 back:stun:0:1.5', yarko: 'back:stun:0:3 back:hit:1.2', bila: 'low:hit:1.2 me:rage:1.6:8', vovk: 'near:pals:0.55:6',
  pylyp: 'low:pals:0.4:7', kit: 'row:hit:1.4', ivo: 'back:hit:3', oles: 'low:hit:3', sava: 'most:hit:1.1',
};
/** Someone without a name of their own (a recruit) uses the plain power of the trade. */
const TRADE5: Record<HeroClass, string> = { smith: 'near:hit:2.2 near:crack:0:6', hacker: 'ready:drain ready:hit:1.5', hunter: 'low:hit:2.4', oracle: 'us:ward:1', warden: 'us:wall:0.5:4', medic: 'us:heal:0.12', scout: 'back:hit:2.4' };
const made = new Map<string, Step5[]>();
/** v70: every mark (five levels) makes each step a little more: harder, longer or fuller. What can only be done or not done (a blow that misses, a power emptied)
 *  stays as it is; a power of blows that miss alone mends whoever is worst hurt as well, so a mark is never lost on it. */
const wardsOnly = (l: Step5[]) => l.every(s => s.what === 'ward');
const grown = (s: Step5, k: number): Step5 => ({ ...s, t: s.t && ['stun', 'crack'].includes(s.what) ? s.t * k : s.t,
  n: s.what === 'wall' ? 1 - (1 - s.n) * k : s.what === 'rage' ? 1 + (s.n - 1) * k : ['hit', 'heal', 'fill', 'burn', 'pals', 'back'].includes(s.what) ? s.n * k : s.n });
export const steps5 = (cls: HeroClass, hid?: string, mark = 0) => { const s = (hid && OWN[hid]) || TRADE5[cls], key = mark ? `${s}*${mark}` : s; let l = made.get(key); if (!l) made.set(key, l = mark ? [...read(s).map(x => grown(x, markMul(mark))), ...(wardsOnly(read(s)) ? read(`weak:heal:${0.01 * mark}`) : [])] : read(s)); return l; };

// ---------- in words ----------
// Few numbers: how hard in plain words, how long in seconds, a share only where it is the point (health, damage taken).
const p = (n: number) => Math.round(n * 100), hard = (n: number) => n < 0.95 ? 'Each blow is a little lighter than usual.' : n < 1.05 ? '' : n < 1.35 ? 'A little harder than usual.' : n < 1.9 ? 'Much harder than usual.' : n < 2.6 ? 'Twice as hard as usual.' : 'Almost three times as hard as usual.';
const SAY: { [k: string]: (n: number, t: number) => string } = {
  'near:hit': () => 'Strikes the foe in front.',
  'low:hit': () => 'Finds the weakest foe wherever they stand and strikes.',
  'back:hit': () => 'Slips past the front to the most dangerous foe and strikes.',
  'row:hit': () => 'Strikes both foes in front.',
  'most:hit': () => 'Strikes three foes.',
  'all:hit': () => 'Strikes every foe at once.',
  'ready:hit': () => 'Strikes the foe who is about to use a power.',
  'near:stun': (_, t) => `The foe in front can do nothing for ${t}\u00a0s.`,
  'back:stun': (_, t) => `The most dangerous foe can do nothing for ${t}\u00a0s.`,
  'row:stun': (_, t) => `Both foes in front can do nothing for ${t}\u00a0s.`,
  'all:stun': (_, t) => `No foe can do anything for ${t}\u00a0s.`,
  'ready:stun': (_, t) => `That foe can do nothing for ${t}\u00a0s.`,
  'ready:drain': () => 'Empties the power of the foe who is nearest to using it.',
  'row:drain': () => 'Empties the power of both foes in front.',
  'near:crack': (_, t) => `That foe takes a quarter more damage for ${t}\u00a0s.`,
  'row:crack': (_, t) => `Both foes in front take a quarter more damage for ${t}\u00a0s.`,
  'us:ward': () => 'The next blow on everyone in the squad misses.',
  'me:ward': () => 'One more blow on this hero misses.',
  'us:wall': (n, t) => `The whole squad takes ${p(1 - n)}% less damage for ${t}\u00a0s.`,
  'front:wall': (n, t) => `Your front pair takes ${p(1 - n)}% less damage for ${t}\u00a0s.`,
  'me:wall': (n, t) => `Takes ${p(1 - n)}% less damage for ${t}\u00a0s.`,
  'me:back': (n, t) => `Whoever strikes this hero gets ${p(n)}% of the blow back for ${t}\u00a0s.`,
  'us:heal': n => `Heals everyone in the squad by ${p(n)}% of their health.`,
  'weak:heal': n => `Heals the worst hurt of the squad by ${p(n)}% of their health.`,
  'us:fill': n => `Fills the powers of the others by ${p(n)}%.`,
  'me:rage': (n, t) => n < 2 ? `For ${t}\u00a0s this hero strikes much harder.` : `For ${t}\u00a0s this hero strikes more than twice as hard.`,
  'us:rage': (n, t) => `The whole squad strikes ${p(n - 1)}% harder for ${t}\u00a0s.`,
  'row:burn': (_, t) => `Both foes in front lose health for ${t}\u00a0s.`,
  'most:burn': (_, t) => `Three foes lose health for ${t}\u00a0s.`,
  'all:burn': (_, t) => `Every foe slowly loses health for ${t}\u00a0s.`,
  'low:pals': (_, t) => `A helper hunts the weakest foe for ${t}\u00a0s.`,
  'near:pals': (_, t) => `Helpers fight the foe in front for ${t}\u00a0s.`,
};
/** What the power does in the ring, one sentence for each step. */
export const arenaText = (cls: HeroClass, hid?: string, mark = 0) => steps5(cls, hid, mark).flatMap(s => [SAY[`${s.who}:${s.what}`](s.n, Math.round(s.t * 10) / 10), s.what === 'hit' ? hard(s.n) : '']).filter(Boolean).join(' ');
export const TRADE_NAME: Record<HeroClass, string> = { smith: 'Sunder', hacker: 'Jam', hunter: 'Pierce', oracle: 'Foresee', warden: 'Bulwark', medic: 'Mend', scout: 'Ambush' };
