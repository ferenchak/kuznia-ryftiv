// v60: the clan's page in the arena, and its save (S.clan). The rules are clan60.ts, the strike and the cup are fought in arena59.ts.
//
// Design plan. One thing fills the top and changes with the week: Monday to Thursday the boss itself, huge on the arena's sand, over one
// long bar of health the whole clan wears down; Friday to Sunday the tree of the cup in its place. That is the page's one picture; under it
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
import { HEROES, POWERS, shortName, type HeroClass, type Tier } from './data';
import { isLegend } from './legends';
import { entries, squadPower } from './five59';
import { begin, step, type Entry } from './clash5';
import { battle5 } from './arena59';
import type { Squad } from './duels';
import { faceImg } from './avatars';
import { waxSeal } from './rivals';
import { winGlass, weekOf } from './season';
import { track } from './analytics';
import { sfx } from './sound';
import { closeBtn, esc, sheet } from './grid';
import { bossOf, bossSize, CLANS, CLAN_IDS, chiefWork, commanders, cup, CUP_DAY, CUP_INF, CUP_PAY, doneBy, giftWorth, leads, nextOf, RIFT_CAP, ROUNDS, settled, squadOf, STEPS60, STORES, STRIKES, STRIKE_DAYS, STRIKE_SECONDS, strikeInf, winnerOf, WORKS60, WORK_IDS, type ClanId, type Match, type Seat, type WorkId } from './clan60';
import './clan60.css';

export interface ClanState {
  id: ClanId; week: string; /** the squad's power and its usual strike: set on Monday, raised when the squad outgrows them */ pow: number; usual: number; /** the player's influence of the week, and damage counted in usual strikes */ inf: number; dmg: number;
  /** the day the next three belong to */ day: string; strikes: number; rift: number; gift: boolean; /** boss prizes taken, by percent */ got: number[]; /** the work the player chose as chief */ work?: WorkId;
  /** the seats of the cup, set on Friday, and the player's fights in it */ seats?: Seat[]; cup: string; /** a cup fight has begun and has no result yet */ open?: boolean;
  /** who won the last cup: -1 is the player */ chief?: Seat }
