// v54 (owner): the choice of a power turns like the reels of a slot machine. Three windows stand in a row; pictures race through
// them and stop from left to right. A better power does not stop with the rest: its reel hangs, is struck again in the colour of
// the next rarity and runs on, once for Rare, twice for Mythic, three times for Legendary, which takes the whole screen.
// The result is drawn before the reels start, so the show never changes the odds. A tap ends the show, the next tap chooses.
import { POWERS54, RAR54, type Power } from './powers54';
import { FAMILY_NAME, POWER_ELEMENT } from './foes108';
import { sfx } from './sound';
import './picks54.css';

const COLS = 6, ROWS = Math.ceil(POWERS54.length / COLS);
/** The small picture of a power, out of the one sheet all reels share. */
const cell = (p: Power) => { const i = POWERS54.indexOf(p); return `background-position:${(i % COLS) * 100 / (COLS - 1)}% ${Math.floor(i / COLS) * 100 / (ROWS - 1)}%`; };
export const powerPic = (p: Power) => `<span class="hr-ic pk-ic" aria-hidden="true" style="${cell(p)}"></span>`;
const pips = (now: number, max: number) => max > 1 ? `<i class="pk-pips" aria-label="Level ${now + 1} of ${max}">${Array.from({ length: max }, (_, k) => `<s class="${k < now ? 'on' : k === now ? 'new' : ''}"></s>`).join('')}</i>` : '<i class="pk-pips"></i>';

/** One card. `now` is the level the player already has, `pair` the line for a pair that is complete. */
export const cardHTML = (p: Power, i: number, now: number, pair: string, cls = '', prey: string[] = []) => `<button class="hr-card pk r${p.r} ${cls}" data-i="${i}" data-id="${p.id}" style="--fc:${p.hue}">
  <span class="pk-win"><span class="pk-strip"></span><img class="pk-pic" src="/img/v54/pw/${p.id}.webp?v=2" alt="" decoding="async"><span class="pk-sheen"></span>${prey.length ? `<span class="pk-prey" role="img" aria-label="Strong against ${FAMILY_NAME[POWER_ELEMENT[p.id]]}">${prey.map(s => `<img src="${s}" alt="" width="30" height="30">`).join('')}</span>` : ''}</span><span class="pk-up" aria-hidden="true"></span>
  <span class="pk-say"><em>${RAR54[p.r].n}</em><b>${p.name}</b><span class="pk-line">${p.line(now + 1)}</span>${pair}${pips(now, p.max)}</span></button>`;

/** Load the reel sheet before the first level-up. */
export function warmPicks() { const i = new Image(); i.src = SHEET; void i.decode?.().catch(() => {}); }
const SHEET = '/img/v54/reel.webp?v=2';

