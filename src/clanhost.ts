// v61: the clans real people share, on the server (clans.mjs serves it, clannet.ts asks). The rules of the week are clan60.ts, the same as
// in a clan led by the game; seats without a person are taken by the game's commanders. Nothing here is drawn and nothing needs a clock
// of its own: whatever should have happened by now is worked out before each answer.
//
// What the server counts: who is in a clan, strikes, gifts and rift influence with their daily limits, the boss, the stores, the cup and
// its fights. What it takes on trust: how hard a strike was (at most two usual ones) and how strong a squad is (within bounds), because
// heroes are still raised in the player's browser. So nothing of value may ever hang on a clan until those are counted here too.
//
// People are known to each other by a name put together from two lists, never by words of their own, by a wallet or by an address.
import { MARK_MAX, midMark } from './marks70';
import { begin, RULES, step, type Entry } from './clash5';
import { bossSize as soloSize, CLANS, chiefGoal, chiefWork, commanders, CUP_DAY, CUP_INF, doneBy, giftWorth, GOAL_AT, GOAL_DAYS, GOAL_IDS, goalSize, leads, RIFT_CAP, roll, ROUND_AT, squadOf, STEPS60, STORES, STRIKES, STRIKE_DAYS, strikeInf, WORK_IDS, type ClanId, type GoalId, type WorkId } from './clan60';
import { HEROES, type HeroClass } from './data';
import { isLegend } from './legends';
import { HELP61, besideReal, champions, GUILD_DAY, guildWeek, HELPERS, LIGHT_TOP, lights, masters, placeOf, SAT_AT, seasonNo, SHARE_AT, sharedLight, STAR_DAY, SUN_AT, weekIn, weight } from './guild66';
import { DEEP_ROOMS } from './rooms';
import { SYSTEMS } from './worlds';
import { FIRST61, LAST61 } from './names61';
import { WORDS102, WORDS_FOR, WORDS_KEPT } from './words102';

/** 'u3' is the third person who came, 'b2' the game's commander number 2. */
export type Who = string;
export interface Man { u: number; name: [number, number]; since: number; seen: number; inf: number; dmg: number; day: string; strikes: number; rift: number; gift: boolean; five: Entry[]; /** strikes that have begun and may still bring damage: id, moment */ open: [string, number][]; /** questions answered lately, so that one asked twice counts once */ ids: string[]; /** what this person has earned; the game pays each once */ won: string[]; /** the week they sent their squad to help the clan's champion */ help?: string; /** v111: what guests may see of the base; absent while its owner keeps it closed */ base?: Base111; /** what this person has done for each goal of the week */ wk?: Record<GoalId, number>; /** v108: the farthest room of a Deep run this week, as the page says */ deep?: { w: string; n: number }; /** v102: words said today, and when the last one was */ said?: { day: string; n: number; at: number } }
export interface Bout { /** the rules it was fought by (clash5.ts RULES) */ v?: number; r: number; a: Who; b: Who; won: Who; A: Entry[]; B: Entry[]; seed: string }
export interface Clan61 { /** v66: a random name for other clans of the guild, because the code opens the door */ pub?: number; code: string; kind: ClanId; made: number; next: number; week: string; /** people when the week began: the boss is measured for them */ size: number; m: Record<string, Man>; chief: Who; work?: WorkId; /** v111: the goal a person set as chief */ goal?: GoalId; cup?: { seats: Who[]; bouts: Bout[] }; /** founded after Friday began: this week has no cup, the first one comes with the next */ quiet?: string; /** what people who have left did this week: it stays with the clan */ gone?: { dmg: number; inf: number; wk?: Record<GoalId, number> }; /** v66: the guild it stands in */ g?: string; /** v102: ready-made words, the newest last: who, which (words102.ts), when */ words?: { w: Who; n: number; t: number; /** v111: who has answered it with a heart */ r?: Who[] }[] }
/** v66: one knockout of a guild. Seats are codes of clans, 'n0' to 'n7' the game's; on Sunday 'us' and 'r0' to 'r7'. */
export interface Cup66 { seats: Who[]; bouts: Bout[] }
/** Up to nine shared clans under one banner; every shared clan has one, at first alone. */
export interface Guild66 { code: string; made: number; clans: string[]; week: string; /** whose champion holds the chair this week */ master: Who; star: string; held: string[]; banners: Record<string, number>; /** v111: the Bastion: influence the guild has put into it, by season */ hall?: { no: number; n: number }; /** the master's choice for next week */ next?: string; sat?: Cup66; sun?: Cup66; /** the clan that won Saturday */ chair?: Who }
export interface GuildView { code: string; clans: { id: Who; me: boolean; name: string; chief: string; hid: string; cls: HeroClass; inf: number; folk: number }[]; master: Who; star: string; held: number; light: number; /** v111: what stands in the Bastion this season, this week's light with it */ hall?: number; seat: number; helpers: number; helped: boolean; /** this person's squad is out and may still help */ may: boolean; /** this person fights for the clan on Saturday, for the guild on Sunday */ champ: boolean; lead: boolean; /** may take the clan to another guild now */ move: boolean; next?: string; sat?: { seats: Who[]; bouts: { r: number; a: Who; b: Who; won: Who }[] }; sun?: { seats: Who[]; bouts: { r: number; a: Who; b: Who; won: Who }[] } }
export interface View { code: string; kind: ClanId; week: string; day: number; now: number; me: { who: Who; inf: number; hit: boolean; strikes: number; rift: number; gift: boolean; won: string[] }; list: { who: Who; name: string; hid: string; cls: HeroClass; inf: number; power: number; /** v102: strikes and a gift of today, and the damage of the week in usual strikes */ hits?: number; gave?: boolean; dmg?: number; /** v108: the week's farthest room of the Deep run */ deep?: number; /** v111: the base can be visited */ open?: boolean }[]; /** v102: what has been said lately, the newest last */ words?: { who: Who; n: number; t: number; /** v111: hearts, and is one of them mine */ r?: number; my?: boolean }[]; /** v111: the goal of the week, what the nine have of it and what is mine */ goal?: { id: GoalId; n: number; of: number; mine: number }; worn: number; size: number; stores: number; chief: Who; work?: WorkId; /** no cup this week, the clan is too new */ quiet: boolean; cup?: { seats: Who[]; bouts: { r: number; a: Who; b: Who; won: Who }[] }; guild: GuildView }

