// The raid map (The Marches): sending the squad to a rift, the event on the road, the guardian's fight and the haul.
// The raid itself lives in the save (S.raid). main.ts's clock decides when it stops, and hands over its helpers once in raidInit.
import { works } from './posts';
import { faceImg } from './avatars';
import { track } from './analytics';
import { img, matImg } from './cards';
import { clash, GUARDIANS } from './combat';
import { ALLY_SQUADS, B_MAX, CLASSES, ELEMENTS, ENCOUNTERS, RARITY, RARITY_COLOR, RECIPES, RIFTS, TIER, TIER_COLOR, type BId, type Effect, type El, type HeroClass, type Rarity, type Rift } from './data';
import { talent } from './econ';
import { ICON, svg } from './icons';
import { head } from './pages';
import { grantRelics, relicImg, rollRelic } from './relics';
import { sfx } from './sound';
import type { Extra } from './notices';
import { canOpen, givePrize, sealedUsed, SEALED_TIME, spendSealed, waysHTML, wayTag, wayWhy } from './sealed';
import { S, pick, rnd, save, type Hero } from './state';

interface Deps {
  render(): void; go(t: 'forge'): void; modal(html: string): HTMLElement; closeModal(m: HTMLElement): void;
  toast(msg: string, kind?: 'ok' | 'warn' | 'epic', extra?: Extra): void; buzz(p: number | number[]): void; gainXp(kind: 'win' | 'raid'): void;
  top3(): Hero[]; heroPower(h: Hero): number; squadPower(): number; squadHas(c: HeroClass): boolean;
  bl(id: BId): number; building(id: BId): { ends: number } | undefined; stageOf(l: number): number; expedHTML(): string;
  addChests(n: number): void; addMat(el: El, r: Rarity): void; oreRarity(boost: number): Rarity;
}
let d: Deps;
export const raidInit = (deps: Deps) => { d = deps; };

/** The rift whose sheet is open; '' when the player closed it, null when nothing was picked. */
let openRift: string | null = null, sealed = false;
export const pickRift = (id: string | null) => { openRift = id; sealed = false; };
export const pickWay = (b: HTMLElement) => { const id = openRift || S.raid?.rift; if (!id) return; if (b.dataset.way === 'sealed' && b.getAttribute('aria-disabled')) { d.toast(wayWhy(id), 'warn'); return; } sealed = b.dataset.way === 'sealed'; d.render(); };
/** The map raid's own haul for a squad of this power (loot()): the least and the most ore, before road events. */
const baseOre = (p: number) => 3 + Math.floor(p / 40);
const roadMs = (x: Rift, way: boolean) => Math.round(x.seconds * 1000 * (way ? SEALED_TIME : 1) * (1 - 0.04 * (works('gate') || 1)));

