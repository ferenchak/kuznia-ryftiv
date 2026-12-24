// v16 Vault: the treasure hall. A room of its own off to the side of the Town: the painted vault as the back wall,
// violet and gold light falling in shafts, motes in the air, and one chest on a stone pedestal in the middle.
// Opening the chest is the screen's one moment (main.ts openChest: it marks #chestart .opening, the hall answers
// with brighter shafts and a flaring pedestal, then the reveal). Odds, the pool and key rules sit behind one button.
import { crisp } from './crisp';
import { G } from './ctx';
import { HERO_POOL, KEY_LIMIT_PER_WALLET, TIER, TIER_COLOR, TOTAL_KEYS } from './data';
import { sfx } from './sound';
import { closeBtn, sheet } from './grid';
import { roomPicture } from './rooms47';
import { onWorld } from './ledger';
import { countLine, recordSheet } from './recordsheet';
import { chestsNow, heroKeys, payWith, priceOf, waiting } from './calling';

// v28 (owner 2026-12-15): the Temple holds one chest, the same for everyone: the Hero chest. It draws a hero of any
// tier (Common, Uncommon, Rare, Mythic, Legendary) by what is left in the fixed public pool of 10,000, so the odds are
// the pool itself and they are shown. Gear and Resource chests are a different thing (supply chests) and live in the
// Inventory (inventory.ts supplyHTML), opened with Guild keys.
export type ChestKind = 'hero' | 'gear' | 'res';
export const KIND_INFO: Record<ChestKind, { name: string; what: string; key: string }> = {
  hero: { name: 'Hero chest', what: 'Three of the ten thousand answer it and one stays. The odds are what still sleeps.', key: 'Guild keys or a Bridge key' },
  gear: { name: 'Gear chest', what: 'Two pieces of weapons or armour and a relic.', key: 'Guild key' },
  res: { name: 'Resource chest', what: 'Ore, gold, Rift Dust, sometimes a Rift Heart.', key: 'Guild key' },
};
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
/** v46: the chances live behind one small sign: it explains the chest on hover, on focus and on a tap. */
const infoHTML = () => `<span class="vh46-i"><button id="vh-info" type="button" aria-label="What is inside the Hero chest" aria-expanded="false" aria-controls="vh-tip">i</button>
  <span class="vh46-tip" id="vh-tip" role="group" aria-label="Inside the Hero chest"><b>Three answer, one stays</b><span>All of one rarity, out of 10,000 heroes and not one more. Your chances now:</span>
    <span class="vh46-list">${poolOdds().map(o => `<span style="--rc:${o.color}"><i></i>${o.name}<em>${pct(o.pct)}%</em></span>`).join('')}</span>
    <span>A Legendary is one of seven Legends, found only here. Any other hero can still be raised.</span><button class="vh46-more" id="vh-odds" type="button">All the rules</button></span></span>`;
