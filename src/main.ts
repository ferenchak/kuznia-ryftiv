import './style.css';
import {
  CHEST_ODDS, CLASSES, ELEMENTS, HERO_NAMES, KEY_LIMIT_PER_WALLET, RARITY, RARITY_COLOR, RECIPES, RIFTS, TOTAL_KEYS,
  recipeKey, type El, type HeroClass, type Rarity,
} from './data';
import { chestSvg, elementIcon, heartSvg, heroCard, itemIcon, keySvg, riftBackdrop } from './art';
import { connectWallet, devnetBalance, disconnectWallet, shortAddr } from './wallet';

// ---------- ілюстрації ----------
const ART = (n: string) => `/art/${n}.webp`;
const img = (n: string, cls = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="" decoding="async">`;

function cardHTML(h: { cls: HeroClass; name: string; rarity: Rarity }, power: number, extra = '') {
  return `<div class="hcard r${h.rarity} ${extra}" style="--cc:${CLASSES[h.cls].color};--rc:${RARITY_COLOR[h.rarity]}">
    <div class="hc-fallback">${heroCard(h.cls, h.name, h.rarity, power)}</div>
    ${img(`hero-${h.cls}-sm`, 'hc-art')}
    <div class="hc-shade"></div><div class="hc-frame"></div><div class="hc-glare"></div>
    <div class="hc-pow">${power}</div>
    <div class="hc-gems">${'<i></i>'.repeat(h.rarity + 1)}</div>
    <div class="hc-plate"><b>${h.name}</b><small>${CLASSES[h.cls].name} · ${RARITY[h.rarity].toLowerCase()}</small></div>
  </div>`;
}

// ---------- стан ----------
interface Hero { id: string; cls: HeroClass; name: string; rarity: Rarity; base: number; itemId?: string }
interface Item { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; color: string }
interface State {
  v: 1; wallet: string | null; gold: number; mats: Record<string, number>; hearts: number;
  heroes: Hero[]; items: Item[]; found: Record<string, { by: string; at: number }>; scrolls: string[];
  chests: number; betaChest: boolean; keys: number; keysBought: number; legendSerial: number;
  raid: { rift: string; ends: number; power: number } | null; log: string[];
}

const KEY = 'kuznia-state-v1';
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const uidGen = () => Math.random().toString(36).slice(2, 9);

function fresh(): State {
  return {
    v: 1, wallet: null, gold: 50, mats: { 'iron:0': 3, 'ash:0': 2, 'crystal:0': 2 }, hearts: 0,
    heroes: [
      { id: uidGen(), cls: 'smith', name: 'Ірта Попеляста', rarity: 0, base: 10 },
      { id: uidGen(), cls: 'hacker', name: 'Вен Сигнал', rarity: 0, base: 10 },
      { id: uidGen(), cls: 'hunter', name: 'Мара Кістяна', rarity: 0, base: 10 },
    ],
    items: [], found: {}, scrolls: [], chests: 0, betaChest: false, keys: 0, keysBought: 0, legendSerial: 0,
    raid: null, log: [],
  };
}
let S: State = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) || ''); if (s?.v === 1) return s; } catch { /* новий стан */ } return fresh(); })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* сховище недоступне */ } };

const heroPower = (h: Hero) => h.base + (S.items.find(i => i.id === h.itemId)?.power ?? 0);
const squadPower = () => S.heroes.map(heroPower).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
const addMat = (el: El, r: Rarity, n = 1) => { const k = `${el}:${r}`; S.mats[k] = (S.mats[k] ?? 0) + n; };
const playerName = () => (S.wallet ? shortAddr(S.wallet) : 'Ви');

// ---------- UI-каркас ----------
type Tab = 'forge' | 'rifts' | 'chests' | 'squad' | 'book';
const TABS: Tab[] = ['forge', 'rifts', 'chests', 'squad', 'book'];
let tab: Tab = TABS.includes(location.hash.slice(1) as Tab) ? (location.hash.slice(1) as Tab) : 'forge';
let crucible: string[] = []; // ключі матеріалів "el:r"
let useHeart = false;

const app = document.querySelector<HTMLDivElement>('#app')!;
document.body.insertAdjacentHTML('afterbegin', riftBackdrop());

function toast(msg: string, kind: 'ok' | 'warn' | 'epic' = 'ok') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3200);
}

function render() {
  app.innerHTML = `
  <header class="hero">
    ${img('keyart', 'hero-bg')}
    <div class="hero-in">
      <div class="brand"><span class="sigil"></span><div><h1>Кузня Рифтів</h1><p>Небо тріснуло. Куй те, чого ще не було.</p></div></div>
      <div class="res">
        <span class="pill" title="Золото"><i class="coin"></i>${S.gold}</span>
        <span class="pill" title="Серця рифту">${img('heart', 'pill-ic')}${S.hearts}</span>
        <span class="pill" title="Сила загону"><i class="sword"></i>${squadPower()}</span>
        ${S.wallet
          ? `<button class="btn ghost" id="wallet">${shortAddr(S.wallet)} <em id="bal"></em></button>`
          : `<button class="btn neon" id="wallet">Під'єднати Phantom</button>`}
      </div>
    </div>
    <nav class="tabs">
      ${TABS.map(t =>
        `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${{ forge: 'Кузня', rifts: 'Рифти', chests: 'Сундуки', squad: 'Загін', book: 'Книга рецептів' }[t]}</button>`).join('')}
    </nav>
  </header>
  <main>${{ forge: forgeView, rifts: riftsView, chests: chestsView, squad: squadView, book: bookView }[tab]()}</main>
  <footer>Прототип: прогрес зберігається в браузері, ключі симульовані. У грі рейди тривають години, тут — секунди.</footer>`;
  bind();
  if (S.wallet) devnetBalance(S.wallet).then(b => { const e = document.getElementById('bal'); if (e && b !== null) e.textContent = `· ${b.toFixed(2)} SOL`; });
}

// ---------- Кузня ----------
function matCell(k: string, n: number, inCrucible = false) {
  const [el, r] = k.split(':') as [El, string];
  return `<button class="matc ${inCrucible ? 'inc' : ''}" data-mat="${k}" title="${ELEMENTS[el].name} · ${RARITY[+r]}">
    ${elementIcon(el, +r as Rarity)}<span>${inCrucible ? '' : '×' + n}</span></button>`;
}

function forgeView() {
  const mats = Object.entries(S.mats).filter(([, n]) => n > 0).sort();
  const slots = [0, 1, 2, 3].map(i => crucible[i]
    ? `<div class="slot full" data-rm="${i}">${elementIcon(crucible[i].split(':')[0] as El, +crucible[i].split(':')[1] as Rarity, 56)}</div>`
    : `<div class="slot"></div>`).join('');
  return `
  <section class="forge">
    <div class="panel crucible">
      ${img('forge', 'scene')}<div class="scene-shade"></div>
      <h2>Горно</h2>
      <p class="hint">Покладіть 2–4 матеріали. Правильна комбінація відкриває рецепт — і ваше ім'я лишається на ньому.</p>
      <div class="anvil">${slots}</div>
      <label class="heartopt ${S.hearts ? '' : 'dis'}"><input type="checkbox" id="heart" ${useHeart ? 'checked' : ''} ${S.hearts ? '' : 'disabled'}/>
        ${heartSvg().replace('width="44" height="44"', 'width="22" height="22"')} Додати Серце рифту (легендарний крафт: якість від 80 і матеріал від «Епічний»)</label>
      <button class="btn neon big" id="smelt" ${crucible.length >= 2 ? '' : 'disabled'}>Плавити</button>
    </div>
    <div class="panel">
      <h2>Склад</h2>
      <div class="mats">${mats.length ? mats.map(([k, n]) => matCell(k, n - crucible.filter(c => c === k).length)).join('') : '<p class="hint">Порожньо. Відправте загін у рифт.</p>'}</div>
      <h2>Викуване</h2>
      <div class="items">${S.items.length ? S.items.slice().reverse().map(itemRow).join('') : '<p class="hint">Ще нічого. Перший удар молота — ваш.</p>'}</div>
    </div>
  </section>`;
}

function itemRow(i: Item) {
  return `<div class="item" style="--rc:${RARITY_COLOR[i.rarity]}">${itemIcon(i.slot, i.rarity, i.color)}
    <div><b>${i.name}${i.serial ? ` <em>№${i.serial}</em>` : ''}</b><small>${RARITY[i.rarity]} · ${i.slot} · якість ${i.quality} · сила +${i.power}</small>
    <small class="props">${i.props.join(' · ')}${i.by ? ` · майстер: ${i.by}` : ''}</small></div></div>`;
}

// Міні-гра плавки: три удари молотом у зону жару.
function smeltGame(): Promise<number> {
  return new Promise(resolve => {
    const zone = 18 + rnd() * 12, zoneStart = 10 + rnd() * (80 - zone);
    const speed = 0.9 + rnd() * 0.6;
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="panel smelt">${img('forge', 'scene')}<div class="scene-shade"></div><h2>Плавка</h2><p class="hint">Бийте, коли стрілка в зоні жару. Три удари — три шанси.</p>
      <div class="bar"><div class="zone" style="left:${zoneStart}%;width:${zone}%"></div><div class="needle"></div></div>
      <div class="hits"><i></i><i></i><i></i></div><button class="btn neon big" id="hit">Удар! (пробіл)</button></div>`;
    document.body.appendChild(m); bindArt(m);
    const needle = m.querySelector<HTMLDivElement>('.needle')!;
    const hits: number[] = []; let t0 = performance.now(), pos = 0, raf = 0;
    const loop = (t: number) => { pos = 50 + 50 * Math.sin((t - t0) / 1000 * Math.PI * speed); needle.style.left = pos + '%'; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      const c = zoneStart + zone / 2, d = Math.abs(pos - c);
      const score = d <= zone / 2 ? 100 - (d / (zone / 2)) * 25 : Math.max(0, 75 - (d - zone / 2) * 3);
      hits.push(Math.round(score));
      const dot = m.querySelectorAll('.hits i')[hits.length - 1] as HTMLElement;
      dot.textContent = String(Math.round(score)); dot.className = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad';
      spark(m.querySelector('.bar') as HTMLElement, pos, score);
      m.querySelector('.panel')!.classList.remove('shake'); void (m.querySelector('.panel') as HTMLElement).offsetWidth; m.querySelector('.panel')!.classList.add('shake');
      if (hits.length === 3) {
        cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
        setTimeout(() => { m.remove(); resolve(Math.round(hits.reduce((a, b) => a + b) / 3)); }, 500);
      }
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); hit(); } };
    m.querySelector('#hit')!.addEventListener('click', hit);
    window.addEventListener('keydown', key);
  });
}

