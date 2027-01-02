// The Forge screen. v113: one rule and no recipes to know. Pick a rarity, and four ore of it lie in the sockets by themselves (what there is most of).
// The strip over the shelf shows what may come out: four kinds, and each ore makes the part of its own kind a little wider. The hammer adds luck.
// The numbers are in recipes100.ts. The strike runs on the same screen: the smith in the furnace scene swings the hammer the player drops.
import { ELEMENTS, kindName, oreName, RARITY, RARITY_COLOR, SlotName, type El } from './data';
import { chance, KINDS, LEAN, LUCK, PINCH, SET, SET_AT, shares } from './recipes100';
import type { ForgeStage } from './forge3d';
import { FORGE_STILL, placeStill } from './forgeview';

export interface ForgeCtx {
  mats: Record<string, number>; hearts: number; glass: number; glassCost: number; dust: number; /** of the Forge */ level: number;
  matImg(el: El): string; itemImg(icon: number): string; art(scope: ParentNode): void; img(n: string, cls?: string): string;
  sfx(k: 'tap' | 'hit' | 'hitGood' | 'good' | 'bad', o?: { rate?: number }): void; buzz(p: number | number[]): void; toRift(): void; purse(): void; smelt(): void; forged: string;
}
/** The ore in the sockets, as 'element:grade' keys of the storehouse, the rarity on the shelf (3 is the sure Legendary piece) and the dust for the fire. */
export const mix: string[] = [];
export const fire = { grade: -1, dust: false };
const ORDER: El[] = ['iron', 'ash', 'bone', 'thread', 'crystal', 'ether', 'copper', 'pearl'], KIND_PIC = [0, 1, 2, 13];
const PIECE = ['A Common piece', 'A Rare piece', 'A Mythic piece', 'A Legendary piece'];
const el = (k: string) => k.split(':')[0] as El;
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let made: DOMRect | null = null, stage: ForgeStage | null = null, making: Promise<ForgeStage | null> | null = null, C: ForgeCtx, root: HTMLElement | null = null, failed = false;

/** Mythic ore, and any Legendary ore an old base still holds, lie on one shelf: it serves the Mythic set and the Legendary one. */
const keys = (e: El, g: number) => g < 2 ? [`${e}:${g}`] : [`${e}:2`, `${e}:3`];
const held = (e: El, g: number) => keys(e, g).reduce((a, k) => a + Math.max(0, C.mats[k] ?? 0), 0);
const left = (e: El, g = fire.grade) => held(e, g) - mix.filter(k => keys(e, g).includes(k)).length;
const next = (e: El) => keys(e, fire.grade).find(k => (C.mats[k] ?? 0) > mix.filter(m => m === k).length);
const stock = (g: number) => ORDER.reduce((a, e) => a + held(e, g), 0);
const open = (g: number) => C.level >= SET_AT[g] || (g === 3 && C.hearts > 0);
const paid = () => C.hearts > 0 || C.glass >= C.glassCost;
/** Fills the empty sockets with the ore there is most of. */
function fill() { while (mix.length < SET) { const e = ORDER.reduce((a, b) => left(b) > left(a) ? b : a), k = next(e); if (!k) return; mix.push(k); } }
/** The ore on the shelf the screen opens with: the best one that makes a set, but never Mythic by itself, because the Keep asks for that one too. */
const start = () => [1, 0, 2].find(g => open(g) && stock(g) >= SET) ?? 0;

