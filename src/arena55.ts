// v55: the arena, a place of its own in the bottom bar (owner of this file: arena).
//
// Design plan. One picture is the place: a broken hall under the ringed planet, with a sand ring in the light. The thing to remember is
// v59: the two squads who face each other across that ring, five and five, each with a picture and a power, under five medals. A medal is a fight of today: warm
// bronze while it is yours to use, black iron once spent, laurel green when it was won. Everything else stays quiet.
// Palette: night #0b0d14, bone #f3e6c8, old gold #d9ae5b, laurel #b7d06a, your side #3fe6ff, the rival #ff4f7d.
// Type: Almendra for the name of the place, Exo 2 for the rest. Motion: one medal turns over after a fight, nothing else.
//   phone                          wide
//   Arena            142 Laurels   Arena  [Fights|Shop]        142 Laurels
//   [Fights|Shop]     Sworn blade          o o o o o
//        o o o o o                 The Iron Oath  640   [][][][][]
//   The Iron Oath           640    Your squad     622   [][][][][]
//   [ ][ ][ ][ ][ ]                [ squad ][ squad ][ squad ]
//   [ ][ ][ ][ ][ ]                         [ Fight ]
//   Your squad              622
//   [squad][squad][squad]
//   [ Fight ]
// Money rules live in one table here: what a fight pays, what the shop asks and how often.
import { roleMark, roleOf, rowText } from './roles60';
import { newDay, WEEK_AHEAD } from './state';
import { G, type CHero } from './ctx';
import { CLASSES, HEROES, shortName, TIER, TIER_COLOR } from './data';
import { giveShards, shardFits, SHARD_PIC } from './keys62';
import { duelEnds, duelState, fighting, lossOf, RANK_PAY, RANKS, rankOf, duelBegins, reroll, rivalArm, rivals, type Rival, type Squad } from './duels';
import { five, ring, ringPower } from './five59';
import { battle5, name5, type Deed } from './arena59';
import { arenaText } from './powers5';
import type { Entry } from './clash5';
import { castHTML } from './cast';
import { track } from './analytics';
import { sfx } from './sound';
import { faceImg } from './avatars';
import { note } from './chronicle';
import { roomBg, roomPicture } from './rooms47';
import { toSquad } from './heroes-grid';
import { weekOf } from './season';
import { closeBtn, esc, segHTML, sheet } from './grid';
import './arena55.css';

export interface ArenaState { day: string; /** counted fights of the day, their wins, and how each went */ fights: number; wins: number; log: string;
  /** the shop's week, and what was bought in it */ week: string; keys: number; gear: number;
  /** looks that are owned: f1 f2 f3 (frames), look, title */ own: string[]; /** the frame that is on, 0 for none */ frame: number; look: boolean; /** the hero who wears the title */ title: string }
export interface ArenaDeps { /** ways to more power, after a loss */ stronger(): void; /** a counted win */ won(paid: boolean): void }

// ---------- the numbers ----------
export const FIGHTS = 5, LOSS_PAY = 3, BONUS_WINS = 3, BONUS_PAY = 10, SEAL_MAX = 10;
export const winPay = (m: number) => m < 1 ? 10 : m > 1 ? 25 : 15;
export const sealCost = (has: number) => 100 + 50 * has;
const PRICE = { key: 60, gear: 120, f1: 300, f2: 600, f3: 1200, look: 900, title: 1500 } as const, WEEK = { keys: 2, gear: 1 };
type Good = keyof typeof PRICE;
const FRAMES = ['', 'Bronze laurel frame', 'Rift steel frame', 'Golden orbit frame'];

