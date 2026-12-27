// v66: the guild's page, beside the clan's in the arena, and its save (S.guild66). Rules: guild66.ts. For clans of real people the
// server counts it (clanhost.ts); with a clan led by the game it is worked out here and the player fights by hand.
//
// Design plan. The page answers "whose turn is it, and what can I do". Its one picture is the star of Sunday, burning in the dark with
// the guild's seal in front of it; on Saturday and Sunday the tree of the knockout stands under it. Over the picture three days in a
// row, Friday, Saturday, Sunday, each with the name of who won it: a real sequence, so it may look like one. Nothing else is loud.
// Palette: night #0b0d14, bone #f3e6c8, old gold #d9ae5b, you #3fe6ff, and the light of the star itself (--sun).
// Type: Almendra for names of places and rank, Exo 2 for the rest. Motion: only the star, which grows when the page opens on a Sunday.
//   [ Clan | Guild ]
//   (seal) The Wide Hearth     Master: Ragna Holt
//   [        * the star *        ]
//   [ Fri: Oda  | Sat: today | Sun ]
//   [ Send your squad to help      ]
//   tree
//   the nine clans, by influence
import { G } from './ctx';
import { HEROES, POWERS, shortName, type HeroDef, type Tier } from './data';
import { isLegend } from './legends';
import { faceImg } from './avatars';
import { closeBtn, esc, sheet } from './grid';
import { sfx } from './sound';
import { track } from './analytics';
import { waxSeal, rivalByGuild } from './rivals';
import { ring, ringPower } from './five59';
import { battle5 } from './arena59';
import { RULES } from './clash5';
import { midMark } from './marks70';
import { type Squad } from './duels';
import { CLANS, commanders, leads, nextOf, roll, ROUNDS, squadOf, winnerOf, type Match, type Seat } from './clan60';
import { GUILDS66, bannerF, champions, clansBeside, GUILD_DAY, guildCup, guildNameOf, HELP, HELP61, HELP_PAY, HELPERS, masters, orLost, placeOf, roundsWon, SAT_AT, SAT_PAY, seatsBy, SHARE_AT, STAR_DAY, starCup, SUN_AT, SUN_PAY } from './guild66';
import { clan, clanSide, seal, setFighting, treeHTML, type ClanSide } from './clanhall60';
import { call, cleanCode, guildBout, lastView, netDay, refresh, shared } from './clannet';
import { refused } from './ledger';
import type { GuildView, View } from './clanhost';
import { FULL_AT, lightOf, onStar, openStars, prizeOf, season, SEASON_FLOOR, seasonOpen, seasonStar, standings } from './season';
import { chips } from './econ';
import { SYSTEMS } from './worlds';
import { bindCentre } from './centrehall67';
import { cupInf } from './centre67';
import { at84, lostOf, type Front, type Page } from './place84state';
import { lawHTML, prizeHTML, versusHTML, type Prize102 } from './clan102';
import { bastionHTML } from './bastion111';
import './guild66.css';

/** S.guild66: only what the player did; everything else follows from the clan and the week. */
export interface Guild66S { week: string; /** the player's own fights on Saturday and Sunday, 'w' and 'l' */ sat: string; sun: string; /** the seats, set when the day is first seen */ seats?: Seat[]; stars?: Seat[]; /** the squad was sent to help, or stayed at home */ help?: boolean; /** a fight has begun and has no result yet */ open?: 'sat' | 'sun'; /** how the last finished week ended */ last?: { week: string; place: number } }
const num = (n: number) => Math.round(n).toLocaleString('en'), box = () => G.S as typeof G.S & { guild66?: Guild66S };
let fighting = false, busy = false, opened = false;

// ---------- a guild around a clan led by the game ----------
function state(week: string): Guild66S {
  const was = box().guild66; if (was?.week === week) { if (was.open && !fighting) { was[was.open] += 'l'; delete was.open; G.save(); } return was; }
  return box().guild66 = { week, sat: '', sun: '', ...(was?.last ? { last: was.last } : {}) };
}
interface Stand { g: Guild66S; /** the player carries the clan's banner */ me: boolean; sat?: Match[]; sun?: Match[]; /** who took the chair: -1 the player's clan */ chair: Seat | null; /** strength of whoever stands for the guild on Sunday, when it is not the player */ f: number }
/** Everything that has happened by `c.day`. `end`: the week is over, fights the player did not come to are lost. */
function stand(c: ClanSide, end = false): Stand {
  const g = state(c.week), me = c.champ === -1, s: Stand = { g, me, chair: null, f: 1 }; if (c.day < GUILD_DAY || c.champ === null) return s;
  g.seats ??= seatsBy(c.inf, champions(c.id, c.week, GUILD_DAY)); const f = me ? 1 : bannerF(commanders(c.id, c.week)[c.champ].f, g.help ? 1 : 0);
  // until the player has said whether their squad helps, the champion's own fights wait
  s.sat = guildCup(c.id, c.week, g.seats, me ? (end ? orLost(g.sat) : g.sat) : end || g.help !== undefined || c.day >= STAR_DAY ? null : '', f); s.chair = winnerOf(s.sat);
  const l = c.day >= STAR_DAY && s.chair !== null && seasonOpen() ? lightOf(c.week, STAR_DAY / 7) : null; if (!l) return s;
  g.stars ??= seatsBy(l.mine, l.others); s.f = s.chair === -1 ? f : Math.max(1.02, champions(c.id, c.week)[s.chair!].f);
  s.sun = starCup(l.sys, c.week, l.held, g.stars, me && s.chair === -1 ? (end ? orLost(g.sun) : g.sun) : null, s.f); return s;
}
/** Called as the clan turns its week, before it forgets the last one. */
export function weekEnds(c: ClanSide) { const s = stand(c, true); if (s.sun) s.g.last = { week: c.week, place: placeOf(s.sun) }; }
onStar(week => {
  if (shared()) return 'server'; const S = box() as ReturnType<typeof box> & { clan?: { week: string } }; if (!S.clan && !S.guild66?.last) return null; clan(); // turns the clan's week first, if it is due
  const last = box().guild66?.last; return last?.week === week ? last.place : null;
}, () => shared() || !!(G.S as { clan?: object }).clan, () => shared() ? lastView()?.guild?.light ?? null : null);

