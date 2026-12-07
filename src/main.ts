import './style.css';
import {
  ALLY_SQUADS, CHAPTERS, CHEST_ODDS, CLASSES, ELEMENTS, ENCOUNTERS, FAQ, HERO_NAMES, HERO_POOL, KEY_LIMIT_PER_WALLET, ORE_ODDS,
  RARITY, RARITY_COLOR, RECIPES, RIFTS, TOTAL_KEYS, recipeKey, type Effect, type El, type HeroClass, type Rarity,
} from './data';
import { chestSvg, elementIcon, heartSvg, heroCard, itemIcon, riftBackdrop } from './art';
import { connectWallet, devnetBalance, disconnectWallet, shortAddr } from './wallet';

// ---------- art ----------
const ART = (n: string) => `/art/v2/${n}.webp`;
const img = (n: string, cls = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="" decoding="async">`;

function cardHTML(h: { cls: HeroClass; name: string; rarity: Rarity }, power: number, extra = '') {
  return `<div class="hcard r${h.rarity} ${extra}" style="--cc:${CLASSES[h.cls].color};--rc:${RARITY_COLOR[h.rarity]}">
    <div class="hc-fallback">${heroCard(h.cls, h.name, h.rarity, power)}</div>
    ${img(`hero-${h.cls}-sm`, 'hc-art')}
    <div class="hc-shade"></div><div class="hc-frame"></div><div class="hc-glare"></div>
    <div class="hc-pow">${power}</div>
    <div class="hc-gems">${'<i></i>'.repeat(h.rarity + 1)}</div>
    <div class="hc-plate"><b>${h.name}</b><small>${CLASSES[h.cls].name} · ${RARITY[h.rarity]}</small></div>
  </div>`;
}

// ---------- state ----------
interface Hero { id: string; cls: HeroClass; name: string; rarity: Rarity; base: number; itemId?: string }
interface Item { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; color: string }
interface Raid {
  rift: string; ends: number; power: number; total: number;
  ev?: { id: string; at: number; done: boolean; paused?: number };
  mods: { loot: number; gold: number; rare: number; scroll?: boolean };
  ally?: number; wound?: boolean; log: string[];
}
interface State {
  v: 2; wallet: string | null; gold: number; mats: Record<string, number>; hearts: number;
  heroes: Hero[]; items: Item[]; found: Record<string, { by: string; at: number }>; scrolls: string[];
  chests: number; betaChest: boolean; keys: number; keysBought: number; legendSerial: number;
  raid: Raid | null; flags: Record<string, boolean | number>; seenCh: string[]; pool: number[]; intro: boolean;
}

const KEY = 'riftforge-state-v2';
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const uidGen = () => Math.random().toString(36).slice(2, 9);

function fresh(): State {
  return {
    v: 2, wallet: null, gold: 50, mats: { 'iron:0': 3, 'ash:0': 2, 'crystal:0': 2 }, hearts: 0,
    heroes: [
      { id: uidGen(), cls: 'smith', name: 'Bor Anvilson', rarity: 0, base: 10 },
      { id: uidGen(), cls: 'hacker', name: 'Lira Null', rarity: 0, base: 10 },
      { id: uidGen(), cls: 'hunter', name: 'Grim Greycoat', rarity: 0, base: 10 },
    ],
    items: [], found: {}, scrolls: [], chests: 0, betaChest: false, keys: 0, keysBought: 0, legendSerial: 0,
    raid: null, flags: {}, seenCh: ['night'], pool: [...HERO_POOL], intro: false,
  };
}
let S: State = (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || ''); if (s?.v === 2) return s; } catch { /* new state */ }
  return fresh();
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ } };

const heroPower = (h: Hero) => h.base + (S.items.find(i => i.id === h.itemId)?.power ?? 0);
const top3 = () => S.heroes.slice().sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 3);
const squadPower = () => top3().reduce((a, h) => a + heroPower(h), 0);
const squadHas = (c: HeroClass) => top3().some(h => h.cls === c);
const addMat = (el: El, r: Rarity, n = 1) => { const k = `${el}:${r}`; S.mats[k] = (S.mats[k] ?? 0) + n; };
const playerName = () => (S.wallet ? shortAddr(S.wallet) : 'You');
const oreRarity = (): Rarity => { const x = rnd(); return x < ORE_ODDS[0] ? 0 : x < ORE_ODDS[1] ? 1 : x < ORE_ODDS[2] ? 2 : 3; };

// ---------- shell ----------
type Tab = 'forge' | 'rifts' | 'chests' | 'squad' | 'book' | 'story' | 'faq';
const TABS: Tab[] = ['forge', 'rifts', 'chests', 'squad', 'book', 'story', 'faq'];
const TAB_NAME: Record<Tab, string> = { forge: 'Forge', rifts: 'Rifts', chests: 'Chests', squad: 'Squad', book: 'Book', story: 'Story', faq: 'FAQ' };
const TAB_ICON: Record<Tab, string> = {
  forge: '<path d="M4 15h11l3-4H8L6 8H3zM9 15v5m6-5v5M7 20h10"/>',
  rifts: '<path d="M12 2l2 6-3 3 4 4-2 7M5 6l3 3M19 17l-3-2"/>',
  chests: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3"/>',
  squad: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c1-4 4-6 6-6s5 2 6 6M10 20c1-4 4-6 6-6s5 2 6 6"/>',
  book: '<path d="M4 4h7v16H4zM13 4h7v16h-7"/>',
  story: '<path d="M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4"/>',
  faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 17h.01"/>',
};
const icon = (t: Tab) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${TAB_ICON[t]}</svg>`;
let tab: Tab = TABS.includes(location.hash.slice(1) as Tab) ? (location.hash.slice(1) as Tab) : 'forge';
let crucible: string[] = []; // material keys "el:rarity"
let useHeart = false;
let installEvt: (Event & { prompt: () => void }) | null = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e as typeof installEvt; render(); });
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no vibration */ } };

