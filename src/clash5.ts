// v59: the fight of five against five, without a screen (arena59.ts draws it). Everyone strikes on their own, front row against front row;
// a power fills with time and with blows, and waits for a tap on the player's side. What each hero's power does: powers5.ts. All chance comes from one seeded stream, so a fight
// can be played again step for step (tests/clash5.test.ts). Nothing here reads the save.
import type { HeroClass } from './data';
import { steps5, type Who } from './powers5.ts';

export interface Entry { cls: HeroClass; hid?: string; name: string; power: number; /** 0 to 3: how far the barracks of this one have come */ guard: number; /** v70: how many times five levels, 0 to 6 (marks70.ts) */ mark?: number; /** v60, the clan's boss: health of its own, and how much of it is left when the fight begins */ boss?: { max: number; left: number } }
/** Changes with every change to what a fight does: a fight kept from other rules can not be shown again (clanhost.ts). */
export const RULES = 99;
interface Hold { n: number; till: number; /** who raised it */ by?: number }
export interface Unit extends Entry { side: 0 | 1; /** place in the squad: 0 and 1 stand in front */ at: number; hp: number; max: number; atk: number; next: number; charge: number; /** moment the game releases a full power */ due: number; jam: number; crack: number; /** the end of the last wall, for the picture */ wall: number; ward: number;
  /** v64: what holds blows off and what makes own ones harder, each with its own end; share given back until `backT`; what burns this one and which helpers they lead */ walls: Hold[]; rages: Hold[]; back: number; backT: number; burns: { from: number; n: number; till: number }[]; pals: { n: number; till: number; who: Who } | null;
  /** v99: health this one kept in the squad: healed, held off by a wall of theirs, or spared by a blow that missed because of them */ saved: number; wardBy: number }
export type Ev = { k: 'hit'; from: number; to: number; n: number; big?: boolean } | { k: 'dodge'; to: number } | { k: 'heal'; to: number; n: number; /** whose power it was; left out for the medics of the barracks */ from?: number } | { k: 'power'; from: number; to: number[] } | { k: 'down'; to: number };
export interface Fight { units: Unit[]; t: number; /** -1 while it goes on, else the side that won */ won: -1 | 0 | 1; rnd: () => number; auto: boolean; /** v136: the player has tapped a power in this fight */ hand?: boolean; /** seconds */ limit: number }

/** Longest fight in seconds; then the side with more of its health left wins. */
export const LONGEST = 75;
/** How a trade fights: health, blows a second as a share, seconds between blows. */
const TRADE: Record<HeroClass, { hp: number; hit: number; every: number }> = {
  warden: { hp: 1.35, hit: 0.8, every: 2.4 }, smith: { hp: 1.2, hit: 0.95, every: 2.6 }, medic: { hp: 1.1, hit: 1, every: 2.2 }, hunter: { hp: 1, hit: 1.3, every: 2 },
  oracle: { hp: 1.05, hit: 1.1, every: 2.2 }, hacker: { hp: 1.05, hit: 1.2, every: 2 }, scout: { hp: 1, hit: 1.25, every: 1.6 },
};
/** What the soldiers of a trade add for each of their three grades. five59.ts says it in words. */
export const GUARD = { smith: 0.08, hacker: 0.06, hunter: 0.1, oracle: 1, warden: 0.05, medic: 0.03, scout: 0.08 } as const;
/** v60 (owner 2026-12-25): every trade has a role, and a role has its row. Tanks in front take less, damage dealers behind strike harder,
 *  supports behind fill their power sooner. roles60.ts says it in words. */
export type Role = 'tank' | 'support' | 'damage';
export const ROLE: Record<HeroClass, Role> = { warden: 'tank', smith: 'tank', medic: 'support', oracle: 'support', hunter: 'damage', scout: 'damage', hacker: 'damage' };
export const ROW = { tank: 0.15, support: 0.3, damage: 0.15 } as const;
/** Stands in the row of their role. */
export const inRow = (cls: HeroClass, at: number) => (ROLE[cls] === 'tank') === at < 2;
/** Seconds a full power of the player waits before it goes off by itself. Without this a player who did not know about the tap lost every
 *  single fight. Whoever taps gets more time to choose the moment. */
