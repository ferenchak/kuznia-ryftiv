// v16 Heroes tab: "Heroes | Inventory". The heroes side is the shared grid: painted art only (tier frame, short name,
// level). Heroes not found yet sit in the grid dark and desaturated with a small lock: no glow, no rim.
// Everything else (stats, power, gear, superpower, description, 3D) lives in the hero card that opens on tap.
import { five, isMarshal } from './five59';
import { roomPicture } from './rooms47';
import { ARM_BONUS, ARSENAL, armIcon, armKey, foundArms } from './arsenal';
import { RARITY } from './data';
import { GIFTS, isLegend, LEGENDS } from './legends';
import type { CItem } from './ctx';
import { G, type CHero } from './ctx';
import { CLASSES, HEROES, HERO_KIN, RARITY_COLOR, RARITY_TIER, SlotName, TIER, TIER_COLOR, type HeroClass } from './data';
import { sfx } from './sound';
import { keySheet } from './vaulthall';
import { faceImg } from './avatars';
import { track } from './analytics';
import { ROLE, type Role } from './clash5';
import { roleLine, ROLES } from './roles60';
import { bindFilters, chipsHTML, classMark, closeBtn, esc, glyph, gridHTML, limg, segHTML, selectHTML, sheet, toggle, type Tile } from './grid';
import { inventoryView, bindInventory, invFilter, mergeMates } from './inventory';
import { itemPower } from './upgrades';
import { cx } from './econ';
import { bindRaise, raiseHTML, raiseStrip, rarityPage, skillLadder } from './skillview';
import { armPerk } from './perks';
import { bindTies, tiesHTML } from './ties';
import { bindHolder, flameStrip, recordHTML, rollSheet } from './holder';
import { flameRow, openPyre, pyrePictures } from './pyre';
import { keepPicture } from './rooms47';
import { speak } from './voices';
import { castHTML, lookCss, paintCasts } from './cast';
import { landHTML } from './marshals60';
import { bindRoad, roadBox } from './lands65';
import { sealSVG } from './seal';
import { bindSeal, bindTen, fullName, hall53, numberHTML, personHTML, tenHTML } from './ten';
import { flamesOf } from './flames';
const ip = (x: Parameters<typeof itemPower>[0]) => itemPower(x), ipOf = (x?: Parameters<typeof itemPower>[0]) => x ? itemPower(x) : 0;
import { payWith } from './calling';
import { shardsText } from './keys62';
import { hireSheet } from './hire';
import { bindSquad, lookAtMarshal, squadHTML } from './squad59';
import { openPost, postCard, postLine } from './posts';

// Hero upgrades (upgrades.ts, the economy engineer's file) are optional at build time; if the file exports
// heroUpgradeBlock / bindHeroUpgrades, the hero card shows that block.
const upMod = import.meta.glob('./upgrades.ts') as Record<string, () => Promise<Record<string, unknown>>>;
let up: { heroUpgradeBlock?: (h: CHero) => string; bindHeroUpgrades?: (root: ParentNode, h: CHero, rerender: () => void) => void } | null = null;
for (const k in upMod) upMod[k]().then(m => { up = m as typeof up; }).catch(() => {});

/** v21: other screens open the Heroes tab straight on Gear. */
export const openGear = () => { F.seg = 'gear'; };
const F = { seg: 'squad', show: 'guild', tiers: new Set<string>(), cls: 'all', sort: 'power' };
const SLOTS = ['weapon', 'armor', 'amulet', 'tool'] as const;
const short = (n: string) => n.split(',')[0];

export function heroesView() {
  const seg = segHTML('hs', [['squad', 'Squad'], ['gear', 'Gear'], ['heroes', 'Heroes'], ['inv', 'Inventory']], F.seg, 'Squad, gear, heroes or inventory');
  return `<div class="vhead hg16-head"><h1 class="sr-only">${F.seg === 'squad' ? 'Squad' : F.seg === 'gear' ? 'Gear' : F.seg === 'heroes' ? 'Heroes' : 'Inventory'}</h1>${seg}</div>
  ${F.seg === 'squad' ? squadHTML() : F.seg === 'gear' ? gearSide() : F.seg === 'heroes' ? heroesSide() : inventoryView()}`;
}

