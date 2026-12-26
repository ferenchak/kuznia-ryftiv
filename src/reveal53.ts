// v53, v57: the hero from the chest walks out of the light, and the number is struck into them. The clip moment of the game.
// It happens in the Temple, on the floor before the altar, with the photographed figure at full size. The rule is in calling.ts,
// this is the show. Everything here can be hurried by a tap.
import { G, type CHero } from './ctx';
import type { Hero } from './state';
import { CLASSES, HERO_KIN, POWERS, shortName, TIER, TIER_COLOR } from './data';
import { SUPPLY } from '../shared/places.mjs';
import { castHTML, isFirst, lookCss, paintCasts, warmCast } from './cast';
import { blankSeal, sealSheet, sealSVG, strokes } from './seal';
import { esc } from './grid';
import { fullName, personOf } from './people';
import { answerOf } from './ties';
import { savePlate } from './plate53';
import { sfx } from './sound';
import { crisp } from './crisp';

const num = (n: number) => n.toLocaleString('en'), still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not allowed here */ } };
const trade = (h: Hero) => { const k = h.hid && HERO_KIN[h.hid], c = CLASSES[h.cls].name.toLowerCase(); return k ? `${k} ${c}` : CLASSES[h.cls].name; };
const who = (h: Hero) => { const p = h.born ? personOf(h.born.t, h.born.n) : null; const first = shortName(h.name); return { p, first, full: fullName(h) }; };

/** What a hero brings on the first day: the superpower, which is the one thing that tells them apart in a run. */
const brings = (h: Hero) => { const sp = POWERS[h.hid ?? '']; return sp ? `<b>${esc(sp.name)}:</b> ${esc(sp.text)}` : `${esc(trade(h))}, power ${G.heroPower(h as CHero)}`; };

interface Hall { m: HTMLElement; fig: HTMLButtonElement; wait(ms: number): Promise<void>; panel: HTMLElement }
let hall: Hall | null = null;
function open(h: Hero): Hall {
  endReveal();
  const m = G.modal(`<div class="r53" role="document" style="--sh:${(h.born?.t ?? 0) >= 3 ? TIER_COLOR[h.born!.t] : '#ffd98a'}"><div class="r53-room" aria-hidden="true"><picture><source media="(min-aspect-ratio: 1/1)" srcset="/img/v47/altar-wide.webp?v=1"><img src="/img/v47/altar-tall.webp?v=1" alt="" decoding="sync"></picture><span class="r53-shaft"></span><i class="gd91" style="background-image:url(/img/v91/bg-${h.rarity}.webp)"></i></div>
    <div class="r53-floor"><button class="r53-fig front" disabled style="--li:${lookCss(h).light}" aria-label="${esc(fullName(h))}, ${h.born ? `number ${num(h.born.n)} of ${num(SUPPLY[h.born.t])} ${TIER[h.born.t]}` : TIER[h.rarity]}, ${esc(trade(h))}">${castHTML(h, 'big')}</button></div>
    <canvas class="r53-fx" aria-hidden="true"></canvas><section class="r53-panel" aria-live="polite"></section></div>`);
  m.classList.add('m-r53'); G.bindArt(m); paintCasts(m);
  const skips = new Set<() => void>(), wait = (ms: number) => new Promise<void>(ok => { const end = () => { clearTimeout(t); skips.delete(end); ok(); }, t = setTimeout(end, still() ? 0 : ms); skips.add(end); });
  m.addEventListener('pointerdown', e => { if (!(e.target as HTMLElement).closest('.r53-panel')) [...skips].forEach(f => f()); });
  return hall = { m, fig: m.querySelector<HTMLButtonElement>('.r53-fig')!, wait, panel: m.querySelector<HTMLElement>('.r53-panel')! };
}
/** Closes the hall, if it is open. */
export function endReveal() { if (!hall) return; const { m } = hall; hall = null; G.closeModal(m); }
const numberLine = (h: Hero) => h.born ? `<button class="r53-num" data-seal aria-label="Number ${num(h.born.n)} of ${num(SUPPLY[h.born.t])} ${TIER[h.born.t]}. How to read the seal">${sealSVG(h.born.t, h.born.n, 56)}<span><b>${num(h.born.n)}</b><small>of ${num(SUPPLY[h.born.t])} <i style="color:color-mix(in srgb, ${TIER_COLOR[h.born.t]} 65%, #fff)">${TIER[h.born.t]}</i></small></span></button>` : `<p class="r53-num">${blankSeal(56)}<span><small>No number</small></span></p>`;