const app = document.querySelector<HTMLDivElement>('#app')!;
document.body.insertAdjacentHTML('afterbegin', riftBackdrop());

function toast(msg: string, kind: 'ok' | 'warn' | 'epic' = 'ok') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3400); setTimeout(() => t.remove(), 4000);
}

const chapterOpen = (id: string) => ({
  night: true, firstcraft: S.items.length > 0, firstraid: !!S.flags.raid, lanterns: !!S.flags.squad,
  heart: !!S.flags.chest, prism: squadPower() >= 40, spire: squadPower() >= 90,
} as Record<string, boolean>)[id];
function checkChapters() {
  const nu = CHAPTERS.filter(c => chapterOpen(c.id) && !S.seenCh.includes(c.id));
  if (!nu.length) return;
  S.seenCh.push(...nu.map(c => c.id)); save();
  setTimeout(() => toast(`New story chapter: "${nu[0].title}". Open the Story tab.`, 'epic'), 900);
}
const raidAlert = () => !!(S.raid?.ev && !S.raid.ev.done && S.raid.ev.paused !== undefined);

function render() {
  const alert = raidAlert();
  const dot = (t: Tab) => (t === 'rifts' && alert) || (t === 'story' && S.seenCh.length > (+(S.flags.readCh ?? 1))) ? '<b class="dot"></b>' : '';
  app.innerHTML = `
  <header class="hero">
    ${img('keyart', 'hero-bg')}
    <div class="hero-in">
      <div class="brand"><span class="sigil"></span><div><h1>Riftforge</h1><p>The sky cracked seven years ago. Since then, we forge what fell.</p></div></div>
      <div class="res">
        <span class="pill" title="Gold"><i class="coin"></i>${S.gold}</span>
        <span class="pill" title="Rift Hearts">${img('heart-sm', 'pill-ic')}${S.hearts}</span>
        <span class="pill" title="Squad power"><i class="sword"></i>${squadPower()}</span>
        ${installEvt ? `<button class="btn ghost sm" id="install">Install</button>` : ''}
        ${S.wallet
          ? `<button class="btn ghost" id="wallet">${shortAddr(S.wallet)} <em id="bal"></em></button>`
          : `<button class="btn neon" id="wallet">Connect Phantom</button>`}
      </div>
    </div>
    <nav class="tabs">${TABS.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${TAB_NAME[t]}${dot(t)}</button>`).join('')}</nav>
  </header>
  <main>${{ forge: forgeView, rifts: riftsView, chests: chestsView, squad: squadView, book: bookView, story: storyView, faq: faqView }[tab]()}</main>
  <footer>Prototype on devnet: progress is saved in your browser and keys are simulated. In the live game raids take hours; here, seconds.</footer>
  <nav class="bottombar">${TABS.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${icon(t)}<span>${TAB_NAME[t]}</span>${dot(t)}</button>`).join('')}</nav>`;
  bind();
  if (S.wallet) devnetBalance(S.wallet).then(b => { const e = document.getElementById('bal'); if (e && b !== null) e.textContent = `· ${b.toFixed(2)} SOL`; });
  checkChapters();
}

// ---------- forge ----------
function matCell(k: string, n: number) {
  const [el, r] = k.split(':') as [El, string];
  return `<button class="matc r${r}" data-mat="${k}" style="--rc:${RARITY_COLOR[+r]};--ec:${ELEMENTS[el].color}" title="${ELEMENTS[el].name} · ${RARITY[+r]}">
    <span class="mat3d"><span class="mfb">${elementIcon(el, +r as Rarity)}</span>${img(`mat-${el}-sm`, 'mimg')}</span>
    <b>${ELEMENTS[el].name}</b><span>${RARITY[+r]} ×${n}</span></button>`;
}

