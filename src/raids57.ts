// v57 (owner 2026-12-25): one kind of raid, on one page. Every rift says how many heroes it takes: one, three or five. The party
// goes alone and comes home by itself; what waits then is the moment of it: one hero may bring a question from the road, a party
// of three or five stands before the rift's guardian, and the player leads that fight (combat.ts). The first win of a day in a
// rift brings its prize (prizes.ts). An empty place can be filled by a blade for hire from the Market.
// Raids out now are S.qraids. The Raid Gate's level sets how many (1, 2 at level 3, 3 at level 6, 4 at level 9) and how fast.
import './raids57.css';
import { grow73 } from './halls73';
import { countRaid, guardianChest, partOf, raidLine, raidPay, RAIDS_FULL, raidsToday } from './econ55';
import { works } from './posts';
import { faceImg } from './avatars';
import { itemImg, matImg, img } from './cards';
import { grantRelics, relicImg, rollRelic } from './relics';
import { cx, chips, fmtClock, fmtLeft, fmtN, raidSlots, sheet, talent, type EHero, type QRaid } from './econ';
import { B_MAX, CLASSES, ELEMENTS, RARITY, RARITY_COLOR, RECIPES, RIFTS, shortName, TIER_COLOR, type BId, type El, type HeroClass, type Rarity, type Rift } from './data';
import { clash, GUARDIANS } from './combat';
import { sfx } from './sound';
import { givePrize, PRIZES, freePrize, prizeTaken, type Won } from './prizes';
import { hires } from './hire';
import { roadStep } from './lands65';
import type { CHero } from './ctx';
import { track } from './analytics';
import type { Gain } from './notices';
import { askRoad, dealRoad, eventOf, roadHome, roadOre } from './road';
import { S, pick, rnd, save, type Hero } from './state';
import { svg } from './icons';

interface Deps { buzz(p: number | number[]): void; gainXp(k: 'win'): void; building(id: BId): { ends: number } | undefined; stageOf(l: number): number; addChests(n: number): void; /** who leads the runs: the last to be sent alone */ lead(): Hero | undefined }
let d: Deps;
export const raidInit = (x: Deps) => { d = x; settleOld(); };

// ---------- the rules ----------
const riftOf = (id: string) => RIFTS.find(r => r.id === id)!;
/** What each rift brings home, from the nearest to the farthest. A party well above the asked power brings up to half as much again. */
export const HAUL: Record<string, { ore: number; gold: number; dust: number }> = {
  rust: { ore: 3, gold: 40, dust: 8 }, prism: { ore: 4, gold: 65, dust: 12 }, bell: { ore: 7, gold: 120, dust: 20 },
  hollow: { ore: 9, gold: 170, dust: 28 }, spire: { ore: 14, gold: 270, dust: 45 }, crack: { ore: 18, gold: 360, dust: 60 },
};
export const raidMs = (id: string) => Math.round(riftOf(id).mins * 60_000 * (1 - 0.04 * works('gate')));
export const haulOf = (id: string, power: number, pay = 1) => {
  const x = riftOf(id), h = HAUL[id], k = 1 + Math.max(0, Math.min(0.5, (power / Math.max(20, x.minPower) - 1) * 0.25)), t = 1 + 0.08 * talent('raid');
  return { ore: Math.max(1, Math.round(h.ore * k * pay)), gold: Math.round(h.gold * k * t * pay), dust: Math.round(h.dust * k * t * pay) };
};
const raids = () => (S.qraids ??= []);
const back = (r: QRaid) => Date.now() >= r.ends;
export const slots = () => raidSlots(works('gate'));
export const onRaid = (heroId: string) => raids().some(r => r.heroes.includes(heroId));
export const raidsOut = () => raids().length;
export const raidsReady = () => raids().filter(back).length;
/** Those of them that have nothing to ask and nobody to fight. */
export const raidsPlain = () => raids().filter(r => back(r) && !asks(r) && !fights(r)).length;
/** It came home with a question about what it met on the road. */
const asks = (r: QRaid) => !!r.ev && !r.got && !!eventOf(r.ev);
/** Its guardian is still to be fought. */
const fights = (r: QRaid) => !!r.fight && r.fight.win === undefined;
const powerOf = (hs: (EHero | undefined)[]) => hs.reduce((a, h) => a + (h ? cx().heroPower(h) : 0), 0);
const heroAt = (id?: string) => id ? S.heroes.find(h => h.id === id) as EHero | undefined : undefined;

