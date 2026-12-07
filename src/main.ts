import './style.css';
import {
  ALLY_SQUADS, CHAPTERS, CHEST_ODDS, CLASSES, ELEMENTS, ENCOUNTERS, FAQ, HEROES, COMMON_HERO, HERO_POOL, KEY_LIMIT_PER_WALLET, ORE_ODDS,
  RARITY, RARITY_COLOR, RECIPES, RIFTS, TOTAL_KEYS, recipeKey, type Effect, type El, type HeroClass, type Rarity, type Rift,
} from './data';
import { elementIcon } from './art';
import { connectWallet, devnetBalance, disconnectWallet, shortAddr } from './wallet';
import { sfx, setMuted, isMuted } from './sound';
import { track } from './analytics';
import { clash, GUARDIANS } from './combat';

// ---------- art ----------
const ART = (n: string) => `/art/v3/${n}.webp${n.startsWith('h-') ? '?r=4' : ''}`;
const img = (n: string, cls = '', alt = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="${alt}" decoding="async" draggable="false">`;
const matImg = (el: El) => `<span class="mat-ic" style="--ec:${ELEMENTS[el].color}"><span class="mfb">${elementIcon(el, 0, 40)}</span>${img(`mat-${el}-sm`, 'mimg', ELEMENTS[el].name)}</span>`;
const heroArt = (h: { cls: HeroClass; hid?: string }, sm = true) => `h-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
const itemImg = (icon: number, cls = '') => img(`item-${icon}-sm`, cls);

function cardHTML(h: { cls: HeroClass; hid?: string; name: string; rarity: Rarity }, power: number, extra = '') {
  const c = CLASSES[h.cls];
  return `<div class="hcard r${h.rarity} ${extra}" style="--cc:${c.color};--rc:${RARITY_COLOR[h.rarity]}">
    <div class="hc-bg"></div>${img(heroArt(h), 'hc-art', h.name)}
    <div class="hc-glare"></div>
    <div class="hc-top"><span class="hc-pow">${power}</span><span class="hc-gems">${'<i></i>'.repeat(h.rarity + 1)}</span></div>
    <div class="hc-plate"><b>${h.name}</b><small><i style="background:${c.color}"></i>${c.name}</small><em>${RARITY[h.rarity]}</em></div>
  </div>`;
}

// ---------- state ----------
interface Hero { id: string; hid?: string; cls: HeroClass; name: string; rarity: Rarity; base: number; itemId?: string }
interface Item { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; icon: number }
interface Raid {
  rift: string; ends: number; power: number; total: number;
  ev?: { id: string; at: number; done: boolean; paused?: number };
  mods: { loot: number; gold: number; rare: number; scroll?: boolean };
  fight?: { at: number; done: boolean; paused?: number; win?: boolean; started?: boolean };
  ally?: number; wound?: boolean; log: string[];
}
interface State {
  v: 3; wallet: string | null; gold: number; mats: Record<string, number>; hearts: number;
  heroes: Hero[]; items: Item[]; found: Record<string, { by: string; at: number }>; scrolls: string[];
  chests: number; betaChest: boolean; keys: number; keysBought: number; legendSerial: number;
  raid: Raid | null; flags: Record<string, boolean | number>; seenCh: string[]; pool: number[]; intro: boolean;
}

const KEY = 'riftforge-state-v3';
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const uidGen = () => Math.random().toString(36).slice(2, 9);

function fresh(): State {
  return {
    v: 3, wallet: null, gold: 50, mats: { 'iron:0': 3, 'ash:0': 2, 'crystal:0': 2, 'copper:0': 1 }, hearts: 0,
    heroes: [
      { id: uidGen(), hid: 'bor', cls: 'smith', name: 'Bor Anvilson', rarity: 0, base: 10 },
      { id: uidGen(), hid: 'lira', cls: 'hacker', name: 'Lira Null', rarity: 0, base: 10 },
      { id: uidGen(), hid: 'wren', cls: 'hunter', name: 'Wren Greycoat', rarity: 0, base: 10 },
    ],
    items: [], found: {}, scrolls: [], chests: 0, betaChest: false, keys: 0, keysBought: 0, legendSerial: 0,
    raid: null, flags: {}, seenCh: ['night'], pool: [...HERO_POOL], intro: false,
  };
}
let S: State = (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || ''); if (s?.v === 3) return s; } catch { /* new state */ }
  return fresh();
})();
// Saves from before the 20-hero roster: give each hero the closest roster entry of its own trade. Trade, rarity and power stay as saved.
for (const h of S.heroes) {
  if (h.hid) continue;
  const same = HEROES.filter(x => x.cls === h.cls).sort((x, y) => Math.abs(x.rarity - h.rarity) - Math.abs(y.rarity - h.rarity));
  const d = same.find(x => x.name.startsWith(h.name)) ?? same[0];
  if (!d) continue;
  h.hid = d.id; h.name = d.name;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ } };

const heroPower = (h: Hero) => h.base + (S.items.find(i => i.id === h.itemId)?.power ?? 0);
const top3 = () => S.heroes.slice().sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 3);
const squadPower = () => top3().reduce((a, h) => a + heroPower(h), 0);
const squadHas = (c: HeroClass) => top3().some(h => h.cls === c);
const addMat = (el: El, r: Rarity, n = 1) => { const k = `${el}:${r}`; S.mats[k] = (S.mats[k] ?? 0) + n; };
const playerName = () => (S.wallet ? shortAddr(S.wallet) : 'You');
const oreRarity = (boost: number): Rarity => { const x = rnd(); return x < ORE_ODDS[0] - boost * 4 ? 0 : x < ORE_ODDS[1] - boost ? 1 : x < ORE_ODDS[2] - boost / 10 ? 2 : 3; };

// ---------- shell ----------
type Tab = 'map' | 'forge' | 'squad' | 'chests' | 'book' | 'story' | 'faq';
const TABS: Tab[] = ['map', 'forge', 'squad', 'chests', 'book', 'story', 'faq'];
const TAB_NAME: Record<Tab, string> = { map: 'Map', forge: 'Forge', squad: 'Squad', chests: 'Chests', book: 'Book', story: 'Story', faq: 'FAQ' };
const TAB_ICON: Record<Tab, string> = {
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  forge: '<path d="M4 15h11l3-4H8L6 8H3zM9 15v5m6-5v5M7 20h10"/>',
  squad: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c1-4 4-6 6-6s5 2 6 6M10 20c1-4 4-6 6-6s5 2 6 6"/>',
  chests: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3"/>',
  book: '<path d="M4 4h7v16H4zM13 4h7v16h-7"/>',
  story: '<path d="M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4"/>',
  faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 17h.01"/>',
};
const svg = (d: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 010 8"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>',
  sword: '<path d="M14 4h6v6L9 21l-6-6zM5 13l6 6"/>',
};
let tab: Tab = TABS.includes(location.hash.slice(1) as Tab) ? (location.hash.slice(1) as Tab) : 'map';
let crucible: string[] = [];
let useHeart = false;
let openRift: string | null = null;
let installEvt: (Event & { prompt: () => void }) | null = null;
let lastGold = S.gold;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e as typeof installEvt; render(); });
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no vibration */ } };