export const IDLE = 1.8, HELD = 5;
const FILL = 9, MEND_EVERY = 4;

export function begin(us: Entry[], them: Entry[], rnd: () => number, auto = false, limit = LONGEST): Fight {
  const units: Unit[] = [];
  [us, them].forEach((l, s) => l.slice(0, 5).forEach((e, at) => { const k = TRADE[e.cls], max = e.boss?.max ?? Math.round((140 + 9 * e.power) * k.hp);
    units.push({ ...e, side: s as 0 | 1, at, max, hp: e.boss?.left ?? max, atk: (5 + 0.42 * e.power) * k.hit * k.every, next: 0.8 + rnd() * 1.2, charge: rnd() * 0.25, due: 0, jam: 0, crack: 0, wall: 0, ward: e.cls === 'oracle' ? e.guard : 0, walls: [], rages: [], back: 0, backT: 0, burns: [], pals: null, saved: 0, wardBy: -1 }); }));
  return { units, t: 0, won: -1, rnd, auto, limit };
}
const live = (f: Fight, side: number) => f.units.filter(u => u.side === side && u.hp > 0);
const grade = (f: Fight, side: number, cls: HeroClass) => live(f, side).reduce((a, u) => u.cls === cls ? Math.max(a, u.guard) : a, 0);
/** The front row stands in the way; the one straight across is struck first. */
function across(f: Fight, u: Unit): Unit | undefined {
  const l = live(f, 1 - u.side), front = l.filter(x => x.at < 2), row = front.length ? front : l;
  return row.sort((a, b) => Math.abs((a.at % 2) - (u.at % 2)) - Math.abs((b.at % 2) - (u.at % 2)) || a.at - b.at)[0];
}
function strike(f: Fight, u: Unit, to: Unit, mul: number, out: Ev[], big = false) {
  if (to.hp <= 0) return; const from = f.units.indexOf(u), ix = f.units.indexOf(to);
  if (to.ward > 0) { to.ward--; const by = f.units[to.wardBy]; if (by) by.saved += Math.min(to.hp, u.atk * mul * raged(f, u)); out.push({ k: 'dodge', to: ix }); return; }
  let n = u.atk * mul * raged(f, u) * (0.9 + f.rnd() * 0.2);
  if (u.cls === 'smith' && to.at < 2) n *= 1 + GUARD.smith * u.guard;
  if (ROLE[u.cls] === 'damage' && inRow(u.cls, u.at)) n *= 1 + ROW.damage; if (ROLE[to.cls] === 'tank' && inRow(to.cls, to.at)) n *= 1 - ROW.tank;
  if (to.at < 2) n *= 1 - GUARD.warden * grade(f, to.side, 'warden');
  if (to.crack > f.t) n *= 1.25; const w = walled(f, to); if (w < 1) { const by = f.units[to.walls.find(h => h.till > f.t && h.n === w)?.by ?? -1]; if (by) by.saved += Math.min(to.hp, n * (1 - w)); } n *= w;
  hurt(f, to, Math.max(1, Math.round(n)), from, out, big);
  if (to.backT > f.t && u.hp > 1) { const b = Math.min(u.hp - 1, Math.round(n * to.back)); if (b > 0) hurt(f, u, b, ix, out); } // it can not kill, so a fight has one last blow
}
/** The strongest wall and the strongest rage that still last; several do not add up. */
const walled = (f: Fight, u: Unit) => u.walls.reduce((a, h) => h.till > f.t ? Math.min(a, h.n) : a, 1), raged = (f: Fight, u: Unit) => u.rages.reduce((a, h) => h.till > f.t ? Math.max(a, h.n) : a, 1);
function hurt(f: Fight, to: Unit, n: number, from: number, out: Ev[], big = false) {
  if (to.hp <= 0) return; const ix = f.units.indexOf(to); to.hp = Math.max(0, to.hp - n); if (to.charge < 1) to.charge = Math.min(1, to.charge + 0.25 * n / to.max);
  out.push({ k: 'hit', from, to: ix, n, ...(big ? { big } : {}) }); if (!to.hp) out.push({ k: 'down', to: ix });
}
function mend(f: Fight, u: Unit, share: number, out: Ev[], from?: number) { const n = Math.min(u.max - u.hp, Math.round(u.max * share)); if (n > 0 && u.hp > 0) { u.hp += n; if (from !== undefined) f.units[from].saved += n; out.push({ k: 'heal', to: f.units.indexOf(u), n, ...(from !== undefined && { from }) }); } }

