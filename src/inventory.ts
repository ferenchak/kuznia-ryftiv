// v16 Inventory (Heroes tab, second segment): everything the guild holds in one grid with counts and rarity frames.
// Gear, ore, Rift Dust, Rift Hearts, recipe scrolls, keys and chests. Tap for a sheet: what it is, where it came
// from, and what you can do with it (Equip, Take off, Sell where allowed, Open for chests and keys).
import { G, type CItem } from './ctx';
import { ELEMENTS, RARITY, RARITY_COLOR, RARITY_TIER, RECIPES, SlotName, TIER_COLOR, slotName, type El } from './data';
import { elementIcon } from './art';
import { sfx } from './sound';
import { chipsHTML, closeBtn, esc, glyph, gridHTML, limg, segHTML, selectHTML, sheet, toggle, type Tile } from './grid';
import { GEAR_GUILDS, openSell } from './market';

// Gear upgrades live in upgrades.ts (the economy engineer's file); the item sheet links to them when it is there.
const upMod = import.meta.glob('./upgrades.ts') as Record<string, () => Promise<Record<string, unknown>>>;
let gearUp: (() => void) | null = null;
for (const k in upMod) upMod[k]().then(m => { if (typeof m.gearUpgradeSheet === 'function') gearUp = m.gearUpgradeSheet as () => void; }).catch(() => {});

const F = { kind: 'all', tiers: new Set<string>(), sort: 'rarity' };
type Kind = 'gear' | 'ore' | 'keys' | 'other';
// rname '' = not on the rarity scale (dust, Hearts, scrolls, keys, chests): no pips, no rarity chip, a neutral frame.
interface Entry { key: string; kind: Kind; name: string; rname: string; rank: number; tc: string; n: number; art: string; fact?: string; mark?: string; at: number }

const NEUTRAL = '#3a4252';
/** A saved rarity outside the table (an old save, a debug item) shows as the nearest real one, never "undefined". */
const rk = (r: number) => Math.max(0, Math.min(RARITY.length - 1, Math.round(+r || 0)));
function entries(): Entry[] {
  const S = G.S, out: Entry[] = [];
  S.items.forEach((i, at) => out.push({ key: `it:${i.id}`, kind: 'gear', name: i.name, rname: RARITY[rk(i.rarity)], rank: rk(i.rarity), tc: RARITY_COLOR[rk(i.rarity)], n: 1, at,
    art: `${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}`, fact: `+${i.power}`,
    mark: `<span class="g17-pw" aria-hidden="true">+${i.power}</span>${G.worn(i.id) ? `<span class="g17-st on" title="Worn">${G.svg('<path d="M5 12l5 5 9-10"/>', 13)}</span>` : G.listed(i.id) ? `<span class="g17-st" title="Listed">${G.svg('<path d="M3 12l9-9h8v8l-9 9zM15 8.5v.5"/>', 13)}</span>` : ''}` }));
  Object.entries(S.mats).filter(([, n]) => n > 0).forEach(([k, n]) => {
    const [el, r] = k.split(':') as [El, string];
    if (!ELEMENTS[el]) return;
    out.push({ key: `ore:${k}`, kind: 'ore', name: ELEMENTS[el].name, rname: RARITY[rk(+r)], rank: rk(+r), tc: RARITY_COLOR[rk(+r)], n, at: -1,
      art: `<span class="g16-gem" aria-hidden="true"><span class="g16-gl el" style="--ec:${ELEMENTS[el].color}">${elementIcon(el, 0, 40)}</span></span>${limg(`mat-${el}-sm`, 'g16-item', '')}` });
  });
  if (S.dust) out.push({ key: 'dust', kind: 'ore', name: 'Rift Dust', rname: '', rank: -1, tc: NEUTRAL, n: S.dust, at: -2, art: `${glyph('dust')}${limg('ic-dust-sm', 'g16-item', '')}` });
  if (S.hearts) out.push({ key: 'heart', kind: 'other', name: 'Rift Heart', rname: '', rank: -1, tc: NEUTRAL, n: S.hearts, at: -3, art: `${glyph('heart')}${limg('heart-sm', 'g16-item', '')}` });
  S.scrolls.filter(k => !S.found[k]).forEach(k => { const r = RECIPES.find(x => x.key === k); if (r) out.push({ key: `scroll:${k}`, kind: 'other', name: r.name, rname: '', rank: -1, tc: NEUTRAL, n: 1, at: -4, fact: 'Scroll', art: glyph('scroll') }); });
  if (S.bkeys) out.push({ key: 'bkey', kind: 'keys', name: 'Guild key', rname: '', rank: -1, tc: NEUTRAL, n: S.bkeys, at: -5, art: `<img class="g16-item" src="/img/v18/key-guild.webp" alt="">` });
  if (S.keys) out.push({ key: 'key', kind: 'keys', name: 'Bridge key', rname: '', rank: -1, tc: NEUTRAL, n: S.keys, at: -6, art: `<img class="g16-item" src="/img/v18/key-bridge.webp" alt="">` });
  if (S.chests) out.push({ key: 'chest', kind: 'keys', name: 'Guild chest', rname: '', rank: -1, tc: NEUTRAL, n: S.chests, at: -7, art: `${glyph('chest')}${limg('chest-sm', 'g16-item', '')}` });
  return out;
}