const plain = () => HEROES.filter(h => !isLegend(h.id));
/** The squad of another clan's champion or another guild's master. */
function squadFor(seed: string, name: string, guild: string, total: number, m: number): Squad {
  const { five, of } = fiveFor(seed), list = five.map(({ w }, i) => ({ h: of[i], w })).map(({ h, w }) => ({ hid: h.id, def: h, sp: POWERS[h.id], tier: Math.min(3, h.rarity) as Tier, power: Math.max(8, Math.round(total * w)), guard: m > 1.1 ? 3 : 2, mark: midMark(ring().filter(e => e.hid)) }));
  return { name, guild, m, stake: 0, power: list.reduce((a, q) => a + q.power, 0), list };
}
/** The five of a champion or a master, with the one who leads them. */
function fiveFor(seed: string) { const all = plain(), first = all[Math.floor(roll(`${seed}-lead`)() * all.length)], five = squadOf(`${seed}-five`, all, first), of = five.map(x => x.h); return { five, of, lead: of[five.findIndex(x => x.h === first)] }; }
const leadOf = (seed: string): HeroDef => fiveFor(seed).lead;

// ---------- what the page shows, the same for both kinds of guild ----------
interface Row { i: Seat; name: string; chief: string; face: string; inf: number; folk?: number }
interface Look {
  name: string; day: number; star: string; held: number; seat: number; rows: Row[]; master: string;
  /** who carries the clan's banner, null while Friday's cup goes on */ champ: string | null; mine: boolean;
  sat?: Match[]; sun?: Match[]; satName: (s: Seat) => string; satFace: (s: Seat) => string; human?: (s: Seat) => boolean;
  act: string; view?: GuildView; /** v102: the fight that waits for the player, as two faces */ meet?: Parameters<typeof versusHTML>;
}
const OWN_WAX = ['#b98f2e', '#1f7f86', '#a8443c'];
export const guildSeal = (name: string, size = 40) => { const r = rivalByGuild(name); if (r) return waxSeal(r.wax, r.crest, size); const own = GUILDS66.indexOf(name); if (own >= 0) return waxSeal(OWN_WAX[Math.floor(own / CRESTS.length) % OWN_WAX.length], CRESTS[own % CRESTS.length], size); /* v111: a guild a player can be in never wears another's seal */ const k = Math.floor(roll(name)() * CRESTS.length), w = ['#7a4b2a', '#3f6d8c', '#7b3f57', '#4d6b3c', '#6a5a9c', '#8c6a1f'][Math.floor(roll(`${name}!`)() * 6)]; return waxSeal(w, CRESTS[k], size); };
const CRESTS = ['<path d="M24 5l18 10v14L24 43 6 29V15z"/>', '<path d="M22 5h4v14h14v4H26v20h-4V23H8v-4h14z"/>', '<path d="M24 4l6 14 14 1-11 9 4 15-13-8-13 8 4-15-11-9 14-1z"/>', '<path d="M6 38V18l9 8 9-18 9 18 9-8v20z"/>', '<path d="M24 5c12 8 12 30 0 38C12 35 12 13 24 5z"/>', '<path d="M8 8h13v13H8zM27 8h13v13H27zM8 27h13v13H8zM27 27h13v13H27z"/>'];
const starName = (id: string) => (SYSTEMS.find(s => s.id === id) ?? SYSTEMS[0]).name, sysAt = (id: string) => SYSTEMS.find(s => s.id === id) ?? SYSTEMS[0];
const sunName = (star: string, s: Seat) => s === -1 ? 'Your guild' : sysAt(star).guilds[s] ?? '';
const satText = (s: Seat, k: Look) => k.satName(s);