const app = document.querySelector<HTMLDivElement>('#app')!;

function toast(msg: string, kind: 'ok' | 'warn' | 'epic' = 'ok') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3400); setTimeout(() => t.remove(), 4000);
}

const chapterOpen = (id: string) => ({
  night: true, firstcraft: S.items.length > 0, firstraid: !!S.flags.raid, lanterns: !!S.flags.squad,
  heart: !!S.flags.chest, prism: squadPower() >= 40, spire: squadPower() >= 140,
} as Record<string, boolean>)[id];
function checkChapters() {
  const nu = CHAPTERS.filter(c => chapterOpen(c.id) && !S.seenCh.includes(c.id));
  if (!nu.length) return;
  S.seenCh.push(...nu.map(c => c.id)); save();
  setTimeout(() => toast(`New chapter: "${nu[0].title}". Open Story to read it.`, 'epic'), 900);
}
const evAlert = () => !!(S.raid?.ev && !S.raid.ev.done && S.raid.ev.paused !== undefined);
const fightAlert = () => !!(S.raid?.fight && !S.raid.fight.done && S.raid.fight.paused !== undefined);
const raidAlert = () => evAlert() || fightAlert();
const raidDone = () => !!S.raid && !raidAlert() && Date.now() >= S.raid.ends;

function go(t: Tab) {
  if (t === tab) return;
  tab = t; openRift = null; history.replaceState(null, '', '#' + t);
  if (t === 'story') { S.flags.readCh = S.seenCh.length; save(); } sfx('tap'); track('tab_viewed', { tab: t });
  const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
  if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(() => render());
  else render();
  window.scrollTo({ top: 0 });
}

function render() {
  const dot = (t: Tab) => (t === 'map' && (raidAlert() || raidDone())) || (t === 'story' && S.seenCh.length > +(S.flags.readCh ?? 1)) || (t === 'chests' && S.chests > 0 && S.keys > 0) ? '<b class="dot"></b>' : '';
  const nav = TABS.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}" aria-label="${TAB_NAME[t]}">${svg(TAB_ICON[t])}<span>${TAB_NAME[t]}</span>${dot(t)}</button>`).join('');
  app.innerHTML = `
  <header class="hud">
    <a class="brand" href="#map" data-tab="map">${img('logo-sm', 'logo', 'Riftforge')}<span class="word">Riftforge</span></a>
    <div class="res">
      <span class="chip" title="Gold"><i class="coin"></i><b id="gold">${lastGold}</b></span>
      <span class="chip" title="Rift Hearts">${img('heart-sm', 'chip-ic')}<b>${S.hearts}</b></span>
      <span class="chip" title="Keys">${img('key-sm', 'chip-ic')}<b>${S.keys}</b></span>
      <span class="chip power" title="Squad power">${svg(ICON.sword, 16)}<b>${squadPower()}</b></span>
    </div>
    <div class="hud-r">
      <button class="iconbtn" id="mute" aria-label="Sound">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}</button>
      ${installEvt ? `<button class="btn ghost sm" id="install">Install</button>` : ''}
      ${S.wallet ? `<button class="btn ghost sm" id="wallet">${shortAddr(S.wallet)} <em id="bal"></em></button>` : `<button class="btn sm" id="wallet">Connect wallet</button>`}
    </div>
  </header>
  <nav class="rail">${nav}</nav>
  <main class="view v-${tab}">${{ map: mapView, forge: forgeView, squad: squadView, chests: chestsView, book: bookView, story: storyView, faq: faqView }[tab]()}</main>
  <nav class="bottombar">${nav}</nav>`;
  bind();
  if (S.gold !== lastGold) countUp(document.getElementById('gold')!, lastGold, S.gold);
  lastGold = S.gold;
  if (S.wallet) devnetBalance(S.wallet).then(b => { const e = document.getElementById('bal'); if (e && b !== null) e.textContent = `${b.toFixed(2)} SOL`; });
  checkChapters();
}