export const evAlert = () => !!(S.raid?.ev && !S.raid.ev.done && S.raid.ev.paused !== undefined);
export const fightAlert = () => !!(S.raid?.fight && !S.raid.fight.done && S.raid.fight.paused !== undefined);
export const raidAlert = () => evAlert() || fightAlert();
export const raidDone = () => !!S.raid && !raidAlert() && Date.now() >= S.raid.ends;
/** v47: where each rift stands on the photographed table map (public/img/v47/map.webp), in percent of the picture */
const PLACE: Record<string, [number, number]> = { rust: [21, 69], prism: [19.5, 48], bell: [20, 22], hollow: [41, 25], spire: [64.5, 22], crack: [86, 30] };
const MAP = '/img/v47/map.webp?v=1';
/** The rift's own corner of the map, for its sheet. */
const closeUp = (id: string) => { const [x, y] = PLACE[id], k = 3.2, at = (v: number) => Math.max(0, Math.min(100, (v * k - 50) / (k - 1))); return `<div class="sheet-art mp47-near" role="img" aria-label="${RIFTS.find(r => r.id === id)!.name}" style="background-image:url('${MAP}');background-size:${k * 100}% auto;background-position:${at(x).toFixed(1)}% ${at(y).toFixed(1)}%"></div>`; };
export function mapView() {
  const p = d.squadPower(), r = S.raid;
  const sel = openRift === '' ? null : openRift ?? r?.rift;
  const what = RIFTS.map((x, i) => { const locked = p < x.minPower, active = r?.rift === x.id;
    return { x, i, locked, active, cls: `${locked ? 'locked' : ''} ${active ? 'active' : ''} ${sel === x.id ? 'sel' : ''}`, say: locked ? `Needs squad power ${x.minPower}` : active ? (raidAlert() ? 'Needs you' : raidDone() ? 'Haul ready' : 'Your squad is here') : `${x.seconds}\u00a0s, about ${baseOre(p)}\u00a0ore, you fight the guardian`, way: locked || active ? '' : wayTag(x.id, d.top3()) }; });
  const pins = what.map(w => `<button class="mp-pin ${w.cls}" data-rift="${w.x.id}" style="left:${PLACE[w.x.id][0]}%;top:${PLACE[w.x.id][1]}%" aria-label="${w.x.name}. ${w.say}"><i aria-hidden="true">${w.locked ? svg(ICON.lock, 14) : w.i + 1}</i><span class="mp-tag" aria-hidden="true"><b>${w.x.name}</b><small>${w.say}</small>${w.way}</span></button>`).join('');
  const rows = what.map(w => `<button class="mp-row ${w.cls}" id="mr-${w.x.id}" data-rift="${w.x.id}"><i aria-hidden="true">${w.locked ? svg(ICON.lock, 14) : w.i + 1}</i><span><b>${w.x.name}</b><small>${w.say}</small></span>${w.way}</button>`).join('');
  const gl = d.bl('gate');
  return `${head('The Marches', 'Rift map', 'Pick a rift. Your top three heroes go.')}
  <section class="mapwrap mp47 ${sel ? 'with-sheet' : ''}">
    <div class="mp-map"><img class="mp-pic" src="${MAP}" alt="" decoding="async">${pins}</div>
    ${sel ? riftSheet(RIFTS.find(x => x.id === sel)!) : ''}
    <div class="mp-rows">${rows}</div>
  </section>
  <p class="map-key">${svg(ICON.lock, 14)}Diamonds show the hero rarity that opens a rift's sealed way. A green lock is one your squad can open today.</p>
  <div class="map-more"><div class="gate-strip">${img(`b-gate-${d.stageOf(Math.max(1, gl))}-sm`, 'gs-art', '')}<div><b>Raid Gate, level ${gl}</b><small>${gl ? `Raids ${4 * gl}% faster.` : 'Build it in Town.'}</small></div><button class="btn sm" id="gate-up">${d.building('gate') ? (Date.now() >= d.building('gate')!.ends ? 'Finish' : 'Building') : gl >= B_MAX ? 'Details' : 'Upgrade'}</button></div>
  ${d.expedHTML()}</div>`;
}