// v36 Gear: every hero wears their own four pieces. The rail on top picks the hero (the one who goes into the Rift comes
// first); under the hero hangs the arsenal of their trade, four weapons to collect. The hero stands in the middle with weapon and armour on the left, amulet and tool on the right; your gear lies below.
let rackOpen = false; // v47: on a phone the weapon list is one row until it is tapped
function gearSide() {
  const S = G.S, h = G.gearHero(), kit = G.kit(h), pr = [G.riftHero()].filter((x): x is CHero => !!x);
  const slot = (k: typeof SLOTS[number]) => {
    const it = S.items.find(x => x.id === kit[k]);
    const top = h && G.bestFor(h, k), better = !!top && ip(top) > (it ? ip(it) : 0);
    return `<button class="gr-slot ${it ? 'on' : ''}" data-slot="${k}" style="${it ? `--tc:${RARITY_COLOR[it.rarity]}` : ''}" aria-label="${SlotName(k)}: ${it ? `${esc(it.name)}, +${ip(it)} power` : 'empty'}${better ? ', a stronger piece is ready' : ''}">
      <span class="gr-art">${it ? limg(`item-${it.icon}-sm`, '', '') : glyph(k === 'armor' ? 'armor' : k)}</span>
      <span class="gr-cap"><small>${SlotName(k)}</small><b>${it ? `+${ip(it)}` : 'Empty'}</b></span>${better ? '<i class="gr-up" aria-hidden="true"></i>' : ''}</button>`;
  };
  const gearPow = SLOTS.reduce((a, k) => a + ipOf(S.items.find(x => x.id === kit[k])), 0);
  const mine = (id: string) => !!h && G.wearerOf(id)?.id === h.id, fits = (i: CItem) => !i.cls || i.cls === h?.cls;
  const items = [...S.items].sort((a, b) => +mine(b.id) - +mine(a.id) || +fits(b) - +fits(a) || ip(b) - ip(a));
  const tiles: Tile[] = items.map(i => ({ open: `data-inv="it:${i.id}"`, label: `${i.name}, ${SlotName(i.slot)}, +${ip(i)} power${i.cls ? `, only for a ${CLASSES[i.cls].name.toLowerCase()}` : ''}${G.worn(i.id) ? `, worn by ${short(G.wearerOf(i.id)!.name)}` : ''}`,
    art: `${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}`, name: `${esc(i.name)}${i.plus ? ` +${i.plus}` : ''}`, tc: RARITY_COLOR[i.rarity], cls: `inv gear ${mine(i.id) ? 'worn' : ''} ${fits(i) ? '' : 'nofit'}`, tier: RARITY_TIER[i.rarity],
    fact: `+${ip(i)}`, mark: mine(i.id) ? `<span class="g17-st on" title="Equipped">${G.svg('<path d="M5 12l5 5 9-10"/>', 13)}</span>` : G.worn(i.id) ? `<span class="gr-by" title="Worn by ${esc(short(G.wearerOf(i.id)!.name))}">${faceImg(G.wearerOf(i.id)!)}</span>` : '' }));
  const canMerge = S.items.some(x => !G.worn(x.id) && mergeMates(x.id).length >= 2);
  const canBetter = !!h && SLOTS.some(k => { const t = G.bestFor(h, k); return !!t && ip(t) > ipOf(S.items.find(y => y.id === kit[k])); });
  const rail = [...pr, ...[...S.heroes].filter(x => !pr.includes(x)).sort((a, b) => G.heroPower(b) - G.heroPower(a))];
  const got = h ? foundArms(S.arms, h.cls) : 0, trade = h ? CLASSES[h.cls].name.toLowerCase() : '';
  const rack = h ? `<details class="ar" ${innerWidth >= 1000 || rackOpen ? 'open' : ''}><summary class="ar-t"><b>${CLASSES[h.cls].name} weapons</b><span>${got} of 4 found</span></summary>
    <ul class="ar42">${([0, 1, 2, 3] as const).map(r => { const has = (S.arms ?? []).includes(armKey(h.cls, r)), on = S.items.find(x => x.id === kit.weapon), held = on?.cls === h.cls && on.rarity === r; return `<li class="${has ? 'on' : ''} ${held ? 'held' : ''}" style="--tc:${RARITY_COLOR[r]}"><span>${limg(`item-${armIcon(h.cls, r)}-sm`, '', '')}</span><div><b>${ARSENAL[h.cls][r]}</b><small>${armPerk(h.cls, r).text}</small></div><em>${held ? 'In hand' : has ? 'Found' : RARITY[r]}</em></li>`; }).join('')}</ul>
    <p class="ar-n">${got === 4 ? `The set is whole: every ${trade} has +${4 * ARM_BONUS} power.` : `Gear chests hold them. Each one found gives every ${trade} +${ARM_BONUS} power for good.`}</p></details>` : '';
  return `<section class="gr" aria-label="Your gear">
    ${rail.length > 1 ? `<div class="gr-rail" role="radiogroup" aria-label="Whose gear">${rail.map(x => `<button role="radio" aria-checked="${x === h}" class="${x === h ? 'on' : ''} ${pr.includes(x) ? 'in' : ''}" data-gh="${x.id}" style="--tc:${TIER_COLOR[x.rarity]}" aria-label="${esc(short(x.name))}, power ${G.heroPower(x)}${x === pr[0] ? ', goes into the Rift' : ''}"><span>${castHTML(x, 'face')}</span><b>${G.heroPower(x)}</b></button>`).join('')}</div>` : ''}
    <div class="gr-doll" style="--tc:${h ? TIER_COLOR[h.rarity] : '#3a4252'}">
      <div class="gr-col">${slot('weapon')}${slot('armor')}</div>
      <div class="gr47-room" aria-hidden="true">${roomPicture('heroes')}</div>
      <div class="gr-hero">${h ? `<span class="g16-bd" aria-hidden="true"></span>${h.rarity ? `<span class="rl43 r${h.rarity}" aria-hidden="true"></span>` : ''}${castHTML(h, 'big', 'gr-cut')}<button class="gr-say" aria-label="Talk to ${esc(short(h.name))}"></button>` : ''}
        <p class="gr-pow">Power <b>${h ? G.heroPower(h) : 0}</b></p>${h ? `<button class="gr-who" data-hero="${h.id}">${esc(short(h.name))}</button>` : ''}</div>
      <div class="gr-col">${slot('amulet')}${slot('tool')}</div>
    </div>
    <div class="gr-foot"><p class="gr-line">${gearPow ? `Gear gives ${h ? esc(short(h.name)) : ''} <b>+${gearPow}</b> power.` : 'Each hero wears their own gear.'}</p>
    ${canBetter ? `<button class="btn primary gr-best" id="autoeq">Equip best</button>` : ''}${canMerge ? `<button class="btn teal gr-best" id="mergeall">Merge all spares</button>` : ''}</div>
    <div class="gr-bag">${gridHTML(tiles, 'Your gear', 'No gear yet. Bring ore back from the Rift and forge it.')}</div>
    ${rack}
    ${!S.items.length && G.bl('furnace') ? `<button class="btn primary gr-best" ${S.flags.gate && !S.flags['u-forge'] ? 'data-tab="rift">Enter the Rift' : 'data-tab="forge">Open the Forge'}</button>` : ''}
  </section>`;
}