export function inventoryView() {
  const all = entries();
  const shown = all.filter(e => (F.kind === 'all' || e.kind === F.kind) && (!F.tiers.size || F.tiers.has(e.rname)))
    .sort(F.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : F.sort === 'new' ? (a, b) => b.at - a.at : (a, b) => b.rank - a.rank || b.n - a.n);
  const ranks = [...new Set(all.filter(e => (F.kind === 'all' || e.kind === F.kind) && e.rank >= 0).map(e => e.rank))].sort();
  const tiles: Tile[] = shown.map(e => ({ open: `data-inv="${e.key}"`, label: `${e.name}${e.n > 1 ? `, ${e.n}` : ''}${e.rname ? `, ${e.rname}` : ''}${e.key.startsWith('it:') ? `, +${S_power(e.key)} power${G.worn(e.key.slice(3)) ? ', worn' : G.listed(e.key.slice(3)) ? ', listed' : ''}` : ''}`, art: e.art, name: esc(e.name), tc: e.tc, cls: `inv ${e.kind}`,
    tier: e.rank >= 0 ? RARITY_TIER[e.rank] : undefined,
    fact: e.fact, mark: `${e.mark ?? ''}${e.n > 1 ? `<span class="gt-n">${e.n > 999 ? Math.floor(e.n / 1000) + 'k' : e.n}</span>` : ''}` }));
  return `<div class="f16"><div class="f16-row">${segHTML('ik', [['all', 'All'], ['gear', 'Gear'], ['ore', 'Ore'], ['keys', 'Keys'], ['other', 'Other']], F.kind, 'Kind')}</div>
    <div class="f16-row fade">${selectHTML('i-sort', [['rarity', 'Rarest'], ['new', 'Newest'], ['name', 'Name']], F.sort, 'Sort')}${chipsHTML('ir', ranks.map(r => [RARITY[r], RARITY[r], RARITY_COLOR[r]] as [string, string, string]), F.tiers, 'Rarity')}</div></div>
    ${gridHTML(tiles, 'Inventory', F.kind === 'all' && !F.tiers.size ? 'Empty. Runs in the Rift bring back ore and chests.' : 'Nothing here with these filters.')}`;
}
const S_power = (key: string) => G.S.items.find(i => `it:${i.id}` === key)?.power ?? 0;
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
  ore: ['Ore from the Rift and raids.', 'Smelt two to four in the Forge to make gear.'],
  dust: ['Rift Dust from runs and patrols.', 'Spent on hero levels and buildings.'],
  heart: ['A Rift Heart from a chest.', 'Add it to a smelt for a Legendary craft: quality 80+ and one Mythic ore.'],
  scroll: ['A recipe scroll from a chest.', 'Shows a recipe you have not forged yet. Forge it to add it to the Book.'],
  bkey: ['A Guild key, earned in play. Bound to you.', 'Opens a Guild chest: Common to Rare.'],
  key: ['A Bridge key, cut on the bridge and bought on the Market.', 'Opens its own chest from the fixed pool, the only source of Mythic and Legendary heroes.'],
  chest: ['A Guild chest, won from guardians. Bound to you, never sold.', 'Open it with a Guild key in the Vault.'],
};
function openEntry(key: string) {
  if (key.startsWith('it:')) return openItem(key.slice(3));
  const e0 = entries().find(e => e.key === key); if (!e0) return;
  const kind = key.startsWith('ore:') ? 'ore' : key.startsWith('scroll:') ? 'scroll' : key;
  const go: Record<string, [string, string]> = { ore: ['Open the Forge', 'forge'], dust: ['Level up heroes', 'squad'], heart: ['Open the Forge', 'forge'], scroll: ['Open the Book', 'book'], bkey: ['Open a chest', 'chests'], key: ['Open a chest', 'chests'], chest: ['Open in the Vault', 'chests'] };
  sheet('inv', () => {
    const e = entries().find(x => x.key === key) ?? { ...e0, n: 0 };
    return `${closeBtn()}<div class="sh16-art small" style="--tc:${e.tc}">${e.art}</div>
    <div class="sh16-body"><h2>${esc(e.name)}</h2><p class="sh16-facts">${e.rname ? `<span class="r" style="--tc:${e.tc}">${e.rname}</span>` : ''}<span>You have <b>${e.n.toLocaleString('en')}</b></span></p>
    <p class="sh16-line">${WHAT[kind][0]} ${WHAT[kind][1]}</p></div>
    <div class="sh16-act"><button class="btn primary big" data-act="go">${go[kind][0]}</button></div>`;
  }, m => m.querySelector<HTMLButtonElement>('[data-act="go"]')?.addEventListener('click', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.go(go[kind][1]); }));
}