function forgeView() {
  const mats = Object.entries(S.mats).filter(([, n]) => n > 0).sort((a, b) => +b[0].split(':')[1] - +a[0].split(':')[1] || a[0].localeCompare(b[0]));
  const slots = [0, 1, 2, 3].map(i => {
    const c = crucible[i]; if (!c) return `<div class="slot"></div>`;
    const [el, r] = c.split(':') as [El, string];
    return `<div class="slot full" data-rm="${i}" style="--ec:${ELEMENTS[el].color};--rc:${RARITY_COLOR[+r]}"><span class="mfb">${elementIcon(el, +r as Rarity, 56)}</span>${img(`mat-${el}-sm`, 'mimg')}</div>`;
  }).join('');
  return `
  <section class="forge">
    <div class="panel crucible">
      ${img('forge', 'scene')}<div class="scene-shade"></div>
      <h2>The Furnace</h2>
      <p class="hint">Place 2–4 materials. The right mix reveals a recipe, and your name stays on it.</p>
      <div class="anvil">${slots}</div>
      <label class="heartopt ${S.hearts ? '' : 'dis'}"><input type="checkbox" id="heart" ${useHeart ? 'checked' : ''} ${S.hearts ? '' : 'disabled'}/>
        ${img('heart-sm', 'pill-ic')} Add a Rift Heart (legendary craft: quality 80+ and at least one Epic material)</label>
      <button class="btn neon big" id="smelt" ${crucible.length >= 2 ? '' : 'disabled'}>Smelt</button>
    </div>
    <div class="panel">
      <h2>Storehouse</h2>
      <div class="mats">${mats.length ? mats.map(([k, n]) => matCell(k, n - crucible.filter(c => c === k).length)).join('') : '<p class="hint">Empty. Send your squad into a rift.</p>'}</div>
      <h2>Forged</h2>
      <div class="items">${S.items.length ? S.items.slice().reverse().map(itemRow).join('') : '<p class="hint">Nothing yet. The first strike is yours.</p>'}</div>
    </div>
  </section>`;
}

function itemRow(i: Item) {
  return `<div class="item" style="--rc:${RARITY_COLOR[i.rarity]}">${itemIcon(i.slot, i.rarity, i.color)}
    <div><b>${i.name}${i.serial ? ` <em>#${i.serial}</em>` : ''}</b><small>${RARITY[i.rarity]} · ${i.slot} · quality ${i.quality} · power +${i.power}</small>
    <small class="props">${i.props.join(' · ')}${i.by ? ` · smith: ${i.by}` : ''}</small></div></div>`;
}

// Smelting mini-game: three hammer strikes in the heat zone.
function smeltGame(): Promise<number> {
  return new Promise(resolve => {
    const zone = 18 + rnd() * 12, zoneStart = 10 + rnd() * (80 - zone);
    const speed = 0.9 + rnd() * 0.6;
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="panel smelt">${img('forge', 'scene')}<div class="scene-shade"></div><h2>Smelting</h2><p class="hint">Strike when the needle is in the heat zone. Three strikes, three chances.</p>
      <div class="bar"><div class="zone" style="left:${zoneStart}%;width:${zone}%"></div><div class="needle"></div></div>
      <div class="hits"><i></i><i></i><i></i></div><button class="btn neon big" id="hit">Strike! (space / tap)</button></div>`;
    document.body.appendChild(m); bindArt(m);
    const needle = m.querySelector<HTMLDivElement>('.needle')!;
    const hits: number[] = []; const t0 = performance.now(); let pos = 0, raf = 0;
    const loop = (t: number) => { pos = 50 + 50 * Math.sin((t - t0) / 1000 * Math.PI * speed); needle.style.left = pos + '%'; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      if (hits.length >= 3) return;
      const c = zoneStart + zone / 2, d = Math.abs(pos - c);
      const score = d <= zone / 2 ? 100 - (d / (zone / 2)) * 25 : Math.max(0, 75 - (d - zone / 2) * 3);
      hits.push(Math.round(score)); buzz(score >= 80 ? [20, 30, 40] : 30);
      const dot = m.querySelectorAll('.hits i')[hits.length - 1] as HTMLElement;
      dot.textContent = String(Math.round(score)); dot.className = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad';
      spark(m.querySelector('.bar') as HTMLElement, pos, score);
      const pnl = m.querySelector('.panel') as HTMLElement; pnl.classList.remove('shake'); void pnl.offsetWidth; pnl.classList.add('shake');
      if (hits.length === 3) {
        cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
        setTimeout(() => { m.remove(); resolve(Math.round(hits.reduce((a, b) => a + b) / 3)); }, 500);
      }
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); hit(); } };
    m.querySelector('#hit')!.addEventListener('pointerdown', e => { e.preventDefault(); hit(); });
    window.addEventListener('keydown', key);
  });
}