const giftMark = (id: keyof typeof GIFTS) => `<img class="lg44-m" src="/img/v44/lg-${id}.webp?v=1" alt="" width="30" height="30" loading="lazy">`;
function heroesSide() {
  const S = G.S, mine = new Set(five().map(h => h.id));
  const owned = S.heroes.filter(h => (!F.tiers.size || F.tiers.has(String(h.rarity))) && (F.cls === 'all' || h.cls === F.cls || ROLE[h.cls] === F.cls));
  owned.sort(F.sort === 'tier' ? (a, b) => b.rarity - a.rarity || G.heroPower(b) - G.heroPower(a) : F.sort === 'level' ? (a, b) => (b.lvl ?? 1) - (a.lvl ?? 1) : F.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => G.heroPower(b) - G.heroPower(a));
  const have = new Set(S.heroes.map(h => h.hid));
  const missing = F.show === 'ten' ? HEROES.filter(d => !have.has(d.id)) : [];
  const legends = missing.filter(d => isLegend(d.id)), rest = missing.filter(d => !isLegend(d.id)), legendsHave = LEGENDS.filter(d => have.has(d.id)).length;
  const lockTile = (d: (typeof HEROES)[number]): Tile => ({ open: `data-lock="${d.id}"`, label: `${short(d.name)}, ${CLASSES[d.cls].name}${isLegend(d.id) ? ', Legend' : ''}, not found yet`, locked: true,
    art: `<span class="g16-bd" aria-hidden="true"></span>${limg(`c-${d.id}-sm`, 'g16-hero', '')}${isLegend(d.id) ? giftMark(d.id) : ''}`, name: esc(short(d.name)), tc: isLegend(d.id) ? TIER_COLOR[4] : '#3a4252', cls: isLegend(d.id) ? 'hero lg44' : 'hero' }); // v18: each hero to find by name (a class name repeated 33 times read as a bug)
  const tiles: Tile[] = [
    // Class mark top left, power top right (marked for a Marshal), name and level on the art.
    ...owned.map((h, i) => ({ open: `data-hero="${h.id}"`, 
      label: `${TIER[h.rarity]} ${CLASSES[h.cls].name} ${h.name}${h.born ? `, number ${h.born.n} of the ${TIER[h.born.t]}` : ''}, level ${h.lvl ?? 1}, power ${G.heroPower(h)}${mine.has(h.id) ? ', one of your five Marshals' : ''}${G.onExped(h.id) ? ', away' : G.listed(h.id) ? ', listed' : ''}`,
      art: `<span class="g16-bd bg59 t${h.rarity}" aria-hidden="true"></span>${castHTML(h, 'small', 'g16-hero')}${isLegend(h.hid) ? giftMark(h.hid) : ''}${flameRow(h, false)}${h.born ? `<span class="tag53">${sealSVG(h.born.t, h.born.n, 30)}<b>${h.born.n.toLocaleString('en')}</b></span>` : ''}`, name: esc(short(h.name)), tc: TIER_COLOR[h.rarity], tier: h.born ? undefined : h.rarity, cls: `hero t${h.rarity}${isLegend(h.hid) ? ' lg44' : ''}${!i && F.sort === 'power' && owned.length > 2 ? ' chief' : ''}`,
      fact: G.onExped(h.id) ? 'Away' : postLine(h.id) ? 'On post' : h.hire ? 'For hire' : `Lv ${h.lvl ?? 1}`,
      mark: `${classMark(h.cls, CLASSES[h.cls].name, mine.has(h.id))}<span class="g17-pw" aria-hidden="true">${G.heroPower(h)}</span>` })),
  ];
  const cls: [string, string][] = [['all', 'All classes'], ...(Object.keys(ROLES) as Role[]).map(r => [r, `${ROLES[r].name} heroes`] as [string, string]), ...(Object.keys(CLASSES) as HeroClass[]).map(c => [c, CLASSES[c].name] as [string, string])];
  const tierOpts = TIER.map((t, i) => [String(i), t, TIER_COLOR[i]] as [string, string, string]).filter(([v]) => S.heroes.some(h => String(h.rarity) === v));
  void tierOpts; void cls; // they live in the filter sheet (heroFilters)
  const nf = nHeroFilters();
  // One row of controls above the grid: what to show, the filter sheet (rarity, class, sort), and auto-equip.
  return `<div class="f16 hg16-bar"><div class="f16-row">${segHTML('hshow', [['guild', 'Your base'], ['ten', 'The ten thousand']], F.show, 'Your base or all ten thousand')}
      ${F.show === 'ten' ? '' : `<button class="mk16-fbtn ${nf ? 'on' : ''}" id="hg-filt" aria-haspopup="dialog" aria-label="Filters${nf ? `, ${nf} on` : ''}">${G.svg('<path d="M4 6h16M7 12h10M10 18h4"/>', 18)}Filters${nf ? `<i class="mk16-n">${nf}</i>` : ''}</button>`}
</div></div>
    ${F.show === 'ten' ? tenHTML() : ''}${S.heroes.length && F.show !== 'ten' ? `<div class="way52 way53"><button data-pyre><img src="/img/v52/flame.webp?v=1" alt="" width="34" height="53"><span><b>The Pyre</b><small>Burn heroes, crown one</small></span></button><button data-roll><i class="way-pl">${castHTML(G.top3()[0] ?? S.heroes[0], 'face')}</i><span><b>The roll</b><small>Your base's standing</small></span></button></div>` : ''}
    ${F.show !== 'ten' ? gridHTML(tiles, 'Heroes', 'No hero matches these filters.') : ''}
    ${legends.length ? `<div class="hg44-h"><h3>The Legends</h3><p>${LEGENDS.length - legendsHave} of ${LEGENDS.length} still to find. They come only out of a Hero chest, and each has a gift of their own.</p><button class="btn sm" data-thirty>The thirty Legendary numbers</button></div>${gridHTML(legends.map(lockTile), 'The Legends', '')}` : ''}
    ${rest.length ? `<div class="hg44-h"><h3>People you have not met</h3><p>${rest.length} of the forty have no number at your base yet.</p></div>${gridHTML(rest.map(lockTile), 'Heroes still to find', '')}` : ''}`;
}

const nHeroFilters = () => F.tiers.size + (F.cls !== 'all' ? 1 : 0) + (F.sort !== 'power' ? 1 : 0);
function heroFilters() {
  sheet('mkf', () => {
    const S = G.S;
    const cls: [string, string][] = [['all', 'All classes'], ...(Object.keys(ROLES) as Role[]).map(r => [r, `${ROLES[r].name} heroes`] as [string, string]), ...(Object.keys(CLASSES) as HeroClass[]).map(c => [c, CLASSES[c].name] as [string, string])];
    const tierOpts = TIER.map((t, i) => [String(i), t, TIER_COLOR[i]] as [string, string, string]).filter(([v]) => S.heroes.some(h => String(h.rarity) === v));
    const n = S.heroes.filter(h => (!F.tiers.size || F.tiers.has(String(h.rarity))) && (F.cls === 'all' || h.cls === F.cls || ROLE[h.cls] === F.cls)).length;
    return `${closeBtn()}<div class="sh16-body mkf"><h2>Filters</h2>
      <fieldset><legend>Rarity</legend>${chipsHTML('ht', tierOpts, F.tiers, 'Rarity')}</fieldset>
      <div class="mkf-two"><fieldset><legend>Class</legend>${selectHTML('h-cls', cls, F.cls, 'Class')}</fieldset>
        <fieldset><legend>Sort</legend>${selectHTML('h-sort', [['power', 'Strongest'], ['tier', 'Rarest'], ['level', 'Level'], ['name', 'Name']], F.sort, 'Sort')}</fieldset></div>
      <div class="sh16-act row"><button class="btn" data-act="reset" ${nHeroFilters() ? '' : 'disabled'}>Clear</button><button class="btn primary" data-close>Show ${n} ${n === 1 ? 'hero' : 'heroes'}</button></div></div>`;
  }, m => {
    bindFilters(m, (_k, id, v) => {
      if (id === 'ht') toggle(F.tiers, v); else if (id === 'h-cls') F.cls = v; else if (id === 'h-sort') F.sort = v; else return;
      sfx('tap'); G.render();
    });
    m.querySelector<HTMLButtonElement>('[data-act="reset"]')?.addEventListener('click', () => { F.tiers.clear(); F.cls = 'all'; F.sort = 'power'; sfx('tap'); G.render(); });
  });
}

// ---------- hero card ----------
/** v51: how many levels the purse pays for right now, up to what the Hall allows, and what they cost together. */
function levelsFor(h: CHero) {
  let n = 0, gold = 0, dust = 0; const l = h.lvl ?? 1;
  while (l + n < G.lvlCap()) { const c = G.lvlCost({ ...h, lvl: l + n }); if (gold + c.gold > G.S.gold || dust + c.dust > (G.S.dust ?? 0)) break; gold += c.gold; dust += c.dust; n++; }
  return { n, gold, dust };
}
/** v60: the 3D figures were made after the older pictures and look like other people. The button comes back with new models. */
const SEEN3D = false;
function heroCard(h: CHero) {
  const S = G.S, c = CLASSES[h.cls], def = HEROES.find(d => d.id === h.hid), l = h.lvl ?? 1, cap = G.lvlCap(), cost = G.lvlCost(h);
  const ok = S.gold >= cost.gold && (S.dust ?? 0) >= cost.dust, sq = isMarshal(h.id), away = G.onExped(h.id);
  const many = l < cap ? levelsFor(h) : null;
  const anyGear = SLOTS.some(slot => S.items.some(x => x.id === G.kit(h)[slot]));
  const gear = `<button class="hc20-kit" data-act="gear"><span class="hc20-kit-t">${anyGear ? `Gear` : 'No gear'}<b>${anyGear ? 'Change' : 'Equip gear'}</b></span><span class="hc20-kit-ic">${SLOTS.map(slot => { const it = S.items.find(x => x.id === G.kit(h)[slot]);
      return `<i style="${it ? `--tc:${RARITY_COLOR[it.rarity]}` : ''}" class="${it ? 'on' : ''}" title="${SlotName(slot)}">${it ? limg(`item-${it.icon}-sm`, '', '') : glyph(slot)}</i>`; }).join('')}</span>${G.svg('<path d="M9 6l6 6-6 6"/>', 16)}</button>`;
  const model = h.hid && SEEN3D ? G.heroModel(h) : undefined;
  return `${closeBtn()}<div class="hc16 hc53" style="--tc:${TIER_COLOR[h.rarity]};--cc:${c.color};--li:${lookCss(h).light}">
    <div class="hc16-col"><div class="hc16-stage m3d t${h.rarity}">${hall53(flamesOf(h), h.rarity)}<button class="hc52-say" data-act="say" aria-label="Talk to ${esc(short(h.name))}"></button>${castHTML(h, 'big', 'hc16-art', h.name)}
      ${model ? `<button class="hc16-3d" data-act="3d" aria-label="View in 3D">${G.svg('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>', 16)}<span>View in 3D</span></button>` : ''}
</div>
      <div class="hc16-moves" role="group" aria-label="Moves" hidden>${[['idle', 'Stand'], ['run', 'Run'], ['attack', 'Strike'], ['victory', 'Cheer']].map(([k, n], i) => `<button data-mv="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div></div>
    <div class="hc16-info"><h2>${esc(fullName(h))}</h2>
      ${h.born ? numberHTML(h.born.t, h.born.n, 56) + personHTML(h.born.t, h.born.n) : ''}
      <p class="fact53"><b style="--tc:${TIER_COLOR[h.rarity]}">${isLegend(h.hid) ? 'Legend' : h.born && h.rarity > h.born.t ? `Risen to ${TIER[h.rarity]}` : TIER[h.rarity]}</b> ${kinClass(h.hid, c.name).toLowerCase()}, power <b>${G.heroPower(h)}</b>${sq ? ', one of your five Marshals' : ''}${away ? ', away now' : ''}</p>
      ${roleLine(h.cls)}
      ${landHTML(h.hid, def?.line)}
      ${roadBox(h)}
      <div class="hc16-lv"><span>Level <b>${l}</b> of ${Math.max(l, cap)}<small>+${G.growOf(h)} power a level</small></span>
        ${l >= cap ? `<button class="btn sm" data-act="hall">${S.bld?.hall ? 'Upgrade the Hall' : 'Build the Hall'}</button>`
          : `<button class="btn sm ${ok ? 'teal' : ''}" data-act="train" ${ok ? '' : 'disabled'}>Level up <small><i class="coin"></i>${cost.gold.toLocaleString('en')} <i class="dust"></i>${cost.dust.toLocaleString('en')}</small></button>${many && many.n > 1 ? `<button class="btn sm ghost hc-many" data-act="many">Up to ${l + many.n} <small><i class="coin"></i>${many.gold.toLocaleString('en')} <i class="dust"></i>${many.dust.toLocaleString('en')}</small></button>` : ''}`}</div>
      ${postCard(h)}
      ${tiesHTML(h)}
      ${recordHTML(h)}
      ${raiseStrip(h)}${flameStrip(h)}
      ${skillLadder(h)}
      ${raiseHTML(h)}
      <div class="hc16-gear">${gear}</div>
      ${up?.heroUpgradeBlock ? `<div class="hc16-up">${up.heroUpgradeBlock(h)}</div>` : ''}
      <div class="hc16-acts"><button class="btn primary" data-act="run" ${away ? 'disabled' : ''}>Take into the Rift</button></div>
    </div></div>`;
}
export function openHero(id: string) {
  const h0 = G.S.heroes.find(x => x.id === id); if (!h0) return; if (h0.hire) return hireSheet(id);
  track('hero_card_opened', { tier: h0.rarity });
  sheet('hero', () => { const h = G.S.heroes.find(x => x.id === id); return h ? heroCard(h) : `${closeBtn()}<p class="g16-empty">This hero has left the base.</p>`; }, m => {
    const h = G.S.heroes.find(x => x.id === id); if (!h) return;
    const act = (k: string, f: () => void) => m.querySelector<HTMLButtonElement>(`[data-act="${k}"]`)?.addEventListener('click', f);
    act('train', () => {
      const c = G.lvlCost(h); if ((h.lvl ?? 1) >= G.lvlCap() || G.S.gold < c.gold || (G.S.dust ?? 0) < c.dust) return;
      G.S.gold -= c.gold; G.S.dust = (G.S.dust ?? 0) - c.dust; h.lvl = (h.lvl ?? 1) + 1; cx().didTask('lvl'); G.save(); sfx('equip'); track('hero_levelled', { level: h.lvl }); G.render();
    });
    act('many', () => { const q = levelsFor(h); if (!q.n) return; G.S.gold -= q.gold; G.S.dust = (G.S.dust ?? 0) - q.dust; h.lvl = (h.lvl ?? 1) + q.n; cx().didTask('lvl', q.n); G.save(); sfx('equip'); track('hero_levelled', { level: h.lvl, by: q.n }); G.render(); });
    act('hall', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(() => G.buildingSheet('hall'), 240); });
    act('run', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(() => G.runHero(h.id), 240); });
    m.querySelector<HTMLButtonElement>('[data-try]')?.addEventListener('click', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.tryPower(h.id); });
    bindRoad(m, h, () => G.render(), () => m.querySelector<HTMLButtonElement>('[data-close]')?.click());
    paintCasts(m); bindSeal(m); bindRaise(m, h); bindTies(m); bindHolder(m, h, () => m.querySelector<HTMLButtonElement>('[data-close]')?.click());
    act('say', () => { sfx('tap'); speak(m.querySelector<HTMLElement>('.hc16-stage')!, h, m.querySelector<HTMLElement>('.hc16-art')); });
    act('gear', () => { F.seg = 'gear'; G.S.flags.gearHero = h.id; m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(() => G.render(), 240); });
    up?.bindHeroUpgrades?.(m, h, () => G.render());
    act('3d', () => show3d(m, h));
    m.querySelector<HTMLButtonElement>('[data-post-of]')?.addEventListener('click', e => { const b = (e.currentTarget as HTMLElement).dataset.postOf as Parameters<typeof openPost>[0]; sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(() => openPost(b, () => openHero(h.id)), 240); });
  });
}
// 3D only on request, inside the card: the painting stays until the model is ready, then the model turns on the same spot.
function show3d(m: HTMLElement, h: CHero) {
  const host = m.querySelector<HTMLElement>('.hc16-stage'), url = G.heroModel(h); if (!host || !url) return;
  const btn = m.querySelector<HTMLButtonElement>('[data-act="3d"]'); if (btn) { btn.disabled = true; btn.textContent = 'Loading 3D'; }
  track('hero_3d_opened', {});
  G.stage3d(host, url, { clip: 'idle', spin: 0, tilt: 0.06, zoom: 1.8, bright: true, fill: 0.92 }).then(st => {
    if (!st) { if (btn) { btn.textContent = '3D unavailable'; } return; }
    const y0 = -0.25; st.pivot.rotation.y = y0; // v20 r5: the hunter's aim stance turns him side-on, so he starts turned toward you. v18: stands still in a three-quarter view toward you; drag to turn
    btn?.remove(); host.classList.add('on3d');
    const mv = m.querySelector<HTMLElement>('.hc16-moves'); if (mv) mv.hidden = false;
    m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(b => b.onclick = () => {
      st.pivot.rotation.y = b.dataset.mv === 'attack' ? (h.cls === 'hunter' ? (host.clientHeight > 420 ? -0.2 : -0.35) : host.clientHeight > 420 ? 0.55 : 0.95) : y0; // r15: the crossbow is aimed toward you, prod flat // the tall desktop stage frames tighter, so the bow turns less // Strike's swing crosses the body, inside the frame
      st.play(b.dataset.mv!); m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    });
  });
}
/** "Dwarf smith", "Elf medic". */
const kinClass = (hid: string | undefined, cls: string) => { const k = hid && HERO_KIN[hid]; return k ? `${k} ${cls.toLowerCase()}` : cls; };
function openLocked(hid: string) {
  const d = HEROES.find(x => x.id === hid); if (!d) return; const can = !!payWith();
  sheet('lock', () => `${closeBtn()}<div class="hc16 lk"><div class="hc16-stage lk"><span class="g16-bd" aria-hidden="true"></span>${limg(`c-${d.id}-sm`, 'hc16-art', '')}<span class="gt-lock" aria-hidden="true">${G.svg(G.ICON.lock, 18)}</span></div>
    <div class="hc16-info"><h2>${esc(d.name.split(',')[0])}</h2><p class="sh16-facts"><span>Not found yet</span><span>${kinClass(d.id, CLASSES[d.cls].name)}</span></p>
    <p class="sh16-line">${esc(d.line)}</p>${skillLadder({ id: '', hid: d.id, cls: d.cls, name: d.name, rarity: isLegend(d.id) ? 4 : 0, base: 0 }, false)}
    <p class="sh16-line find">${isLegend(d.id) ? 'One of the seven Legends. They come only out of a Hero chest, as its Legendary draw.' : 'Can come out of any Hero chest.'} ${can ? 'You can open one now.' : `For the next key you have ${shardsText()}.`}</p>
    <div class="hc16-acts"><button class="btn primary" data-act="vault">${can ? 'Go to the Temple' : 'Get a key'}</button></div></div></div>`,
    m => { m.querySelector('[data-rarity-why]')?.addEventListener('click', () => rarityPage()); m.querySelector<HTMLButtonElement>('[data-act="vault"]')?.addEventListener('click', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (can) G.go('chests'); else setTimeout(keySheet, 220); }); });
}

