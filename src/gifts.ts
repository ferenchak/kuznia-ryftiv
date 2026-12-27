// v16 gifts: always something to collect. A daily gift on a 7-day ladder, a free gift every 4 hours, a gift for
// every guild level, a gift for the first clear of each floor, and the daily tasks. Gifts give gold, dust, energy,
// Minisol, Rare ore and key shards: never anything only bought keys can give.
import { LAST_WORLD } from './worlds';
import './gifts35.css';
import './goals114.css';
import { cx, sheet, redraw, boltIcon, glassIcon, resIcon, fmtN, fmtClock, type Reward } from './econ';
import { addEnergy, energy } from './energy';
import { giveShards, SHARD_PIC, shards } from './keys62';
import { grantGlass } from './premium';
import { floorRooms } from './rooms';
import { ELEMENTS, type El } from './data';
import { owed116, payOwed } from './rhythm116';
import { sfx } from './sound';
import { track } from './analytics';

/** v107: the second and the third day bring a chest to open, so that a player with three runs a day has something to come back for. */
export const DAILY: Reward[] = [
  { gold: 80, energy: 5 }, { gchest: 1 }, { rchest: 1, energy: 5 }, { glass: 10, gold: 200 }, { ore: 2, dust: 40 }, { glass: 20, energy: 10 }, { key: 2, gchest: 1, glass: 30 },
];
/** Gifts of the 14th and 30th day (v109). Nobody earns them any more, but whoever had by v116 still finds them here. */
const OLD_DAYS: { at: number; r: Reward }[] = [{ at: 14, r: { gchest: 2, glass: 40 } }, { at: 30, r: { key: 3, gchest: 1, glass: 60 } }];
/** v116: seven gifts for the first seven days here, one a day, also after a day away. Then the week's bar and the month's stars take over (rhythm116.ts). */
const roadDay = () => (g().days ?? 0) + (cx().rollDay().gift ? 0 : 1), onRoad = () => roadDay() <= DAILY.length;
export const FREE_MS = 4 * 3600_000;
const freeGift = (n: number): Reward => { const l = cx().level(); return [{ gold: 40 + 10 * l }, { energy: 5 }, { dust: 15 + 2 * l }, { glass: 3 }][n % 4]; };
const levelGift = (l: number): Reward => ({ glass: 5 + Math.min(l, 25), energy: 10 });
const clearGift = (d: number): Reward => ({ glass: 10 + 5 * Math.min(d, 10) + Math.max(0, d - 10), energy: 10, dust: 30 * d });

export function grant(r: Reward, why: string) {
  const S = cx().S();
  if (r.gold) S.gold += r.gold;
  if (r.dust) S.dust = (S.dust ?? 0) + r.dust;
  if (r.energy) addEnergy(r.energy);
  if (r.glass) grantGlass(r.glass, why);
  if (r.key) giveShards(r.key);
  if (r.gchest) { S.chests += r.gchest; S.gearCh = (S.gearCh ?? 0) + r.gchest; }
  if (r.rchest) S.chests += r.rchest;
  if (r.hchest) S.hchest = (S.hchest ?? 0) + r.hchest;
  if (r.ore) for (let i = 0; i < r.ore; i++) cx().addMat((Object.keys(ELEMENTS) as El[])[Math.floor(Math.random() * 8)], 1);
}
const add = (a: Reward, b: Reward) => { const o: Reward = { ...a }; for (const k of Object.keys(b) as (keyof Reward)[]) o[k] = (o[k] ?? 0) + (b[k] ?? 0); return o; };

