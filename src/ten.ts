// v53: "The ten thousand", the second half of the Heroes tab. Every hero there will ever be is one light on a wall, the
// rarest on top. Touch a light, or ask for a number, and its person stands there with their look and moment.
// The counts come from the shared record; while it cannot be read they are dashes, never guesses.
import { G } from './ctx';
import type { Hero } from './state';
import { CLASSES, HEROES, HERO_KIN, TIER, TIER_COLOR, type Tier } from './data';
import { hidOf, SUPPLY } from '../shared/places.mjs';
import { castHTML, isFirst, lookCss, lookText, paintCasts } from './cast';
import { fullName, lifeOf, personOf } from './people';
import { momentOf } from './night';
import { onWorld, passportUrl, places, world } from './ledger';
import { closeBtn, esc, sheet } from './grid';
import { SPOTS } from './pyre';
import { sfx } from './sound';
import { crisp } from './crisp';

const num = (n: number) => n.toLocaleString('en');
/** A place among the ten thousand, as a hero to draw and describe. */
export const ghost = (t: number, n: number): Hero => { const d = HEROES.find(h => h.id === hidOf(t, n))!; return { id: '', hid: d.id, cls: d.cls, name: d.name, rarity: t as Tier, base: 0, born: { t: t as Tier, n } }; };
const mineOf = (t: number, n: number) => G.S.heroes.find(h => h.born?.t === t && h.born.n === n);
export const tradeOf = (h: { hid?: string; cls: Hero['cls'] }) => { const k = h.hid && HERO_KIN[h.hid], c = CLASSES[h.cls].name; return k ? `${k} ${c.toLowerCase()}` : c; };
export { fullName };
/** What stands behind a hero on a card: the place of their rarity (v59), or the Pyre once a flame burns, each flame in its bowl. */
export const hall53 = (flames: number, tier: number) => `<span class="hall53 ${flames ? 'fire' : ''}" aria-hidden="true"><img src="${flames ? '/img/v52/pyre-tall.webp?v=1' : `/img/v91/bg-${tier}.webp`}" alt="" decoding="sync">${SPOTS.tall.bowls.slice(0, flames).map(([x, y]) => `<img class="fl" src="/img/v52/flame.webp?v=1" alt="" style="left:${x}%;top:${y}%">`).join('')}</span>`;
/** Number and rarity in one line. */
export const numberHTML = (t: number, n: number) => `<p class="num53"><b>No. ${num(n)}</b><small>of ${num(SUPPLY[t])} ${TIER[t]}</small></p>`;
/** Who this number is: what they say, where they are from, the moment that kept them. */
export function personHTML(t: number, n: number): string {
  const p = personOf(t, n), m = momentOf(t, n), facts = lifeOf(p), said = p.memory || p.vow;
  return `<div class="who53">${said ? `<blockquote>${esc(said)}</blockquote>` : ''}${facts ? `<p>${esc(facts)}</p>` : ''}${m.line ? `<p class="when">Beat ${num(m.beat)} of the night the capital fell, ${esc(m.time)} in the ${esc(m.name)}. ${esc(m.line)}</p>` : ''}</div>`;
}

