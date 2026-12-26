// v16 upgrades: many small paths with visible progress.
//  - Hero stats: attack, health and crit, ten steps each, gold and dust. The Hall of Oaths sets how many steps
//    gold can buy (2 + Hall level); a step past that costs Minisol on top.
//  - Gear: +1 to +10 on any forged item, dust and ore of the item's element (Minisol can stand in for missing ore).
//  - Guild talents: account-wide, gold and dust, a talent can't pass the guild level.
import { G } from './ctx';
import { minisolYes, climb, holdBuy, rise } from './answer69';
import { bindLevel, levelBox, showPower } from './levelup69';
import { faceImg } from './avatars';
import { cx, sheet, redraw, chips, talent, type EHero, type EItem, type Stat } from './econ';
import { glassBalance, spendGlass, premiumSheet } from './premium';
import { RECIPES, ELEMENTS, type El, type Rarity } from './data';
import { sfx } from './sound';
import { track } from './analytics';
import { QUALITY, rollTier, spinReel } from './reel';

// ---------- hero stats ----------
// v27: five directions, and every step is a roll. The reel decides the step's quality: Normal (green) adds the base
// amount, Rare (blue) twice, Mythic (purple) three times, Legendary (gold) five times. h.up counts steps (cap 10),
// h.upv holds the points the rolls gave (old saves: one point a step).
export const STEP_MAX = 10;
export const STATS: Record<Stat, { name: string; per: number; unit: string }> = {
  atk: { name: 'Attack', per: 4, unit: '%' },
  hp: { name: 'Health', per: 5, unit: '%' },
  crit: { name: 'Crit', per: 1, unit: '%' },
  aspd: { name: 'Attack speed', per: 3, unit: '%' },
  mspd: { name: 'Move speed', per: 2, unit: '%' },
};
/** Steps gold can buy, set by the Hall of Oaths. */
export const stepCap = () => Math.min(STEP_MAX, 2 + cx().bl('hall'));
export const stepCost = (next: number) => ({ gold: 30 * next * next, dust: 5 * next });
/** Minisol for a step past the Hall's cap. */
export const stepGlass = (next: number) => 20 + 5 * next;
const pts = (h: EHero, s: Stat) => h.upv?.[s] ?? h.up?.[s] ?? 0;
/** What the steps add in a run, and the power they show on the card (+1 a point). */
export function heroStats(h: EHero) {
  const a = pts(h, 'atk'), p = pts(h, 'hp'), c = pts(h, 'crit'), q = pts(h, 'aspd'), m = pts(h, 'mspd');
  return { atkMul: 1 + a * STATS.atk.per / 100, hpMul: 1 + p * STATS.hp.per / 100, crit: c * STATS.crit.per / 100,
    aspdMul: 1 + q * STATS.aspd.per / 100, mspdMul: 1 + m * STATS.mspd.per / 100, power: a + p + c + q + m };
}
function stepCheck(h: EHero, s: Stat) {
  const S = cx().S(), cur = h.up?.[s] ?? 0, next = cur + 1, cost = stepCost(next), past = next > stepCap();
  if (cur >= STEP_MAX) return { ok: false, why: 'Max', next, cost, glass: 0 };
  const glass = past ? stepGlass(next) : 0;
  const why = cx().busy(h.id) ? 'Away' : S.gold < cost.gold ? 'Need gold' : (S.dust ?? 0) < cost.dust ? 'Need dust' : glass > glassBalance() ? 'Need Minisol' : '';
  return { ok: !why, why, next, cost, glass };
}
/** Pays for a step and rolls its quality. Returns the QUALITY index, or -1 when it could not be bought. */
export function buyStep(h: EHero, s: Stat): number {
  const S = cx().S(), c = stepCheck(h, s);
  if (!c.ok) { if (c.why === 'Need Minisol') premiumSheet(); return -1; }
  if (c.glass && !spendGlass(c.glass, 'hero_step')) return -1;
  S.gold -= c.cost.gold; S.dust = (S.dust ?? 0) - c.cost.dust;
  const q = rollTier(QUALITY), had = pts(h, s);
  (h.up ??= {})[s] = c.next; (h.upv ??= {})[s] = had + QUALITY[q].k;
  cx().save(); track('hero_stat_up', { stat: s, step: c.next, glass: c.glass, quality: QUALITY[q].name });
  return q;
}
const fmt = (s: Stat, n: number) => `+${Math.round(n * STATS[s].per * 10) / 10}${STATS[s].unit}`;
/** Ten pips, each coloured by the quality its roll landed on (grey when not bought yet). */
const pips = (h: EHero, s: Stat, cap: number) => { const n = h.up?.[s] ?? 0, q = h.uq?.[s] ?? '';
  return `<span class="hu-pips" aria-hidden="true">${Array.from({ length: STEP_MAX }, (_, i) => `<i class="${i < n ? 'on' : i >= cap ? 'gl' : ''}"${i < n && q[i] ? ` style="--pc:${QUALITY[+q[i]].color}"` : ''}></i>`).join('')}</span>`; };