interface Gift { id: string; title: string; r: Reward; ready: boolean; wait?: number; claim(): void }
function g() { const S = cx().S(); const x = (S.gifts ??= {}); if (x.lv === undefined) x.lv = Math.max(0, cx().level() - 1); x.got ??= []; if (x.days === undefined) { const d = cx().rollDay(); x.days = d ? Math.max(0, d.streak - (d.gift ? 0 : 1)) : 0; } if ((x.free ?? 0) > Date.now()) x.free = Date.now(); /* a clock that ran ahead does not stop the courier */ return x; }
/** Everything on the gift list right now, ready ones first. */
export function gifts(): Gift[] {
  const G = g(), d = cx().rollDay(), out: Gift[] = [];
  const today = DAILY[Math.min(DAILY.length, roadDay()) - 1]; if (onRoad()) out.push({ id: 'daily', title: 'Today', r: today, ready: !d.gift, claim: () => { d.gift = true; G.days = (G.days ?? 0) + 1; grant(today, 'daily'); track('daily_gift_claimed', { day: G.days }); } });
  for (const x of OLD_DAYS) if (G.days! >= x.at && !G.got!.includes(`day:${x.at}`)) out.push({ id: `day:${x.at}`, title: `Day ${x.at}`, r: x.r, ready: true, claim: () => { grant(x.r, 'days'); G.got!.push(`day:${x.at}`); } });
  for (const o of owed116()) { const r = o.list.reduce((a, x) => add(a, x), {} as Reward); out.push({ id: o.id, title: o.k === 'w' ? 'Last week' : 'Last month', r, ready: true, claim: () => { grant(r, 'late'); payOwed(o.id); track('late_prizes_taken', { of: o.k }); } }); }
  const freeAt = (G.free ?? 0) + FREE_MS;
  out.push({ id: 'free', title: 'Courier', r: freeGift(G.freeN ?? 0), ready: Date.now() >= freeAt, wait: Math.max(0, freeAt - Date.now()), claim: () => { grant(freeGift(G.freeN ?? 0), 'free'); G.free = Date.now(); G.freeN = (G.freeN ?? 0) + 1; track('free_gift_claimed'); } });
  // each level gift is its own entry: claiming a higher one first must not drop the lower ones
  for (let l = G.lv! + 1; l <= cx().level(); l++) if (!G.got!.includes(`lv:${l}`)) out.push({ id: `lv:${l}`, title: `Level ${l}`, r: levelGift(l), ready: true, claim: () => { grant(levelGift(l), 'level'); G.got!.push(`lv:${l}`); track('level_gift_claimed', { level: l }); } });
  const hs = cx().holdState(), full = floorRooms(false);
  for (let fl = 1; fl <= Math.min(LAST_WORLD, hs.depth); fl++) if (((hs.rooms ?? {})[fl] ?? 0) >= full && !G.got!.includes(`fc:${fl}`))
    out.push({ id: `fc:${fl}`, title: `Floor ${fl}`, r: clearGift(fl), ready: true, claim: () => { grant(clearGift(fl), 'floor'); G.got!.push(`fc:${fl}`); track('floor_gift_claimed', { depth: fl }); } });
  if (!d.paid) out.push({ id: 'tasks', title: 'Tasks', r: cx().taskGift(), ready: cx().dailyAllDone(), claim: () => cx().claimTasks() });
  return out.sort((a, b) => +b.ready - +a.ready);
}
export const giftsReady = () => gifts().filter(x => x.ready).length;
/** Energy waiting in ready gifts (the energy sheet offers it first). */
export const giftEnergyReady = () => gifts().filter(x => x.ready && x.id !== 'tasks').reduce((a, x) => a + (x.r.energy ?? 0), 0);
export const saysOf = (r: Reward) => [r.gold && `+${r.gold} gold`, r.dust && `+${r.dust} dust`, r.energy && `+${r.energy} energy`, r.glass && `+${r.glass} Minisol`, r.key && `+${r.key} ${r.key === 1 ? 'key shard' : 'key shards'}`, r.ore && `+${r.ore} Rare ore`, r.gchest && 'a Gear chest', r.rchest && 'a Resource chest', r.hchest && 'a Hero chest'].filter(Boolean).join(', ');

