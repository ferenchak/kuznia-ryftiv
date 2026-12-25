// v57 Temple of Keys (owner 2026-12-25): three chests stand side by side in one photographed hall. The one you look at is on the
// altar, the other two wait on the steps; a swipe, an arrow key or a tap on a chest brings it to the altar, a tap on the altar opens
// it. The Hero chest is the great one and shows the guild's five seats, so it is always clear why it opens or what is missing.
// The opening itself is main.ts chestCeremony: it starts on exactly this picture. Odds and key rules sit behind one button.
import './temple57.css';
import { crisp } from './crisp';
import { G } from './ctx';
import { HERO_POOL, KEY_LIMIT_PER_WALLET, shortName, TIER, TIER_COLOR, TOTAL_KEYS } from './data';
import { sfx } from './sound';
import { closeBtn, sheet } from './grid';
import { roomPicture } from './rooms47';
import { onWorld } from './ledger';
import { countLine, recordSheet } from './recordsheet';
import { FIRST_KEYS, heroKeys, LATER_KEYS, nextSeat, payWith, seated, seatsFree, seatsOpen, SEATS, waiting, chestsNow } from './calling';
import { faceImg } from './avatars';
import { openPyre } from './pyre';

export type ChestKind = 'hero' | 'gear' | 'res';
const KINDS: ChestKind[] = ['gear', 'hero', 'res'];
export const KIND_INFO: Record<ChestKind, { name: string; what: string }> = {
  hero: { name: 'Hero chest', what: 'One of the ten thousand comes out and joins you for good.' },
  gear: { name: 'Gear chest', what: 'Two weapons or armour pieces and a relic.' },
  res: { name: 'Resource chest', what: 'Ore, gold, dust and sometimes a recipe scroll.' },
};
/** Chests that open now. Gear and Resource chests won in play open without a key; any other opens for one Guild key. */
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
interface Deps { open(k: ChestKind): void; pack(): void; free(): void; keep(): void }
let d: Deps; export const templeInit = (x: Deps) => { d = x; };
/** Where a chest stands: on the altar, or on the steps to the left or right of it. */
const place = (k: ChestKind) => { const d = (KINDS.indexOf(k) - KINDS.indexOf(at) + 3) % 3; return d === 0 ? 'mid' : d === 1 ? 'right' : 'left'; };
/** Shows a chest on the altar (the Inventory and the day's tasks point here). */
export const lookAt = (k: ChestKind) => { at = k; };