function soloLook(): Look | null {
  const c = clanSide(); if (!c) return null; const s = stand(c), beside = clansBeside(c.id), cs = champions(c.id, c.week, Math.min(c.day, GUILD_DAY)), champ = c.champ === null ? null : c.champ === -1 ? 'You' : CLANS[c.id].people[c.champ], own = c.champ === -1 || c.champ === null ? faceImg(G.top3()[0] ?? G.S.heroes[0]) : (h => faceImg({ hid: h.id, cls: h.cls }))(leads(c.id, plain())[c.champ]);
  const rows: Row[] = [{ i: -1, name: CLANS[c.id].name, chief: champ ?? '', face: seal(c.id, 38), inf: c.inf }, ...cs.map(x => ({ i: x.i, name: beside[x.i].name, chief: beside[x.i].chief, face: waxSeal(beside[x.i].tint, beside[x.i].crest, 38), inf: x.inf }))].sort((a, b) => b.inf - a.inf || a.i - b.i);
  const k: Look = { name: guildNameOf(''), day: c.day, star: seasonStar().id, held: season().held.length, seat: standings().findIndex(r => r.you) + 1, rows, master: s.chair === null ? '' : s.chair === -1 ? champ! : beside[s.chair].chief, champ, mine: s.me, sat: s.sat, sun: s.sun, satName: i => i === -1 ? champ ?? '' : beside[i].chief, satFace: i => i === -1 ? own : (h => faceImg({ hid: h.id, cls: h.cls }))(leadOf(`g-${beside[i].name}`)), act: '' };
  const next = s.me ? nextOf((s.sun && s.chair === -1 ? s.sun : s.sat) ?? []) : undefined, sun = !!s.sun && s.chair === -1, foe = next ? (next.a === -1 ? next.b : next.a) : null;
  if (foe !== null) { const q = foeOf(c, s, sun, foe); k.meet = [{ face: own, power: ringPower() }, { face: sun ? guildSeal(q.guild, 72) : k.satFace(foe), name: q.name, power: q.power }]; k.act = `<p class="g6-say">${ROUNDS[next!.round]}: ${esc(q.name)}${sun ? `, master of ${esc(q.guild)}` : ` of ${esc(q.guild)}`}. Power ${num(q.power)}, yours ${num(ringPower())}.</p><button class="btn primary big" data-g6="fight">Fight ${esc(q.name)}<small>${c.day >= STAR_DAY ? 'The week ends tonight' : 'Leaving the fight counts as a loss'}</small></button>`; }
  else if (c.day >= GUILD_DAY && c.day < STAR_DAY && !s.me && champ && s.g.help === undefined) k.act = `<p class="g6-say">${esc(champ)} fights for your clan today. Your squad can make them ${Math.round(HELP * 100)}% stronger and earn ${HELP_PAY} Laurels for every round they win.</p><button class="btn primary big" data-g6="help">Send your squad to help</button><button class="btn ghost" data-g6="alone">Let them fight alone</button>`;
  return k;
}
/** The squad the player meets: a champion on Saturday, a master on Sunday. */
function foeOf(c: ClanSide, s: Stand, sun: boolean, i: number): Squad {
  if (sun) { const st = seasonStar(), f = masters(st.id, c.week, season().held.length)[i], g = st.guilds[i], r = rivalByGuild(g), lead = leadOf(`s-${g}`); return squadFor(`s-${g}`, r?.lead ?? shortName(lead.name), g, c.pow * f, f); }
  void s; const x = clansBeside(c.id)[i], f = champions(c.id, c.week)[i].f; return squadFor(`g-${x.name}`, x.chief, x.name, c.pow * f, f);
}