const int = (x: unknown, max = 1e9) => { const n = Math.floor(Number(x)); return n > 0 ? Math.min(n, max) : 0; };
let cleaned = false;
/** Today's arena. A save without it starts with five fights and no Laurels; damaged numbers become plain ones. */
export function arenaState(): ArenaState {
  const S = G.S, a = (S.ar ??= {} as ArenaState);
  if (!cleaned) { cleaned = true; S.laurels = int(S.laurels); const seals = S.seals && typeof S.seals === 'object' ? S.seals : {}; S.seals = Object.fromEntries(Object.entries(seals).map(([k, n]) => [k, int(n, SEAL_MAX)]).filter(([, n]) => n)) as Record<string, number>;
    a.day ??= ''; a.fights = int(a.fights, FIGHTS); a.wins = int(a.wins, FIGHTS); a.log = String(a.log ?? '').replace(/[^wl]/g, '').slice(0, FIGHTS); a.week ??= ''; a.keys = int(a.keys); a.gear = int(a.gear); a.own = Array.isArray(a.own) ? a.own.filter(k => k in PRICE) : []; a.frame = a.own.includes(`f${a.frame}`) ? a.frame : 0; a.look = !!a.look && a.own.includes('look'); a.title = a.own.includes('title') ? String(a.title ?? '') : ''; }
  if (newDay(a, 'day')) { a.fights = a.wins = 0; a.log = ''; }
  if (newDay(a, 'week', weekOf(), WEEK_AHEAD)) a.keys = a.gear = 0;
  return a;
}
/** The next fight is one of the five that count. */
export const counts = () => arenaState().fights < FIGHTS;
/** Power a hero has from arena seals. Read before the first screen, so it only looks. */
export const sealPower = (id: string) => int(G.S?.seals?.[id], SEAL_MAX);
export const lookOn = () => !!G.S?.ar?.look && !!G.S.ar.own?.includes('look');
export const frameOn = () => { const a = G.S?.ar; return a?.frame && a.own?.includes(`f${a.frame}`) ? a.frame : 0; };

const laurel = (s = 22) => `<img class="lau" src="/img/v55/laurel.webp?v=1" alt="" width="${s}" height="${s}">`;
const num = (n: number) => n.toLocaleString('en');
const medals = (a: ArenaState, turn = -1) => `<ul class="ar-medals" aria-hidden="true">${Array.from({ length: FIGHTS }, (_, i) => { const k = i < a.fights ? a.log[i] === 'w' ? 'won' : 'spent' : 'lit'; return `<li class="${k}${i === turn ? ' turn' : ''}"><img src="/img/v55/medal-${k}.webp?v=1" alt="" width="52" height="52"></li>`; }).join('')}</ul>`;
const payText = (i: number) => { const p = RANK_PAY[i]; return [p.gold && `<i class="coin"></i>${p.gold}`, p.dust && `<i class="dust"></i>${p.dust}`, p.keys && `<img src="${SHARD_PIC}" alt="Key shards">${p.keys}`].filter(Boolean).join(' '); };

