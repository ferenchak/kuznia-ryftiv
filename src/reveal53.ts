// v53: three answer the chest, one stays; then the number is struck into the hero. The clip moment of the game.
// Both happen in the Temple, on the floor before the altar, with the photographed figures at full size: the one you look
// at stands in front, the others wait behind and step forward when touched. The rule is in calling.ts, this is the show.
// showThree() leaves the hall open after a choice, so the record can answer behind it, and strikeSeal() goes on in the same
// hall. If the choice cannot be recorded, call endReveal(). Everything here can be hurried by a tap.
import { G, type CHero } from './ctx';
import type { Hero } from './state';
import { CLASSES, HERO_KIN, POWERS, shortName, TIER, TIER_COLOR } from './data';
import { SUPPLY } from '../shared/places.mjs';
import { castHTML, isFirst, lookCss, paintCasts, warmCast } from './cast';
import { blankSeal, sealSheet, sealSVG, strokes } from './seal';
import { esc } from './grid';
import { fullName, lifeOf, personOf } from './people';
import { answerOf } from './ties';
import { momentOf } from './night';
import { savePlate } from './plate53';
import { sfx } from './sound';
import { crisp } from './crisp';

const num = (n: number) => n.toLocaleString('en'), still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not allowed here */ } };
const trade = (h: Hero) => { const k = h.hid && HERO_KIN[h.hid], c = CLASSES[h.cls].name.toLowerCase(); return k ? `${k} ${c}` : CLASSES[h.cls].name; };
const who = (h: Hero) => { const p = h.born ? personOf(h.born.t, h.born.n) : null; const first = shortName(h.name); return { p, first, full: fullName(h) }; };

/** What a hero brings on the first day: trade, power and the superpower they start with. */
const brings = (h: Hero) => { const sp = POWERS[h.hid ?? '']; return `${esc(trade(h))}, power ${G.heroPower(h as CHero)} at level 1.${sp ? ` <b>${esc(sp.name)}:</b> ${esc(sp.text)}` : ''}`; };
/** What is this hero's alone: a tie to the guild, or the mark that night left. */
const alone = (h: Hero, tie: string) => { const p = h.born ? personOf(h.born.t, h.born.n) : null; return tie || (p ? lifeOf({ ...p, home: '', vow: '' }) : ''); };

interface Hall { m: HTMLElement; heroes: Hero[]; at: number; wait(ms: number): Promise<void>; panel: HTMLElement; fail: number }
let hall: Hall | null = null;
function open(heroes: Hero[]): Hall {
  endReveal();
  const m = G.modal(`<div class="r53" role="document" style="--sh:${(heroes[0].born?.t ?? 0) >= 3 ? TIER_COLOR[heroes[0].born!.t] : '#ffd98a'}"><div class="r53-room" aria-hidden="true"><picture><source media="(min-aspect-ratio: 1/1)" srcset="/img/v47/altar-wide.webp?v=1"><img src="/img/v47/altar-tall.webp?v=1" alt="" decoding="sync"></picture><span class="r53-shaft"></span></div>
    <div class="r53-floor" role="group" aria-label="Who answered">${heroes.map((h, i) => { const c = lookCss(h); return `<button class="r53-fig" data-i="${i}" style="--li:${c.light}">${castHTML(h, 'big')}</button>`; }).join('')}</div>
    ${heroes.length > 1 ? '<button class="r53-tag l" tabindex="-1" aria-hidden="true"></button><button class="r53-tag r" tabindex="-1" aria-hidden="true"></button>' : ''}<canvas class="r53-fx" aria-hidden="true"></canvas><section class="r53-panel" aria-live="polite"></section></div>`);
  m.classList.add('m-r53'); G.bindArt(m); paintCasts(m);
  const skips = new Set<() => void>(), wait = (ms: number) => new Promise<void>(ok => { const end = () => { clearTimeout(t); skips.delete(end); ok(); }, t = setTimeout(end, still() ? 0 : ms); skips.add(end); });
  m.addEventListener('pointerdown', e => { if (!(e.target as HTMLElement).closest('.r53-panel, .r53-fig:not([disabled])')) [...skips].forEach(f => f()); });
  return hall = { m, heroes, at: 0, wait, panel: m.querySelector<HTMLElement>('.r53-panel')!, fail: 0 };
}
/** Closes the hall, if it is open. */
export function endReveal() { if (!hall) return; const { m, fail } = hall; clearTimeout(fail); hall = null; G.closeModal(m); }
const figs = (H: Hall) => [...H.m.querySelectorAll<HTMLButtonElement>('.r53-fig')];
/** The one looked at stands in front; the rest to the left and right, in their own order. */
function stand(H: Hall) { const others = H.heroes.map((_, i) => i).filter(i => i !== H.at); figs(H).forEach((b, i) => { const o = others.indexOf(i), k = o < 0 ? 'front' : others.length === 1 ? (H.at ? 'left' : 'right') : o ? 'right' : 'left';
  b.classList.remove('front', 'left', 'right'); b.classList.add(k); b.setAttribute('aria-pressed', String(k === 'front')); const h = H.heroes[i]; b.setAttribute('aria-label', `${who(h).full}, ${h.born ? `number ${num(h.born.n)} of ${num(SUPPLY[h.born.t])} ${TIER[h.born.t]}` : TIER[h.rarity]}, ${trade(h)}`);
    const tag = k === 'front' ? null : H.m.querySelector<HTMLButtonElement>(`.r53-tag.${k[0]}`); if (tag) { tag.innerHTML = `<b>${esc(who(h).first)}</b><span>${esc(trade(h))}</span>${h.born ? num(h.born.n) : ''}`; tag.dataset.i = String(i); tag.classList.add('on'); } });
  H.m.querySelectorAll('.r53-tag').forEach(t => { if (H.heroes.length === 2 && t.classList.contains(H.at ? 'r' : 'l')) t.classList.remove('on'); }); }