async function smelt() {
  const els = crucible.map(k => k.split(':')[0] as El);
  const rars: number[] = crucible.map(k => +k.split(':')[1]);
  const quality = await smeltGame();
  crucible.forEach(k => { S.mats[k]--; });
  const key = recipeKey(els);
  const rec = RECIPES.find(r => r.key === key);
  const used = [...crucible]; crucible = [];
  if (!rec) {
    const back = pick(used); const [el, r] = back.split(':');
    addMat(el as El, +r as Rarity); S.gold += 5;
    const near = RECIPES.filter(r => !S.found[r.key]).map(r => r.key.split('+').filter(e => els.includes(e as El)).length).sort((a, b) => b - a)[0] ?? 0;
    toast(`Шлак. Метал не злився. ${near >= 2 ? 'Але горно гуде — ви близько до рецепта.' : 'Спробуйте інші стихії.'}`, 'warn');
    useHeart = false; save(); render(); return;
  }
  let rarity = Math.round(rars.reduce((a, b) => a + b, 0) / rars.length) as Rarity;
  let serial: number | undefined;
  if (useHeart && S.hearts > 0) {
    if (quality >= 80 && Math.max(...rars) >= 2) { S.hearts--; rarity = 3; serial = ++S.legendSerial; }
    else toast('Серце не прийняло метал: потрібна якість від 80 і матеріал від «Епічний». Серце збережене.', 'warn');
  }
  const power = Math.round(rec.base * (1 + rarity * 0.6) * (0.5 + quality / 100));
  const uniq = [...new Set(els)];
  const props = uniq.map(e => `${ELEMENTS[e].prop} +${Math.round(power / uniq.length / 2) + rarity}`);
  const first = !S.found[rec.key];
  if (first) S.found[rec.key] = { by: playerName(), at: Date.now() };
  const item: Item = { id: uidGen(), name: rec.name, slot: rec.slot, rarity, quality, power, props, by: playerName(), serial, color: ELEMENTS[uniq[0]].color };
  S.items.push(item); useHeart = false; save(); render();
  if (serial) toast(`ЛЕГЕНДАРНИЙ ${rec.name} №${serial}! Ім'я майстра викарбуване назавжди.`, 'epic');
  else if (first) toast(`Новий рецепт: «${rec.name}». Ви — першовідкривач.`, 'epic');
  else toast(`Викувано: ${rec.name}, якість ${quality}.`);
}