async function smelt() {
  const els = crucible.map(k => k.split(':')[0] as El);
  const rars: number[] = crucible.map(k => +k.split(':')[1]);
  const quality = await smeltGame();
  crucible.forEach(k => { S.mats[k]--; });
  const rec = RECIPES.find(r => r.key === recipeKey(els));
  const used = [...crucible]; crucible = [];
  if (!rec) {
    const [el, r] = pick(used).split(':');
    addMat(el as El, +r as Rarity); S.gold += 5;
    const near = RECIPES.filter(r => !S.found[r.key]).map(r => r.key.split('+').filter(e => els.includes(e as El)).length).sort((a, b) => b - a)[0] ?? 0;
    toast(`Slag. The metal would not fuse; one piece was recovered. ${near >= 2 ? 'But the furnace hums: you are close to a recipe.' : 'Try other elements.'}`, 'warn');
    useHeart = false; save(); render(); return;
  }
  // Without a Heart an item is at most Epic; the weakest material drags rarity down.
  let rarity = Math.min(2, Math.floor((rars.reduce((a, b) => a + b, 0) / rars.length) + (quality >= 90 ? 0.5 : 0))) as Rarity;
  let serial: number | undefined;
  if (useHeart && S.hearts > 0) {
    if (quality >= 80 && Math.max(...rars) >= 2) { S.hearts--; rarity = 3; serial = ++S.legendSerial; }
    else toast('The Heart rejected the metal: you need quality 80+ and at least one Epic material. The Heart is kept.', 'warn');
  }
  const power = Math.round(rec.base * (1 + rarity * 0.6) * (0.5 + quality / 100));
  const uniq = [...new Set(els)];
  const props = uniq.map(e => `${ELEMENTS[e].prop} +${Math.round(power / uniq.length / 2) + rarity}`);
  const first = !S.found[rec.key];
  if (first) S.found[rec.key] = { by: playerName(), at: Date.now() };
  S.items.push({ id: uidGen(), name: rec.name, slot: rec.slot, rarity, quality, power, props, by: playerName(), serial, color: ELEMENTS[uniq[0]].color });
  useHeart = false; save(); render();
  if (serial) { fx.then(m => m.burst(document.querySelector('.crucible') as HTMLElement, 0xffd166)).catch(() => {}); }
  if (serial) toast(`LEGENDARY ${rec.name} #${serial}! Your name is engraved on it forever.`, 'epic');
  else if (first) toast(`New recipe: "${rec.name}". You discovered it first.`, 'epic');
  else toast(`Forged: ${rec.name}, quality ${quality}.`);
}

// ---------- rifts ----------
function riftsView() {
  const p = squadPower();
  const r = S.raid, rift = r && RIFTS.find(x => x.id === r.rift);
  const now = Date.now();
  const ally = r?.ally !== undefined ? ALLY_SQUADS[r.ally] : null;
  const waiting = raidAlert();
  return `<section class="rifts">
    ${r && rift ? `<div class="panel raid-on">${img('rift-' + rift.id, 'scene')}<div class="scene-shade"></div>
       <h2>Squad in ${rift.name}</h2>
       <div class="raid-grid">
         <div>
           <div class="raid-squad">${top3().map(h => cardHTML(h, heroPower(h), 'mini')).join('')}
             ${ally ? `<span class="plus">+</span>${ally.heroes.map((c, i) => cardHTML({ cls: c, name: i ? HERO_NAMES[c][1] : ally.lead, rarity: 1 }, 15, 'mini ally')).join('')}` : ''}</div>
           ${ally ? `<small class="allyname">Travelling with ${ally.guild}, led by ${ally.lead}</small>` : ''}
           <div class="progress ${waiting ? 'paused' : ''}"><div id="prog"></div></div>
           ${waiting ? `<button class="btn neon big pulse" id="event">Something on the road! Decide what to do</button>`
             : `<button class="btn neon big" id="loot" ${now >= r.ends ? '' : 'disabled'}>${now >= r.ends ? 'Collect the haul' : 'Squad on the road…'}</button>`}
         </div>
         <div class="journal"><b>Raid log</b>${r.log.map(l => `<p>${l}</p>`).join('')}</div>
       </div></div>` : ''}
    <div class="riftlist">${RIFTS.map(x => `
      <div class="panel rift ${p < x.minPower ? 'locked' : ''}">
        <div class="rift-art">${img('rift-' + x.id)}<h2>${x.name}</h2></div><p class="hint">${x.lore}</p>
        <div class="els">${x.els.map(e => `<span style="color:${ELEMENTS[e].color}">${ELEMENTS[e].name}</span>`).join(' · ')}</div>
        <small>${x.seconds}s in the prototype · power ${x.minPower}+ · one event on the road</small>
        <button class="btn ${p < x.minPower ? 'ghost' : 'neon'}" data-rift="${x.id}" ${r || p < x.minPower ? 'disabled' : ''}>${p < x.minPower ? `Power ${p}/${x.minPower}` : 'Send the squad'}</button>
      </div>`).join('')}</div></section>`;
}

