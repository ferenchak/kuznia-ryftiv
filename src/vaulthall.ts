// v57 Temple of Keys (owner 2026-12-25): three chests stand side by side in one photographed hall. The one you look at is on the
// altar, the other two wait on the steps; a swipe, an arrow key or a tap on a chest brings it to the altar, a tap on the altar opens
// it. The Hero chest is the great one and shows the five places of the squad, so it is always clear why it opens or what is missing.
// The opening itself is main.ts chestCeremony: it starts on exactly this picture. Odds and key rules sit behind one button.
import './temple57.css';
import { crisp } from './crisp';
import { G } from './ctx';
import { TEST } from './server106';
import { HERO_POOL, shortName, TIER, TIER_COLOR } from './data';
import { sfx } from './sound';
import { closeBtn, sheet } from './grid';
import { roomPicture } from './rooms47';
import { onWorld } from './ledger';
import { countLine, recordSheet } from './recordsheet';
import { nextSeat, payWith, replaces, seated, seatsFree, tooMany, waiting, chestsNow } from './calling';
import { KEY_PIC, KEY_SHARDS, KEYS_HELD, keysHeld, SHARD_PIC, shardRow, shards, shardsText, weekRow } from './keys62';
import { musterOpen, musterSheet } from './muster';
import { PLACE_AT, PLACES, placesOpen } from './five59';
import { faceImg } from './avatars';
import { openPyre } from './pyre';

export type ChestKind = 'hero' | 'gear' | 'res';
const KINDS: ChestKind[] = ['gear', 'hero', 'res'];
export const KIND_INFO: Record<ChestKind, { name: string; what: string }> = {
  hero: { name: 'Hero chest', what: 'One of the ten thousand comes out and joins you for good.' },
  gear: { name: 'Gear chest', what: 'Two weapons or armour pieces and a relic.' },
  res: { name: 'Resource chest', what: 'Ore, gold, dust and sometimes a recipe scroll.' },
};
/** Chests that open now. Gear and Resource chests are won in play and need no key. */
export function chestCounts() {
  const S = G.S, gear = Math.min(S.chests, S.gearCh ?? 0);
  return { hero: chestsNow(), gear, res: S.chests - gear } as Record<ChestKind, number>;
}
/** The pool's live odds, one line per tier, for the Temple and the odds sheet. */
export function poolOdds() {
  const S = G.S, left = S.pool.reduce((a, b) => a + b, 0);
  return HERO_POOL.map((n, i) => ({ i, name: TIER[i], color: TIER_COLOR[i], left: S.pool[i], of: n, pct: left ? S.pool[i] / left * 100 : 0 }));
}
const pct = (x: number) => x >= 10 ? x.toFixed(0) : x >= 0.1 ? x.toFixed(1) : x.toFixed(2);
let at: ChestKind = 'hero';
interface Deps { open(k: ChestKind): void; pack(): void; free(): void; keep(): void; raids(): void; gifts(): void; clan(): void }
let d: Deps; export const templeInit = (x: Deps) => { d = x; };
/** Where a chest stands: on the altar, or on the steps to the left or right of it. */
const place = (k: ChestKind) => { const d = (KINDS.indexOf(k) - KINDS.indexOf(at) + 3) % 3; return d === 0 ? 'mid' : d === 1 ? 'right' : 'left'; };
/** Shows a chest on the altar (the Inventory and the day's tasks point here). */
export const lookAt = (k: ChestKind) => { at = k; sent = true; };
let sent = false;
/** Coming in from the dock: a chest that can open now stands on the altar, the Hero chest first. Someone sent to one chest finds that one. */
export function enterTemple() {
  const c = chestCounts();
  if (!sent && (c.hero || !c[at])) at = (['hero', 'gear', 'res'] as const).find(k => c[k]) ?? 'hero';
  sent = false;
}

