// v16 Vault: the treasure hall. A room of its own off to the side of the Town: the painted vault as the back wall,
// violet and gold light falling in shafts, motes in the air, and one chest on a stone pedestal in the middle.
// Opening the chest is the screen's one moment (main.ts openChest: it marks #chestart .opening, the hall answers
// with brighter shafts and a flaring pedestal, then the reveal). Odds, the pool and key rules sit behind one button.
import { G } from './ctx';
import { HERO_POOL, KEY_LIMIT_PER_WALLET, TIER, TIER_COLOR, TOTAL_KEYS } from './data';
import { sfx } from './sound';
import { closeBtn, limg, sheet } from './grid';

// v28 (owner 2026-12-15): the Temple holds one chest, the same for everyone: the Hero chest. It draws a hero of any
// tier (Common, Uncommon, Rare, Mythic, Legendary) by what is left in the fixed public pool of 10,000, so the odds are
// the pool itself and they are shown. Gear and Resource chests are a different thing (supply chests) and live in the
// Inventory (inventory.ts supplyHTML), opened with Guild keys.
export type ChestKind = 'hero' | 'gear' | 'res';
export const KIND_INFO: Record<ChestKind, { name: string; what: string; key: string }> = {
  hero: { name: 'Hero chest', what: 'One hero from the public pool of 10,000. Any tier can come out; the odds are what is left in the pool.', key: 'Testnet trial, then a Bridge key' },
  gear: { name: 'Gear chest', what: 'Two pieces of weapons or armour and a relic.', key: 'Guild key' },
  res: { name: 'Resource chest', what: 'Ore, gold, Rift Dust, sometimes a Rift Heart.', key: 'Guild key' },
};
export function chestCounts() {
  const S = G.S, gear = Math.min(S.chests, S.gearCh ?? 0);
  return { hero: (S.hchest ?? 0) + (S.keys > 0 && S.pool.some(n => n > 0) ? S.keys : 0), gear, res: S.chests - gear } as Record<ChestKind, number>;
}
/** The pool's live odds, one line per tier, for the Temple and the odds sheet. */
export function poolOdds() {
  const S = G.S, left = S.pool.reduce((a, b) => a + b, 0);
  return HERO_POOL.map((n, i) => ({ i, name: TIER[i], color: TIER_COLOR[i], left: S.pool[i], of: n, pct: left ? S.pool[i] / left * 100 : 0 }));
}
const pct = (x: number) => x >= 10 ? x.toFixed(0) : x >= 0.1 ? x.toFixed(1) : x.toFixed(2);
export function vaultView() {
  const S = G.S, n = chestCounts().hero, free = S.hchest ?? 0;
  const dev = `${S.flags.freeKey ? '' : '<button class="btn sm" id="freekey">Take a free Guild key</button>'}${!S.betaChest && S.items.length ? '<button class="btn sm" id="claim">Claim beta chest</button>' : ''}`;
  const why = S.flags.tnPass ? 'A Bridge key opens the next Hero chest.' : 'Pass the testnet trial: drive back the guardian of floor 3.';
  const odds = poolOdds().map(o => `<li style="--rc:${o.color}"><b>${o.name}</b><em>${pct(o.pct)}%</em></li>`).join('');
  return `<section class="vh16 vh27 vh28" aria-labelledby="vh16-t">
    <div class="vh16-hall" aria-hidden="true"><picture><source media="(min-aspect-ratio: 1/1)" srcset="/img/v20/temple-wide.webp"><img class="vh16-bg v20-temple" src="/img/v20/temple-tall.webp" alt="" decoding="async"></picture><span class="vh16-vig"></span>
      <span class="vh16-shafts"><i></i><i></i><i></i><i></i><i></i></span><canvas class="vh16-motes"></canvas><span class="vh16-floor"></span></div>
    <h1 id="vh16-t" class="vh16-title">Temple of Keys</h1>
    <div class="vh16-centre">
      <div id="chestart" class="chest-stage vh16-chest k-hero ${n ? '' : 'empty'}"><div class="plinth"></div><img class="chest-img chest-shut" src="/img/v35/chest-hero.webp?v=2" alt="${n ? 'The Hero chest on the altar' : 'The altar is empty'}" decoding="async"><img class="chest-img chest-open" src="/img/v35/chest-hero-open.webp?v=2" alt="" decoding="async"><div class="burst"></div></div>
    </div>
    <div class="vh16-ui">
      <div class="vh28-card"><p class="vh27-what"><b>Hero chest${n ? ` ×${n}` : ''}</b><small>Odds from the pool of 10,000</small></p>
      <ul class="vh28-odds" aria-label="Odds of the next Hero chest">${odds}</ul></div>
      ${n ? `<div class="vh16-open"><button class="btn primary big vh27-hero" id="open" data-kind="hero">Open the Hero chest<small>${free ? `Testnet trial reward, ${free} waiting` : 'Uses a Bridge key'}</small></button></div>`
        : S.flags.tnPass && S.keysBought < KEY_LIMIT_PER_WALLET ? '<div class="vh16-open"><button class="btn big vh28-buy" data-tab="market">Buy a Bridge key<small>It opens the next Hero chest</small></button></div>' : `<p class="vh16-why">${why}</p>`}
      <div class="vh16-more">
        <button class="vh16-link" id="vh-odds">Pool and rules</button>
        ${S.keysBought >= KEY_LIMIT_PER_WALLET ? '' : n ? '<button class="vh16-link" data-tab="market">Buy a Bridge key</button>' : ''}
        ${dev && /[?&]dev\b/.test(location.search) ? `<details class="vh16-dev"><summary class="vh16-link">Devnet test</summary><div class="vh16-devb">${dev}</div></details>` : ''}
      </div>
    </div>
  </section>`;
}
function oddsSheet() {
  const S = G.S;
  sheet('odds', () => `${closeBtn()}<div class="sh16-body"><h2>Pool and rules</h2>
    <h3 class="sh28-h">Hero chest</h3>
    <p class="sh16-line">One Hero chest for everyone. It holds one hero, drawn from a fixed public pool of 10,000 that is never refilled: ${HERO_POOL.map((n, i) => `${n.toLocaleString('en')} ${TIER[i]}`).join(', ')}. The chance of each tier is what is left of it in the pool.</p>
    <div class="pool vh16-pool">${poolOdds().map(o => `<div class="prow" style="--rc:${o.color}"><b>${o.name}</b><span class="pbar"><i style="width:${o.left / o.of * 100}%"></i></span><small>${o.left.toLocaleString('en')} left</small><em>${pct(o.pct)}%</em></div>`).join('')}</div>
    <p class="sh16-line">The first Hero chest is the reward for passing the testnet trial (the guardian of floor 3). After that a Bridge key opens one. A hero from a Hero chest cannot be traded for 30 days.</p>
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
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(e.contentRect.width * dpr), H = Math.round(e.contentRect.height * dpr);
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
  document.getElementById('vh-odds')?.addEventListener('click', () => { sfx('tap'); oddsSheet(); });
}
