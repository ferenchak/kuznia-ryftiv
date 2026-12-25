// v61: the clans real people share, on the server (clans.mjs serves it, clannet.ts asks). The rules of the week are clan60.ts, the same as
// in a clan led by the game; seats without a person are taken by the game's commanders. Nothing here is drawn and nothing needs a clock
// of its own: whatever should have happened by now is worked out before each answer.
//
// What the server counts: who is in a clan, strikes, gifts and rift influence with their daily limits, the boss, the stores, the cup and
// its fights. What it takes on trust: how hard a strike was (at most two usual ones) and how strong a squad is (within bounds), because
// heroes are still raised in the player's browser. So nothing of value may ever hang on a clan until those are counted here too.
//
// People are known to each other by a name put together from two lists, never by words of their own, by a wallet or by an address.
import { begin, RULES, step, type Entry } from './clash5';
import { bossSize as soloSize, CLANS, chiefWork, commanders, CUP_DAY, CUP_INF, doneBy, giftWorth, leads, RIFT_CAP, roll, ROUND_AT, squadOf, STEPS60, STORES, STRIKES, STRIKE_DAYS, strikeInf, WORK_IDS, type ClanId, type WorkId } from './clan60';
import { HEROES, type HeroClass } from './data';
import { isLegend } from './legends';
import { FIRST61, LAST61 } from './names61';

/** 'u3' is the third person who came, 'b2' the game's commander number 2. */
export type Who = string;
export interface Man { u: number; name: [number, number]; since: number; seen: number; inf: number; dmg: number; day: string; strikes: number; rift: number; gift: boolean; five: Entry[]; /** strikes that have begun and may still bring damage: id, moment */ open: [string, number][]; /** questions answered lately, so that one asked twice counts once */ ids: string[]; /** what this person has earned; the game pays each once */ won: string[] }
export interface Bout { /** the rules it was fought by (clash5.ts RULES) */ v?: number; r: number; a: Who; b: Who; won: Who; A: Entry[]; B: Entry[]; seed: string }
export interface Clan61 { code: string; kind: ClanId; made: number; next: number; week: string; /** people when the week began: the boss is measured for them */ size: number; m: Record<string, Man>; chief: Who; work?: WorkId; cup?: { seats: Who[]; bouts: Bout[] }; /** founded after Friday began: this week has no cup, the first one comes with the next */ quiet?: string; /** what people who have left did this week: it stays with the clan */ gone?: { dmg: number; inf: number } }
export interface View { code: string; kind: ClanId; week: string; day: number; now: number; me: { who: Who; inf: number; hit: boolean; strikes: number; rift: number; gift: boolean; won: string[] }; list: { who: Who; name: string; hid: string; cls: HeroClass; inf: number; power: number }[]; worn: number; size: number; stores: number; chief: Who; work?: WorkId; /** no cup this week, the clan is too new */ quiet: boolean; cup?: { seats: Who[]; bouts: { r: number; a: Who; b: Who; won: Who }[] } }

const DAY = 864e5, WEEK = 7 * DAY, MONDAY = Date.UTC(1970, 0, 5), ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ALL = HEROES.filter(h => !isLegend(h.id));
export const PEOPLE = 9, OPEN_FOR = 10 * 60e3, GONE_AFTER = 21 * DAY;
export class No extends Error { constructor(readonly status: number, readonly code: string, text: string) { super(text); } }
const no = (status: number, code: string, text: string): never => { throw new No(status, code, text); };
const weekAt = (t: number) => new Date(MONDAY + Math.floor((t - MONDAY) / WEEK) * WEEK).toISOString().slice(0, 10), dayAt = (t: number) => new Date(t).toISOString().slice(0, 10);
export const nameText = (n: [number, number]) => `${FIRST61[n[0]]} ${LAST61[n[1]]}`;