const KEY = '<img src="/img/v44/r-key.webp?v=1" alt="" width="24" height="24">';
const nKeys = (n: number) => `${n} Guild ${n === 1 ? 'key' : 'keys'}`;
/** The five seats: who sits there, what is free, and the Keep level that opens the next one. */
function seatsHTML() {
  const who = seated(), open = seatsOpen(), n = Math.max(SEATS.length, who.length);
  return `<ul class="t57-seats" aria-label="Seats for heroes: ${who.length} taken, ${seatsFree()} free">${Array.from({ length: n }, (_, i) => who[i] ? `<li class="on" style="--tc:${TIER_COLOR[who[i].rarity]}">${faceImg(who[i])}<small>${shortName(who[i].name)}</small></li>` : i < open ? '<li class="free"><i></i><small>Free seat</small></li>' : `<li class="shut"><i>${G.svg('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>', 20)}</i><small>Keep ${SEATS[i]}</small></li>`).join('')}</ul>`;
}
/** The one button under the altar: opens the chest, or leads to what is missing. */
function action(k: ChestKind) {
  const S = G.S, gk = S.bkeys ?? 0, btn = (attr: string, big: string, small: string, on = true) => `<button class="btn ${on ? 'primary' : ''} big" ${attr}>${big}<small>${small}</small></button>`;
  if (k !== 'hero') {
    const n = chestCounts()[k];
    return n ? btn(`id="open" data-kind="${k}"`, `Open the ${KIND_INFO[k].name}`, n === 1 ? 'You won it, no key needed' : `You won ${n}, no key needed`)
      : gk ? btn(`id="open" data-kind="${k}"`, `Open the ${KIND_INFO[k].name}`, `Uses 1 of your ${nKeys(gk)}`) : btn('data-t57="keys"', 'Get a Guild key', 'One key opens it', false);
  }
  const price = heroKeys(), by = payWith();
  if (waiting()) return btn('id="open" data-kind="hero"', 'Meet the hero', 'The key is already spent');
  if (!seatsFree()) return nextSeat() ? btn('data-t57="keep"', `Raise the Keep to level ${nextSeat()}`, 'It opens the next seat. The others are taken') : btn('data-t57="pyre"', 'Free a seat in the Pyre', 'All five seats are taken');
  if (by === 'gift') return btn('id="open" data-kind="hero"', 'Open the Hero chest', 'This one is a gift');
  if (by) return btn('id="open" data-kind="hero"', 'Open the Hero chest', by === 'bridge' ? 'Uses a key you bought' : `Uses ${price} of your ${nKeys(gk)}`);
  return btn('data-t57="keys"', `${nKeys(price - gk)} to go`, `You have ${gk} of ${price}. See where keys come from`, false);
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
      <div class="t57-more"><span class="t57-keys">${KEY}${nKeys(S.bkeys ?? 0)}</span><button data-t57="odds">What is inside</button>${at === 'hero' ? `<button id="vh-count">${countLine()}</button>` : ''}
        ${!S.flags.test55 && (S.called ?? 0) > 0 ? '<button id="claim">Take the tester pack</button>' : ''}${!S.flags.freeKey && /[?&]dev\b/.test(location.search) ? '<button id="freekey">Take a free Guild key</button>' : ''}</div>
    </div>
  </section>`;
}
/** Every source of a Guild key, each with the button that takes the player to it. */
export function keySheet() {
  const gk = G.S.bkeys ?? 0, row = (a: string, b: string, tab: string, go: string) => `<li><span><b>${a}</b><small>${b}</small></span><button class="btn" type="button" data-tab="${tab}">${go}</button></li>`;
  sheet('keys', () => `${closeBtn()}<div class="sh16-body"><h2>Where keys come from</h2>
    <p class="sh16-line">The next Hero chest opens with ${heroKeys()} Guild keys, a Gear or Resource chest with one. You have ${gk} Guild ${gk === 1 ? 'key' : 'keys'}.</p>
    <ul class="k38-list">${row('Guild level', 'One key every time the guild gains a level. Runs, forging and raids give the experience.', 'rift', 'Go on a run')}${row('The arena shop', 'A key for 60 Laurels, up to four a week.', 'arena', 'Go to the arena')}${row('Daily tasks and gifts', 'All three tasks done, and day 7 of the gift road.', 'tasks', 'See the tasks')}${row('Raids', 'The first win of a day in the Drowned Bell, the Bone Spire and the Crack.', 'map', 'See the raids')}${row('Deep run', 'Fifty rooms in one go, with keys on the way.', 'rift', 'Go to the Rift')}</ul></div>`, m => m.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => { b.onclick = () => { const t = b.dataset.tab!; m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (t === 'tasks') { G.go('home'); setTimeout(() => document.dispatchEvent(new CustomEvent('rf-open', { detail: 'tasks' })), 260); } else G.go(t); }; }));
}
function oddsSheet() {
  const S = G.S;
  sheet('odds', () => `${closeBtn()}<div class="sh16-body"><h2>Odds</h2>
    <h3 class="sh28-h">Hero chest</h3>
    <p class="sh16-line">One chest, one hero. There are 10,000 heroes and never more: ${HERO_POOL.map((n, i) => `${n.toLocaleString('en')} ${TIER[i]}`).join(', ')}. The chance of each rarity is what still sleeps of it.</p>
    <p class="sh16-line">A Legendary hero is always one of the seven Legends. They come from nowhere else, and each has a gift no other hero can learn. Every other hero can still be raised up to Legendary.</p>
    <div class="pool vh16-pool">${poolOdds().map(o => `<div class="prow" style="--rc:${o.color}"><b>${o.name}</b><span class="pbar"><i style="width:${o.left / o.of * 100}%"></i></span><small>${o.left.toLocaleString('en')} left</small><em>${pct(o.pct)}%</em></div>`).join('')}</div>
    <h3 class="sh28-h">Five seats</h3>
    <p class="sh16-line">A guild has five seats for heroes from the chest. The Keep opens them at levels ${SEATS.slice(0, 4).join(', ')} and ${SEATS[4]}. A hero who burns in the Pyre frees a seat and makes another one stronger. Your founder and hired blades take no seat.</p>
    <p class="sh16-line">Each of the first five heroes costs ${FIRST_KEYS} Guild keys, everyone after that ${LATER_KEYS}. The first run brings a chest that needs no key. A key is spent only after someone has answered.</p>
    <h3 class="sh28-h">Gear and Resource chests</h3>
    <p class="sh16-line">The ones you win from guardians open without a key. Any other opens for one Guild key.</p>
    <p class="sh16-line"><b>Gear chest:</b> two pieces of weapons or armour and a relic. Each piece is Common 60%, Rare 30%, Mythic 9% or Legendary 1%.</p>
    <p class="sh16-line"><b>Resource chest:</b> Normal 66%, Rich 24%, Hoard 8% or Treasury 2%. A richer chest holds more ore, gold and dust.</p>
    <h3 class="sh28-h">Keys</h3>
    <p class="sh16-from">${S.keysBought} of ${KEY_LIMIT_PER_WALLET} keys bought. At launch: about 1 SOL a key, ${TOTAL_KEYS.toLocaleString('en')} in total. Chests and Guild keys are bound to you.</p>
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
      if (w === 'keys') keySheet(); else if (w === 'odds') oddsSheet(); else if (w === 'pyre') openPyre(); else { G.go('home'); setTimeout(() => d.keep(), 260); } });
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