const lang = () => document.documentElement.lang || 'en', clock = (v: View, at: number) => new Date(Date.parse(`${v.week}T00:00:00Z`) + at * 864e5).toLocaleString(lang(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'long' });
/** The rounds the server has not fought yet stay open. */
function matches(seats: Seat[], bouts: { r: number; w: Seat }[]): Match[] {
  const s = seats, out: Match[] = [], won = (r: number, i: number) => bouts.filter(b => b.r === r)[i]?.w ?? -9, add = (round: Match['round'], i: number, a: Seat, b: Seat) => { const w = won(round, i); out.push({ round, a, b, won: w === -9 ? null : w }); };
  add(0, 0, s[7], s[8]); [[s[0], won(0, 0)], [s[3], s[4]], [s[1], s[6]], [s[2], s[5]]].forEach(([a, b], i) => add(1, i, a, b)); add(2, 0, won(1, 0), won(1, 1)); add(2, 1, won(1, 2), won(1, 3)); add(3, 0, won(2, 0), won(2, 1)); return out;
}
const sunSeat = (w: string): Seat => w === 'us' ? -1 : +w.slice(1);
function sharedLook(): Look | null {
  const v = lastView(), g = v?.guild; if (!v || !g) return null; const day = netDay(), at = (w: string): Seat => w === 'us' ? -1 : g.clans.findIndex(x => x.id === w), man = (s: Seat) => s === -1 ? g.clans.find(x => x.me)! : g.clans[s], us = man(-1), champ = g.champ ? 'You' : v.cup && v.cup.bouts.length < 8 ? null : us.chief;
  const sat = g.sat && matches(g.sat.seats.map(at), g.sat.bouts.map(b => ({ r: b.r, w: at(b.won) }))), sun = g.sun && matches(g.sun.seats.map(sunSeat), g.sun.bouts.map(b => ({ r: b.r, w: sunSeat(b.won) }))), chair = sat ? winnerOf(sat) : null;
  const k: Look = { name: guildNameOf(g.code), day, star: g.star, held: g.held, seat: g.seat, rows: g.clans.filter(x => x.inf >= 0).map(x => ({ i: at(x.id), name: x.name, chief: x.chief, face: faceImg({ hid: x.hid, cls: x.cls }), inf: x.inf, folk: x.folk })), master: chair === null ? '' : chair === -1 && g.champ ? 'You' : man(chair)?.chief ?? '', champ: day < 4 ? null : champ, mine: g.champ, sat, sun, satName: s => s === -1 ? (g.champ ? 'You' : us.chief) : man(s)?.chief ?? '', satFace: s => { const x = man(s); return x ? faceImg({ hid: x.hid, cls: x.cls }) : ''; }, human: s => !!man(s)?.folk, act: '', view: g };
  const left = (m: Match[] | undefined) => !!m?.some(x => (x.a === -1 || x.b === -1) && x.won === null), next = (m: Match[], t: number[]) => { const x = m.find(y => (y.a === -1 || y.b === -1) && y.won === null); return x ? clock(v, t[x.round]) : ''; };
  if (g.may) k.act = `<p class="g6-say">Your squad is out of the clan’s cup and free to help. Every squad makes your champion up to ${Math.round(HELP61 * 100)}% stronger on Saturday and Sunday, up to ${HELPERS} squads. You get ${HELP_PAY} Laurels for every round they win on Saturday.</p><button class="btn primary big" data-g6="help">Send your squad to help<small>${g.helpers} of ${HELPERS} have come. Until ${clock(v, SAT_AT[0])}</small></button>`;
  else if (g.lead && sun && left(sun)) k.act = `<p class="g6-say">Your squad fights for the star by itself. The next round is on ${next(sun, SUN_AT)}.</p>`;
  else if (g.champ && sat && left(sat)) k.act = `<p class="g6-say">Your squad fights for the clan by itself. The next round is on ${next(sat, SAT_AT)}. Raise its power before that hour.</p>`;
  else if (sun && left(sun)) k.act = `<p class="g6-say">The next round for the star is on ${next(sun, SUN_AT)}.</p>`;
  else if (sat && left(sat)) k.act = `<p class="g6-say">${esc(us.chief)} fights for your clan. The next round is on ${next(sat, SAT_AT)}.${g.helped ? ' Your squad stands behind them.' : ''}</p>`;
  else if (g.helped && !sat) k.act = `<p class="g6-say">Your squad will stand behind ${esc(us.chief)}. Saturday’s first round is on ${clock(v, SAT_AT[0])}.</p>`;
  return k;
}
const look = () => shared() ? sharedLook() : soloLook();

