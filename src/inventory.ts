// v16 Inventory (Heroes tab, second segment): everything the guild holds in one grid with counts and rarity frames.
// Gear, ore, Rift Dust, Rift Hearts, recipe scrolls, keys and chests. Tap for a sheet: what it is, where it came
// from, and what you can do with it (Equip, Take off, Sell where allowed, Open for chests and keys).
import { G, type CItem } from './ctx';
import { CLASSES, ELEMENTS, kindName, oreName, RARITY, RARITY_COLOR, RARITY_TIER, RECIPES, slotName, type El } from './data';
import { elementIcon } from './art';
import { sfx } from './sound';
import { SHARD_PIC, shards, weekText } from './keys62';
import { chipsHTML, closeBtn, esc, glyph, gridHTML, limg, segHTML, selectHTML, sheet, toggle, type Tile } from './grid';
import { GEAR_GUILDS, openSell } from './market';
import { climb, rise } from './answer69';
import { showPower } from './levelup69';
import { mergedPower } from './gearpower';
import { bindTemper, temperRow } from './temper100';
import { gearCheck, upgradeGear, itemPower, PLUS_MAX } from './upgrades';
import { chips, cx, fmtN } from './econ';
import { armPerk, perkOf } from './perks';
import { canWear, reforge } from './arsenal';
import { track } from './analytics';

// v21 gear crafting (Archero 2): three pieces for the same slot and of the same rarity merge into one of the next
// rarity. The strongest of the three is kept (its name, look and level); its base power grows into the band of its new rarity (gearpower.ts).
/** The pieces `id` can merge with: spares, never something a hero is wearing. */
export function mergeMates(id: string) {
  const S = G.S, i = S.items.find(x => x.id === id); if (!i || rk(i.rarity) >= RARITY.length - 1 || G.listed(i.id)) return [];
  return S.items.filter(x => x.id !== i.id && x.slot === i.slot && rk(x.rarity) === rk(i.rarity) && !G.listed(x.id) && !G.worn(x.id)).sort((a, b) => itemPower(a) - itemPower(b));
}
export function mergeGear(id: string) {
  const S = G.S, i = S.items.find(x => x.id === id), mates = mergeMates(id).slice(0, 2); if (!i || mates.length < 2) return null;
  // the strongest is kept; if the opened piece is worn, its wearer must be able to hold what comes out, so then it is kept itself
  const by = G.wearerOf(i.id), all = [i, ...mates].sort((a, b) => itemPower(b) - itemPower(a)), keep = by && !canWear(all[0], by) ? i : all[0], used = all.filter(x => x !== keep);
  keep.power = mergedPower(keep.power, rk(keep.rarity)); keep.rarity = (rk(keep.rarity) + 1) as typeof keep.rarity; keep.plus = Math.max(...all.map(x => x.plus ?? 0));
  for (const u of used) G.takeOff(u.id);
  reforge(keep); G.foundArm(keep); if (by && !G.wearerOf(keep.id)) G.equip(by, keep);
  S.items = S.items.filter(x => !used.some(u => u.id === x.id));
  G.save(); sfx('good'); track('gear_merged', { to: keep.rarity });
  return keep;
}
/** Merge every set of three, lowest rarity first. Returns how many merges ran. */
export function mergeAll() {
  let n = 0;
  for (let guard = 0; guard < 60; guard++) {
    const it = [...G.S.items].sort((a, b) => rk(a.rarity) - rk(b.rarity)).find(x => !G.worn(x.id) && mergeMates(x.id).length >= 2);
    if (!it || !mergeGear(it.id)) break; n++;
  }
  return n;
}


const F = { kind: 'all', tiers: new Set<string>(), sort: 'rarity' };
type Kind = 'gear' | 'ore' | 'keys' | 'other';
// rname '' = not on the rarity scale (dust, Hearts, scrolls, keys, chests): no pips, no rarity chip, a neutral frame.
interface Entry { key: string; kind: Kind; name: string; rname: string; rank: number; tc: string; n: number; art: string; fact?: string; mark?: string; at: number }