/** The button is never dead: it forges, fills the sockets, or leads to what is missing. */
type Step = 'forge' | 'fill' | 'rift' | 'purse';
/** The luck as pictures: the gem of the next rarity with what is always there, the hammer with what it may add. */
const luckHtml = (g: 0 | 1 | 2) => { const n = Math.round(100 * chance(g, 0, fire.dust)), h = Math.round(100 * LUCK[g][1]); return `<button class="fg-luck" id="fg-luck" aria-label="Luck for better: ${n}%. Hammer: up to +${h}%."><span class="fg-lk" aria-hidden="true" style="--nc:${RARITY_COLOR[g + 1]};--n:${n}%;--h:${h}%"><i></i><u></u><b>${n}–${n + h}%</b><img src="/img/v44/r-hammer.webp?v=1" alt=""></span></button>`; };
function say(): { a: string; b: string; go: string; step: Step } {
  const g = fire.grade, a = PIECE[g];
  if (stock(g) < SET) return { a, b: g < 3 ? `It takes four ore of this rarity. You have ${stock(g)}.` : `It takes four Mythic ore. You have ${stock(g)}.`, go: 'Go to the Rift', step: 'rift' };
  if (g === 3 && !paid()) return { a, b: `It takes ${C.glassCost} Minisol. You have ${C.glass}.`, go: 'Get Minisol', step: 'purse' };
  if (mix.length < SET) return { a, b: 'Four ore make a piece.', go: 'Fill', step: 'fill' };
  return g === 3 ? { a, b: 'It always comes out. The hammer sets its power.', go: 'Forge it', step: 'forge' }
    : { a, b: luckHtml(g as 0 | 1 | 2), go: 'Forge it', step: 'forge' };
}

/** An ore picture that is already on the page once: shown at once, without waiting for its load event. */
const pic = (e: El) => root?.querySelector(`[data-ore="${e}"] .mimg.ok`) ? C.matImg(e).replace('class="mimg"', 'class="mimg ok"').replace('"async"', '"sync"') : C.matImg(e);
const socket = (i: number) => { const k = mix[i]; return k ? `<button class="fg-sock full" data-out="${i}" style="--ec:${ELEMENTS[el(k)].color};--rc:${RARITY_COLOR[+k.split(':')[1]]}" aria-label="Take out ${oreName(+k.split(':')[1], el(k))}">${pic(el(k))}</button>` : `<span class="fg-sock${i === mix.length ? ' next' : ''}" aria-hidden="true"></span>`; };
const socks = () => [...Array(SET).keys()].map(socket).join('');
const parts = () => shares(mix.map(el)).map(x => Math.round(100 * x));
const kindsHtml = () => `<ul class="fg-kinds" aria-label="What may come out">${parts().map((n, i) => `<li data-kind="${KINDS[i]}" style="--n:${n}" aria-label="${SlotName(KINDS[i])}, ${n}%">${C.itemImg(KIND_PIC[i])}<b>${n}%</b></li>`).join('')}</ul>`;
const oreHtml = () => ORDER.map(e => { const n = left(e), kind = LEAN[e]; return `<button class="fg-ore${n > 0 ? '' : ' none'}" data-ore="${e}" data-kind="${kind}" style="--ec:${ELEMENTS[e].color}" aria-label="${oreName(Math.min(2, fire.grade), e)}, ${n} left, ${SlotName(kind)}" ${n > 0 ? '' : 'aria-disabled="true"'}>${C.matImg(e)}<i aria-hidden="true">${C.itemImg(KIND_PIC[KINDS.indexOf(kind)])}</i><b>${n}</b><small>${ELEMENTS[e].name}</small></button>`; }).join('');
const gradesHtml = () => [0, 1, 2, 3].map(g => `<button data-grade="${g}" class="${open(g) ? '' : 'shut'}" aria-pressed="${g === fire.grade}" style="--rc:${RARITY_COLOR[g]}" ${open(g) ? '' : `aria-label="${RARITY[g]}, opens at Forge level ${SET_AT[g]}"`}><i></i>${RARITY[g]}</button>`).join('');
/** Beside the sockets: what a Legendary piece costs, or a pinch of dust that adds luck. */
const sideHtml = () => { const g = fire.grade; if (g === 3) return `<span class="fg-side">${C.hearts ? `${C.img('heart-sm')}<b>1</b>` : `<img src="/img/v44/r-minisol.webp?v=1" alt="Minisol"><b class="${paid() ? '' : 'no'}">${C.glassCost}</b>`}</span>`;
  return `<button class="fg-side" id="fg-dust" aria-pressed="${fire.dust}" aria-label="Throw ${PINCH[g]} Rift Dust into the fire for ${Math.round(100 * LUCK[g][2])}% more luck"><img src="/img/v44/r-dust.webp?v=1" alt=""><span><b class="${C.dust >= PINCH[g] ? '' : 'no'}">${fire.dust ? '✓ ' : '+'}${PINCH[g]}</b><small>+${Math.round(100 * LUCK[g][2])}%</small></span></button>`; };

