// v53: the front door (owner of this file: blogger). One picture, one rule, one button; below it the ten thousand as lights,
// thirty of them gold. The lights are the real supply, one dot a hero, and rise once when they come into view.
import { muteBtn } from './soundset';
import { S } from './state';
import { HERO_POOL, TIER, TIER_COLOR } from './data';
import { placeOf } from './ledger';
import { bindLangs, langsHTML } from './langs103';

const num = (n: number) => n.toLocaleString('en'), ALL = HERO_POOL.reduce((a, b) => a + b, 0);
export const RULE = '10,000 heroes. Not one more, ever.';
/** What a returning player has, from the save; a new player reads what the rule means. */
function under(back: boolean) {
  const all = S.heroes.length, own = S.heroes.filter(h => placeOf(h)).length;
  if (back && own) return `Your base holds ${num(all)} ${all === 1 ? 'hero' : 'heroes'}, ${num(own)} of them numbered.`;
  return 'Fight in the Rift, open chests and gather your squad.';
}
export const titleHTML = (back: boolean) => `<section class="t-hero t53">
    <picture class="t-art"><source media="(max-aspect-ratio: 4/5)" srcset="/img/v53/title-tall.webp?v=1"><img src="/img/v53/title-wide.webp?v=1" alt="Three heroes in front of the crystal heart of the Rift" fetchpriority="high" decoding="async"></picture>
    ${muteBtn('snd104')}${langsHTML()}
    <div class="t-copy"><h1 class="t-word">Riftforge</h1><p class="t-rule"><span>10,000 heroes.</span><br><span>Not one more, ever.</span></p><p class="t-say">${under(back)}</p>
      <div class="t-cta"><button class="btn primary big" id="t-go">${back ? 'Continue' : 'Play free'}</button>${back ? '<button class="t-link" id="t-tale">Watch the story</button>' : '<button class="t-link" id="t-have">I already have a base</button>'}<a class="t-link t-more" href="#t-all">See the ten thousand</a></div></div>
  </section>
  <section class="t-all" id="t-all" aria-labelledby="t-ah" tabindex="-1"><div class="t-disc"><canvas role="img" aria-label="Ten thousand lights in five colours, one for each hero: ${HERO_POOL.map((n, i) => `${num(n)} ${TIER[i]}`).reverse().join(', ')}"></canvas></div>
    <div><h2 id="t-ah">Every light is a hero</h2><p>The night the capital fell, the Rift’s heart beat ten thousand times. Each beat kept one person as they were at that moment. No chest will ever hold another.</p>
      <ul>${HERO_POOL.map((n, i) => `<li style="--c:${TIER_COLOR[i]}"><b>${num(n)}</b> ${TIER[i]}</li>`).reverse().join('')}</ul><a class="btn t-day" href="/hero/day" target="_blank" rel="noopener">Find the hero of your birthday</a></div></section>`;

/** Lights on a sunflower's spiral, rarest at the heart: dot k is the k-th rarest of the ten thousand. */
export function bindTitle(t: HTMLElement) {
  bindLangs(t);
  const cv = t.querySelector<HTMLCanvasElement>('.t-disc canvas'), x = cv?.getContext('2d'); if (!cv || !x) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, cols = [...HERO_POOL.keys()].reverse().flatMap(i => Array<number>(HERO_POOL[i]).fill(i));
  let lit = still ? 1 : 0, raf = 0;
  const draw = () => {
    const W = cv.clientWidth, d = Math.min(3, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * d)) cv.width = cv.height = Math.round(W * d);
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, W); const R = W / 2 - 3, step = R / Math.sqrt(ALL), front = lit * 1.15;
    for (let i = 0; i < 5; i++) { // one path a colour: ten thousand dots in a few milliseconds
      const size = step * [0.5, 0.58, 0.68, 0.76, 0.8][i], from = cols.indexOf(i); x.fillStyle = TIER_COLOR[i]; x.beginPath();
      for (let k = from; k < from + HERO_POOL[i]; k++) { const r = Math.sqrt(k + 0.5) * step, s = size * Math.min(1, Math.max(0, (front - r / R) * 7)); if (!s) break; const q = k * 2.399963, X = W / 2 + Math.cos(q) * r, Y = W / 2 + Math.sin(q) * r; x.moveTo(X + s, Y); x.arc(X, Y, s, 0, 7); }
      x.fill();
    }
  };
  const rise = () => { cancelAnimationFrame(raf); const from = performance.now(), f = (now: number) => { if (!cv.isConnected) return; const p = Math.min(1, (now - from) / 1600); lit = 1 - (1 - p) ** 2.4; draw(); if (p < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const ro = new ResizeObserver(() => { if (lit === 1) draw(); }); ro.observe(cv);
  const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); if (still) draw(); else rise(); }, { root: t, threshold: 0.35 }); io.observe(cv);
}
