// v16 Vault: the treasure hall. A room of its own off to the side of the Town: the painted vault as the back wall,
// violet and gold light falling in shafts, motes in the air, and one chest on a stone pedestal in the middle.
// Opening the chest is the screen's one moment (main.ts openChest: it marks #chestart .opening, the hall answers
// with brighter shafts and a flaring pedestal, then the reveal). Odds, the pool and key rules sit behind one button.
import { G } from './ctx';
import { HERO_POOL, KEY_LIMIT_PER_WALLET, TIER, TIER_COLOR, TOTAL_KEYS } from './data';
import { sfx } from './sound';
import { closeBtn, limg, sheet } from './grid';

// v27b: three chests stand in the Temple, one picked at a time on the altar: Hero (heroes only, the rarest), Gear
// (weapons and armour) and Resources. The picked one is the big chest; its button says what opens it.
export type ChestKind = 'hero' | 'gear' | 'res';
let pick: ChestKind | null = null;
export const KIND_INFO: Record<ChestKind, { name: string; what: string; key: string }> = {
  hero: { name: 'Hero chest', what: 'Rare heroes and up, plus a Rift Heart. Earned by passing the testnet trial on floor 3.', key: 'Testnet trial, then a Bridge key' },
  gear: { name: 'Gear chest', what: 'Two pieces of weapons or armour.', key: 'Guild key' },
  res: { name: 'Resource chest', what: 'Ore, gold, Rift Dust, sometimes a Rift Heart.', key: 'Guild key' },
};
export function chestCounts() {
  const S = G.S, gear = Math.min(S.chests, S.gearCh ?? 0);
  return { hero: (S.hchest ?? 0) + (S.keys > 0 && S.pool.some(n => n > 0) ? S.keys : 0), gear, res: S.chests - gear } as Record<ChestKind, number>;
}
export function vaultView() {
  const S = G.S, bk = S.bkeys ?? 0, n = chestCounts();
  if (!pick || (!n[pick] && (n.hero || n.gear || n.res))) pick = n.hero ? 'hero' : n.gear >= n.res ? (n.gear ? 'gear' : 'res') : 'res';
  const k = pick, can = k === 'hero' ? n.hero > 0 : n[k] > 0 && bk > 0;
  const dev = `${S.flags.freeKey ? '' : '<button class="btn sm" id="freekey">Take a free Guild key</button>'}${!S.betaChest && S.items.length ? '<button class="btn sm" id="claim">Claim beta chest</button>' : ''}`;
  const tab = (c: ChestKind) => `<button class="vh27-k k-${c} ${c === k ? 'on' : ''}" data-ck="${c}" aria-pressed="${c === k}" aria-label="${KIND_INFO[c].name}: ${n[c]}"><img src="/img/v18/chest-closed.webp" alt="" decoding="async"><b>${KIND_INFO[c].name.replace(' chest', '')}</b><i>×${n[c]}</i></button>`;
  const why = k === 'hero' ? 'Pass the testnet trial: drive back the guardian of floor 3.' : !n[k] ? 'Guardians in the Rift drop these.' : 'You need a Guild key. They come from daily tasks, guild levels and deep runs.';
  return `<section class="vh16 vh27" aria-labelledby="vh16-t">
    <div class="vh16-hall" aria-hidden="true"><picture><source media="(min-aspect-ratio: 1/1)" srcset="/img/v20/temple-wide.webp"><img class="vh16-bg v20-temple" src="/img/v20/temple-tall.webp" alt="" decoding="async"></picture><span class="vh16-vig"></span>
      <span class="vh16-shafts"><i></i><i></i><i></i><i></i><i></i></span><canvas class="vh16-motes"></canvas><span class="vh16-floor"></span></div>
    <h1 id="vh16-t" class="vh16-title">Temple of Keys</h1>
    <div class="vh16-centre">
      <div id="chestart" class="chest-stage vh16-chest k-${k} ${n[k] ? '' : 'empty'}"><div class="plinth"></div><img class="chest-img chest-shut" src="/img/v18/chest-closed.webp" alt="${n[k] ? `A ${KIND_INFO[k].name.toLowerCase()} on the altar` : 'The altar is empty'}" decoding="async"><img class="chest-img chest-open" src="/img/v18/chest-open.webp" alt="" decoding="async"><div class="burst"></div></div>
    </div>
    <div class="vh16-ui">
      <div class="vh27-kinds" role="group" aria-label="Chests">${tab('hero')}${tab('gear')}${tab('res')}</div>
      <p class="vh27-what"><b>${KIND_INFO[k].name}</b> ${KIND_INFO[k].what}</p>
      ${can ? `<div class="vh16-open"><button class="btn primary big ${k === 'hero' ? 'vh27-hero' : ''}" id="open" data-kind="${k}">Open the ${KIND_INFO[k].name.toLowerCase()}<small>${k === 'hero' ? ((S.hchest ?? 0) > 0 ? `Testnet trial reward, ${S.hchest} waiting` : 'Uses a Bridge key') : `Uses a Guild key, ${bk} left`}</small></button></div>`
        : `<p class="vh16-why">${why}</p>`}
      <div class="vh16-more">
        <button class="vh16-link" id="vh-odds">Odds and keys</button>
        ${S.keysBought >= KEY_LIMIT_PER_WALLET ? '' : '<button class="vh16-link" data-tab="market">Buy a Bridge key</button>'}
        ${dev && /[?&]dev\b/.test(location.search) ? `<details class="vh16-dev"><summary class="vh16-link">Devnet test</summary><div class="vh16-devb">${dev}</div></details>` : ''}
      </div>
    </div>
  </section>`;
}
function oddsSheet() {
  const S = G.S, left = S.pool.reduce((a, b) => a + b, 0);
  sheet('odds', () => `${closeBtn()}<div class="sh16-body"><h2>Odds and keys</h2>
    <p class="sh16-line">Gear chest (Guild key): two pieces of weapons or armour, each Common 60%, Rare 30%, Mythic 9%, Legendary 1%.</p>
    <p class="sh16-line">Resource chest (Guild key): Normal 66%, Rich 24%, Hoard 8%, Treasury 2%. A richer chest holds more ore, gold and dust.</p>
    <p class="sh16-line">Hero chest: one for passing the testnet trial, then one with each bought Bridge key. Heroes only, Rare and up, drawn from the fixed pool below: the only source of Mythic and Legendary heroes.</p>
    <div class="pool vh16-pool">${HERO_POOL.map((n, i) => `<div class="prow" style="--rc:${TIER_COLOR[i]}"><b>${TIER[i]}</b><span class="pbar"><i style="width:${S.pool[i] / n * 100}%"></i></span><small>${S.pool[i].toLocaleString('en')} left</small><em>${left ? (S.pool[i] / left * 100).toFixed(2) : 0}%</em></div>`).join('')}</div>
    <p class="sh16-from">${S.keysBought} of ${KEY_LIMIT_PER_WALLET} keys bought. At launch: 1 SOL a key, ${TOTAL_KEYS.toLocaleString('en')} in total, draws by on-chain VRF. Chests and Guild keys are bound to you.</p>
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
  hall.querySelectorAll<HTMLButtonElement>('[data-ck]').forEach(b => b.onclick = () => { pick = b.dataset.ck as ChestKind; sfx('tap'); G.render(); document.querySelector<HTMLElement>(`[data-ck="${pick}"]`)?.focus({ preventScroll: true }); });
}