export function forgeHtml(c: ForgeCtx): string {
  C = c; const had = mix.length; if (fire.grade < 0 || !open(fire.grade)) { fire.grade = start(); mix.length = 0; }
  for (let i = mix.length - 1; i >= 0; i--) if (mix.filter(k => k === mix[i]).length > (C.mats[mix[i]] ?? 0)) mix.splice(i, 1);
  if (!had || mix.length < had) { if (stock(fire.grade) < SET) { fire.grade = start(); mix.length = 0; } fill(); }
  if (fire.grade < 3 && C.dust < PINCH[fire.grade]) fire.dust = false;
  const s = say();
  return `<section class="fg">
    <div class="fg-left"><h1>The Forge</h1>
      <div class="fg-scene"><div class="fg-still" aria-hidden="true"><img src="${FORGE_STILL}" alt="" fetchpriority="high"></div><div class="fg-ghost${mix.length === SET ? ' on' : ''}" aria-hidden="true"><b>?</b></div></div>
      <p class="fg-say" role="status" style="--rc:${RARITY_COLOR[fire.grade]}"><b>${s.a}</b><span class="fg-b">${s.b}</span></p>
      ${kindsHtml()}
      <div class="fg-bar"><div class="fg-socks">${socks()}</div><div class="fg-sidebox">${sideHtml()}</div><button class="btn primary big" id="smelt">${s.go}</button></div></div>
    <div class="fg-right">
      <div class="fg-grades" data-of="ore" role="group" aria-label="Rarity">${gradesHtml()}</div>
      <div class="fg-ores">${oreHtml()}</div>
      ${C.forged}
    </div></section>`;
}

/** Redraws only what a pick changes, so the scene, the scroll and the focus stay where they are. */
function update(hideFrom = 9) {
  if (!root?.isConnected) return; const q = (s: string) => root!.querySelector<HTMLElement>(s)!, s = say(), ae = document.activeElement as HTMLElement | null, f = ae && root.contains(ae) ? ['data-ore', 'data-grade', 'id'].map(a => ae.getAttribute(a) ? `[${a}="${ae.getAttribute(a)}"]` : '').find(Boolean) ?? (ae.dataset.out ? '.fg-sock.full, #smelt' : '') : '';
  const line = q('.fg-say'); if (line.dataset.said !== s.a + s.b) { line.dataset.said = s.a + s.b; line.style.setProperty('--rc', RARITY_COLOR[fire.grade]); line.innerHTML = `<b>${s.a}</b><span class="fg-b">${s.b}</span>`; }
  q('.fg-socks').innerHTML = socks(); root.querySelectorAll('.fg-sock').forEach((e, i) => { if (i >= hideFrom && i < mix.length) e.classList.add('coming'); });
  // the strip and the tiles stay, only their numbers change: the parts slide, and rebuilt pictures would blink
  const P = parts(), L = root.querySelectorAll<HTMLElement>('.fg-kinds li'), up = P.findIndex((n, i) => n > parseInt(L[i].querySelector('b')!.textContent!, 10)); if (up >= 0 && hideFrom === mix.length - 1 && !quiet()) L[up].animate([{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }], { duration: 600, easing: 'ease-out' });
  root.querySelectorAll<HTMLElement>('.fg-kinds li').forEach((li, i) => { li.style.setProperty('--n', String(P[i])); li.setAttribute('aria-label', `${SlotName(KINDS[i])}, ${P[i]}%`); li.querySelector('b')!.textContent = `${P[i]}%`; });
  const fresh = document.createElement('div'); fresh.innerHTML = oreHtml(); [...q('.fg-ores').children].forEach((o, i) => { const n = fresh.children[i]; for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); for (const a of [...n.attributes]) o.setAttribute(a.name, a.value); o.querySelector(':scope > b')!.textContent = n.querySelector(':scope > b')!.textContent; });
  q('.fg-grades').innerHTML = gradesHtml(); q('.fg-sidebox').innerHTML = sideHtml();
  const g = q('.fg-ghost'), full = mix.length === SET; if (g.classList.contains('on') !== full) g.classList.toggle('on', full);
  q('#smelt').textContent = s.go; stage?.fill(mix.map(k => ELEMENTS[el(k)].color), full);
  C.art(root); wire(); if (f) root.querySelector<HTMLElement>(f)?.focus({ preventScroll: true });
}