function countUp(el: HTMLElement, from: number, to: number) {
  const t0 = performance.now();
  el.parentElement?.classList.add('bump');
  const step = (t: number) => { const k = Math.min(1, (t - t0) / 600); el.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const head = (kicker: string, title: string, sub = '') => `<div class="vhead"><small class="kicker">${kicker}</small><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

// ---------- map ----------
function mapView() {
  const p = squadPower(), r = S.raid;
  const pts = RIFTS.map(x => `${x.x},${x.y}`).join(' ');
  const nodes = RIFTS.map((x, i) => {
    const locked = p < x.minPower, active = r?.rift === x.id;
    return `<button class="node ${locked ? 'locked' : ''} ${active ? 'active' : ''} ${(openRift || r?.rift) === x.id ? 'sel' : ''}" data-rift="${x.id}" style="left:${x.x}%;top:${x.y}%;--i:${i}">
      <span class="node-art">${img(`rift-${x.id}-sm`, '', x.name)}</span>
      ${active ? `<span class="ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="100"/></svg></span>` : ''}
      <span class="node-tag">${locked ? svg(ICON.lock, 12) : ''}<b>${x.name}</b><small>${locked ? `Power ${x.minPower}` : active ? (raidAlert() ? 'Event!' : raidDone() ? 'Haul ready' : 'Raiding…') : `${x.seconds}s raid`}</small></span>
    </button>`;
  }).join('');
  const sel = openRift === '' ? null : openRift ?? r?.rift;
  return `${head('The Borderlands', 'Rift Map', 'Pick a rift. Your three strongest heroes go. Every raid meets something on the road.')}
  <section class="mapwrap ${sel ? 'with-sheet' : ''}">
    <div class="map">
      ${img('map', 'map-bg')}
      <svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="8,84 ${pts}"/></svg>
      <div class="home" style="left:8%;top:84%">${img('forge-sm', '', 'Your forge')}<span class="node-tag"><b>Your forge</b></span></div>
      ${nodes}
    </div>
    ${sel ? riftSheet(RIFTS.find(x => x.id === sel)!) : ''}
  </section>`;
}

function riftSheet(x: Rift) {
  const r = S.raid, p = squadPower();
  const here = r?.rift === x.id;
  const ally = here && r?.ally !== undefined ? ALLY_SQUADS[r.ally] : null;
  const locked = p < x.minPower;
  const squad = top3().map(h => `<span class="ava" style="--cc:${CLASSES[h.cls].color}">${img(heroArt(h), '', h.name)}</span>`).join('')
    + (ally ? `<span class="plus">+</span>${ally.heroes.map(c => `<span class="ava ally" style="--cc:${CLASSES[c].color}">${img(heroArt({ cls: c }))}</span>`).join('')}` : '');
  return `<aside class="sheet">
    <button class="iconbtn close" id="closesheet" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="sheet-art">${img(`rift-${x.id}`, '', x.name)}</div>
    <div class="sheet-body">
      <small class="kicker meta"><span>${x.minPower ? `Needs ${x.minPower} power` : 'Starter rift'}</span><span>${x.seconds}s raid</span></small>
      <h2>${x.name}</h2><p class="lore">${x.lore}</p>
      <div class="drops">${x.els.map(e => `<span class="drop">${matImg(e)}<small>${ELEMENTS[e].name}</small></span>`).join('')}</div>
      <p class="guardian-line">Guardian: <b>${GUARDIANS[x.id]?.name ?? 'unknown'}</b>. You fight it near the end of the raid.</p>
      <div class="squadrow">${squad}<span class="sp">Squad power <b>${p}</b></span></div>
      ${ally ? `<p class="allyname">Travelling with ${ally.guild}, led by ${ally.lead}</p>` : ''}
      ${here && r ? `
        <div class="progress ${raidAlert() ? 'paused' : ''}"><div id="prog"></div></div>
        ${fightAlert() ? `<button class="btn primary big pulse" id="fight">The guardian blocks the way. Fight</button>` : evAlert() ? `<button class="btn primary big pulse" id="event">Something on the road. Decide</button>`
          : `<button class="btn primary big" id="loot" ${raidDone() ? '' : 'disabled'}>${raidDone() ? 'Collect the haul' : 'Squad on the road…'}</button>`}
        <div class="journal">${r.log.map(l => `<p>${l}</p>`).join('')}</div>`
      : `<button class="btn primary big" id="send" data-go="${x.id}" ${r || locked ? 'disabled' : ''}>${locked ? `Need squad power ${x.minPower}` : r ? 'Squad is busy' : 'Send the squad'}</button>`}
    </div></aside>`;
}

function startRaid(id: string) {
  const x = RIFTS.find(r => r.id === id)!;
  const total = x.seconds * 1000;
  const pool = ENCOUNTERS.filter(e => e.id !== 'bell' || ['bell', 'hollow', 'crack'].includes(x.id));
  const ev = pick(pool);
  S.raid = { rift: x.id, ends: Date.now() + total, total, power: squadPower(), mods: { loot: 0, gold: 0, rare: 0 },
    ev: { id: ev.id, at: 0.3 + rnd() * 0.15, done: false }, fight: { at: 0.72 + rnd() * 0.1, done: false }, log: [`The squad heads into ${x.name}: ${top3().map(h => h.name).join(', ')}.`] };
  openRift = x.id; save(); render(); buzz(30); sfx('go'); track('raid_started', { rift: x.id });
}

function tick() {
  const r = S.raid; if (!r || document.querySelector('.title, .tale')) return; // road events wait until the front door closes
  if (r.ev && !r.ev.done && r.ev.paused === undefined && 1 - (r.ends - Date.now()) / r.total >= r.ev.at) {
    r.ev.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]); sfx('alert');
    render();
    if (tab === 'map') showEncounter(); else toast('Your squad stopped: something on the road. Open the Map.', 'warn');
    return;
  }
  if (raidAlert()) return;
  const f = r.fight;
  if (f && !f.done && f.paused === undefined && (!r.ev || r.ev.done) && 1 - (r.ends - Date.now()) / r.total >= f.at) {
    f.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]); sfx('alert');
    render();
    if (tab === 'map') startClash(); else toast('The rift guardian blocks the way. Open the Map to fight.', 'warn');
    return;
  }
  const k = Math.max(0, Math.min(1, 1 - (r.ends - Date.now()) / r.total));
  const el = document.getElementById('prog'); if (el) el.style.width = `${k * 100}%`;
  document.querySelectorAll<SVGCircleElement>('.node.active .ring circle').forEach(c => { c.style.strokeDashoffset = String(100 - k * 100); });
  if (k >= 1 && tab === 'map' && document.querySelector('#loot[disabled]')) render();
}

function showEncounter() {
  const r = S.raid; if (!r?.ev || r.ev.done || document.querySelector('.modal')) return;
  const ev = ENCOUNTERS.find(e => e.id === r.ev!.id)!;
  const p = squadPower();
  const m = modal(`<div class="panel encounter">${img(ev.art, 'enc-art')}<div class="enc-body">
    <small class="kicker">On the road</small><h2>${ev.title}</h2><p>${ev.text}</p>
    <div class="choices">${ev.choices.map((c, i) => {
      const noHero = c.need && !squadHas(c.need), poor = c.cost && S.gold < c.cost;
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
    save(); buzz(25); sfx(win ? 'good' : 'bad');
    const gains = [eff.ally ? 'Allies joined' : '', eff.rare ? `+${eff.rare} rare ore` : '', eff.loot && eff.loot > 0 ? `+${eff.loot} ore` : '', eff.loot && eff.loot < 0 ? `${eff.loot} ore` : '', eff.gold ? `+${eff.gold} gold` : '', eff.scroll ? 'Recipe scroll' : '', eff.time && eff.time > 0 ? 'Slower raid' : '', eff.time && eff.time < 0 ? 'Shortcut' : '', eff.wound ? 'Wounded' : ''].filter(Boolean);
    m.querySelector('.enc-body')!.innerHTML = `<small class="kicker ${win ? '' : 'bad'}">${win ? 'And so it went' : 'It went wrong'}</small><h2>${ev.title}</h2><p>${txt}</p>
      ${gains.length ? `<div class="gains">${gains.map((g, i) => `<span style="--i:${i}">${g}</span>`).join('')}</div>` : ''}<button class="btn primary big" id="go">Continue</button>`;
    m.querySelector('#go')!.addEventListener('click', () => { closeModal(m); render(); });
  });
}

// The vault chest is a Meshy model on the shared 3D stage; the 2D picture stays if WebGL or the file is missing.
let chest3d: { dispose(): void } | null = null;
function mountChest3d() {
  chest3d?.dispose(); chest3d = null;
  const host = document.getElementById('chestart'); if (!host) return;
  import('./model3d').then(m => m.mountModel(host, '/models/chest/rift-chest.glb', { size: 2, spin: 0.35, tilt: 0.32 }))
    .then(st => { if (!st) return; if (!host.isConnected) { st.dispose(); return; } chest3d = st; host.classList.add('has3d'); })
    .catch(() => { /* keep the picture */ });
}

let clashing = false;
async function startClash() {
  const r = S.raid; if (!r?.fight || r.fight.done || clashing || document.querySelector('.modal')) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  clashing = true;
  // A fight left by reloading the page counts as a retreat, so a reload never resets a losing fight.
  const res = r.fight.started ? { win: false, rounds: 0, retreat: true } : (r.fight.started = true, save(), await clash(rift, top3().map(h => ({ cls: h.cls, hid: h.hid, name: h.name, power: heroPower(h), rarity: h.rarity })),
    { modal, closeModal, img, sfx, buzz, track, rnd }));
  clashing = false;
  const g = GUARDIANS[rift.id]?.name ?? 'The guardian';
  if (!res.win && res.retreat && !res.rounds) toast('The fight was interrupted, so the squad fell back.', 'warn');
  if (res.win) { r.mods.rare += 1; r.mods.gold += 15 + rift.minPower / 5; r.mods.loot += 1; r.log.push(`<b>${g}.</b> Beaten in ${res.rounds} rounds. Its hoard is yours.`); }
  else { r.mods.loot -= 2; r.wound = true; r.log.push(`<b>${g}.</b> ${res.retreat ? 'The squad retreated' : 'The squad was beaten back'} and lost part of the haul.`); }
  r.ends = Date.now() + Math.max(1500, r.fight.paused ?? 0);
  r.fight.done = true; r.fight.win = res.win; delete r.fight.paused;
  save(); render();
}

function applyEffect(e: Effect, evId: string) {
  const r = S.raid!;
  r.mods.loot += e.loot ?? 0; r.mods.rare += e.rare ?? 0; r.mods.gold += e.gold ?? 0;
  if (e.scroll) r.mods.scroll = true;
  if (e.ally) r.ally = Math.floor(rnd() * ALLY_SQUADS.length);
  if (e.wound) r.wound = true;
  if (evId === 'squad') S.flags.squad = true;
}

function loot() {
  const r = S.raid; if (!r || Date.now() < r.ends) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  const n = Math.max(1, 3 + Math.floor(r.power / 40) + r.mods.loot - (r.wound ? 1 : 0));
  const got: [El, Rarity][] = [];
  for (let i = 0; i < n; i++) { const rar = oreRarity(rift.boost); const el = pick(rift.els); addMat(el, rar); got.push([el, rar]); }
  for (let i = 0; i < r.mods.rare; i++) { const el = pick(rift.els); const rar: Rarity = rnd() < 0.25 ? 2 : 1; addMat(el, rar); got.push([el, rar]); }
  let scroll = '';
  if (r.mods.scroll) {
    const hidden = RECIPES.filter(x => !S.found[x.key] && !S.scrolls.includes(x.key));
    if (hidden.length) { const x = pick(hidden); S.scrolls.push(x.key); scroll = x.name; }
  }
  const gold = 10 + Math.floor(rnd() * 15) + r.mods.gold; S.gold += gold;
  const shared = r.ally !== undefined;
  track('raid_finished', { rift: rift.id, items: got.length, shared });
  S.flags.raid = true; S.raid = null; openRift = null; save(); buzz([30, 30, 80]); sfx('loot');
  const m = modal(`<div class="panel haul"><small class="kicker">${rift.name}</small><h2>The haul${shared ? ', shared with allies' : ''}</h2>
    <div class="haul-grid">${got.map(([el, rar], i) => `<span class="htile r${rar}" style="--i:${i};--rc:${RARITY_COLOR[rar]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[rar]}</em></span>`).join('')}
    <span class="htile gold" style="--i:${got.length}"><i class="coin big"></i><small>+${gold} gold</small></span></div>
    ${scroll ? `<p class="epic">Recipe scroll: ${scroll}</p>` : ''}<button class="btn primary big" id="ok">Take it to the forge</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('forge'); render(); });
}

// ---------- forge ----------
function forgeView() {
  const mats = Object.entries(S.mats).filter(([, n]) => n > 0).sort((a, b) => +b[0].split(':')[1] - +a[0].split(':')[1] || a[0].localeCompare(b[0]));
  const slots = [0, 1, 2, 3].map(i => {
    const c = crucible[i]; if (!c) return `<div class="slot" style="--i:${i}"><span>${i < 2 ? '+' : ''}</span></div>`;
    const [el, r] = c.split(':') as [El, string];
    return `<button class="slot full" data-rm="${i}" style="--ec:${ELEMENTS[el].color};--rc:${RARITY_COLOR[+r]}" title="Remove">${matImg(el)}</button>`;
  }).join('');
  const els = crucible.map(c => c.split(':')[0] as El);
  const match = els.length >= 2 ? RECIPES.find(r => r.key === recipeKey(els)) : undefined;
  const hint = els.length < 2 ? 'Add at least two materials from the storehouse.' : match && (S.found[match.key] || S.scrolls.includes(match.key)) ? `This makes: <b>${match.name}</b>` : 'Unknown mix. It may be a new recipe, or slag.';
  return `${head('Your forge', 'The Furnace', 'Combine 2–4 materials, then strike the metal three times. The right mix reveals a recipe, and your name stays on it.')}
  <section class="forge">
    <div class="stage">
      <div class="stage-art">${img('forge', '', 'Forge')}</div>
      <div class="slots">${slots}</div>
      <p class="mixhint">${hint}</p>
      <label class="heartopt ${S.hearts ? '' : 'dis'}"><input type="checkbox" id="heart" ${useHeart ? 'checked' : ''} ${S.hearts ? '' : 'disabled'}/>
        ${img('heart-sm', 'chip-ic')}<span>Add a Rift Heart <small>Legendary craft: quality 80+ and one Epic material</small></span></label>
      <button class="btn primary big" id="smelt" ${crucible.length >= 2 ? '' : 'disabled'}>Smelt</button>
    </div>
    <div class="side">
      <div class="box"><h3>Storehouse</h3>
        <div class="mats">${mats.length ? mats.map(([k, n], i) => matTile(k, n - crucible.filter(c => c === k).length, i)).join('') : '<p class="muted">Empty. Send your squad into a rift.</p>'}</div></div>
      <div class="box"><h3>Forged <span>${S.items.length}</span></h3>
        <div class="items">${S.items.length ? S.items.slice().reverse().map(itemTile).join('') : '<p class="muted">Nothing yet. The first strike is yours.</p>'}</div></div>
    </div>
  </section>`;
}

function matTile(k: string, n: number, i: number) {
  const [el, r] = k.split(':') as [El, string];
  return `<button class="mtile r${r}" data-mat="${k}" ${n <= 0 ? 'disabled' : ''} style="--rc:${RARITY_COLOR[+r]};--i:${i}" title="${RARITY[+r]} ${ELEMENTS[el].name.toLowerCase()}">
    ${matImg(el)}<b>×${n}</b><small>${+r ? `${RARITY[+r]} ` : ''}${ELEMENTS[el].name}</small><i class="pip"></i></button>`;
}

function itemTile(i: Item) {
  return `<div class="itile r${i.rarity}" style="--rc:${RARITY_COLOR[i.rarity]}">${itemImg(i.icon)}
    <div><b>${i.name}${i.serial ? ` <em>#${i.serial}</em>` : ''}</b><small class="meta"><span>${RARITY[i.rarity]} ${i.slot}</span><span>Quality ${i.quality}</span><span>+${i.power} power</span></small></div></div>`;
}

function smeltGame(): Promise<number> {
  return new Promise(resolve => {
    const zone = 18 + rnd() * 12, zoneStart = 10 + rnd() * (80 - zone);
    const speed = 0.9 + rnd() * 0.6;
    const m = modal(`<div class="panel smelt"><small class="kicker">Smelting</small><h2>Strike in the heat zone</h2>
      <div class="bar"><div class="zone" style="left:${zoneStart}%;width:${zone}%"></div><div class="needle"></div></div>
      <div class="hits"><i></i><i></i><i></i></div><button class="btn primary big" id="hit">Strike <small>space / tap</small></button></div>`);
    const needle = m.querySelector<HTMLDivElement>('.needle')!;
    const hits: number[] = []; const t0 = performance.now(); let pos = 0, raf = 0;
    const loop = (t: number) => { pos = 50 + 50 * Math.sin((t - t0) / 1000 * Math.PI * speed); needle.style.left = pos + '%'; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      if (hits.length >= 3) return;
      const c = zoneStart + zone / 2, d = Math.abs(pos - c);
      const score = d <= zone / 2 ? 100 - (d / (zone / 2)) * 25 : Math.max(0, 75 - (d - zone / 2) * 3);
      hits.push(Math.round(score)); track('forge_strike', { result: score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad' }); buzz(score >= 80 ? [20, 30, 40] : 30); sfx(score >= 80 ? 'hitGood' : 'hit');
      const dot = m.querySelectorAll('.hits i')[hits.length - 1] as HTMLElement;
      dot.textContent = String(Math.round(score)); dot.className = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad';
      spark(m.querySelector('.bar') as HTMLElement, pos, score);
      const pnl = m.querySelector('.panel') as HTMLElement; pnl.classList.remove('shake'); void pnl.offsetWidth; pnl.classList.add('shake');
      if (hits.length === 3) {
        cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
        setTimeout(() => { closeModal(m); resolve(Math.round(hits.reduce((a, b) => a + b) / 3)); }, 550);
      }
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); hit(); } };
    m.querySelector('#hit')!.addEventListener('pointerdown', e => { e.preventDefault(); hit(); });
    window.addEventListener('keydown', key);
  });
}

let busy = false;
async function smelt() {
  if (busy || crucible.length < 2) return;
  busy = true;
  try { await smeltInner(); } finally { busy = false; }
}
async function smeltInner() {
  const els = crucible.map(k => k.split(':')[0] as El);
  const rars: number[] = crucible.map(k => +k.split(':')[1]);
  track('forge_started', { materials: crucible.length, heart: useHeart });
  const quality = await smeltGame();
  crucible.forEach(k => { S.mats[k]--; });
  const rec = RECIPES.find(r => r.key === recipeKey(els));
  const used = [...crucible]; crucible = [];
  if (!rec) {
    const [el, r] = pick(used).split(':');
    addMat(el as El, +r as Rarity); S.gold += 5;
    const near = RECIPES.filter(r => !S.found[r.key]).map(r => r.key.split('+').filter(e => els.includes(e as El)).length).sort((a, b) => b - a)[0] ?? 0;
    sfx('bad'); useHeart = false; save(); render();
    toast(`Slag. The metal would not fuse; one piece was recovered. ${near >= 2 ? 'The furnace hums: you are close to a recipe.' : 'Try other elements.'}`, 'warn');
    return;
  }
  let rarity = Math.min(2, Math.floor((rars.reduce((a, b) => a + b, 0) / rars.length) + (quality >= 90 ? 0.5 : 0))) as Rarity;
  let serial: number | undefined;
  if (useHeart && S.hearts > 0) {
    if (quality >= 80 && Math.max(...rars) >= 2) { S.hearts--; rarity = 3; serial = ++S.legendSerial; }
    else toast('The Heart rejected the metal: quality 80+ and one Epic material needed. The Heart is kept.', 'warn');
  }
  const power = Math.round(rec.base * (1 + rarity * 0.6) * (0.5 + quality / 100));
  const uniq = [...new Set(els)];
  const props = uniq.map(e => `${ELEMENTS[e].prop} +${Math.round(power / uniq.length / 2) + rarity}`);
  const first = !S.found[rec.key];
  if (first) { S.found[rec.key] = { by: playerName(), at: Date.now() }; track('recipe_discovered', { recipe: rec.key, rarity }); }
  S.items.push({ id: uidGen(), name: rec.name, slot: rec.slot, rarity, quality, power, props, by: playerName(), serial, icon: rec.icon });
  useHeart = false; save(); render(); sfx(serial || first ? 'epic' : 'good');
  const m = modal(`<div class="panel reveal r${rarity}" style="--rc:${RARITY_COLOR[rarity]}"><div class="rays"></div>
    <small class="kicker">${serial ? `Legendary #${serial}` : first ? 'New recipe discovered' : 'Forged'}</small>
    <div class="reveal-item">${itemImg(rec.icon)}</div><h2>${rec.name}</h2>
    <p class="rmeta meta"><span><b style="color:${RARITY_COLOR[rarity]}">${RARITY[rarity]}</b> ${rec.slot}</span><span>Quality ${quality}</span><span>+${power} power</span></p>
    <div class="gains">${props.map((p, i) => `<span style="--i:${i}">${p}</span>`).join('')}</div>
    ${first ? `<p class="muted">Your name is now in the Book of Recipes as its discoverer.</p>` : ''}
    <div class="row2"><button class="btn ghost" id="stay">Keep forging</button><button class="btn primary" id="ok">Equip in Squad</button></div></div>`);
  if (serial || first) fx.then(f => f.burst(m.querySelector('.reveal') as HTMLElement, serial ? 0xffd166 : 0x4fd6c8)).catch(() => {});
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('squad'); });
  m.querySelector('#stay')!.addEventListener('click', () => closeModal(m));
}

// ---------- chests ----------
function chestsView() {
  const left = TOTAL_KEYS - S.keysBought;
  const poolLeft = S.pool.reduce((a, b) => a + b, 0);
  return `${head('Guild vault', 'Chests', 'Every chest holds a Rift Heart, rare materials and one hero from a fixed public pool.')}
  <section class="chests">
    <div class="vault">
      <div id="chestart" class="chest-stage"><div class="plinth"></div>${img('chest', 'chest-img', 'Chest')}<div class="burst"></div></div>
      <div class="counts"><span class="chip lg">Chests <b>${S.chests}</b></span><span class="chip lg">${img('key-sm', 'chip-ic')}Keys <b>${S.keys}</b></span></div>
      <button class="btn primary big" id="open" ${S.chests && S.keys ? '' : 'disabled'}>${!S.chests ? 'No chest yet' : !S.keys ? 'You need a key' : 'Open with a key'}</button>
      ${S.betaChest ? '' : S.items.length ? `<button class="btn ghost" id="claim">Claim your beta tester chest</button>`
        : `<p class="muted">The Guild gives a chest only to those who have stood at a forge. Forge your first item to claim one.</p>`}
    </div>
    <div class="side">
      <div class="box"><h3>Keys</h3>
        <p class="muted">1 SOL each, up to ${KEY_LIMIT_PER_WALLET} per wallet, ${TOTAL_KEYS.toLocaleString('en')} in total. Keys can be traded; chests are bound to you.</p>
        <button class="btn primary" id="buykey" ${S.keysBought >= KEY_LIMIT_PER_WALLET ? 'disabled' : ''}>Buy a key for 1 SOL <small>(simulated)</small></button>
        <div class="meter"><div style="width:${S.keysBought / KEY_LIMIT_PER_WALLET * 100}%"></div></div>
        <small class="muted">You own ${S.keysBought} of ${KEY_LIMIT_PER_WALLET}. Left in this prototype: ${left.toLocaleString('en')}</small></div>
      <div class="box"><h3>Hero pool</h3>
        <div class="pool">${HERO_POOL.map((n, i) => `<div class="prow" style="--rc:${RARITY_COLOR[i]}"><b>${RARITY[i]}</b><span class="pbar"><i style="width:${S.pool[i] / n * 100}%"></i></span><small>${S.pool[i].toLocaleString('en')} / ${n.toLocaleString('en')}</small><em>${poolLeft ? (S.pool[i] / poolLeft * 100).toFixed(2) : 0}%</em></div>`).join('')}</div>
        <p class="muted">Only 30 Legendary heroes will ever exist. Recipe scroll: ${CHEST_ODDS.recipeScroll}% per chest. The live game draws with on-chain VRF.</p></div>
    </div>
  </section>`;
}

async function openChest() {
  if (busy) return;
  busy = true;
  try { await openChestInner(); } finally { busy = false; }
}
async function openChestInner() {
  if (!S.chests || !S.keys) return;
  S.chests--; S.keys--;
  const total = S.pool.reduce((a, b) => a + b, 0);
  let x = rnd() * total, rar: Rarity = 0;
  for (let i = 3; i >= 0; i--) { if (x < S.pool[i]) { rar = i as Rarity; break; } x -= S.pool[i]; }
  S.pool[rar] = Math.max(0, S.pool[rar] - 1);
  track('chest_opened', { rarity: rar });
  const stage = document.getElementById('chestart')!;
  stage.classList.add('opening'); buzz([40, 60, 40, 60, 120]); sfx('chest');
  setTimeout(() => fx.then(m => m.burst(stage, [0x4fd6c8, 0x3fb6ff, 0xc06bff, 0xffd166][rar])).catch(() => {}), 700);
  await new Promise(r => setTimeout(r, 1700));
  S.hearts++; S.flags.chest = true;
  const def = pick(HEROES.filter(x => x.rarity === rar));
  const cls = def.cls;
  const hero: Hero = { id: uidGen(), hid: def.id, cls, name: def.name, rarity: rar, base: 10 + rar * 8 + Math.floor(rnd() * 4) };
  S.heroes.push(hero);
  const mats: [El, Rarity][] = [];
  for (let i = 0; i < 3; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); const r: Rarity = rnd() < 0.1 ? 2 : 1; addMat(el, r); mats.push([el, r]); }
  let scroll = '';
  if (rnd() * 100 < CHEST_ODDS.recipeScroll) {
    const hidden = RECIPES.filter(r => !S.found[r.key] && !S.scrolls.includes(r.key));
    if (hidden.length) { const r = pick(hidden); S.scrolls.push(r.key); scroll = r.name; }
  }
  save(); sfx(rar >= 2 ? 'epic' : 'good');
  const m = modal(`<div class="panel reveal r${hero.rarity}" style="--rc:${RARITY_COLOR[rar]}"><div class="rays"></div>
    <small class="kicker">${hero.rarity >= 2 ? `${RARITY[hero.rarity]} hero` : 'From the chest'}</small>
    <div class="revealrow"><div class="flip">${cardHTML(hero, hero.base, 'big')}</div>
    <div class="loot"><p class="bio">${def.line}</p>
      <div class="haul-grid sm"><span class="htile" style="--i:0">${img('heart-sm', 'mimg')}<small>Rift Heart</small></span>
      ${mats.map(([el, r], i) => `<span class="htile r${r}" style="--i:${i + 1};--rc:${RARITY_COLOR[r]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[r]}</em></span>`).join('')}</div>
      ${scroll ? `<p class="epic">Recipe scroll: ${scroll}</p>` : ''}</div></div>
    <button class="btn primary big" id="ok">Add to squad</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); render(); });
}