export function vaultView() {
  const S = G.S, n = chestCounts().hero, free = S.hchest ?? 0;
  const dev = `${S.flags.freeKey ? '' : '<button class="btn sm" id="freekey">Take a free Guild key</button>'}${!S.betaChest && S.items.length ? '<button class="btn sm" id="claim">Claim beta chest</button>' : ''}`;
  const gk = S.bkeys ?? 0, price = heroKeys(), need = price - gk, by = payWith(), wait = waiting();
  return `<section class="vh16 vh27 vh28 vh47" aria-labelledby="vh16-t">
    <div class="rm47-scene"><div class="rm47-pic r-temple">${roomPicture('temple')}
      <div id="chestart" class="vh47-chest ${n ? 'ready' : 'empty'}"><button class="vh36-tap" id="vh-tap" aria-label="${n ? (wait ? 'Choose who stays' : 'Open the Hero chest') : `Locked: ${need} more Guild ${need === 1 ? 'key' : 'keys'} needed`}"></button></div></div>
      <canvas class="vh16-motes" aria-hidden="true"></canvas><span class="vh47-dusk" aria-hidden="true"></span></div>
    <h1 id="vh16-t" class="vh16-title">Temple of Keys</h1>
    <div class="vh16-ui"><button class="vh53-count" id="vh-count">${countLine()}</button>
      <div class="vh46-name"><b>Hero chest${n ? ` ×${n}` : ''}</b>${infoHTML()}</div>
      <p class="vh53-rule">${wait ? 'Those who answered still wait for you. One of them stays, the others go back to sleep.' : 'Three heroes answer. You take one in, the others go back to sleep.'}</p>
      ${n ? `<div class="vh16-open"><button class="btn primary big vh27-hero" id="open" data-kind="hero">${wait ? 'Choose who stays' : 'Open the Hero chest'}<small>${wait ? 'The key is already spent' : by === 'gift' ? `A gift, ${free} waiting` : by === 'bridge' ? `Uses a Bridge key, you have ${S.keys}` : `Uses ${price} of your ${gk} Guild keys${priceOf((S.called ?? 0) + 1) > price ? `, the next will ask ${priceOf((S.called ?? 0) + 1)}` : ''}`}</small></button></div>`
        : `<p class="vh16-why"><img src="/img/v44/r-key.webp?v=1" alt="" width="26" height="26">${need} more Guild ${need === 1 ? 'key opens' : 'keys open'} it.</p><div class="vh16-open"><button class="btn primary big" data-tab="rift">Earn keys in the Rift<small>You have ${gk} of ${price}</small></button></div>`}
      <div class="vh16-more">
        <button class="vh16-link" id="vh-keys">Get keys</button>
        ${S.keysBought >= KEY_LIMIT_PER_WALLET ? '' : '<button class="vh16-link" data-tab="market">Bridge keys</button>'}
        ${dev && /[?&]dev\b/.test(location.search) ? `<details class="vh16-dev"><summary class="vh16-link">Devnet test</summary><div class="vh16-devb">${dev}</div></details>` : ''}
      </div>
    </div>
  </section>`;
}
/** Every source of a Guild key, each with the button that takes the player to it. */
export function keySheet() {
  const gk = G.S.bkeys ?? 0, row = (a: string, b: string, tab: string, go: string) => `<li><span><b>${a}</b><small>${b}</small></span><button class="btn" type="button" data-tab="${tab}">${go}</button></li>`;
  sheet('keys', () => `${closeBtn()}<div class="sh16-body"><h2>Where keys come from</h2>
    <p class="sh16-line">The next Hero chest opens with ${heroKeys()} Guild keys or one Bridge key, a supply chest with one Guild key. You have ${gk} Guild ${gk === 1 ? 'key' : 'keys'} and ${G.S.keys} Bridge ${G.S.keys === 1 ? 'key' : 'keys'}.</p>
    <ul class="k38-list">${row('Guild level', 'One key every time the guild gains a level. Runs, forging and raids give the experience.', 'rift', 'Go on a run')}${row('Three duel wins', 'One key a day, for the third win.', 'duel', 'Go to duels')}${row('Daily tasks and gifts', 'All three tasks done, and day 7 of the gift road.', 'tasks', 'See the tasks')}${row('Deep run', 'Fifty rooms in one go, with keys on the way.', 'rift', 'Go to the Rift')}</ul></div>`, m => m.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => { b.onclick = () => { const t = b.dataset.tab!; m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (t === 'duel') { G.go('rift'); setTimeout(() => document.dispatchEvent(new CustomEvent('rf-open', { detail: 'duel' })), 260); } else if (t === 'tasks') { G.go('home'); setTimeout(() => document.dispatchEvent(new CustomEvent('rf-open', { detail: 'tasks' })), 260); } else G.go(t); }; }));
}
function oddsSheet() {
  const S = G.S;
  sheet('odds', () => `${closeBtn()}<div class="sh16-body"><h2>Odds</h2>
    <h3 class="sh28-h">Hero chest</h3>
    <p class="sh16-line">One Hero chest for everyone. First the rarity is drawn, then up to three sleeping heroes of that rarity answer and you take one in. The others go back to sleep and nobody loses them. There are 10,000 heroes and never more: ${HERO_POOL.map((n, i) => `${n.toLocaleString('en')} ${TIER[i]}`).join(', ')}. The chance of each rarity is what still sleeps of it.</p>
    <p class="sh16-line">A Legendary draw is always one of the seven Legends. They come from nowhere else, and each has a gift no other hero can learn. Every other hero can still be raised up to Legendary.</p>
    <div class="pool vh16-pool">${poolOdds().map(o => `<div class="prow" style="--rc:${o.color}"><b>${o.name}</b><span class="pbar"><i style="width:${o.left / o.of * 100}%"></i></span><small>${o.left.toLocaleString('en')} left</small><em>${pct(o.pct)}%</em></div>`).join('')}</div>
    <p class="sh16-line">Guild keys or one Bridge key open it. Your first three calls cost ${priceOf(0)} Guild keys each, the next three ${priceOf(3)}, the three after that ${priceOf(6)}, and every later one ${priceOf(9)}. This guild has made ${S.called ?? 0}, so the next one costs ${heroKeys()}. The first run brings one free. A key is spent only after someone has answered, and those who answered wait until you choose.</p>
    <h3 class="sh28-h">Supply chests</h3>
    <p class="sh16-line">They live in the Inventory and open with a Guild key.</p>
    <p class="sh16-line"><b>Gear chest:</b> two pieces of weapons or armour and a relic. Each piece is Common 60%, Rare 30%, Mythic 9% or Legendary 1%.</p>
    <p class="sh16-line"><b>Resource chest:</b> Normal 66%, Rich 24%, Hoard 8% or Treasury 2%. A richer chest holds more ore, gold and dust.</p>
    <h3 class="sh28-h">Keys</h3>
    <p class="sh16-from">${S.keysBought} of ${KEY_LIMIT_PER_WALLET} keys bought. At launch: about 1 SOL a key, ${TOTAL_KEYS.toLocaleString('en')} in total, draws by on-chain VRF. Chests and Guild keys are bound to you.</p>
    <details class="odds"><summary>Odds for each hero</summary>${G.oddsTable()}</details></div>`, () => {});
}