function startRaid(id: string) {
  const x = RIFTS.find(r => r.id === id)!;
  const total = x.seconds * 1000;
  const ev = pick(ENCOUNTERS);
  S.raid = { rift: x.id, ends: Date.now() + total, total, power: squadPower(), mods: { loot: 0, gold: 0, rare: 0 },
    ev: { id: ev.id, at: 0.35 + rnd() * 0.2, done: false }, log: [`The squad heads into ${x.name}: ${top3().map(h => h.name).join(', ')}.`] };
  save(); render(); buzz(30);
}

function tick() {
  const r = S.raid; if (!r) return;
  if (r.ev && !r.ev.done && r.ev.paused === undefined && 1 - (r.ends - Date.now()) / r.total >= r.ev.at) {
    r.ev.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]);
    render();
    if (tab === 'rifts') showEncounter(); else toast('Your squad has stopped: something on the road. Open Rifts.', 'warn');
    return;
  }
  if (raidAlert()) return;
  const left = r.ends - Date.now();
  const el = document.getElementById('prog');
  if (el) el.style.width = `${Math.min(100, 100 - (left / r.total) * 100)}%`;
  if (left <= 0 && tab === 'rifts' && document.querySelector('#loot[disabled]')) render();
}

function showEncounter() {
  const r = S.raid; if (!r?.ev || r.ev.done || document.querySelector('.modal')) return;
  const ev = ENCOUNTERS.find(e => e.id === r.ev!.id)!;
  const p = squadPower();
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="panel encounter">${img(ev.art, 'enc-art')}<div class="enc-body">
    <small class="kicker">On the road</small><h2>${ev.title}</h2><p>${ev.text}</p>
    <div class="choices">${ev.choices.map((c, i) => {
      const noHero = c.need && !squadHas(c.need), poor = c.cost && S.gold < c.cost;
      const tag = c.need ? `<em style="color:${CLASSES[c.need].color}">${CLASSES[c.need].name}${noHero ? ' · not in squad' : ''}</em>`
        : c.power ? `<em>risky · power ${p} vs ${c.power}</em>` : c.cost ? `<em>${c.cost} gold${poor ? ' · not enough' : ''}</em>` : '';
      return `<button class="choice" data-ch="${i}" ${noHero || poor ? 'disabled' : ''}><span>${c.label}</span>${tag}</button>`;
    }).join('')}</div></div></div>`;
  document.body.appendChild(m); bindArt(m);
  m.querySelectorAll<HTMLButtonElement>('[data-ch]').forEach(b => b.onclick = () => {
    const c = ev.choices[+b.dataset.ch!];
    const win = !c.power || p >= c.power || rnd() < (p / c.power) * 0.6;
    const eff = win ? c.ok : (c.fail ?? {}); const txt = win ? c.okText : (c.failText ?? '');
    if (c.cost) S.gold -= c.cost;
    applyEffect(eff, ev.id);
    r.log.push(`<b>${ev.title}.</b> ${c.label}. ${txt}`);
    r.ends = Date.now() + Math.max(1500, (r.ev!.paused ?? 0) + (eff.time ?? 0) * r.total);
    r.ev!.done = true; delete r.ev!.paused;
    save(); buzz(25);
    m.querySelector('.enc-body')!.innerHTML = `<small class="kicker">${win ? 'And so it went' : 'It went wrong'}</small><h2>${ev.title}</h2><p>${txt}</p><button class="btn neon big" id="go">Continue</button>`;
    m.querySelector('#go')!.addEventListener('click', () => { m.remove(); render(); });
  });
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
  const n = Math.max(1, 3 + Math.floor(r.power / 30) + r.mods.loot - (r.wound ? 1 : 0));
  const got: string[] = [];
  for (let i = 0; i < n; i++) { const rar = oreRarity(); const el = pick(rift.els); addMat(el, rar); got.push(`${ELEMENTS[el].name}${rar ? ` (${RARITY[rar]})` : ''}`); }
  // Event bonuses: mostly Rare ore, sometimes Epic, never Legendary.
  for (let i = 0; i < r.mods.rare; i++) { const el = pick(rift.els); const rar: Rarity = rnd() < 0.25 ? 2 : 1; addMat(el, rar); got.push(`${ELEMENTS[el].name} (${RARITY[rar]})`); }
  let scroll = '';
  if (r.mods.scroll) {
    const hidden = RECIPES.filter(x => !S.found[x.key] && !S.scrolls.includes(x.key));
    if (hidden.length) { const x = pick(hidden); S.scrolls.push(x.key); scroll = ` and the scroll "${x.name}"`; }
  }
  const share = r.ally !== undefined ? ' (shared with your allies)' : '';
  const gold = 10 + Math.floor(rnd() * 15) + r.mods.gold; S.gold += gold;
  S.flags.raid = true;
  S.raid = null; save(); render(); buzz([30, 30, 80]);
  toast(`Haul${share}: ${got.join(', ')}, ${gold} gold${scroll}.`, scroll ? 'epic' : 'ok');
}

// ---------- chests ----------
function chestsView() {
  const left = TOTAL_KEYS - S.keysBought;
  const poolLeft = S.pool.reduce((a, b) => a + b, 0);
  return `<section class="chests">
    <div class="panel chestbox">
      <div id="chestart" class="chest-stage"><div class="chest-fallback">${chestSvg()}</div>${img('chest', 'chest-img')}<div class="burst"></div></div>
      <div class="counts"><span class="pill big">Chests <b>${S.chests}</b></span><span class="pill big">${img('key-sm', 'pill-ic')}Keys <b>${S.keys}</b></span></div>
      <button class="btn neon big" id="open" ${S.chests && S.keys ? '' : 'disabled'}>Open a chest with a key</button>
      ${S.betaChest ? '' : S.items.length ? `<button class="btn ghost" id="claim">Claim your beta tester chest</button>`
        : `<p class="hint">The Guild gives a chest only to those who have stood at a forge. Forge your first item to claim one.</p>`}
      <p class="hint">Chests are bound to your wallet and cannot be sold. Keys can be traded.</p>
    </div>
    <div class="panel">
      <h2>Keys</h2>
      <p>${TOTAL_KEYS.toLocaleString('en')} keys in total. Limit: ${KEY_LIMIT_PER_WALLET} per wallet. Price: 1 SOL.</p>
      <button class="btn neon" id="buykey" ${S.keysBought >= KEY_LIMIT_PER_WALLET ? 'disabled' : ''}>Buy a key · 1 SOL <small>(simulated)</small></button>
      <small>You bought ${S.keysBought}/${KEY_LIMIT_PER_WALLET} · left in prototype: ${left.toLocaleString('en')}</small>
      <h2>Hero pool (public, fixed in the contract)</h2>
      <table class="odds"><tr><th>Rarity</th><th>Supply</th><th>Left</th><th>Chance now</th></tr>
        ${HERO_POOL.map((n, i) => `<tr><td style="color:${RARITY_COLOR[i]}">${RARITY[i]}</td><td>${n.toLocaleString('en')}</td><td>${S.pool[i].toLocaleString('en')}</td><td>${poolLeft ? (S.pool[i] / poolLeft * 100).toFixed(2) : 0}%</td></tr>`).join('')}</table>
      <table class="odds"><tr><td>Rift Heart</td><td>every chest</td></tr><tr><td>Rare material set</td><td>every chest</td></tr><tr><td>Sealed recipe scroll</td><td>${CHEST_ODDS.recipeScroll}%</td></tr></table>
      <small>Only 30 Legendary heroes will ever exist. In the live game the draw uses on-chain VRF; here, crypto.getRandomValues.</small>
    </div></section>`;
}

async function openChest() {
  if (!S.chests || !S.keys) return;
  S.chests--; S.keys--;
  // Draw from the fixed pool, weighted by what is left.
  const total = S.pool.reduce((a, b) => a + b, 0);
  let x = rnd() * total, rar: Rarity = 0;
  for (let i = 3; i >= 0; i--) { if (x < S.pool[i]) { rar = i as Rarity; break; } x -= S.pool[i]; }
  S.pool[rar] = Math.max(0, S.pool[rar] - 1);
  const stage = document.getElementById('chestart')!;
  stage.classList.add('opening'); buzz([40, 60, 40, 60, 120]);
  setTimeout(() => fx.then(m => m.burst(stage, [0x14f195, 0x3fb6ff, 0xc06bff, 0xffd166][rar])).catch(() => {}), 700);
  await new Promise(r => setTimeout(r, 1700));
  S.hearts++; S.flags.chest = true;
  const cls = pick(Object.keys(CLASSES) as HeroClass[]);
  const hero: Hero = { id: uidGen(), cls, name: pick(HERO_NAMES[cls]), rarity: rar, base: 10 + rar * 8 + Math.floor(rnd() * 4) };
  S.heroes.push(hero);
  const mats: string[] = [];
  for (let i = 0; i < 3; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); const r: Rarity = rnd() < 0.1 ? 2 : 1; addMat(el, r); mats.push(`${ELEMENTS[el].name} (${RARITY[r]})`); }
  let scroll = '';
  if (rnd() * 100 < CHEST_ODDS.recipeScroll) {
    const hidden = RECIPES.filter(r => !S.found[r.key] && !S.scrolls.includes(r.key));
    if (hidden.length) { const r = pick(hidden); S.scrolls.push(r.key); scroll = r.name; }
  }
  save();
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="panel reveal r${hero.rarity}"><div class="rays"></div><h2>${hero.rarity >= 2 ? RARITY[hero.rarity] + '!' : 'From the chest'}</h2>
    <div class="revealrow"><div class="flip">${cardHTML(hero, hero.base, 'big')}</div>
    <div class="loot"><div class="heart-ic">${heartSvg()}${img('heart', 'heart-img')}</div><p><b>Rift Heart</b></p><p>${mats.join('<br>')}</p>${scroll ? `<p class="epic">Recipe scroll: "${scroll}"</p>` : ''}
    <p class="bio">${CLASSES[cls].bio}</p></div></div>
    <button class="btn neon big" id="ok">Take it</button></div>`;
  document.body.appendChild(m); bindArt(m);
  m.querySelector('#ok')!.addEventListener('click', () => { m.remove(); render(); });
}