// ---------- squad ----------
function squadView() {
  const t3 = new Set(top3().map(h => h.id));
  return `${head('Your people', 'Squad', 'The three strongest go on raids. Gear from the forge adds power and opens farther rifts. Some road events need a specific class.')}
  <section class="squad">${S.heroes.slice().sort((a, b) => heroPower(b) - heroPower(a)).map((h, i) => {
    const it = S.items.find(x => x.id === h.itemId);
    const free = S.items.filter(x => !S.heroes.some(o => o.itemId === x.id) || x.id === h.itemId);
    return `<div class="herobox ${t3.has(h.id) ? 'active' : ''}" style="--i:${i}">${cardHTML(h, heroPower(h))}
      ${t3.has(h.id) ? '<span class="badge">Raid squad</span>' : ''}
      <small class="skill">${CLASSES[h.cls].skill}</small>
      <label class="equip">${it ? itemImg(it.icon, 'eq-ic') : '<span class="eq-empty"></span>'}<select data-equip="${h.id}"><option value="">No gear</option>
      ${free.map(x => `<option value="${x.id}" ${x.id === it?.id ? 'selected' : ''}>${x.name}${x.serial ? ' #' + x.serial : ''} (+${x.power})</option>`).join('')}</select></label></div>`;
  }).join('')}</section>
  <section class="box dossier"><h3>Guild roster <span>${S.heroes.filter((h, i, all) => all.findIndex(o => o.hid === h.hid) === i).length}/${HEROES.length}</span></h3>
    <p class="dos-note">Twenty heroes answer the forge. Commons join first; rarer ones only come out of chests.</p>
    <ul class="roster">${HEROES.map(d => {
      const have = S.heroes.some(h => h.hid === d.id);
      return `<li class="ros ${have ? '' : 'locked'}" style="--cc:${CLASSES[d.cls].color};--rc:${RARITY_COLOR[d.rarity]}">${img(`h-${d.id}-sm`, 'ros-art', have ? d.name : '')}
        <b>${have ? d.name : 'Unknown'}</b><small>${RARITY[d.rarity]} ${CLASSES[d.cls].name.toLowerCase()}</small>${have ? `<p>${d.line}</p>` : ''}</li>`;
    }).join('')}</ul></section>`;
}