/** One ore on its way: from `a` to `b` along an arc, shrinking or growing to fit. */
function fly(html: string, a: DOMRect, b: DOMRect, delay: number, done?: () => void) {
  if (quiet()) { done?.(); return; }
  const g = document.createElement('span'); g.className = 'fg-fly'; g.innerHTML = html; g.setAttribute('aria-hidden', 'true'); const w = Math.min(a.width, 44); g.style.width = g.style.height = `${w}px`; document.body.append(g);
  const x0 = a.x + a.width / 2 - w / 2, y0 = a.y + a.height / 2 - w / 2, x1 = b.x + b.width / 2 - w / 2, y1 = b.y + b.height / 2 - w / 2, up = 36 + Math.abs(x1 - x0) * 0.12, k1 = Math.min(1.1, b.width * 0.72 / w), F: Keyframe[] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; F.push({ transform: `translate(${x0 + (x1 - x0) * t}px, ${y0 + (y1 - y0) * t - up * 4 * t * (1 - t)}px) scale(${1 + 0.25 * Math.sin(t * Math.PI) + (k1 - 1) * t}) rotate(${(x1 > x0 ? 1 : -1) * 40 * Math.sin(t * Math.PI)}deg)` }); }
  g.animate(F, { duration: 330, delay, easing: 'cubic-bezier(.45, .05, .7, .6)', fill: 'both' }).onfinish = () => { g.remove(); done?.(); };
}
function land(i: number, color: string) { const s = root?.querySelectorAll('.fg-sock')[i]; if (!s) return; s.classList.remove('coming'); s.classList.add('land'); stage?.splash(color); C.buzz(8); }