const NEUTRAL = '#3a4252';
/** A saved rarity outside the table (an old save, a debug item) shows as the nearest real one, never "undefined". */
const rk = (r: number) => Math.max(0, Math.min(RARITY.length - 1, Math.round(+r || 0)));
function entries(): Entry[] {
  const S = G.S, out: Entry[] = [];
  S.items.forEach((i, at) => out.push({ key: `it:${i.id}`, kind: 'gear', name: `${i.name}${i.plus ? ` +${i.plus}` : ''}`, rname: RARITY[rk(i.rarity)], rank: rk(i.rarity), tc: RARITY_COLOR[rk(i.rarity)], n: 1, at,
    art: `${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}`, fact: `+${itemPower(i as never)}`,
    mark: `<span class="g17-pw" aria-hidden="true">+${itemPower(i as never)}</span>${G.worn(i.id) ? `<span class="g17-st on" title="Equipped">${G.svg('<path d="M5 12l5 5 9-10"/>', 13)}</span>` : G.listed(i.id) ? `<span class="g17-st" title="Listed">${G.svg('<path d="M3 12l9-9h8v8l-9 9zM15 8.5v.5"/>', 13)}</span>` : ''}` }));
  Object.entries(S.mats).filter(([, n]) => n > 0).forEach(([k, n]) => {
    const [el, r] = k.split(':') as [El, string];
    if (!ELEMENTS[el]) return;
    out.push({ key: `ore:${k}`, kind: 'ore', name: ELEMENTS[el].name, rname: RARITY[rk(+r)], rank: rk(+r), tc: RARITY_COLOR[rk(+r)], n, at: -1,
      art: `<span class="g16-gem" aria-hidden="true"><span class="g16-gl el" style="--ec:${ELEMENTS[el].color}">${elementIcon(el, 0, 40)}</span></span>${limg(`mat-${el}-sm`, 'g16-item', '')}` });
  });
  if (S.dust) out.push({ key: 'dust', kind: 'ore', name: 'Rift Dust', rname: '', rank: -1, tc: NEUTRAL, n: S.dust, at: -2, art: `${limg('ic-dust-sm', 'g16-item', '')}` }); // v20 r8: the same diamond plate as every ore
  if (S.hearts) out.push({ key: 'heart', kind: 'other', name: 'Rift Heart', rname: '', rank: -1, tc: NEUTRAL, n: S.hearts, at: -3, art: `${glyph('heart')}${limg('heart-sm', 'g16-item', '')}` });
  S.scrolls.filter(k => !S.found[k]).forEach(k => { const r = RECIPES.find(x => x.key === k); if (r) out.push({ key: `scroll:${k}`, kind: 'other', name: r.name, rname: '', rank: -1, tc: NEUTRAL, n: 1, at: -4, fact: 'Scroll', art: glyph('scroll') }); });
  if (shards()) out.push({ key: 'shard', kind: 'keys', name: 'Key shard', rname: '', rank: -1, tc: NEUTRAL, n: shards(), at: -4, art: `<img class="g16-item" src="${SHARD_PIC}" alt="">` });
  if (S.bkeys) out.push({ key: 'bkey', kind: 'keys', name: 'Key', rname: '', rank: -1, tc: NEUTRAL, n: S.bkeys, at: -5, art: `<img class="g16-item" src="/img/v44/r-key.webp?v=1" alt="">` });
  { const g = S.gearCh ?? 0, r = Math.max(0, S.chests - g), h = S.hchest ?? 0;
    if (h) out.push({ key: 'hchest', kind: 'keys', name: 'Hero chest', rname: '', rank: -1, tc: NEUTRAL, n: h, at: -8, art: `${glyph('chest')}${limg('chest-hero-sm', 'g16-item', '')}` });
    if (g) out.push({ key: 'gchest', kind: 'keys', name: 'Gear chest', rname: '', rank: -1, tc: NEUTRAL, n: g, at: -7, art: `${glyph('chest')}${limg('chest-gear-sm', 'g16-item', '')}` });
    if (r) out.push({ key: 'chest', kind: 'keys', name: 'Resource chest', rname: '', rank: -1, tc: NEUTRAL, n: r, at: -7, art: `${glyph('chest')}${limg('chest-res-sm', 'g16-item', '')}` }); }
  return out;
}