// ---------- book ----------
function bookView() {
  return `${head('Guild record', `Book of Recipes <span class="count">${Object.keys(S.found).length}/${RECIPES.length}</span>`, 'In the live game each recipe has one discoverer for the whole world, and everyone sees their name.')}
  <section class="recipes">${RECIPES.map((r, i) => {
    const f = S.found[r.key], sc = S.scrolls.includes(r.key);
    const els = r.key.split('+') as El[];
    return `<div class="recipe ${f ? 'found' : sc ? 'scroll' : 'locked'}" style="--i:${i}">
      <div class="rec-ic">${itemImg(r.icon)}</div>
      <b>${f || sc ? r.name : 'Unknown recipe'}</b>
      <div class="rel">${f || sc ? els.map(e => matImg(e)).join('') : els.map(() => '<span class="q">?</span>').join('')}</div>
      <small>${f ? `Discovered by ${f.by}` : sc ? 'Revealed by a scroll' : `${els.length} materials`}</small></div>`;
  }).join('')}</section>`;
}

// ---------- story ----------
function storyView() {
  S.flags.readCh = S.seenCh.length; save();
  return `${head('The Borderlands', 'Story')}
  <section class="story">${CHAPTERS.map((c, i) => {
    const open = chapterOpen(c.id);
    return `<article class="chapter ${open ? '' : 'locked'}" style="--i:${i}">
      <small class="kicker">Chapter ${i + 1}</small><h2>${c.title}</h2>
      ${open ? c.text.map(p => `<p>${p}</p>`).join('') : `<p class="muted">${svg(ICON.lock, 14)} Locked: ${c.unlock}.</p>`}</article>`;
  }).join('')}</section>`;
}