const numberLine = (h: Hero) => h.born ? `<button class="r53-num" data-seal aria-label="Number ${num(h.born.n)} of ${num(SUPPLY[h.born.t])} ${TIER[h.born.t]}. How to read the seal">${sealSVG(h.born.t, h.born.n, 56)}<span><b>${num(h.born.n)}</b><small>of ${num(SUPPLY[h.born.t])} <i style="color:${TIER_COLOR[h.born.t]}">${TIER[h.born.t]}</i></small></span></button>` : `<p class="r53-num">${blankSeal(56)}<span><small>No number</small></span></p>`;

/** Shows the heroes who answered and resolves with the index of the one taken in, or -1 for "Decide later". */
export async function showThree(heroes: Hero[]): Promise<number> {
  if (!heroes.length) return -1;
  // all three are painted before the light comes up, so nobody changes colour in front of the player
  await Promise.race([Promise.all(heroes.map(h => warmCast(h))), new Promise(r => setTimeout(r, 3000))]);
  const H = open(heroes); H.at = heroes.length === 3 ? 1 : 0; stand(H);
  const text = () => { const h = H.heroes[H.at], w = who(h), a = answerOf(h);
    H.panel.innerHTML = `<h2>${esc(w.full)}</h2>${numberLine(h)}${a.say ? `<blockquote class="r53-say">\u201c${esc(a.say)}\u201d</blockquote>` : ''}<p class="r53-line two">${brings(h)}</p><p class="r53-line own">${esc(alone(h, a.tie))}</p>
      <div class="r53-act"><button class="btn primary big" data-take data-focus>Take ${esc(w.first)} in</button><button class="btn ghost" data-later>Decide later</button></div>
      <p class="r53-rest">${heroes.length > 1 ? `The other ${heroes.length === 2 ? 'one goes' : 'two go'} back to sleep among the ten thousand.` : 'Nobody else of this rarity is left asleep.'}</p>`;
    if (h.born) H.panel.querySelector<HTMLButtonElement>('[data-seal]')!.onclick = () => { sfx('tap'); sealSheet(h.born!.t, h.born!.n); }; };
  text();
  return new Promise(done => {
    let over = false; const take = (i: number) => { if (over) return; over = true; H.m.removeEventListener('keydown', key);
      if (i < 0) { sfx('tap'); endReveal(); done(-1); return; }
      sfx('go'); buzz(20); H.m.classList.add('chosen'); H.panel.inert = true; figs(H).forEach((b, k) => { b.disabled = true; if (k !== i) sleep(b); });
      H.fail = window.setTimeout(() => { if (hall === H) endReveal(); }, 30000); done(i); };
    const bind = () => { H.panel.querySelector<HTMLButtonElement>('[data-take]')!.onclick = () => take(H.at); H.panel.querySelector<HTMLButtonElement>('[data-later]')!.onclick = () => take(-1); };
    const look = (i: number, focus = false) => { if (over || i === H.at || !H.heroes[i]) return; H.at = i; sfx('tap'); stand(H); text(); bind(); if (!still()) H.panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); if (focus) figs(H)[i].focus({ preventScroll: true }); };
    const step = (d: number, f = false) => look((H.at + d + H.heroes.length) % H.heroes.length, f);
    const key = (e: KeyboardEvent) => { if (document.querySelector('.modal.m16:not(.closing)')) return; if (e.key === 'Escape') take(-1); else if (e.key === 'ArrowLeft') step(-1, true); else if (e.key === 'ArrowRight') step(1, true); };
    H.m.addEventListener('keydown', key); bind(); figs(H).forEach((b, i) => b.onclick = () => look(i)); H.m.querySelectorAll<HTMLButtonElement>('.r53-tag').forEach(t => t.onclick = () => look(Number(t.dataset.i)));
    const fl = H.m.querySelector<HTMLElement>('.r53-floor')!; let x0 = NaN; fl.addEventListener('pointerdown', e => { x0 = e.clientX; }); fl.addEventListener('pointerup', e => { const d = e.clientX - x0; if (Math.abs(d) > 46) step(d < 0 ? 1 : -1); x0 = NaN; });
    if (still()) return;
    // they come out of the light one after another, the one in front last
    H.m.classList.add('arrive'); sfx('gate'); const order = [...figs(H)].sort((a, b) => +a.classList.contains('front') - +b.classList.contains('front'));
    order.forEach((b, i) => { b.querySelector('img')!.animate([{ opacity: 0, filter: 'brightness(7) saturate(.2) blur(7px)', transform: 'translateY(-3%) scale(.94)' }, { opacity: 1, filter: 'brightness(4) saturate(.5) blur(2px)', offset: 0.35 }, {}], { duration: 900, delay: 200 + i * 300, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); setTimeout(() => sfx(i === order.length - 1 ? 'reveal' : 'item'), 260 + i * 300); });
    H.panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 200 + order.length * 300, fill: 'backwards' });
  });
}
/** Back into the light: the ones not chosen. */
function sleep(b: HTMLElement) { b.classList.add('asleep'); if (!still()) b.querySelector('img')!.animate([{}, { opacity: 0.9, filter: 'brightness(4) saturate(.3) blur(2px)', offset: 0.45 }, { opacity: 0, filter: 'brightness(7) saturate(.1) blur(9px)', transform: 'translateY(-5%) scale(.95)' }], { duration: 760, easing: 'ease-in' }); }