export function inventoryView() {
  const all = entries();
  const shown = all.filter(e => (F.kind === 'all' || e.kind === F.kind) && (!F.tiers.size || F.tiers.has(e.rname)))
    .sort(F.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : F.sort === 'new' ? (a, b) => b.at - a.at : (a, b) => b.rank - a.rank || b.n - a.n);
  const ranks = [...new Set(all.filter(e => (F.kind === 'all' || e.kind === F.kind) && e.rank >= 0).map(e => e.rank))].sort();
  const tiles: Tile[] = shown.map(e => ({ open: `data-inv="${e.key}"`, label: `${e.name}${e.n > 1 ? `, ${e.n}` : ''}${e.rname ? `, ${e.rname}` : ''}${e.key.startsWith('it:') ? `, +${S_power(e.key)} power${G.worn(e.key.slice(3)) ? ', equipped' : G.listed(e.key.slice(3)) ? ', listed' : ''}` : ''}`, art: e.art, name: esc(e.name), tc: e.tc, cls: `inv ${e.kind}`,
    tier: e.rank >= 0 ? RARITY_TIER[e.rank] : undefined,
    fact: e.fact, mark: `${e.mark ?? ''}${e.n > 1 ? `<span class="gt-n">${fmtN(e.n)}</span>` : ''}` }));
  return `<div class="f16"><div class="f16-row">${segHTML('ik', [['all', 'All'], ['gear', 'Gear'], ['ore', 'Ore'], ['keys', 'Keys'], ['other', 'Other']], F.kind, 'Kind')}</div>
    ${all.length < 24 && !F.tiers.size && F.sort === 'rarity' ? '' /* v93: a small bag needs no sieve */ : `<div class="f16-row fade">${selectHTML('i-sort', [['rarity', 'Rarest'], ['new', 'Newest'], ['name', 'Name']], F.sort, 'Sort')}${chipsHTML('ir', ranks.map(r => [RARITY[r], RARITY[r], RARITY_COLOR[r]] as [string, string, string]), F.tiers, 'Rarity')}</div>`}</div>
    ${gridHTML(tiles, 'Inventory', F.kind === 'all' && !F.tiers.size ? 'Empty. Runs in the Rift bring back ore and chests.' : 'The shelf has nothing like that. Take a filter off.')}`;
}
const S_power = (key: string) => { const i = G.S.items.find(x => `it:${x.id}` === key); return i ? itemPower(i as never) : 0; }; // v96: with the levels it has, as in Gear
/** Filter ids owned by the inventory; returns false for ids it does not know. */
export function invFilter(id: string, v: string) {
  if (id === 'ik') { F.kind = v; F.tiers.clear(); } else if (id === 'ir') toggle(F.tiers, v); else if (id === 'i-sort') F.sort = v; else return false;
  return true;
}
export function bindInventory(app: HTMLElement) {
  app.querySelectorAll<HTMLButtonElement>('[data-inv]').forEach(b => b.onclick = () => { sfx('tap'); openEntry(b.dataset.inv!); });
}