/** Friday, Saturday, Sunday, and who has won each. */
function daysHTML(k: Look) {
  const place = k.sun && winnerOf(k.sun) !== null ? winnerOf(k.sun)! : null, d = Math.floor(k.day), cell = (at: number, day: string, what: string, won: string | null, mine: boolean) => `<li class="${d === at ? 'now' : ''} ${won ? 'done' : ''} ${mine ? 'me' : ''}"><small>${day}</small><b>${won ? esc(won) : what}</b>${won ? `<span>${what}</span>` : ''}</li>`;
  return `<ol class="g6-days">${cell(4, 'Friday', 'Clan’s champion', k.day >= 4 ? k.champ : null, k.mine)}${cell(5, 'Saturday', 'Guild’s master', k.master || null, k.master === 'You')}${cell(6, 'Sunday', 'Holder of the star', place === null ? null : sunName(k.star, place), place === -1)}</ol>`;
}
function resultText(k: Look): string {
  if (k.sun && winnerOf(k.sun) !== null) { const p = placeOf(k.sun); return p === 1 ? `Your guild won ${starName(k.star)}. The prize comes on Monday.` : p === 2 ? 'Your guild lost only the final. The prize comes on Monday.' : p === 3 ? 'Your guild reached the last four. The prize comes on Monday.' : p === 6 ? 'Your guild reached the last eight. The prize comes on Monday.' : 'Your guild went out in the first round. A small prize comes on Monday.'; }
  if (k.sun) return k.mine && k.sat && winnerOf(k.sat) === -1 ? 'You are the guild’s master. Today you fight for the star.' : `${k.master} fights for your guild’s star today.`;
  if (k.sat && winnerOf(k.sat) !== null) { const w = winnerOf(k.sat)!; return w === -1 ? (k.mine ? 'You are the master of the guild. On Sunday you fight eight guilds for the star.' : `${k.master} of your clan is the guild’s master, and fights for the star on Sunday.`) : `${k.master} leads the guild on Sunday.`; }
  return '';
}
const starPrize = (rank: number): [Prize102, number | undefined][] => (p => [['glass', p.glass], ['hero', p.hero], ['chest', p.chests]])(prizeOf(rank)) as [Prize102, number | undefined][];
function starHTML(k: Look) {
  const s = sysAt(k.star), open = seasonOpen();
  return `<div class="g6-star ${opened ? 'in' : ''}" style="--sun:${s.light}"><img src="/img/v50/${s.id}-star.webp?v=1" alt=""><div><h3>${k.day >= STAR_DAY ? 'Today’s star' : 'Sunday’s star'}</h3><p>${esc(s.name)}</p>${lawHTML(s.id)}</div>${open ? `<button class="btn ghost sm" data-g6="rank">Your guild: place ${k.seat} of 9</button>` : ''}</div>
    <div class="c2-win"><span>The winner’s prize</span>${prizeHTML(starPrize(1), true)}</div>`;
}
const days = (n: number) => n === 1 ? 'The clan’s cup is tomorrow' : `${n} days to the clan’s cup`;
/** What the player can do for the guild now. */
function actHTML(k: Look) {
  const wait = !k.sat && k.day >= GUILD_DAY && k.champ === null ? `<p class="g6-say">First finish your fight in the clan’s cup.</p><button class="btn primary big" data-g6="clan">Go to the clan’s cup</button>` : '';
  const before = !k.sat && !wait && !k.act ? `${k.champ ? `<p class="g6-say">${k.mine ? 'On Saturday you fight for your clan.' : `${esc(k.champ)} fights for your clan on Saturday.`}</p>` : ''}${k.champ ? '' : `<button class="btn primary big" data-g6="clan">${k.day >= 4 ? 'Go to the clan’s cup' : 'Bring influence to your clan'}<small>${k.day >= 4 ? 'Its winner fights for the guild' : days(4 - Math.floor(k.day))}</small></button>`}` : '';
  const shut = k.day >= STAR_DAY && !k.sun && k.sat && winnerOf(k.sat) !== null && !seasonOpen() ? `<p class="g6-say">Beat the guardian of floor ${SEASON_FLOOR}, and your guild fights for stars on Sundays.</p>` : '';
  return wait + before + k.act + shut;
}
function mainHTML(k: Look) {
  const now = k.sun ?? k.sat, sunday = !!k.sun, text = resultText(k), canPick = k.view ? k.view.lead && !!k.sat && winnerOf(k.sat) !== null : k.mine && !!k.sat && winnerOf(k.sat) === -1, chosen = k.view ? k.view.next : season().next;
  const face = sunday ? { name: (s: Seat) => sunName(k.star, s), short: (s: Seat) => sunName(k.star, s).replace(/^The /, ''), face: (s: Seat) => s === -1 ? guildSeal(k.name) : guildSeal(sunName(k.star, s)) } : { name: (s: Seat) => satText(s, k), face: k.satFace, human: k.human };
  return `<section class="cl-main g6-main" aria-label="${sunday ? 'The fight for the star' : 'The guild’s week'}">${starHTML(k)}${daysHTML(k)}<div class="g6-act">${text ? `<p class="g6-say big">${esc(text)}</p>` : ''}${actHTML(k)}</div>
    ${canPick && openStars().length > 1 ? `<button class="btn" data-g6="pick">${chosen ? `Next Sunday’s star: ${esc(starName(chosen))}` : 'Choose next Sunday’s star'}</button>` : ''}
    ${now ? `<div class="cl-cup"><h3>${sunday ? 'Nine guilds, one star' : 'Nine champions, one chair'}</h3>${treeHTML(face, now, sunday ? 'Star' : 'Master')}${boutsHTML(k, sunday)}</div>` : ''}</section>`;
}
function boutsHTML(k: Look, sunday: boolean) {
  const B = (sunday ? k.view?.sun : k.view?.sat)?.bouts; if (!B?.length) return ''; const at = (w: string): Seat => sunday ? sunSeat(w) : w === 'us' ? -1 : k.view!.clans.findIndex(x => x.id === w), name = (w: string) => sunday ? sunName(k.star, at(w)) : k.satName(at(w));
  return `<h3 class="cl-bh">Watch a fight</h3><ol class="cl-bouts">${B.map((x, i) => [x, i] as const).reverse().map(([x, i]) => { const n = (w: string) => `<b class="${x.won === w ? 'up' : ''} ${w === 'us' ? 'me' : ''}">${esc(sunday ? name(w).replace(/^The /, '') : shortName(name(w)))}</b>`; return `<li><button data-gbout="${i}"><small>${ROUNDS[x.r]}</small><span>${n(x.a)} <i>against</i> ${n(x.b)}</span><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button></li>`; }).join('')}</ol>`;
}
const rowsHTML = (k: Look) => `<section class="cl-box"><h3>Influence this week</h3>${k.day >= GUILD_DAY ? '' : '<p>On Saturday it sets the seats of the fights.</p>'}
  <ol class="cl-nine">${k.rows.map((x, n) => `<li class="${x.i === -1 ? 'me' : ''}"><em>${n + 1}</em><i class="${k.view ? '' : 'wax'}">${x.face}</i><b>${esc(x.name)}<small class="bot">${x.folk ? `${esc(x.chief)}, ${x.folk} ${x.folk === 1 ? 'person' : 'people'}` : x.i === -1 ? 'Your clan' : k.view ? 'Led by the game' : esc(x.chief)}</small></b><span>${num(x.inf)}</span></li>`).join('')}</ol></section>`;