const DAY = 864e5, num = (n: number) => Math.round(n).toLocaleString('en'), box = () => G.S as typeof G.S & { clan?: ClanState };
const monday = (week: string) => { const [y, m, d] = week.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
/** Days since Monday. ?clanday=5.5 looks at another day of this week, only in a test page. */
const dayNow = (c: { week: string }) => { const t = location.search.includes('debug3d') ? Number(new URLSearchParams(location.search).get('clanday')) : 0; return t || Math.max(0, Math.min(7, (Date.now() - monday(c.week)) / DAY)); };
let fighting = false;

const BOSS_K = 4;
/** What this squad usually does to the boss, played out twenty times without a screen. */
function usualStrike(us: Entry[], pow: number) {
  let s = 7, sum = 0; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, power = bossPower(pow, us.length);
  for (let i = 0; i < 20; i++) { const f = begin(us, [{ cls: 'smith', name: '', power, guard: 0, boss: { max: 1e9, left: 1e9 } }], rnd, true, STRIKE_SECONDS); for (let k = 0; f.won < 0 && k < 900; k++) step(f, 0.1); sum += 1e9 - f.units[f.units.length - 1].hp; }
  return Math.max(1, Math.round(sum / 20));
}
const bossPower = (pow: number, n: number) => Math.round(pow / Math.max(1, n) * (n > 2 ? BOSS_K : 1 + n));
/** A squad that has grown far past Monday's meets a boss and rivals of its own size. */
function grow(c: ClanState) { const p = Math.round(squadPower() / 1.3); if (p > c.pow) { c.pow = p; c.usual = usualStrike(entries(), p); } }
const freshWeek = (c: ClanState, week: string) => { const us = entries(); Object.assign(c, { week, pow: squadPower(), usual: usualStrike(us, squadPower()), inf: 0, dmg: 0, got: [], cup: '', strikes: 0, rift: 0, gift: false }); delete c.seats; delete c.work; delete c.open; };

/** The clan as it stands now, or null before the player has joined one. Turns the week and the day. */
export function clan(): ClanState | null {
  const c = box().clan; if (!c || !CLANS[c.id]) return null;
  if (!c.usual) freshWeek(c, c.week || weekOf());
  if (c.open && !fighting) { delete c.open; c.cup += 'l'; G.save(); }
  const was = c.week;
  if (newDay(c, 'week', weekOf(), WEEK_AHEAD)) {
    const now = c.week; c.week = was; // the week that ended is settled as itself first
    const w = winnerOf(settled(c.id, was, c.seats ?? seatsAt(c, 7), c.cup)), owed = STEPS60.filter(s => ready(c, s.at, 7)); owed.forEach(s => pay(c, s));
    const before = new Date(monday(now)); before.setDate(before.getDate() - 7); const last = weekOf(before.getTime()); // away for longer: the last cup was played without the player
    c.chief = w ?? 0; if (last !== was) { const b = { id: c.id, week: last, inf: 0 } as ClanState; c.chief = winnerOf(settled(c.id, last, seatsAt(b, 7), '')) ?? 0; } else if (w === -1) track('clan_chief', { clan: c.id });
    if (owed.length) setTimeout(() => G.toast('Prizes from last week’s boss are in your stores.', 'ok'), 900);
    freshWeek(c, now); G.save();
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
const ready = (c: ClanState, at: number, day = dayNow(c)) => c.dmg > 0 && !c.got.includes(at) && worn(c, day) * 100 >= at - 1e-6;
const stores = (c: ClanState) => c.inf + eight(c).reduce((a, k) => a + k.inf, 0);
const chief = (c: ClanState): Seat => c.chief ?? 0;
const workOf = (c: ClanState): WorkId | undefined => chief(c) === -1 ? c.work : chiefWork(c.id, c.week);
/** Is this work of the clan running for the player now? */
export const workOn = (id: WorkId) => { const c = clan(); return !!c && workOf(c) === id && stores(c) >= STORES; };
function pay(c: ClanState, s: (typeof STEPS60)[number]) { const S = G.S; c.got.push(s.at); S.dust = (S.dust ?? 0) + (s.dust ?? 0); S.bkeys = (S.bkeys ?? 0) + (s.keys ?? 0); S.laurels = (S.laurels ?? 0) + (s.laurels ?? 0); if (s.glass) winGlass(s.glass); }
/** A run brings influence: half of its rooms, five for a guardian, three for a minute of Survival, up to the day's cap. */
export function clanRun(x: { rooms?: number; guardian?: boolean; minutes?: number }): number {
  const c = clan(); if (!c) return 0; const n = Math.min(RIFT_CAP(c.id) - c.rift, Math.round((x.rooms ?? 0) / 2 + (x.guardian ? 5 : 0) + 3 * (x.minutes ?? 0))); if (n <= 0) return 0;
  c.rift += n; c.inf += n; return n;
}
const nameOf = (c: ClanState, s: Seat) => s === -1 ? 'You' : CLANS[c.id].people[s];

/** The squad of a commander: a set of the clan and the week, as strong as they are, and as many as the player brings. */
function squadFor(c: ClanState, i: number, n: number): Squad {
  const k = commanders(c.id, c.week)[i], total = Math.round(c.pow * k.f), all = HEROES.filter(h => !isLegend(h.id)), l = squadOf(`${c.id}-${i}-five`, all, n, STURDY, leads(c.id, all)[i]);
  const list = l.map(({ h, w }) => ({ hid: h.id, def: h, sp: POWERS[h.id], tier: Math.min(3, h.rarity) as Tier, power: Math.max(8, Math.round(total * w)), guard: k.f > 1 ? 2 : 1 }));
  return { name: k.name, guild: CLANS[c.id].name, m: k.f, stake: 0, power: list.reduce((a, q) => a + q.power, 0), list };
}
const STURDY = (x: HeroClass) => ['warden', 'smith', 'medic', 'hacker', 'oracle', 'scout', 'hunter'].indexOf(x);
const faceOf = (c: ClanState, s: Seat) => { if (s === -1) return faceImg((G.top3()[0] ?? G.S.heroes[0])); const h = leads(c.id, HEROES.filter(x => !isLegend(x.id)))[s]; return faceImg({ hid: h.id, cls: h.cls }); };

// ---------- the page ----------
const seal = (id: ClanId, s: number) => waxSeal(CLANS[id].tint, CLANS[id].crest, s);
const NOTE = 'The game leads the other eight commanders for now, not other players.';
export function clanHTML(): string {
  const c = clan(); if (!c) return joinHTML(); const k = CLANS[c.id], day = dayNow(c), ch = chief(c);
  return `<div class="cl60" style="--wx:${k.tint}"><header class="cl-head">${seal(c.id, 64)}<div><h2>${k.name}</h2><p>${ch === -1 ? 'You are the chief this week.' : `${nameOf(c, ch)} is the chief this week.`}</p></div><button class="btn ghost sm" id="cl-how" aria-label="How it works"><span>How it works</span><b aria-hidden="true">?</b></button></header>
    ${day < STRIKE_DAYS ? bossHTML(c, day) : cupHTML(c, day)}
    <div class="cl-low">${day >= STRIKE_DAYS ? prizesHTML(c) : ''}${storesHTML(c)}${nineHTML(c)}</div><p class="ar-note">${NOTE}</p></div>`;
}
function joinHTML() {
  return `<div class="cl60 cl-join"><p class="cl-lead">A clan is nine commanders with their squads. Together you wear down a boss and fill the stores. That brings influence, which sets your seat in Friday’s cup, and the winner leads the clan.</p>
    <ul>${CLAN_IDS.map(id => { const k = CLANS[id]; return `<li style="--wx:${k.tint}">${seal(id, 76)}<div><h2>${k.name}</h2><p>${k.line}</p><p class="cl-trait">${k.trait}</p></div><button class="btn teal" data-join="${id}" aria-label="Join ${k.name}">Join</button></li>`; }).join('')}</ul><p class="ar-note">${NOTE}</p></div>`;
}
const stepName = (s: (typeof STEPS60)[number]) => [s.dust && `<i class="dust"></i>${s.dust}`, s.keys && `<img src="/img/v44/r-key.webp?v=1" alt="Keys" width="22" height="22">${s.keys}`, s.laurels && `<img src="/img/v55/laurel.webp?v=1" alt="Laurels" width="22" height="22">${s.laurels}`, s.glass && `<img src="/img/v44/r-minisol.webp?v=1" alt="Minisol" width="22" height="22">${s.glass}`].filter(Boolean).map(x => `<em>${x}</em>`).join('');
const stepsHTML = (c: ClanState) => `<ol class="cl-steps">${STEPS60.map(s => { const got = c.got.includes(s.at), on = ready(c, s.at); return `<li class="${got ? 'got' : on ? 'on' : worn(c) * 100 >= s.at ? 'due' : ''}">${on ? `<button class="btn teal sm" data-step="${s.at}" aria-label="Take the prize for ${s.at}%">${stepName(s)}</button>` : `<span>${stepName(s)}</span>`}<small>${got ? 'Taken' : `${s.at}%`}</small></li>`; }).join('')}</ol>`;
const barHTML = (c: ClanState) => { const w = worn(c), pc = Math.floor(w * 100); return `<div class="cl-bar" role="img" aria-label="${pc}% worn down"><i style="width:${w * 100}%"></i></div>`; };
function bossHTML(c: ClanState, day: number) {
  const b = bossOf(c.week), left = STRIKES - c.strikes, w = worn(c), dead = w >= 1, last = STRIKE_DAYS - Math.floor(day) - 1;
  return `<section class="cl-main" aria-label="The clan’s boss"><div class="cl-boss ${dead ? 'dead' : ''}"><img class="bg" src="/img/v59/field-wide.webp" alt=""><img class="b" src="/img/v57/guard-${b.pic}.webp?v=1" alt=""><h2>${b.name}</h2><b class="pc">${Math.floor(w * 100)}%<small>worn down</small></b></div>
    ${barHTML(c)}
    ${dead ? '' : `<button class="btn primary big" id="cl-strike" ${left ? '' : 'disabled'}>${left ? 'Strike with your squad' : 'New strikes at midnight'}<small>${left ? `${left} of ${STRIKES} left today` : last ? `${last} more ${last === 1 ? 'day' : 'days'} before the cup` : 'The cup opens on Friday'}</small></button>`}
    ${c.dmg ? '' : `<p class="cl-line">${dead ? 'It fell before your first strike, so its prizes went to the others.' : 'Strike once to claim the prizes already reached.'}</p>`}${stepsHTML(c)}<p class="cl-line">${dead ? 'It has fallen. The cup opens on Friday.' : b.line}</p></section>`;
}
const prizesHTML = (c: ClanState) => STEPS60.some(s => ready(c, s.at)) ? `<section class="cl-box"><h3>${bossOf(c.week).name}, ${Math.floor(worn(c) * 100)}% worn down</h3>${stepsHTML(c)}</section>` : '';
function cupHTML(c: ClanState, day: number) {
  const m = cup(c.id, c.week, c.seats!, c.cup), low0 = m[0], next = nextOf(m), won = winnerOf(m), out = c.cup.includes('l'), foe = next ? (next.a === -1 ? next.b : next.a) : null, last = day >= 6;
  const both = `<li class="me @@"><i>${faceOf(c, low0.a)}</i><i>${faceOf(c, low0.b!)}</i><b>${low0.a === -1 || low0.b === -1 ? `You or ${esc(shortName(nameOf(c, low0.a === -1 ? low0.b! : low0.a)))}` : `${esc(shortName(nameOf(c, low0.a)))} or ${esc(shortName(nameOf(c, low0.b!)))}`}</b></li>`;
  const cell = (s: Seat | null, lost: boolean, cls = '') => low0.won === null && cls.startsWith('1') && (s === null || s === -9) ? both.replace('me @@', `${low0.a === -1 || low0.b === -1 ? 'me' : ''} two ${cls.slice(1)}`) : `<li class="${cls} ${s === -1 ? 'me' : ''} ${lost ? 'lost' : ''}">${s === null || s === -9 ? '<i class="q"></i><b class="tn-name">Not known yet</b>' : `<i>${faceOf(c, s)}</i><b>${esc(shortName(nameOf(c, s)))}</b>`}</li>`;
  const col = (r: number) => m.filter(x => x.round === r).flatMap(x => [cell(x.a, x.won !== null && x.won !== x.a, `${r === 1 ? 1 : ''} ${x.won === x.a ? 'up' : ''}`), cell(x.b, x.won !== null && x.won !== x.b, `${r === 1 ? 1 : ''} z ${x.won === x.b ? 'up' : ''}`)]).join(''), low = low0;
  return `<section class="cl-main" aria-label="The clan’s cup"><div class="cl-cup"><h2>The clan’s cup</h2><p class="cl-low1">${won === -1 ? 'You lead the clan from Monday, and you choose what the stores pay for.' : won !== null ? `${nameOf(c, won)} leads the clan from Monday.${out ? ' Your influence counts again on Monday.' : ''}` : foe !== null ? `${next!.round ? `${ROUNDS[next!.round]} against ${nameOf(c, foe)}.` : `Beat ${nameOf(c, foe)} to enter the cup.`} Power ${num(squadFor(c, foe, entries().length).power)}, yours ${num(squadPower())}.` : ''}</p>${foe !== null ? `<button class="btn primary big" id="cl-fight">Fight ${esc(nameOf(c, foe))}<small>${last ? 'The cup ends tonight' : 'Leaving the fight counts as a loss'}</small></button>` : ''}
      ${low.won === null ? '' : `<p class="cl-low1">${low.won === -1 ? 'You took the eighth seat.' : `${nameOf(c, low.won)} took the eighth seat.`}</p>`}
      <div class="cl-heads" aria-hidden="true"><span>${ROUNDS[1]}</span><span>${ROUNDS[2]}</span><span>${ROUNDS[3]}</span><span>Chief</span></div><div class="cl-tree"><ol class="r1" aria-label="${ROUNDS[1]}">${col(1)}</ol><ol class="r2" aria-label="${ROUNDS[2]}">${col(2)}</ol><ol class="r3" aria-label="${ROUNDS[3]}">${col(3)}</ol><ol class="r4" aria-label="Chief">${cell(won, false, 'win')}</ol></div></div></section>`;
}
function storesHTML(c: ClanState) {
  const have = stores(c), full = have >= STORES, w = workOf(c), mine = chief(c) === -1, g = giftCost();
  return `<section class="cl-box"><h3>Stores</h3><div class="cl-bar gold" role="img" aria-label="${num(Math.min(have, STORES))} of ${num(STORES)}"><i style="width:${Math.min(100, have / STORES * 100)}%"></i></div>
    <p>${w ? `<b>${WORKS60[w].name}.</b> ${WORKS60[w].text} ${full ? 'It runs until Sunday night.' : `It starts when the stores hold ${num(STORES)}; they hold ${num(have)}.`}` : 'You are the chief: choose what the stores pay for this week.'}</p>
    <div class="cl-two">${c.gift ? '<span class="ar-out">You gave today</span>' : `<button class="btn" id="cl-gift" ${G.S.gold < g ? 'disabled' : ''}>Give <i class="coin"></i>${num(g)}<small>+${giftWorth(c.id)} influence</small></button>`}${mine && (!full || !w) ? `<button class="btn ${w ? 'ghost' : 'teal'}" id="cl-work">${w ? 'Change the work' : 'Choose the work'}</button>` : ''}</div></section>`;
}
const giftCost = () => 50 + 10 * Math.min(45, G.level());
function nineHTML(c: ClanState) {
  const l = [{ i: -1, inf: c.inf }, ...eight(c)].sort((a, b) => b.inf - a.inf || a.i - b.i), cupOn = dayNow(c) >= CUP_DAY;
  return `<section class="cl-box"><h3>Influence this week</h3><p>${cupOn ? 'The seats of the cup were set on Friday morning.' : 'On Friday it sets the seats of the cup. The first seven skip the first round.'}</p>
    <ol class="cl-nine">${l.map((x, n) => `<li class="${x.i === -1 ? 'me' : ''}"><em>${n + 1}</em><i>${faceOf(c, x.i)}</i><b>${esc(nameOf(c, x.i))}${x.i === chief(c) ? '<small>Chief</small>' : ''}</b><span>${num(x.inf)}</span></li>`).join('')}</ol></section>`;
}
function howSheet(c: ClanState) {
  sheet('clhow', () => `${closeBtn()}<div class="sh16-body cl-how"><h2>A week in the clan</h2><dl>
    <dt>Monday to Thursday</dt><dd>Strike the boss three times a day. Every strike brings influence, a hard one brings more.</dd>
    <dt>Friday to Sunday</dt><dd>The cup of nine, squads of five. One loss and you are out. The winner is chief for a week and chooses what the stores pay for.</dd>
    <dt>Every day</dt><dd>Rifts bring up to ${RIFT_CAP(c.id)} influence, a gift to the stores brings ${giftWorth(c.id)}, a win in the cup ${CUP_INF}.</dd>
    <dt>${CLANS[c.id].name}</dt><dd>${CLANS[c.id].trait}</dd></dl>
    ${c.inf || c.strikes || dayNow(c) >= 1 ? '<p class="ar-note">You can change clans on a Monday, before your first influence of the week.</p>' : '<button class="btn ghost" data-leave>Leave this clan</button>'}</div>`, m => {
    const b = m.querySelector<HTMLButtonElement>('[data-leave]'); if (b) b.onclick = () => { delete box().clan; G.save(); sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.render(); }; });
}
function workSheet(c: ClanState) {
  const { close } = sheet('clwork', () => `${closeBtn()}<div class="sh16-body ar-pick"><h2>What the stores pay for</h2><p class="sh16-line">It helps all nine until Sunday night, once the stores are full.</p><ul>${WORK_IDS.map(id => `<li><div><b>${WORKS60[id].name}</b><small>${WORKS60[id].text}</small></div><button class="btn sm" data-work="${id}" aria-label="Choose ${WORKS60[id].name}">${c.work === id ? 'Chosen' : 'Choose'}</button></li>`).join('')}</ul></div>`, m =>
    m.querySelectorAll<HTMLButtonElement>('[data-work]').forEach(b => b.onclick = () => { c.work = b.dataset.work as WorkId; G.save(); sfx('good'); track('clan_work', { work: c.work }); close(); G.render(); }));
}

// ---------- hands ----------
export function bindClan(app: HTMLElement) {
  const root = app.querySelector<HTMLElement>('.cl60'); if (!root) return; const on = (s: string, f: () => void) => { const b = root.querySelector<HTMLButtonElement>(s); if (b) b.onclick = f; };
  root.querySelectorAll<HTMLButtonElement>('[data-join]').forEach(b => b.onclick = () => { const id = b.dataset.join as ClanId, week = weekOf(), c = { id, day: '' } as ClanState; freshWeek(c, week); box().clan = c; clan(); G.save(); sfx('good'); track('clan_joined', { clan: id }); G.render(); scrollTo({ top: 0 }); });
  const c = clan(); if (!c) return;
  on('#cl-how', () => { sfx('tap'); howSheet(c); }); on('#cl-work', () => { sfx('tap'); workSheet(c); });
  on('#cl-gift', () => { clan(); const g = giftCost(); if (c.gift || G.S.gold < g) return; G.S.gold -= g; c.gift = true; c.inf += giftWorth(c.id); G.save(); sfx('coin'); track('clan_gift', { gold: g }); G.toast(`The stores thank you: +${giftWorth(c.id)} influence.`, 'ok'); G.render(); });
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b => b.onclick = () => { const s = STEPS60.find(x => x.at === +b.dataset.step!); if (!s || !ready(c, s.at)) return; pay(c, s); G.save(); sfx('good'); track('clan_prize', { at: s.at }); G.render(); });
  on('#cl-strike', () => { if (!fighting) void strike(c); }); on('#cl-fight', () => { if (!fighting) void cupFight(c); });
}
async function strike(c: ClanState) {
  clan(); if (c.strikes >= STRIKES || dayNow(c) >= STRIKE_DAYS || worn(c) >= 1) return G.render(); const us = entries(), b = bossOf(c.week), max = Math.round(bossSize(c.id, c.week) * c.usual), left = Math.max(1, Math.round(max * (1 - worn(c)))), week = c.week;
  const base = strikeInf(c.id, 0, 1); c.strikes++; c.inf += base; G.save(); fighting = true; let inf = base, dealt = 0, k = workOn('drums') ? 1.1 : 1; const before = worn(c); // the strike is spent as it begins
  await battle5(us, { name: b.name, pic: b.pic, power: bossPower(c.pow, us.length), max, left, limit: STRIKE_SECONDS }, { giveUp: 'The strike is spent, and what your squad has done so far counts.',
    over: (won, _l, d) => { fighting = false; dealt = Math.round(d * k); if (c.week !== week) return; inf = strikeInf(c.id, dealt, c.usual); c.inf += inf - base; const missing = bossSize(c.id, week) * (1 - worn(c)); c.dmg += won ? missing + 1e-6 : Math.min(2, dealt / c.usual); G.save(); } });
  track('clan_strike', { share: +(dealt / c.usual).toFixed(2), day: Math.floor(dayNow(c)) }); G.render();
  const after = worn(c), news = STEPS60.filter(s => ready(c, s.at)), left3 = STRIKES - c.strikes;
  const m = G.modal(`<div class="panel holdres ar-res cl-res won"><h2 class="best">${after >= 1 ? `${b.name} has fallen` : 'The strike landed'}</h2><p class="ar-got"><b>${num(dealt)}</b><span>damage</span></p>
    <div class="cl-bar" role="img" aria-label="${Math.floor(after * 100)}% worn down"><u style="width:${before * 100}%"></u><i class="grow" style="width:${after * 100}%;--from:${after ? before / after : 0}"></i></div><p class="ar-line">${Math.floor(after * 100)}% worn down. You brought ${inf} influence${k > 1 ? ', and the war drums helped' : ''}.</p>
    ${news.length ? '<p class="ar-line">A prize waits on the clan page.</p>' : ''}<div class="bs-act">${left3 && after < 1 ? '<button class="btn primary big" data-more>Strike again</button>' : ''}<button class="btn ${left3 && after < 1 ? '' : 'primary big'}" data-home>Back to the clan</button></div></div>`);
  sfx('good'); const go = (more: boolean) => { G.closeModal(m); if (more) setTimeout(() => void strike(clan()!), 260); };
  m.querySelector('[data-more]')?.addEventListener('click', () => go(true)); m.querySelector('[data-home]')!.addEventListener('click', () => go(false)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') go(false); });
}
async function cupFight(c: ClanState) {
  clan(); if (!c.seats) return G.render();
  const next = nextOf(cup(c.id, c.week, c.seats!, c.cup)) as Match | undefined; if (!next) return; const foe = next.a === -1 ? next.b : next.a, us = entries(), them = squadFor(c, foe, us.length); let laurels = 0;
  c.open = true; G.save(); fighting = true; // leaving the page now counts as a loss
  const out = await battle5(us, them, { giveUp: 'Giving up ends your cup this week.', over: won => { fighting = false; delete c.open; c.cup += won ? 'w' : 'l'; if (won) { laurels = CUP_PAY[next.round]; G.S.laurels = (G.S.laurels ?? 0) + laurels; c.inf += CUP_INF; } G.save(); } });
  track('clan_cup', { round: next.round, won: out.won }); G.render(); const chiefNow = out.won && next.round === 3;
  const m = G.modal(`<div class="panel holdres ar-res cl-res ${out.won ? 'won' : 'lost'}"><h2 class="${out.won ? 'best' : ''}">${chiefNow ? 'The cup is yours' : out.won ? `${esc(shortName(them.name))} is out` : 'Your cup ends here'}</h2>
    ${out.won ? `<p class="ar-got"><img class="lau" src="/img/v55/laurel.webp?v=1" alt="" width="44" height="44"><b>+${laurels}</b><span>Laurels</span></p>` : ''}<p class="ar-line">${chiefNow ? 'From Monday you are the chief, and you choose what the stores pay for.' : out.won ? `You go on. Next: ${ROUNDS[next.round + 1]}.` : `${esc(them.name)} goes on. A new cup starts next Friday.`}</p>
    <div class="bs-act"><button class="btn primary big" data-home>Back to the clan</button></div></div>`); sfx(out.won ? 'win' : 'bad');
  m.querySelector('[data-home]')!.addEventListener('click', () => G.closeModal(m)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') G.closeModal(m); });
}