// ---------- FAQ ----------
function faqView() {
  return `${head('Help', 'Questions')}<section class="faq">${FAQ.map(([q, a], i) => `<details style="--i:${i}"><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
}

// ---------- modal / intro ----------
// Modals are real dialogs: the page behind is inert, focus moves inside and comes back on close.
// This also stops a second Enter on the button behind from starting the same action twice.
function modal(html: string) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html;
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  const prev = document.activeElement as HTMLElement | null;
  (m as HTMLElement & { _prev?: HTMLElement | null })._prev = prev;
  app.inert = true; document.body.appendChild(m); bindArt(m);
  requestAnimationFrame(() => (m.querySelector<HTMLElement>('button:not(:disabled)') ?? m).focus());
  return m;
}
function closeModal(m: HTMLElement) {
  m.classList.add('closing');
  setTimeout(() => {
    m.remove();
    if (!document.querySelector('.modal, .title, .tale')) { app.inert = false; (m as HTMLElement & { _prev?: HTMLElement | null })._prev?.focus?.(); }
  }, 220);
}

// The title screen opens every new session: full-bleed key art, the wordmark, one button, then the seven trades.
// First-time players then see the three-picture story before the map.
const TALE: { art: string; text: string }[] = [
  { art: 'story-1', text: 'Seven years ago the sky over the Borderlands split like river ice. No thunder. Just cold teal light, and the sound of iron falling.' },
  { art: 'story-2', text: 'What fell was rift ore. It never rusts, and it remembers who forged it. Other things came through after it, and they still guard the rifts.' },
  { art: 'story-3', text: 'So the towns send squads into the rifts and keep their forges burning all night. Yours is lit. Raid a rift, forge what you bring back, and equip your squad to go farther.' },
];
function shell(cls: string, html: string, label: string) {
  const el = document.createElement('div'); el.className = cls; el.innerHTML = html;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  app.inert = true; document.body.appendChild(el); bindArt(el);
  return el;
}
function leave(el: HTMLElement) {
  el.classList.add('closing');
  setTimeout(() => {
    el.remove();
    if (document.querySelector('.modal, .title, .tale')) return;
    app.inert = false; app.querySelector<HTMLElement>('.rail .on, .bottombar .on')?.focus({ preventScroll: true });
  }, 400);
}
function intro() {
  try { if (sessionStorage.getItem('rf-title')) { if (!S.intro) tale(); return; } sessionStorage.setItem('rf-title', '1'); } catch { /* no session storage */ }
  const back = S.intro;
  const cls = Object.keys(CLASSES) as HeroClass[];
  const t = shell('title', `
    <section class="t-hero">
      <picture class="t-art"><source media="(max-aspect-ratio: 4/5)" srcset="${ART('key-tall')}">${img('key-wide', '', 'Seven heroes on a ridge, facing a giant rift in the night sky')}</picture>
      <div class="t-copy">
        <h1 class="t-word" aria-label="Riftforge">Rift<span>forge</span></h1>
        <p>The sky cracked open over the Borderlands. What falls through is worth forging, if your squad comes back.</p>
        <div class="t-cta"><button class="btn primary big" id="t-go">${back ? 'Return to the forge' : 'Play'}</button>
        ${back ? '<button class="t-link" id="t-tale">Watch the story</button>' : ''}</div>
      </div>
      <a class="t-more" href="#t-guild">Meet the guild</a>
    </section>
    <section class="t-guild" id="t-guild" aria-labelledby="t-gh">
      <h2 id="t-gh">Seven trades, one squad</h2>
      <p class="t-sub">Every hero comes from a chest. The three strongest go on each raid, and some roads only open for the right trade.</p>
      <ul class="t-line">${cls.map(c => `<li style="--cc:${CLASSES[c].color}"><span class="t-arch">${img(heroArt({ cls: c }, false), '', '')}</span><b>${CLASSES[c].name}</b><small>${CLASSES[c].skill}</small></li>`).join('')}</ul>
      <button class="btn primary big" id="t-go2">${back ? 'Return to the forge' : 'Play'}</button>
    </section>`, 'Riftforge');
  requestAnimationFrame(() => t.querySelector<HTMLElement>('#t-go')?.focus({ preventScroll: true }));
  let started = false;
  const go = () => { if (started) return; started = true; sfx('go'); leave(t); if (!back) tale(); };
  t.querySelector('#t-go')!.addEventListener('click', go);
  t.querySelector('#t-go2')!.addEventListener('click', go);
  t.querySelector('#t-tale')?.addEventListener('click', () => { if (started) return; started = true; leave(t); tale(); });
  t.querySelector<HTMLAnchorElement>('.t-more')!.onclick = e => { e.preventDefault(); t.querySelector('#t-guild')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
}
function tale() {
  let i = 0;
  const el = shell('tale', `${TALE.map((p, k) => `<figure class="tale-p ${k ? '' : 'on'}" aria-hidden="${k ? 'true' : 'false'}">${img(p.art, '', '')}</figure>`).join('')}
    <div class="tale-cap"><p id="tale-txt" aria-live="polite">${TALE[0].text}</p>
      <div class="tale-nav"><span class="tale-dots">${TALE.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</span>
      <button class="t-link" id="tale-skip">Skip</button><button class="btn primary" id="tale-next">Next</button></div></div>`, 'The story');
  const next = el.querySelector<HTMLButtonElement>('#tale-next')!;
  requestAnimationFrame(() => next.focus());
  let over = false;
  const done = () => { if (over) return; over = true; S.intro = true; save(); leave(el); sfx('go'); };
  next.onclick = () => {
    if (i === TALE.length - 1) { done(); return; }
    i++; sfx('tap');
    el.querySelectorAll('.tale-p').forEach((f, k) => { f.classList.toggle('on', k === i); f.setAttribute('aria-hidden', String(k !== i)); });
    el.querySelectorAll('.tale-dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    el.querySelector('#tale-txt')!.textContent = TALE[i].text;
    if (i === TALE.length - 1) next.textContent = 'Light the forge';
  };
  el.querySelector<HTMLButtonElement>('#tale-skip')!.onclick = done;
}

// ---------- effects ----------
function bindArt(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLImageElement>('img[data-art]').forEach(i => {
    const fail = () => { i.classList.add('fail'); };
    if (i.complete && i.naturalWidth === 0) fail(); else { i.onerror = fail; i.onload = () => i.classList.add('ok'); if (i.complete) i.classList.add('ok'); }
  });
  scope.querySelectorAll<HTMLElement>('.hcard:not(.mini)').forEach(c => {
    c.onpointermove = e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--rx', `${-y * 10}deg`); c.style.setProperty('--ry', `${x * 12}deg`); c.style.setProperty('--gx', `${(x + .5) * 100}%`); c.style.setProperty('--gy', `${(y + .5) * 100}%`); };
    c.onpointerleave = () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); };
  });
}