// ---------- the gift sheet (v35) ----------
// Three things from top to bottom: the purse (what you hold; every reward visibly lands in it), the week's road of seven
// boxes with today's one large, and what else waits, each with a line that says where it comes from. A box opens where it
// was tapped and its contents fly to the purse. Nothing here needs to be read twice: one box, one button, one place.
const chestIcon = (k: 'gear' | 'res' | 'hero', s: number) => `<img class="res-ic" src="/img/v44/chest-${k}-s.webp?v=1" width="${s}" height="${s}" alt="" draggable="false">`;
const DAY_IC: Record<keyof Reward, (s: number) => string> = {
  gold: () => '<i class="coin"></i>', dust: () => '<i class="dust"></i>', energy: s => boltIcon(s), glass: s => glassIcon(s),
  key: s => `<img class="res-ic" src="${SHARD_PIC}" width="${s}" height="${s}" alt="" draggable="false">`, ore: s => resIcon('ore', s), gchest: s => chestIcon('gear', s), rchest: s => chestIcon('res', s), hchest: s => chestIcon('hero', s) };
const NAME: Record<keyof Reward, string> = { gold: 'gold', dust: 'Rift Dust', energy: 'energy', glass: 'Minisol', key: 'Key shard', ore: 'Rare ore', gchest: 'Gear chest', rchest: 'Resource chest', hchest: 'Hero chest' };
const MANY: Partial<Record<keyof Reward, string>> = { key: 'Key shards', gchest: 'Gear chests', rchest: 'Resource chests', hchest: 'Hero chests' };
const KEYS = ['gold', 'dust', 'energy', 'glass', 'key', 'ore'] as (keyof Reward)[];
const had = (k: keyof Reward) => { const S = cx().S(); return k === 'gold' ? S.gold : k === 'dust' ? S.dust ?? 0 : k === 'energy' ? energy() : k === 'glass' ? S.glass ?? 0 : k === 'key' ? shards() : Object.values(S.mats).reduce((a, b) => a + b, 0); };
const ALL = [...KEYS, 'gchest', 'rchest', 'hchest'] as (keyof Reward)[];
const count = (_: keyof Reward, n: number) => fmtN(n);
const inside = (r: Reward) => `<span class="gd-in">${ALL.filter(k => r[k]).map(k => `<span data-k="${k}">${DAY_IC[k](k.endsWith('chest') ? 30 : 20)}${k.endsWith('chest') && r[k] === 1 ? '' : `<b>${fmtN(r[k]!)}</b>`}<small>${r[k]! > 1 ? MANY[k] ?? NAME[k] : NAME[k]}</small></span>`).join('')}</span>`;
const box = (big = false, open = false) => `<i class="gd-box${big ? ' big' : ''}${open ? ' done' : ''}" aria-hidden="true"></i>`;
/** The best thing in a day's gift, as its picture on the week's road. */
const BEST = ['hchest', 'gchest', 'rchest', 'key', 'ore', 'glass', 'dust', 'gold', 'energy'] as (keyof Reward)[];
const pip = (r: Reward) => { const k = BEST.find(x => r[x])!; return `<i class="gd-pip" data-k="${k}" aria-hidden="true">${DAY_IC[k](24)}</i>`; };
const TICK = '<svg class="gd-tick" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2f8f63"/><path d="M6.5 12.5l3.6 3.6L17.5 8.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** v114: every other gift is a box with a picture of what it is for and one or two words. A waiting one shows how long, or how much is left. */
const PIC: Record<string, string> = { free: '/img/v45/thumb-courier.webp?v=1', tasks: '/img/v44/ri-tasks.webp?v=1', w: '/img/v44/ri-today.webp?v=1', m: '/img/v44/ri-today.webp?v=1', day: '/img/v44/ri-today.webp?v=1', lv: '/img/v45/thumb-keep1.webp?v=2', fc: '/img/v44/dock-rift.webp?v=1' };
const kindOf = (x: Gift) => x.id.split(':')[0];
function waits(x: Gift): { at: string; share: number; hint: string } {
  if (x.id === 'free') return { at: fmtClock(x.wait ?? 0), share: 1 - (x.wait ?? 0) / FREE_MS, hint: 'The courier comes every 4 hours.' };
  const t = cx().tasksDone(); return { at: `${t[0]}/${t[1]}`, share: t[0] / t[1], hint: '' };
}
/** Gifts of one kind stand in one box: "Floors 1 to 13" is one press, not thirteen. */
interface Pile { id: string; title: string; r: Reward; list: Gift[] }
const pile = (list: Gift[]): Pile[] => { const out: Pile[] = [];
  for (const k of ['daily', 'day', 'w', 'm', 'free', 'lv', 'fc', 'tasks']) { const l = list.filter(x => kindOf(x) === k); if (!l.length) continue; const a = l[0].id.split(':')[1], b = l[l.length - 1].id.split(':')[1];
    if (l.length > 1 && (k === 'lv' || k === 'fc')) out.push({ id: k, title: k === 'lv' ? `Levels ${a}–${b}` : `Floors ${a}–${b}`, r: l.reduce((s, x) => add(s, x.r), {} as Reward), list: l }); else for (const x of l) out.push({ id: x.id, title: x.title, r: x.r, list: [x] }); }
  return out; };
