// v59: the fight of five against five, without a screen (arena59.ts draws it). Everyone strikes on their own, front row against front row;
// a power fills with time and with blows, and waits for a tap on the player's side. All chance comes from one seeded stream, so a fight
// can be played again step for step (tests/clash5.test.ts). Nothing here reads the save.
import type { HeroClass } from './data';

export interface Entry { cls: HeroClass; hid?: string; name: string; power: number; /** 0 to 3: how far the barracks of this one have come */ guard: number; /** v60, the clan's boss: health of its own, and how much of it is left when the fight begins */ boss?: { max: number; left: number } }
export interface Unit extends Entry { side: 0 | 1; /** place in the squad: 0 and 1 stand in front */ at: number; hp: number; max: number; atk: number; next: number; charge: number; /** moment the game releases a full power */ due: number; jam: number; crack: number; wall: number; ward: number }
export type Ev = { k: 'hit'; from: number; to: number; n: number; big?: boolean } | { k: 'dodge'; to: number } | { k: 'heal'; to: number; n: number } | { k: 'power'; from: number; to: number[] } | { k: 'down'; to: number };
export interface Fight { units: Unit[]; t: number; /** -1 while it goes on, else the side that won */ won: -1 | 0 | 1; rnd: () => number; auto: boolean; /** seconds */ limit: number }

/** Longest fight in seconds; then the side with more of its health left wins. */
export const LONGEST = 75;
/** How a trade fights: health, blows a second as a share, seconds between blows. */
const TRADE: Record<HeroClass, { hp: number; hit: number; every: number }> = {
  warden: { hp: 1.45, hit: 0.72, every: 2.4 }, smith: { hp: 1.2, hit: 1, every: 2.6 }, medic: { hp: 1, hit: 0.65, every: 2.2 }, hunter: { hp: 0.88, hit: 1.2, every: 2 },
  oracle: { hp: 0.95, hit: 0.95, every: 2.2 }, hacker: { hp: 0.95, hit: 1, every: 2 }, scout: { hp: 0.95, hit: 1.1, every: 1.6 },
};
/** What the soldiers of a trade add for each of their three grades. five59.ts says it in words. */
export const GUARD = { smith: 0.08, hacker: 0.06, hunter: 0.1, oracle: 1, warden: 0.05, medic: 0.03, scout: 0.08 } as const;
/** v60 (owner 2026-12-25): every trade has a role, and a role has its row. Tanks in front take less, damage dealers behind strike harder,
 *  supports behind fill their power sooner. roles60.ts says it in words. */
export type Role = 'tank' | 'support' | 'damage';
export const ROLE: Record<HeroClass, Role> = { warden: 'tank', smith: 'tank', medic: 'support', oracle: 'support', hunter: 'damage', scout: 'damage', hacker: 'damage' };
export const ROW = { tank: 0.2, support: 0.2, damage: 0.15 } as const;
/** Stands in the row of their role. */
export const inRow = (cls: HeroClass, at: number) => (ROLE[cls] === 'tank') === at < 2;
const FILL = 9, MEND_EVERY = 4;

export function begin(us: Entry[], them: Entry[], rnd: () => number, auto = false, limit = LONGEST): Fight {
  const units: Unit[] = [];
  [us, them].forEach((l, s) => l.slice(0, 5).forEach((e, at) => { const k = TRADE[e.cls], max = e.boss?.max ?? Math.round((140 + 9 * e.power) * k.hp);
    units.push({ ...e, side: s as 0 | 1, at, max, hp: e.boss?.left ?? max, atk: (5 + 0.42 * e.power) * k.hit * k.every, next: 0.8 + rnd() * 1.2, charge: rnd() * 0.25, due: 0, jam: 0, crack: 0, wall: 0, ward: e.cls === 'oracle' ? e.guard : 0 }); }));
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
  if (to.ward > 0) { to.ward--; out.push({ k: 'dodge', to: ix }); return; }
  let n = u.atk * mul * (0.9 + f.rnd() * 0.2);
  if (u.cls === 'smith' && to.at < 2) n *= 1 + GUARD.smith * u.guard;
  if (ROLE[u.cls] === 'damage' && inRow(u.cls, u.at)) n *= 1 + ROW.damage; if (ROLE[to.cls] === 'tank' && inRow(to.cls, to.at)) n *= 1 - ROW.tank;
  if (to.at < 2) n *= 1 - GUARD.warden * grade(f, to.side, 'warden');
  if (to.crack > f.t) n *= 1.25; if (to.wall > f.t) n *= 0.5;
  n = Math.max(1, Math.round(n)); to.hp = Math.max(0, to.hp - n); if (to.charge < 1) to.charge = Math.min(1, to.charge + 0.25 * n / to.max);
  out.push({ k: 'hit', from, to: ix, n, ...(big ? { big } : {}) }); if (!to.hp) out.push({ k: 'down', to: ix });
}
function mend(f: Fight, u: Unit, share: number, out: Ev[]) { const n = Math.min(u.max - u.hp, Math.round(u.max * share)); if (n > 0 && u.hp > 0) { u.hp += n; out.push({ k: 'heal', to: f.units.indexOf(u), n }); } }