function send(x: Rift, hs: EHero[]) {
  if (hs.length !== x.party || new Set(hs.map(h => h.id)).size !== x.party || hs.some(h => cx().busy(h.id)) || raids().length >= slots()) return null;
  const power = powerOf(hs); if (power < x.minPower) return null;
  const r: QRaid = { id: Math.random().toString(36).slice(2, 8), rift: x.id, heroes: hs.map(h => h.id), power, starts: Date.now(), ends: Date.now() + raidMs(x.id), pay: raidPay(), ...(x.party > 1 ? { fight: {} } : rnd() < 1 / 3 ? { ev: dealRoad(x.id) } : {}) };
  countRaid(); raids().push(r); picks[x.id] = hs.map(h => h.id); /* v146: the same squad is offered when it is home again */ save(); sfx('horn'); sfx('march', { after: 0.7 }); d.buzz(30); track('raid_started', { rift: x.id, heroes: hs.length }); return r;
}

// ---------- coming home ----------
interface Home { r: QRaid; x: Rift; ore: [El, Rarity][]; gold: number; dust: number; relic?: ReturnType<typeof grantRelics>[number]; scroll: string; prize: Won | null; chest: boolean; won: boolean }
/** Pays out one raid that has nothing left to ask. A lost fight brings a third of the haul and no prize. */
function payOut(r: QRaid): Home | null {
  if (!raids().includes(r) || !back(r) || asks(r) || fights(r)) return null;
  const x = riftOf(r.rift), won = r.fight?.win !== false, pay = (r.pay ?? 1) * (won ? 1 : 1 / 3), h = haulOf(r.rift, r.power, pay), got: [El, Rarity][] = [];
  const add = (rar: Rarity) => { const el = pick(x.els) as El; cx().addMat(el, rar); got.push([el, rar]); };
  for (let i = Math.max(1, h.ore + Math.round((r.got?.ore ?? 0) * pay)); i > 0; i--) add(cx().oreRarity(x.boost));
  for (let i = partOf((r.got?.rare ?? 0) + (r.fight?.win ? 1 : 0), pay); i > 0; i--) add(rnd() < .25 ? 2 : 1);
  const gold = h.gold + Math.round((r.got?.gold ?? 0) * pay), dust = h.dust; S.gold += gold; S.dust = (S.dust ?? 0) + dust;
  let scroll = ''; if (r.got?.scroll) { const left = RECIPES.filter(q => !S.found[q.key] && !S.scrolls.includes(q.key)); if (left.length) { const q = pick(left); S.scrolls.push(q.key); scroll = q.name; } }
  const relic = rnd() < (x.party === 1 ? .33 : x.party === 3 ? .5 : .7) * pay ? grantRelics([rollRelic(1 + RIFTS.indexOf(x))])[0] : undefined;
  const prize = won ? givePrize(x.id, r.heroes.map(heroAt).filter((q): q is EHero => !!q)) : null, chest = !!r.fight?.win && guardianChest(x.id, r.pay ?? 1); if (chest) d.addChests(1);
  S.qraids = raids().filter(q => q !== r); S.flags.oreRun = true; S.flags.raid = true; S.flags.raids = +(S.flags.raids ?? 0) + 1; roadHome(); grow73('raids'); cx().gainXp('raid', r.pay ?? 1);
  roadStep(r.heroes.map(heroAt).filter(Boolean) as CHero[], { raids: 1 });
  track('raid_finished', { rift: x.id, items: got.length, won }); save(); return { r, x, ore: got, gold, dust, relic, scroll, prize, chest, won };
}
/** A single hero's haul fits into one line. */
const oneLine = (h: Home): { text: string; gains: Gain[] } => { const top = Math.max(...h.ore.map(o => o[1])) as Rarity;
  return { text: `Back from ${h.x.name}${h.prize ? `. Today's prize: ${PRIZES[h.x.id].what}` : ''}${h.scroll ? `. A recipe scroll: ${h.scroll}` : ''}`,
    gains: [{ icon: matImg(h.x.els[0]), n: h.ore.length, name: top ? `ore, best ${RARITY[top].toLowerCase()}` : 'ore' }, { icon: '<i class="coin"></i>', n: h.gold, name: 'gold' }, { icon: '<i class="dust"></i>', n: h.dust, name: 'dust' }, ...(h.relic ? [{ icon: relicImg(h.relic, 'mimg'), n: 1, name: 'relic' }] : [])] }; };