// ---------- Рифти ----------
function riftsView() {
  const p = squadPower();
  const r = S.raid, rift = r && RIFTS.find(x => x.id === r.rift);
  const now = Date.now();
  return `<section class="rifts">
    ${r && rift ? `<div class="panel raid-on">${img('rift-' + rift.id, 'scene')}<div class="scene-shade"></div><h2>Загін у рифті «${rift.name}»</h2>
       <div class="raid-squad">${S.heroes.slice().sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 3).map(h => cardHTML(h, heroPower(h), 'mini')).join('')}</div>
       <div class="progress"><div id="prog"></div></div>
       <button class="btn neon big" id="loot" ${now >= r.ends ? '' : 'disabled'}>${now >= r.ends ? 'Забрати здобич' : 'Загін у поході…'}</button></div>` : ''}
    <div class="riftlist">${RIFTS.map(x => `
      <div class="panel rift ${p < x.minPower ? 'locked' : ''}">
        <div class="rift-art">${img('rift-' + x.id)}<h2>${x.name}</h2></div><p class="hint">${x.lore}</p>
        <div class="els">${x.els.map(e => `<span style="color:${ELEMENTS[e].color}">${ELEMENTS[e].name}</span>`).join(' · ')}</div>
        <small>Похід: ${x.seconds} с у прототипі · потрібна сила ${x.minPower}</small>
        <button class="btn ${p < x.minPower ? 'ghost' : 'neon'}" data-rift="${x.id}" ${r || p < x.minPower ? 'disabled' : ''}>${p < x.minPower ? `Сила ${p}/${x.minPower}` : 'Відправити загін'}</button>
      </div>`).join('')}</div></section>`;
}