// The ring of focus belongs to the keyboard: after a tap the heading takes the focus, so a Common card never outshines a Legendary.
let byKey = false; addEventListener('keydown', () => { byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
export function focusOffer(over: HTMLElement) { requestAnimationFrame(() => { const h = over.querySelector<HTMLElement>('h2'); if (h) h.tabIndex = -1; (byKey ? over.querySelector<HTMLElement>('.hr-card') : h)?.focus({ preventScroll: true }); }); }

const BASE = 460, GAP = 110, KICK = [0, 520, 640, 900], CELLS = [0, 9, 12, 16], ROLL = 240; // ROLL: ms a cell while a better reel waits for its strike
/** Turns the reels of a row of cards. Answers a handle: `done()` tells whether a tap may choose, `skip()` ends the show. */
export function spin(row: HTMLElement, powers: Power[], still: boolean, ready: () => void) {
  const cards = [...row.querySelectorAll<HTMLButtonElement>('.pk')]; let over = still, at = 0; const anims: Animation[] = [], timers: number[] = [];
  const gold = () => { const i = powers.findIndex(p => p.r === 3), c = cards[i]; if (!c) return; const w = c.querySelector<HTMLElement>('.pk-win')!; row.style.setProperty('--lx', `${c.offsetLeft + w.offsetLeft + w.offsetWidth / 2}px`); row.style.setProperty('--ly', `${c.offsetTop + w.offsetTop + w.offsetHeight / 2}px`); row.closest('.hr-over')?.classList.add('pk-gold'); };
  const settle = (c: HTMLElement) => { c.classList.remove('turning', 'k1', 'k2', 'k3'); c.classList.add('set'); c.querySelector('.pk-strip')!.replaceChildren(); };
  const finish = () => { if (over) return; over = true; at = performance.now(); timers.forEach(clearTimeout); anims.forEach(a => a.cancel()); cards.forEach(settle); row.classList.remove('spinning'); gold(); ready(); };
  if (still) { cards.forEach(settle); gold(); ready(); return { done: () => true, skip: finish }; }
  row.classList.add('spinning'); const wait = (ms: number, f: () => void) => { timers.push(window.setTimeout(f, ms)); };
  // Every reel comes to its first stop in turn. Then the better ones are struck again, the least rare first.
  const start = cards.map((_, i) => BASE + GAP * i), turn = powers.map((p, i) => ({ i, r: p.r })).filter(x => x.r).sort((a, b) => a.r - b.r || a.i - b.i);
  let t = start[start.length - 1] + 60; const from: number[] = []; for (const x of turn) { from[x.i] = t; for (let k = 1; k <= x.r; k++) t += KICK[k]; t += 120; }
  let last = 0;
  cards.forEach((c, i) => {
    const p = powers[i], strip = c.querySelector<HTMLElement>('.pk-strip')!, n0 = 9 + i * 2, idle = p.r ? Math.max(1, Math.round((from[i] - start[i]) / ROLL)) : 0, n = n0 + CELLS.slice(1, p.r + 1).reduce((a, b) => a + b, 0) + (p.r ? 1 + idle : 0);
    // What races past: any power, the finer ones more often towards the end, and the true one last.
    const seen: Power[] = []; for (let k = 0; k < n; k++) { let q: Power; do q = POWERS54[Math.floor(Math.random() * POWERS54.length)]; while (q === seen[k - 1] || (k === n - 1 && q === p)); seen.push(q); } seen.push(p);
    strip.innerHTML = seen.map(q => `<span style="${cell(q)}"></span>`).join(''); c.classList.add('turning'); c.setAttribute('aria-busy', 'true');
    const end = p.r ? from[i] + KICK.slice(1, p.r + 1).reduce((a, b) => a + b, 0) : start[i], y = (k: number) => `translate3d(0,${-k * 100}%,0)`, off = (ms: number) => Math.min(1, ms / end);
    const kf: Keyframe[] = [{ transform: y(0), offset: 0, easing: p.r ? 'cubic-bezier(.2,.55,.45,1)' : 'cubic-bezier(.2,.6,.3,1)' }];
    if (!p.r) kf.push({ transform: y(n + 0.09), offset: 0.88, easing: 'ease-in-out' }, { transform: y(n), offset: 1 });
    else {
      let k = n0 + idle, ms = from[i]; kf.push({ transform: y(n0 + 0.35), offset: off(start[i]), easing: 'linear' }, { transform: y(k + 0.35), offset: off(ms), easing: 'cubic-bezier(.3,.05,.35,1)' });
      for (let q = 1; q <= p.r; q++) { ms += KICK[q]; k += CELLS[q]; const fin = q === p.r;
        if (fin) kf.push({ transform: y(n + 0.09), offset: off(ms - 90), easing: 'ease-in-out' }, { transform: y(n), offset: 1 }); else kf.push({ transform: y(k + 0.6), offset: off(ms), easing: 'cubic-bezier(.3,.05,.35,1)' });
        const at0 = ms - KICK[q]; wait(at0, () => { c.classList.remove('k1', 'k2', 'k3'); void c.offsetWidth; c.classList.add(`k${q}`); c.querySelector('.pk-up')!.textContent = RAR54[q].n; if (q === 3) gold(); sfx(q === 3 ? 'legend' : q === 2 ? 'epic' : 'good'); }); }
    }
    anims.push(strip.animate(kf, { duration: end, fill: 'forwards' }));
    wait(end, () => { settle(c); c.classList.add('hit'); c.removeAttribute('aria-busy'); sfx(p.r === 3 ? 'land' : p.r ? 'item' : 'dial'); if (++last === cards.length) finish(); });
  });
  for (let k = 0; k < Math.floor(start[start.length - 1] / 85); k++) wait(k * 85, () => sfx('reel'));
  return { done: () => over && performance.now() - at > 180, skip: () => { cards.forEach(c => c.removeAttribute('aria-busy')); finish(); } };
}
/** The chosen card rises, the others go; then the run carries on. */
export function chosen(b: HTMLElement, still: boolean, then: () => void) {
  if (still) { then(); return; } b.classList.add('taken'); b.parentElement!.classList.add('gone'); sfx('equip'); setTimeout(then, 240);
}