/** v146: everything that came home on one sheet, as at the end of a run: what is rare first, one tile per ore with a dot for each
 *  piece, gold and dust last. The day's prizes lie among the rest. */
function showHaul(hs: Home[], story = '') {
  sfx('loot'); d.buzz([30, 30, 80]); const by = new Map<El, Rarity[]>(), won = hs.flatMap(h => h.prize ?? []), sum = (f: (w: Won) => number | undefined) => won.reduce((a, w) => a + (f(w) ?? 0), 0);
  for (const [el, r] of [...hs.flatMap(h => h.ore), ...won.flatMap(w => w.ore ?? [])]) by.set(el, [...(by.get(el) ?? []), r]);
  const ores = [...by].map(([el, rs]) => [el, rs.sort((a, b) => b - a)] as const).sort((a, b) => b[1][0] - a[1][0]);
  const gold = hs.reduce((a, h) => a + h.gold, 0), dust = hs.reduce((a, h) => a + h.dust, 0) + sum(w => w.dust), glass = sum(w => w.glass), chests = hs.filter(h => h.chest).length, one = hs.length === 1 ? hs[0] : null;
  const tile = (cls: string, rc: string, pic: string, name: string, note = '', label = '') => `<span class="htile ${cls}" style="--rc:${rc}"${label ? ` role="img" aria-label="${label}"` : ''}>${pic}<small>${name}</small>${note}</span>`, pic = (src: string) => `<img class="mimg" src="/img/${src}.webp?v=1" alt="">`;
  const relic = (r: NonNullable<Home['relic']>, prize: boolean) => tile(`relic t${r.r}`, TIER_COLOR[r.r], relicImg(r, 'mimg'), r.name, `<em>${prize ? "Today's prize" : r.fresh ? 'New relic' : 'Relic'}</em>`), prize = "<em>Today's prize</em>";
  const said = (rs: readonly Rarity[]) => RARITY.map((n, i) => { const c = rs.filter(x => x === i).length; return c ? `${c} ${n}` : ''; }).filter(Boolean).join(', ');
  const tiles = [
    ...won.flatMap(w => w.item ? [tile('', RARITY_COLOR[w.item.rarity as Rarity], itemImg(w.item.icon, 'mimg'), w.item.name, prize)] : []), ...(glass ? [tile('', '#ff5fa8', pic('v44/r-minisol'), `+${glass} Minisol`, prize)] : []),
    ...won.flatMap(w => w.gear ? [tile('', '#ffc247', pic('v44/chest-gear-s'), 'Gear chest', prize)] : []), ...(chests ? [tile('', '#ffc247', pic('v44/chest-res-s'), `Supply chest${chests > 1 ? ` ×${chests}` : ''}`)] : []),
    ...won.flatMap(w => (w.relics ?? []).map(r => relic(r, true))), ...hs.flatMap(h => h.relic ? [relic(h.relic, false)] : []), ...hs.flatMap(h => h.scroll ? [tile('', '#ffc247', pic('v44/r-book'), h.scroll, '<em>Recipe</em>')] : []),
    ...ores.map(([el, rs]) => tile(`ore r${rs[0]}`, RARITY_COLOR[rs[0]], matImg(el), `${ELEMENTS[el].name}${rs.length > 1 ? ` ×${rs.length}` : ''}`, `<span class="pips" aria-hidden="true">${rs.map(x => `<i style="--pc:${RARITY_COLOR[x]}"></i>`).join('')}</span>`, `${ELEMENTS[el].name} ore: ${said(rs)}`)),
    `<span class="htile gold" role="img" aria-label="${fmtN(gold)} gold"><i class="coin big"></i><small class="n143">+${fmtN(gold)}</small></span>`, `<span class="htile tdust" role="img" aria-label="${fmtN(dust)} dust"><i class="dust big"></i><small class="n143">+${fmtN(dust)}</small></span>`];
  const m = cx().modal(`<div class="panel haul r57-haul"><h2>${one ? one.won ? `${one.x.name} is yours today` : 'The guardian held' : `${hs.length} raids are home`}</h2>${story ? `<p class="r57-line" role="status">${story}</p>` : ''}<div class="haul-grid">${tiles.join('')}</div><button class="btn ${one && !one.won ? '' : 'primary'} big" data-ok>Take it home</button></div>`);
  const ok = m.querySelector<HTMLButtonElement>('[data-ok]')!, shut = () => { cx().closeModal(m); cx().render(); }; ok.onclick = shut; ok.focus({ preventScroll: true }); m.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
}
/** What waits at the Raid Gate, on one tap: hauls first, then a question from the road or a guardian. False: nothing is home.
 *  A lone hero's haul is a notice; with others, after a question (`story`) or beside other gains (`sheet`) it is the haul sheet. */