// ---------- sheets ----------
const WHAT: Record<string, [string, string]> = {
  ore: ['Ore from the Rift and raids.', 'Four of one rarity make a piece of gear in the Forge.'],
  dust: ['Rift Dust from runs and patrols.', 'Spent on hero levels and buildings.'],
  heart: ['A Rift Heart from a chest.', 'With four Mythic ore it always makes a Legendary piece.'],
  scroll: ['A recipe scroll from a chest.', 'The next piece of this kind you forge is the one on the scroll.'],
  bkey: ['A key, made of ten shards. Bound to you.', 'One opens a Hero chest. A base can hold two.'],
  shard: ['A piece of a key. Bound to you.', `Ten come together into a key by themselves. ${weekText()}`],
  chest: ['A Resource chest you won. Bound to you, never sold.', 'Ore, gold, Rift Dust and sometimes a scroll. It needs no key.'],
  gchest: ['A Gear chest you won. Bound to you, never sold.', 'Two weapons or armour pieces and a relic. It needs no key.'],
  hchest: ['A Hero chest, given to you.', 'One of the ten thousand comes out of it, any rarity. It needs no key, only a place in the squad.'],
};
function openEntry(key: string) {
  if (key.startsWith('it:')) return openItem(key.slice(3));
  const e0 = entries().find(e => e.key === key); if (!e0) return;
  const kind = key.startsWith('ore:') ? 'ore' : key.startsWith('scroll:') ? 'scroll' : key;
  const go: Record<string, [string, string]> = { ore: ['Open the Forge', 'forge'], dust: ['Level up heroes', 'squad'], heart: ['Open the Forge', 'forge'], scroll: ['Open the Book', 'book'], bkey: ['Go to the Temple', 'chests'], shard: ['Go to the Temple', 'chests'], key: ['Go to the Temple', 'chests'], chest: ['Open in the Temple', 'sup:res'], gchest: ['Open in the Temple', 'sup:gear'], hchest: ['Open in the Temple', 'chests'] };
  sheet('inv', () => {
    const e = entries().find(x => x.key === key) ?? { ...e0, n: 0 };
    return `${closeBtn()}<div class="sh16-art small" style="--tc:${e.tc}">${e.art}</div>
    <div class="sh16-body"><h2>${esc(e.name)}</h2><p class="sh16-facts">${e.rname ? `<span class="r" style="--tc:${e.tc}">${e.rname}</span>` : ''}<span>You have <b>${e.n.toLocaleString('en')}</b></span></p>
    <p class="sh16-line">${WHAT[kind][0]} ${WHAT[kind][1]}</p></div>
    <div class="sh16-act"><button class="btn primary big" data-act="go">${go[kind][0]}</button></div>`;
  }, m => m.querySelector<HTMLButtonElement>('[data-act="go"]')?.addEventListener('click', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); const to = go[kind][1]; if (to.startsWith('sup:')) document.dispatchEvent(new CustomEvent('rf-supply', { detail: to.slice(4) })); else G.go(to); }));
}