addEventListener('rf-hero', e => openHero((e as CustomEvent<string>).detail)); // a name on the roll opens its card
/** Opens the squad screen from anywhere. */
export function toSquad() { F.seg = 'squad'; G.go('squad'); scrollTo({ top: 0 }); }
export function bindHeroes(app: HTMLElement) {
  bindSquad(app, { card: openHero, gear: id => { F.seg = 'gear'; G.S.flags.gearHero = id; sfx('tap'); G.render(); scrollTo({ top: 0 }); } });
  if (!app.querySelector('.hg16-head')) return;
  bindFilters(app, (_k, id, v) => {
    if (id === 'hs') F.seg = v;
    else if (id === 'hshow') F.show = v;
    else if (id === 'ht') toggle(F.tiers, v);
    else if (id === 'h-cls') F.cls = v;
    else if (id === 'h-sort') F.sort = v;
    else if (!invFilter(id, v)) return;
    sfx('tap'); G.render();
  });
  app.querySelector<HTMLButtonElement>('[data-pyre]')?.addEventListener('click', () => { sfx('tap'); openPyre(); });
  if (app.querySelector('[data-pyre]')) pyrePictures().forEach(u => void keepPicture(u)); // the hall is there before the tap
  app.querySelector<HTMLButtonElement>('[data-thirty]')?.addEventListener('click', () => { sfx('tap'); dispatchEvent(new Event('rf-thirty')); });
  app.querySelector<HTMLButtonElement>('[data-roll]')?.addEventListener('click', () => { sfx('tap'); rollSheet(); });
  app.querySelector<HTMLButtonElement>('.gr-say')?.addEventListener('click', e => { const h = G.gearHero(), host = (e.currentTarget as HTMLElement).parentElement!; if (h) { sfx('tap'); speak(host, h, host.querySelector<HTMLElement>('.gr-cut')); } });
  document.getElementById('hg-filt')?.addEventListener('click', () => { sfx('tap'); heroFilters(); });
  app.querySelectorAll<HTMLButtonElement>('[data-hero]').forEach(b => b.onclick = () => { sfx('tap'); openHero(b.dataset.hero!); });
  app.querySelectorAll<HTMLButtonElement>('[data-lock]').forEach(b => b.onclick = () => { sfx('tap'); openLocked(b.dataset.lock!); });
  paintCasts(app); bindTen(app); bindInventory(app);
  app.querySelector<HTMLDetailsElement>('details.ar')?.addEventListener('toggle', e => { if (innerWidth < 1000) rackOpen = (e.target as HTMLDetailsElement).open; });
  app.querySelectorAll<HTMLButtonElement>('[data-gh]').forEach(b => b.onclick = () => { const id = b.dataset.gh!, x = app.querySelector('.gr-rail')?.scrollLeft ?? 0; G.S.flags.gearHero = id; sfx('tap'); G.render(); const rl = document.querySelector<HTMLElement>('.gr-rail'); if (rl) { rl.scrollLeft = x; rl.querySelector<HTMLElement>(`[data-gh="${id}"]`)?.focus({ preventScroll: true }); } });
  app.querySelectorAll<HTMLButtonElement>('.gr [data-slot]').forEach(b => b.onclick = () => { sfx('tap'); G.gearPicker('', b.dataset.slot!); });
}
export const showInventory = () => { F.seg = 'inv'; };
export const showSquad = (id?: string) => { F.seg = 'squad'; if (id) lookAtMarshal(id); };