/** What the record said of each number, a line of digits a rarity; null while it is not known. */
let known: string[] | null = null;
let sel: { t: number; n: number } | null = null, off: (() => void) | null = null;
const COLS = [120, 90, 60, 36, 15];
/** v101: only one race is asked for: the others go dim on the wall, and the arrows walk from one of that race to the next. */
let kin = ''; const KINS = [...new Set(Object.values(HERO_KIN))].sort();
const isKin = (t: number, n: number) => !kin || HERO_KIN[hidOf(t, n)!] === kin;
/** The nearest number of that race, going `way` from here round the band; 0 when the rarity has none. */
const nextKin = (t: number, n: number, way: number) => { const of = SUPPLY[t]; for (let i = 0; i < of; i++) { const k = ((n - 1 + way * i) % of + of) % of + 1; if (isKin(t, k)) return k; } return 0; };
export function tenHTML(): string {
  if (!sel) { const b = [...G.S.heroes].filter(h => h.born).sort((a, c) => c.born!.t - a.born!.t)[0]?.born; sel = b ? { ...b } : { t: 2, n: 1 + new Date().getDate() * 31 }; }
  return `<section class="ten53" aria-label="The ten thousand"><div class="ten-say"><h2>10,000 heroes. Not one more, ever.</h2><p>Each light is one of them. Touch a light to see who it is.</p></div>
    <div class="ten-look"><div class="ten-who" aria-live="polite">${whoHTML()}</div>
    <div class="ten-wall"><canvas role="img" aria-label="Ten thousand lights in five bands, from 30 Legendary on top to 6,000 Common below. Your own heroes shine white."></canvas><canvas class="ten-lens" aria-hidden="true" hidden></canvas><p class="ten-key">${keyHTML()}</p></div>
    <form class="ten-ask" autocomplete="off"><label>Rarity<select id="ten-t">${TIER.map((x, i) => `<option value="${i}" ${i === sel!.t ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Race<select id="ten-k"><option value="">All</option>${KINS.map(k => `<option value="${k}" ${k === kin ? 'selected' : ''}>${k}</option>`).join('')}</select></label><label>Number<input id="ten-n" type="number" inputmode="numeric" min="1" max="${SUPPLY[sel.t]}" value="${sel.n}"></label><div class="ten-step"><button class="btn" type="button" data-step="-1" aria-label="Previous number">${G.svg('<path d="M15 6l-6 6 6 6"/>', 20)}</button><button class="btn" type="submit">Find</button><button class="btn" type="button" data-step="1" aria-label="Next number">${G.svg('<path d="M9 6l6 6-6 6"/>', 20)}</button></div></form></div>
    <div class="ten-count">${countHTML()}</div></section>`;
}
const keyHTML = () => known ? '<span class="held">Lit: held by a player</span><span class="sleep">Dim: asleep</span><span class="ash">Dark: ash</span><span class="own">White: yours</span>' : '<span class="own">White: yours</span><span>The record cannot be read right now, so the other lights all look the same.</span>';
const fate = (t: number, n: number) => ({ 0: 'Asleep', 2: 'Held by a player', 3: 'Ash' } as Record<string, string>)[known?.[t][n - 1] ?? ''] ?? '';
function whoHTML() {
  const { t, n } = sel!, h = ghost(t, n), own = mineOf(t, n);
  return `<button class="ten-fig" data-act="who" aria-label="${esc(fullName(h))}, see them closer" style="--li:${lookCss(h).light}">${castHTML(h, 'small')}</button><div><h3>${esc(fullName(h))}</h3>${numberHTML(t, n)}<p>${esc(tradeOf(h))}${own ? '<b>At your base</b>' : fate(t, n) ? `<span>${fate(t, n)}</span>` : ''}</p></div>`;
}
function countHTML() {
  const w = world();
  return `<h3>Where they are now</h3><table><thead><tr><th scope="col">Rarity</th><th scope="col">Asleep</th><th scope="col">Held</th><th scope="col">Ash</th></tr></thead><tbody>${[4, 3, 2, 1, 0].map(t => `<tr style="--tc:${TIER_COLOR[t]}"><th scope="row">${TIER[t]}</th><td>${w ? num(w.asleep[t]) : '–'}</td><td>${w ? num(w.held[t]) : '–'}</td><td>${w ? num(w.ash[t]) : '–'}</td></tr>`).join('')}</tbody></table>
    <p>${w ? 'From the devnet record, the same for everybody.' : 'The record cannot be read right now, so there are no counts to show.'}</p>`;
}

/** One person among the ten thousand, close up. */
export function openPlace(t: number, n: number) {
  const h = ghost(t, n), own = mineOf(t, n);
  sheet('hero', () => `${closeBtn()}<div class="hc16 hc53 place53" style="--tc:${TIER_COLOR[t]};--li:${lookCss(h).light}"><div class="hc16-col"><div class="hc16-stage m3d">${hall53(0, t)}${castHTML(h, 'big', 'hc16-art', h.name)}</div></div>
    <div class="hc16-info"><h2>${esc(fullName(h))}</h2>${numberHTML(t, n)}<p class="fact53">${esc(tradeOf(h))}. ${lookText(t, n)}.${isFirst(t, n) ? ` Black steel is worn only by the first ${num(Math.max(1, Math.floor(SUPPLY[t] / 100)))} of the ${TIER[t]}.` : ''}</p>${personHTML(t, n)}
    <div class="hc16-acts">${own ? `<button class="btn primary" data-act="own">Open the hero card</button>` : ''}<a class="btn" href="${passportUrl(t, n)}" target="_blank" rel="noopener">Public page</a></div></div></div>`,
  m => { G.bindArt(m); paintCasts(m); m.querySelector<HTMLButtonElement>('[data-act="own"]')?.addEventListener('click', () => { m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: own!.id })), 240); }); });
}

export function bindTen(app: HTMLElement) {
  off?.(); off = null; const root = app.querySelector<HTMLElement>('.ten53'); if (!root) return;
  const who = root.querySelector<HTMLElement>('.ten-who')!, cv = root.querySelector('canvas')!, lens = root.querySelector<HTMLCanvasElement>('.ten-lens')!, box = cv.parentElement!, tSel = root.querySelector<HTMLSelectElement>('#ten-t')!, nIn = root.querySelector<HTMLInputElement>('#ten-n')!, kSel = root.querySelector<HTMLSelectElement>('#ten-k')!;
  const wire = () => { G.bindArt(who); paintCasts(who); who.querySelector<HTMLButtonElement>('[data-act="who"]')!.onclick = () => { sfx('tap'); openPlace(sel!.t, sel!.n); }; };
  // the wall: bands of lights, the rarer the larger; drawn once, the mark of the chosen one on top
  let W = 0, k = 1, bands: { t: number; y: number; s: number; rows: number }[] = [], base: HTMLCanvasElement | null = null;
  const layout = () => { let y = 9; bands = [4, 3, 2, 1, 0].map(t => { const s = W / COLS[t], rows = Math.ceil(SUPPLY[t] / COLS[t]), b = { t, y, s, rows }; y += rows * s + 10; return b; }); return y - 10; };
  const cell = (t: number, n: number) => { const b = bands.find(x => x.t === t)!, i = n - 1; return { x: (i % COLS[t] + 0.5) * b.s, y: b.y + (Math.floor(i / COLS[t]) + 0.5) * b.s, s: b.s }; };
  const paintWall = () => {
    W = box.clientWidth; if (!W) return; const Hh = layout(); k = crisp(3); cv.width = Math.round(W * k); cv.height = Math.round(Hh * k); cv.style.height = `${Hh}px`;
    base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const x = base.getContext('2d')!; x.scale(k, k);
    for (const b of bands) { for (let i = 0; i < SUPPLY[b.t]; i++) { const r = light(x, b, i + 1); const cx = (i % COLS[b.t] + 0.5) * b.s, cy = b.y + (Math.floor(i / COLS[b.t]) + 0.5) * b.s; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } }
    x.globalAlpha = 1; for (const h of G.S.heroes) if (h.born) { const c = cell(h.born.t, h.born.n), g = x.createRadialGradient(c.x, c.y, 0, c.x, c.y, Math.max(9, c.s)); g.addColorStop(0, '#fff'); g.addColorStop(0.22, '#fffbe8'); g.addColorStop(0.4, `${TIER_COLOR[h.born.t]}88`); g.addColorStop(1, '#0000'); x.fillStyle = g; x.beginPath(); x.arc(c.x, c.y, Math.max(9, c.s), 0, 7); x.fill(); }
    mark();
  };
  /** The ink of one light, by what the record says of it; returns its radius. */
  const light = (x: CanvasRenderingContext2D, b: { t: number; s: number }, n: number, s = b.s) => { const w = known?.[b.t][n - 1], r = s * (b.t > 1 ? 0.31 : 0.36); x.globalAlpha = !w ? 0.5 : w === '0' ? 0.4 : 1; if (!isKin(b.t, n)) x.globalAlpha = 0.1; x.fillStyle = w === '3' ? '#33292b' : b.t ? TIER_COLOR[b.t] : w === '2' ? '#b3c3de' : '#c3cbd8'; return w === '2' ? r * 1.3 : r; };
  /** Under a finger the lights are smaller than the finger: a round glass above it shows them large. */
  const look = (on: boolean) => {
    const { t, n } = sel!, b = bands.find(q => q.t === t)!; lens.hidden = !on || b.s > 11; if (lens.hidden) return; const D = 124, q = crisp(2), z = 21, c = cell(t, n), x = lens.getContext('2d')!; if (lens.width !== D * q) lens.width = lens.height = D * q;
    lens.style.transform = `translate(${Math.max(0, Math.min(W - D, c.x - D / 2))}px, ${c.y - D - 34}px)`; x.setTransform(q, 0, 0, q, 0, 0); x.globalAlpha = 1; x.fillStyle = '#0b0d14'; x.fillRect(0, 0, D, D);
    const col = (n - 1) % COLS[t], row = Math.floor((n - 1) / COLS[t]);
    for (let r = -3; r <= 3; r++) for (let k2 = -3; k2 <= 3; k2++) { const cc = col + k2, m = (row + r) * COLS[t] + cc + 1; if (cc < 0 || cc >= COLS[t] || m < 1 || m > SUPPLY[t]) continue; let rad = light(x, b, m, z); if (mineOf(t, m)) { x.fillStyle = '#fff'; x.globalAlpha = 1; rad = z * 0.42; } x.beginPath(); x.arc(D / 2 + k2 * z, D / 2 + r * z, rad, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.strokeStyle = '#ffc247'; x.lineWidth = 2; x.beginPath(); x.arc(D / 2, D / 2, z * 0.62, 0, 7); x.stroke(); x.font = '700 17px "Exo 2", sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#0b0d14'; x.strokeText(num(n), D / 2, D - 14); x.fillStyle = '#fff3d8'; x.fillText(num(n), D / 2, D - 14);
  };
  const mark = () => { const x = cv.getContext('2d')!; if (!base) return; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(base, 0, 0); x.setTransform(k, 0, 0, k, 0, 0); const c = cell(sel!.t, sel!.n), r = Math.max(8, Math.min(c.s * 0.75, c.y - 2)); x.fillStyle = '#0b0d14'; x.beginPath(); x.arc(c.x, c.y, r, 0, 7); x.fill(); x.fillStyle = '#fff3d8'; x.beginPath(); x.arc(c.x, c.y, r * 0.42, 0, 7); x.fill(); x.strokeStyle = '#ffc247'; x.lineWidth = 2; x.beginPath(); x.arc(c.x, c.y, r, 0, 7); x.stroke(); };
  let pend = 0; const pick = (t: number, n: number, now = true) => { n = Math.max(1, Math.min(SUPPLY[t], Math.round(n) || 1)); if (sel!.t === t && sel!.n === n && now) return; sel = { t, n }; tSel.value = String(t); nIn.max = String(SUPPLY[t]); nIn.value = String(n); mark(); clearTimeout(pend); pend = window.setTimeout(() => { who.innerHTML = whoHTML(); wire(); }, now ? 0 : 60); };
  const at = (e: PointerEvent, first: boolean) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = [...bands].reverse().find(q => y >= q.y - 5) ?? bands[0], c = Math.max(0, Math.min(COLS[b.t] - 1, Math.floor(x / b.s))), row = Math.max(0, Math.min(b.rows - 1, Math.floor((y - b.y) / b.s))); let n = row * COLS[b.t] + c + 1;
    if (first) { let best = 14; for (const h of G.S.heroes) if (h.born) { const q = cell(h.born.t, h.born.n), d = Math.hypot(q.x - x, q.y - y); if (d < best) { best = d; pick(h.born.t, h.born.n, false); n = 0; } } if (!n) return; } // a finger near one of your own means that one
    pick(b.t, Math.min(SUPPLY[b.t], n), false); };
  // a mouse picks at once; a finger that rests or goes sideways gets the glass, a finger that goes up or down scrolls the page
  let down = false, held = false, rest = 0, x0 = 0, y0 = 0; const hold = (e: PointerEvent) => { held = true; at(e, true); look(true); }, up = () => { clearTimeout(rest); down = held = false; look(false); };
  cv.onpointerdown = e => { down = true; x0 = e.clientX; y0 = e.clientY; if (e.pointerType === 'mouse') hold(e); else rest = window.setTimeout(() => { if (down) hold(e); }, 150); }; cv.onpointermove = e => { if (held) { at(e, false); look(true); } }; cv.onpointerup = e => { if (!down) return; if (!held) at(e, true); sfx('tick'); up(); }; cv.onpointercancel = up; cv.onpointerleave = e => { if (e.pointerType === 'mouse') up(); };
  cv.addEventListener('touchmove', e => { const q = e.touches[0]; if (!held && down && Math.abs(q.clientX - x0) > Math.abs(q.clientY - y0)) held = true; if (held && e.cancelable) e.preventDefault(); }, { passive: false }); cv.oncontextmenu = e => { if (held) e.preventDefault(); };
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b => b.onclick = () => { const { t, n } = sel!, of = SUPPLY[t]; sfx('tick'); const way = Number(b.dataset.step), k = nextKin(t, (n - 1 + way + of) % of + 1, way); if (k) pick(t, k); });
  root.querySelector('form')!.onsubmit = e => { e.preventDefault(); sfx('tap'); const t = Number(tSel.value), n = Number(nIn.value); if (kin && n >= 1 && n <= SUPPLY[t] && !isKin(t, n)) { kin = kSel.value = ''; paintWall(); } pick(t, n); };
   const near = () => { const t = Number(tSel.value), k = nextKin(t, Math.max(1, Math.min(SUPPLY[t], Number(nIn.value) || 1)), 1); if (k) pick(t, k); else { kin = kSel.value = ''; G.toast(`Nobody of this race is ${TIER[t]}.`); paintWall(); pick(t, Number(nIn.value)); } }; tSel.onchange = near;
  kSel.onchange = () => { kin = kSel.value; sfx('tap'); paintWall(); near(); };
  const ro = new ResizeObserver(() => { if (box.clientWidth !== W) paintWall(); }); ro.observe(box); paintWall(); wire();
  // what the record says of every light; asked again whenever its counts change
  const ask = async () => { const l = await places(); if (!root.isConnected || (l ?? []).join() === (known ?? []).join()) return; known = l; root.querySelector('.ten-key')!.innerHTML = keyHTML(); who.innerHTML = whoHTML(); wire(); paintWall(); }; void ask();
  const stop = onWorld(() => { void ask(); if (!root.isConnected) { off?.(); off = null; return; } root.querySelector('.ten-count')!.innerHTML = countHTML(); }); off = () => { ro.disconnect(); stop(); clearTimeout(pend); };
}