let ticker = 0;
function tick() {
  const r = S.raid; if (!r) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  const left = r.ends - Date.now();
  const el = document.getElementById('prog');
  if (el) el.style.width = `${Math.min(100, 100 - (left / (rift.seconds * 1000)) * 100)}%`;
  if (left <= 0 && tab === 'rifts' && document.querySelector('#loot[disabled]')) render();
}

function loot() {
  const r = S.raid; if (!r) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  const n = 3 + Math.floor(r.power / 25);
  const got: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = rnd() - Math.min(0.15, r.power / 2000);
    const rar: Rarity = x < 0.6 ? 0 : x < 0.88 ? 1 : x < 0.985 ? 2 : 3;
    const el = pick(rift.els); addMat(el, rar); got.push(`${ELEMENTS[el].name}${rar ? ` (${RARITY[rar]})` : ''}`);
  }
  const gold = 10 + Math.floor(rnd() * 20); S.gold += gold;
  S.raid = null; save(); render();
  toast(`Здобич: ${got.join(', ')} і ${gold} золота.`);
}

// ---------- Сундуки ----------
function chestsView() {
  const left = TOTAL_KEYS - S.keysBought;
  return `<section class="chests">
    <div class="panel chestbox">
      <div id="chestart" class="chest-stage"><div class="chest-fallback">${chestSvg()}</div>${img('chest', 'chest-img')}<div class="burst"></div></div>
      <div class="counts"><span class="pill big">Сундуки <b>${S.chests}</b></span><span class="pill big">${img('key', 'pill-ic')}Ключі <b>${S.keys}</b></span></div>
      <button class="btn neon big" id="open" ${S.chests && S.keys ? '' : 'disabled'}>Відкрити сундук ключем</button>
      ${S.betaChest ? '' : `<button class="btn ghost" id="claim">Отримати подарунковий сундук бета-тестера</button>`}
      <p class="hint">Сундук прив'язаний до гаманця і не продається. Ключ можна перепродати.</p>
    </div>
    <div class="panel">
      <h2>Ключі</h2>
      <p>Усього ключів: ${TOTAL_KEYS.toLocaleString('uk')}. Ліміт: ${KEY_LIMIT_PER_WALLET} на гаманець. Ціна: 1 SOL.</p>
      <button class="btn neon" id="buykey" ${S.keysBought >= KEY_LIMIT_PER_WALLET ? 'disabled' : ''}>Купити ключ · 1 SOL <small>(симуляція)</small></button>
      <small>Куплено вами: ${S.keysBought}/${KEY_LIMIT_PER_WALLET} · залишок у прототипі: ${left.toLocaleString('uk')}</small>
      <h2>Шанси (публічні, фіксуються в контракті)</h2>
      <table class="odds"><tr><td>Серце рифту</td><td>100%</td></tr>
        ${CHEST_ODDS.hero.map((p, i) => `<tr><td style="color:${RARITY_COLOR[i]}">Герой: ${RARITY[i].toLowerCase()}</td><td>${p}%</td></tr>`).join('')}
        <tr><td>Набір рідкісної сировини</td><td>100%</td></tr><tr><td>Сувій закритого рецепта</td><td>${CHEST_ODDS.recipeScroll}%</td></tr></table>
      <small>Випадковість у грі — через VRF у блокчейні, у прототипі — crypto.getRandomValues.</small>
    </div></section>`;
}