const DAY = 864e5, WEEK = 7 * DAY, MONDAY = Date.UTC(1970, 0, 5), ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ALL = HEROES.filter(h => !isLegend(h.id));
/** A strike lasts up to 45 seconds; the hardest that is believed needs at least this long. */
const FULL_STRIKE = 12e3;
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
    out.push({ cls: h?.cls ?? e.cls, ...(h ? { hid: h.id } : {}), name: h?.name ?? 'Recruit', power: Math.round(Math.max(1, Math.min(3000, e.power))), guard: Math.max(0, Math.min(3, Math.floor(Number(e.guard)) || 0)), mark: Math.max(0, Math.min(MARK_MAX, Math.floor(Number(e.mark)) || 0)) }); }
  return out.some(e => e.hid) ? out : null;
}
/** v111: what a page says of its base, for guests: levels of buildings, the farthest floor, how many heroes. It is shown and counts for nothing. */
export interface Base111 { b: Record<string, number>; floor: number; far: number; heroes: number }
export interface Visit { name: string; base: Base111; five: Entry[] }
const BLDS = ['keep', 'furnace', 'hall', 'tower', 'sluice', 'gate', 'armory', 'shrine', 'workshop', 'beacon'], upTo99 = (x: unknown, top: number) => Math.max(0, Math.min(top, Math.floor(Number(x)) || 0));
export function cleanBase(x: unknown): Base111 | null {
  if (!x || typeof x !== 'object') return null; const o = x as Record<string, unknown>, b = o.b as Record<string, unknown>; if (!b || typeof b !== 'object') return null;
  return { b: Object.fromEntries(BLDS.map(k => [k, upTo99(b[k], 60)] as const).filter(([k, n]) => n > 0 || k === 'keep').map(([k, n]) => [k, Math.max(k === 'keep' ? 1 : 0, n)])), floor: upTo99(o.floor, 99), far: upTo99(o.far, 99), heroes: upTo99(o.heroes, 9999) };
}
const cleanName = (x: unknown): [number, number] | null => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && Number.isInteger(x[1]) && x[0] >= 0 && x[0] < FIRST61.length && x[1] >= 0 && x[1] < LAST61.length ? [x[0], x[1]] : null;
const cleanId = (x: unknown) => typeof x === 'string' && /^[0-9a-f]{16,32}$/.test(x) ? x : no(400, 'bad', 'That arrived damaged. Try again.');
const power = (l: Entry[]) => l.reduce((a, e) => a + e.power, 0);

/** A fight nobody touches, step for step the same wherever it is played again. True when side A wins. */
export function duel(A: Entry[], B: Entry[], seed: string): boolean { const f = begin(A, B, roll(seed), true); for (let i = 0; f.won < 0 && i < 1200; i++) step(f, 0.1); return f.won === 0; }