/** Whom a step of a power is for, among those who still stand. */
function whom(f: Fight, u: Unit, who: Who): Unit[] {
  const foes = live(f, 1 - u.side), ours = live(f, u.side), one = (x?: Unit) => x ? [x] : [];
  switch (who) {
    case 'near': return one(across(f, u));
    case 'low': return one([...foes].sort((a, b) => a.hp - b.hp)[0]);
    case 'back': return one(foes.filter(x => x.at > 1).sort((a, b) => b.atk - a.atk)[0] ?? [...foes].sort((a, b) => a.hp - b.hp)[0]);
    case 'row': { const l = foes.filter(x => x.at < 2); return l.length ? l : foes.slice(0, 2); }
    case 'most': return foes.slice(0, 3);
    case 'all': return foes;
    case 'ready': return one([...foes].sort((a, b) => b.charge - a.charge)[0]);
    case 'me': return [u];
    case 'us': return ours;
    case 'front': { const l = ours.filter(x => x.at < 2); return l.length ? l : [u]; }
    case 'weak': return one([...ours].sort((a, b) => a.hp / a.max - b.hp / b.max)[0]);
  }
}
/** The player tapped: every power that is full gets the longer time from now. */
export function byHand(f: Fight) { f.hand = true; for (const u of f.units) if (!u.side && u.due) u.due = f.t + HELD; }
/** Lets a full power go. False when it is not ready. A boss shrugs off half of every hold. */
export function release(f: Fight, i: number, out: Ev[]): boolean {
  const u = f.units[i]; if (!u || f.won >= 0 || u.hp <= 0 || u.charge < 1 || u.jam > f.t) return false;
  if (!live(f, 1 - u.side).length) return false; u.charge = 0; u.due = 0;
  // the foe is chosen once, so "that foe" in the words is the same one in every step
  const plan = steps5(u.cls, u.hid, u.mark), picked = new Map<Who, Unit[]>(); for (const s of plan) if (!picked.has(s.who)) picked.set(s.who, whom(f, u, s.who));
  out.push({ k: 'power', from: i, to: [...new Set([...picked.values()].flat())].map(x => f.units.indexOf(x)) });
  for (const s of plan) for (const x of picked.get(s.who)!) { if (x.hp <= 0) continue;
    switch (s.what) {
      case 'hit': strike(f, u, x, s.n, out, true); break;
      case 'stun': x.jam = Math.max(x.jam, f.t + s.t * (x.boss ? 0.5 : 1)); break;
      case 'drain': x.charge = 0; x.due = 0; break;
      case 'crack': x.crack = Math.max(x.crack, f.t + s.t); break;
      case 'ward': x.wardBy = i; x.ward += s.who === 'me' ? s.n : Math.max(0, s.n - x.ward); break;
      case 'wall': x.walls = [...x.walls.filter(h => h.till > f.t), { n: s.n, till: f.t + s.t, by: i }]; x.wall = Math.max(x.wall, f.t + s.t); break;
      case 'heal': mend(f, x, s.n, out, i); break;
      case 'fill': if (x !== u && x.charge < 1) x.charge = Math.min(1, x.charge + s.n); break;
      case 'rage': x.rages = [...x.rages.filter(h => h.till > f.t), { n: s.n, till: f.t + s.t }]; break;
      case 'burn': x.burns = [...x.burns.filter(b => b.from !== i), { from: i, n: s.n, till: f.t + s.t }]; break;
      case 'pals': u.pals = { n: s.n, till: f.t + s.t, who: s.who }; break;
      case 'back': x.back = s.n; x.backT = f.t + s.t; break;
    } }
  settle(f); return true;
}
/** Once a second: what burns goes on burning, on both sides before anyone counts who stands; then helpers strike, and the sides take turns to begin. */
function second(f: Fight, out: Ev[], order: number[]) {
  for (const i of order) { const x = f.units[i]; if (x.hp <= 0) continue;
    x.burns = x.burns.filter(b => b.till > f.t - 0.05); for (const b of x.burns) hurt(f, x, Math.max(1, Math.round(f.units[b.from].atk * b.n * (x.crack > f.t ? 1.25 : 1) * walled(f, x))), b.from, out); }
  settle(f);
  for (const i of order) { const x = f.units[i]; if (f.won >= 0) return; if (x.hp <= 0 || !x.pals) continue;
    if (x.pals.till <= f.t - 0.05) { x.pals = null; continue; } const to = whom(f, x, x.pals.who)[0]; if (to) strike(f, x, to, x.pals.n, out); settle(f); }
}
function settle(f: Fight) {
  if (f.won >= 0) return; const a = live(f, 0).length, b = live(f, 1).length;
  if (!a && !b) f.won = Math.floor(f.t * 10) % 2 ? 0 : 1; else if (!b) f.won = 0; else if (!a) f.won = 1; else if (f.t >= f.limit) { if (f.units.some(u => u.boss)) { f.won = 1; return; } // a boss is beaten only when it falls
    const left = (s: number) => { const l = f.units.filter(u => u.side === s); return l.reduce((x, u) => x + u.hp, 0) / l.reduce((x, u) => x + u.max, 0); }; f.won = left(0) >= left(1) ? 0 : 1; }
}
/** One short step of the fight. Returns what happened in it, in order. */
export function step(f: Fight, dt: number): Ev[] {
  const out: Ev[] = []; if (f.won >= 0) return out; const was = f.t; f.t += dt;
  // whoever is listed first would strike first on every step, so the sides take turns
  const order = [...f.units.keys()]; if (Math.round(f.t / dt) % 2) order.reverse();
  if (Math.floor(f.t) > Math.floor(was)) { second(f, out, Math.floor(f.t) % 2 ? order : [...order].reverse()); if (f.won >= 0) return out; }
  for (const i of order) { const u = f.units[i]; if (u.hp <= 0 || f.won >= 0) continue;
    if (u.jam > f.t) { if (!u.side && !f.auto) u.due = 0; continue; } // the wait for a tap starts anew after a jam
    if (u.charge < 1) u.charge = Math.min(1, u.charge + dt / FILL * (ROLE[u.cls] === 'support' && inRow(u.cls, u.at) ? 1 + ROW.support : 1) * (1 - GUARD.hacker * grade(f, 1 - u.side, 'hacker')));
    if (u.charge >= 1 && (u.side === 1 || f.auto)) { if (!u.due) u.due = f.t + 0.5 + f.rnd() * 1.4; else if (f.t >= u.due) { release(f, i, out); continue; } }
    else if (u.charge >= 1) { if (!u.due) u.due = f.t + (f.hand ? HELD : IDLE); else if (f.t >= u.due) { release(f, i, out); continue; } } // v136: a power nobody taps goes off by itself, only later
    if (f.t >= u.next) { const to = across(f, u); u.next = f.t + TRADE[u.cls].every * (0.94 + f.rnd() * 0.12) * (u.cls === 'scout' ? 1 - GUARD.scout * u.guard : 1);
      if (to) { strike(f, u, to, 1, out); if (u.cls === 'hunter' && f.rnd() < GUARD.hunter * u.guard) strike(f, u, across(f, u) ?? to, 1, out); } }
    settle(f);
  }
  if (Math.floor(f.t / MEND_EVERY) > Math.floor(was / MEND_EVERY)) for (const s of [0, 1]) { const g = grade(f, s, 'medic'), l = live(f, s).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (g && l) mend(f, l, GUARD.medic * g, out); }
  settle(f); return out;
}