// ---------- the place ----------
let view: 'fights' | 'shop' = 'fights', sel = 1;
export function arenaView(): string {
  const a = arenaState(), d = duelState(), rk = rankOf(d.renown), n = G.S.laurels ?? 0;
  return `<div class="ar55 ${view}">${view === 'fights' ? '' : roomBg('arena')}
    <header class="ar-head"><h1>Arena</h1>${segHTML('ar', [['fights', 'Fights'], ['shop', 'Shop']], view, 'Fights or shop')}
      <button class="ar-rank" id="ar-rank" aria-haspopup="dialog" aria-label="Your rank: ${rk.name}. See all ranks"><b>${rk.name}</b><span>${rk.to ? `${d.renown} of ${rk.to} renown` : `${d.renown} renown`}</span></button>
      <p class="ar-lau">${laurel(30)}<b>${num(n)}</b> <span>${n === 1 ? 'Laurel' : 'Laurels'}</span></p></header>
    ${view === 'shop' ? shopHTML(a) : fightsHTML(a)}</div>`;
}
/** v80: your own hero of the same name, when a rival leads one too. */
const twin = (q: Rival) => five().filter(h => h.hid === q.hid);
const armLine = (q: Rival) => { const own = twin(q), mine = own.map(h => G.S.items.find(i => Object.values(h.gear ?? {}).includes(i.id) && i.slot === 'weapon')?.name); return `Carries ${rivalArm(q, mine)}.${own.length ? ` Your ${shortName(q.def.name)} is another one.` : ''}`; };
/** One hero of a squad: the picture on the ground of their rarity, the power under it. */
const cardHTML = (h: { cls: CHero['cls']; hid?: string; born?: CHero['born']; id?: string }, name: string, tier: number, pw: number, act: string, label: string, rec = false, twin = false) => `<li${rec ? ' class="rec64"' : ''}><button class="ar-c bg59 t${tier}" ${act} style="--tc:${TIER_COLOR[tier]}" aria-label="${label}">${castHTML(h as CHero, 'small', 'ar-cp')}${twin ? '<i class="ar-tw">Rival’s</i>' : ''}<span>${roleMark(h.cls)}<b>${esc(name)}</b><em>${num(pw)}</em></span></button></li>`;
function fightsHTML(a: ArenaState) {
  const us = ring(), mine = five(), left = FIGHTS - a.fights, few = us.length - mine.length;
  const list = rivals(us), r = list[sel] ?? list[1], total = ringPower();
  return `<div class="ar-pic" aria-hidden="true">${roomPicture('arena')}</div>
  <div class="ar-day">${medals(a)}<p>${left ? `${left} ${left === 1 ? 'fight' : 'fights'} left today` : 'New fights at midnight'}</p></div>
  <div class="ar-vs">
    <section class="foe" aria-label="${r.name}, power ${num(r.power)}"><h2><span>${r.name}</span><b>${num(r.power)}</b></h2><ul>${r.list.map((q, i) => cardHTML({ cls: q.def.cls, hid: q.hid }, shortName(q.def.name), q.tier, q.power, `data-foe="${i}"`, `${esc(q.def.name)}, ${TIER[q.tier]} ${CLASSES[q.def.cls].name}, ${roleOf(q.def.cls).name.toLowerCase()}, power ${num(q.power)}${twin(q).length ? `. Your ${shortName(q.def.name)} is another one` : ''}`, false, twin(q).length > 0)).join('')}</ul></section>
    <span class="ar-scale" aria-hidden="true" style="--me:${Math.round(100 * total ** 3 / Math.max(1, total ** 3 + r.power ** 3))}%"><i></i></span>
    <section class="me" aria-label="Your squad, power ${num(total)}"><ul>${us.map((e, i) => { const h = e.hid ? mine.find(x => x.hid === e.hid && x.name === e.name && G.heroPower(x) === e.power) : undefined; return h ? cardHTML(h, shortName(h.name), h.rarity, e.power, `data-mine="${esc(h.id)}"`, `${esc(h.name)}, ${TIER[h.rarity]} ${CLASSES[h.cls].name}, ${roleOf(h.cls).name.toLowerCase()}, power ${num(e.power)}`) : cardHTML(e, e.name, 0, e.power, `data-rec="${i}"`, `${e.name}, a recruit, ${roleOf(e.cls).name.toLowerCase()}, power ${num(e.power)}`, true); }).join('')}</ul><h2><span>Your squad</span><b>${num(total)}</b></h2></section></div>
  <div class="ar-side">
    <div class="ar-list" role="group" aria-label="Choose a rival squad">${list.map((q, i) => `<button class="ar-r" id="ar-r${i}" aria-pressed="${q === r}" data-r="${i}" aria-label="${['Easier', 'Even', 'Harder'][i]}: ${q.name}, power ${num(q.power)}${left ? `, a win pays ${winPay(q.m)} Laurels` : ''}"><b>${['Easier', 'Even', 'Harder'][i]}</b><small>${num(q.power)}</small>${left ? `<em>${laurel(20)}${winPay(q.m)}</em>` : ''}</button>`).join('')}</div>
    <button class="btn primary big ar-go" id="ar-go">${left ? `Fight<small>${laurel(18)}${winPay(r.m)} for a win</small>` : 'Friendly fight'}</button>
    ${few ? `<p class="ar-pay">${few === 1 ? 'A recruit holds one place.' : `Recruits hold ${few} places.`}</p>` : ''}
    <div class="ar-foot"><button class="btn ghost sm" id="ar-squad">Change your squad</button><button class="btn ghost sm" id="ar-new">New rivals</button></div>
    <p class="ar-note">The game leads the rivals for now.</p>
  </div>`;
}
/** Someone in the ring, seen closer: their role, and what their power does in this fight. */
function fighterSheet(q: { cls: CHero['cls']; hid?: string; mark?: number; name: string; tier: number; power: number; at: number; line: string }) {
  sheet('arfoe', () => `${closeBtn()}<div class="sh16-body ar-foe${q.hid ? '' : ' rec64'}" style="--tc:${TIER_COLOR[q.tier]}"><div class="ar-big bg59 t${q.tier}">${castHTML({ cls: q.cls, hid: q.hid } as CHero, 'big', '')}</div>
    <h2>${esc(q.name)}</h2><p class="sh16-line">${q.line}</p>
    <p class="sq-row">${roleMark(q.cls)}<span><b>${roleOf(q.cls).name}.</b> ${rowText(q.cls, q.at)}</span></p>
    <p><b>${name5(q)}.</b> ${arenaText(q.cls, q.hid, q.mark)}</p></div>`, () => {});
}
async function fight(r: Squad, dep: ArenaDeps) {
  const us: Entry[] = ring(); if (!us.length) return; const paid = counts(); track('duel_started', { heroes: us.length, m: r.m, paid }); duelBegins(r, paid, arenaState());
  let sum: Outcome | null = null; // booked at the last blow, so closing the page during the end of the picture changes nothing
  const out = await battle5(us, r, { giveUp: giveUpText(r.m), over: (won, left) => { sum = outcome(r, won, left); if (won) dep.won(paid); } });
  track('duel_finished', { won: out.won, rival: r.name, seconds: out.seconds, counted: sum!.paid }); fightResult(out.won, sum!, dep, out.left, out.deeds, us);
}

