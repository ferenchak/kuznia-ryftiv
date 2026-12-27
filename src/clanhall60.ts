// v60: the clan's page in the arena, and its save (S.clan). The rules are clan60.ts, the strike and the cup are fought in arena59.ts.
//
// Design plan. One thing fills the top and changes with the week: Monday to Thursday the boss itself, huge on the arena's sand, over one
// long bar of health the whole clan wears down; from Friday the tree of the cup in its place. Beside it stands the guild (guildhall66.ts). That is the page's one picture; under it
// everything is quiet rows: the stores, then the nine by influence. The seal in the clan's own wax is the only ornament.
// Palette: night #0b0d14, bone #f3e6c8, old gold #d9ae5b, you #3fe6ff, the boss #ff4f7d, and the clan's wax (--wx).
// Type: Almendra for names of places and people of rank, Exo 2 for the rest. Motion: only the boss's bar, when a strike has landed.
//   phone                            wide
//   (seal) The Anvil Oath            seal, name ............ chief
//          Chief: Oda Flint          [ boss or cup      ] [ stores  ]
//   [      boss      ]               [                  ] [ the nine]
//   [====|====|==|---]
//   [ Strike, 3 left ]
//   Stores  [=====---]
//   1 Oda Flint     214
import { newDay, WEEK_AHEAD } from './state';
import { G } from './ctx';
import { HEROES, POWERS, shortName, type Tier } from './data';
import { isLegend } from './legends';
import { midMark } from './marks70';
import { ring, ringPower } from './five59';
import { begin, step, type Entry } from './clash5';
import { battle5 } from './arena59';
import { type Squad } from './duels';
import { faceImg } from './avatars';
import { waxSeal } from './rivals';
import { winGlass, weekOf } from './season';
import { giveShards, SHARD_PIC } from './keys62';
import { track } from './analytics';
import { sfx } from './sound';
import { closeBtn, esc, sheet } from './grid';
import { bossOf, bossSize, CLANS, CLAN_IDS, chiefGoal, chiefWork, GOAL_AT, GOAL_DAYS, GOAL_IDS, GOAL_PAY, goalSize, PAYS, type GoalId, commanders, cup, CUP_DAY, CUP_INF, CUP_PAY, doneBy, giftWorth, leads, nextOf, RIFT_CAP, ROUNDS, settled, squadOf, STEPS60, STORES, STRIKES, STRIKE_DAYS, STRIKE_SECONDS, strikeInf, HABITS_FROM, habitOf, winnerOf, WORKS60, WORK_IDS, type ClanId, type Match, type Seat, type WorkId } from './clan60';
import { netRun, netWork, paidSteps, shared } from './clannet';
import { bindFriends, bindShared, friendsHTML, sharedFront, sharedHTML } from './clanhall61';
import { bindGuild, weekEnds } from './guildhall66';
import { lostOf, type Front, type Spot } from './place84state';
import { cupInf, giftInf } from './centre67';
import { grow73 } from './halls73';
import { crownIcon, gift as giftIcon, pips, swords, versusHTML, wonHTML } from './clan102';
import { owe102 } from './post102';
import './clan60.css';
import './block111.css';

export interface ClanState {
  id: ClanId; week: string; /** the squad's power and its usual strike: set on Monday, raised when the squad outgrows them */ pow: number; usual: number; /** the player's influence of the week, and damage counted in usual strikes */ inf: number; dmg: number;
  /** the day the next three belong to */ day: string; strikes: number; rift: number; gift: boolean; /** boss prizes taken, by percent */ got: number[]; /** the work the player chose as chief */ work?: WorkId; /** v111: the goal set as chief, and what the player has done for each of the three */ goal?: GoalId; wk?: Record<GoalId, number>;
  /** the seats of the cup, set on Friday, and the player's fights in it */ seats?: Seat[]; cup: string; /** a cup fight has begun and has no result yet */ open?: boolean;
  /** who won the last cup: -1 is the player */ chief?: Seat }
