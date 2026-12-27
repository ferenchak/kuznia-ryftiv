// v42: how a hero's rarity and skills are shown. The ladder on the hero card (six skills, one more with each rarity),
// the block that raises a hero to the next rarity, the one-line version for the run sheet, and the page that says what
// rarity is for. The list and the numbers are in skills.ts.
import { arenaText } from './powers5';
import { MARK_STEP, markMul, markOf } from './marks70';
import { guardBack } from './five59';
import { G, type CHero } from './ctx';
import { POWERS, shortName, TIER, TIER_COLOR, type HeroClass, type Power, type Tier } from './data';
import { closeBtn, pipsHTML, sheet } from './grid';
import { chips } from './econ';
import { lookOf } from './powerfx';
import { GIFTS, isLegend } from './legends';
import { openSkills, RAISE_BASE, RAISE_COST, SKILLS, skillsOf, SUPER_STEP, TIER_POW } from './skills';
import { sfx } from './sound';
import { birthOf, roadOf } from './flames';
import { note } from './chronicle';
import { postHolders } from './posts';
import { track } from './analytics';

const LEAD: Record<HeroClass, string> = { smith: 'bor', hacker: 'lira', hunter: 'wren', oracle: 'eos', warden: 'tor', medic: 'olena', scout: 'pylyp' };
const powerOf = (h: { hid?: string; cls: HeroClass }): Power => POWERS[h.hid ?? ''] ?? POWERS[LEAD[h.cls]];
const list = (h: { hid?: string; cls: HeroClass }) => { const sp = powerOf(h); return skillsOf(h, sp, lookOf(h.hid, sp.kind).prop); };
const pic = (p: string) => p ? `<img src="/img/${p.startsWith('sk-') ? `v42/${p}` : `v92/pw/${p}`}.webp" alt="" width="44" height="44"${p.startsWith('sk-') ? '' : ' style="border-radius:50%"'}>` : G.svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', 24);
const lock = () => G.svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 15);
/** the hero whose newest skill was opened a moment ago: that rung lights up once */
let fresh: { id: string; at: number } | null = null;

