// v42: how a hero's rarity and skills are shown. The ladder on the hero card (six skills, one more with each rarity),
// the block that raises a hero to the next rarity, the one-line version for the run sheet, and the page that says what
// rarity is for. The list and the numbers are in skills.ts.
import { G, type CHero } from './ctx';
import { POWERS, shortName, TIER, TIER_COLOR, type HeroClass, type Power, type Tier } from './data';
import { closeBtn, pipsHTML, sheet } from './grid';
import { chips } from './econ';
import { lookOf } from './powerfx';
import { GIFTS, isLegend } from './legends';
import { faceImg } from './avatars';
import { openSkills, RAISE_BASE, RAISE_COST, SKILLS, skillsOf, SUPER_STEP, TIER_POW } from './skills';
import { sfx } from './sound';
import { passFire, toAsh, underOath } from './flames';
import { track } from './analytics';

const LEAD: Record<HeroClass, string> = { smith: 'bor', hacker: 'lira', hunter: 'wren', oracle: 'eos', warden: 'tor', medic: 'olena', scout: 'pylyp' };
const powerOf = (h: { hid?: string; cls: HeroClass }): Power => POWERS[h.hid ?? ''] ?? POWERS[LEAD[h.cls]];
const list = (h: { hid?: string; cls: HeroClass }) => { const sp = powerOf(h); return skillsOf(h, sp, lookOf(h.hid, sp.kind).prop); };
const pic = (p: string) => p ? `<img src="/img/${p.startsWith('sk-') ? 'v42' : 'v37/pw-'}${p.startsWith('sk-') ? `/${p}` : p}.webp" alt="" width="44" height="44">` : G.svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', 24);
const lock = () => G.svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 15);
/** the hero whose newest skill was opened a moment ago: that rung lights up once */
let fresh: { id: string; at: number } | null = null;

/** v44: the gift only this Legend has. Empty for every other hero. */
export const giftHTML = (hid?: string) => isLegend(hid) ? `<section class="gift44" style="--gc:${GIFTS[hid].col}" aria-label="Gift"><img src="/img/v44/lg-${hid}.webp?v=1" alt="" width="96" height="96"><div><h3>${GIFTS[hid].name}</h3><p>${GIFTS[hid].text}</p><small>A gift no other hero can learn</small></div></section>` : '';
export function skillLadder(h: CHero, tryIt = true) {
  const sp = powerOf(h), open = openSkills(h.rarity), lit = fresh?.id === h.id && Date.now() - fresh.at < 1500;
  return `${giftHTML(h.hid)}<section class="sk" aria-label="Skills"><div class="sk-h"><h3>Skills</h3><span>${isLegend(h.hid) ? `All ${SKILLS} open from the start` : h.id ? `${open} of ${SKILLS} open` : `${SKILLS} to open`}</span><button class="sk-why" data-rarity-why>What rarity gives</button></div>
    <ol>${list(h).map((s, i) => { const on = s.at <= h.rarity, cd = Math.max(3, sp.cd - h.rarity);
      return `<li class="${on ? 'on' : 'off'} sk-${s.kind}${lit && s.at === h.rarity ? ' new' : ''}" style="--tc:${TIER_COLOR[s.at]}"><span class="sk-i" aria-hidden="true">${pic(s.pic)}</span>
        <div><b>${s.name}</b><p>${s.text}${s.kind === 'super' ? ` <span>Every ${cd}\u00a0s.</span>` : ''}</p>${on ? '' : `<small>${lock()}Opens at ${TIER[s.at]}</small>`}</div>
        ${i === 0 && tryIt && h.id && !G.onExped(h.id) ? `<button class="btn sm sp-try" data-try="${h.id}">Try it</button>` : ''}</li>`; }).join('')}</ol></section>`;
}
/** For the run sheet: the superpower in full, the other open skills by name. */
export function skillLine(h: CHero) {
  const sp = powerOf(h), l = list(h), on = l.filter(s => s.at <= h.rarity && s.kind !== 'super' && s.kind !== 'trait'), next = l.find(s => s.at > h.rarity);
  return `<div class="super"><span class="sp-ic pic" aria-hidden="true">${pic(l[0].pic)}</span><div><b>${sp.name}</b><p>${sp.text}</p><small><span>Every ${Math.max(3, sp.cd - h.rarity)}\u00a0s</span><span>${sp.passive}</span></small></div>
    ${on.length || isLegend(h.hid) ? `<ul class="sk-line">${isLegend(h.hid) ? `<li class="lg" style="--tc:${GIFTS[h.hid].col}"><img src="/img/v44/lg-${h.hid}.webp?v=1" alt="" width="44" height="44">${GIFTS[h.hid].name}</li>` : ''}${on.map(s => `<li style="--tc:${TIER_COLOR[s.at]}">${pic(s.pic)}${s.name}</li>`).join('')}</ul>` : next ? `<p class="sk-next">At ${TIER[next.at]} this hero also learns ${next.name}.</p>` : ''}</div>`;
}

