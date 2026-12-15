// v27 rarity reel: a slot-machine strip of rarity gems that spins and settles on a result drawn beforehand (the
// result is rolled in game code; the reel only shows it). Used by chest openings and hero stat upgrades.
// One moment per use: fast scroll with ticks, a long ease-out, a flash on the winning gem. Reduced motion: no scroll.
import { sfx } from './sound';
import './reel.css';

export interface ReelTier { name: string; color: string; w: number }
/** Upgrade qualities (owner, 2026-12-15): green normal, blue rare, purple mythic, gold legendary. k = bonus multiplier. */
export const QUALITY: (ReelTier & { k: number })[] = [
  { name: 'Normal', color: '#5fcf5a', w: 66, k: 1 },
  { name: 'Rare', color: '#3fa8ff', w: 24, k: 2 },
  { name: 'Mythic', color: '#a066ff', w: 8, k: 3 },
  { name: 'Legendary', color: '#ffc247', w: 2, k: 5 },
];
export function rollTier(tiers: ReelTier[], rnd = Math.random) {
  let x = rnd() * tiers.reduce((a, t) => a + t.w, 0);
  for (let i = 0; i < tiers.length; i++) { if (x < tiers[i].w) return i; x -= tiers[i].w; }
  return 0;
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const gem = (t: ReelTier) => `<span class="rl-gem" style="--gc:${t.color}"><i></i></span><b>${t.name}</b>`;

/** Builds the reel inside host and spins it to `result`. Resolves when it has settled. Tap skips to the end. */
export function spinReel(host: HTMLElement, tiers: ReelTier[], result: number, ms = 2300): Promise<void> {
  const N = 30, AT = 26, cells: number[] = [];
  // the strip shows the true spread of chances, with the rarer gems salted in so a near miss can be seen
  // honest strip: the real weights; a near miss (the next tier just past the stop) only about a third of the time
  const near = result < tiers.length - 1 && Math.random() < 0.35;
  for (let i = 0; i < N; i++) cells.push(i === AT ? result : i === AT + 1 && near ? result + 1 : rollTier(tiers));
  host.innerHTML = `<div class="rl" role="img" aria-label="Rolling: ${tiers[result].name}"><div class="rl-strip">${cells.map(c => `<span class="rl-cell" style="--gc:${tiers[c].color}">${gem(tiers[c])}</span>`).join('')}</div><span class="rl-mark" aria-hidden="true"></span></div>`;
  const rl = host.querySelector<HTMLElement>('.rl')!, strip = rl.querySelector<HTMLElement>('.rl-strip')!, win = strip.children[AT] as HTMLElement;
  return new Promise(res => {
    requestAnimationFrame(() => {
      const cw = (strip.children[0] as HTMLElement).offsetWidth, mid = rl.clientWidth / 2, end = AT * cw + cw / 2 - mid + (Math.random() - 0.5) * cw * 0.5;
      const settle = () => { strip.style.transform = `translateX(${-(AT * cw + cw / 2 - mid)}px)`; win.classList.add('win'); rl.classList.add('done'); rl.style.setProperty('--wc', tiers[result].color); res(); };
      if (reduced()) { settle(); return; }
      let t0 = 0, last = -1, done = false, raf = 0;
      const skip = () => { if (done) return; done = true; cancelAnimationFrame(raf); settle(); };
      rl.addEventListener('click', skip, { once: true });
      const ease = (x: number) => 1 - Math.pow(1 - x, 4);
      const frame = (now: number) => {
        if (done) return;
        t0 ||= now; const k = Math.min(1, (now - t0) / ms), x = end * ease(k);
        strip.style.transform = `translateX(${-x}px)`;
        const idx = Math.floor((x + mid) / cw); if (idx !== last) { last = idx; sfx('tick'); }
        if (k < 1) raf = requestAnimationFrame(frame);
        else { done = true; // the last half-cell eases back onto the gem, like a reel catching its stop
          strip.style.transition = 'transform .28s cubic-bezier(.3,1.6,.5,1)'; settle(); }
      };
      raf = requestAnimationFrame(frame);
    });
  });
}