/** The hero comes out of the chest's light, then the number is struck in. `lit`: this hall covers the screen now. Resolves when the player goes on. */
export async function strikeSeal(h: Hero, lit = () => {}): Promise<void> {
  await Promise.race([warmCast(h), new Promise(r => setTimeout(r, 2500))]);
  const H = open(h), { fig } = H, img = fig.querySelector('img')!, w = who(h), b = h.born; H.panel.inert = true; setTimeout(lit, still() ? 0 : 240);
  const words = () => { const a = answerOf(h), first = b && isFirst(b.t, b.n), n = Math.max(1, Math.floor(SUPPLY[b?.t ?? 0] / 100));
    H.panel.innerHTML = `<h2>${esc(w.full)}</h2>${numberLine(h)}${a.say ? `<blockquote class="r53-say">\u201c${esc(a.say)}\u201d</blockquote>` : ''}<p class="r53-line two">${brings(h)}</p>${first ? `<p class="r53-line own">${n === 1 ? 'The first of all Legendary heroes' : `One of the first ${n}`}, cast in black steel.</p>` : ''}
      <div class="r53-act"><button class="btn primary big" data-focus data-on>Welcome ${esc(w.first)}</button><button class="btn ghost" data-plate>Show this hero</button></div>`;
    if (b) H.panel.querySelector<HTMLButtonElement>('[data-seal]')!.onclick = () => { sfx('tap'); sealSheet(b.t, b.n); };
    H.panel.querySelector<HTMLButtonElement>('[data-plate]')!.onclick = () => { sfx('tap'); void savePlate(h as CHero, H.m); }; };
  words();
  if (b && !still()) {
    const slot = H.panel.querySelector<SVGElement>('.r53-num svg')!, room = H.m.querySelector<HTMLElement>('.r53')!;
    H.panel.classList.add('hid'); sfx('gate');
    img.animate([{ opacity: 0, filter: 'brightness(7) saturate(.2) blur(7px)', transform: 'translateY(-3%) scale(.94)' }, { opacity: 1, filter: 'brightness(4) saturate(.5) blur(2px)', offset: 0.35 }, {}], { duration: 1100, delay: 220, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); setTimeout(() => sfx('reveal'), 300);
    await H.wait(1750); if (hall !== H) return; H.m.classList.add('strike'); await H.wait(620); if (hall !== H) return;
    // the sign is written in the air before the hero's heart, line by line
    const box = room.getBoundingClientRect(), r = fig.getBoundingClientRect(), size = Math.min(box.width * 0.6, box.height * 0.33, 300), cx = r.left - box.left + r.width / 2, cy = r.top - box.top + r.height * 0.4;
    const air = document.createElement('div'); air.className = 'r53-sign'; air.style.cssText = `left:${cx - size / 2}px;top:${cy - size / 2}px;width:${size}px;height:${size}px`;
    air.innerHTML = `<svg viewBox="4 2 40 40"><circle cx="24" cy="22" r="18.6" pathLength="1"/>${strokes(b.n).map(([a, c, d, e]) => `<path d="M${a} ${c}L${d} ${e}" pathLength="1"/>`).join('')}</svg>`; room.append(air); sfx('dial');
    const lines = [...air.querySelectorAll<SVGElement>('circle, path')], T = 780 / lines.length;
    lines.forEach((l, i) => l.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: i ? 190 : 620, delay: i ? 120 + i * T : 0, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' }));
    H.m.classList.add('dusk'); await H.wait(1120); if (hall !== H) return;
    // drawn back, then down like a hammer; everything holds still for a breath; then the light goes through the hero
    const blow = air.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.42)', offset: 0.62, easing: 'cubic-bezier(.8,0,1,1)' }, { transform: 'scale(.92)' }], { duration: 330, fill: 'forwards', easing: 'cubic-bezier(.2,0,.4,1)' }); await Promise.race([blow.finished.catch(() => {}), H.wait(340)]); if (hall !== H) return;
    sfx('hitGood'); sfx('thump'); buzz([50, 40, 90]); H.m.classList.remove('dusk'); H.m.classList.add('lit'); air.classList.add('hot');
    const wave = document.createElement('span'); wave.className = 'r53-wave'; wave.append(img.cloneNode() as HTMLElement); fig.append(wave);
    await H.wait(70); if (hall !== H) return; room.animate([0, -7, 5, -3, 1, 0].map(y => ({ transform: `translateY(${y}px)` })), { duration: 260 }); sparks(H.m.querySelector('canvas')!, cx, cy, size, lookCss(h).light);
    sfx(b.t >= 3 ? 'legend' : 'epic'); await H.wait(760); if (hall !== H) return; wave.remove();
    // the sign cools and settles beside the name
    H.panel.classList.remove('hid'); H.m.classList.add('done'); const s = slot.getBoundingClientRect(), a = air.getBoundingClientRect(); slot.style.opacity = '0';
    const land = air.animate([{ transform: 'scale(.92)' }, { transform: `translate(${s.left + s.width / 2 - a.left - a.width / 2}px, ${s.top + s.height / 2 - a.top - a.height / 2}px) scale(${s.width / size * 1.1})` }], { duration: 460, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
    [...H.panel.children].forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 120 + i * 110, fill: 'backwards' })); await Promise.race([land.finished.catch(() => {}), H.wait(470)]); if (hall !== H) return; slot.style.opacity = ''; air.remove(); sfx('land');
  } else { H.m.classList.add('strike', 'done'); sfx('epic'); }
  H.panel.inert = false; const on = H.panel.querySelector<HTMLButtonElement>('[data-on]')!; on.focus({ preventScroll: true });
  await new Promise<void>(ok => { const go = () => { H.m.removeEventListener('keydown', key); sfx('tap'); if (hall === H) endReveal(); ok(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.modal.m16:not(.closing)')) go(); }; on.onclick = go; H.m.addEventListener('keydown', key); });
}

/** One burst of hot metal from the sign: streaks that fly, fall and bounce once on the floor. Runs a second and a half. */
function sparks(cv: HTMLCanvasElement, cx: number, cy: number, size: number, light: string) {
  const c = cv.getContext('2d'), b = cv.getBoundingClientRect(), k = crisp(2); if (!c) return; cv.width = b.width * k; cv.height = b.height * k;
  const ps = Array.from({ length: 130 }, (_, i) => { const a = Math.random() * 6.283, v = (0.35 + Math.random() ** 2) * size * 4.6; return { x: cx + Math.cos(a) * size * 0.32, y: cy + Math.sin(a) * size * 0.32, vx: Math.cos(a) * v, vy: Math.sin(a) * v - size * 0.7, l: 0.45 + Math.random() * 0.95, w: 1 + Math.random() * 2, c: i % 5 ? (i % 2 ? '#ffd27a' : '#ff9a3c') : light }; });
  const floor = b.height * 0.76; let last = performance.now(), T = 0;
  const f = (n: number) => { const dt = Math.min(0.04, (n - last) / 1000); last = n; T += dt; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, b.width, b.height); if (T > 1.45 || !cv.isConnected) return; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const p of ps) { if (T > p.l) continue; p.vy += size * 7 * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > floor && p.vy > 0) { p.y = floor; p.vy *= -0.35; } c.globalAlpha = 1 - T / p.l; c.strokeStyle = p.c; c.lineWidth = p.w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); }
    c.globalAlpha = 1; requestAnimationFrame(f); }; requestAnimationFrame(f);
}