export function meetRaid(id?: string, sheet = false, story = ''): boolean {
  const list = raids().filter(r => back(r) && (!id || r.id === id)); if (!list.length) return false;
  const plain = list.filter(r => !asks(r) && !fights(r)), home = plain.map(payOut).filter((h): h is Home => !!h), h = home.length === 1 && !home[0].r.fight && !sheet ? home[0] : null;
  if (h) { const t = oneLine(h); sfx('loot'); cx().toast(t.text, h.prize ? 'epic' : 'ok', { gains: t.gains }); } else if (home.length) showHaul(home, story);
  if (home.length) open = home[home.length - 1].x.id; // the page stays where they came from, with the same squad ready
  if (plain.length) { cx().render(); return true; }
  const r = list[0]; if (asks(r)) question(r); else void fight(r); return true;
}
function question(r: QRaid) {
  const crew = r.heroes.map(heroAt);
  askRoad(eventOf(r.ev!)!, { modal: cx().modal, closeModal: cx().closeModal, power: r.power, has: (c: HeroClass) => crew.some(h => h?.cls === c), quick: true, straight: !r.fight, sound: win => sfx(win ? 'good' : 'bad'),
    done: a => { r.got = { ore: roadOre(a.eff), rare: a.eff.rare ?? 0, gold: a.eff.gold ?? 0, scroll: a.eff.scroll }; },
    after: story => { if (r.got) meetRaid(r.id, true, story); cx().render(); } });
}
let clashing = false;
async function fight(r: QRaid) {
  if (clashing || !r.fight || document.querySelector('.modal')) return; const x = riftOf(r.rift), crew = r.heroes.map(heroAt).filter((h): h is EHero => !!h);
  // A fight left by reloading the page counts as a retreat, so a reload never resets a losing fight.
  if (r.fight.started || !crew.length) { r.fight.win = false; save(); cx().toast('The fight was interrupted, so the party fell back.', 'warn'); }
  else {
    clashing = true; r.fight.started = true; save();
    try { const res = await clash(x, crew.map(h => ({ cls: h.cls as HeroClass, hid: h.hid, name: shortName(h.name), power: cx().heroPower(h), rarity: h.rarity })), { modal: cx().modal, closeModal: cx().closeModal, sfx, buzz: d.buzz, track, rnd, settled: q => { r.fight!.win = q.win; if (q.win) d.gainXp('win'); save(); } }); r.fight.win = res.win; } finally { clashing = false; }
    save();
  }
  const h = payOut(r); if (h) open = r.rift; cx().render(); if (h) setTimeout(() => showHaul([h]), 240);
}