// ---------- squad ----------
function squadView() {
  const owned = new Set(S.heroes.map(h => h.cls));
  const t3 = new Set(top3().map(h => h.id));
  return `<p class="hint center">The three strongest go on raids. Gear from the forge adds power and opens farther rifts. Some road events need a specific class.</p>
  <section class="squad">${S.heroes.map(h => {
    const it = S.items.find(i => i.id === h.itemId);
    const free = S.items.filter(i => !S.heroes.some(o => o.itemId === i.id) || i.id === h.itemId);
    return `<div class="herobox ${t3.has(h.id) ? 'active' : ''}">${cardHTML(h, heroPower(h))}
      <small class="skill">${t3.has(h.id) ? '<b>In raid squad</b> · ' : ''}${CLASSES[h.cls].skill}</small>
      <select data-equip="${h.id}"><option value="">— no gear —</option>
      ${free.map(i => `<option value="${i.id}" ${i.id === it?.id ? 'selected' : ''}>${i.name}${i.serial ? ' #' + i.serial : ''} (+${i.power})</option>`).join('')}</select></div>`;
  }).join('')}</section>
  <section class="panel dossier"><h2>Guild dossiers · ${owned.size}/${Object.keys(CLASSES).length}</h2>
    <div class="dossiers">${(Object.keys(CLASSES) as HeroClass[]).map(c => `
      <div class="dos ${owned.has(c) ? '' : 'locked'}" style="--cc:${CLASSES[c].color}">${img(`hero-${c}-sm`, 'dos-art')}
        <div><b>${CLASSES[c].name}</b><small>${CLASSES[c].skill}</small><p>${owned.has(c) ? CLASSES[c].bio : 'Not in your squad yet. Heroes of this class come from chests.'}</p></div></div>`).join('')}</div></section>`;
}