// ---------- the shop ----------
const need = (cost: number) => Math.max(0, cost - (G.S.laurels ?? 0));
const priceBtn = (act: string, cost: number, what: string) => { const n = need(cost); return `<button class="ar-buy ${n ? 'far' : ''}" data-act="${act}" aria-label="${what}, ${num(cost)} Laurels${n ? `. You need ${num(n)} more` : ''}">${laurel(22)}<b>${num(cost)}</b></button>${n ? `<small class="ar-more" aria-hidden="true">${num(n)} more to go</small>` : ''}`; };
const row = (pic: string, name: string, text: string, side: string, cls = '') => `<li class="ar-item ${cls}"><img src="${pic}" alt="" width="76" height="76" loading="lazy"><div><b>${name}</b><p>${text}</p></div><div class="ar-act">${side}</div></li>`;
const wear = (act: string, on: boolean, what: string) => `<button class="btn sm" data-act="${act}" aria-pressed="${on}" aria-label="${on ? `Take off the ${what}` : `Put on the ${what}`}">${on ? 'Take off' : 'Put on'}</button>`;
function shopHTML(a: ArenaState) {
  const S = G.S, own = (k: string) => a.own.includes(k), holder = S.heroes.find(h => h.id === a.title), kl = WEEK.keys - a.keys, gl = WEEK.gear - a.gear, next = '<span class="ar-out">Back on Monday</span>';
  return `<div class="ar-shop"><p class="ar-lead">Win Laurels in the arena, spend them here.</p>
    <section><h2>Every week</h2><ul>
      ${row(SHARD_PIC, 'Key shard', kl > 0 && !shardFits() ? 'Your base has no room for another shard this week.' : kl > 0 ? `Ten make a key to a Hero chest. ${kl} of ${WEEK.keys} left this week.` : 'You took both of this week.', kl > 0 && shardFits() ? priceBtn('key', PRICE.key, 'Buy a key shard') : next)}
      ${row('/img/v44/chest-gear-s.webp?v=1', 'Gear chest', gl > 0 ? 'Two pieces of gear and a relic. One a week.' : 'You took the one of this week.', gl > 0 ? priceBtn('gear', PRICE.gear, 'Buy a gear chest') : next)}</ul></section>
    <section><h2>For one hero</h2><ul>
      ${row('/img/v55/seal.webp?v=1', 'Arena seal', `+1 power for good, up to ${SEAL_MAX} for one hero. Each costs 50 more.`, `<button class="btn sm" data-act="seal">Choose a hero</button>`)}
      ${row('/img/v55/crown.webp?v=1', 'Laurel-bearer', own('title') ? (holder ? `${esc(shortName(holder.name))} wears this title.` : 'The title is yours. Give it to a hero.') : 'A title on one hero’s card. You can pass it on.', own('title') ? '<button class="btn sm" data-act="title">Choose a hero</button>' : priceBtn('title', PRICE.title, 'Buy the title Laurel-bearer'))}</ul></section>
    <section><h2>For others to see</h2><ul>
      ${[1, 2, 3].map(i => row(`/img/v55/frame-${i}.webp?v=1`, FRAMES[i], own(`f${i}`) ? (a.frame === i ? 'On the plates of all your heroes.' : 'Yours, and not in use.') : 'For the plate you share.', own(`f${i}`) ? wear(`on-f${i}`, a.frame === i, FRAMES[i].toLowerCase()) : priceBtn(`see-f${i}`, PRICE[`f${i}` as Good], `See the ${FRAMES[i].toLowerCase()}`), 'tall')).join('')}
      ${row('/img/v55/sword.webp?v=1', 'Laurel steel', own('look') ? (a.look ? 'Your heroes carry it now.' : 'Yours, and not in use.') : 'Green-gold weapons for all your heroes. Only the look changes.', own('look') ? wear('on-look', a.look, 'laurel steel') : priceBtn('see-look', PRICE.look, 'See laurel steel'), 'tall')}</ul></section></div>`;
}
/** Takes the Laurels for a thing and hands it over. */
function buy(k: Good): boolean {
  const S = G.S, a = arenaState(), cost = PRICE[k], n = need(cost);
  if (k === 'key' ? a.keys >= WEEK.keys || !shardFits() : k === 'gear' ? a.gear >= WEEK.gear : a.own.includes(k)) return false;
  if (n) { sfx('tap'); G.toast(n === 1 ? 'You need 1 more Laurel. Fights in the arena bring them.' : `You need ${num(n)} more Laurels. Fights in the arena bring them.`, 'warn'); return false; }
  S.laurels = (S.laurels ?? 0) - cost;
  if (k === 'key') { a.keys++; giveShards(1); G.toast('One key shard bought.', 'ok'); }
  else if (k === 'gear') { a.gear++; S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; G.toast('The gear chest is in your Inventory.', 'ok'); }
  else { a.own.push(k); if (k === 'look') a.look = true; else if (k !== 'title') a.frame = +k[1]; }
  G.save(); sfx('coin'); track('arena_bought', { what: k, cost }); return true;
}
function sealSheet() {
  let done = '';
  sheet('arseal', () => { const S = G.S, l = S.heroes.filter(h => !h.hire).sort((x, y) => G.heroPower(y) - G.heroPower(x));
    return `${closeBtn()}<div class="sh16-body ar-pick"><h2>Arena seal</h2><p class="sh16-line">Each seal adds one power to the hero for good and stays with that hero. You have ${num(S.laurels ?? 0)} ${S.laurels === 1 ? 'Laurel' : 'Laurels'}.</p><p class="sr" role="status">${done}</p>
    <ul>${l.map(h => { const n = sealPower(h.id); return `<li style="--tc:${TIER_COLOR[h.rarity]}"><span class="ar-face">${faceImg(h)}</span><div><b>${esc(shortName(h.name))}</b><small>Power ${num(G.heroPower(h))}</small><span class="ar-pips" role="img" aria-label="${n} of ${SEAL_MAX} seals">${Array.from({ length: SEAL_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div>${n >= SEAL_MAX ? '<span class="ar-out">All ten</span>' : priceBtn(`seal-${esc(h.id)}`, sealCost(n), `A seal for ${esc(shortName(h.name))}`)}</li>`; }).join('')}</ul></div>`; }, m =>
    m.querySelectorAll<HTMLButtonElement>('[data-act^="seal-"]').forEach(b => b.onclick = () => {
      const S = G.S, id = b.dataset.act!.slice(5), h = S.heroes.find(x => x.id === id), has = sealPower(id), c = sealCost(has); if (!h || h.hire || has >= SEAL_MAX) return;
      if (need(c)) { sfx('tap'); G.toast(`You need ${num(need(c))} more Laurels for this seal.`, 'warn'); return; }
      S.laurels = (S.laurels ?? 0) - c; (S.seals ??= {})[id] = has + 1; done = `${shortName(h.name)} has power ${num(G.heroPower(h))} now.`; G.save(); sfx('good'); track('arena_bought', { what: 'seal', cost: c }); G.render(); }));
}
function titleSheet() {
  const { close } = sheet('artitle', () => { const S = G.S, a = arenaState(), l = S.heroes.filter(h => !h.hire).sort((x, y) => G.heroPower(y) - G.heroPower(x));
    return `${closeBtn()}<div class="sh16-body ar-pick"><h2>Laurel-bearer</h2><p class="sh16-line">One hero at a time wears this title. Passing it on is free.</p>
    <ul>${l.map(h => `<li style="--tc:${TIER_COLOR[h.rarity]}"><span class="ar-face">${faceImg(h)}</span><div><b>${esc(shortName(h.name))}</b><small>Power ${num(G.heroPower(h))}</small></div>${h.id === a.title ? '<span class="ar-out">Wears it</span>' : `<button class="btn sm" data-act="give-${esc(h.id)}" aria-label="Give the title to ${esc(shortName(h.name))}">Give</button>`}</li>`).join('')}</ul></div>`; }, m =>
    m.querySelectorAll<HTMLButtonElement>('[data-act^="give-"]').forEach(b => b.onclick = () => { const id = b.dataset.act!.slice(5), h = G.S.heroes.find(x => x.id === id); if (!h || h.hire) return; arenaState().title = id; G.save(); sfx('good'); close(); G.toast(`${shortName(h.name)} is the Laurel-bearer now.`, 'ok'); G.render(); }));
}
/** A look is seen on the player's own hero before it is paid for. */
function lookSheet(k: 'f1' | 'f2' | 'f3' | 'look') {
  const h = G.top3()[0] ?? G.S.heroes[0], frame = k === 'look' ? 0 : +k[1], name = frame ? FRAMES[frame] : 'Laurel steel', cost = PRICE[k]; let url = '', stage: { dispose(): void } | null = null;
  const { m, close } = sheet('arlook', () => `${closeBtn()}<div class="sh16-body ar-look"><h2>${name}</h2>
    <div class="ar-see ${frame ? 'frame' : 'm3d'}"><img src="${url || (frame ? `/img/v55/frame-${frame}.webp?v=1` : '/img/v55/sword.webp?v=1')}" alt="${frame ? `The plate of ${esc(shortName(h.name))} in this frame` : 'A sword of green-gold metal'}"></div>
    <p class="sh16-line">${frame ? 'This is how the plate of your hero looks in it. You can take the frame off at any time.' : 'All your heroes carry their weapons in this metal, in the Rift and in the arena. You can take it off at any time.'}</p>
    <button class="btn primary big" data-act="pay">Buy for ${num(cost)} Laurels</button>${need(cost) ? `<p class="ar-short">You have ${num(G.S.laurels ?? 0)}. You need ${num(need(cost))} more.</p>` : ''}</div>`, q => { q.querySelector<HTMLButtonElement>('[data-act="pay"]')!.onclick = () => { if (!buy(k)) return; close(); G.toast(frame ? 'The frame is on the plates of your heroes.' : 'Your heroes carry laurel steel now.', 'ok'); G.render(); }; });
  if (frame) void import('./plate53').then(p => p.drawPlate(h, 'card', frame)).then(c => c.toBlob(b => { if (!b || !m.isConnected) return; url = URL.createObjectURL(b); const i = m.querySelector<HTMLImageElement>('.ar-see img'); if (i) i.src = url; }, 'image/jpeg', 0.88)).catch(() => { /* the small picture stays */ });
  else { const host = m.querySelector<HTMLElement>('.ar-see')!, u = G.heroModel(h); if (u) void G.stage3d(host, u.includes('wl=1') ? u : `${u}&wl=1`, { clip: 'idle', spin: 0, tilt: 0.06, zoom: 1.8, bright: true, fill: 0.92 }).then(s => { if (m.isConnected) stage = s; else s?.dispose(); }).catch(() => { /* the picture stays */ }); }
  const gone = new MutationObserver(() => { if (m.isConnected) return; gone.disconnect(); stage?.dispose(); if (url) URL.revokeObjectURL(url); }); gone.observe(document.body, { childList: true });
}
function ranksSheet() {
  sheet('arranks', () => { const d = duelState(), rk = rankOf(d.renown); return `${closeBtn()}<div class="sh16-body ar-ranks"><h2>Ranks</h2><p class="sh16-line">A win brings renown, a loss takes some. Three wins in a day add ${BONUS_PAY} Laurels, and a loss still pays ${LOSS_PAY}.</p>
    <ol>${RANKS.map(([n, name], i) => `<li class="${i === rk.i ? 'now' : ''}"><b>${name}</b><span>${n ? `${n} renown` : 'Everyone starts here'}</span><em>${i > 0 && i <= (d.paid ?? 0) ? '<span class="got">Received</span> ' : ''}${payText(i)}</em></li>`).join('')}</ol></div>`; }, () => {});
}

// ---------- hands ----------
export function bindArena(app: HTMLElement, dep: ArenaDeps) {
  const q = <T extends HTMLElement = HTMLButtonElement>(s: string) => app.querySelector<T>(s), redraw = (focus = '') => { sfx('tap'); G.render(); if (focus) q(focus)?.focus({ preventScroll: true }); };
  settle();
  app.querySelectorAll<HTMLButtonElement>('[data-seg="ar"]').forEach(b => b.onclick = () => { if (view === b.dataset.v) return; view = b.dataset.v as typeof view; redraw(); scrollTo({ top: 0 }); });
  const on = (s: string, f: () => void) => { const b = q(s); if (b) b.onclick = f; };
  on('#ar-rank', () => { sfx('tap'); ranksSheet(); });
  app.querySelectorAll<HTMLButtonElement>('.ar-list [data-r]').forEach(b => b.onclick = () => { sel = +b.dataset.r!; redraw(); });
  const now = () => { const l = rivals(ring()); return l[sel] ?? l[1]; };
  app.querySelectorAll<HTMLButtonElement>('.ar-vs [data-foe]').forEach(b => b.onclick = () => { const s = now(), q = s.list[+b.dataset.foe!]; if (q) { sfx('tap'); fighterSheet({ cls: q.def.cls, hid: q.hid, mark: q.mark, name: q.def.name, tier: q.tier, power: q.power, at: +b.dataset.foe!, line: `${TIER[q.tier]} ${CLASSES[q.def.cls].name}, power ${num(q.power)}. ${armLine(q)} ${s.name}, sworn to ${s.guild}.` }); } });
  app.querySelectorAll<HTMLButtonElement>('.ar-vs [data-rec]').forEach(b => b.onclick = () => { const e = ring()[+b.dataset.rec!]; if (e) { sfx('tap'); fighterSheet({ ...e, tier: 0, at: +b.dataset.rec!, line: `A recruit of your base, power ${num(e.power)}. They step back when a Marshal takes this place.` }); } });
  app.querySelectorAll<HTMLButtonElement>('.ar-vs [data-mine]').forEach(b => b.onclick = () => { sfx('tap'); dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.mine! })); });
  on('#ar-new', () => { reroll(); redraw(); }); on('#ar-squad', () => { sfx('tap'); toSquad(); });
  on('#ar-go', () => { if (!fighting) void fight(now(), dep); });
  app.querySelectorAll<HTMLButtonElement>('.ar-shop [data-act]').forEach(b => b.onclick = () => { const k = b.dataset.act!, a = arenaState();
    if (k === 'key' || k === 'gear') { if (buy(k)) G.render(); } else if (k === 'seal') { sfx('tap'); sealSheet(); }
    else if (k === 'title') { if (a.own.includes('title')) { sfx('tap'); titleSheet(); } else if (buy('title')) { G.render(); titleSheet(); } }
    else if (k.startsWith('see-')) { sfx('tap'); lookSheet(k.slice(4) as 'f1' | 'look'); }
    else { if (k === 'on-look') a.look = !a.look; else a.frame = a.frame === +k[4] ? 0 : +k[4]; G.save(); redraw(`[data-act="${k}"]`); } });
}
/** Books one fight: the medal, the Laurels, the renown. Only the first five of a day count. */
function book(r: { m: number; stake: number }, won: boolean, left = false) {
  const S = G.S, a = arenaState(), d = duelState(), o = d.open, paid = o?.paid ?? counts(), today = !o?.day || o.day >= a.day, wins = (o?.wins ?? a.wins) + 1; let pay = 0, bonus = 0, gain = 0, lost = 0;
  if (paid) {
    if (today) { a.fights++; a.log += won ? 'w' : 'l'; if (won) a.wins++; } // begun before midnight: it was one of yesterday's five
    pay = won ? winPay(r.m) : left ? 0 : LOSS_PAY; if (won && wins === BONUS_WINS) bonus = BONUS_PAY; S.laurels = (S.laurels ?? 0) + pay + bonus;
    if (won) { d.wins++; d.streak++; d.today++; gain = r.stake + Math.min(10, (d.streak - 1) * 2); d.renown += gain; } else { d.losses++; d.streak = 0; lost = Math.min(d.renown, lossOf(r.m)); d.renown -= lost; }
  }
  return { a, d, paid, today, pay, bonus, gain, lost };
}
/** A fight the page was closed in: a loss, and it is said once. */
function settle() {
  const o = duelState().open; if (!o || fighting) return; if (!(o.paid ?? counts())) { duelEnds(); G.save(); return; } // a friendly fight costs nothing
  const name = o.name ?? shortName(HEROES.find(h => h.id === o.hid)?.name ?? 'Your rival'), x = book({ m: o.m, stake: 0 }, false, true); duelEnds(); G.save();
  setTimeout(() => { G.toast(x.lost ? `You left the ring, so the win went to ${name}. ${x.lost} renown lost.` : `You left the ring, so the win went to ${name}.`, 'warn'); G.render(); }, 0);
}
/** What giving up costs, for the pause of a fight. */
export function giveUpText(m: number) {
  if (!counts()) return 'This is a friendly fight, so giving up costs nothing.';
  const lost = Math.min(duelState().renown, lossOf(m)); return lost ? `Giving up uses this fight, takes ${lost} renown and pays no Laurels. If you fight on and lose, you still get ${LOSS_PAY} Laurels.` : `Giving up uses this fight and pays no Laurels. If you fight on and lose, you still get ${LOSS_PAY} Laurels.`;
}
/** Books the result and shows it. The medal of this fight turns over: the one motion of the arena. */
type Outcome = ReturnType<typeof outcome>;
/** Everything a decided fight changes in the save: pay, renown and the gifts of a new rank. */
function outcome(r: Squad, won: boolean, gaveUp: boolean) {
  const S = G.S, was = rankOf(duelState().renown), x = book(r, won, gaveUp), { d } = x; duelEnds();
  const gifts: number[] = [], i = rankOf(Math.max(d.best, d.renown)).i; for (let k = (d.paid ?? 0) + 1; k <= i; k++) { const p = RANK_PAY[k]; S.gold += p.gold ?? 0; S.dust = (S.dust ?? 0) + (p.dust ?? 0); if (p.keys) giveShards(p.keys, true); d.paid = k; gifts.push(k); }
  d.best = Math.max(d.best, d.renown); const now = rankOf(d.renown), up = now.i > was.i, me = five()[0]; if (won && me) note('duel', me, up ? { rank: now.name } : { rival: r.name });
  G.save(); return { ...x, gifts, now, up };
}
function fightResult(won: boolean, x: Outcome, dep: ArenaDeps, gaveUp = false, deeds: Deed[] = [], us: Entry[] = []) {
  // v96: who carried the fight, by face: the most damage, the most blows held, the most healed. A lost fight says what gave way.
  const mine = five(), squad = us.map(e => mine.find(h => h.hid === e.hid && h.name === e.name) ?? e as unknown as CHero), best = ([['dealt', 'Most damage', roleMark('hunter')], ['took', 'Held the most', roleMark('warden')], ['healed', 'Healed the most', roleMark('medic')]] as [keyof Deed, string, string][])
    .map(([k, say, pic]) => { const i = deeds.reduce((a, x, n) => x[k] > (deeds[a]?.[k] ?? 0) ? n : a, 0); return { say, pic, h: squad[i], n: deeds[i]?.[k] ?? 0 }; }).filter(x => x.h && x.n > 0);
  const front = deeds.slice(0, 2).every(x => x.fell > 0) && deeds.slice(2).some(x => !x.fell || x.fell > Math.max(deeds[0].fell, deeds[1].fell));
  const { a, d, gifts, now, up } = x, left = FIGHTS - a.fights;
  const m = G.modal(`<div class="panel holdres ar-res ${won ? 'won' : 'lost'}"><h2 class="${won ? 'best' : ''}">${won ? 'Your squad holds the ring' : 'They hold the ring'}</h2>
    ${x.paid ? `${x.today ? medals(a, a.fights - 1) : ''}${gaveUp ? '<p class="ar-line">You gave up, so this fight pays no Laurels.</p>' : `<p class="ar-got">${laurel(44)}<b>+${x.pay + x.bonus}</b><span>${x.pay + x.bonus === 1 ? 'Laurel' : 'Laurels'}</span></p>`}
    ${x.bonus ? `<p class="ar-line">${x.bonus} of them for your third win today.</p>` : ''}
    <p class="ar-line">${won ? d.streak > 1 ? `${now.name}, +${x.gain} renown, ${d.streak} wins in a row.` : `${now.name}, +${x.gain} renown.` : x.lost ? `${now.name}, ${x.lost} renown lost.` : `${now.name}, no renown lost.`}</p>` : '<p class="ar-line">It was a friendly fight, so nothing was won or lost.</p>'}
    ${gifts.length ? `<div class="ar-up"><b>${up ? `New rank: ${now.name}` : 'Rank gifts'}</b>${gifts.map(k => `<span>${RANKS[k][1]} gift <em>${payText(k)}</em></span>`).join('')}</div>` : up ? `<div class="ar-up"><b>New rank: ${now.name}</b></div>` : ''}
    ${best.length ? `<ul class="ar-best">${best.map(x => `<li><i>${faceImg(x.h)}</i><b>${x.pic}${x.n.toLocaleString('en')}</b><small>${x.say}</small></li>`).join('')}</ul>` : ''}
    ${won || gaveUp ? '' : `<p class="ar-line dim">${front ? 'Your front fell first. Put a sturdier pair there.' : 'Raise the barracks of your Marshals.'}</p>`}
    <div class="bs-act">${won ? '' : '<button class="btn primary big" data-up>Get stronger</button>'}<button class="btn ${won ? 'primary big' : ''}" data-home>${left ? 'Next rival' : 'Back to the arena'}</button></div></div>`);
  view = 'fights'; sfx(won ? 'good' : 'bad'); G.render();
  m.querySelector('[data-up]')?.addEventListener('click', () => { G.closeModal(m); setTimeout(() => dep.stronger(), 240); });
  m.querySelector('[data-home]')!.addEventListener('click', () => G.closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') G.closeModal(m); });
}