// ---------- the page ----------
/** Where each rift stands on the photographed table map (public/img/v47/map.webp), in percent of the picture. */
const PLACE: Record<string, [number, number]> = { rust: [21, 69], prism: [19.5, 48], bell: [20, 22], hollow: [41, 25], spire: [64.5, 22], crack: [86, 30] };
const MAP = '/img/v47/map.webp?v=1';
const ONE = '<svg viewBox="0 0 12 14"><circle cx="6" cy="3.6" r="3"/><path d="M.8 13.4c0-3.5 2.1-5.6 5.2-5.6s5.2 2.1 5.2 5.6z"/></svg>';
const people = (n: number) => `<span class="r57-ppl" aria-hidden="true">${ONE.repeat(n)}</span>`;
let open = ''; const picks: Record<string, (string | undefined)[]> = {};
export const pickRift = (id: string | null) => { open = id ?? ''; };
const free = () => (S.heroes as EHero[]).filter(h => !cx().busy(h.id)).sort((a, b) => cx().heroPower(b) - cx().heroPower(a));
/** Who would go now: the player's own picks while they are home, the rest by strength. The leader of the runs goes alone only when nobody else can. */
export function partyFor(x: Rift): (EHero | undefined)[] {
  const all = free(), lead = d.lead()?.id, own = picks[x.id] ?? [], used = new Set(own.filter(id => all.some(h => h.id === id)));
  const rest = all.filter(h => !used.has(h.id)); if (x.party === 1) rest.sort((a, b) => +(b.id !== lead && cx().heroPower(b) >= x.minPower) - +(a.id !== lead && cx().heroPower(a) >= x.minPower));
  return Array.from({ length: x.party }, (_, i) => { const id = own[i]; return id && used.has(id) ? heroAt(id) : rest.shift(); });
}
const can = (x: Rift) => { const p = partyFor(x); return p.every(Boolean) && powerOf(p) >= x.minPower; };
export const raidOpen = () => raids().length < slots() && RIFTS.some(can);
const runRow = (r: QRaid, i: number, l: QRaid[]) => { const x = riftOf(r.rift), home = back(r), say = asks(r) ? 'They met something on the road' : fights(r) ? `${GUARDIANS[x.id].name} stands before them` : 'Home with the haul';
  return `<li class="r57-run ${home ? 'is-home' : ''}"><span class="r57-faces">${r.heroes.map(id => { const h = heroAt(id); return h ? faceImg(h) : ''; }).join('')}</span><span class="r57-rt"><b>${x.name}</b><small>${home ? say : `Home in <span data-r57-t="${r.ends}">${fmtClock(r.ends - Date.now())}</span>`}</small></span>
    ${home ? `<button class="btn ${l.findIndex(back) === i ? 'primary' : ''}" data-r57-meet="${r.id}">${asks(r) ? 'Answer' : fights(r) ? 'Fight' : 'Collect'}</button>` : `<span class="r57-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, 100 * (Date.now() - r.starts) / (r.ends - r.starts)))}%"></i></span>`}</li>`; };