function riftSheet(x: Rift) {
  const r = S.raid, p = d.squadPower();
  const here = r?.rift === x.id;
  const ally = here && r?.ally !== undefined ? ALLY_SQUADS[r.ally] : null;
  const locked = p < x.minPower; if (sealed && (sealedUsed(x.id) || !canOpen(x.id, d.top3()))) sealed = false;
  const squad = d.top3().map(h => `<span class="ava" style="--cc:${CLASSES[h.cls].color}">${faceImg(h)}</span>`).join('')
    + (ally ? `<span class="plus">+</span>${ally.heroes.map(c => `<span class="ava ally" style="--cc:${CLASSES[c].color}">${faceImg({ cls: c })}</span>`).join('')}` : '');
  return `<aside class="sheet">
    <button class="iconbtn close" id="closesheet" aria-label="Close">${svg(ICON.close, 18)}</button>
    ${closeUp(x.id)}
    <div class="sheet-body">
      <small class="kicker meta"><span>${x.minPower ? `Needs ${x.minPower} power` : 'Starter rift'}</span><span>${x.seconds}&nbsp;s raid</span></small>
      <h2>${x.name}</h2><p class="lore">${x.lore}</p>
      ${here || locked ? `<div class="drops">${x.els.map(e => `<span class="drop">${matImg(e)}<small>${ELEMENTS[e].name}</small></span>`).join('')}</div>` : waysHTML(x.id, d.top3(), sealed, { ore: [baseOre(p), baseOre(p) + 2], r: { gold: Math.round(33 + x.minPower / 5), dust: 8 }, best: 'A relic every other raid. Beat the guardian for the full haul.' }, [`${Math.round(roadMs(x, false) / 1000)}\u00a0s`, `${Math.round(roadMs(x, true) / 1000)}\u00a0s`])}
      <p class="guardian-line">Guardian: <b>${GUARDIANS[x.id]?.name ?? 'unknown'}</b>. You fight it near the end of the raid. ${S.flags[`won-${x.id}`] ? 'One win in four leaves a chest.' : 'The first win always leaves a chest.'}</p>
      <div class="squadrow">${squad}<span class="sp">Squad power, your three strongest heroes <b>${p}</b></span></div>
      ${ally ? `<p class="allyname">Travelling with ${ally.guild}, led by ${ally.lead}</p>` : ''}
      ${here && r ? `
        <div class="progress ${raidAlert() ? 'paused' : ''}"><div id="prog"></div></div>
        ${fightAlert() ? `<button class="btn primary big pulse" id="fight">Fight the guardian</button>` : evAlert() ? `<button class="btn primary big pulse" id="event">Decide on the road</button>`
          : `<button class="btn primary big" id="loot" ${raidDone() ? '' : 'disabled'}>${raidDone() ? 'Collect the haul' : 'Squad on the road…'}</button>`}
        <div class="journal">${r.log.map(l => `<p>${l}</p>`).join('')}</div>`
      : `<button class="btn primary big" id="send" data-go="${x.id}" ${r || locked ? 'disabled' : ''}>${locked ? `Need squad power ${x.minPower}` : r ? 'Squad is busy' : 'Send the squad'}</button>`}
    </div></aside>`;
}

export function startRaid(id: string) {
  const x = RIFTS.find(r => r.id === id)!;
  const way = sealed && !sealedUsed(id) && canOpen(id, d.top3()), total = roadMs(x, way); if (way) spendSealed(id); sealed = false;
  // Never the same road event as one of the last three raids.
  const recent = String(S.flags.lastEv ?? '').split(',');
  const pool = ENCOUNTERS.filter(e => (e.id !== 'bell' || ['bell', 'hollow', 'crack'].includes(x.id)) && (e.id !== 'gears' || x.id !== 'rust') && !recent.includes(e.id));
  const ev = pick(pool);
  S.flags.lastEv = [ev.id, ...recent].slice(0, 3).join(',');
  S.raid = { sealed: way || undefined, squad: d.top3().map(h => h.id), rift: x.id, ends: Date.now() + total, total, power: d.squadPower(), mods: { loot: 0, gold: 0, rare: 0 },
    ev: { id: ev.id, at: 0.3 + rnd() * 0.15, done: false }, fight: { at: 0.72 + rnd() * 0.1, done: false }, log: [`The squad heads into ${x.name}: ${d.top3().map(h => h.name).join(', ')}.`] };
  openRift = x.id; save(); d.render(); d.buzz(30); sfx('go'); track('raid_started', { rift: x.id, sealed: way });
}