const pretty = (c: string) => `${c.slice(0, 4)} ${c.slice(4)}`;
function codeHTML(k: Look) {
  const g = k.view; if (!g) return `<section class="cl-box cl-friends"><h3>A guild of your own people</h3><p>Start a clan with friends, and other clans can join by your code.</p><button class="btn teal" data-g6="clan">See how to start a clan</button></section>`; const n = g.clans.filter(x => x.folk).length;
  return `<section class="cl-box cl-inv"><h3>${n >= 9 ? 'Your guild is full' : 'Bring other clans'}</h3><p>${n === 1 ? 'Your clan is the only one with people here so far.' : `${n} of 9 clans are led by people.`}${n < 9 ? ' Send this code to the chief of another clan.' : ''}</p>${n >= 9 ? '' : `<div class="cl-two"><output class="cl-codeout" aria-label="The guild’s code">${pretty(g.code)}</output><button class="btn teal" data-g6="copy">Copy the code</button></div>`}${g.move ? `<button class="btn ghost" data-g6="move">Take the clan to another guild</button>` : ''}</section>`;
}
/** The guild on its map: nine clans around Sunday's star. The button is the page's own, its long words stay behind "Details". */
export function guildFront(): Front | null {
  const k = look(); if (!k) return null; const now = k.sun ?? k.sat, won = k.sat ? winnerOf(k.sat) : null, lead = k.view ? k.view.master === 'us' ? -1 : k.view.clans.findIndex(x => x.id === k.view!.master) : null, main = actHTML(k).match(/<button class="btn primary big"[\s\S]*?<\/button>/)?.[0], s = sysAt(k.star);
  return { title: k.name, line: k.sun ? 'Today the guild fights for a star' : k.sat ? 'Nine champions, one chair' : 'Influence of nine clans this week',
    spots: k.rows.map(x => ({ i: x.i, face: x.face, val: x.inf, name: x.name, line: x.i === -1 ? 'Your clan' : x.folk ? `Led by ${esc(x.chief)}` : 'A clan led by the game', crown: (won ?? lead) === x.i, lost: lostOf(k.sat).has(x.i), seal: !k.view })),
    mid: `${k.meet ? versusHTML(k.meet[0], k.meet[1]) : `<img src="/img/v50/${s.id}-star.webp?v=1" alt="">`}<div class="c2-plate"><b>${esc(k.meet ? k.meet[1].name : s.name)}</b><span>${k.sun && winnerOf(k.sun) !== null ? winnerOf(k.sun) === -1 ? 'Your guild holds it' : 'Another guild won it' : k.day >= STAR_DAY ? 'Today’s star' : 'Sunday’s star'}</span>${k.sun && winnerOf(k.sun) !== null || k.meet ? '' : prizeHTML(starPrize(1))}</div>`,
    ...(main ? { act: main } : { say: esc(resultText(k)) || (now ? 'Your guild fights without you today.' : 'The fights begin on Saturday.') }) };
}
export function guildHTML(): string {
  const k = look(); if (!k) { if (shared()) void refresh(); return `<div class="cl60 g66"><section class="cl-box cl-wait" aria-live="polite"><h2>Asking how your guild stands</h2><p>One moment.</p></section></div>`; }
  const now = k.sat && winnerOf(k.sat) !== null ? k.master : '', boss = k.view ? k.view.master === 'us' ? k.view.clans.find(x => x.me)!.chief : k.view.clans.find(x => x.id === k.view!.master)?.chief : '';
  return `<div class="cl60 g66"><header class="cl-head">${guildSeal(k.name, 64)}<div><h2>${esc(k.name)}</h2>${(t => t && `<p>${t}</p>`)(now ? now === 'You' ? 'You are the guild’s master.' : `${esc(now)} is the guild’s master.` : boss ? `Last week’s master: ${esc(boss)}` : k.held ? `Your banner hangs over ${k.held} ${k.held === 1 ? 'star' : 'stars'}.` : '')}</div><button class="btn ghost sm" id="cl-how" aria-label="How it works"><span>How it works</span><b aria-hidden="true">?</b></button></header>
    ${mainHTML(k)}<div class="cl-low">${bastionHTML()}${rowsHTML(k)}${codeHTML(k)}</div>${k.view ? '' : '<p class="ar-note">The game leads the other clans and guilds for now, not other players.</p>'}</div>`;
}
/** How far a master can come, and the place season.ts pays for it. */
const SUNDAY_PLACES: [number, string][] = [[1, 'The star'], [2, 'The final'], [3, 'Last four'], [6, 'Last eight'], [9, 'First round']];
function howSheet(k: Look) {
  const p = prizeOf(1);
  sheet('clhow', () => `${closeBtn()}<div class="sh16-body cl-how"><h2>A week in the guild</h2><dl><dt>Friday</dt><dd>Your clan’s cup gives its champion.</dd>
    <dt>Saturday</dt><dd>The champions of nine clans fight for the master’s chair. Whoever is out may send their squad to help their own. A win brings the champion ${SAT_PAY.join(', ')} Laurels, round by round.</dd>
    <dt>Seats</dt><dd>The first seven by influence skip the first round.</dd>
    <dt>Sunday</dt><dd>The master fights eight other guilds for the star. Light sets the seat. A win brings the master ${SUN_PAY.join(', ')} Laurels.</dd>
    <dt>Light</dt><dd>Cleared rooms, guardians, minutes in Survival and wins in the arena bring it. You have ${num(season().light)} this week.</dd>
    <dt>The prize</dt><dd>Everyone in the guild shares it on Monday. The winner’s is ${p.glass} Minisol, a Hero chest and two supply chests, and the banner stays on the star. You get all of it with ${FULL_AT} light in the week, and half the Minisol with ${SHARE_AT}.</dd>
    <dt>The master</dt><dd>Chooses which star the guild fights for next.</dd></dl>
    <ul class="g6-pay">${SUNDAY_PLACES.map(([at, say]) => `<li><b>${say}</b><span>${chips({ glass: prizeOf(at).glass })}</span></li>`).join('')}</ul>
    ${k.view?.move && k.view.clans.filter(x => x.folk).length > 1 ? '<button class="btn ghost" data-out>Leave this guild with your clan</button>' : ''}</div>`, m => {
    const b = m.querySelector<HTMLButtonElement>('[data-out]'); if (b) b.onclick = async () => { b.disabled = true; const r = await call('guild', {}); if (refused(r)) { G.toast(r.error, 'warn'); b.disabled = false; return; } sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.render(); }; });
}
function moveSheet() {
  let err = '', code = '', wait = false;
  const body = () => `${closeBtn()}<div class="sh16-body cl-door"><h2>Join a guild by code</h2><p class="sh16-line">Your whole clan goes with you. The influence of this week stays yours.</p><label class="cl-in"><span>The guild’s code</span><input id="g6-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="K7QM 2XWD" value="${esc(code)}"></label><p class="cl-err" role="alert">${esc(err)}</p><button class="btn primary big" data-go ${wait ? 'disabled' : ''}>${wait ? 'Asking the server' : 'Take the clan there'}</button></div>`;
  const { m, close } = sheet('cldoor', body, bind);
  function draw(focus: string) { m.querySelector('.panel')!.innerHTML = body(); m.querySelectorAll<HTMLElement>('[data-close]').forEach(b => b.onclick = close); bind(m); m.querySelector<HTMLElement>(focus)?.focus(); }
  function bind(el: HTMLElement) { const i = el.querySelector<HTMLInputElement>('#g6-code')!; i.oninput = () => { code = i.value; }; i.onkeydown = e => { if (e.key === 'Enter') void go(); }; el.querySelector<HTMLButtonElement>('[data-go]')!.onclick = () => void go(); }
  async function go() { if (wait) return; const c = cleanCode(code); if (!c) { err = 'A code has eight letters and numbers.'; return draw('#g6-code'); } wait = true; err = ''; draw('[data-go]'); const r = await call('guild', { code: c }); wait = false; if (refused(r)) { err = r.error; if (m.isConnected) draw('#g6-code'); return; } sfx('good'); track('guild_joined'); close(); G.render(); }
}
function pickSheet(chosen: string | undefined, choose: (id: string) => void) {
  const { close } = sheet('g6pick', () => `${closeBtn()}<div class="sh16-body g6-pick"><h2>Next Sunday’s star</h2><p class="sh16-line">Three banners take a star, and it pays every day from then on.</p><ul>${openStars().map(s => `<li><button data-star="${s.id}" aria-pressed="${s.id === chosen}" style="--sun:${s.light}"><img src="/img/v50/${s.id}-star.webp?v=1" alt=""><span><b>${esc(s.name)}</b><small>${season().banners[s.id] ?? 0} of 3 banners</small></span></button></li>`).join('')}</ul></div>`, m =>
    m.querySelectorAll<HTMLButtonElement>('[data-star]').forEach(b => b.onclick = () => { close(); choose(b.dataset.star!); }));
}