/** Against what the strongest hero wears in that slot: one line, green when this piece is stronger, ember when weaker. */
function cmp(i: CItem) {
  const h = G.top3()[0] ?? G.S.heroes[0]; if (!h) return '';
  const cur = G.S.items.find(x => x.id === h.gear?.[i.slot]), d = i.power - (cur?.power ?? 0), who = esc(h.name.split(',')[0]);
  return `<p class="g17-cmp ${d > 0 ? 'up' : d < 0 ? 'down' : ''}"><b>${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</b> power for ${who}${cur ? `, against ${esc(cur.name)}` : `, who wears no ${slotName(i.slot)}`}</p>`;
}
function openItem(id: string) {
  const S = G.S;
  const body = () => {
    const i = S.items.find(x => x.id === id); if (!i) return `${closeBtn()}<p class="g16-empty">Sold.</p>`;
    const wearer = S.heroes.find(h => Object.values(h.gear ?? {}).includes(i.id)), lst = G.listed(i.id);
    const r = rk(i.rarity);
    return `${closeBtn()}<div class="sh16-art small gear" style="--tc:${RARITY_COLOR[r]}">${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}</div>
    <div class="sh16-body"><h2>${esc(i.name)}${(i as CItem & { plus?: number }).plus ? ` +${(i as CItem & { plus?: number }).plus}` : ''}</h2>
    <p class="sh16-facts"><span class="r" style="--tc:${RARITY_COLOR[r]}">${RARITY[r]}</span><span>${SlotName(i.slot)}</span><span>Power <b>+${i.power}</b></span><span>Quality ${i.quality}</span></p>
    ${i.props.length ? `<p class="sh16-line">${i.props.map(esc).join(', ')}</p>` : ''}${wearer ? '' : cmp(i)}
    <p class="sh16-from">${i.by ? (GEAR_GUILDS.includes(i.by) ? `Bought from ${esc(i.by)}` : `Forged by ${esc(i.by)}`) : 'Forged in your Furnace'}${wearer ? `. Worn by ${esc(wearer.name.split(',')[0])}` : ''}${lst ? '. Listed for sale' : ''}</p></div>
    <div class="sh16-act row">${wearer ? '<button class="btn" data-act="off">Take off</button>' : ''}<button class="btn primary" data-act="equip" ${lst ? 'disabled' : ''}>${wearer ? 'Give to another hero' : 'Equip'}</button>
      ${gearUp ? '<button class="btn" data-act="up">Upgrade</button>' : ''}${!wearer ? `<button class="btn ghost" data-act="sell">${lst ? 'Listing' : 'Sell'}</button>` : ''}</div>`;
  };
  sheet('item', body, m => {
    const i = S.items.find(x => x.id === id); if (!i) return;
    const closeThen = (f: () => void) => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(f, 240); };
    m.querySelector<HTMLButtonElement>('[data-act="off"]')?.addEventListener('click', () => { S.heroes.forEach(h => { for (const k in h.gear ?? {}) if (h.gear![k] === id) delete h.gear![k]; }); G.save(); sfx('equip'); G.render(); });
    m.querySelector<HTMLButtonElement>('[data-act="sell"]')?.addEventListener('click', () => closeThen(() => openSell(id)));
    m.querySelector<HTMLButtonElement>('[data-act="up"]')?.addEventListener('click', () => closeThen(() => gearUp?.()));
    m.querySelector<HTMLButtonElement>('[data-act="equip"]')?.addEventListener('click', () => closeThen(() => pickHero(i)));
  });
}
// Equip: choose the hero. The piece leaves its old wearer; the hero's old piece in that slot goes back to the inventory.
function pickHero(i: CItem) {
  const S = G.S;
  const heroes = S.heroes.filter(h => !G.onExped(h.id)).sort((a, b) => G.heroPower(b) - G.heroPower(a));
  sheet('pick', () => `${closeBtn()}<div class="sh16-body"><h2>Equip ${esc(i.name)}</h2><p class="sh16-facts"><span>${SlotName(i.slot)}</span><span>+${i.power} power</span></p></div>
    <ul class="pk16">${heroes.map(h => { const cur = S.items.find(x => x.id === h.gear?.[i.slot]);
      return `<li><button data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}"><span class="pk16-a">${limg(G.heroCut(h), '', '')}</span><span><b>${esc(h.name.split(',')[0])}</b><small>${cur ? (cur.id === i.id ? 'Wearing it' : `${esc(cur.name)} +${cur.power}`) : `No ${slotName(i.slot)}`}</small></span><em>${cur && cur.id !== i.id ? (i.power - cur.power >= 0 ? '+' : '') + (i.power - cur.power) : cur ? '' : '+' + i.power}</em></button></li>`; }).join('')}</ul>`,
    m => m.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => {
      const h = S.heroes.find(x => x.id === b.dataset.h); if (!h) return;
      S.heroes.forEach(o => { for (const k in o.gear ?? {}) if (o.gear![k] === i.id) delete o.gear![k]; });
      (h.gear ??= {})[i.slot] = i.id; G.save(); sfx('equip');
      m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.render(); G.toast(`${h.name.split(',')[0]} wears ${i.name}.`);
    }));
}