/** An ore from the shelf goes into the first empty socket; with all four full it takes the place of the first one, which goes back. */
function put(e: El, from: DOMRect) {
  const k = next(e); if (!k) { C.sfx('bad'); note(`No ${ELEMENTS[e].name} left`, 'Runs and raids bring it.'); return; }
  if (mix.length >= SET) mix.shift(); mix.push(k); const i = mix.length - 1; C.sfx('tap'); update(i); fly(pic(e), from, root!.querySelectorAll('.fg-sock')[i].getBoundingClientRect(), 0, () => land(i, ELEMENTS[e].color));
}
function out(i: number, from: DOMRect) { const [k] = mix.splice(i, 1); C.sfx('tap'); update(); const t = root!.querySelector<HTMLElement>(`[data-ore="${el(k)}"]`); if (t) fly(pic(el(k)), from, t.getBoundingClientRect(), 0); }
function note(a: string, b: string) { const l = root!.querySelector<HTMLElement>('.fg-say')!; l.dataset.said = ''; l.innerHTML = `<b>${a}</b><span>${b}</span>`; }
/** Ore flies from the shelf into every socket from number `at` on. */
function pour(at: number) { fill(); C.sfx('tap'); update(at); const S = root!.querySelectorAll('.fg-sock'); mix.slice(at).forEach((k, j) => { const e = el(k), t = root!.querySelector(`[data-ore="${e}"]`)!; fly(pic(e), t.getBoundingClientRect(), S[at + j].getBoundingClientRect(), j * 70, () => { land(at + j, ELEMENTS[e].color); if (j) C.sfx('tap'); }); }); }
function shelf(g: number) {
  if (!open(g)) { C.sfx('bad'); note(`Opens at Forge level ${SET_AT[g]}`, 'Raise the Forge on the base.'); return; }
  if (g === fire.grade) return; fire.grade = g; mix.length = 0; if (g < 3 && C.dust < PINCH[g]) fire.dust = false; pour(0);
}
function wire() {
  const all = (s: string, f: (b: HTMLElement) => void) => root!.querySelectorAll<HTMLElement>(s).forEach(b => { b.onclick = () => f(b); });
  all('[data-ore]', b => put(b.dataset.ore as El, (b.querySelector('.mat-ic') ?? b).getBoundingClientRect())); all('[data-out]', b => out(+b.dataset.out!, b.getBoundingClientRect())); all('[data-grade]', b => shelf(+b.dataset.grade!));
  all('#fg-dust', () => { const need = PINCH[fire.grade as 0 | 1 | 2]; if (C.dust < need) { C.sfx('bad'); note(`It takes ${need} Rift Dust`, `You have ${C.dust}. Runs and raids bring it.`); return; } fire.dust = !fire.dust; C.sfx('tap'); update(); });
  // v114: the diamond says what it is when somebody presses it; the next change of the shelf brings the numbers back
  all('#fg-luck', b => { const g = fire.grade as 0 | 1 | 2, p = b.parentElement!; b.closest<HTMLElement>('.fg-say')!.dataset.said = ''; p.textContent = `${Math.round(100 * chance(g, 0, fire.dust))}% chance of a ${RARITY[g + 1]} piece. A good strike adds up to ${Math.round(100 * LUCK[g][1])}%.`; setTimeout(() => { if (p.isConnected && !p.querySelector('button') && root?.contains(p)) update(); }, 5000); });
  all('#smelt', () => { const s = say().step; if (s === 'forge') C.smelt(); else if (s === 'fill') pour(mix.length); else if (s === 'purse') C.purse(); else C.toRift(); });
}
export function bindForge(app: HTMLElement) {
  root = app.querySelector<HTMLElement>('.fg'); if (!root) return; wire();
  const host = root.querySelector<HTMLElement>('.fg-scene')!, on = (s: ForgeStage) => { host.classList.add('live'); s.attach(host); s.fill(mix.map(k => ELEMENTS[el(k)].color), mix.length === SET); const p = s.at('bowl'); host.style.setProperty('--bx', `${p.x}%`); host.style.setProperty('--by', `${p.y}%`); };
  if (stage) { on(stage); return; }
  placeStill(host); const ro = new ResizeObserver(() => { if (!host.isConnected || host.classList.contains('live')) ro.disconnect(); else placeStill(host); }); ro.observe(host);
  if (failed) return;
  making ??= import('./forge3d').then(m => m.forgeStage(host)).catch(() => null);
  making.then(s => { making = null; if (!s) { failed = true; return; } if (stage && stage !== s) return; stage = s; (s as ForgeStage & { onGone(f: () => void): void }).onGone(() => { if (stage === s) stage = null; }); const h = root?.isConnected ? root.querySelector<HTMLElement>('.fg-scene') : null; if (h) { h.classList.add('live'); s.attach(h); s.fill(mix.map(k => ELEMENTS[el(k)].color), mix.length === SET); const p = s.at('bowl'); h.style.setProperty('--bx', `${p.x}%`); h.style.setProperty('--by', `${p.y}%`); } });
}

/** What the draw after the strike shows: the luck in hundredths, the dice, and the two rarities it lies between. */
export interface Luck { add: number; all: number; roll: number; from: number }
const HAMMER = '<img src="/img/v44/r-hammer.webp?v=1" alt="">';
/** The strike: three blows, each into a new hot stretch of the blade, which slides away from the hammer. Resolves with the quality, 0..100.
 *  `luck` turns the quality into the draw of a better rarity, shown before the piece comes off the anvil; null when there is nothing to draw. */