// ---------- raising a hero to the next rarity ----------
/** v51: who the player chose to use up; empty means the two weakest are proposed. */
let picked: { id: string; with: string[] } = { id: '', with: [] };
const eligible = (h: CHero, keep: Set<string>) => G.S.heroes.filter(o => o.id !== h.id && o.rarity === h.rarity && !keep.has(o.id) && !G.listed(o.id) && !G.onExped(o.id) && !underOath(o));
export const keepers = () => { const keep = new Set(G.top3().map(x => x.id)); keep.add(String((G.S as unknown as { hold?: { last?: string } }).hold?.last ?? '')); return keep; };
/** Half of what their levels cost comes back; levels a bought hero came with were not paid for here. */
export const refundOf = (ms: CHero[]) => ms.reduce((a, m) => { for (let l = m.lvl0 ?? 1; l < (m.lvl ?? 1); l++) { const c = G.lvlCost({ ...m, lvl: l }); a.gold += c.gold / 2; a.dust += c.dust / 2; } return a; }, { gold: 0, dust: 0 });
/** Who can be used up for it: heroes of the same rarity who are home, not on sale and not among the three strongest. A copy of the same hero is worth two. */
export function raiseMates(h: CHero): CHero[] {
  const keep = keepers();
  const pool = eligible(h, keep), hand = picked.id === h.id ? pool.filter(o => picked.with.includes(o.id)) : []; if (hand.length) return hand;
  const twin = pool.filter(o => !!h.hid && o.hid === h.hid).sort((a, b) => G.heroPower(a) - G.heroPower(b))[0]; if (twin) return [twin];
  return pool.sort((a, b) => G.heroPower(a) - G.heroPower(b)).slice(0, 2);
}
const enough = (h: CHero, m: CHero[]) => m.length >= 2 || (m.length === 1 && !!h.hid && m[0].hid === h.hid);
/** For the "Get stronger" list: what raising brings, when it can be done now. */
export function raiseReady(h: CHero) {
  if (h.rarity >= 4 || G.onExped(h.id) || G.listed(h.id)) return null; const c = RAISE_COST[h.rarity], m = raiseMates(h), to = h.rarity + 1; if (!enough(h, m) || G.S.gold < c.gold || (G.S.dust ?? 0) < c.dust) return null;
  return { gain: TIER_POW[to] - TIER_POW[h.rarity] + RAISE_BASE + (G.growOf({ rarity: to }) - G.growOf(h)) * ((h.lvl ?? 1) - 1), names: m.map(x => shortName(x.name)).join(' and ') };
}
export function raiseHTML(h: CHero) {
  if (h.rarity >= 4) return ''; const S = G.S, to = (h.rarity + 1) as Tier, c = RAISE_COST[h.rarity], mates = raiseMates(h), ok = enough(h, mates), away = G.onExped(h.id) || G.listed(h.id), pay = S.gold >= c.gold && (S.dust ?? 0) >= c.dust;
  const learn = list(h).find(s => s.at === to)!, lvl = h.lvl ?? 1, was = G.heroPower(h), will = was + TIER_POW[to] - TIER_POW[h.rarity] + RAISE_BASE + (G.growOf({ rarity: to }) - G.growOf(h)) * (lvl - 1);
  const back = refundOf(mates), pool = eligible(h, keepers()).sort((a, b) => G.heroPower(a) - G.heroPower(b));
  const names = mates.map(m => `${shortName(m.name)} (level ${m.lvl ?? 1})`).join(' and ');
  return `<section class="rz" style="--tc:${TIER_COLOR[to]}" aria-label="Raise to ${TIER[to]}"><h3>Raise to ${TIER[to]}</h3>
    <p class="rz-w"><span>Power <b>${was}</b> to <b class="up">${will}</b></span><span>Learns <b>${learn.name}</b></span></p>
    <p class="rz-n">${ok ? `${names} ${mates.length > 1 ? 'are' : 'is'} used up and ${mates.length > 1 ? 'leave' : 'leaves'} the guild. Their gear stays with you${back.gold ? `, and half of their training comes back: ${Math.round(back.gold)} gold and ${Math.round(back.dust)} dust` : ''}.` : `Needs two more ${TIER[h.rarity]} heroes, or one copy of ${shortName(h.name)}. Your three strongest and heroes under oath are never used. Hero chests bring more.`}</p>
    ${pool.length > 1 ? `<div class="rz-pick" role="group" aria-label="Who is used up">${pool.slice(0, 12).map(o => { const on = mates.some(x => x.id === o.id); return `<button data-mate="${o.id}" aria-pressed="${on}" aria-label="${shortName(o.name)}, level ${o.lvl ?? 1}, power ${G.heroPower(o)}${h.hid && o.hid === h.hid ? ', a copy, counts for two' : ''}">${faceImg(o)}<b>${shortName(o.name)}</b><small>${h.hid && o.hid === h.hid ? 'Copy' : `Level ${o.lvl ?? 1}`}</small></button>`; }).join('')}</div>` : ''}
    <button class="btn ${ok && pay && !away ? 'primary' : ''}" data-act="raise" ${ok && pay && !away ? '' : 'disabled'}>${away ? 'Away now' : !ok ? `${mates.length} of 2 heroes ready` : 'Raise'} ${chips({ gold: c.gold, dust: c.dust }, { gold: S.gold, dust: S.dust ?? 0 })}</button></section>`;
}
/** Right under the level: what the next rarity brings. A tap goes down to the block that does it. */
export function raiseStrip(h: CHero) {
  if (h.rarity >= 4) return ''; const S = G.S, to = (h.rarity + 1) as Tier, c = RAISE_COST[h.rarity], m = raiseMates(h), ready = enough(h, m) && S.gold >= c.gold && (S.dust ?? 0) >= c.dust && !G.onExped(h.id) && !G.listed(h.id);
  return `<button class="rs42 ${ready ? 'ready' : ''}" data-raise-go style="--tc:${TIER_COLOR[to]}"><span>Next rarity: <b>${TIER[to]}</b><small>Learns ${list(h).find(s => s.at === to)!.name}</small></span><em>${ready ? 'Raise now' : 'See how'}</em></button>`;
}
export function bindRaise(m: HTMLElement, h: CHero) {
  m.querySelector<HTMLButtonElement>('[data-raise-go]')?.addEventListener('click', () => { const z = m.querySelector<HTMLElement>('.rz'); z?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); z?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true }); });
  m.querySelector<HTMLButtonElement>('[data-rarity-why]')?.addEventListener('click', () => rarityPage(h.rarity));
  m.querySelectorAll<HTMLButtonElement>('[data-mate]').forEach(q => q.onclick = () => {
    const id = q.dataset.mate!, now = raiseMates(h).map(x => x.id), twin = (x: string) => !!h.hid && G.S.heroes.find(o => o.id === x)?.hid === h.hid;
    picked = { id: h.id, with: now.includes(id) ? now.filter(x => x !== id) : twin(id) ? [id] : [...now.filter(x => !twin(x)).slice(-1), id] };
    G.render(); m.querySelector<HTMLElement>(`[data-mate="${id}"]`)?.focus({ preventScroll: true });
  });
  const b = m.querySelector<HTMLButtonElement>('[data-act="raise"]'); if (!b) return;
  b.onclick = () => {
    const S = G.S, c = RAISE_COST[h.rarity], mates = raiseMates(h); if (h.rarity >= 4 || !enough(h, mates) || S.gold < c.gold || (S.dust ?? 0) < c.dust || G.onExped(h.id)) return;
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.dataset.with = mates.map(x => x.id).join(); b.textContent = `Tap again: ${mates.map(x => shortName(x.name)).join(' and ')} ${mates.length > 1 ? 'are' : 'is'} used up`; return; }
    if (b.dataset.with !== mates.map(x => x.id).join()) { G.render(); return; } // someone left since the first tap: ask again with the new names
    delete b.dataset.armed; b.disabled = true;
    S.gold -= c.gold; const back = refundOf(mates); S.gold += Math.round(back.gold); S.dust = (S.dust ?? 0) - c.dust + Math.round(back.dust); picked = { id: '', with: [] }; passFire(mates, h); toAsh(mates, h); const gone = new Set(mates.map(x => x.id)); S.heroes = S.heroes.filter(x => !gone.has(x.id));
    h.rarity = (h.rarity + 1) as Tier; h.base += RAISE_BASE; delete h.serial; /* its number belonged to the old rarity */ fresh = { id: h.id, at: Date.now() };
    G.save(); sfx('epic'); track('hero_raised', { to: h.rarity }); G.render(); m.querySelector('.sk li.new')?.scrollIntoView({ block: 'center' }); G.toast(`${shortName(h.name)} is ${TIER[h.rarity]} now and learned ${list(h).find(s => s.at === h.rarity)!.name}.`, 'epic');
  };
}