const TRADES: HeroClass[] = ['warden', 'smith', 'medic', 'hacker', 'oracle', 'scout', 'hunter'], IDS = new Map(HEROES.map(h => [h.id, h]));
/** A squad from a page: one to five fighters of the game within bounds, at least one of them a hero with a name, or nothing. The rest may be recruits (five59.ts). */
export function cleanFive(x: unknown): Entry[] | null {
  if (!Array.isArray(x) || !x.length || x.length > 5) return null; const out: Entry[] = [];
  for (const e of x) { if (!e || typeof e !== 'object' || !Number.isFinite(e.power) || !TRADES.includes(e.cls)) return null; const h = e.hid === undefined ? undefined : IDS.get(String(e.hid)); if (!h && e.hid !== undefined) return null;
    out.push({ cls: h?.cls ?? e.cls, ...(h ? { hid: h.id } : {}), name: h?.name ?? 'Recruit', power: Math.round(Math.max(1, Math.min(3000, e.power))), guard: Math.max(0, Math.min(3, Math.floor(Number(e.guard)) || 0)) }); }
  return out.some(e => e.hid) ? out : null;
}
const cleanName = (x: unknown): [number, number] | null => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && Number.isInteger(x[1]) && x[0] >= 0 && x[0] < FIRST61.length && x[1] >= 0 && x[1] < LAST61.length ? [x[0], x[1]] : null;
const cleanId = (x: unknown) => typeof x === 'string' && /^[0-9a-f]{16,32}$/.test(x) ? x : no(400, 'bad', 'The question was damaged.');
const power = (l: Entry[]) => l.reduce((a, e) => a + e.power, 0);

/** A fight nobody touches, step for step the same wherever it is played again. True when side A wins. */
export function duel(A: Entry[], B: Entry[], seed: string): boolean { const f = begin(A, B, roll(seed), true); for (let i = 0; f.won < 0 && i < 1200; i++) step(f, 0.1); return f.won === 0; }