/** Lets a full power go. False when it is not ready. */
export function release(f: Fight, i: number, out: Ev[]): boolean {
  const u = f.units[i]; if (!u || f.won >= 0 || u.hp <= 0 || u.charge < 1 || u.jam > f.t) return false;
  const foes = live(f, 1 - u.side), ours = live(f, u.side); if (!foes.length) return false; u.charge = 0; u.due = 0;
  const low = [...foes].sort((a, b) => a.hp - b.hp)[0], ready = [...foes].sort((a, b) => b.charge - a.charge)[0], back = foes.filter(x => x.at > 1).sort((a, b) => b.atk - a.atk)[0] ?? low, near = across(f, u)!;
  const at = (l: Unit[]) => { out.push({ k: 'power', from: i, to: l.map(x => f.units.indexOf(x)) }); };
  switch (u.cls) {
    case 'smith': at([near]); near.crack = f.t + 6; strike(f, u, near, 2.4, out, true); break;
    case 'hacker': at([ready]); ready.charge = 0; ready.jam = f.t + 4; strike(f, u, ready, 1.7, out, true); break;
    case 'hunter': at([low]); strike(f, u, low, 2.8, out, true); break;
    case 'oracle': at(ours); ours.forEach(x => { x.ward = Math.max(x.ward, 1); }); strike(f, u, near, 1, out, true); break;
    case 'warden': at(ours); ours.forEach(x => { x.wall = f.t + 4; }); strike(f, u, near, 1, out, true); break;
    case 'medic': at(ours); ours.forEach(x => mend(f, x, 0.13, out)); break;
    case 'scout': at([back]); strike(f, u, back, 2.6, out, true); break;
  }
  settle(f); return true;
}
function settle(f: Fight) {
  if (f.won >= 0) return; const a = live(f, 0).length, b = live(f, 1).length;
  if (!b) f.won = 0; else if (!a) f.won = 1; else if (f.t >= f.limit) { if (f.units.some(u => u.boss)) { f.won = 1; return; } // a boss is beaten only when it falls
    const left = (s: number) => { const l = f.units.filter(u => u.side === s); return l.reduce((x, u) => x + u.hp, 0) / l.reduce((x, u) => x + u.max, 0); }; f.won = left(0) >= left(1) ? 0 : 1; }
}
/** One short step of the fight. Returns what happened in it, in order. */
export function step(f: Fight, dt: number): Ev[] {
  const out: Ev[] = []; if (f.won >= 0) return out; const was = f.t; f.t += dt;
  // whoever is listed first would strike first on every step, so the sides take turns
  const order = [...f.units.keys()]; if (Math.round(f.t / dt) % 2) order.reverse();
  for (const i of order) { const u = f.units[i]; if (u.hp <= 0 || f.won >= 0) continue;
    if (u.jam > f.t) continue;
    if (u.charge < 1) u.charge = Math.min(1, u.charge + dt / FILL * (ROLE[u.cls] === 'support' && inRow(u.cls, u.at) ? 1 + ROW.support : 1) * (1 - GUARD.hacker * grade(f, 1 - u.side, 'hacker')));
    if (u.charge >= 1 && (u.side === 1 || f.auto)) { if (!u.due) u.due = f.t + 0.5 + f.rnd() * 1.4; else if (f.t >= u.due) { release(f, i, out); continue; } }
    if (f.t >= u.next) { const to = across(f, u); u.next = f.t + TRADE[u.cls].every * (0.94 + f.rnd() * 0.12) * (u.cls === 'scout' ? 1 - GUARD.scout * u.guard : 1);
      if (to) { strike(f, u, to, 1, out); if (u.cls === 'hunter' && f.rnd() < GUARD.hunter * u.guard) strike(f, u, across(f, u) ?? to, 1, out); } }
    settle(f);
  }
  if (Math.floor(f.t / MEND_EVERY) > Math.floor(was / MEND_EVERY)) for (const s of [0, 1]) { const g = grade(f, s, 'medic'), l = live(f, s).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (g && l) mend(f, l, GUARD.medic * g, out); }
  settle(f); return out;
}
