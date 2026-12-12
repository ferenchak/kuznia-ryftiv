// v16 gifts: always something to collect. A daily gift on a 7-day ladder, a free gift every 4 hours, a gift for
// every guild level, a gift for the first clear of each floor, and the daily tasks. Gifts give gold, dust, energy,
// Minisol, Rare ore and Guild keys (Common to Rare chests): never anything only bought keys can give.
import { cx, sheet, redraw, chips, fmtClock, type Reward } from './econ';
import { addEnergy } from './energy';
import { grantGlass } from './premium';
import { floorRooms } from './rooms';
import { ELEMENTS, type El } from './data';
import { sfx } from './sound';
import { track } from './analytics';

export const DAILY: Reward[] = [
  { gold: 80, energy: 5 }, { dust: 40 }, { glass: 10, energy: 5 }, { gold: 200 }, { ore: 1, dust: 40 }, { glass: 20, energy: 10 }, { key: 1, glass: 30 },
];
export const FREE_MS = 4 * 3600_000;
const freeGift = (n: number): Reward => { const l = cx().level(); return [{ gold: 40 + 10 * l }, { energy: 5 }, { dust: 15 + 2 * l }, { glass: 3 }][n % 4]; };
const levelGift = (l: number): Reward => ({ glass: 5 + Math.min(l, 25), energy: 10 });
const clearGift = (d: number): Reward => ({ glass: 10 + 5 * d, energy: 10, dust: 30 * d });
const TASK_GIFT: Reward = { key: 1, gold: 60 };

export function grant(r: Reward, why: string) {
  const S = cx().S();
  if (r.gold) S.gold += r.gold;
  if (r.dust) S.dust = (S.dust ?? 0) + r.dust;
  if (r.energy) addEnergy(r.energy);
  if (r.glass) grantGlass(r.glass, why);
  if (r.key) S.bkeys = (S.bkeys ?? 0) + r.key;
  if (r.ore) for (let i = 0; i < r.ore; i++) cx().addMat((Object.keys(ELEMENTS) as El[])[Math.floor(Math.random() * 8)], 1);
}
const add = (a: Reward, b: Reward) => { const o: Reward = { ...a }; for (const k of Object.keys(b) as (keyof Reward)[]) o[k] = (o[k] ?? 0) + (b[k] ?? 0); return o; };

interface Gift { id: string; title: string; r: Reward; ready: boolean; wait?: number; claim(): void }
function g() { const S = cx().S(); const x = (S.gifts ??= {}); if (x.lv === undefined) x.lv = Math.max(0, cx().level() - 1); x.got ??= []; return x; }
/** Everything on the gift list right now, ready ones first. */
export function gifts(): Gift[] {
  const G = g(), d = cx().rollDay(), out: Gift[] = [];
  out.push({ id: 'daily', title: `Guild gift, day ${d.streak}`, r: DAILY[(d.streak - 1) % 7], ready: !d.gift, claim: () => { d.gift = true; grant(DAILY[(d.streak - 1) % 7], 'daily'); track('daily_gift_claimed', { streak: d.streak }); } });
  const freeAt = (G.free ?? 0) + FREE_MS;
  out.push({ id: 'free', title: 'Guild courier', r: freeGift(G.freeN ?? 0), ready: Date.now() >= freeAt, wait: Math.max(0, freeAt - Date.now()), claim: () => { grant(freeGift(G.freeN ?? 0), 'free'); G.free = Date.now(); G.freeN = (G.freeN ?? 0) + 1; track('free_gift_claimed'); } });
  // each level gift is its own entry: claiming a higher one first must not drop the lower ones
  for (let l = G.lv! + 1; l <= cx().level(); l++) if (!G.got!.includes(`lv:${l}`)) out.push({ id: `lv:${l}`, title: `Guild level ${l}`, r: levelGift(l), ready: true, claim: () => { grant(levelGift(l), 'level'); G.got!.push(`lv:${l}`); track('level_gift_claimed', { level: l }); } });
  const hs = cx().holdState(), full = floorRooms(false);
  for (let fl = 1; fl <= Math.min(10, hs.depth); fl++) if (((hs.rooms ?? {})[fl] ?? 0) >= full && !G.got!.includes(`fc:${fl}`))
    out.push({ id: `fc:${fl}`, title: `Floor ${fl} cleared`, r: clearGift(fl), ready: true, claim: () => { grant(clearGift(fl), 'floor'); G.got!.push(`fc:${fl}`); track('floor_gift_claimed', { depth: fl }); } });
  if (!d.paid) out.push({ id: 'tasks', title: 'Daily tasks', r: TASK_GIFT, ready: cx().dailyAllDone(), claim: () => cx().claimTasks() });
  return out.sort((a, b) => +b.ready - +a.ready);
}
export const giftsReady = () => gifts().filter(x => x.ready).length;
/** Energy waiting in ready gifts (the energy sheet offers it first). */
export const giftEnergyReady = () => gifts().filter(x => x.ready && x.id !== 'tasks').reduce((a, x) => a + (x.r.energy ?? 0), 0);
export function claimGift(id: string) {
  const x = gifts().find(y => y.id === id && y.ready); if (!x) return null;
  x.claim(); cx().save(); sfx(x.r.key || x.r.glass ? 'good' : 'coin'); return x;
}
export function claimAll() {
  let r: Reward = {}, n = 0;
  for (const x of gifts().filter(y => y.ready)) { if (x.id === 'tasks') { x.claim(); r = add(r, TASK_GIFT); n++; continue; } x.claim(); r = add(r, x.r); n++; }
  if (n) { cx().save(); sfx('good'); track('gifts_claim_all', { gifts: n }); }
  return { n, r };
}
const say = (r: Reward) => [r.gold && `+${r.gold} gold`, r.dust && `+${r.dust} dust`, r.energy && `+${r.energy} energy`, r.glass && `+${r.glass} Minisol`, r.key && `+${r.key} Guild ${r.key === 1 ? 'key' : 'keys'}`, r.ore && `+${r.ore} Rare ore`].filter(Boolean).join(', ');