// ---------- hands ----------
/** Binds the guild's page or its map, if one of them shows. True when it did. */
export function bindGuild(app: HTMLElement): boolean {
  const to = (p: Page) => { at84.page = p; at84.more = false; opened = p === 'guild'; sfx('tap'); G.render(); scrollTo({ top: 0 }); };
  app.querySelectorAll<HTMLButtonElement>('[data-toguild]').forEach(b => b.onclick = () => to('guild'));
  if (at84.page === 'centre' && bindCentre(app)) return true;
  const root = app.querySelector<HTMLElement>('.g66, .p-guild'); if (!root) return false; opened = false; const k = look(), on = (a: string, f: () => void) => { const b = root.querySelector<HTMLButtonElement>(`[data-g6="${a}"]`); if (b) b.onclick = f; }; if (!k) return true;
  const once = async (f: () => Promise<void>) => { if (busy) return; busy = true; root.setAttribute('aria-busy', 'true'); try { await f(); } finally { busy = false; G.render(); } };
  const ask = (op: string, b: object, ok: () => void) => once(async () => { const r = await call(op, b); if (refused(r)) G.toast(r.error, 'warn'); else { sfx('good'); ok(); } });
  const how = root.querySelector<HTMLButtonElement>('#cl-how'); if (how) how.onclick = () => { sfx('tap'); howSheet(k); }; on('clan', () => to('clan')); on('move', () => { sfx('tap'); moveSheet(); });
  on('rank', () => { sfx('tap'); void import('./galaxy').then(m => m.standingsSheet()); });
  on('copy', () => { const t = `Bring your clan to our guild in Riftforge. The guild’s code is ${pretty(k.view!.code)}.`; navigator.clipboard.writeText(t).then(() => G.toast('The code is copied. Send it to another chief.', 'ok'), () => G.toast(pretty(k.view!.code), 'warn')); track('guild_invited'); });
  on('pick', () => { sfx('tap'); pickSheet(k.view ? k.view.next : season().next, id => { track('star_chosen', { star: id }); if (k.view) return void ask('star', { star: id }, () => {}); season().next = id; G.save(); sfx('good'); G.render(); }); });
  on('help', () => { if (k.view) return void ask('help', {}, () => { track('guild_help', { shared: true }); G.toast('Your squad stands behind your champion.', 'ok'); }); send(true); }); on('alone', () => send(false));
  on('fight', () => { if (!fighting) void fight(); }); root.querySelectorAll<HTMLButtonElement>('[data-gbout]').forEach(b => b.onclick = () => void once(() => watch(k, +b.dataset.gbout!)));
  return true;
}
/** Clans led by the game: the choice is made, and Saturday is fought at once. */
function send(help: boolean) {
  const c = clanSide(); if (!c || c.champ === null || c.champ === -1 || c.day < GUILD_DAY || c.day >= STAR_DAY) return G.render(); const g = state(c.week); if (g.help !== undefined) return G.render();
  g.help = help; const s = stand(c), wins = roundsWon(s.sat!), l = help ? HELP_PAY * wins : 0; if (l) G.S.laurels = (G.S.laurels ?? 0) + l; G.save(); track('guild_help', { help, rounds: wins }); sfx(help ? 'good' : 'tap'); G.render();
  const who = CLANS[c.id].people[c.champ], won = s.chair === -1; G.toast(won ? `${who} is the guild’s master.${l ? ` You get ${l} Laurels.` : ''}` : wins ? l ? `The clan’s champion won ${wins} of 4 rounds. You get ${l} Laurels.` : `The clan’s champion won ${wins} of 4 rounds.` : `${who} lost the first fight.`, wins ? 'ok' : 'warn');
}
async function fight() {
  const c = clanSide(); if (!c) return; const s = stand(c), sun = !!s.sun && s.chair === -1, next = s.me ? nextOf((sun ? s.sun : s.sat) ?? []) : undefined; if (!next) return G.render();
  const day = sun ? 'sun' : 'sat', foe = next.a === -1 ? next.b : next.a, them = foeOf(c, s, sun, foe), g = s.g, pay = (sun ? SUN_PAY : SAT_PAY)[next.round]; g.open = day; G.save(); fighting = true; setFighting(true);
  const out = await battle5(ring(), them, { giveUp: sun ? 'Giving up ends the guild’s fight for the star.' : 'Giving up ends your clan’s Saturday.', over: won => { fighting = false; setFighting(false); delete g.open; g[day] += won ? 'w' : 'l'; if (won) { G.S.laurels = (G.S.laurels ?? 0) + pay; cupInf(); } G.save(); } });
  track('guild_fight', { day, round: next.round, won: out.won }); G.render(); const last = out.won && next.round === 3, star = seasonStar().name;
  const m = G.modal(`<div class="panel holdres ar-res cl-res ${out.won ? 'won' : 'lost'}"><h2 class="${out.won ? 'best' : ''}">${last ? sun ? `${esc(star)} is yours` : 'The chair is yours' : out.won ? `${esc(shortName(them.name))} is out` : sun ? 'The star goes to others' : 'Your Saturday ends here'}</h2>
    ${out.won ? `<p class="ar-got"><img class="lau" src="/img/v55/laurel.webp?v=1" alt="" width="44" height="44"><b>+${pay}</b><span>Laurels</span></p>` : ''}<p class="ar-line">${last ? sun ? 'Your guild’s banner goes up over the star. The prize comes on Monday.' : 'You are the guild’s master. On Sunday you fight for the star.' : out.won ? `You go on. Next: ${ROUNDS[next.round + 1]}.` : sun ? 'The guild keeps the place you brought it to. The prize comes on Monday.' : 'Another champion leads the guild on Sunday.'}</p>
    <div class="bs-act"><button class="btn primary big" data-home>Back to the guild</button></div></div>`); sfx(out.won ? 'win' : 'bad');
  m.querySelector('[data-home]')!.addEventListener('click', () => G.closeModal(m)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') G.closeModal(m); });
}
/** A fight of the guild, step for step as the server counted it. */
async function watch(k: Look, i: number) {
  const sunday = !!k.sun, r = await guildBout(sunday ? 'sun' : 'sat', i); if (refused(r)) return void G.toast(r.error, 'warn'); if (r.v !== RULES) return G.toast('This fight was fought by other rules, so it can not be shown. The cup keeps its result.', 'warn');
  const at = (w: string): Seat => sunday ? sunSeat(w) : w === 'us' ? -1 : k.view!.clans.findIndex(x => x.id === w), name = (w: string) => sunday ? sunName(k.star, at(w)) : k.satName(at(w));
  await battle5(r.A, { name: esc(name(r.b)), guild: '', m: 1, stake: 0, power: 0, list: r.B.map(e => ({ hid: e.hid!, def: { cls: e.cls, name: e.name }, power: e.power, guard: e.guard, mark: e.mark })) } as never, { giveUp: '', replay: { rnd: roll(r.seed), name: name(r.a), won: r.won === r.a }, over() {} });
}