/** v163: the last chest of one kind was opened while another kind waits: that one stands on the altar next. */
export function nextOnAltar() { const c = chestCounts(); if (!c[at]) at = (['hero', 'gear', 'res'] as const).find(k => c[k]) ?? at; }

const KEY = `<img src="${KEY_PIC}" alt="" width="24" height="24">`;
const nKeys = (n: number) => `${n} ${n === 1 ? 'key' : 'keys'}`;
const LOCK = '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>';
/** The five places of the squad: who holds them, what is free, and the Keep level that opens the next one. */
function seatsHTML() {
  const who = seated(), open = placesOpen(), n = Math.max(PLACES, who.length);
  if (!who.length) return ''; // five empty rings say nothing
  return `<ul class="t57-seats" aria-label="Places in the squad: ${who.length} taken, ${seatsFree()} free">${Array.from({ length: n }, (_, i) => who[i] ? `<li class="on" style="--tc:${TIER_COLOR[who[i].rarity]}">${faceImg(who[i])}<small>${shortName(who[i].name)}</small></li>` : i < open ? '<li class="free"><i></i></li>' : `<li class="shut"><i>${G.svg(LOCK, 20)}</i><small>Keep ${PLACE_AT[i]}</small></li>`).join('')}</ul>`;
}
/** The one button under the altar: opens the chest, or leads to what is missing. */
function action(k: ChestKind) {
  const btn = (attr: string, big: string, small: string, on = true) => `<button class="btn ${on ? 'primary' : ''} big" ${attr}>${big}<small>${small}</small></button>`;
  if (k !== 'hero') {
    const n = chestCounts()[k];
    return n ? btn(`id="open" data-kind="${k}"`, `Open the ${KIND_INFO[k].name}`, n === 1 ? 'You won it, no key needed' : `You won ${n}, no key needed`)
      : btn(`data-t57="${k === 'gear' ? 'raids' : 'run'}"`, k === 'gear' ? 'Go to the raids' : 'Go on a run', k === 'gear' ? 'Beaten guardians leave this chest' : 'Guardians on the way down leave this chest', false);
  }
  if (waiting()) return btn('id="open" data-kind="hero"', 'Meet the hero', 'The key is already spent');
  if (tooMany() && placesOpen() >= 3) return btn('data-t57="pyre"', 'Choose who leaves', `The squad has ${placesOpen()} places, and one more came`);
  if (!seatsFree() && !replaces()) return btn('data-t57="keep"', `Raise the Keep to level ${nextSeat()}`, 'It opens the next place. The others are taken');
  const by = payWith();
  if (by) return btn('id="open" data-kind="hero"', 'Open the Hero chest', replaces() ? 'One hero of the squad will leave' : by === 'gift' ? 'This one is a gift' : by === 'bridge' ? 'Uses a key you bought' : keysHeld() > 1 ? 'Uses one of your two keys' : 'Uses your key');
  const left = KEY_SHARDS - shards();
  return btn('data-t57="keys"', left === 1 ? 'One more shard makes a key' : `${left} more shards make a key`, 'See where they come from', false);
}
export function vaultView() {
  const S = G.S, c = chestCounts();
  const chest = (k: ChestKind) => `<button class="t57-chest at-${place(k)} k-${k}" data-chest="${k}" aria-pressed="${k === at}" aria-label="${KIND_INFO[k].name}${c[k] ? ', ready to open' : ''}"><img src="/img/v47/chest-${k}.webp?v=1" alt="" draggable="false"></button>`;
  return `<section class="t57" aria-labelledby="t57-t">
    <div class="rm47-scene t57-scene"><div class="rm47-pic">${roomPicture('altar')}<span class="t57-light" aria-hidden="true"></span>${KINDS.map(chest).join('')}</div>
      <canvas class="t57-motes" aria-hidden="true"></canvas><span class="t57-dusk" aria-hidden="true"></span></div>
    <h1 id="t57-t">Temple of Keys</h1>
    <div class="t57-ui">
      <div class="t57-tabs" role="group" aria-label="Chests">${KINDS.map(k => `<button data-chest="${k}" aria-pressed="${k === at}">${k === 'hero' ? 'Hero' : k === 'gear' ? 'Gear' : 'Resources'}${c[k] ? `<i>${c[k]}</i>` : ''}</button>`).join('')}</div>
      <p class="t57-what">${KIND_INFO[at].what}</p>
      ${at === 'hero' ? seatsHTML() : ''}
      <div class="t57-go">${action(at)}</div>
      <div class="t57-more"><button class="t57-keys" data-t57="keys" aria-label="${nKeys(keysHeld())}, ${shardsText()}">${KEY}<b>${keysHeld()}</b>${shardRow()}</button><button data-t57="odds">What is inside</button>${at === 'hero' ? `<button id="vh-count">${countLine()}</button>` : ''}
        ${!TEST && !S.flags.test55 && (S.called ?? 0) > 0 ? '<button id="claim">Take the tester pack</button>' : ''}${!S.flags.freeKey && /[?&]dev\b/.test(location.search) ? '<button id="freekey">Take a free key</button>' : ''}</div>
    </div>
  </section>`;
}
/** Every source of a key shard, each with the button that takes the player to it. */
export function keySheet() {
  const row = (a: string, b: string, tab: string, go: string) => `<li><span><b>${a}</b><small>${b}</small></span><button class="btn" type="button" data-tab="${tab}">${go}</button></li>`;
  sheet('keys', () => `${closeBtn()}<div class="sh16-body"><h2>How a key is made</h2>
    <div class="k62-now"><img src="${SHARD_PIC}" alt="" width="72" height="72"><div><b>${shardsText()}</b>${shardRow()}</div></div>${weekRow()}
    ${payWith() === 'gift' ? '<p class="sh16-line"><b>You have a Hero chest as a gift. It needs no key.</b></p>' : ''}
    <p class="sh16-line">Ten shards come together into a key by themselves, and one key opens a Hero chest. A base can hold ${KEYS_HELD} keys.</p>
    <ul class="k38-list">${row('Daily tasks', 'One shard a day for all three.', 'tasks', 'See the tasks')}${row('Base level', 'One shard every time the base gains a level. Runs, forging and raids give the experience.', 'rift', 'Go on a run')}${row('The clan', 'Up to three a week for the work on the boss.', 'clan', 'Go to the clan')}${row('The arena shop', 'Two a week, for 60 Laurels each.', 'arena', 'Go to the arena')}${row('Survival and the Deep run', 'Up to six a week, for long runs.', 'rift', 'Go to the Rift')}${musterOpen() ? row('The Muster', 'One for each of its five seats, every week.', 'muster', 'See the seats') : ''}${row('Gifts', 'Two on day 7 of the gift road.', 'gifts', 'See the gifts')}</ul></div>`, m => m.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => { b.onclick = () => { const t = b.dataset.tab!; m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (t === 'muster') setTimeout(musterSheet, 260); else if (t === 'tasks') { G.go('home'); setTimeout(() => document.dispatchEvent(new CustomEvent('rf-open', { detail: 'tasks' })), 260); } else if (t === 'gifts') setTimeout(() => d.gifts(), 260); else if (t === 'clan') d.clan(); else G.go(t); }; }));
}
function oddsSheet() {
  sheet('odds', () => `${closeBtn()}<div class="sh16-body"><h2>What is inside</h2>
    <h3 class="sh28-h">Hero chest</h3>
    <div class="pool vh16-pool">${poolOdds().map(o => `<div class="prow" style="--rc:${o.color}"><b>${o.name}</b><span class="pbar"><i style="width:${o.left / o.of * 100}%"></i></span><small>${o.left.toLocaleString('en')} left</small><em>${pct(o.pct)}%</em></div>`).join('')}</div>
    <p class="sh16-line">One chest, one hero. There are 10,000 heroes and never more, so a rarity's chance is its share of those still left.</p>
    <p class="sh16-line">A Legendary hero is always one of the seven Legends. They come from nowhere else, and each has a gift no other hero can learn. Every other hero can still be raised up to Legendary.</p>
    <h3 class="sh28-h">Five places</h3>
    <p class="sh16-line">A squad has five places and never a sixth. Two are open from the start, one of them is your founder's, and the Keep opens the others at levels ${PLACE_AT.slice(2, 4).join(', ')} and ${PLACE_AT[4]}. When all are taken, a new hero can still come: then one of the squad goes into the Pyre and passes the fire on to another. Hired blades take no place.</p>
    <p class="sh16-line">Every hero costs one key, made of ten shards. The first run brings a chest that needs no key. A key is spent only after someone has answered.</p>
    <h3 class="sh28-h">Gear and Resource chests</h3>
    <p class="sh16-line">You win them from guardians, and they open without a key.</p>
    <p class="sh16-line"><b>Gear chest:</b> two pieces of weapons or armour and a relic. Each piece is Common 60%, Rare 30%, Mythic 9% or Legendary 1%.</p>
    <p class="sh16-line"><b>Resource chest:</b> Normal 66%, Rich 24%, Hoard 8% or Treasury 2%. A richer chest holds more ore, gold and dust.</p>
    <h3 class="sh28-h">What we do not promise</h3>
    <p class="sh16-line">Nothing in this test is sold for real money. A hero, a key or a number is part of a game: no profit, no token and no reward is promised for any of them.</p>
    <p class="sh16-line">The odds above are what is still asleep on the server at this moment, the same for every player. <a class="o106-a" href="/record" target="_blank" rel="noopener">Check them yourself</a></p>
    <details class="odds"><summary>Odds for each hero</summary>${G.oddsTable()}</details></div>`, () => {});
}