// ---------- what rarity is for ----------
export function rarityPage(at?: number) {
  const opens = ['The superpower and the hero\'s own trait', 'A first skill that works by itself', 'The superpower learns something new', 'A second skill that works by itself', 'Awakening: great strength after each superpower'];
  sheet('rar', () => `${closeBtn()}<div class="sh16-body rar"><h2>What rarity gives</h2><p class="sh16-line">The same hero can be of any rarity. Each step opens one more skill, adds power at once and makes every level count for more.</p>
    <ol>${TIER.map((n, i) => `<li class="${at === i ? 'me' : ''}" style="--tc:${TIER_COLOR[i]}"><div class="rar-t">${pipsHTML(i)}<b>${n}</b><span>${openSkills(i)} skills</span></div><p>${opens[i]}</p>
      <p class="rar-n"><span>${i ? `+${TIER_POW[i] + RAISE_BASE * i} power` : 'Base power'}</span><span>+${G.growOf({ rarity: i })} a level</span><span>${i ? `Superpower ${Math.round(SUPER_STEP * i * 100)}% harder` : 'Base superpower'}</span></p></li>`).join('')}</ol>
    <p class="sh16-line">Raids have sealed ways with the best prizes, and each opens only for a hero of a set rarity. Raise a hero with two others of the same rarity, or one copy of the same hero.</p>
    <p class="sh16-line">The seven Legends stand apart. They come only out of a Hero chest, are Legendary from the first day, and each has a gift no other hero can learn.</p></div>`, () => { /* nothing to wire */ });
}