export function strikeGame(width: number, onBlow: (score: number) => void, luck: (quality: number) => Luck | null): Promise<number> {
  return new Promise(resolve => {
    const scene = root!.querySelector<HTMLElement>('.fg-scene')!, still = quiet(); scrollTo({ top: 0, behavior: 'auto' });
    // the ore leaves the sockets for the bowl
    const bowl = scene.getBoundingClientRect(), bp = stage?.at('bowl') ?? { x: 50, y: 60 }, to = new DOMRect(bowl.x + bowl.width * bp.x / 100 - 14, bowl.y + bowl.height * bp.y / 100 - 6, 28, 28);
    root!.querySelectorAll<HTMLElement>('.fg-sock.full').forEach((s, i) => { const c = ELEMENTS[el(mix[i])].color; fly(pic(el(mix[i])), s.getBoundingClientRect(), to, i * 90, () => { stage?.splash(c); C.buzz(8); }); s.classList.add('spent'); });
    const ghost = scene.querySelector<HTMLElement>('.fg-ghost')!, ap = stage?.at('anvil') ?? { x: 70, y: 64 }; ghost.innerHTML = pic(el(mix[0])); C.art(ghost); ghost.style.setProperty('--ax', `${ap.x}%`); ghost.style.setProperty('--ay', `${ap.y}%`); ghost.dataset.heat = '0'; ghost.classList.add('work');
    const W = Math.max(16, Math.min(38, width)) * (still ? 0.8 : 1) /* where nothing slides away, the glow is narrower */, d = document.createElement('div'); d.className = 'fg-duel'; d.setAttribute('role', 'dialog'); for (const [k, v] of [['x', bowl.x], ['y', bowl.y], ['w', bowl.width], ['h', bowl.height]] as const) d.style.setProperty(`--s${k}`, `${v}px`); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'fg-dh');
    d.innerHTML = `<div class="fg-dbox"><h2 id="fg-dh">Strike when the hammer is over the glow</h2>
      <div class="fg-blade"><svg viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fgb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9aa0ab"/><stop offset=".1" stop-color="#4d525d"/><stop offset=".47" stop-color="#2b2f38"/><stop offset=".5" stop-color="#7d838f"/><stop offset=".56" stop-color="#3a3e48"/><stop offset="1" stop-color="#15171c"/></linearGradient></defs><path d="M0 12H352L400 32L352 52H0Z" fill="url(#fgb)" stroke="#0b0d12" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><i class="hot"></i><i class="ham"><img src="/img/v44/r-hammer.webp?v=1" alt=""></i></div>
      <ol class="fg-blows" aria-live="polite"><li class="now">${HAMMER}<span class="sr">1</span></li><li>${HAMMER}<span class="sr">2</span></li><li>${HAMMER}<span class="sr">3</span></li></ol><button class="btn primary big" id="hit">Strike</button></div>`;
    document.body.append(d); const hot = d.querySelector<HTMLElement>('.hot')!, ham = d.querySelector<HTMLElement>('.ham')!, btn = d.querySelector<HTMLButtonElement>('#hit')!, lis = d.querySelectorAll('li'), app = root!.closest<HTMLElement>('#app'); app?.setAttribute('inert', '');
    const hits: number[] = [], speed = 0.9 + Math.random() * 0.5; let z = 0, pos = 0, raf = 0, wait = performance.now() + 300 /* a second tap on Smelt is not a blow */, t0 = wait, was = wait, closed = false;
    const place = () => { z = 8 + Math.random() * (80 - W); hot.style.left = `${z}%`; hot.style.width = `${W}%`; hot.classList.remove('in'); void hot.offsetWidth; hot.classList.add('in'); };
    place(); btn.focus({ preventScroll: true }); stage?.duel(true); if (stage) ghost.classList.add('gone');
    const loop = (t: number) => { if (closed) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - was) / 1000); was = t; if (t < wait || hits.length >= 3) return;
      const a = (t - t0) / 1000 * Math.PI * speed, way = Math.sin(a) < 0 ? -1 : 1, gap = (z + W / 2 - pos) * way; pos = 50 - 50 * Math.cos(a); ham.style.left = `${pos}%`;
      if (!still && gap > 0 && gap < 48) { z = Math.max(2, Math.min(88 - W, z + way * FLEE[hits.length] * dt)); hot.style.left = `${z}%`; } // it slides on ahead of the hammer, faster with every blow
      stage?.lift(0.35 + 0.65 * Math.max(0, 1 - Math.abs(pos - z - W / 2) / 45)); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      const now = performance.now(); if (hits.length >= 3 || now < wait) return;
      const off = Math.abs(pos - z - W / 2), score = Math.round(off <= W / 2 ? 100 - (off / (W / 2)) * 20 : Math.max(0, 78 - (off - W / 2) * 3)), good = score >= 80, word = score >= 94 ? 'Perfect' : good ? 'Good' : score >= 50 ? 'Glancing' : 'Cold';
      hits.push(score); C.buzz(good ? [20, 30, 40] : 30); { const ring = () => C.sfx(good ? 'hitGood' : 'hit', { rate: 0.94 + (hits.length - 1) * 0.06 }); if (stage) stage.strike(score, ring); else ring(); } /* v104: it rings when the hammer lands; each blow a little higher */ onBlow(score);
      const li = lis[hits.length - 1]; li.className = good ? 'good' : score >= 50 ? 'mid' : 'bad'; li.innerHTML = `<b>${score}</b> ${word}`; lis[hits.length]?.classList.add('now'); ham.classList.remove('fall'); void ham.offsetWidth; ham.classList.add('fall'); ghost.dataset.heat = String(hits.length); if (good && !still) ghost.animate([{ scale: '1.35', filter: 'brightness(3)' }, { scale: '1', filter: 'none' }], { duration: 260, easing: 'ease-out' });
      const shift = 420; wait = now + shift; t0 += shift;
      if (hits.length === 3) {
        btn.disabled = true; removeEventListener('keydown', key); const quality = Math.round(hits.reduce((a, b) => a + b) / 3), L = luck(quality);
        const end = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); app?.removeAttribute('inert'); d.remove(); const r = ghost.getBoundingClientRect(), s = scene.getBoundingClientRect(), q = stage?.at('anvil'); made = q ? new DOMRect(s.x + s.width * q.x / 100 - 42, s.y + s.height * q.y / 100 - 42, 84, 84) : r; stage?.duel(false); resolve(quality); };
        setTimeout(() => { if (L) drawLuck(d.querySelector<HTMLElement>('.fg-dbox')!, L, still, end); else end(); }, still ? 500 : 780);
      } else setTimeout(place, 260);
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) hit(); } };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); hit(); }); btn.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); }); btn.addEventListener('click', e => { if (!e.detail) hit(); }); /* a screen reader or a switch sends only the click */ addEventListener('keydown', key);
  });
}
/** Blow by blow the hot stretch slides faster, in hundredths of the blade a second; the hammer itself runs at 140 to 220. */
const FLEE = [22, 34, 46];
/** The draw: what the hammer added as a number, the whole luck as a part of a bar, and a mark that runs along it and stops where the dice fell. */
function drawLuck(box: HTMLElement, L: Luck, still: boolean, end: () => void) {
  const n = Math.round(100 * L.all), won = L.roll < L.all, to = `<span>${PIECE[L.from + 1]}</span>`, spot = Math.max(1, Math.min(99, 100 * L.roll));
  box.innerHTML = `<div class="fg-luck" role="status" style="--rc:${RARITY_COLOR[L.from]};--nc:${RARITY_COLOR[L.from + 1]}"><p class="fg-add"><b>+${Math.round(100 * L.add)}%</b><span>from the hammer</span></p>
    <div class="fg-odds" aria-hidden="true"><i style="width:${n}%"></i><u></u></div><p class="fg-of"><b>${n}%</b> ${to}</p></div>`;
  const u = box.querySelector<HTMLElement>('u')!, stop = () => { u.style.left = `${spot}%`; if (won) box.firstElementChild!.classList.add('won'); C.sfx(won ? 'good' : 'tap'); if (won) C.buzz([20, 30, 60]); setTimeout(end, won ? 1000 : 650); };
  if (still) { setTimeout(stop, 700); return; }
  const run = u.animate([{ left: '0%' }, { left: '99%', offset: 0.45, easing: 'ease-in-out' }, { left: `${spot}%` }], { duration: 1500, delay: 450, easing: 'ease-in-out', fill: 'both' }); run.onfinish = stop;
}