/** Against what you wear in that slot: one line, green when this piece is stronger, ember when weaker. */
function cmp(i: CItem) {
  const h = G.gearHero(); if (!h || !canWear(i, h)) return `<p class="g17-cmp">Only a ${CLASSES[i.cls!].name.toLowerCase()} can use it.</p>`;
  const cur = G.S.items.find(x => x.id === G.kit(h)[i.slot]), d = itemPower(i as never) - (cur ? itemPower(cur as never) : 0);
  return `<p class="g17-cmp ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${cur ? `${esc(h.name.split(',')[0])}, instead of ${esc(cur.name)}: ` : `${esc(h.name.split(',')[0])}, empty ${slotName(i.slot)} slot: `}<b>${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</b> power</p>`;
}
const breakDust = (i: CItem) => 4 + itemPower(i as never);
let moreOpen = false; // the sheet is drawn anew after every press: what was opened stays open
/** v21: Level up and Merge, on the item itself (Archero 2): what it costs, what it gives. */
function craft(i: CItem) {
  const p = i.plus ?? 0, c = gearCheck(i as never), r = rk(i.rarity), mates = mergeMates(i.id), S = G.S;
  const ore = c.why === 'Max' ? '' : `<span class="ec-chip ore ${c.miss ? 'short' : ''}" aria-label="${c.ore} ${c.r ? 'rare ' : ''}${ELEMENTS[c.el].name.toLowerCase()} ore">${cx().matImg(c.el)}<b>${c.ore}</b></span>`;
  const up = p >= PLUS_MAX ? '<p class="cr-max">Top level: +10.</p>'
    : `<div class="cr-row"><div class="cr-t"><b>Level up to +${p + 1}</b><small>Power ${itemPower(i as never)} → ${itemPower({ ...(i as never as object), plus: p + 1 } as never)}</small></div>
      <button class="btn ${c.ok ? 'teal' : ''} cr-btn" data-act="up" aria-label="Level up to +${p + 1}${c.why ? `. ${c.why}` : ''}"><span class="cr-lbl">Level up</span>${chips({ dust: c.dust }, { dust: S.dust ?? 0 })}${ore}${c.glass ? chips({ glass: c.glass }, { glass: 0 }) : ''}</button></div>`;
  const three = [i, ...mates.slice(0, 2)], top = three.reduce((a, b) => itemPower(b as never) > itemPower(a as never) ? b : a), best = itemPower(top as never);
  const nextR = r + 1 < RARITY.length ? RARITY[r + 1] : '';
  const merge = !nextR ? `<p class="cr-max">Highest rarity: ${RARITY[r]} pieces don't merge further.</p>` : mates.length >= 2
    ? `<div class="cr-row merge"><div class="cr-t"><b>Merge into ${nextR}</b><small>Uses 2 more ${kindName(r, i.slot)} pieces. Power ${best} → ${itemPower({ ...top, power: mergedPower(top.power, r), rarity: r + 1, plus: Math.max(...three.map(x => x.plus ?? 0)) } as never)}.</small></div><button class="btn cr-btn cr-merge" data-act="merge">Merge</button></div>`
    : `<p class="cr-need">${3 - 1 - mates.length} more ${kindName(r, i.slot)} ${3 - 1 - mates.length === 1 ? 'piece' : 'pieces'} to merge into ${nextR}.</p>`;
  // v51: a piece nobody wears can go back to the furnace. One ore of its own rarity, so forging and breaking never pays by itself.
  const back = S.items.some(x => x.id === i.id) && !G.wearerOf(i.id) && !G.listed(i.id) ? `<div class="cr-row"><div class="cr-t"><b>Break down</b><small>Gives back 1 ${oreName(r, c.el)} and ${breakDust(i)} dust. The piece is gone.${i.heat ? ' Its tempering is lost too.' : ''}</small></div><button class="btn ghost cr-btn" data-act="break">Break down</button></div>` : '';
  const ready = nextR && mates.length >= 2, a = i as CItem & { plus?: number };
  // v132: what makes the piece stronger stands open; everything one only reads, and the way to break it, is one press away
  const reads = `${r < 3 && perkOf(i) ? `<p class="cr-need">${RARITY[r + 1]}: ${(i.cls ? armPerk(i.cls, (r + 1) as typeof i.rarity) : perkOf({ ...i, rarity: (r + 1) as typeof i.rarity })!).text}.</p>` : ''}${ready ? '' : merge}<p class="cr-need">Quality ${i.quality}</p><p class="cr-need">${i.by ? (GEAR_GUILDS.includes(i.by) ? `Bought from ${esc(i.by)}` : i.by === 'Temple of Keys' ? 'From the Temple of Keys' : `Forged by ${esc(i.by)}`) : i.cls ? 'Found in a chest or on a raid' : 'Made in your Forge'}</p>`;
  return `<div class="cr" aria-label="Craft">${up}${temperRow(a as never)}${ready ? merge : ''}<details class="g38-more it-more"${moreOpen ? ' open' : ''}><summary>More</summary><div class="it-in">${reads}${back}</div></details></div>`;
}
export function openItem(id: string) {
  moreOpen = false;
  const S = G.S;
  const body = () => {
    const i = S.items.find(x => x.id === id); if (!i) return `${closeBtn()}<p class="g16-empty">Sold.</p>`;
    const wearer = G.wearerOf(i.id), who = G.gearHero(), fit = !!who && canWear(i, who), lst = G.listed(i.id);
    const r = rk(i.rarity);
    return `${closeBtn()}<div class="sh16-art small gear" style="--tc:${RARITY_COLOR[r]}">${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}</div>
    <div class="sh16-body"><h2>${esc(i.name)}${(i as CItem & { plus?: number }).plus ? ` +${(i as CItem & { plus?: number }).plus}` : ''}</h2>
    <p class="sh16-facts"><span class="r" style="--tc:${RARITY_COLOR[r]}">${kindName(r, i.slot)}</span><span>Power <b>+${itemPower(i as never)}</b></span>${lst ? '<span>Listed for sale</span>' : ''}</p>
    ${perkOf(i) ? `<div class="pf" style="--tc:${RARITY_COLOR[r]}"><b>In the Rift</b><p>${perkOf(i)!.text}.</p></div>` : ''}
    ${wearer ? `<p class="sh16-from">Worn by ${esc(wearer.name.split(',')[0])}</p>` : cmp(i)}</div>
    <div class="sh16-act row">${wearer ? '<button class="btn" data-act="off">Unequip</button>' : ''}${wearer ? '' : `<button class="btn primary" data-act="equip" ${lst ? 'disabled data-why="It is listed for sale."' : !fit ? `disabled data-why="${i.cls ? `Only a ${CLASSES[i.cls].name.toLowerCase()} can use it.` : 'Nobody is at home to wear it.'}"` : ''}>Equip${fit ? ` on ${esc(who!.name.split(',')[0])}` : ''}</button>`}
      ${!wearer ? `<button class="btn ghost" data-act="sell">${lst ? 'Listing' : 'Sell'}</button>` : ''}</div>
    ${craft(i)}`;
  };
  sheet('item', body, m => {
    const i = S.items.find(x => x.id === id); if (!i) return;
    m.querySelector('.it-more')?.addEventListener('toggle', e => { moreOpen = (e.currentTarget as HTMLDetailsElement).open; });
    const closeThen = (f: () => void) => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(f, 240); };
    m.querySelector<HTMLButtonElement>('[data-act="off"]')?.addEventListener('click', () => { G.takeOff(id); G.save(); sfx('equip'); G.render(); });
    m.querySelector<HTMLButtonElement>('[data-act="sell"]')?.addEventListener('click', () => closeThen(() => openSell(id)));
    m.querySelector<HTMLButtonElement>('[data-act="up"]')?.addEventListener('click', () => { const p0 = itemPower(i as never); if (upgradeGear(i as never)) { G.render(); const b = [...document.querySelectorAll('.cr [data-act="up"], .cr .cr-max')].pop(); if (b) rise(b, `+${itemPower(i as never) - p0} power`); } else G.render(); });
    bindTemper(m, i as never, () => { G.render(); return [...document.querySelectorAll('.cr')].pop() ?? null; });
    m.querySelector<HTMLButtonElement>('[data-act="break"]')?.addEventListener('click', e => { const b = e.currentTarget as HTMLButtonElement; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again'; b.classList.add('warn51'); return; }
      if (!S.items.some(x => x.id === id) || G.wearerOf(id) || G.listed(id)) return; const el = gearCheck(i as never).el, dust = breakDust(i); S.items = S.items.filter(x => x.id !== id); cx().addMat(el, rk(i.rarity) as never, 1); S.dust = (S.dust ?? 0) + dust; G.save(); sfx('hit'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.render();
      G.toast(`${i.name} is broken down: 1 ${oreName(rk(i.rarity), el)} and ${dust} dust.`); });
    m.querySelector<HTMLButtonElement>('[data-act="merge"]')?.addEventListener('click', () => { const k = mergeGear(i.id); if (!k) return; if (k.id !== id) closeThen(() => openItem(k.id)); G.render(); G.toast(`${k.name} is now a ${kindName(rk(k.rarity), k.slot)}.`, 'epic'); });
    m.querySelector<HTMLButtonElement>('[data-act="equip"]')?.addEventListener('click', () => { const h = G.gearHero(), was = h && G.heroPower(h); if (!h || !G.equip(h, i)) return; G.save(); climb(); G.render(); closeThen(() => { showPower(h, was!, document.querySelector(`[data-pw="${CSS.escape(h.id)}"]`)); G.toast(`${h.name.split(',')[0]} wears ${i.name}. Power ${was} to ${G.heroPower(h)}.`); }); });
  });
}