// Motes drift up through the light. One canvas, one loop for the life of the hall: a redraw of the Vault swaps in its
// new canvas and keeps the particles; the loop stops when the hall leaves the page; none with reduced motion.
// Sizes come from a ResizeObserver, so a frame never reads layout.
type Mote = { x: number; y: number; v: number; r: number; g: boolean; t: number; l: number };
const M = { cv: null as HTMLCanvasElement | null, ctx: null as CanvasRenderingContext2D | null, chest: null as HTMLElement | null, W: 0, H: 0, dpr: 1, raf: 0, ps: [] as Mote[], ro: null as ResizeObserver | null };
function stop() { cancelAnimationFrame(M.raf); M.raf = 0; M.ro?.disconnect(); M.ro = null; M.cv = M.ctx = M.chest = null; M.ps.length = 0; }
function motes(cv: HTMLCanvasElement, chest: HTMLElement | null) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { stop(); return; }
  if (M.cv === cv) return;
  const ctx = cv.getContext('2d'); if (!ctx) { stop(); return; }
  M.cv = cv; M.ctx = ctx; M.chest = chest;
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
    const hot = !!M.chest?.classList.contains('opening');
    while (ps.length < (hot ? 90 : 46)) ps.push({ x: W * (0.28 + Math.random() * 0.44), y: H * (0.55 + Math.random() * 0.4), v: (12 + Math.random() * 22) * dpr, r: (0.8 + Math.random() * 1.8) * dpr, g: Math.random() < 0.6, t: 0, l: 3 + Math.random() * 4 });
    c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]; p.t += dt; p.y -= p.v * dt * (hot ? 2.6 : 1); p.x += Math.sin(p.t * 1.3 + i) * 6 * dt * dpr;
      const a = Math.min(1, p.t) * Math.max(0, 1 - p.t / p.l);
      c.fillStyle = p.g ? `rgba(255,205,120,${0.75 * a})` : `rgba(175,130,255,${0.7 * a})`;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
      if (p.t >= p.l || p.y < 0) ps.splice(i, 1);
    }
  };
  M.raf = requestAnimationFrame(frame);
}

export function bindVault(app: HTMLElement) {
  const hall = app.querySelector<HTMLElement>('.vh16'); if (!hall) { if (M.raf) stop(); return; }
  const cv = hall.querySelector<HTMLCanvasElement>('.vh16-motes'); if (cv) motes(cv, hall.querySelector<HTMLElement>('#chestart'));
  // The chest itself is the biggest thing on the screen, so it answers a tap: it opens, or its lock rattles.
  hall.querySelector<HTMLElement>('#vh-tap')?.addEventListener('click', () => { const b = document.getElementById('open'); if (b) { b.click(); return; } sfx('thump');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) hall.querySelector<HTMLElement>('.vh16-ui .btn.big')?.animate([0, -5, 4, -3, 2, 0].map(x => ({ translate: `${x}px 0` })), { duration: 320 }); // the chest is part of the room: the button that says what is missing answers
    hall.querySelector<HTMLElement>('.vh16-why')?.animate([{ background: '#5a3a18' }, { background: '#141824e0' }], { duration: 900 }); });
  document.getElementById('vh-count')?.addEventListener('click', () => { sfx('tap'); recordSheet(); });
  document.getElementById('vh-keys')?.addEventListener('click', () => { sfx('tap'); keySheet(); });
  const info = document.getElementById('vh-info'), box = info?.parentElement;
  const show = (on: boolean) => { box?.classList.toggle('open', on); info?.setAttribute('aria-expanded', String(on)); };
  // One state for a mouse over it, a finger on it and the keyboard. A click with a mouse only keeps it: hovering opened it already.
  info?.addEventListener('click', e => { sfx('tap'); show((e as PointerEvent).pointerType === 'mouse' || !box!.classList.contains('open')); });
  box?.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(true); });
  box?.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !box.querySelector(':focus-visible')) show(false); });
  box?.addEventListener('focusin', () => { if (info!.matches(':focus-visible')) show(true); });
  box?.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget as Node) && !box.matches(':hover')) show(false); });
  box?.addEventListener('keydown', e => { if (e.key === 'Escape') { info!.focus(); show(false); } });
  hall.addEventListener('pointerdown', e => { if (box && !box.contains(e.target as Node)) show(false); });
  document.getElementById('vh-odds')?.addEventListener('click', () => { sfx('tap'); info?.focus(); show(false); oddsSheet(); });
}

// The count is read from the record while the Temple is open: only its line changes, never the page.
onWorld(() => { const b = document.getElementById('vh-count'); if (b) b.textContent = countLine(); });