/** v44: the gift only this Legend has. Empty for every other hero. */
export const giftHTML = (hid?: string) => isLegend(hid) ? `<section class="gift44" style="--gc:${GIFTS[hid].col}" aria-label="Gift"><img src="/img/v44/lg-${hid}.webp?v=1" alt="" width="96" height="96"><div><h3>${GIFTS[hid].name}</h3><p>${GIFTS[hid].text}</p><small>A gift no other hero can learn</small></div></section>` : '';
/** Seconds between two superpowers of this hero. */
export const superEvery = (h: CHero) => { const sp = powerOf(h); return Math.round(Math.max(3, (sp.cd - h.rarity) / (sp.kind === 'shield' && !sp.t ? markMul(h.id ? markOf(h.lvl) : 0) : 1)) * 10) / 10; };
/** v101: the one figure a skill is known by: how often the superpower comes, else the first share or time in its own words. */
const FIGURE: Record<string, string> = { 'Fuller fan': '+50%', 'One more friend': '+1', 'Longer trail': '+2', 'Guarding hands': '+2', 'Rune ward': '9\u00a0s', 'Blood aura': '30%', 'Second wave': '60%' };
export const figureOf = (h: CHero, s: { name: string; text: string; kind: string }) => s.kind === 'super' ? `${superEvery(h)}\u00a0s` : FIGURE[s.name] ?? (/[+-]?\d+(?:\.\d+)?%/.exec(s.text) ?? /\+?\d+(?:\.\d+)?(?:\u00a0s)?/.exec(s.text))?.[0] ?? (/^One /.test(s.text) ? '+1' : '');
/** Which of the six is told in full: per hero, the superpower first. */
let told: { hid: string; i: number } = { hid: '', i: 0 };
export function skillLadder(h: CHero, tryIt = true) {
  const open = openSkills(h.rarity), lit = fresh?.id === h.id && Date.now() - fresh.at < 1500, key = `${h.id}:${h.hid}`, L = list(h); if (lit) told = { hid: key, i: L.findIndex(s => s.at === h.rarity) }; else if (told.hid !== key) told = { hid: key, i: 0 };
  return `${giftHTML(h.hid)}<section class="sk sk101" aria-label="Skills"><div class="sk-h"><h3>Skills</h3><span>${isLegend(h.hid) ? `All ${SKILLS} open from the start` : h.id ? `${open} of ${SKILLS} open` : `${SKILLS} to open`}</span><button class="sk-why" data-rarity-why>What rarity gives</button></div>
    <ol>${L.map((s, i) => { const on = s.at <= h.rarity; return `<li class="${on ? 'on' : 'off'} sk-${s.kind}${lit && s.at === h.rarity ? ' new' : ''}" style="--tc:${TIER_COLOR[s.at]}"><button type="button" data-sk="${i}" aria-pressed="${i === told.i}"><span class="sk-i" aria-hidden="true">${pic(s.pic)}</span><b>${figureOf(h, s)}</b><span>${s.name}</span>${on ? '' : `<span class="s1-lock" role="img" aria-label="Opens at ${TIER[s.at]}">${lock()}</span>`}</button></li>`; }).join('')}</ol>
    ${L.map((s, i) => { const on = s.at <= h.rarity; return `<div class="s1-say" data-say="${i}" aria-live="polite" style="--tc:${TIER_COLOR[s.at]}" ${i === told.i ? '' : 'hidden'}><h4>${s.name}</h4><p>${s.text}</p>${s.kind === 'super' ? `<p class="s1-ring"><b>In the arena</b> ${arenaText(h.cls, h.hid, markOf(h.lvl))}</p>${h.id && markOf(h.lvl) ? `<p class="sk-mark">Levels have made it ${Math.round(MARK_STEP * 100) * markOf(h.lvl)}% stronger.</p>` : ''}` : ''}${on ? '' : `<small>${lock()}Opens at ${TIER[s.at]}</small>`}${i === 0 && tryIt && h.id && !G.onExped(h.id) ? `<button class="btn sm sp-try" data-try="${h.id}">Try it</button>` : ''}</div>`; }).join('')}</section>`;
}
/** A tap on a picture tells that skill; nothing else on the card moves. */
export function bindSkills(m: ParentNode) {
  m.querySelectorAll<HTMLButtonElement>('.sk101 [data-sk]').forEach(b => b.onclick = () => { told.i = Number(b.dataset.sk); sfx('tap'); m.querySelectorAll<HTMLElement>('.sk101 [data-sk]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); m.querySelectorAll<HTMLElement>('.sk101 [data-say]').forEach(x => { x.hidden = x.dataset.say !== b.dataset.sk; }); });
}
/** For the run sheet: the superpower in full, the other open skills by name. */
export function skillLine(h: CHero) {
  const sp = powerOf(h), l = list(h), on = l.filter(s => s.at <= h.rarity && s.kind !== 'super' && s.kind !== 'trait'), next = l.find(s => s.at > h.rarity);
  return `<div class="super"><span class="sp-ic pic" aria-hidden="true">${pic(l[0].pic)}</span><div><b>${sp.name}</b><p>${sp.text}</p><small><span>Every ${superEvery(h)}\u00a0s</span><span>${sp.passive}</span></small></div>
    ${on.length || isLegend(h.hid) ? `<ul class="sk-line">${isLegend(h.hid) ? `<li class="lg" style="--tc:${GIFTS[h.hid].col}"><img src="/img/v44/lg-${h.hid}.webp?v=1" alt="" width="44" height="44">${GIFTS[h.hid].name}</li>` : ''}${on.map(s => `<li style="--tc:${TIER_COLOR[s.at]}">${pic(s.pic)}${s.name}</li>`).join('')}</ul>` : next ? `<p class="sk-next">At ${TIER[next.at]} this hero also learns ${next.name}.</p>` : ''}</div>`;
}

// ---------- raising a hero to the next rarity ----------
/** Whom no hint ever offers to the Pyre: the three strongest, whoever ran last, and whoever keeps a post. The player's own hand may choose them. */
export const lastToGo = () => { const keep = new Set(G.top3().map(x => x.id)); keep.add(String((G.S as unknown as { hold?: { last?: string } }).hold?.last ?? '')); for (const id of postHolders()) keep.add(id); return keep; };
/** Half of what their levels cost comes back, and up to all of it with the Deep fire talent (v83); levels a bought hero came with were not paid for here. */
export const refundOf = (ms: CHero[], k = 0.5 + 0.05 * (((G.S as unknown as { talents?: Record<string, number> }).talents?.fire ?? 0))) => ms.reduce((a, m) => { for (let l = m.lvl0 ?? 1; l < (m.lvl ?? 1); l++) { const c = G.lvlCost({ ...m, lvl: l }); a.gold += c.gold * k; a.dust += c.dust * k; } const g = guardBack(m); a.gold += g.gold; a.dust += g.dust; return a; }, { gold: 0, dust: 0 });
const gainOf = (h: CHero) => { const to = h.rarity + 1; return TIER_POW[to] - TIER_POW[h.rarity] + RAISE_BASE + (G.growOf({ rarity: to }) - G.growOf(h)) * ((h.lvl ?? 1) - 1); };
/** What the next rarity asks of this hero, and what is done. Null for a Legendary one and for a hired blade. */
export function roadTo(h: CHero) {
  if (h.rarity >= 4 || h.hire) return null; const c = RAISE_COST[h.rarity], r = roadOf(h), S = G.S;
  const walked = r.halls >= c.halls && r.days >= c.days, pay = S.gold >= c.gold && (S.dust ?? 0) >= c.dust, away = G.onExped(h.id) || G.listed(h.id);
  return { to: (h.rarity + 1) as Tier, c, r, walked, pay, away, ready: walked && pay && !away };
}
/** For the "Get stronger" list: what raising brings, when it can be done now. */
export const raiseReady = (h: CHero) => roadTo(h)?.ready ? { gain: gainOf(h) } : null;
const n = (x: number) => x.toLocaleString('en');
const step = (have: number, need: number, one: string, what: string) => { const ok = have >= need; return `<li class="${ok ? 'ok' : ''}"><span><b>${what}</b><em>${n(Math.min(have, need))} of ${n(need)}</em></span><i role="img" aria-label="${ok ? 'Done' : `${n(need - have)} ${one} to go`}"><s style="width:${Math.min(100, 100 * have / need)}%"></s></i></li>`; };
export function raiseHTML(h: CHero) {
  const q = roadTo(h); if (!q) return ''; const { to, c, r } = q, S = G.S, name = shortName(h.name), was = G.heroPower(h), learn = list(h).find(s => s.at === to)!, part = Math.round(100 * Math.min(1, (r.halls / c.halls + r.days / c.days) / 2));
  return `<section class="rz rz53 rz101" style="--tc:${TIER_COLOR[to]}" aria-label="The road to ${TIER[to]}"><h3>The road to ${TIER[to]}</h3>
    <ol class="r1-path" aria-hidden="true">${TIER.map((_, i) => `<li class="${i <= h.rarity ? 'on' : ''}${i === h.rarity ? ' now' : ''}${i === to ? ' next' : ''}" style="--c:${TIER_COLOR[i]};--w:${i <= h.rarity ? 100 : i === to ? part : 0}%"><i></i></li>`).join('')}</ol>
    <p class="rz-w"><span>Power <b>${was}</b> to <b class="up">${was + gainOf(h)}</b></span><span>Learns <b>${learn.name}</b></span></p>
    <ul class="rz-road">${step(r.halls, c.halls, 'halls', 'Halls cleared')}${step(r.days, c.days, 'days', 'Days in the Rift')}</ul>
    <button class="btn ${q.ready ? 'primary' : ''}" data-act="raise" ${q.ready ? '' : 'disabled'}>${q.away ? 'Away now' : !q.walked ? 'The road is not walked yet' : q.pay ? `Raise ${name}` : S.gold < c.gold ? 'Not enough gold' : 'Not enough dust'} ${chips({ gold: c.gold, dust: c.dust }, { gold: S.gold, dust: S.dust ?? 0 })}</button></section>`;
}
/** Right under the level: what the next rarity brings. A tap goes down to the block that does it. */
export function raiseStrip(h: CHero) {
  const q = roadTo(h); if (!q) return ''; const { to, c, r } = q, done = Math.min(1, r.halls / c.halls, r.days / c.days);
  return `<button class="rs42 rs53 ${q.ready ? 'ready' : ''}" data-raise-go style="--tc:${TIER_COLOR[to]};--done:${Math.round(done * 100)}%"><span>Next rarity: <b>${TIER[to]}</b><small>Learns ${list(h).find(s => s.at === to)!.name}</small></span><em>${q.ready ? 'Raise now' : `${Math.floor(done * 100)}% there`}</em></button>`;
}
export function bindRaise(m: HTMLElement, h: CHero, turn: (page: 'grow' | 'skills') => void) {
  m.querySelector<HTMLButtonElement>('[data-raise-go]')?.addEventListener('click', () => { turn('grow'); const z = m.querySelector<HTMLElement>('.rz'); z?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); z?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true }); });
  m.querySelector<HTMLButtonElement>('[data-rarity-why]')?.addEventListener('click', () => rarityPage(h.rarity));
  const b = m.querySelector<HTMLButtonElement>('[data-act="raise"]'); if (!b) return;
  b.onclick = () => {
    const S = G.S, q = roadTo(h); if (!q?.ready) return; b.disabled = true;
    S.gold -= q.c.gold; S.dust = (S.dust ?? 0) - q.c.dust; h.b0 = birthOf(h); /* what it was born as stays known */
    h.rarity = q.to; h.base += RAISE_BASE; delete h.serial; /* its number belongs to the rarity it was born with (h.born) */ fresh = { id: h.id, at: Date.now() };
    note('risen', { name: h.name, born: h.born }, { to: h.rarity });
    G.save(); sfx('epic'); track('hero_raised', { to: h.rarity }); turn('skills'); G.render(); m.querySelector('.sk li.new')?.scrollIntoView({ block: 'center' }); G.toast(`${shortName(h.name)} is ${TIER[h.rarity]} now and learned ${list(h).find(s => s.at === h.rarity)!.name}.`, 'epic');
  };
}