function spark(bar: HTMLElement, pos: number, score: number) {
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    s.style.left = pos + '%'; s.style.setProperty('--dx', `${(rnd() - .5) * 180}px`); s.style.setProperty('--dy', `${-40 - rnd() * 100}px`);
    s.style.background = score >= 80 ? '#4fd6c8' : score >= 50 ? '#ff9f43' : '#ff4d6d';
    bar.appendChild(s); setTimeout(() => s.remove(), 700);
  }
}

// ---------- events ----------
function bind() {
  bindArt(app);
  app.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.onclick = e => { e.preventDefault(); go(b.dataset.tab as Tab); });
  document.getElementById('wallet')!.onclick = async () => {
    if (S.wallet) { await disconnectWallet(); S.wallet = null; save(); render(); return; }
    const a = await connectWallet();
    if (a) { S.wallet = a; save(); render(); track('wallet_connected'); toast(`Wallet connected: ${shortAddr(a)}`); }
    else toast('Phantom not found. Install the extension, or open the game inside the Phantom app.', 'warn');
  };
  document.getElementById('mute')!.onclick = () => { setMuted(!isMuted()); render(); };
  document.getElementById('install')?.addEventListener('click', () => { installEvt?.prompt(); installEvt = null; render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach(b => b.onclick = () => {
    const k = b.dataset.mat!;
    const left = (S.mats[k] ?? 0) - crucible.filter(c => c === k).length;
    if (left > 0 && crucible.length < 4) { crucible.push(k); buzz(10); sfx('tap'); render(); }
  });
  app.querySelectorAll<HTMLElement>('[data-rm]').forEach(b => b.onclick = () => { crucible.splice(+b.dataset.rm!, 1); sfx('tap'); render(); });
  const heart = document.getElementById('heart') as HTMLInputElement | null; if (heart) heart.onchange = () => { useHeart = heart.checked; };
  document.getElementById('smelt')?.addEventListener('click', smelt);
  app.querySelectorAll<HTMLButtonElement>('.node[data-rift]').forEach(b => b.onclick = () => { openRift = b.dataset.rift!; sfx('tap'); render(); });
  document.getElementById('closesheet')?.addEventListener('click', () => { openRift = ''; render(); });
  document.getElementById('send')?.addEventListener('click', e => startRaid((e.currentTarget as HTMLElement).dataset.go!));
  document.getElementById('event')?.addEventListener('click', showEncounter);
  document.getElementById('fight')?.addEventListener('click', startClash);
  document.getElementById('loot')?.addEventListener('click', loot);
  document.getElementById('open')?.addEventListener('click', openChest);
  mountChest3d();
  document.getElementById('claim')?.addEventListener('click', () => { S.betaChest = true; S.chests++; save(); sfx('good'); render(); toast('Beta tester chest claimed. You need a key to open it.'); });
  document.getElementById('buykey')?.addEventListener('click', () => {
    if (S.keysBought >= KEY_LIMIT_PER_WALLET) return;
    S.keysBought++; S.keys++; save(); sfx('coin'); render(); toast(S.wallet ? 'Key received (simulated, no SOL charged).' : 'Key received in guest mode (simulated). In the live game keys are bought from your wallet.');
  });
  app.querySelectorAll<HTMLSelectElement>('[data-equip]').forEach(s => s.onchange = () => {
    const h = S.heroes.find(x => x.id === s.dataset.equip)!; h.itemId = s.value || undefined; save(); sfx('equip'); render();
  });
}

const fx = import('./fx');
render();
intro();
window.setInterval(tick, 250);
fx.then(m => m.initSky()).catch(() => { /* WebGL unavailable */ });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