// Motes drift up through the light. One canvas, one loop for the life of the hall: a redraw of the Vault swaps in its
// new canvas and keeps the particles; the loop stops when the hall leaves the page; none with reduced motion.
// Sizes come from a ResizeObserver, so a frame never reads layout.
type Mote = { x: number; y: number; v: number; r: number; g: boolean; t: number; l: number };
const M = { cv: null as HTMLCanvasElement | null, ctx: null as CanvasRenderingContext2D | null, W: 0, H: 0, dpr: 1, raf: 0, ps: [] as Mote[], ro: null as ResizeObserver | null };
function stop() { cancelAnimationFrame(M.raf); M.raf = 0; M.ro?.disconnect(); M.ro = null; M.cv = M.ctx = null; M.ps.length = 0; }
function motes(cv: HTMLCanvasElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { stop(); return; }
  if (M.cv === cv) return;
  const ctx = cv.getContext('2d'); if (!ctx) { stop(); return; }
  M.cv = cv; M.ctx = ctx;
  M.ro?.disconnect();
  M.ro = new ResizeObserver(([e]) => {
    const dpr = crisp(3), W = Math.round(e.contentRect.width * dpr), H = Math.round(e.contentRect.height * dpr);
    if (M.W && W !== M.W) for (const p of M.ps) p.x *= W / M.W;
    M.W = W; M.H = H; M.dpr = dpr; if (M.cv) { M.cv.width = W; M.cv.height = H; }
  });
  M.ro.observe(cv);
  if (M.raf) return; // the loop is already running: it simply draws on the new canvas from the next frame
  let last = performance.now();
  const frame = (now: number) => {
    if (!M.cv || !M.cv.isConnected) { stop(); return; }
    M.raf = requestAnimationFrame(frame);
    if (document.hidden || !M.W) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const c = M.ctx!, { W, H, dpr, ps } = M;
    while (ps.length < 46) ps.push({ x: W * (0.28 + Math.random() * 0.44), y: H * (0.55 + Math.random() * 0.4), v: (12 + Math.random() * 22) * dpr, r: (0.8 + Math.random() * 1.8) * dpr, g: Math.random() < 0.6, t: 0, l: 3 + Math.random() * 4 });
    c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]; p.t += dt; p.y -= p.v * dt; p.x += Math.sin(p.t * 1.3 + i) * 6 * dt * dpr;
      const a = Math.min(1, p.t) * Math.max(0, 1 - p.t / p.l);
      c.fillStyle = p.g ? `rgba(255,205,120,${0.75 * a})` : `rgba(175,130,255,${0.7 * a})`;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
      if (p.t >= p.l || p.y < 0) ps.splice(i, 1);
    }
  };
  M.raf = requestAnimationFrame(frame);
}