// ---------- book ----------
function bookView() {
  return `<section class="book panel"><h2>Book of Recipes · ${Object.keys(S.found).length}/${RECIPES.length}</h2>
    <p class="hint">In the live game each recipe has one discoverer for the whole world, and everyone sees their name.</p>
    <div class="recipes">${RECIPES.map(r => {
      const f = S.found[r.key], sc = S.scrolls.includes(r.key);
      const els = r.key.split('+') as El[];
      return `<div class="recipe ${f ? 'found' : ''}">
        <b>${f || sc ? r.name : '???'}</b>
        <div class="rel">${f || sc ? els.map(e => `<span class="rmat">${img(`mat-${e}-sm`)}</span>`).join('') : els.map(() => '<span class="q">?</span>').join('')}</div>
        <small>${f ? `${r.slot} · discovered by ${f.by}` : sc ? 'revealed by a scroll' : `${els.length} elements`}</small></div>`;
    }).join('')}</div></section>`;
}

// ---------- story ----------
function storyView() {
  S.flags.readCh = S.seenCh.length; save();
  return `<section class="story">${CHAPTERS.map((c, i) => {
    const open = chapterOpen(c.id);
    return `<article class="panel chapter ${open ? '' : 'locked'}">
      <small class="kicker">Chapter ${i + 1}</small><h2>${c.title}</h2>
      ${open ? c.text.map(p => `<p>${p}</p>`).join('') : `<p class="hint">Locked: ${c.unlock}.</p>`}</article>`;
  }).join('')}</section>`;
}