async function openChest() {
  if (!S.chests || !S.keys) return;
  S.chests--; S.keys--;
  const art = document.getElementById('chestart')!;
  art.classList.add('opening');
  await new Promise(r => setTimeout(r, 1700));
  S.hearts++;
  const x = rnd() * 100; const h = CHEST_ODDS.hero;
  const rar: Rarity = x < h[3] ? 3 : x < h[3] + h[2] ? 2 : x < h[3] + h[2] + h[1] ? 1 : 0;
  const cls = pick(Object.keys(CLASSES) as HeroClass[]);
  const hero: Hero = { id: uidGen(), cls, name: pick(HERO_NAMES[cls]), rarity: rar, base: 10 + rar * 9 + Math.floor(rnd() * 4) };
  S.heroes.push(hero);
  const mats: string[] = [];
  for (let i = 0; i < 3; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); const r: Rarity = rnd() < 0.25 ? 2 : 1; addMat(el, r); mats.push(`${ELEMENTS[el].name} (${RARITY[r]})`); }
  let scroll = '';
  if (rnd() * 100 < CHEST_ODDS.recipeScroll) {
    const hidden = RECIPES.filter(r => !S.found[r.key] && !S.scrolls.includes(r.key));
    if (hidden.length) { const r = pick(hidden); S.scrolls.push(r.key); scroll = r.name; }
  }
  save();
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="panel reveal r${hero.rarity}"><div class="rays"></div><h2>${hero.rarity >= 2 ? RARITY[hero.rarity] + '!' : 'Із сундука'}</h2>
    <div class="revealrow"><div class="flip">${cardHTML(hero, hero.base, 'big')}</div>
    <div class="loot"><div class="heart-ic">${heartSvg()}${img('heart', 'heart-img')}</div><p><b>Серце рифту</b></p><p>${mats.join('<br>')}</p>${scroll ? `<p class="epic">Сувій рецепта: «${scroll}»</p>` : ''}</div></div>
    <button class="btn neon big" id="ok">Забрати</button></div>`;
  document.body.appendChild(m); bindArt(m);
  m.querySelector('#ok')!.addEventListener('click', () => { m.remove(); render(); });
}

// ---------- Загін ----------
function squadView() {
  return `<section class="squad">${S.heroes.map(h => {
    const it = S.items.find(i => i.id === h.itemId);
    const free = S.items.filter(i => !S.heroes.some(o => o.itemId === i.id) || i.id === h.itemId);
    return `<div class="herobox">${cardHTML(h, heroPower(h))}
      <select data-equip="${h.id}"><option value="">— без спорядження —</option>
      ${free.map(i => `<option value="${i.id}" ${i.id === it?.id ? 'selected' : ''}>${i.name}${i.serial ? ' №' + i.serial : ''} (+${i.power})</option>`).join('')}</select></div>`;
  }).join('')}</section><p class="hint center">У похід ідуть троє найсильніших. Спорядження з кузні додає силу — і відкриває дальші рифти.</p>`;
}

// ---------- Книга ----------
function bookView() {
  return `<section class="book panel"><h2>Книга рецептів · ${Object.keys(S.found).length}/${RECIPES.length}</h2>
    <p class="hint">У грі першовідкривач рецепта — один на весь світ, і його ім'я бачать усі.</p>
    <div class="recipes">${RECIPES.map(r => {
      const f = S.found[r.key], sc = S.scrolls.includes(r.key);
      const els = r.key.split('+') as El[];
      return `<div class="recipe ${f ? 'found' : ''}">
        <b>${f || sc ? r.name : '???'}</b>
        <div class="rel">${f || sc ? els.map(e => elementIcon(e, 0, 28)).join('') : els.map(() => '<span class="q">?</span>').join('')}</div>
        <small>${f ? `${r.slot} · першовідкривач: ${f.by}` : sc ? 'відкрито сувоєм' : `${els.length} стихії`}</small></div>`;
    }).join('')}</div></section>`;
}

// ---------- ефекти ----------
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

// ---------- події ----------
function bind() {
  bindArt(app);
  app.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab as Tab; history.replaceState(null, '', '#' + tab); render(); });
  document.getElementById('wallet')!.onclick = async () => {
    if (S.wallet) { await disconnectWallet(); S.wallet = null; save(); render(); return; }
    const a = await connectWallet();
    if (a) { S.wallet = a; save(); render(); toast(`Гаманець під'єднано: ${shortAddr(a)}`); }
    else toast('Phantom не знайдено. Встановіть розширення або відкрийте гру в браузері Phantom.', 'warn');
  };
  app.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach(b => b.onclick = () => {
    const k = b.dataset.mat!;
    if (b.classList.contains('inc')) return;
    const left = (S.mats[k] ?? 0) - crucible.filter(c => c === k).length;
    if (left > 0 && crucible.length < 4) { crucible.push(k); render(); }
  });
  app.querySelectorAll<HTMLElement>('[data-rm]').forEach(b => b.onclick = () => { crucible.splice(+b.dataset.rm!, 1); render(); });
  const heart = document.getElementById('heart') as HTMLInputElement | null; if (heart) heart.onchange = () => { useHeart = heart.checked; };
  document.getElementById('smelt')?.addEventListener('click', smelt);
  app.querySelectorAll<HTMLButtonElement>('[data-rift]').forEach(b => b.onclick = () => {
    const x = RIFTS.find(r => r.id === b.dataset.rift)!;
    S.raid = { rift: x.id, ends: Date.now() + x.seconds * 1000, power: squadPower() }; save(); render();
  });
  document.getElementById('loot')?.addEventListener('click', loot);
  document.getElementById('open')?.addEventListener('click', openChest);
  document.getElementById('claim')?.addEventListener('click', () => { S.betaChest = true; S.chests++; save(); render(); toast('Подарунковий сундук бета-тестера отримано.'); });
  document.getElementById('buykey')?.addEventListener('click', () => {
    if (S.keysBought >= KEY_LIMIT_PER_WALLET) return;
    S.keysBought++; S.keys++; save(); render(); toast(S.wallet ? 'Ключ отримано (симуляція, SOL не списано).' : 'Ключ отримано в гостьовому режимі (симуляція). У грі ключ купується з гаманця.');
  });
  app.querySelectorAll<HTMLSelectElement>('[data-equip]').forEach(s => s.onchange = () => {
    const h = S.heroes.find(x => x.id === s.dataset.equip)!; h.itemId = s.value || undefined; save(); render();
  });
}

render();
ticker = window.setInterval(tick, 250);
void ticker;

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