export function bindVault(app: HTMLElement) {
  const hall = app.querySelector<HTMLElement>('.t57'); if (!hall) { if (M.raf) stop(); return; }
  const cv = hall.querySelector<HTMLCanvasElement>('.t57-motes'); if (cv) motes(cv);
  const scene = hall.querySelector<HTMLElement>('.t57-scene')!, ui = hall.querySelector<HTMLElement>('.t57-ui')!;
  // Turning to another chest moves the three pictures; only the panel below is written anew, so the walk is never cut.
  const turn = (k: ChestKind) => {
    if (k === at) return; at = k; sfx('tap');
    scene.querySelectorAll<HTMLElement>('.t57-chest').forEach(b => { const q = b.dataset.chest as ChestKind; b.className = `t57-chest at-${place(q)} k-${q}`; b.setAttribute('aria-pressed', String(q === at)); });
    const had = document.activeElement?.closest('.t57-tabs'), t = document.createElement('div'); t.innerHTML = vaultView(); ui.innerHTML = t.querySelector('.t57-ui')!.innerHTML; panel();
    if (had) ui.querySelector<HTMLElement>(`.t57-tabs [data-chest="${k}"]`)?.focus();
  };
  const step = (d: number) => turn(KINDS[(KINDS.indexOf(at) + d + 3) % 3]);
  const panel = () => {
    const on = (id: string, f: () => void) => ui.querySelector<HTMLButtonElement>(`#${id}`)?.addEventListener('click', f); on('open', () => d.open(at)); on('claim', d.pack); on('freekey', d.free);
    ui.querySelectorAll<HTMLButtonElement>('.t57-tabs [data-chest]').forEach(b => b.onclick = () => turn(b.dataset.chest as ChestKind));
    on('vh-count', () => { sfx('tap'); recordSheet(); });
    ui.querySelectorAll<HTMLButtonElement>('[data-t57]').forEach(b => b.onclick = () => { sfx('tap'); const w = b.dataset.t57;
      if (w === 'keys') keySheet(); else if (w === 'odds') oddsSheet(); else if (w === 'pyre') openPyre(); else if (w === 'raids') d.raids(); else if (w === 'run') G.go('rift'); else { G.go('home'); setTimeout(() => d.keep(), 260); } });
  };
  let x0 = 0, y0 = 0, slid = false;
  scene.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; slid = false; });
  scene.addEventListener('pointerup', e => { const dx = e.clientX - x0; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.4) { slid = true; step(dx < 0 ? 1 : -1); } });
  scene.querySelectorAll<HTMLButtonElement>('.t57-chest').forEach(b => b.onclick = () => { if (slid) { slid = false; return; } const k = b.dataset.chest as ChestKind; if (k !== at) { turn(k); return; }
    ui.querySelector<HTMLButtonElement>('.t57-go button')?.click(); });
  hall.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
  panel();
}

// The count is read from the record while the Temple is open: only its line changes, never the page.
onWorld(() => { const b = document.getElementById('vh-count'); if (b) b.textContent = countLine(); });