export function mapView() {
  const gate = cx().bl('gate'), n = slots(), out = raids(), away = out.filter(r => !back(r)).length, head = `<div class="vhead r57-head"><h1>Raids</h1>${gate ? `<p>${out.length ? away ? out.length > away ? `${out.length - away} home, ${away} out` : `${away} of ${n} out` : `${out.length} home` : n === 1 ? 'One raid at a time' : `Up to ${n} raids at a time`}</p>` : ''}</div>`;
  if (!gate) return `${head}<section class="r57 none"><p>Heroes leave for the far rifts through the Raid Gate. Build it in Town first.</p><button class="btn primary big" data-tab="home">Go to Town</button></section>`;
  const sel = riftOf(open || '') ?? [...RIFTS].reverse().find(can) ?? RIFTS[0]; open = sel.id;
  const pins = RIFTS.map(x => { const ok = can(x), here = out.some(r => r.rift === x.id), won = prizeTaken(x.id);
    return `<button class="mp-pin r57-pin ${ok ? '' : 'locked'} ${here ? 'active' : ''} ${x === sel ? 'sel' : ''}" data-rift="${x.id}" aria-pressed="${x === sel}" style="left:${PLACE[x.id][0]}%;top:${PLACE[x.id][1]}%" aria-label="${x.name}. ${x.party === 1 ? 'One hero goes' : `${x.party} heroes go`}, power ${x.minPower}${won ? ". Today's prize is taken" : ''}"><i aria-hidden="true">${ONE}${x.party}</i>${ok && !won && !here ? '<u class="r57-dot" aria-hidden="true"></u>' : ''}<span class="mp-tag" aria-hidden="true"><b>${x.name}</b></span></button>`; }).join('');
  return `${head}<section class="r57">
    ${out.length ? `<ul class="r57-runs" aria-label="Raids out now">${[...out].sort((a, b) => a.ends - b.ends).map(runRow).join('')}</ul>` : ''}
    <div class="r57-two"><div class="mp-map"><img class="mp-pic" src="${MAP}" alt="" decoding="async">${pins}</div>${panel(sel, n, out.length)}</div>
    <div class="gate-strip">${img(`b-gate-${d.stageOf(Math.max(1, gate))}-sm`, 'gs-art', '')}<div><b>Raid Gate, level ${gate}</b><small>Raids are ${4 * works('gate')}% faster.${n < 4 ? ` Level ${3 * n} sends one more at a time.` : ''}</small></div><button class="btn sm" id="gate-up">${d.building('gate') ? (Date.now() >= d.building('gate')!.ends ? 'Finish' : 'Building') : gate >= B_MAX ? 'Details' : 'Upgrade'}</button></div>
  </section>`;
}
function panel(x: Rift, n: number, out: number) {
  const party = partyFor(x), p = powerOf(party), miss = party.filter(h => !h).length, h = haulOf(x.id, Math.max(p, x.minPower), raidPay()), taken = prizeTaken(x.id), want = cx().keepWants(), at = RIFTS.indexOf(x), lead = d.lead()?.id;
  const socks = party.map((q, i) => q ? `<button class="r57-sock on" data-sock="${i}" style="--tc:${TIER_COLOR[q.rarity]}" aria-label="${shortName(q.name)}, ${CLASSES[q.cls as HeroClass].name}, power ${cx().heroPower(q)}. Choose someone else"><i>${faceImg(q)}</i><b>${shortName(q.name)}</b><small>${cx().heroPower(q)}</small></button>`
    : `<button class="r57-sock" data-sock="${i}" aria-label="Empty place. Choose who goes"><i>${svg('<path d="M12 6v12M6 12h12"/>', 22)}</i><b>Empty</b></button>`).join('');
  const help = hires().map(o => cx().heroPower(o.hero as EHero)).sort((a, b) => b - a).slice(0, miss).reduce((a, b) => a + b, 0); // what the Market could add today
  const gone = raids().filter(r => r.rift === x.id && !back(r)).sort((a, b) => a.ends - b.ends)[0], weak = miss || p < x.minPower;
  const go = out >= n ? `<button class="btn big" disabled>${n === 1 ? 'Your raid is out' : 'All your raids are out'}<small>One place opens when a party is home</small></button>`
    : gone && weak ? `<button class="btn big" disabled>Your party is on its way<small>Home in <span data-r57-t="${gone.ends}">${fmtClock(gone.ends - Date.now())}</span></small></button>`
    : miss && hires().length >= miss && p + help >= x.minPower ? `<button class="btn ${raids().some(back) ? '' : 'primary'} big" data-tab="market">${miss === 1 ? 'Hire one more blade' : `Hire ${miss} more blades`}<small>The Market lends them for a day</small></button>`
    : miss || p < x.minPower ? `<button class="btn big" data-tab="squad">${p < x.minPower ? `Get ${(x.minPower - p).toLocaleString('en')} more power` : miss === 1 ? 'One more hero is needed' : `${miss} more heroes are needed`}<small>${miss ? 'Or begin with a nearer rift' : 'Train and equip your heroes'}</small></button>`
    : `<button class="btn ${raids().some(back) ? '' : 'primary'} big" id="r57-send">Send ${x.party === 1 ? shortName(party[0]!.name) : `all ${x.party}`}<small>${x.party === 1 ? `Home in ${fmtLeft(raidMs(x.id))}` : `Home in ${fmtLeft(raidMs(x.id))}, then you lead the fight`}</small></button>`;
  const stays = !miss && p >= x.minPower && out < n && party.some(q => q!.id === lead) && !free().some(q => !party.some(o => o!.id === q.id));
  return `<div class="r57-panel" aria-live="polite">
    <div class="r57-name"><button class="iconbtn" data-r57-step="-1" aria-label="The rift before" ${at ? '' : 'disabled'}>${svg('<path d="M15 5l-7 7 7 7"/>', 20)}</button><div><h2>${x.name}</h2><p>${people(x.party)}${x.party === 1 ? 'One hero' : `${x.party} heroes`}</p></div><button class="iconbtn" data-r57-step="1" aria-label="The next rift" ${at < RIFTS.length - 1 ? '' : 'disabled'}>${svg('<path d="M9 5l7 7-7 7"/>', 20)}</button></div>
    <p class="r57-prize ${taken ? 'taken' : ''}"><img src="/img/${PRIZES[x.id].pic}.webp?v=1" alt=""><span><b>${taken ? "Today's prize is taken" : x.party === 1 ? 'First raid here today' : 'First win here today'}</b>${taken ? 'It comes back tomorrow.' : PRIZES[x.id].what}</span></p>
    <div class="r57-socks n${x.party}">${socks}</div>
    ${party.some(Boolean) ? `<p class="r57-pow ${p >= x.minPower && !miss ? 'ok' : ''}"><span class="r57-pbar" aria-hidden="true"><i style="width:${x.minPower ? Math.min(100, p / x.minPower * 100) : 100}%"></i></span><span>${x.minPower ? `Power <b>${p.toLocaleString('en')}</b> of ${x.minPower.toLocaleString('en')}` : `Power <b>${p.toLocaleString('en')}</b>, any is enough`}</span></p>` : ''}
    <div class="r57-get"><p class="r57-haul-l"><span class="r57-ores">${x.els.map(e => matImg(e)).join('')}<b>${h.ore} ore</b></span>${chips({ gold: h.gold, dust: h.dust })}${want && x.els.includes(want) ? '<em>For the Keep</em>' : ''}</p></div>
    <div class="r57-go ${go.includes('disabled') ? 'off' : ''}">${go}</div><p class="r57-fine">${stays ? 'Nobody stays home for the Rift while they are away. ' : ''}${RAIDS_FULL - raidsToday() <= 1 ? raidLine() : ''}</p></div>`;
}
/** Who takes this place: everyone in the guild, and why somebody can not go. */
function chooser(x: Rift, i: number) {
  const party = partyFor(x), now = party[i], list = [...S.heroes as EHero[]].sort((a, b) => cx().heroPower(b) - cx().heroPower(a));
  const { m, close } = sheet('r57-pick', 'Who goes', `<div class="ec-body"><ul class="post53-l">${list.map(h => { const away = cx().busy(h.id), j = party.findIndex(q => q?.id === h.id), r = raids().find(q => q.heroes.includes(h.id));
    return `<li><button data-who="${h.id}" ${away || h === now ? 'disabled' : ''} class="${h === now ? 'on' : ''}" style="--tc:${TIER_COLOR[h.rarity]}"><i>${faceImg(h)}</i><span><b>${shortName(h.name)}</b><small>${CLASSES[h.cls as HeroClass].name}, power ${cx().heroPower(h)}</small>${away ? `<small>${r ? back(r) ? 'Home from a raid, waiting for you' : `On a raid for ${fmtLeft(r.ends - Date.now())}` : 'Away now'}</small>` : ''}</span><em>${h === now ? 'Goes' : away ? '' : j >= 0 ? 'Swap' : 'Choose'}</em></button></li>`; }).join('')}</ul>
    <button class="btn" data-hire>Hire a blade for a day</button></div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-who]').forEach(b => b.onclick = () => { const id = b.dataset.who!, ids = party.map(h => h?.id), j = ids.indexOf(id); if (j >= 0) ids[j] = ids[i]; ids[i] = id; picks[x.id] = ids; sfx('tap'); close(); cx().render(); });
  m.querySelector<HTMLButtonElement>('[data-hire]')!.onclick = () => { close(); cx().go('market'); };
}
export function bindRaids(app: HTMLElement) {
  if (!app.querySelector('.r57')) return; const look = (id: string) => { open = id; sfx('tap'); cx().render(); }, x = riftOf(open);
  app.querySelectorAll<HTMLButtonElement>('[data-rift]').forEach(b => b.onclick = () => look(b.dataset.rift!));
  app.querySelectorAll<HTMLButtonElement>('[data-r57-step]').forEach(b => b.onclick = () => look(RIFTS[RIFTS.indexOf(x) + +b.dataset.r57Step!]?.id ?? open));
  app.querySelectorAll<HTMLButtonElement>('[data-sock]').forEach(b => b.onclick = () => { sfx('tap'); chooser(x, +b.dataset.sock!); });
  app.querySelectorAll<HTMLButtonElement>('[data-r57-meet]').forEach(b => b.onclick = () => { sfx('tap'); const r = raids().find(q => q.id === b.dataset.r57Meet), plain = r && !asks(r) && !fights(r); meetRaid(plain ? undefined : b.dataset.r57Meet); }); // v146: one press brings in every haul that has nothing to ask
  app.querySelector<HTMLButtonElement>('#r57-send')?.addEventListener('click', () => { const hs = partyFor(x); if (hs.every(Boolean) && send(x, hs as EHero[])) { open = ''; /* the card goes on to the furthest rift the others can take */ cx().render(); cx().toast(hs.length === 1 ? `${shortName(hs[0]!.name)} is off to ${x.name}.` : `The party is off to ${x.name}.`); } });
}
/** Once a second while the page is open: the clocks, and a redraw when somebody is home. */
export function tickRaids() { let flip = false; document.querySelectorAll<HTMLElement>('[data-r57-t]').forEach(e => { const left = +e.dataset.r57T! - Date.now(); if (left <= 0) flip = true; else e.textContent = fmtClock(left); }); return flip; }

/** Raids that were out when v57 came: the map's raid comes home as one that is won, the long expedition pays at once. Then every
 *  raid is read field by field: a pasted save may hold anything, and nothing here may stop the start or turn a purse into NaN. */
function settleOld() {
  const num = (v: unknown, lo: number, hi: number, or = lo) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or, now = Date.now();
  const list: unknown[] = Array.isArray(S.qraids) ? S.qraids : [];
  const o = S.raid as { rift?: string; squad?: string[]; power?: number; pay?: number; sealed?: boolean; mods?: { loot?: number; gold?: number; rare?: number; scroll?: boolean } } | null | undefined;
  if (o && typeof o === 'object') list.push({ id: 'old57', rift: o.rift, heroes: Array.isArray(o.squad) ? o.squad : [], power: o.power, starts: now - 1000, ends: now, pay: o.pay, sealed: o.sealed, got: { ore: o.mods?.loot, rare: o.mods?.rare, gold: o.mods?.gold, scroll: o.mods?.scroll } });
  if (S.raid) S.raid = null;
  if (S.exped) { const p = num(S.exped.power, 0, 5000); S.gold += Math.round(40 + p); for (let i = 0; i < Math.min(60, 4 + Math.floor(p / 15)); i++) cx().addMat(pick(Object.keys(ELEMENTS) as El[]), cx().oreRarity(0.02)); S.exped = undefined; }
  S.qraids = list.flatMap((v): QRaid[] => {
    const r = v as (Partial<QRaid> & { sealed?: boolean }) | null; if (!r || typeof r !== 'object' || !RIFTS.some(x => x.id === r.rift) || !Array.isArray(r.heroes)) return [];
    const ms = riftOf(r.rift!).mins * 60_000, ends = Math.min(num(r.ends, 0, Infinity, now), now + Math.max(ms, 3 * 3_600_000)), f = r.fight, g = r.got;
    if (r.sealed) freePrize(r.rift!); // the old game spent the day's prize when the party left, and this party has not had it yet
    return [{ id: String(r.id).replace(/\W/g, '').slice(0, 12) || 'raid', rift: r.rift!, heroes: r.heroes.filter(h => typeof h === 'string').slice(0, 5), power: num(r.power, 0, 1e5), starts: Math.min(num(r.starts, 0, Infinity, now), ends - 1000), ends, pay: num(r.pay, 0, 1, 1), told: !!r.told,
      ...(f && typeof f === 'object' ? { fight: { ...(f.started ? { started: true } : {}), ...(typeof f.win === 'boolean' ? { win: f.win } : {}) } } : {}), ...(typeof r.ev === 'string' ? { ev: r.ev } : {}),
      ...(g && typeof g === 'object' ? { got: { ore: num(g.ore, 0, 60), rare: num(g.rare, 0, 10), gold: Math.round(num(g.gold, 0, 5000)), ...(g.scroll ? { scroll: true } : {}) } } : {}) } as QRaid];
  });
}