// ---------- FAQ ----------
function faqView() {
  return `<section class="faq panel"><h2>Questions</h2>${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
}

// ---------- intro ----------
function intro() {
  if (S.intro) return;
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="panel introbox">${img('keyart', 'scene')}<div class="scene-shade"></div>
    <small class="kicker">Chapter 1</small><h2>${CHAPTERS[0].title}</h2>${CHAPTERS[0].text.map(p => `<p>${p}</p>`).join('')}
    <button class="btn neon big" id="begin">Light the forge</button></div>`;
  document.body.appendChild(m); bindArt(m);
  m.querySelector('#begin')!.addEventListener('click', () => { S.intro = true; save(); m.remove(); });
}

// ---------- effects ----------
function bindArt(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLImageElement>('img[data-art]').forEach(i => {
    const fail = () => { i.remove(); };
    if (i.complete && i.naturalWidth === 0) fail(); else { i.onerror = fail; i.onload = () => i.classList.add('ok'); if (i.complete) i.classList.add('ok'); }
  });
  scope.querySelectorAll<HTMLElement>('.hcard:not(.mini)').forEach(c => {
    c.onpointermove = e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--rx', `${-y * 12}deg`); c.style.setProperty('--ry', `${x * 14}deg`); c.style.setProperty('--gx', `${(x + .5) * 100}%`); c.style.setProperty('--gy', `${(y + .5) * 100}%`); };
    c.onpointerleave = () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); };
  });
}

function spark(bar: HTMLElement, pos: number, score: number) {
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    s.style.left = pos + '%'; s.style.setProperty('--dx', `${(rnd() - .5) * 160}px`); s.style.setProperty('--dy', `${-40 - rnd() * 90}px`);
    s.style.background = score >= 80 ? '#14f195' : score >= 50 ? '#ff9f43' : '#ff4d6d';
    bar.appendChild(s); setTimeout(() => s.remove(), 700);
  }
}

// ---------- events ----------
function bind() {
  bindArt(app);
  app.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => b.onclick = () => {
    tab = b.dataset.tab as Tab; history.replaceState(null, '', '#' + tab); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
    if (tab === 'rifts' && raidAlert()) setTimeout(showEncounter, 300);
  });
  document.getElementById('wallet')!.onclick = async () => {
    if (S.wallet) { await disconnectWallet(); S.wallet = null; save(); render(); return; }
    const a = await connectWallet();
    if (a) { S.wallet = a; save(); render(); toast(`Wallet connected: ${shortAddr(a)}`); }
    else toast('Phantom not found. Install the extension, or open the game inside the Phantom app.', 'warn');
  };
  document.getElementById('install')?.addEventListener('click', () => { installEvt?.prompt(); installEvt = null; render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach(b => b.onclick = () => {
    const k = b.dataset.mat!;
    const left = (S.mats[k] ?? 0) - crucible.filter(c => c === k).length;
    if (left > 0 && crucible.length < 4) { crucible.push(k); buzz(10); render(); }
  });
  app.querySelectorAll<HTMLElement>('[data-rm]').forEach(b => b.onclick = () => { crucible.splice(+b.dataset.rm!, 1); render(); });
  const heart = document.getElementById('heart') as HTMLInputElement | null; if (heart) heart.onchange = () => { useHeart = heart.checked; };
  document.getElementById('smelt')?.addEventListener('click', smelt);
  app.querySelectorAll<HTMLButtonElement>('[data-rift]').forEach(b => b.onclick = () => startRaid(b.dataset.rift!));
  document.getElementById('event')?.addEventListener('click', showEncounter);
  document.getElementById('loot')?.addEventListener('click', loot);
  document.getElementById('open')?.addEventListener('click', openChest);
  document.getElementById('claim')?.addEventListener('click', () => { S.betaChest = true; S.chests++; save(); render(); toast('Beta tester chest claimed. You will need a key to open it.'); });
  document.getElementById('buykey')?.addEventListener('click', () => {
    if (S.keysBought >= KEY_LIMIT_PER_WALLET) return;
    S.keysBought++; S.keys++; save(); render(); toast(S.wallet ? 'Key received (simulated, no SOL charged).' : 'Key received in guest mode (simulated). In the live game keys are bought from your wallet.');
  });
  app.querySelectorAll<HTMLSelectElement>('[data-equip]').forEach(s => s.onchange = () => {
    const h = S.heroes.find(x => x.id === s.dataset.equip)!; h.itemId = s.value || undefined; save(); render();
  });
}

const fx = import('./fx');
render();
intro();
fx.then(m => m.initSky()).catch(() => { /* WebGL unavailable: static backdrop stays */ });
window.setInterval(tick, 250);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