export interface Store { /** by code */ clans: Record<string, Clan61>; /** which clan a person is in */ at: Record<string, string> }
export function host(store: Store, o: { now: () => number; random: () => number; changed: () => void }) {
  const men = (c: Clan61) => Object.values(c.m).sort((a, b) => a.u - b.u), botsOf = (c: Clan61, n: number) => commanders(c.kind, c.week).slice(0, Math.max(0, PEOPLE - n)), dayNow = (c: Clan61, t: number) => Math.max(0, Math.min(7, (t - Date.parse(`${c.week}T00:00:00Z`)) / DAY));
  const size = (c: Clan61) => { const all = commanders(c.kind, c.week).reduce((a, k) => a + doneBy(c.kind, c.week, k, 7).dmg, 0), good = soloSize(c.kind, c.week) - all; return botsOf(c, c.size).reduce((a, k) => a + doneBy(c.kind, c.week, k, 7).dmg, 0) + good * c.size; };
  const dealt = (c: Clan61, day: number) => botsOf(c, c.size).reduce((a, k) => a + doneBy(c.kind, c.week, k, day).dmg, 0) + men(c).reduce((a, m) => a + m.dmg, c.gone?.dmg ?? 0), worn = (c: Clan61, day: number) => Math.min(1, dealt(c, day) / size(c));
  const table = (c: Clan61, day: number) => [...men(c).map(m => ({ who: `u${m.u}`, inf: m.inf })), ...botsOf(c, men(c).length).map(k => ({ who: `b${k.i}`, inf: doneBy(c.kind, c.week, k, day).inf }))].sort((a, b) => b.inf - a.inf || (a.who < b.who ? 1 : -1));
  /** What the commanders of Monday and all the people have brought: a friend who comes takes a place, not what lies in the stores. */
  const stores = (c: Clan61, day: number) => botsOf(c, c.size).reduce((a, k) => a + doneBy(c.kind, c.week, k, day).inf, 0) + men(c).reduce((a, m) => a + m.inf, c.gone?.inf ?? 0);
  const manOf = (c: Clan61, w: Who) => w[0] === 'u' ? men(c).find(m => m.u === +w.slice(1)) : undefined;
  /** The five of a seat: a person's own, or a set of the game's commander as strong as the clan's people are on average. */
  const fiveOf = (c: Clan61, w: Who): Entry[] => { const m = manOf(c, w); if (m) return m.five; const i = +w.slice(1) || 0, l = men(c), k = commanders(c.kind, c.week)[i], total = l.reduce((a, x) => a + power(x.five), 0) / Math.max(1, l.length) * k.f;
    return squadOf(`${c.kind}-${i}-five`, ALL, leads(c.kind, ALL)[i]).map(({ h, w: part }) => ({ cls: h.cls, hid: h.id, name: h.name, power: Math.max(8, Math.round(total * part)), guard: k.f > 1 ? 2 : 1 })); };
  /** Steps of the boss this person has earned by now. */
  const steps = (c: Clan61, m: Man, day: number) => { if (m.dmg > 0) for (const s of STEPS60) if (worn(c, day) * 100 >= s.at - 1e-6) give(m, `${c.week}:${s.at}`); };
  const give = (m: Man, id: string) => { if (!m.won.includes(id)) { m.won.push(id); if (m.won.length > 24) m.won.shift(); } };
  const pairs = (c: Clan61, r: number): [Who, Who][] => { const s = c.cup!.seats, w = (round: number, i: number) => c.cup!.bouts.filter(b => b.r === round)[i].won; return r === 0 ? [[s[7], s[8]]] : r === 1 ? [[s[0], w(0, 0)], [s[3], s[4]], [s[1], s[6]], [s[2], s[5]]] : r === 2 ? [[w(1, 0), w(1, 1)], [w(1, 2), w(1, 3)]] : [[w(2, 0), w(2, 1)]]; };
  /** Everything that should have happened in this clan's week by `day`. */
  function upTo(c: Clan61, day: number) {
    for (const m of men(c)) steps(c, m, day);
    if (day < CUP_DAY || c.quiet === c.week) return; c.cup ??= { seats: table(c, CUP_DAY).map(x => x.who), bouts: [] };
    for (let r = c.cup.bouts.length ? c.cup.bouts[c.cup.bouts.length - 1].r + 1 : 0; r < 4 && day >= ROUND_AT[r]; r++) pairs(c, r).map(([a, b], i): Bout => {
      const A = fiveOf(c, a), B = fiveOf(c, b), seed = `${c.code}-${c.week}-${r}-${i}`; return { v: RULES, r, a, b, A, B, seed, won: duel(A, B, seed) ? a : b };
    }).forEach(b => { c.cup!.bouts.push(b); const m = manOf(c, b.won); if (m) { m.inf += CUP_INF; give(m, `${c.week}:c${r}`); } });
  }
  function turn(c: Clan61) {
    const t = o.now(), week = weekAt(t);
    if (week > c.week) {
      const was = c.week; upTo(c, 7); if (c.cup) c.chief = c.cup.bouts[c.cup.bouts.length - 1].won; if (Date.parse(week) - Date.parse(was) > 1.5 * WEEK) c.chief = 'b0'; // cups nobody was there to see
      for (const [g, m] of Object.entries(c.m)) { if (t - m.seen > GONE_AFTER) { drop(c, g); continue; } m.inf = m.dmg = 0; m.open = []; }
      if (!store.clans[c.code]) return; if (c.chief[0] === 'u' && !manOf(c, c.chief)) c.chief = 'b0'; if (c.chief[0] === 'b' && +c.chief.slice(1) >= PEOPLE - men(c).length) c.chief = men(c).length < PEOPLE ? 'b0' : `u${men(c)[0].u}`;
      c.week = week; c.size = men(c).length; delete c.cup; delete c.work; delete c.quiet; delete c.gone; o.changed();
    }
    const n = c.cup?.bouts.length ?? -1; upTo(c, dayNow(c, t)); if ((c.cup?.bouts.length ?? -1) !== n) o.changed();
    const d = dayAt(t); for (const m of men(c)) if (m.day < d) { m.day = d; m.strikes = m.rift = 0; m.gift = false; }
  }
  /** Someone goes: their work stays, and the boss is measured for one person less. */
  function drop(c: Clan61, g: string) { const m = c.m[g]; if (m.dmg || m.inf) c.gone = { dmg: (c.gone?.dmg ?? 0) + m.dmg, inf: (c.gone?.inf ?? 0) + m.inf }; if (m.since < Date.parse(`${c.week}T00:00:00Z`) && c.size > 1) c.size--; delete c.m[g]; delete store.at[g]; if (!Object.keys(c.m).length) delete store.clans[c.code]; }
  const workOf = (c: Clan61): WorkId | undefined => c.chief[0] === 'u' ? c.work : chiefWork(c.kind, c.week);
  const view = (c: Clan61, g: string): View => { const t = o.now(), day = dayNow(c, t), m = c.m[g], list = table(c, day).map(x => { const p = manOf(c, x.who), five = fiveOf(c, x.who), top = p ? five.filter(e => e.hid).reduce((a, b) => b.power > a.power ? b : a) : null, l = p ? null : leads(c.kind, ALL)[+x.who.slice(1)];
    return { who: x.who, inf: x.inf, name: p ? nameText(p.name) : CLANS[c.kind].people[+x.who.slice(1)], hid: top?.hid ?? l!.id, cls: top?.cls ?? l!.cls, power: power(five) }; });
    // A seat of the cup, or the chief's, may belong to a commander whose place a newcomer has taken since.
    for (const w of [c.chief, ...(c.cup?.seats ?? [])]) if (w[0] === 'b' && !list.some(x => x.who === w)) { const i = +w.slice(1), l = leads(c.kind, ALL)[i]; list.push({ who: w, inf: -1, name: CLANS[c.kind].people[i], hid: l.id, cls: l.cls, power: power(fiveOf(c, w)) }); }
    return { code: c.code, kind: c.kind, week: c.week, day, now: t, me: { who: `u${m.u}`, inf: m.inf, hit: m.dmg > 0, strikes: m.strikes, rift: m.rift, gift: m.gift, won: m.won }, list, worn: worn(c, day), size: size(c), stores: stores(c, day), chief: c.chief, work: workOf(c), quiet: c.quiet === c.week, ...(c.cup ? { cup: { seats: c.cup.seats, bouts: c.cup.bouts.map(({ r, a, b, won }) => ({ r, a, b, won })) } } : {}) }; };
  const mine = (g: string): [Clan61, Man] => { const c = store.clans[store.at[g]]; if (!c?.m[g]) return no(404, 'none', 'You are in no clan with other people.'); c.m[g].seen = o.now(); turn(c); if (!c.m[g]) return no(404, 'none', 'You are in no clan with other people.'); return [c, c.m[g]]; };
  const enter = (c: Clan61, g: string, b: Record<string, unknown>) => {
    const five = cleanFive(b.five) ?? no(400, 'bad', 'The question was damaged.'), name = cleanName(b.name) ?? no(400, 'bad', 'The question was damaged.');
    if (men(c).some(m => m.name.join() === name.join())) no(409, 'name', 'Somebody in this clan has this name already. Take another one.');
    c.m[g] = { u: c.next++, name, since: o.now(), seen: o.now(), inf: 0, dmg: 0, day: dayAt(o.now()), strikes: 0, rift: 0, gift: false, five, open: [], ids: [], won: [] }; store.at[g] = c.code;
  };
  const twice = (m: Man, id: string) => { if (m.ids.includes(id)) return true; m.ids.push(id); if (m.ids.length > 30) m.ids.shift(); return false; };

  /** Every question a page can ask. `g` is the code of the player's key, checked before this. */
  const DO: Record<string, (g: string, b: Record<string, unknown>) => unknown> = {
    view(g, b) { const [c, m] = mine(g), five = cleanFive(b.five); if (five) m.five = five; return view(c, g); },
    found(g, b) {
      if (store.clans[store.at[g]]?.m[g]) { const [c] = mine(g); return view(c, g); } const kind = b.kind as ClanId; if (!Object.hasOwn(CLANS, String(kind))) no(400, 'bad', 'The question was damaged.');
      let code = ''; do code = Array.from({ length: 8 }, () => ABC[Math.floor(o.random() * ABC.length)]).join(''); while (store.clans[code]);
      const c: Clan61 = { code, kind, made: o.now(), next: 1, week: weekAt(o.now()), size: 1, m: {}, chief: 'b0' }; if (dayNow(c, o.now()) >= CUP_DAY) c.quiet = c.week; enter(c, g, b); store.clans[code] = c; turn(c); return view(c, g);
    },
    join(g, b) {
      const code = String(b.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), c = Object.hasOwn(store.clans, code) ? store.clans[code] : no(404, 'code', 'No clan has this code. Check the letters.');
      if (store.at[g] === code && c.m[g]) { mine(g); return view(c, g); } if (store.clans[store.at[g]]?.m[g]) no(409, 'in', 'You are in a clan already. Leave it first.');
      turn(c); if (!store.clans[code]) no(404, 'code', 'No clan has this code. Check the letters.'); if (men(c).length >= PEOPLE) no(409, 'full', 'This clan is full: nine people are in it.'); enter(c, g, b); return view(c, g);
    },
    leave(g) { const [c, m] = mine(g), t = o.now(); if (dayNow(c, t) >= CUP_DAY && c.quiet !== c.week) no(409, 'cup', 'Nobody leaves a clan during its cup. You can go from Monday.'); const chief = c.chief === `u${m.u}`; drop(c, g); if (chief) c.chief = 'b0'; return { left: true }; },
    begin(g, b) {
      const [c, m] = mine(g), id = cleanId(b.id), day = dayNow(c, o.now()); if (m.open.some(x => x[0] === id)) return view(c, g);
      if (day >= STRIKE_DAYS) no(409, 'over', 'The boss is struck from Monday to Thursday.'); if (worn(c, day) >= 1) no(409, 'dead', 'The boss has fallen already.'); if (m.strikes >= STRIKES) no(409, 'day', 'Your three strikes of today are spent.');
      m.strikes++; m.inf += strikeInf(c.kind, 0, 1); m.open = [...m.open.filter(x => o.now() - x[1] < OPEN_FOR), [id, o.now()]]; return view(c, g);
    },
    hit(g, b) {
      const [c, m] = mine(g), id = cleanId(b.id), at = m.open.findIndex(x => x[0] === id); if (at < 0) return view(c, g); // counted already, or its week is over
      const [[, t]] = m.open.splice(at, 1), share = Number(b.share); if (o.now() - t > OPEN_FOR || !(share >= 0)) return view(c, g);
      const day = dayNow(c, o.now()), missing = size(c) - dealt(c, day), n = Math.min(2, share); m.dmg += b.fell === true && missing <= 2.2 ? Math.max(n, missing + 1e-6) : n; m.inf += strikeInf(c.kind, n, 1) - strikeInf(c.kind, 0, 1); steps(c, m, day); return view(c, g);
    },
    gift(g) { const [c, m] = mine(g), gave = !m.gift; if (gave) { m.gift = true; m.inf += giftWorth(c.kind); } return { ...view(c, g), gave }; },
    run(g, b) { const [c, m] = mine(g), id = cleanId(b.id), n = Math.floor(Number(b.n)); if (n > 0 && !twice(m, id)) { const got = Math.min(n, RIFT_CAP(c.kind) - m.rift); if (got > 0) { m.rift += got; m.inf += got; } } return view(c, g); },
    work(g, b) { const [c, m] = mine(g), w = b.work as WorkId; if (!WORK_IDS.includes(w)) no(400, 'bad', 'The question was damaged.'); if (c.chief !== `u${m.u}`) no(403, 'chief', 'Only the chief chooses what the stores pay for.'); if (c.work && stores(c, dayNow(c, o.now())) >= STORES) no(409, 'runs', 'The work has begun. It runs until Sunday night.'); c.work = w; return view(c, g); },
    bout(g, b) { const [c] = mine(g), x = c.cup?.bouts[Number(b.i)] ?? no(404, 'none', 'This fight has not been fought yet.'); return { ...x, A: x.A, B: x.B }; },
  };
  return { /** Turns the week of every clan, so that the ones nobody visits any more are closed. */ sweep() { for (const c of Object.values(store.clans)) if (c.week < weekAt(o.now())) turn(c); }, ask(op: string, g: string, b: Record<string, unknown>) { const f = Object.hasOwn(DO, op) ? DO[op] : no(404, 'path', 'No such address.'), r = f(g, b); if (op !== 'bout') o.changed(); return r; }, view, turn };
}