export interface Forged { /** ore for another is in the bag */ more?: boolean; icon: number; name: string; rarity: number; slot: string; quality: number; power: number; head: string; best: number; equip?: { label: string; gain: number; weak?: boolean } }
/** What came off the anvil. The piece is the picture; how well it was struck is a blade that fills to its mark. */
export function forgedHtml(f: Forged, itemImg: (icon: number) => string): string {
  const rank = f.best < 0 ? `Your first ${f.slot}` : f.power > f.best ? `Your strongest ${f.slot}` : `Your best ${f.slot} has +${f.best}`;
  return `<div class="fgr" style="--rc:${RARITY_COLOR[f.rarity]};--q:${f.quality}"><p class="fgr-head">${f.head}</p><p class="fgr-kind">${kindName(f.rarity, f.slot)}</p>
    <div class="fgr-art"><i class="fgr-rays"></i>${itemImg(f.icon)}</div>
    <h2>${f.name}</h2>
    <p class="fgr-pow" aria-label="+${f.power} power"><b data-n="${f.power}">+${f.power}</b> power</p><p class="fgr-rank${f.power > f.best ? ' up' : ''}">${rank}</p>
    <div class="fgr-q" role="img" aria-label="Strike quality ${f.quality}"><i><em></em></i></div>
    <div class="fgr-go"><button class="btn ${f.equip ? f.equip.weak ? 'primary' : 'ghost' : f.more ? 'primary' : 'ghost'}" id="stay">Forge another</button><button class="btn ${(f.equip ? f.equip.weak : f.more) ? 'ghost' : 'primary'}" id="ok">${f.equip ? `${f.equip.label}<small>+${f.equip.gain} power</small>` : f.more ? 'See it in Heroes' : 'Into the Rift'}</button></div></div>`;
}
/** The piece leaves the anvil and lands in the middle; the light, the numbers and the blade follow it. */
export function playForged(m: HTMLElement, landed: () => void) {
  const art = m.querySelector<HTMLElement>('.fgr-art')!, img = art.querySelector<HTMLElement>('img')!, from = made; made = null;
  if (quiet() || !from) { m.classList.add('in'); landed(); return; }
  const to = art.getBoundingClientRect(), dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.height / 2 - to.y - to.height / 2, k = from.width / to.width, n = m.querySelector<HTMLElement>('.fgr-pow b')!, N = +n.dataset.n!; n.textContent = '+0';
  img.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k})`, filter: 'brightness(2.6)' }, { transform: `translate(${dx * 0.35}px, ${Math.min(0, dy) - 60}px) scale(${(1 + k) / 2}) rotate(-14deg)`, filter: 'brightness(1.8)', offset: 0.5 }, { transform: 'scale(1.16)', filter: 'brightness(2.4)', offset: 0.84 }, { transform: 'none', filter: 'none' }], { duration: 620, easing: 'cubic-bezier(.4, 0, .3, 1)' });
  setTimeout(() => { if (!m.isConnected) return; m.classList.add('in'); landed(); const t0 = performance.now(), run = (t: number) => { const p = Math.min(1, (t - t0) / 650); n.textContent = `+${Math.round(N * (1 - (1 - p) ** 3))}`; if (p < 1 && m.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run); setTimeout(() => { n.textContent = `+${N}`; }, 900); /* a slow phone still ends on the true number */ }, 520);
}