const mini = (r: Reward) => `<span class="gd-mini" aria-hidden="true">${ALL.filter(k => r[k]).slice(0, 4).map(k => DAY_IC[k](18)).join('')}</span>`;
const tileHTML = (p: Pile) => { const x = p.list[0], k = kindOf(x), w = x.ready ? null : waits(x);
  return `<li data-id="${p.id}"><button class="gd-tile${x.ready ? ' ready' : ''}" ${x.ready ? `data-gift="${p.id}"` : x.id === 'tasks' ? 'data-tasks' : `data-say="${w!.hint}"`} aria-label="${p.title}: ${saysOf(p.r)}${x.ready ? '' : `, ${w!.at}`}"><span class="gd-pic">${box()}<img src="${PIC[k]}" alt="">${p.list.length > 1 ? `<em>×${p.list.length}</em>` : ''}</span><b>${p.title}</b>${mini(p.r)}${w ? `<i class="gd-bar" aria-hidden="true"><i style="width:${Math.round(w.share * 100)}%"></i></i><small ${x.id === 'free' ? 'data-free-t' : ''}>${w.at}</small>` : ''}</button></li>`; };
export function giftSheet() {
  let look = 0; // the day whose contents are being read; 0 is the one that matters now
  const body = () => {
    const list = gifts(), d = cx().rollDay(), others = list.filter(x => x.id !== 'daily'), ready = list.filter(x => x.ready), day = roadDay(), first = onRoad() && !(day === 7 && d.gift), next = d.gift ? day + 1 : day, at = look || next;
    const road = DAILY.map((r, i) => { const n = i + 1, got = n < day || (n === day && d.gift), now = n === next && !got;
      return `<li class="${got ? 'got' : ''}${n === day && !d.gift ? ' now' : now ? ' soon' : ''}${n === at ? ' at' : ''}"><button data-day="${n}" aria-pressed="${n === at}" aria-label="Day ${n}: ${saysOf(r)}${got ? ', taken' : ''}">${n === 7 ? box(true, got) : pip(r)}${got ? TICK : ''}<small>${n === day && !d.gift ? 'Today' : n === next && d.gift ? 'Next' : n}</small></button></li>`; }).join('');
    const title = at === day && !d.gift ? 'Today' : at < day || (at === day && d.gift) ? `Day ${at}, taken` : at === day + 1 ? 'Tomorrow' : `In ${at - day} days`;
    return `<div class="ec-body gd">
      <div class="gd-purse" aria-label="What you hold">${KEYS.map(k => `<span data-p="${k}"${had(k) ? '' : ' class="zero"'} aria-label="${had(k)} ${NAME[k]}">${DAY_IC[k](18)}<b>${count(k, had(k))}</b></span>`).join('')}</div>
      ${!first ? '' : `<section class="gd-week" style="--at:${(next - 1) / 6}">
        <div class="gd-day${!d.gift && at === day ? ' now' : ''}"><span class="gd-stand"${!d.gift && at === day ? ' data-gift="daily"' : ''}>${box(at === 7, at < day || (at === day && d.gift))}</span><span class="gd-t"><b>${title}</b>${inside(DAILY[at - 1])}</span>${!d.gift && at === day ? `<button class="btn ${ready.length > 2 ? '' : 'primary'}" data-gift="daily" aria-label="Open today's gift">Open</button>` : ''}</div>
        <ol class="gd-road" aria-label="Gifts of the first seven days">${road}</ol></section>`}
      ${others.length ? `<ul class="gd-tiles" aria-label="Other gifts">${pile(others).map(tileHTML).join('')}</ul>` : ''}
      ${ready.length > 1 ? `<div class="gd-foot">${inside(ready.reduce((a, x) => add(a, x.r), {} as Reward))}<button class="btn ${first && !d.gift && at === day && ready.length < 3 ? '' : 'primary'} big" data-all>Open all ${ready.length}</button></div>` : !ready.length ? cx().S().chests > 0 ? `<div class="gd-foot"><button class="btn primary big" data-chest>Open the chest</button></div>` : '' : ''}<p class="go-hint" role="status"></p></div>`;
  };
  const { m } = sheet('gf-sheet', 'Gifts', body()), live = Object.assign(document.createElement('p'), { className: 'sr-live' }); live.setAttribute('role', 'status'); m.append(live);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let flying = 0, hint = 0;
  const timer = setInterval(() => { if (!m.isConnected) { clearInterval(timer); return; } const e = m.querySelector<HTMLElement>('[data-free-t]'); if (!e || flying) return; const w = Math.max(0, (g().free ?? 0) + FREE_MS - Date.now()); if (!w) draw(); else e.textContent = fmtClock(w); }, 1000);
  const draw = (focus?: string) => { const p = m.querySelector('.ec-sheet')!, y = p.scrollTop, a = document.activeElement as HTMLElement | null, keep = a?.dataset.day ? `[data-day="${a.dataset.day}"]` : a?.dataset.gift ? `[data-gift="${a.dataset.gift}"]` : undefined; redraw(m, body(), focus ?? keep); p.scrollTop = y; bindAll(); };
  /** Opens the box, lets its contents fly to the purse; the numbers there grow as each piece lands. */
  const show = (id: string, r: Reward, delay: number) => new Promise<void>(done => {
    const at = id === 'daily' ? m.querySelector<HTMLElement>('.gd-day.now .gd-box') : m.querySelector<HTMLElement>(`[data-id="${id}"] .gd-box`), btn = m.querySelector<HTMLButtonElement>(`.btn[data-gift="${id}"]`); m.querySelector(`.gd-tile[data-gift="${id}"]`)?.classList.add('taken'); if (btn) { const t = document.createElement('span'); t.className = 'gd-took'; t.innerHTML = `${TICK}Taken`; btn.replaceWith(t); }
    if (!at || still) { done(); return; }
    setTimeout(() => { at.classList.add('open'); sfx('lid'); }, delay);
    setTimeout(() => { if (!m.isConnected) { done(); return; } const a = at.getBoundingClientRect(), what = KEYS.filter(k => r[k]); let open = 0;
      // a chest has no number in the purse: it rises out of its box and stays there for a moment
      const kist = r.hchest ? 'hero' : r.gchest ? 'gear' : r.rchest ? 'res' : ''; if (kist) { const e = document.createElement('span'); e.className = 'gd-fly'; e.innerHTML = chestIcon(kist, 84); document.body.append(e); open++; const x = a.x + a.width / 2 - 42, y = a.y + a.height * .35 - 42;
        e.animate([{ transform: `translate(${x}px, ${y + 24}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x}px, ${y - 34}px) scale(1.15)`, opacity: 1, offset: .35 }, { transform: `translate(${x}px, ${y - 26}px)`, opacity: 1, offset: .85 }, { transform: `translate(${x}px, ${y - 30}px)`, opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.1, .8, .4, 1)', fill: 'both' }).onfinish = () => { e.remove(); if (!--open) done(); }; }
      what.forEach((k, j) => { const dst = m.querySelector<HTMLElement>(`.gd-purse [data-p="${k}"]`)!, b = dst.getBoundingClientRect(), n = Math.min(5, Math.max(1, r[k]!)); let landed = 0; open += n;
        for (let i = 0; i < n; i++) { const e = document.createElement('span'); e.className = 'gd-fly'; e.innerHTML = DAY_IC[k](26); document.body.append(e); const x0 = a.x + a.width / 2 - 13, y0 = a.y + a.height * 0.45 - 13, ang = -Math.PI / 2 + ((j * 5 + i + 0.5) / (what.length * 5) - 0.5) * 2.4, x1 = Math.max(8, Math.min(innerWidth - 34, x0 + Math.cos(ang) * (46 + 16 * (i % 2)))), y1 = y0 + Math.sin(ang) * (46 + 16 * (i % 2)), x2 = b.x + 4, y2 = b.y + b.height / 2 - 13;
          e.animate([{ transform: `translate(${x0}px, ${y0}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x1}px, ${y1}px) scale(1.15)`, opacity: 1, offset: 0.34, easing: 'cubic-bezier(.5, 0, .8, .4)' }, { transform: `translate(${x2}px, ${y2}px) scale(.7)`, opacity: 1 }], { duration: 720, delay: i * 45 + j * 40, easing: 'cubic-bezier(.1, .8, .4, 1)', fill: 'both' }).onfinish = () => { e.remove(); landed++; if (dst.isConnected) { const num = dst.querySelector('b')!; num.textContent = count(k, was[k] + Math.round(r[k]! * landed / n)); if (landed === n) { dst.classList.remove('zero'); was[k] += r[k]!; dst.animate([{ scale: 1 }, { scale: 1.22, filter: 'brightness(1.6)' }, { scale: 1 }], { duration: 260 }); sfx(k === 'gold' ? 'coin' : 'tick'); } } if (!--open) done(); }; } }); }, delay + 170);
  });
  const was = {} as Record<keyof Reward, number>;
  const take = async (list: Gift[]) => {
    if (flying) return; if (look && list.some(x => x.id === 'daily')) { look = 0; draw(); } flying = 1; m.querySelector('.gd-purse')?.classList.add('on'); KEYS.forEach(k => { was[k] = had(k); }); const sum = list.reduce((a, x) => add(a, x.r), {} as Reward);
    const piles = pile(list); for (const x of list) x.claim(); cx().save(); track(list.length > 1 ? 'gifts_claim_all' : 'gift_opened', { gifts: list.length }); live.textContent = saysOf(sum); if (still) sfx('good');
    m.querySelector('.gd-foot')?.classList.add('gone');
    await Promise.race([Promise.all(piles.map((x, i) => show(x.id, x.r, i * 260))), new Promise(r => setTimeout(r, 2600 + piles.length * 260))]); flying = 0; look = 0;
    if (m.isConnected) draw(gifts().some(x => x.ready) ? '[data-gift], [data-all]' : m.querySelector('[data-chest]') || cx().S().chests > 0 ? '[data-chest]' : '[data-close]'); cx().render();
  };
  const bindAll = () => {
    m.querySelectorAll<HTMLElement>('[data-gift]').forEach(b => b.onclick = () => { const x = pile(gifts().filter(y => y.ready)).find(y => y.id === b.dataset.gift); if (x) take(x.list); });
    m.querySelectorAll<HTMLButtonElement>('[data-day]').forEach(b => b.onclick = () => { if (flying) return; const n = +b.dataset.day!, d = cx().rollDay(); if (n === roadDay() && !d.gift && (look === 0 || look === n)) { const x = gifts().find(y => y.id === 'daily' && y.ready); if (x) { look = 0; take([x]); return; } } look = n; sfx('tap'); draw(`[data-day="${n}"]`); });
    m.querySelector<HTMLElement>('[data-all]')?.addEventListener('click', () => take(gifts().filter(y => y.ready)));
    m.querySelectorAll<HTMLElement>('[data-say]').forEach(b => b.onclick = () => { sfx('tap'); const p = m.querySelector<HTMLElement>('.go-hint')!; p.textContent = b.dataset.say!; p.classList.add('on'); clearTimeout(hint); hint = window.setTimeout(() => p.classList.remove('on'), 4500); });
    m.querySelector('[data-chest]')?.addEventListener('click', () => { cx().closeModal(m); cx().go('chests'); });
    m.querySelector('[data-tasks]')?.addEventListener('click', () => { cx().closeModal(m); cx().tasksSheet(); });
  };
  bindAll();
}