export interface Store { /** by code */ clans: Record<string, Clan61>; /** which clan a person is in */ at: Record<string, string>; /** v66 */ guilds?: Record<string, Guild66> }
/** Fights nobody touches are decided by a few per cent of power (a tenth more wins nine of ten), so the game's squads stand much closer to the people here than in a clan fought by hand. */
const soft = (f: number) => 0.97 + (f - 1) * 0.3;
/** Barracks of the strongest squad: the game's squads have the same, up to the second step. */
const guardOf = (l: Man[]) => { const five = l.reduce<Entry[]>((a, m) => power(m.five) > power(a) ? m.five : a, []); return five.length ? Math.min(2, Math.round(five.reduce((a, e) => a + e.guard, 0) / five.length)) : 1; };
const markOf5 = (l: Man[]) => midMark(l.reduce<Entry[]>((a, m) => power(m.five) > power(a) ? m.five : a, []).filter(e => e.hid));
export function host(store: Store, o: { now: () => number; random: () => number; changed: () => void }) {
  const men = (c: Clan61) => Object.values(c.m).sort((a, b) => a.u - b.u), botsOf = (c: Clan61, n: number) => commanders(c.kind, c.week).slice(0, Math.max(0, PEOPLE - n)), dayNow = (c: Clan61, t: number) => Math.max(0, Math.min(7, (t - Date.parse(`${c.week}T00:00:00Z`)) / DAY));
  const size = (c: Clan61) => { const all = commanders(c.kind, c.week).reduce((a, k) => a + doneBy(c.kind, c.week, k, 7).dmg, 0), good = soloSize(c.kind, c.week) - all; return botsOf(c, c.size).reduce((a, k) => a + doneBy(c.kind, c.week, k, 7).dmg, 0) + good * c.size; };
  const dealt = (c: Clan61, day: number) => botsOf(c, c.size).reduce((a, k) => a + doneBy(c.kind, c.week, k, day).dmg, 0) + men(c).reduce((a, m) => a + m.dmg, c.gone?.dmg ?? 0), worn = (c: Clan61, day: number) => Math.min(1, dealt(c, day) / size(c));
  const table = (c: Clan61, day: number) => [...men(c).map(m => ({ who: `u${m.u}`, inf: m.inf })), ...botsOf(c, men(c).length).map(k => ({ who: `b${k.i}`, inf: doneBy(c.kind, c.week, k, day).inf }))].sort((a, b) => b.inf - a.inf || (a.who < b.who ? 1 : -1));
  /** What the commanders of Monday and all the people have brought: a friend who comes takes a place, not what lies in the stores. */
  const stores = (c: Clan61, day: number) => botsOf(c, c.size).reduce((a, k) => a + doneBy(c.kind, c.week, k, day).inf, 0) + men(c).reduce((a, m) => a + m.inf, c.gone?.inf ?? 0);
  const manOf = (c: Clan61, w: Who) => w[0] === 'u' ? men(c).find(m => m.u === +w.slice(1)) : undefined;
  /** The five of a seat: a person's own, or a set of the game's commander as strong as the clan's people are on average, and never far under the strongest of them. */
  const fiveOf = (c: Clan61, w: Who): Entry[] => { const m = manOf(c, w); if (m) return m.five; const i = +w.slice(1) || 0, l = men(c), k = commanders(c.kind, c.week)[i], total = Math.max(l.reduce((a, x) => a + power(x.five), 0) / Math.max(1, l.length), .85 * Math.max(0, ...l.map(x => power(x.five)))) * soft(k.f);
    return squadOf(`${c.kind}-${i}-five`, ALL, leads(c.kind, ALL)[i]).map(({ h, w: part }) => ({ cls: h.cls, hid: h.id, name: h.name, power: Math.max(8, Math.round(total * part)), guard: guardOf(l), mark: markOf5(l) })); };
  /** Steps of the boss this person has earned by now. */
  const none = (): Record<GoalId, number> => ({ runs: 0, strikes: 0, gifts: 0 }), wkOf = (m: Man) => m.wk ??= none();
  const goalOf = (c: Clan61): GoalId => c.goal ?? chiefGoal(c.kind, c.week);
  /** The goal of the week: how much the nine have of it, and how much it asks. */
  const goalNow = (c: Clan61, day: number) => { const id = goalOf(c), b = botsOf(c, c.size); return { id, n: b.reduce((a, k) => a + doneBy(c.kind, c.week, k, day)[id], 0) + men(c).reduce((a, m) => a + (m.wk?.[id] ?? 0), c.gone?.wk?.[id] ?? 0), of: goalSize(c.kind, c.week, id, b, c.size) }; };
  const steps = (c: Clan61, m: Man, day: number) => { const go = goalNow(c, day); if (go.n >= go.of && (m.wk?.[go.id] ?? 0) > 0) give(m, `${c.week}:${GOAL_AT}`); if (m.dmg > 0) for (const s of STEPS60) if (worn(c, day) * 100 >= s.at - 1e-6) give(m, `${c.week}:${s.at}`); };
  const give = (m: Man, id: string) => { if (!m.won.includes(id)) { m.won.push(id); if (m.won.length > 40) m.won.shift(); } };
  const pairs = (cup: Cup66, r: number): [Who, Who][] => { const s = cup.seats, w = (round: number, i: number) => cup.bouts.filter(b => b.r === round)[i].won; return r === 0 ? [[s[7], s[8]]] : r === 1 ? [[s[0], w(0, 0)], [s[3], s[4]], [s[1], s[6]], [s[2], s[5]]] : r === 2 ? [[w(1, 0), w(1, 1)], [w(1, 2), w(1, 3)]] : [[w(2, 0), w(2, 1)]]; };
  /** Everything that should have happened in this clan's week by `day`. */
  function upTo(c: Clan61, day: number) {
    for (const m of men(c)) steps(c, m, day);
    if (day < CUP_DAY || c.quiet === c.week) return; c.cup ??= { seats: table(c, CUP_DAY).map(x => x.who), bouts: [] };
    for (let r = c.cup.bouts.length ? c.cup.bouts[c.cup.bouts.length - 1].r + 1 : 0; r < 4 && day >= ROUND_AT[r]; r++) pairs(c.cup, r).map(([a, b], i): Bout => {
      const A = fiveOf(c, a), B = fiveOf(c, b), seed = `${c.code}-${c.week}-${r}-${i}`; return { v: RULES, r, a, b, A, B, seed, won: duel(A, B, seed) ? a : b };
    }).forEach(b => { c.cup!.bouts.push(b); const m = manOf(c, b.won); if (m) { m.inf += CUP_INF; give(m, `${c.week}:c${r}`); } });
  }
  function turn(c: Clan61) {
    const t = o.now(), week = weekAt(t); turnGuild(guildOf(c));
    if (week > c.week) {
      const was = c.week; upTo(c, 7); if (c.cup) c.chief = c.cup.bouts[c.cup.bouts.length - 1].won; if (Date.parse(week) - Date.parse(was) > 1.5 * WEEK) c.chief = 'b0'; // cups nobody was there to see
      for (const [g, m] of Object.entries(c.m)) { if (t - m.seen > GONE_AFTER) { drop(c, g); continue; } m.inf = m.dmg = 0; m.open = []; delete m.wk; }
      if (!store.clans[c.code]) return; if (c.chief[0] === 'u' && !manOf(c, c.chief)) c.chief = 'b0'; if (c.chief[0] === 'b' && +c.chief.slice(1) >= PEOPLE - men(c).length) c.chief = men(c).length < PEOPLE ? 'b0' : `u${men(c)[0].u}`;
      c.week = week; c.size = men(c).length; delete c.cup; delete c.work; delete c.goal; delete c.quiet; delete c.gone; o.changed();
    }
    const n = c.cup?.bouts.length ?? -1; upTo(c, dayNow(c, t)); if ((c.cup?.bouts.length ?? -1) !== n) o.changed();
    const d = dayAt(t); for (const m of men(c)) if (m.day < d) { m.day = d; m.strikes = m.rift = 0; m.gift = false; }
  }
  /** Someone goes: their work stays, and the boss is measured for one person less. */
  function drop(c: Clan61, g: string) { const m = c.m[g]; if (m.dmg || m.inf) { const wk = { ...none(), ...c.gone?.wk }; for (const id of GOAL_IDS) wk[id] += m.wk?.[id] ?? 0; c.gone = { dmg: (c.gone?.dmg ?? 0) + m.dmg, inf: (c.gone?.inf ?? 0) + m.inf, wk }; } if (m.since < Date.parse(`${c.week}T00:00:00Z`) && c.size > 1) c.size--; delete c.m[g]; delete store.at[g]; if (!Object.keys(c.m).length) { delete store.clans[c.code]; outOf(c); } }
  // ---------- v66: the guild ----------
  const guilds = store.guilds ??= {}, newCode = (in_: Record<string, unknown>) => { let code = ''; do code = Array.from({ length: 8 }, () => ABC[Math.floor(o.random() * ABC.length)]).join(''); while (in_[code]); return code; };
  const alone = (c: Clan61) => { const code = newCode(guilds); c.g = code; return guilds[code] = { code, made: o.now(), clans: [c.code], week: c.week, master: 'n0', star: SYSTEMS[0].id, held: [], banners: {} }; };
  const guildOf = (c: Clan61): Guild66 => (c.g ? guilds[c.g] : undefined) ?? alone(c);
  function outOf(c: Clan61) { const g = c.g ? guilds[c.g] : undefined; delete c.g; if (!g) return; g.clans = g.clans.filter(x => x !== c.code); if (!g.clans.length) delete guilds[g.code]; }
  const clansOf = (g: Guild66) => g.clans.map(x => store.clans[x]).filter(Boolean), besideOf = (g: Guild66) => besideReal(clansOf(g).map(c => c.kind)), sysOf = (id: string) => SYSTEMS.find(x => x.id === id) ?? SYSTEMS[0];
  /** Who carries the clan's banner: the winner of Friday's cup, or the chief in a week without one. */
  const champOf = (c: Clan61): Who => c.cup && c.cup.bouts.length >= 8 ? c.cup.bouts[c.cup.bouts.length - 1].won : c.chief, helpersOf = (c: Clan61) => men(c).filter(m => m.help === c.week).length;
  const stronger = (l: Entry[], k: number): Entry[] => l.map(e => ({ ...e, power: Math.round(e.power * k) }));
  /** The five that fights for a clan of people, with the squads that stand behind it: one half as strong as the champion's own helps in full, a weaker one by its part. */
  const bannerFive = (c: Clan61): Entry[] => { const own = fiveOf(c, champOf(c)), half = power(own) / 2, n = men(c).filter(m => m.help === c.week).reduce((a, m) => a + Math.min(1, power(m.five) / half), 0); return stronger(own, 1 + HELP61 * Math.min(HELPERS, n)); };
  /** What the game's champions and masters are measured by: the strongest squad of the guild, so that weak friends never make the week easier. */
  const usual = (g: Guild66) => Math.max(1, ...clansOf(g).flatMap(men).map(m => power(m.five)));
  const gameFive = (g: Guild66, seed: string, f: number): Entry[] => { const lead = ALL[Math.floor(roll(`${seed}-lead`)() * ALL.length)], total = usual(g) * soft(f), guard = guardOf(clansOf(g).flatMap(men)), mark = markOf5(clansOf(g).flatMap(men)); return squadOf(`${seed}-five`, ALL, lead).map(({ h, w }) => ({ cls: h.cls, hid: h.id, name: h.name, power: Math.max(8, Math.round(total * w)), guard, mark })); };
  /** A clan that has closed since the seats were set is stood in for by a squad of the game. */
  const satFive = (g: Guild66, w: Who): Entry[] => store.clans[w] ? bannerFive(store.clans[w]) : gameFive(g, `${g.code}-${w}`, w[0] === 'n' ? champions(g.code, g.week)[+w.slice(1)].f : 1);
  const sunFive = (g: Guild66, w: Who): Entry[] => w === 'us' ? satFive(g, g.chair!) : gameFive(g, `${sysOf(g.star).guilds[+w.slice(1)]}-${g.week}`, masters(g.star, g.week, g.held.length)[+w.slice(1)]);
  /** The nine clans by influence: those of people, and the game's in the empty places. */
  const nine = (g: Guild66, day: number) => [...clansOf(g).map(c => ({ id: c.code as Who, inf: stores(c, day) })), ...champions(g.code, g.week, day).slice(0, PEOPLE - g.clans.length).map(x => ({ id: `n${x.i}`, inf: x.inf }))].sort((a, b) => b.inf - a.inf || (a.id < b.id ? -1 : 1));
  const lightNow = (g: Guild66, day: number) => sharedLight(clansOf(g).flatMap(c => table(c, day).map(x => x.inf)));
  const starSeats = (g: Guild66, day: number) => [{ id: 'us', inf: lightNow(g, day) }, ...lights(sysOf(g.star).guilds, sysOf(g.star).id, g.week, g.held.length, day / 7).map((inf, i) => ({ id: `r${i}`, inf }))].sort((a, b) => b.inf - a.inf || (a.id < b.id ? 1 : -1));
  function rounds(cup: Cup66, at: number[], day: number, seed: string, five: (w: Who) => Entry[], won: (w: Who, r: number) => void) {
    for (let r = cup.bouts.length ? cup.bouts[cup.bouts.length - 1].r + 1 : 0; r < 4 && day >= at[r]; r++) for (const b of pairs(cup, r).map(([a, b], i): Bout => { const A = five(a), B = five(b), s = `${seed}-${r}-${i}`; return { v: RULES, r, a, b, A, B, seed: s, won: duel(A, B, s) ? a : b }; })) { cup.bouts.push(b); won(b.won, r); }
  }
  const fighter = (code: Who) => { const c = store.clans[code]; return c && manOf(c, champOf(c)); };
  /** Everything that should have happened in the guild's week by `day`. Friday's cups are fought first, whoever has asked. */
  function guildTo(g: Guild66, day: number) {
    if (day < GUILD_DAY) return; const cs = clansOf(g); if (!cs.length) return; for (const c of cs) if (c.week === g.week) upTo(c, day);
    g.sat ??= { seats: nine(g, GUILD_DAY).map(x => x.id), bouts: [] };
    rounds(g.sat, SAT_AT, day, `${g.code}-${g.week}-g`, w => satFive(g, w), (w, r) => { const m = fighter(w); if (m) give(m, `${g.week}:g${r}`); });
    if (!g.chair && g.sat.bouts.length >= 8) { g.chair = g.sat.bouts[7].won; for (const c of cs) { const n = g.sat.bouts.filter(b => b.won === c.code).length; if (n) for (const m of men(c)) if (m.help === g.week) give(m, `${g.week}:h${n}`); } }
    if (day < STAR_DAY || !g.chair) return;
    g.sun ??= { seats: starSeats(g, STAR_DAY).map(x => x.id), bouts: [] }; const had = g.sun.bouts.length;
    rounds(g.sun, SUN_AT, day, `${g.code}-${g.week}-s`, w => sunFive(g, w), (w, r) => { const m = w === 'us' ? fighter(g.chair!) : undefined; if (m) give(m, `${g.week}:m${r}`); });
    if (had < 8 && g.sun.bouts.length >= 8) { const at = placeIn(g.sun, 'us'), n = Math.min(3, (g.banners[g.star] ?? 0) + (at === 1 ? 3 : at === 2 ? 2 : at === 3 ? 1 : 0)); g.banners[g.star] = n; if (n >= 3 && !g.held.includes(g.star)) g.held.push(g.star);
      for (const c of cs) if (c.quiet !== g.week) for (const m of men(c)) if (m.inf >= SHARE_AT) give(m, `${g.week}:s${at}:${g.star}:${Math.round(m.inf * 2.4)}`); }
  }
  const placeIn = (cup: Cup66, w: Who) => { const n = (x: Who) => x === w ? -1 : cup.seats.indexOf(x); return placeOf(cup.bouts.map(b => ({ round: b.r as 0 | 1 | 2 | 3, a: n(b.a), b: n(b.b), won: n(b.won) }))); };
  /** Turns the guild's week before any of its clans turns theirs: the cups need what the clans were on Sunday. */
  function turnGuild(g: Guild66) {
    const t = o.now(), week = weekAt(t); if (week <= g.week) { const n = (g.sat?.bouts.length ?? -1) + (g.sun?.bouts.length ?? -1); guildTo(g, dayNow({ week: g.week } as Clan61, t)); if ((g.sat?.bouts.length ?? -1) + (g.sun?.bouts.length ?? -1) !== n) o.changed(); return; }
    guildTo(g, 7); const hn = seasonNo(g.week), at = g.sun && g.sun.bouts.length >= 8 ? placeIn(g.sun, 'us') : 9; if (g.hall?.no !== hn) g.hall = { no: hn, n: 0 }; g.hall.n += guildWeek(lightNow(g, 7), at) * weight(weekIn(g.week));
    g.master = g.chair ?? g.master; const star = (id?: string) => id && !g.held.includes(id) && SYSTEMS.some(x => x.id === id) ? id : undefined; g.star = star(g.next) ?? star(g.star) ?? SYSTEMS.find(x => !g.held.includes(x.id))?.id ?? SYSTEMS[SYSTEMS.length - 1].id;
    if (Date.parse(week) - Date.parse(g.week) > 1.5 * WEEK) g.master = 'n0'; g.week = week; delete g.sat; delete g.sun; delete g.chair; delete g.next; o.changed();
    for (const c of clansOf(g)) if (c.week < week) turn(c); // so that nobody meets a clan of last week on Saturday
  }
  const outNow = (c: Clan61, m: Man) => !!c.cup?.bouts.some(b => (b.a === `u${m.u}` || b.b === `u${m.u}`) && b.won !== `u${m.u}`) || (!!c.cup && !c.cup.seats.includes(`u${m.u}`)) || (c.quiet === c.week && c.chief !== `u${m.u}`), mayHelp = (c: Clan61, m: Man, day: number) => day >= CUP_DAY && day < SAT_AT[0] && m.help !== c.week && outNow(c, m) && helpersOf(c) < HELPERS;
  /** The chief, or the one who has been here longest when the game leads the clan. */
  const mayMove = (c: Clan61, m: Man, day: number) => day < CUP_DAY && (manOf(c, c.chief) ?? men(c)[0]) === m;
  const isLead = (g: Guild66, c: Clan61, m: Man) => g.chair === c.code && champOf(c) === `u${m.u}`;
  const guildView = (c: Clan61, m: Man, day: number): GuildView => {
    const g = guildOf(c), beside = besideOf(g), cut = (x?: Cup66) => x && { seats: x.seats, bouts: x.bouts.map(({ r, a, b, won }) => ({ r, a, b, won })) }, ids = nine(g, day), extra = [...(g.sat?.seats ?? []), g.master].filter((w, i, l) => !ids.some(x => x.id === w) && l.indexOf(w) === i).map(id => ({ id, inf: -1 }));
    return { code: g.code, clans: [...ids, ...extra].map(({ id, inf }) => { const k = id[0] === 'n' ? undefined : store.clans[id]; if (!k) { const x = id[0] === 'n' ? beside[+id.slice(1)] : { name: 'An empty hall', chief: 'Recruits' }, lead = gameFive(g, `${g.code}-${id}`, 1).reduce((a, b) => b.power > a.power ? b : a); return { id: mark(id, c.code), me: false, name: x.name, chief: x.chief, hid: lead.hid!, cls: lead.cls, inf, folk: 0 }; }
      const w = champOf(k), p = manOf(k, w), top = fiveOf(k, w).filter(e => e.hid).reduce((a, b) => b.power > a.power ? b : a); return { id: mark(id, c.code), me: k === c, name: CLANS[k.kind].name, chief: p ? nameText(p.name) : CLANS[k.kind].people[+w.slice(1)], hid: top.hid!, cls: top.cls, inf, folk: men(k).length }; }),
      master: mark(g.master, c.code), star: g.star, held: g.held.length, light: lightNow(g, day), hall: (g.hall?.no === seasonNo(g.week) ? g.hall.n : 0) + Math.min(LIGHT_TOP, lightNow(g, day)) * weight(weekIn(g.week)), seat: starSeats(g, day).findIndex(x => x.id === 'us') + 1, helpers: helpersOf(c), helped: m.help === c.week, may: mayHelp(c, m, day), champ: (day >= GUILD_DAY || (c.cup?.bouts.length ?? 0) >= 8) && champOf(c) === `u${m.u}`, lead: isLead(g, c, m), move: mayMove(c, m, day), next: g.next, sat: hide(cut(g.sat), c.code), sun: cut(g.sun) };
  };
  /** Codes of other clans open their doors, so nobody else's is ever sent: they become short marks of this answer. */
  const hide = (x: GuildView['sat'], mine: string) => x && { seats: x.seats.map(w => mark(w, mine)), bouts: x.bouts.map(b => ({ ...b, a: mark(b.a, mine), b: mark(b.b, mine), won: mark(b.won, mine) })) }, mark = (w: Who, mine: string): Who => w === mine ? 'us' : w[0] === 'n' && w.length === 2 ? w : `c${(store.clans[w] ? store.clans[w].pub ??= Math.floor(o.random() * 2 ** 40) : Math.floor(roll(w)() * 1e9)).toString(36)}`;
  const workOf = (c: Clan61): WorkId | undefined => c.chief[0] === 'u' ? c.work : chiefWork(c.kind, c.week);
  const tenth = (n: number) => Math.round(n * 10) / 10;
  const view = (c: Clan61, g: string): View => { const t = o.now(), day = dayNow(c, t), m = c.m[g], list: View['list'] = table(c, day).map(x => { const p = manOf(c, x.who), five = fiveOf(c, x.who), top = p ? five.filter(e => e.hid).reduce((a, b) => b.power > a.power ? b : a) : null, l = p ? null : leads(c.kind, ALL)[+x.who.slice(1)];
    return { who: x.who, inf: x.inf, name: p ? nameText(p.name) : CLANS[c.kind].people[+x.who.slice(1)], hid: top?.hid ?? l!.id, cls: top?.cls ?? l!.cls, power: power(five), ...(p ? { hits: p.strikes, gave: p.gift, dmg: tenth(p.dmg), ...(p.deep?.w === c.week ? { deep: p.deep.n } : {}), ...(p.base ? { open: true } : {}) } : (k => ({ hits: k.today, gave: k.gave, dmg: tenth(k.dmg) }))(doneBy(c.kind, c.week, commanders(c.kind, c.week)[+x.who.slice(1)], day))) }; });
    // A seat of the cup, or the chief's, may belong to a commander whose place a newcomer has taken since.
    for (const w of [c.chief, ...(c.cup?.seats ?? [])]) if (w[0] === 'b' && !list.some(x => x.who === w)) { const i = +w.slice(1), l = leads(c.kind, ALL)[i]; list.push({ who: w, inf: -1, name: CLANS[c.kind].people[i], hid: l.id, cls: l.cls, power: power(fiveOf(c, w)) }); }
    return { code: c.code, kind: c.kind, week: c.week, day, now: t, me: { who: `u${m.u}`, inf: m.inf, hit: m.dmg > 0, strikes: m.strikes, rift: m.rift, gift: m.gift, won: m.won }, list, worn: worn(c, day), size: size(c), stores: stores(c, day), chief: c.chief, work: workOf(c), goal: { ...goalNow(c, day), mine: m.wk?.[goalOf(c)] ?? 0 }, quiet: c.quiet === c.week, words: (c.words ?? []).filter(x => t - x.t < WORDS_FOR && !!manOf(c, x.w)).map(x => { const r = (x.r ?? []).filter(w => !!manOf(c, w)); return { who: x.w, n: x.n, t: x.t, ...(r.length ? { r: r.length, my: r.includes(`u${m.u}`) } : {}) }; }), guild: guildView(c, m, day), ...(c.cup ? { cup: { seats: c.cup.seats, bouts: c.cup.bouts.map(({ r, a, b, won }) => ({ r, a, b, won })) } } : {}) }; };
  const mine = (g: string): [Clan61, Man] => { const c = store.clans[store.at[g]]; if (!c?.m[g]) return no(404, 'none', 'You are in no clan with other people.'); c.m[g].seen = o.now(); turn(c); if (!c.m[g]) return no(404, 'none', 'You are in no clan with other people.'); return [c, c.m[g]]; };
  const enter = (c: Clan61, g: string, b: Record<string, unknown>) => {
    const five = cleanFive(b.five) ?? no(400, 'bad', 'That arrived damaged. Try again.'), name = cleanName(b.name) ?? no(400, 'bad', 'That arrived damaged. Try again.');
    if (men(c).some(m => m.name.join() === name.join())) no(409, 'name', 'Somebody in this clan has this name already. Take another one.');
    c.m[g] = { u: c.next++, name, since: o.now(), seen: o.now(), inf: 0, dmg: 0, day: dayAt(o.now()), strikes: 0, rift: 0, gift: false, five, open: [], ids: [], won: [] }; store.at[g] = c.code;
  };
  const twice = (m: Man, id: string) => { if (m.ids.includes(id)) return true; m.ids.push(id); if (m.ids.length > 30) m.ids.shift(); return false; };

  /** Every question a page can ask. `g` is the code of the player's key, checked before this. */
  const DO: Record<string, (g: string, b: Record<string, unknown>) => unknown> = {
    view(g, b) { const [c, m] = mine(g), five = cleanFive(b.five); if (five) m.five = five; if (b.base === null) delete m.base; else if (b.base !== undefined) { const base = cleanBase(b.base); if (base) m.base = base; }
      const far = b.deep as { w?: unknown; n?: unknown } | undefined; if (far && far.w === c.week && Number.isInteger(far.n) && (far.n as number) > 0) m.deep = { w: c.week, n: Math.min(DEEP_ROOMS, Math.max(m.deep?.w === c.week ? m.deep.n : 0, far.n as number)) }; return view(c, g); },
    found(g, b) {
      if (store.clans[store.at[g]]?.m[g]) { const [c] = mine(g); return view(c, g); } const kind = b.kind as ClanId; if (!Object.hasOwn(CLANS, String(kind))) no(400, 'bad', 'That arrived damaged. Try again.');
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
      m.strikes++; wkOf(m).strikes++; m.inf += strikeInf(c.kind, 0, 1); m.open = [...m.open.filter(x => o.now() - x[1] < OPEN_FOR), [id, o.now()]]; return view(c, g);
    },
    hit(g, b) {
      const [c, m] = mine(g), id = cleanId(b.id), at = m.open.findIndex(x => x[0] === id); if (at < 0) return view(c, g); // counted already, or its week is over
      const [[, t]] = m.open.splice(at, 1), share = Number(b.share); if (o.now() - t > OPEN_FOR || !(share >= 0)) return view(c, g);
      // v102: a strike can not have done more than its time allows, and it only fells the boss when it brought nearly all that was missing
      const day = dayNow(c, o.now()), missing = size(c) - dealt(c, day), n = Math.min(2, share, 2 * (o.now() - t) / FULL_STRIKE); m.dmg += b.fell === true && missing <= 2.2 && n >= missing * 0.8 ? Math.max(n, missing + 1e-6) : n; m.inf += strikeInf(c.kind, n, 1) - strikeInf(c.kind, 0, 1); steps(c, m, day); return view(c, g);
    },
    gift(g) { const [c, m] = mine(g), gave = !m.gift; if (gave) { m.gift = true; wkOf(m).gifts++; m.inf += giftWorth(c.kind); steps(c, m, dayNow(c, o.now())); } return { ...view(c, g), gave }; },
    run(g, b) { const [c, m] = mine(g), id = cleanId(b.id), n = Math.floor(Number(b.n)); if (n > 0 && !twice(m, id)) { const got = Math.min(n, RIFT_CAP(c.kind) - m.rift); if (got > 0) { m.rift += got; wkOf(m).runs += got; m.inf += got; steps(c, m, dayNow(c, o.now())); } } return view(c, g); },
    work(g, b) { const [c, m] = mine(g), w = b.work as WorkId; if (!WORK_IDS.includes(w)) no(400, 'bad', 'That arrived damaged. Try again.'); if (c.chief !== `u${m.u}`) no(403, 'chief', 'Only the chief chooses what the stores pay for.'); if (c.work && stores(c, dayNow(c, o.now())) >= STORES) no(409, 'runs', 'The work has begun. It runs until Sunday night.'); c.work = w; return view(c, g); },
    /** v111: the chief sets the goal while the week is young; until then the clan has the one of the week. */
    goal(g, b) { const [c, m] = mine(g), id = b.goal as GoalId; if (!GOAL_IDS.includes(id)) no(400, 'bad', 'That arrived damaged. Try again.'); if (c.chief !== `u${m.u}`) no(403, 'chief', 'Only the chief sets the goal of the week.'); if (dayNow(c, o.now()) >= GOAL_DAYS) no(409, 'late', 'The goal is set on Monday or Tuesday.'); c.goal = id; for (const x of men(c)) steps(c, x, dayNow(c, o.now())); return view(c, g); },
    /** v102: a word to the clan, one of a fixed list: twenty a day, one in ten seconds. */
    say(g, b) {
      const [c, m] = mine(g), t = o.now(), day = dayAt(t), n = b.n as number; if (!Number.isInteger(n) || n < 0 || n >= WORDS102.length) no(400, 'bad', 'That arrived damaged. Try again.');
      const s = m.said?.day === day ? m.said : { day, n: 0, at: 0 }; if (s.n >= 20) no(409, 'much', 'You have said a lot today. More tomorrow.'); if (t - s.at < 10e3) no(409, 'wait', 'One thing at a time. Say the next one in ten seconds.');
      m.said = { day, n: s.n + 1, at: t }; c.words = [...(c.words ?? []).filter(x => t - x.t < WORDS_FOR && x.w !== `u${m.u}`), { w: `u${m.u}`, n, t }].slice(-WORDS_KEPT); return view(c, g);
    },
    /** v111: a heart for somebody's word, or the heart taken back. */
    heart(g, b) { const [c, m] = mine(g), me = `u${m.u}`, x = (c.words ?? []).find(y => y.w === b.who && y.t === b.t); if (!x || x.w === me) return view(c, g); x.r = x.r?.includes(me) ? x.r.filter(w => w !== me) : [...x.r ?? [], me]; return view(c, g); },
    /** v111: a look at the base of somebody in the clan who has opened it: buildings, floor and squad, nothing to change. */
    visit(g, b) { const [c] = mine(g), p = manOf(c, String(b.who)); if (!p?.base) return no(404, 'shut', 'This base is closed to guests now.'); return { name: nameText(p.name), base: p.base, five: p.five } satisfies Visit; },
    /** Sends this person's squad to help the clan's champion on Saturday. */
    help(g) { const [c, m] = mine(g), day = dayNow(c, o.now()); if (m.help === c.week) return view(c, g); if (day >= SAT_AT[0]) no(409, 'late', 'Saturday’s fights have begun. Help can be sent on Friday.'); if (helpersOf(c) >= HELPERS) no(409, 'many', 'Five squads are helping already, and more would not add strength.'); if (!mayHelp(c, m, day)) no(409, 'early', 'You can help once you are out of the clan’s cup.'); m.help = c.week; return view(c, g); },
    /** Takes the clan to the guild with this code; without a code it stands on its own again. */
    guild(g, b) {
      const [c, m] = mine(g), day = dayNow(c, o.now()); if (day >= CUP_DAY) no(409, 'cup', 'A clan changes its guild from Monday to Thursday.'); if (!mayMove(c, m, day)) no(403, 'chief', 'Only the chief can take the clan to another guild.');
      const code = String(b.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!code) { if (guildOf(c).clans.length > 1) { outOf(c); alone(c); } return view(c, g); }
      const to = Object.hasOwn(guilds, code) ? guilds[code] : no(404, 'gcode', 'No guild has this code. Check the letters.'); turnGuild(to); if (to.clans.includes(c.code)) return view(c, g); if (to.clans.length >= PEOPLE) no(409, 'gfull', 'This guild is full: nine clans are in it.'); outOf(c); c.g = code; to.clans.push(c.code); return view(c, g);
    },
    star(g, b) { const [c, m] = mine(g), G = guildOf(c); if (!isLead(G, c, m)) no(403, 'master', 'Only the guild’s master chooses the star.'); if (!SYSTEMS.some(s => s.id === b.star) || G.held.includes(String(b.star))) no(400, 'bad', 'That arrived damaged. Try again.'); G.next = String(b.star); return view(c, g); },
    gbout(g, b) { const [c] = mine(g), x = (b.d === 'sun' ? guildOf(c).sun : guildOf(c).sat)?.bouts[Number(b.i)] ?? no(404, 'none', 'This fight has not been fought yet.'); return { ...x, a: mark(x.a, c.code), b: mark(x.b, c.code), won: mark(x.won, c.code), seed: x.seed }; },
    bout(g, b) { const [c] = mine(g), x = c.cup?.bouts[Number(b.i)] ?? no(404, 'none', 'This fight has not been fought yet.'); return { ...x, A: x.A, B: x.B }; },
  };
  return { /** Turns the week of every clan, so that the ones nobody visits any more are closed; at most `most` at a time, and says if some are left. */ sweep(most = Infinity) { let n = 0; for (const c of Object.values(store.clans)) if (store.clans[c.code] === c && c.week < weekAt(o.now())) { if (n++ >= most) return true; turn(c); } for (const g of Object.values(guilds)) if (!clansOf(g).length) delete guilds[g.code]; return false; }, ask(op: string, g: string, b: Record<string, unknown>) { const f = Object.hasOwn(DO, op) ? DO[op] : no(404, 'path', 'No such address.'), r = f(g, b); if (op !== 'bout' && op !== 'gbout') o.changed(); return r; }, view, turn };
}