// ---------- the gift sheet ----------
export function giftSheet() {
  const body = () => {
    const list = gifts(), ready = list.filter(x => x.ready).length, d = cx().rollDay();
    const ladder = `<ol class="gf-ladder" aria-label="Daily gifts, day ${d.streak} of 7">${DAILY.map((r, i) => { const day = i + 1, got = day < d.streak || (day === d.streak && d.gift);
      return `<li class="${got ? 'got' : day === d.streak ? 'now' : ''}" aria-label="Day ${day}: ${say(r)}${got ? ', taken' : ''}"><small>${day}</small>${chips(r)}</li>`; }).join('')}</ol>`;
    const tick = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const row = (x: Gift) => `<li class="gf-row ${x.ready ? 'ready' : ''}"><span class="ec-what"><b>${x.title}</b>${chips(x.r)}</span>
      ${x.ready ? (ready >= 2 ? '<span class="gf-state ready">Ready</span>' : `<button class="btn sm primary" data-gift="${x.id}">Claim</button>`)
        : x.id === 'free' ? `<span class="gf-wait" data-free-t aria-label="Ready in ${fmtClock(x.wait ?? 0)}">${fmtClock(x.wait ?? 0)}</span>`
        : x.id === 'tasks' ? `<button class="ec-link" data-tasks>${cx().tasksDone()[0]} of ${cx().tasksDone()[1]} done</button>`
        : x.id === 'daily' ? `<span class="gf-state got">${tick}<span class="sr">Taken today. Next gift </span>Tomorrow</span>` : ''}</li>`;
    return `<div class="ec-body">${ladder}
      ${ready >= 2 ? `<button class="btn primary big gf-all" data-all>Claim all ${ready} gifts</button>` : ''}
      <ul class="ec-rows gf-list">${list.map(row).join('')}</ul></div>`;
  };
  const { m } = sheet('gf-sheet', 'Gifts', body());
  const timer = setInterval(() => { if (!m.isConnected) { clearInterval(timer); return; } const e = m.querySelector<HTMLElement>('[data-free-t]'); if (!e) return; const w = Math.max(0, (g().free ?? 0) + FREE_MS - Date.now()); if (!w) { redraw(m, body()); bindAll(); } else e.textContent = fmtClock(w); }, 1000);
  const bindAll = () => {
    m.querySelectorAll<HTMLButtonElement>('[data-gift]').forEach(b => b.onclick = () => { const x = claimGift(b.dataset.gift!); if (x) { if (x.id !== 'tasks') cx().toast(`${x.title}: ${say(x.r)}`, x.r.key || x.r.glass ? 'epic' : 'ok'); redraw(m, body()); bindAll(); cx().render(); } });
    m.querySelector('[data-all]')?.addEventListener('click', () => { const { n, r } = claimAll(); if (n) cx().toast(say(r), 'epic'); redraw(m, body()); bindAll(); cx().render(); });
    m.querySelector('[data-tasks]')?.addEventListener('click', () => { cx().closeModal(m); cx().tasksSheet(); });
  };
  bindAll();
}