export function showEncounter() {
  const r = S.raid; if (!r?.ev || r.ev.done || document.querySelector('.modal')) return;
  const ev = ENCOUNTERS.find(e => e.id === r.ev!.id)!;
  const p = d.squadPower();
  const m = d.modal(`<div class="panel encounter">${img(ev.art, 'enc-art')}<div class="enc-body">
    <small class="kicker">On the road</small><h2>${ev.title}</h2><p>${ev.text}</p>
    <div class="choices">${ev.choices.map((c, i) => {
      const noHero = c.need && !d.squadHas(c.need), poor = c.cost && S.gold < c.cost;
      const tag = c.need ? `<em style="--cc:${CLASSES[c.need].color}" class="need">${CLASSES[c.need].name}${noHero ? ', not in squad' : ''}</em>`
        : c.power ? `<em class="risk">Risky, ${p >= c.power ? 100 : Math.round((p / c.power) * 60)}%</em>` : c.cost ? `<em>${c.cost} gold${poor ? ', not enough' : ''}</em>` : '<em>Safe</em>';
      return `<button class="choice" data-ch="${i}" style="--i:${i}" ${noHero || poor ? 'disabled' : ''}><span>${c.label}</span>${tag}</button>`;
    }).join('')}</div></div></div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-ch]').forEach(b => b.onclick = () => {
    const c = ev.choices[+b.dataset.ch!];
    const win = !c.power || p >= c.power || rnd() < (p / c.power) * 0.6;
    const eff = win ? c.ok : (c.fail ?? {}); const txt = win ? c.okText : (c.failText ?? '');
    if (c.cost) S.gold -= c.cost;
    track('raid_event_choice', { event: ev.id, choice: +b.dataset.ch!, win });
    applyEffect(eff, ev.id);
    r.log.push(`<b>${ev.title}.</b> ${c.label}. ${txt}`);
    r.ends = Date.now() + Math.max(1500, (r.ev!.paused ?? 0) + (eff.time ?? 0) * r.total);
    r.ev!.done = true; delete r.ev!.paused;
    save(); d.buzz(25); sfx(win ? 'good' : 'bad');
    const gains = [eff.ally ? 'Allies joined' : '', eff.rare ? `+${eff.rare} rare ore` : '', eff.loot && eff.loot > 0 ? `+${eff.loot} ore` : '', eff.loot && eff.loot < 0 ? `${eff.loot} ore` : '', eff.gold ? `+${eff.gold} gold` : '', eff.scroll ? 'Recipe scroll' : '', eff.time && eff.time > 0 ? 'Slower raid' : '', eff.time && eff.time < 0 ? 'Shortcut' : '', eff.wound ? 'Wounded' : ''].filter(Boolean);
    m.querySelector('.enc-body')!.innerHTML = `<small class="kicker ${win ? '' : 'bad'}">${win ? 'And so it went' : 'It went wrong'}</small><h2>${ev.title}</h2><p>${txt}</p>
      ${gains.length ? `<div class="gains">${gains.map((g, i) => `<span style="--i:${i}">${g}</span>`).join('')}</div>` : ''}<button class="btn primary big" id="go">Continue</button>`;
    m.querySelector('#go')!.addEventListener('click', () => { d.closeModal(m); d.render(); });
  });
}

let clashing = false;
export async function startClash() {
  const r = S.raid; if (!r?.fight || r.fight.done || clashing || document.querySelector('.modal')) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  clashing = true;
  // A fight left by reloading the page counts as a retreat, so a reload never resets a losing fight.
  const res = r.fight.started ? { win: false, rounds: 0, retreat: true } : (r.fight.started = true, save(), await clash(rift, d.top3().map(h => ({ cls: h.cls, hid: h.hid, name: h.name, power: d.heroPower(h), rarity: h.rarity })),
    { modal: d.modal, closeModal: d.closeModal, img, sfx, buzz: d.buzz, track, rnd }));
  clashing = false;
  const g = GUARDIANS[rift.id]?.name ?? 'The guardian';
  if (!res.win && res.retreat && !res.rounds) d.toast('The fight was interrupted, so the squad fell back.', 'warn');
  if (res.win) { d.gainXp('win'); r.mods.rare += 1;
    // The first win over each guardian always leaves a chest; later wins do one time in four.
    if (!S.flags[`won-${rift.id}`] || rnd() < 0.25) { d.addChests(1); r.log.push('<b>A sealed chest</b> lay in its hoard. It waits in Heroes, Inventory.'); setTimeout(() => d.toast('The guardian left a supply chest.', 'epic', { act: { label: 'Open', run: () => document.dispatchEvent(new CustomEvent('rf-supply', { detail: 'any' })), still: () => S.chests > 0 } }), 400); }
    S.flags[`won-${rift.id}`] = true; r.mods.gold += 15 + rift.minPower / 5; r.mods.loot += 1; r.log.push(`<b>${g}.</b> Beaten in ${res.rounds} rounds. Its hoard is yours.`); }
  else { r.mods.loot -= 2; r.wound = true; r.log.push(`<b>${g}.</b> ${res.retreat ? 'The squad retreated' : 'The squad was beaten back'} and lost part of the haul.`); }
  r.ends = Date.now() + Math.max(1500, r.fight.paused ?? 0);
  r.fight.done = true; r.fight.win = res.win; delete r.fight.paused;
  save(); d.render();
}

function applyEffect(e: Effect, evId: string) {
  const r = S.raid!;
  r.mods.loot += e.loot ?? 0; r.mods.rare += e.rare ?? 0; r.mods.gold += e.gold ?? 0;
  if (e.scroll) r.mods.scroll = true;
  if (e.ally) r.ally = Math.floor(rnd() * ALLY_SQUADS.length);
  if (e.wound) r.wound = true;
  if (evId === 'squad') S.flags.squad = true;
}

export function loot() {
  const r = S.raid; if (!r || Date.now() < r.ends) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  const n = Math.max(1, 3 + Math.floor(r.power / 40) + r.mods.loot - (r.wound ? 1 : 0));
  const got: [El, Rarity][] = [];
  for (let i = 0; i < n; i++) { const rar = d.oreRarity(rift.boost); const el = pick(rift.els); d.addMat(el, rar); got.push([el, rar]); }
  for (let i = 0; i < r.mods.rare; i++) { const el = pick(rift.els); const rar: Rarity = rnd() < 0.25 ? 2 : 1; d.addMat(el, rar); got.push([el, rar]); }
  let scroll = '';
  if (r.mods.scroll) {
    const hidden = RECIPES.filter(x => !S.found[x.key] && !S.scrolls.includes(x.key));
    if (hidden.length) { const x = pick(hidden); S.scrolls.push(x.key); scroll = x.name; }
  }
  const rk = 1 + 0.08 * talent('raid'); // v16: the Sure roads talent
  const gold = Math.round((10 + Math.floor(rnd() * 15) + r.mods.gold) * rk); S.gold += gold;
  const dust = Math.round((5 + Math.floor(rnd() * 6)) * rk); S.dust = (S.dust ?? 0) + dust;
  const prize = r.sealed ? givePrize(rift.id, S.heroes.filter(h => (r.squad ?? []).includes(h.id))) : '';
  const shared = r.ally !== undefined;
  const relic = rnd() < 0.5 ? grantRelics([rollRelic(2 + Math.floor(r.power / 40))])[0] : undefined; // v20: raids are where relics hide
  d.gainXp('raid');
  track('raid_finished', { rift: rift.id, items: got.length, shared });
  S.flags.raid = true; S.flags.raids = +(S.flags.raids ?? 0) + 1; S.raid = null; openRift = null; save(); d.buzz([30, 30, 80]); sfx('loot');
  const m = d.modal(`<div class="panel haul"><small class="kicker">${rift.name}</small><h2>The haul${shared ? ', shared with allies' : ''}</h2>
    <div class="haul-grid">${got.map(([el, rar], i) => `<span class="htile r${rar}" style="--i:${i};--rc:${RARITY_COLOR[rar]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[rar]}</em></span>`).join('')}
    <span class="htile gold" style="--i:${got.length}"><i class="coin big"></i><small>+${gold} gold</small></span><span class="htile"><i class="dust big"></i><small>+${dust} dust</small></span>${relic ? `<span class="htile relic t${relic.r}" style="--i:${got.length + 2};--rc:${TIER_COLOR[relic.r]}">${relicImg(relic, 'mimg')}<small>${relic.name}</small><em>${relic.fresh ? 'New ' : ''}${TIER[relic.r]} relic</em></span>` : ''}</div>
    ${prize ? `<p class="epic">From the sealed way: ${prize}</p>` : ''}${scroll ? `<p class="epic">Recipe scroll: ${scroll}</p>` : ''}<button class="btn primary big" id="ok">Take it to the forge</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { d.closeModal(m); d.go('forge'); d.render(); });
}