// The odds stay open or shut while the block is redrawn after a purchase.
let oddsOpen = false;
document.addEventListener('toggle', e => { const t = e.target as HTMLDetailsElement; if (t.classList?.contains('hu-more')) oddsOpen = t.open; }, true);
/** The hero card's upgrade block: five stat rows, each with its progress and an Upgrade button with the cost on it. */
// v37: each upgrade has its own small thing, rendered from the game's models. The thing is what gets struck when you buy.
const PIC: Record<string, string> = { atk: 'v37/pw-blade', hp: 'v44/r-heart', crit: 'v37/up-lens', aspd: 'v37/pw-hammer', mspd: 'v37/up-boot', gold: 'v44/r-gold', dust: 'v44/r-dust', regen: 'v37/up-glass', cap: 'v44/r-energy', patrol: 'v37/pw-lantern', raid: 'v37/up-wheel', build: 'v44/r-hammer', call: 'v44/r-key', fire: 'v52/flame' };
const pic = (k: string) => `<span class="up-pic" aria-hidden="true"><img src="/img/${PIC[k]}.webp?v=1" alt=""></span>`;
/** The one moment of the sheet: the bought row's picture is struck and lights up. */
function struck(row: Element | null | undefined) {
  if (!row) return; const p = row.querySelector<HTMLElement>('.up-pic, .gu-art'); if (!p || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  p.animate([{ transform: 'scale(1)' }, { transform: 'scale(.78, .7) translateY(5px)', offset: 0.18 }, { transform: 'scale(1.32) rotate(-7deg)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' });
  row.classList.remove('lit'); void (row as HTMLElement).offsetWidth; row.classList.add('lit');
}
export function heroUpgradeBlock(h: EHero): string {
  const S = cx().S(), cap = stepCap();
  return `<div class="hu" data-hu="${h.id}">${(Object.keys(STATS) as Stat[]).map(s => {
    const st = STATS[s], n = h.up?.[s] ?? 0, c = stepCheck(h, s);
    const cost = c.why === 'Max' ? '' : chips({ gold: c.cost.gold, dust: c.cost.dust, glass: c.glass }, { gold: S.gold, dust: S.dust ?? 0, glass: glassBalance() });
    return `<div class="hu-row c">${pic(s)}<span class="hu-name">${st.name} <b>${fmt(s, pts(h, s))}</b>${c.why === 'Max' ? '' : `<span class="hu-next"><span aria-label="to at least">→</span> <b>${fmt(s, pts(h, s) + 1)}</b></span>`}<small>${n}/${STEP_MAX}</small></span>${pips(h, s, cap)}
      <button class="btn sm hu-buy ${c.ok ? 'teal' : ''}" data-hu-buy="${s}" ${c.why === 'Max' || c.why === 'Away' ? 'disabled' : ''} aria-label="${c.why === 'Max' ? `${st.name} at max` : `Roll an upgrade for ${st.name.toLowerCase()}${c.glass ? `, past the Hall's cap of ${cap}` : ''}${c.why ? `. ${c.why}` : ''}`}">${c.why === 'Max' ? 'Max' : `<b>Upgrade</b>${cost}`}</button></div>`;
  }).join('')}<details class="hu-more" ${oddsOpen ? 'open' : ''}><summary>A lucky strike counts more</summary><p class="hu-odds" aria-label="Each upgrade rolls its quality: Normal 66%, Rare 24% counts double, Mythic 8% counts three times, Legendary 2% counts five times">${QUALITY.map(q => `<span style="--gc:${q.color}"><i></i>${q.name} ${q.k > 1 ? `×${q.k}, ` : ''}${q.w}%</span>`).join('')}</p></details></div>`;
}
/** Plays the reel for a bought step over the whole screen, then resolves. */
export function upgradeReel(title: string, s: Stat, q: number, total: number, art = ''): Promise<void> {
  const ov = document.createElement('div'); ov.className = 'rl-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', `${title} upgrade`);
  ov.innerHTML = `<div class="rl-box">${art ? `<span class="rl-ava">${cx().img(art, '', '')}</span>` : ''}<h2>${title}</h2><p class="rl-stat">${STATS[s].name} ${fmt(s, total - QUALITY[q].k)}</p><div class="rl-host"></div><p class="rl-out" aria-live="polite"></p><button class="btn primary" hidden>Take it</button></div>`;
  document.body.appendChild(ov); cx().bindArt(ov);
  const out = ov.querySelector<HTMLElement>('.rl-out')!, ok = ov.querySelector<HTMLButtonElement>('.btn')!, Q = QUALITY[q];
  return new Promise(res => {
    spinReel(ov.querySelector<HTMLElement>('.rl-host')!, QUALITY, q).then(() => {
      sfx(q >= 2 ? 'epic' : q ? 'good' : 'equip');
      out.style.setProperty('--wc', Q.color);
      out.innerHTML = `<b>${Q.name}${Q.k > 1 ? ` ×${Q.k}` : ''}</b>${STATS[s].name} ${fmt(s, total - Q.k)} → ${fmt(s, total)}`;
      ok.hidden = false; ok.focus();
      const close = () => { ov.classList.add('closing'); setTimeout(() => ov.remove(), 200); res(); };
      ok.onclick = close; ov.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
    });
  });
}
/** Wires the block's buttons. `rerender` redraws whatever holds the block (a card, a sheet). */
export function bindHeroUpgrades(root: ParentNode, h: EHero, rerender: (stat?: Stat) => void) {
  root.querySelectorAll<HTMLButtonElement>(`[data-hu="${h.id}"] [data-hu-buy]`).forEach(b => b.onclick = async () => {
    const s = b.dataset.huBuy as Stat, c = stepCheck(h, s); if (c.ok && c.glass && !minisolYes(b, `${h.id}:${s}:${c.next}`, c.glass)) return;
    await buy(b);
  });
  // v69: an ordinary step is answered on the spot, so a hand can keep a rhythm; the reel comes out only for a Mythic or Legendary one.
  const buy = async (b: HTMLElement) => {
    const s = b.dataset.huBuy as Stat, was = cx().heroPower(h), q = buyStep(h, s);
    if (q >= 0) {
      const u = (h.uq ??= {}); u[s] = (u[s] ?? '') + q; cx().save(); const Q = QUALITY[q], here = () => [...document.querySelectorAll(`[data-hu="${h.id}"] [data-hu-buy="${s}"]`)].pop();
      if (q >= 2) await upgradeReel(h.name.split(',')[0], s, q, pts(h, s), cx().heroArt(h));
      rerender(s); climb(q ? 'good' : 'equip'); requestAnimationFrame(() => showPower(h as never, was, here(), q ? `${Q.name}, +${Q.k} power` : undefined, q ? Q.color : undefined));
    } else { const c = stepCheck(h, s); if (c.why && c.why !== 'Need Minisol') cx().toast(c.why === 'Need gold' ? `Needs ${c.cost.gold - cx().S().gold} more gold.` : c.why === 'Need dust' ? `Needs ${c.cost.dust - (cx().S().dust ?? 0)} more dust.` : c.why, 'warn'); }
    return q;
  };
  holdBuy(root, '[data-hu-buy]', b => { if (!stepCheck(h, b.dataset.huBuy as Stat).ok || stepCheck(h, b.dataset.huBuy as Stat).glass || document.querySelector('.rl-ov')) return false; void buy(b); return true; }); // held, it never spends Minisol
}

// ---------- gear ----------
export const PLUS_MAX = 10;
export const itemEl = (it: EItem): El => (RECIPES.find(r => r.name === it.name)?.key.split('+')[0] as El) ?? 'iron';
/** Upgraded power: +8% of the item's power per level, and never less than 1: before v69 a level on a weak piece could bring nothing. */
export const itemPower = (it: EItem) => it.power + Math.max(it.plus ?? 0, Math.round(it.power * 0.08 * (it.plus ?? 0))) + 4 * (it.heat ?? 0); // v100: 4 for every tempering (temper100.ts)
export function gearCost(it: EItem) {
  const next = (it.plus ?? 0) + 1;
  return { next, dust: 6 + 6 * next, el: itemEl(it), r: (next <= 5 ? 0 : 1) as Rarity, ore: 1 + Math.floor(next / 3) };
}
/** Minisol per missing piece of ore. */
export const ORE_GLASS = 8;
export function gearCheck(it: EItem) {
  const S = cx().S(), c = gearCost(it), have = cx().oreHave(c.el, c.r), miss = Math.max(0, c.ore - have);
  if ((it.plus ?? 0) >= PLUS_MAX) return { ...c, ok: false, why: 'Max', miss, glass: 0 };
  const glass = miss * ORE_GLASS;
  const why = (S.dust ?? 0) < c.dust ? 'Need dust' : glass > glassBalance() ? 'Need Minisol' : '';
  return { ...c, ok: !why, why, miss, glass };
}
export function upgradeGear(it: EItem) {
  const S = cx().S(), c = gearCheck(it);
  if (!c.ok) { if (c.why === 'Need Minisol') premiumSheet(); else if (c.why === 'Need dust') cx().toast(`Needs ${c.dust - (S.dust ?? 0)} more dust.`, 'warn'); return false; }
  if (c.glass && !spendGlass(c.glass, 'gear_upgrade')) return false;
  S.dust = (S.dust ?? 0) - c.dust; cx().takeOre(c.el, c.r, c.ore - c.miss);
  it.plus = c.next; cx().save(); climb(); track('gear_upgraded', { plus: c.next, glass: c.glass });
  return true;
}
function gearRow(it: EItem) {
  const S = cx().S(), c = gearCheck(it), p = it.plus ?? 0;
  const cost = c.why === 'Max' ? '' : `${chips({ dust: c.dust }, { dust: S.dust ?? 0 })}<span class="ec-chip ore ${c.miss ? 'short' : ''}" aria-label="${c.ore} ${c.r ? 'rare ' : ''}${ELEMENTS[c.el].name.toLowerCase()} ore">${cx().matImg(c.el)}<b>${c.ore}</b></span>${c.glass ? chips({ glass: c.glass }, { glass: glassBalance() }) : ''}`;
  return `<li class="gu-row r${it.rarity}"><span class="gu-art">${cx().img(cx().itemArt(it.icon), '', '')}</span>
    <span class="gu-txt"><b>${it.name}${p ? ` <em>+${p}</em>` : ''}</b><small>Power <b class="tl-v">${itemPower(it)}</b>${p < PLUS_MAX ? ` <span class="ec-arrow" aria-label="to">→</span> <b class="tl-v ec-next">${itemPower({ ...it, plus: p + 1 })}</b>` : ''}</small></span>
    <button class="btn sm gu-buy ${c.ok ? 'teal' : ''}" data-gu="${it.id}" ${c.why === 'Max' ? 'disabled' : ''} aria-label="${c.why === 'Max' ? `${it.name} at +10` : `Upgrade ${it.name} to +${p + 1}${c.why ? `. ${c.why}` : ''}`}">${c.why === 'Max' ? 'Max' : `<b>Level up</b><span class="ec-chips">${cost}</span>`}</button></li>`;
}

// ---------- guild talents ----------
export const TALENT_MAX = 10;
export const TALENTS: { id: string; name: string; v: (l: number) => string; unit: string }[] = [
  { id: 'gold', name: 'Rich seams', v: l => `+${5 * l}%`, unit: 'gold from rooms' },
  { id: 'dust', name: 'Dust sieve', v: l => `+${6 * l}%`, unit: 'dust from runs' },
  { id: 'regen', name: 'Quick breath', v: l => fmtMinSec(12 * 60 - 30 * l), unit: 'per energy point' },
  { id: 'cap', name: 'Deep reserves', v: l => `+${l}`, unit: 'energy cap' },
  { id: 'patrol', name: 'Long watch', v: l => `${12 + l}\u00a0h`, unit: 'of patrol' },
  { id: 'raid', name: 'Sure roads', v: l => `+${8 * l}%`, unit: 'raid gold and dust' },
  { id: 'build', name: 'Quick hands', v: l => l ? `\u2212${4 * l}%` : '0%', unit: 'building time' },
  { id: 'call', name: 'Clear call', v: l => l ? `${2 * l}%` : '0%', unit: 'chance of a second key shard' },
  { id: 'fire', name: 'Deep fire', v: l => `${50 + 5 * l}%`, unit: 'of training back from a burned hero' },
];
const talentFx = (d: (typeof TALENTS)[number], l: number) => `${d.v(l)} ${d.unit}`;
const fmtMinSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const talentCost = (next: number) => ({ gold: 100 * next * next, dust: 40 * next * next });
function talentCheck(id: string) {
  const S = cx().S(), l = talent(id), next = l + 1, c = talentCost(next);
  if (l >= TALENT_MAX) return { ok: false, why: 'Max', next, c };
  const why = next > cx().level() ? `Needs base level ${next}` : S.gold < c.gold ? 'Need gold' : (S.dust ?? 0) < c.dust ? 'Need dust' : '';
  return { ok: !why, why, next, c };
}
export function buyTalent(id: string) {
  const S = cx().S(), t = talentCheck(id); if (!t.ok) return false;
  S.gold -= t.c.gold; S.dust = (S.dust ?? 0) - t.c.dust; (S.talents ??= {})[id] = t.next;
  cx().save(); climb(); track('talent_up', { talent: id, level: t.next }); return true;
}
function talentRow(d: (typeof TALENTS)[number]) {
  const S = cx().S(), l = talent(d.id), t = talentCheck(d.id), lock = t.why.startsWith('Needs');
  return `<li class="tl-row">${pic(d.id)}<span class="tl-txt"><b>${d.name}<em>${l}/${TALENT_MAX}</em></b><small>${l < TALENT_MAX ? `<b class="tl-v">${d.v(l)}</b> <span class="ec-arrow" aria-label="to">→</span> <b class="tl-v ec-next">${d.v(l + 1)}</b> ${d.unit}` : talentFx(d, l)}</small>
      <span class="tl-bar" aria-hidden="true"><i style="width:${l * 10}%"></i></span></span>
    <button class="btn sm ${t.ok ? 'teal' : ''}" data-tl="${d.id}" ${t.why === 'Max' || lock ? 'disabled' : ''} aria-label="${t.why === 'Max' ? `${d.name} at max` : lock ? `${d.name}: ${t.why.replace('Needs', 'needs')}` : `Learn ${d.name} level ${t.next}${t.why ? `. ${t.why}` : ''}`}">${t.why === 'Max' ? 'Max' : lock ? `Needs level ${t.next}` : `<b>Learn</b>${chips({ gold: t.c.gold, dust: t.c.dust }, { gold: S.gold, dust: S.dust ?? 0 })}`}</button></li>`;
}

// ---------- the Upgrades sheet ----------
type UTab = 'heroes' | 'gear' | 'talents';
/** Upgrades in one place: hero stats, gear levels and guild talents. Opens on a tab, optionally on one hero. */
export function upgradesSheet(start: UTab = 'heroes', heroId?: string) {
  let t: UTab = start, hid = heroId;
  const body = () => {
    const S = cx().S(), heroes = S.heroes.filter(h => !(h as { hire?: number }).hire).sort((a, b) => cx().heroPower(b) - cx().heroPower(a));
    const h = heroes.find(x => x.id === hid) ?? heroes[0]; hid = h?.id;
    const seg = (k: UTab, l: string) => `<button role="tab" class="${t === k ? 'on' : ''}" aria-selected="${t === k}" data-ut="${k}">${l}</button>`;
    const inner = t === 'heroes' ? (h ? `<div class="up-stage" data-fig="${h.id}">${cx().img(cx().heroArt(h).replace(/^h-(.*?)(-sm)?$/, 'c-$1'), 'up-cut', '')}<p class="up-who"><b>${h.name.split(',')[0]}</b><span>Power <b data-pw="${h.id}">${cx().heroPower(h)}</b></span></p></div><div class="up-heroes" role="listbox" aria-label="Hero">${heroes.slice(0, 16).map(x => `<button role="option" class="up-h ${x.id === hid ? 'on' : ''}" aria-selected="${x.id === hid}" data-uh="${x.id}" aria-label="${x.name}, power ${cx().heroPower(x)}">${faceImg(x)}<b>${cx().heroPower(x)}</b></button>`).join('')}</div>
        ${levelBox(h as never)}${heroUpgradeBlock(h)}` : '<p class="ec-line">No heroes yet.</p>')
      : t === 'gear' ? (S.items.length ? `<ul class="gu-list">${[...S.items].sort((a, b) => itemPower(b) - itemPower(a)).map(gearRow).join('')}</ul><p class="hu-note">Each level adds 8% of the item's power, at least 1. Missing ore can be paid with Minisol, ${ORE_GLASS} a piece.</p>` : '<p class="ec-line">Make gear at the Forge first.</p>')
      : `<ul class="tl-list">${TALENTS.map(talentRow).join('')}</ul>`;
    return `<div class="ec-body"><div class="up-seg" role="tablist" aria-label="Upgrades">${seg('heroes', 'Heroes')}${seg('gear', 'Gear')}${seg('talents', 'Talents')}</div>${inner}</div>`;
  };
  const { m } = sheet('up-sheet', 'Upgrades', body());
  const again = (focus?: string) => { redraw(m, body(), focus); bindAll(); cx().render(); if (focus) struck(m.querySelector(focus)?.closest('.hu-row, .gu-row, .tl-row')); };
  const gear = (id: string) => { const it = cx().S().items.find(x => x.id === id), was = it && itemPower(it); if (!it || !upgradeGear(it)) return false; again(`[data-gu="${id}"]`); const e = m.querySelector(`[data-gu="${id}"]`); if (e) rise(e, `+${itemPower(it) - was!} power`); return true; };
  const learn = (id: string) => { if (!buyTalent(id)) return false; const d = TALENTS.find(x => x.id === id)!; again(`[data-tl="${id}"]`); const e = m.querySelector(`[data-tl="${id}"]`); if (e) rise(e, talentFx(d, talent(id))); return true; };
  const bindAll = () => {
    m.querySelectorAll<HTMLButtonElement>('[data-ut]').forEach(b => b.onclick = () => { t = b.dataset.ut as UTab; sfx('tap'); redraw(m, body(), `[data-ut="${t}"]`); bindAll(); });
    m.querySelectorAll<HTMLButtonElement>('[data-uh]').forEach(b => b.onclick = () => { hid = b.dataset.uh; sfx('tap'); redraw(m, body(), `[data-uh="${hid}"]`); bindAll(); });
    const h = cx().S().heroes.find(x => x.id === hid);
    if (h) { bindHeroUpgrades(m, h, s => again(s ? `[data-hu-buy="${s}"]` : '[data-hu-buy]')); bindLevel(m, h as never, () => again(`[data-lv69="${h.id}"]`), () => { m.querySelector<HTMLElement>('[data-close]')?.click(); setTimeout(() => G.buildingSheet('hall'), 240); }); }
    m.querySelectorAll<HTMLButtonElement>('[data-gu]').forEach(b => b.onclick = () => { const it = cx().S().items.find(x => x.id === b.dataset.gu), c = it && gearCheck(it); if (c?.ok && c.glass && !minisolYes(b, `${it!.id}:${c.next}`, c.glass)) return; gear(b.dataset.gu!); });
    holdBuy(m, '[data-gu]', b => { const it = cx().S().items.find(x => x.id === b.dataset.gu), c = it && gearCheck(it); return !!c?.ok && !c.glass && gear(it!.id); });
    m.querySelectorAll<HTMLButtonElement>('[data-tl]').forEach(b => b.onclick = () => { if (!learn(b.dataset.tl!)) { sfx('bad'); cx().toast('Not enough gold or dust yet.', 'warn'); } });
    holdBuy(m, '[data-tl]', b => learn(b.dataset.tl!));
  };
  bindAll();
}
/** Opens the gear tab (for an item button in the forge or the hero card). */
export const gearUpgradeSheet = () => upgradesSheet('gear');