const DAY = 864e5, num = (n: number) => Math.round(n).toLocaleString('en'), box = () => G.S as typeof G.S & { clan?: ClanState };
const monday = (week: string) => { const [y, m, d] = week.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
/** Days since Monday. ?clanday=5.5 looks at another day of this week, only in a test page. */
const dayNow = (c: { week: string }) => { const t = location.search.includes('debug3d') ? Number(new URLSearchParams(location.search).get('clanday')) : 0; return t || Math.max(0, Math.min(7, (Date.now() - monday(c.week)) / DAY)); };
let fighting = false;

const BOSS_K = 4;
/** What this squad usually does to the boss, played out twenty times without a screen. */
export function usualStrike(us: Entry[], pow: number) {
  let s = 7, sum = 0; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, power = bossPower(pow, us.length);
  for (let i = 0; i < 20; i++) { const f = begin(us, [{ cls: 'smith', name: '', power, guard: 0, boss: { max: 1e9, left: 1e9 } }], rnd, true, STRIKE_SECONDS); for (let k = 0; f.won < 0 && k < 900; k++) step(f, 0.1); sum += 1e9 - f.units[f.units.length - 1].hp; }
  return Math.max(1, Math.round(sum / 20));
}
export const bossPower = (pow: number, n: number) => Math.round(pow / Math.max(1, n) * (n > 2 ? BOSS_K : 1 + n));
/** A squad that has grown far past Monday's meets a boss and rivals of its own size. */
function grow(c: ClanState) { const p = Math.round(ringPower() / 1.3); if (p > c.pow) { c.pow = p; c.usual = usualStrike(ring(), p); } }
const freshWeek = (c: ClanState, week: string) => { const us = ring(); Object.assign(c, { week, pow: ringPower(), usual: usualStrike(us, ringPower()), inf: 0, dmg: 0, got: [], cup: '', strikes: 0, rift: 0, gift: false }); delete c.seats; delete c.work; delete c.open; delete c.goal; delete c.wk; };

/** The clan as it stands now, or null before the player has joined one. Turns the week and the day. */
export function clan(): ClanState | null {
  const c = box().clan; if (shared() || !c || !CLANS[c.id]) return null;
  if (!c.usual) freshWeek(c, c.week || weekOf());
  if (c.open && !fighting) { delete c.open; c.cup += 'l'; G.save(); }
  const was = c.week;
  if (newDay(c, 'week', weekOf(), WEEK_AHEAD)) {
    const now = c.week; c.week = was; // the week that ended is settled as itself first
    const w = winnerOf(settled(c.id, was, c.seats ?? seatsAt(c, 7), c.cup)), owed = PAYS.filter(s => ready(c, s.at, 7));
    weekEnds({ id: c.id, week: was, day: 7, champ: w, inf: stores7(c), pow: c.pow }); // v66: Saturday and Sunday are settled with it
    const before = new Date(monday(now)); before.setDate(before.getDate() - 7); const last = weekOf(before.getTime()); // away for longer: the last cup was played without the player
    c.chief = w ?? 0; if (last !== was) { const b = { id: c.id, week: last, inf: 0 } as ClanState; c.chief = winnerOf(settled(c.id, last, seatsAt(b, 7), '')) ?? 0; } else if (w === -1) track('clan_chief', { clan: c.id });
    freshWeek(c, now); owe102(was, c.id, owed.map(s => s.at)); G.save(); // v102: they come as a letter
  }
  if (newDay(c, 'day')) { c.strikes = c.rift = 0; c.gift = false; }
  if (!c.seats && dayNow(c) >= CUP_DAY) { c.seats = seatsAt(c, dayNow(c)); G.save(); }
  if (!fighting) grow(c);
  return c;
}
const eight = (c: ClanState, day = dayNow(c)) => commanders(c.id, c.week).map(k => ({ ...k, ...doneBy(c.id, c.week, k, day) }));
const seatsAt = (c: ClanState, day: number): Seat[] => [{ i: -1, inf: c.inf }, ...eight(c, Math.min(day, CUP_DAY))].sort((a, b) => b.inf - a.inf || a.i - b.i).map(x => x.i);
/** Health taken off the boss, 0 to 1. */
const worn = (c: ClanState, day = dayNow(c)) => Math.min(1, (eight(c, day).reduce((a, k) => a + k.dmg, 0) + c.dmg) / bossSize(c.id, c.week));
const goalOf = (c: ClanState): GoalId => chief(c) === -1 && GOAL_IDS.includes(c.goal!) ? c.goal! : chiefGoal(c.id, c.week);
/** v111: the goal of the week, as it stands. */
const goalNow = (c: ClanState, day = dayNow(c)) => { const id = goalOf(c), mine = part(c, id); return { id, mine, n: eight(c, day).reduce((a, k) => a + k[id], 0) + mine, of: goalSize(c.id, c.week, id, commanders(c.id, c.week), 1) }; };
const did = (c: ClanState, id: GoalId, n = 1) => { c.wk = { runs: part(c, 'runs'), strikes: part(c, 'strikes'), gifts: part(c, 'gifts') }; c.wk[id] += n; };
/** What the player brought to one goal; a save may come from anywhere. */
const part = (c: ClanState, id: GoalId) => { const n = Number(c.wk?.[id]); return Number.isFinite(n) ? Math.max(0, n) : 0; };
const ready = (c: ClanState, at: number, day = dayNow(c)) => at === GOAL_AT ? !c.got.includes(at) && (g => g.mine > 0 && g.n >= g.of)(goalNow(c, day)) : c.dmg > 0 && !c.got.includes(at) && worn(c, day) * 100 >= at - 1e-6;
const stores = (c: ClanState) => c.inf + eight(c).reduce((a, k) => a + k.inf, 0);
const chief = (c: ClanState): Seat => c.chief ?? 0;
const workOf = (c: ClanState): WorkId | undefined => chief(c) === -1 ? c.work : chiefWork(c.id, c.week);
/** Is this work of the clan running for the player now? */
export const workOn = (id: WorkId) => { if (shared()) return netWork(id); const c = clan(); return !!c && workOf(c) === id && stores(c) >= STORES; };
function pay(c: ClanState, s: (typeof PAYS)[number]) { c.got.push(s.at); paySteps(s); }
/** A clan led by the game is being left: what waits for its button is paid. */
export const payReady = () => { const c = box().clan; if (c?.usual) for (const s of PAYS) if (ready(c, s.at)) pay(c, s); };
export function paySteps(s: (typeof PAYS)[number]) { const S = G.S; S.dust = (S.dust ?? 0) + (s.dust ?? 0); if (s.keys) giveShards(s.keys); S.laurels = (S.laurels ?? 0) + (s.laurels ?? 0); if (s.glass) winGlass(s.glass); }
/** A run brings influence: half of its rooms, five for a guardian, three for a minute of Survival, up to the day's cap. */
export function clanRun(x: { rooms?: number; guardian?: boolean; minutes?: number }): number {
  const all = Math.round((x.rooms ?? 0) / 2 + (x.guardian ? 5 : 0) + 3 * (x.minutes ?? 0)); if (shared()) return netRun(all);
  const c = clan(); if (!c) return 0; const n = Math.min(RIFT_CAP(c.id) - c.rift, all); if (n <= 0) return 0;
  c.rift += n; c.inf += n; did(c, 'runs', n); return n;
}
const stores7 = (c: ClanState) => c.inf + eight(c, 7).reduce((a, k) => a + k.inf, 0);
/** v66: what the guild needs to know of a clan led by the game: whose five carries its banner (null while a fight of the player waits). */
export interface ClanSide { id: ClanId; week: string; day: number; champ: Seat | null; inf: number; pow: number }
export function clanSide(): ClanSide | null { const c = clan(); if (!c) return null; const day = dayNow(c); return { id: c.id, week: c.week, day, champ: c.seats ? winnerOf(cup(c.id, c.week, c.seats, c.cup)) : null, inf: stores(c), pow: c.pow }; }
/** A fight is on: the week and the page wait for it. */
export const setFighting = (on: boolean) => { fighting = on; };
const nameOf = (c: ClanState, s: Seat) => s === -1 ? 'You' : CLANS[c.id].people[s];

/** The five heroes of a commander; `lead` is the face the commander is known by. */
export function fiveFor(id: ClanId, i: number) { const all = HEROES.filter(h => !isLegend(h.id)), lead = leads(id, all)[i], l = squadOf(`${id}-${i}-five`, all, lead), of = l.map(x => x.h); return { l, of, lead: of[l.findIndex(x => x.h === lead)] }; }
/** The squad of a commander: a set of the clan and the week, as strong as they are. */
function squadFor(c: ClanState, i: number): Squad {
  const k = commanders(c.id, c.week)[i], total = Math.round(c.pow * k.f), { l, of } = fiveFor(c.id, i);
  const list = l.map(({ w }, i) => ({ h: of[i], w })).map(({ h, w }) => ({ hid: h.id, def: h, sp: POWERS[h.id], tier: Math.min(3, h.rarity) as Tier, power: Math.max(8, Math.round(total * w)), guard: k.f > 1 ? 2 : 1, mark: midMark(ring().filter(e => e.hid)) }));
  return { name: k.name, guild: CLANS[c.id].name, m: k.f, stake: 0, power: list.reduce((a, q) => a + q.power, 0), list };
}
const faceOf = (c: ClanState, s: Seat) => { if (s === -1) return faceImg((G.top3()[0] ?? G.S.heroes[0])); const h = fiveFor(c.id, s).lead; return faceImg({ hid: h.id, cls: h.cls }); };

// ---------- the page ----------
export const seal = (id: ClanId, s: number) => waxSeal(CLANS[id].tint, CLANS[id].crest, s);
/** What the page shows, the same for a clan led by the game and for a shared one (clanhall61.ts). A seat is a number, -1 is the player. */
export interface Board { /** v111: who to visit, when this seat's base is open to guests */ visit?: (s: Seat) => string | undefined; id: ClanId; week: string; day: number; worn: number; /** the player has struck this week */ hit: boolean; strikes: number; got: (at: number) => boolean; ready: (at: number) => boolean; chief: Seat; work?: WorkId; stores: number; gift: boolean; list: { i: Seat; inf: number }[]; name: (s: Seat) => string; face: (s: Seat) => string; /** when new strikes come */ fresh: string; /** v111: the goal of the week */ goal?: { id: GoalId; n: number; of: number; mine: number }; /** in a shared clan: is this seat a person's? */ human?: (s: Seat) => boolean; /** v84: the power of a seat's squad, and its five faces where they are known */ power?: (s: Seat) => number; five?: (s: Seat) => string[]; /** v102: strikes and a gift of today, damage of the week in usual strikes */ did?: (s: Seat) => { hits: number; gave: boolean; dmg: number }; /** which of the game's commanders sits in a seat */ bot?: (s: Seat) => number | undefined; /** the last word of a seat */ word?: (s: Seat) => number | undefined }
const mineFive = () => ring().filter(e => e.hid).map(e => faceImg({ hid: e.hid!, cls: e.cls }));
const board = (c: ClanState): Board => ({ did: s => { if (s === -1) return { hits: c.strikes, gave: c.gift, dmg: c.dmg }; const k = doneBy(c.id, c.week, commanders(c.id, c.week)[s], dayNow(c)); return { hits: k.today, gave: k.gave, dmg: k.dmg }; }, power: s => s === -1 ? ringPower() : squadFor(c, s).power, five: s => s === -1 ? mineFive() : squadFor(c, s).list.map(q => faceImg({ hid: q.hid, cls: q.def.cls })), id: c.id, week: c.week, day: dayNow(c), worn: worn(c), hit: !!c.dmg, strikes: c.strikes, got: at => c.got.includes(at), ready: at => ready(c, at), chief: chief(c), work: workOf(c), goal: goalNow(c), stores: stores(c), gift: c.gift, list: [{ i: -1, inf: c.inf }, ...eight(c)].sort((a, b) => b.inf - a.inf || a.i - b.i), name: s => nameOf(c, s), face: s => faceOf(c, s), fresh: 'New strikes at midnight' });
const NOTE = 'The game leads the other eight commanders for now, not other players.';
/** The clan on its map: the boss in the middle until Friday, then who is still in the cup. */
export function clanFront(): Front | null {
  if (shared()) return sharedFront(); const c = clan(); if (!c) return null; const b = board(c); if (b.day < STRIKE_DAYS) return bossFront(b);
  const m = cup(c.id, c.week, c.seats!, c.cup), next = nextOf(m), foe = next ? (next.a === -1 ? next.b : next.a) : null;
  return cupFront(b, m, foe !== null ? { foe, act: `<button class="btn primary big" id="cl-fight">Fight ${esc(nameOf(c, foe))}<small>${b.day >= 6 ? 'The cup ends tonight' : 'Leaving the fight counts as a loss'}</small></button>` } : null);
}
const COMES = ['Comes in the morning', 'Comes in the afternoon', 'Comes in the evening', 'Comes at night'];
/** When a commander of the game is here: their hours and their day off, by the calendar's own word for it. */
/** `abroad`: a shared clan lives by one clock for everybody, so the hour is told in the player's own. */
const hoursOf = (id: ClanId, i: number, abroad: boolean) => { const h = habitOf(id, i), at = abroad ? new Date(Date.UTC(2026, 0, 5, [10, 15, 20][h.hour])).getHours() : 0, part = !abroad ? h.hour : at < 5 || at > 22 ? 3 : at < 12 ? 0 : at < 17 ? 1 : 2; return `${COMES[part]}. <span>Day off: <b translate="no">${new Date(Date.UTC(2026, 0, 5 + h.rest)).toLocaleDateString(document.documentElement.lang || 'en', { weekday: 'long', timeZone: 'UTC' })}</b></span>`; };
const spotsOf = (b: Board, out = new Set<number>()): Spot[] => { const all = b.list.map(x => ({ i: x.i, d: b.did?.(x.i) })), sum = Math.max(.01, all.reduce((a, x) => a + (x.d?.dmg ?? 0), 0));
  return b.list.map((x, n) => ({ did: all[n].d && { hits: all[n].d!.hits, gave: all[n].d!.gave, part: Math.round(all[n].d!.dmg / sum * 100), week: b.day < STRIKE_DAYS }, human: b.human?.(x.i), word: b.word?.(x.i), visit: b.visit?.(x.i), hours: x.i === -1 || b.human?.(x.i) || b.week < HABITS_FROM ? undefined : hoursOf(b.id, b.bot?.(x.i) ?? x.i, !!b.bot), i: x.i, face: b.face(x.i), val: x.inf, name: b.name(x.i), line: x.i === b.chief ? x.i === -1 || b.human?.(x.i) ? 'Chief of the clan' : 'Chief of the clan, led by the game' : x.i === -1 ? 'Your base' : b.human?.(x.i) ? 'Your neighbour' : 'Your neighbour, led by the game', crown: x.i === b.chief, lost: out.has(x.i), power: b.power?.(x.i), five: b.five?.(x.i) })); };
/** A prize that waits comes before everything else. */
const prizeBtn = (b: Board) => { const s = PAYS.find(x => b.ready(x.at)); return s && `<button class="btn primary big" data-step="${s.at}">Take the prize<small>${s.at === GOAL_AT ? 'The goal of the week is reached' : `${s.at}% worn down`}</small></button>`; };
export function bossFront(b: Board): Front {
  const k = bossOf(b.week), left = STRIKES - b.strikes, dead = b.worn >= 1, prize = prizeBtn(b);
  return { title: CLANS[b.id].name, line: 'Influence of nine bases this week', spots: spotsOf(b), mid: `<img class="${dead ? 'dead' : ''}" src="/img/v57/guard-${k.pic}.webp?v=1" alt=""><p><b>${k.name}</b>${dead ? '<span>It has fallen</span>' : `<i class="pw-life" role="img" aria-label="${100 - Math.floor(b.worn * 100)}% health left"><u style="width:${100 - b.worn * 100}%"></u></i>`}</p>`,
    ...(prize ? { act: prize } : dead ? { say: 'The cup opens on Friday.' } : left > 0 ? { act: `<button class="btn primary big" id="cl-strike">Strike the boss<small>${left} of ${STRIKES} left today</small></button>` } : { say: `${b.fresh}.` }) };
}
export function cupFront(b: Board, m: Match[], mine: { say?: string; act?: string; /** v102: whom the player meets next */ foe?: Seat } | null): Front {
  const won = winnerOf(m), foe = won === null && mine?.foe !== undefined && mine.foe >= 0, prize = prizeBtn(b), in_ = won === null && !mine && m.some(x => x.won !== null && (x.a === -1 || x.b === -1) && x.won !== -1);
  return { title: CLANS[b.id].name, line: 'Influence of nine bases this week', spots: spotsOf(b, lostOf(m)), mid: `${won !== null ? wonHTML(b.face(won), won === -1) : foe ? versusHTML({ face: b.face(-1), power: b.power?.(-1) ?? 0 }, { face: b.face(mine!.foe!), name: b.name(mine!.foe!), power: b.power?.(mine!.foe!) ?? 0 }) : ''}<p><b>${foe ? esc(b.name(mine!.foe!)) : 'The clan’s cup'}</b><span>${foe ? 'The clan’s cup' : won === null ? `${m.filter(x => x.won !== null).length} of ${m.length} fights fought` : won === -1 && b.name(-1) === 'You' ? 'You won it' : `${esc(b.name(won))} won it`}</span></p>`,
    ...(prize ? { act: prize } : mine ? { say: mine.say, act: mine.act } : (won !== null ? { act: '<button class="btn primary big" data-to="guild">See the guild’s fight</button>' } : { say: in_ ? 'Your squad is out. A new cup starts next Friday.' : 'The others are still fighting.' })) };
}
/** The full page of the clan, behind "Details", and the choice of a clan. */
export function clanPage(): string { return `<div class="ar55 clan">${clanHTML()}</div>`; }
function clanHTML(): string {
  const c = clan(); if (!shared() && !c) return joinHTML(); if (!c) return sharedHTML(); const b = board(c);
  return `<div class="cl60" style="--wx:${CLANS[c.id].tint}">${headHTML(b)}${b.day < STRIKE_DAYS ? bossHTML(b) : cupHTML(c, b)}
    <div class="cl-low">${b.day >= STRIKE_DAYS ? prizesHTML(b) : ''}${goalHTML(b)}${storesHTML(b)}${nineHTML(b)}${friendsHTML(true)}</div><p class="ar-note">${NOTE}</p></div>`;
}
export const headHTML = (b: Board) => `<header class="cl-head">${seal(b.id, 64)}<div><h2>${CLANS[b.id].name}</h2><p>${b.chief === -1 ? 'You are the chief this week.' : `${esc(b.name(b.chief))} is the chief this week.`}</p></div><button class="btn ghost sm" id="cl-how" aria-label="How it works"><span>How it works</span><b aria-hidden="true">?</b></button></header>`;
function joinHTML() {
  return `<div class="cl60 cl-join"><p class="cl-lead">Nine commanders fight one boss together, and Friday’s cup picks the chief.</p>${friendsHTML(false)}
    <h3 class="cl-or">Or join a clan led by the game</h3><ul>${CLAN_IDS.map((id, i) => { const k = CLANS[id]; return `<li style="--wx:${k.tint}">${seal(id, 76)}<div><h2>${k.name}</h2><p class="cl-trait">${k.trait}</p></div><button class="btn ${i ? '' : 'primary'}" data-join="${id}" aria-label="Join ${k.name}">Join</button></li>`; }).join('')}</ul><p class="ar-note">${NOTE}</p></div>`;
}
const stepName = (s: (typeof PAYS)[number]) => [s.dust && `<i class="dust"></i>${s.dust}`, s.keys && `<img src="${SHARD_PIC}" alt="Key shards" width="22" height="22">${s.keys}`, s.laurels && `<img src="/img/v55/laurel.webp?v=1" alt="Laurels" width="22" height="22">${s.laurels}`, s.glass && `<img src="/img/v44/r-minisol.webp?v=1" alt="Minisol" width="22" height="22">${s.glass}`].filter(Boolean).map(x => `<em>${x}</em>`).join('');
const stepsHTML = (b: Board) => `<ol class="cl-steps">${STEPS60.map(s => { const got = b.got(s.at), on = b.ready(s.at); return `<li class="${got ? 'got' : on ? 'on' : b.worn * 100 >= s.at ? 'due' : ''}">${on ? `<button class="btn teal sm" data-step="${s.at}" aria-label="Take the prize for ${s.at}%">${stepName(s)}</button>` : `<span>${stepName(s)}</span>`}<small>${got ? 'Taken' : `${s.at}%`}</small></li>`; }).join('')}</ol>`;
/** The nine under the boss: who has struck today, one tick for each strike. */
const whoHTML = (b: Board) => b.did ? `<ol class="c2-who" aria-label="Strikes today">${b.list.map(x => { const d = b.did!(x.i); return `<li class="${x.i === -1 ? 'me' : ''} ${d.hits ? '' : 'none'}" aria-label="${esc(b.name(x.i))}: ${d.hits} of ${STRIKES} strikes today"><i>${b.face(x.i)}</i>${pips(d.hits)}</li>`; }).join('')}</ol>` : '';
export function bossHTML(b: Board) {
  const k = bossOf(b.week), left = STRIKES - b.strikes, dead = b.worn >= 1, last = STRIKE_DAYS - Math.floor(b.day) - 1, pc = Math.floor(b.worn * 100);
  return `<section class="cl-main" aria-label="The clan’s boss"><div class="cl-boss ${dead ? 'dead' : ''}"><img class="bg" src="/img/v59/field-wide.webp" alt=""><img class="b" src="/img/v57/guard-${k.pic}.webp?v=1" alt=""><div class="c2-hp"><h2>${k.name}</h2>${dead ? '<p>It has fallen</p>' : `<p><i class="pw-life" role="img" aria-label="${100 - pc}% health left"><u style="width:${100 - b.worn * 100}%"></u></i><b>${100 - pc}%</b></p>`}</div></div>
    ${whoHTML(b)}
    ${dead ? '' : `<button class="btn primary big" id="cl-strike" ${left > 0 ? '' : 'disabled'}>${left > 0 ? 'Strike with your squad' : b.fresh}<small>${left > 0 ? `${left} of ${STRIKES} left today` : last ? `${last} more ${last === 1 ? 'day' : 'days'} before the cup` : 'The cup opens on Friday'}</small></button>`}
    <div class="c2-road"><div class="cl-bar" role="img" aria-label="${pc}% worn down"><i style="width:${b.worn * 100}%"></i></div>${stepsHTML(b)}</div>${b.hit ? '' : `<p class="cl-line">${dead ? 'It fell before your first strike, so its prizes went to the others.' : 'Strike once to claim the prizes already reached.'}</p>`}<p class="cl-line">${dead ? 'It has fallen. The cup opens on Friday.' : k.line}</p></section>`;
}
export const prizesHTML = (b: Board) => STEPS60.some(s => b.ready(s.at)) ? `<section class="cl-box"><h3>${bossOf(b.week).name}, ${Math.floor(b.worn * 100)}% worn down</h3>${stepsHTML(b)}</section>` : '';
function cupHTML(c: ClanState, b: Board) {
  const m = cup(c.id, c.week, c.seats!, c.cup), next = nextOf(m), won = winnerOf(m), out = c.cup.includes('l'), foe = next ? (next.a === -1 ? next.b : next.a) : null, last = b.day >= 6;
  return `<section class="cl-main" aria-label="The clan’s cup"><div class="cl-cup"><h2>The clan’s cup</h2><p class="cl-low1">${won === -1 ? 'You lead the clan from Monday, and you choose what the stores pay for.' : won !== null ? `${nameOf(c, won)} leads the clan from Monday.${out ? ' Your influence counts again on Monday.' : ''}` : foe !== null ? `Power ${num(squadFor(c, foe).power)}, yours ${num(ringPower())}.` : ''}</p>${foe !== null ? `<button class="btn primary big" id="cl-fight">Fight ${esc(nameOf(c, foe))}<small>${last ? 'The cup ends tonight' : 'Leaving the fight counts as a loss'}</small></button>` : `<button class="btn primary big" data-toguild>See the guild’s fight<small>${won === -1 ? 'You carry the clan’s banner there' : `${esc(nameOf(c, won!))} carries the clan’s banner there`}</small></button>`}${treeHTML(b, m)}</div></section>`;
}
/** The tree of the cup. Seats not known yet are -9. */
export function treeHTML(b: Pick<Board, 'name' | 'face' | 'human'> & { short?: (s: Seat) => string }, m: Match[], last = 'Chief') {
  const us = b.name(-1), you = us === 'You';
  const low = m[0], won = winnerOf(m), short = (s: Seat) => esc(b.short?.(s) ?? shortName(b.name(s))), mine = low.a === -1 || low.b === -1;
  const both = (cls: string) => `<li class="${mine ? 'me' : ''} two ${cls}"><i>${b.face(low.a)}</i><i>${b.face(low.b)}</i><b>${mine && you ? `You or ${short(low.a === -1 ? low.b : low.a)}` : `${short(low.a)} or ${short(low.b)}`}</b></li>`;
  const hu = (s: Seat) => b.human?.(s) ? 'hu' : ''; const cell = (s: Seat | null, lost: boolean, cls = '') => low.won === null && cls.startsWith('1') && (s === null || s === -9) ? both(cls.slice(1)) : `<li class="${cls} ${s === null ? '' : hu(s)} ${s === -1 ? 'me' : ''} ${lost ? 'lost' : ''}">${s === null || s === -9 ? '<i class="q"></i><b class="tn-name">Not known yet</b>' : `<i>${b.face(s)}</i><b>${short(s)}</b>`}</li>`;
  const col = (r: number) => m.filter(x => x.round === r).flatMap(x => [cell(x.a, x.won !== null && x.won !== x.a, `${r === 1 ? 1 : ''} ${x.won === x.a ? 'up' : ''}`), cell(x.b, x.won !== null && x.won !== x.b, `${r === 1 ? 1 : ''} z ${x.won === x.b ? 'up' : ''}`)]).join('');
  return `${low.won === null ? '' : `<p class="cl-low1">${low.won === -1 && you ? 'You took the eighth seat.' : `${esc(b.name(low.won))} took the eighth seat.`}</p>`}
      <div class="cl-heads" aria-hidden="true"><span>${ROUNDS[1]}</span><span>${ROUNDS[2]}</span><span>${ROUNDS[3]}</span><span>${last}</span></div><div class="cl-tree"><ol class="r1" aria-label="${ROUNDS[1]}">${col(1)}</ol><ol class="r2" aria-label="${ROUNDS[2]}">${col(2)}</ol><ol class="r3" aria-label="${ROUNDS[3]}">${col(3)}</ol><ol class="r4" aria-label="${last}">${cell(won, false, 'win').replace('</li>', `<u class="c2-top ${won === null ? 'no' : ''}">${crownIcon(28)}</u></li>`)}</ol></div>`;
}
// ---------- v111: the goal of the week ----------
export const GOAL_NAME: Record<GoalId, { name: string; did: string; how: string }> = {
  runs: { name: 'Bring influence from the Rift', did: 'Your part', how: 'Every run brings some.' },
  strikes: { name: 'Strike the boss', did: 'Your strikes', how: 'Three a day, Monday to Thursday.' },
  gifts: { name: 'Give to the stores', did: 'Your gifts', how: 'One gift a day.' },
};
const GOAL_ICON: Record<GoalId, string> = { runs: '<img src="/img/v44/dock-rift.webp?v=1" alt="" width="44" height="44">', strikes: swords(34), gifts: giftIcon(34) };
/** One bar for all nine with the player's part bright in it. Empty text when there is nothing to show. */
const giveBtn = (b: Board, g = giftCost()) => `<button class="btn" id="cl-gift" ${G.S.gold < g ? `disabled data-why="You need ${num(g - G.S.gold)} more gold."` : ''}>Give <i class="coin"></i>${num(g)}<small>+${giftWorth(b.id)} influence</small></button>`;
export function goalHTML(b: Board) {
  const g = b.goal; if (!g) return ''; const got = b.got(GOAL_AT), on = b.ready(GOAL_AT), full = g.n >= g.of, may = b.chief === -1 && b.day < GOAL_DAYS, pc = (n: number) => Math.min(100, n / g.of * 100), rest = Math.min(g.n, g.of) - Math.min(g.mine, g.of);
  return `<section class="cl-box g111 ${full ? 'full' : ''}"><h3>Goal of the week</h3><div class="g111-r"><i class="g111-ic">${GOAL_ICON[g.id]}</i><div><b>${GOAL_NAME[g.id].name}</b><p>${GOAL_NAME[g.id].how}</p></div></div>
    <div class="cl-bar gold g111-bar" role="img" aria-label="${num(Math.min(g.n, g.of))} of ${num(g.of)}, yours ${num(g.mine)}"><i style="width:${pc(g.n)}%"></i><s style="left:${pc(rest)}%;width:${pc(Math.min(g.mine, g.of))}%"></s></div>
    <div class="g111-n"><span><b>${num(Math.min(g.n, g.of))}</b> of ${num(g.of)}</span><span class="me">${GOAL_NAME[g.id].did} <b>${num(g.mine)}</b></span></div>
    <div class="g111-p">${on ? `<button class="btn teal" data-step="${GOAL_AT}" aria-label="Take the prize of the goal">${stepName(GOAL_PAY)}</button>` : `<span class="${got ? 'got' : ''}">${stepName(GOAL_PAY)}</span><small>${got ? 'Taken' : full ? 'Reached without you' : g.mine ? 'Yours when the bar is full' : 'For everybody who helps'}</small>`}${may ? '<button class="btn ghost" id="cl-goal">Change the goal</button>' : ''}</div>${g.id === 'gifts' && !b.gift ? giveBtn(b) : ''}</section>`;
}
export function goalSheet(now: GoalId, choose: (g: GoalId) => void) {
  const { close } = sheet('clgoal', () => `${closeBtn()}<div class="sh16-body ar-pick"><h2>Goal of the week</h2><p class="sh16-line">What the nine have done already counts for any of them. You can change it until Tuesday night.</p><ul>${GOAL_IDS.map(id => `<li class="g111-c"><i class="g111-ic">${GOAL_ICON[id]}</i><div><b>${GOAL_NAME[id].name}</b><small>${GOAL_NAME[id].how}</small></div><button class="btn sm" data-goal="${id}" aria-label="Choose ${GOAL_NAME[id].name}">${now === id ? 'Chosen' : 'Choose'}</button></li>`).join('')}</ul></div>`, m =>
    m.querySelectorAll<HTMLButtonElement>('[data-goal]').forEach(b => b.onclick = () => { const g = b.dataset.goal as GoalId; track('clan_goal', { goal: g }); close(); choose(g); }));
}
export function storesHTML(b: Board) {
  const full = b.stores >= STORES, w = b.work, mine = b.chief === -1;
  return `<section class="cl-box"><h3>Stores</h3><div class="cl-bar gold" role="img" aria-label="${num(Math.min(b.stores, STORES))} of ${num(STORES)}"><i style="width:${Math.min(100, b.stores / STORES * 100)}%"></i></div>
    <p>${w ? `<b>${WORKS60[w].name}.</b> ${WORKS60[w].text} ${full ? 'It runs until Sunday night.' : `It starts when the stores hold ${num(STORES)}; they hold ${num(b.stores)}.`}` : mine ? 'You are the chief: choose what the stores pay for this week.' : 'The chief has not chosen yet what the stores pay for.'}</p>
    <div class="cl-two">${b.gift ? '<span class="ar-out">You gave today</span>' : b.goal?.id === 'gifts' ? '' : giveBtn(b)}${mine && (!full || !w) ? `<button class="btn ${w ? 'ghost' : 'teal'}" id="cl-work">${w ? 'Change the work' : 'Choose the work'}</button>` : ''}</div></section>`;
}
export const giftCost = () => 50 + 10 * Math.min(45, G.level());
export const nineHTML = (b: Board) => `<section class="cl-box"><h3>Influence this week</h3>${b.day >= CUP_DAY ? '' : '<p>On Friday it sets the seats of the cup.</p>'}
    <ol class="cl-nine">${b.list.map((x, n) => `<li class="${x.i === -1 ? 'me' : ''}"><em>${n + 1}</em><i>${b.face(x.i)}</i><b>${esc(b.name(x.i))}${x.i === b.chief ? '<small>Chief</small>' : ''}${b.human && !b.human(x.i) ? '<small class="bot">Led by the game</small>' : ''}</b><span>${num(x.inf)}</span></li>`).join('')}</ol></section>`;
/** The parts of the explanation both kinds of clan share. */
export const howRows = (id: ClanId, cupText: string, hours = '') => `<dt>Monday to Thursday</dt><dd>Strike the boss three times a day. Every strike brings influence, a hard one brings more. The boss shakes off a hold in half the time.</dd>
    <dt>Friday</dt><dd>${cupText}${hours} <span>The first seven by influence skip the first round.</span></dd>
    <dt>Saturday and Sunday</dt><dd>The clan’s champion fights for the guild. See the page of your guild.</dd>
    <dt>Every day</dt><dd>Rifts bring up to ${RIFT_CAP(id)} influence, a gift to the stores brings ${giftWorth(id)}, a win in the cup ${CUP_INF}.</dd>
    <dt>${CLANS[id].name}</dt><dd>${CLANS[id].trait}</dd>`;
function howSheet(c: ClanState) {
  sheet('clhow', () => `${closeBtn()}<div class="sh16-body cl-how"><h2>A week in the clan</h2><dl>${howRows(c.id, 'The cup of nine, squads of five. One loss and you are out. The winner is chief for a week and chooses what the stores pay for. Your fights wait until Sunday night.')}</dl>
    ${c.inf || c.strikes || dayNow(c) >= 1 ? '<p class="ar-note">You can change clans on a Monday, before your first influence of the week.</p>' : '<button class="btn ghost" data-leave>Leave this clan</button>'}</div>`, m => {
    const b = m.querySelector<HTMLButtonElement>('[data-leave]'); if (b) b.onclick = () => { delete box().clan; G.save(); sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.render(); }; });
}
export function workSheet(now: WorkId | undefined, choose: (w: WorkId) => void) {
  const { close } = sheet('clwork', () => `${closeBtn()}<div class="sh16-body ar-pick"><h2>What the stores pay for</h2><p class="sh16-line">It helps all nine until Sunday night, once the stores are full.</p><ul>${WORK_IDS.map(id => `<li><div><b>${WORKS60[id].name}</b><small>${WORKS60[id].text}</small></div><button class="btn sm" data-work="${id}" aria-label="Choose ${WORKS60[id].name}">${now === id ? 'Chosen' : 'Choose'}</button></li>`).join('')}</ul></div>`, m =>
    m.querySelectorAll<HTMLButtonElement>('[data-work]').forEach(b => b.onclick = () => { const w = b.dataset.work as WorkId; track('clan_work', { work: w }); close(); choose(w); }));
}

// ---------- hands ----------
export function bindClan(app: HTMLElement) {
  if (bindGuild(app)) return;
  const root = app.querySelector<HTMLElement>('.cl60, .pw84'); if (!root) return; const on = (s: string, f: () => void) => { const b = root.querySelector<HTMLButtonElement>(s); if (b) b.onclick = f; };
  root.querySelectorAll<HTMLButtonElement>('[data-join]').forEach(b => b.onclick = () => { const id = b.dataset.join as ClanId, week = weekOf(), c = { id, day: '' } as ClanState; freshWeek(c, week); c.got = paidSteps(week); box().clan = c; clan(); G.save(); sfx('good'); track('clan_joined', { clan: id }); G.render(); scrollTo({ top: 0 }); });
  bindFriends(root); if (shared()) return bindShared(root); const c = clan(); if (!c) return;
  on('#cl-how', () => { sfx('tap'); howSheet(c); }); on('#cl-work', () => { sfx('tap'); workSheet(c.work, w => { c.work = w; G.save(); sfx('good'); G.render(); }); });
  on('#cl-goal', () => { sfx('tap'); goalSheet(goalOf(c), g => { if (dayNow(c) >= GOAL_DAYS || chief(c) !== -1) return; c.goal = g; G.save(); sfx('good'); G.render(); }); });
  on('#cl-gift', () => { clan(); const g = giftCost(); if (c.gift || G.S.gold < g) return; G.S.gold -= g; c.gift = true; did(c, 'gifts'); c.inf += giftWorth(c.id); giftInf(); G.save(); sfx('coin'); track('clan_gift', { gold: g }); G.toast(`The stores thank you: +${giftWorth(c.id)} influence.`, 'ok'); G.render(); });
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b => b.onclick = () => { const s = PAYS.find(x => x.at === +b.dataset.step!); if (!s || !ready(c, s.at)) return; pay(c, s); G.save(); sfx('good'); track('clan_prize', { at: s.at }); G.render(); });
  on('#cl-strike', () => { if (!fighting) void strike(c); }); on('#cl-fight', () => { if (!fighting) void cupFight(c); });
}
async function strike(c: ClanState) {
  clan(); if (c.strikes >= STRIKES || dayNow(c) >= STRIKE_DAYS || worn(c) >= 1) return G.render(); const us = ring(), b = bossOf(c.week), max = Math.round(bossSize(c.id, c.week) * c.usual), left = Math.max(1, Math.round(max * (1 - worn(c)))), week = c.week;
  const base = strikeInf(c.id, 0, 1); c.strikes++; did(c, 'strikes'); c.inf += base; grow73('strikes'); G.save(); fighting = true; let inf = base, dealt = 0, k = workOn('drums') ? 1.1 : 1; const before = worn(c); // the strike is spent as it begins
  await battle5(us, { name: b.name, pic: b.pic, power: bossPower(c.pow, us.length), max, left, limit: STRIKE_SECONDS }, { giveUp: 'The strike is spent, and what your squad has done so far counts.',
    over: (won, _l, d) => { fighting = false; dealt = Math.round(d * k); if (c.week !== week) return; inf = strikeInf(c.id, dealt, c.usual); c.inf += inf - base; const missing = bossSize(c.id, week) * (1 - worn(c)); c.dmg += won ? missing + 1e-6 : Math.min(2, dealt / c.usual); G.save(); } });
  track('clan_strike', { share: +(dealt / c.usual).toFixed(2), day: Math.floor(dayNow(c)) }); G.render();
  strikeResult(b.name, { dealt, inf, drums: k > 1, before, after: worn(c), left: STRIKES - c.strikes, prize: STEPS60.some(s => ready(c, s.at)) }, () => void strike(clan()!));
}
/** What a strike brought, for both kinds of clan. */
export function strikeResult(name: string, r: { dealt: number; inf: number; drums: boolean; before: number; after: number; left: number; prize: boolean }, again: () => void) {
  const more = r.left > 0 && r.after < 1;
  const m = G.modal(`<div class="panel holdres ar-res cl-res won"><h2 class="best">${r.after >= 1 ? `${name} has fallen` : 'The strike landed'}</h2><p class="ar-got"><b>${num(r.dealt)}</b><span>damage</span></p>
    <div class="cl-bar" role="img" aria-label="${Math.floor(r.after * 100)}% worn down"><u style="width:${r.before * 100}%"></u><i class="grow" style="width:${r.after * 100}%;--from:${r.after ? r.before / r.after : 0}"></i></div><p class="ar-line">${Math.floor(r.after * 100)}% worn down. You brought ${r.inf} influence${r.drums ? ', and the war drums helped' : ''}.</p>
    ${r.prize ? '<p class="ar-line">A prize waits on the clan page.</p>' : ''}<div class="bs-act">${more ? '<button class="btn primary big" data-more>Strike again</button>' : ''}<button class="btn ${more ? '' : 'primary big'}" data-home>Back to the clan</button></div></div>`);
  sfx('good'); const go = (on: boolean) => { G.closeModal(m); if (on) setTimeout(again, 260); };
  m.querySelector('[data-more]')?.addEventListener('click', () => go(true)); m.querySelector('[data-home]')!.addEventListener('click', () => go(false)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') go(false); });
}
async function cupFight(c: ClanState) {
  clan(); if (!c.seats) return G.render();
  const next = nextOf(cup(c.id, c.week, c.seats!, c.cup)) as Match | undefined; if (!next) return; const foe = next.a === -1 ? next.b : next.a, us = ring(), them = squadFor(c, foe); let laurels = 0;
  c.open = true; G.save(); fighting = true; // leaving the page now counts as a loss
  const out = await battle5(us, them, { giveUp: 'Giving up ends your cup this week.', over: won => { fighting = false; delete c.open; c.cup += won ? 'w' : 'l'; if (won) { laurels = CUP_PAY[next.round]; G.S.laurels = (G.S.laurels ?? 0) + laurels; c.inf += CUP_INF; cupInf(); } G.save(); } });
  track('clan_cup', { round: next.round, won: out.won }); G.render(); const chiefNow = out.won && next.round === 3;
  const m = G.modal(`<div class="panel holdres ar-res cl-res ${out.won ? 'won' : 'lost'}"><h2 class="${out.won ? 'best' : ''}">${chiefNow ? 'The cup is yours' : out.won ? `${esc(shortName(them.name))} is out` : 'Your cup ends here'}</h2>
    ${out.won ? `<p class="ar-got"><img class="lau" src="/img/v55/laurel.webp?v=1" alt="" width="44" height="44"><b>+${laurels}</b><span>Laurels</span></p>` : ''}<p class="ar-line">${chiefNow ? 'From Monday you are the chief, and you choose what the stores pay for.' : out.won ? `You go on. Next: ${ROUNDS[next.round + 1]}.` : `${esc(them.name)} goes on. A new cup starts next Friday.`}</p>
    <div class="bs-act"><button class="btn primary big" data-home>Back to the clan</button></div></div>`); sfx(out.won ? 'win' : 'bad');
  m.querySelector('[data-home]')!.addEventListener('click', () => G.closeModal(m)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') G.closeModal(m); });
}