// ---------- what rarity is for ----------
export function rarityPage(at?: number) {
  const opens = ['The superpower and the hero\'s own trait', 'A first skill that works by itself', 'The superpower learns something new', 'A second skill that works by itself', 'Awakening: great strength after each superpower'];
  sheet('rar', () => `${closeBtn()}<div class="sh16-body rar"><h2>What rarity gives</h2><p class="sh16-line">The same hero can be of any rarity. Each step opens one more skill, adds power at once and makes every level count for more.</p>
    <ol>${TIER.map((n, i) => `<li class="${at === i ? 'me' : ''}" style="--tc:${TIER_COLOR[i]}"><div class="rar-t">${pipsHTML(i)}<b>${n}</b><span>${openSkills(i)} skills</span></div><p>${opens[i]}</p>
      <p class="rar-n"><span>${i ? `+${TIER_POW[i] + RAISE_BASE * i} power` : 'Base power'}</span><span>+${G.growOf({ rarity: i })} a level</span><span>${i ? `Superpower ${Math.round(SUPER_STEP * i * 100)}% harder` : 'Base superpower'}</span></p></li>`).join('')}</ol>
    <p class="sh16-line">A hero is raised by its own deeds: halls cleared, days in the Rift, then gold and dust. The rarity it was born with stays on its record for good.</p>
    <p class="sh16-line">The seven Legends stand apart. They come only out of a Hero chest, are born Legendary, and nobody else ever is. Each has a gift no other hero can learn.</p></div>`, () => { /* nothing to wire */ });
}