/** After the choice: the number is struck into the hero. Resolves when the player goes on. */
export async function strikeSeal(h: Hero): Promise<void> {
  const same = hall && hall.heroes[hall.at]?.born?.n === h.born?.n && hall.heroes[hall.at]?.hid === h.hid; if (!same) { await Promise.race([warmCast(h), new Promise(r => setTimeout(r, 2500))]); }
  const H = same ? hall! : open([h]); clearTimeout(H.fail); if (!same) { H.at = 0; stand(H); }
  H.m.classList.add('chosen', 'strike'); H.panel.inert = true; const fig = figs(H)[H.at], img = fig.querySelector('img')!, w = who(h), b = h.born; fig.disabled = true;
  const words = () => { const mo = b ? momentOf(b.t, b.n) : null, first = b && isFirst(b.t, b.n), n = Math.max(1, Math.floor(SUPPLY[b?.t ?? 0] / 100));
    H.panel.innerHTML = `<h2>${esc(w.full)}</h2>${numberLine(h)}<p class="r53-line">${mo?.line ? `At ${mo.time}, on the night the capital fell: ${esc(mo.line)}` : esc(w.p?.vow || '')}${first ? ` ${n === 1 ? 'The first of all Legendary heroes' : `One of the first ${n}`}, cast in black steel.` : ''}</p>
      <div class="r53-act"><button class="btn primary big" data-on>Welcome ${esc(w.first)}</button><button class="btn ghost" data-plate>Show this hero</button></div>`;
    if (b) H.panel.querySelector<HTMLButtonElement>('[data-seal]')!.onclick = () => { sfx('tap'); sealSheet(b.t, b.n); };
    H.panel.querySelector<HTMLButtonElement>('[data-plate]')!.onclick = () => { sfx('tap'); void savePlate(h as CHero, H.m); }; };
  words();
  if (b && !still()) {
    const slot = H.panel.querySelector<SVGElement>('.r53-num svg')!, room = H.m.querySelector<HTMLElement>('.r53')!;
    H.panel.classList.add('hid'); await H.wait(620); if (hall !== H) return;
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
  } else { H.m.classList.add('done'); sfx('epic'); }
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
