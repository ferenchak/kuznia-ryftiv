// The Forge screen (v35). Two ways in, both on one phone screen and without scrolling:
//  - pick a thing you know how to make: its ore flies into the sockets by itself;
//  - or mix ore by hand: every element has its own fixed place, and after the first pick the ore that would complete
//    something is marked (brass: a recipe you know, violet: one nobody here has made yet), the rest steps back.
// The line under the furnace always says what the mix would make and why the button is not ready.
// The strike runs on the same screen: the spirit in the furnace scene swings the hammer the player drops.
import { ELEMENTS, RARITY, RARITY_COLOR, RECIPES, RIFTS, recipeKey, slotName, type El, type Recipe } from './data';
import { madePower } from './gearpower';
import { LEGEND_AT, SOCKET_AT, socketsOpen } from './recipes100';
import type { ForgeStage } from './forge3d';
import { FORGE_STILL, placeStill } from './forgeview';

export interface ForgeCtx {
  mats: Record<string, number>; knows(key: string): boolean; hearts: number; glass: number; glassCost: number; /** of the Forge */ level: number; empty: boolean; first: boolean;
  matImg(el: El): string; itemImg(icon: number): string; art(scope: ParentNode): void; img(n: string, cls?: string): string;
  sfx(k: 'tap' | 'hit' | 'hitGood' | 'good' | 'bad', o?: { rate?: number }): void; buzz(p: number | number[]): void; toRift(): void; smelt(): void; forged: string;
}
/** The ore in the sockets, as 'element:grade' keys of the storehouse. */
export const mix: string[] = [];
export const heart = { on: false };
const ORDER: El[] = ['iron', 'ash', 'crystal', 'ether', 'bone', 'copper', 'thread', 'pearl'];
const el = (k: string) => k.split(':')[0] as El, gr = (k: string) => +k.split(':')[1];
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let made: DOMRect | null = null, grade = -1, stage: ForgeStage | null = null, making: Promise<ForgeStage | null> | null = null, C: ForgeCtx, root: HTMLElement | null = null, failed = false, primed = false;

/** v100: sockets open with the level of the Forge (recipes100.ts). */
const open = () => socketsOpen(C.level, C.knows), size = (r: Recipe) => r.key.split('+').length;
const left = (k: string) => (C.mats[k] ?? 0) - mix.filter(m => m === k).length;
const total = (e: El) => [0, 1, 2, 3].reduce((a, r) => a + Math.max(0, left(`${e}:${r}`)), 0);
const grades = () => [0, 1, 2, 3].filter(r => ORDER.some(e => (C.mats[`${e}:${r}`] ?? 0) > 0));
/** Without Hearts the Legendary button needs Minisol and Mythic ore: with either gone it is not there to switch off, so it lets go by itself. */
export const heartOff = (c: Pick<ForgeCtx, 'mats' | 'hearts' | 'glass' | 'glassCost' | 'level'>) => { if (!c.hearts && (c.level < LEGEND_AT || c.glass < c.glassCost || !Object.entries(c.mats).some(([k, n]) => gr(k) >= 2 && n > 0))) heart.on = false; };
const count = (a: string[]) => a.reduce<Record<string, number>>((o, x) => (o[x] = (o[x] ?? 0) + 1, o), {});
/** What a recipe still wants on top of the elements `have`, or null when the two do not go together. */
function rest(r: Recipe, have: El[]): El[] | null { const need = count(r.key.split('+')); for (const e of have) { if (!need[e]) return null; need[e]--; } return Object.entries(need).flatMap(([e, n]) => Array(n).fill(e) as El[]); }
/** The ore to use for a recipe: one of the chosen grade if there is some, else the plainest. null: something is missing. */
function fillFor(r: Recipe, used: string[] = []): string[] | null {
  const out: string[] = []; for (const e of r.key.split('+') as El[]) { const has = (g: number) => (C.mats[`${e}:${g}`] ?? 0) - [...used, ...out].filter(m => m === `${e}:${g}`).length > 0; const g = has(grade) ? grade : [0, 1, 2, 3].find(has); if (g === undefined) return null; out.push(`${e}:${g}`); } return out; }
const lacks = (r: Recipe): El[] => { const n = count(r.key.split('+')); return Object.entries(n).filter(([e, c]) => [0, 1, 2, 3].reduce((a, g) => a + (C.mats[`${e}:${g}`] ?? 0), 0) < c).map(([e]) => e as El); };
/** v109: the Forge opens with this ore already in the furnace, when there is any (the clue in the Book of Recipes). */
let first: El | null = null;
export function startMix(e: El) { first = e; }
const match = () => mix.length > 1 ? RECIPES.find(r => r.key === recipeKey(mix.map(el))) : undefined;
/** For the next pick: elements that lead to a known recipe, and those that lead to an unknown one (both can be finished from the storehouse). */
function leads() {
  const known = new Set<El>(), fresh = new Set<El>(); if (!mix.length || mix.length >= open()) return { known, fresh };
  for (const r of RECIPES) { if (size(r) > open()) continue; const need = rest(r, mix.map(el)); if (!need?.length) continue; const n = count(need); if (Object.entries(n).some(([e, c]) => total(e as El) < c)) continue; for (const e of need) (C.knows(r.key) ? known : fresh).add(e); }
  for (const e of known) fresh.delete(e); return { known, fresh };
}
const gradeOf = (m: string[]) => Math.min(2, Math.floor(m.reduce((a, k) => a + gr(k), 0) / m.length));

/** v51: the average decides, so say which ore holds the piece back. */
function better() {
  const g = gradeOf(mix), low = Math.min(...mix.map(gr)), top = Math.max(...mix.map(gr)); if (g >= 2 || top <= g) return '';
  const lack = (g + 1) * mix.length - mix.reduce((a, k) => a + gr(k), 0), to = low + lack; return to <= 3 ? ` One ${RARITY[to]} in place of ${RARITY[low]} makes it ${RARITY[g + 1]}.` : '';
}
/** v92: the button is never dead. When there is nothing to smelt yet it does the next step itself: 'pick' puts ore in, 'back' takes the last one out, 'plain' lets the Heart go. */
type Step = 'pick' | 'back' | 'plain';
/** v96: with the sockets empty the way in is the orange one; once ore lies in them, orange means smelt. */
const lit = (s: { ready: boolean; step?: Step }) => s.ready || (s.step === 'pick' && !mix.length);
function say(): { a: string; b: string; go: string; ready: boolean; tone: string; step?: Step } {
  const r = match(), L = leads(), more = L.known.size + L.fresh.size > 0;
  if (heart.on && mix.length > 1 && !mix.some(k => gr(k) >= 2)) return { a: 'A Legendary piece wants Mythic ore', b: C.hearts ? 'Put one Mythic ore in, or take the Heart out.' : 'Put one Mythic ore in, or take the Minisol out.', go: 'Take it out', ready: false, tone: 'no', step: 'plain' };
  if (r) { const g = gradeOf(mix), kn = C.knows(r.key); return { a: kn ? r.name : 'A new recipe', b: `${kn ? `${heart.on ? 'Legendary' : RARITY[g]} ${slotName(r.slot)}, up to +${madePower(r.base, heart.on ? 3 : g, 100)} power.` : 'These fuse, and nobody here has made it yet.'}${heart.on ? C.hearts ? ' Strike 80 or better, or it comes out plain. The Heart is kept then.' : ' Strike 80 or better, or it comes out plain. The Minisol is kept then.' : better()}`, go: 'Smelt', ready: true, tone: kn ? 'yes' : 'new' }; }
  if (!mix.length) return C.empty ? { a: 'The storehouse is empty', b: 'Runs in the Rift bring ore home.', go: 'Go to the Rift', ready: true, tone: '' } : { a: 'What will you make?', b: RECIPES.some(q => C.knows(q.key) && fillFor(q)) ? 'Pick a piece, or mix ore yourself.' : 'Tap two ores to mix them.', go: 'Pick for me', ready: false, tone: '', step: 'pick' };
  const names = [...new Set(mix.map(k => ELEMENTS[el(k)].name))].join(' and ');
  if (more) return { a: names, b: !L.fresh.size ? 'Gold ore finishes a piece you know.' : !L.known.size ? 'Ore marked ? is untried with this.' : 'Gold makes a known piece, ? is untried.', go: 'Pick for me', ready: false, tone: '', step: 'pick' };
  return { a: `${names} ${mix.length < 2 ? 'has no partner here' : new Set(mix.map(el)).size < 2 ? 'alone does not fuse' : 'do not fuse'}`, b: mix.length > 1 ? 'Tap an ore in a socket to take it out.' : 'Take it out, or bring other ore home from a run or a raid.', go: 'Take it out', ready: false, tone: 'no', step: 'back' };
}

/** An ore or item picture that is already on the page once: shown at once, without waiting for its load event. */
const pic = (e: El) => root?.querySelector(`[data-ore^="${e}:"] .mimg.ok`) ? C.matImg(e).replace('class="mimg"', 'class="mimg ok"').replace('"async"', '"sync"') : C.matImg(e);
const thing = (r: Recipe) => C.knows(r.key) ? C.itemImg(r.icon) : '<b>?</b>';
const socket = (i: number) => { const k = mix[i]; return k ? `<button class="fg-sock full" data-out="${i}" style="--ec:${ELEMENTS[el(k)].color};--rc:${RARITY_COLOR[gr(k)]}" aria-label="Take out ${RARITY[gr(k)]} ${ELEMENTS[el(k)].name}">${pic(el(k))}</button>` : i >= open() ? `<button class="fg-sock shut" data-shut="${SOCKET_AT[i + 1]}" aria-label="Opens at Forge level ${SOCKET_AT[i + 1]}"><b aria-hidden="true">${SOCKET_AT[i + 1]}</b></button>` : `<span class="fg-sock${i === mix.length ? ' next' : ''}${i > 1 ? ' opt' : ''}" aria-hidden="true"></span>`; };
/** v86: a kind of ore the player holds none of, in no grade, stays off the shelf; one line counts such kinds. Ore in a socket is still theirs. */
const unseen = (e: El) => total(e) <= 0 && !mix.some(k => el(k) === e);
function oreHtml() {
  const L = leads(), g = grade;
  return ORDER.map(e => { const k = `${e}:${g}`, n = Math.max(0, left(k)), other = total(e) - n, cls = !mix.length || mix.length >= open() ? '' : L.known.has(e) ? ' fit' : L.fresh.has(e) ? ' fresh' : match() ? '' : ' off', shelf = n ? '' : unseen(e) ? ' none nil' : ' none';
    return `<button class="fg-ore${cls}${shelf}" data-ore="${k}" style="--ec:${ELEMENTS[e].color};--rc:${RARITY_COLOR[g]}" aria-label="${RARITY[g]} ${ELEMENTS[e].name}, ${n} left${cls === ' fit' ? ', goes with a recipe you know' : cls === ' fresh' ? ', may make something new' : ''}" ${n && mix.length < open() ? '' : 'aria-disabled="true"'}>${C.matImg(e)}<b>${n}</b><small>${ELEMENTS[e].name}</small>${!n && other ? `<em>${[0, 1, 2, 3].filter(r => r !== g && left(`${e}:${r}`) > 0).slice(0, 1).map(r => `${left(`${e}:${r}`)} ${RARITY[r]}`)}</em>` : ''}</button>`; }).join('');
}
/** A known recipe that the ore in the sockets can still become. */
function opens(key: string) { if (!mix.length) return false; const need = rest(RECIPES.find(r => r.key === key)!, mix.map(el)); return !!need?.length && Object.entries(count(need)).every(([e, c]) => total(e as El) >= c); }
function cardsHtml() {
  const now = mix.length ? recipeKey(mix.map(el)) : '', kn = RECIPES.filter(r => C.knows(r.key)).map(r => ({ r, miss: lacks(r) })).sort((a, b) => +!!a.miss.length - +!!b.miss.length || b.r.base - a.r.base);
  return kn.map(({ r, miss }) => `<button class="fg-card${r.key === now ? ' on' : opens(r.key) ? ' can' : ''}${miss.length ? ' miss' : ''}" data-make="${r.key}" aria-pressed="${r.key === now}" aria-label="${r.name}, ${slotName(r.slot)}. ${miss.length ? `Needs more ${miss.map(e => ELEMENTS[e].name).join(' and ')}` : `Uses ${r.key.split('+').map(e => ELEMENTS[e as El].name).join(', ')}`}">${C.itemImg(r.icon)}<span><b>${r.name}</b><i>${r.key.split('+').map(e => `<span class="${miss.includes(e as El) ? 'no' : ''}">${C.matImg(e as El)}</span>`).join('')}</i></span></button>`).join('')
    + RECIPES.filter(r => !C.knows(r.key)).sort((a, b) => size(a) - size(b)).map(r => size(r) > open() ? `<button class="fg-unk shut" data-shut="${SOCKET_AT[size(r)]}" aria-label="A ${slotName(r.slot)} not found yet, opens at Forge level ${SOCKET_AT[size(r)]}">${C.itemImg(r.icon)}<small>Level ${SOCKET_AT[size(r)]}</small></button>` : `<button class="fg-unk" data-unk="${size(r)}" aria-label="A ${slotName(r.slot)} not found yet, made of ${size(r)} ore">${C.itemImg(r.icon)}<small>${size(r)} ore</small></button>`).join('');
}
const gradesHtml = () => { const gs = grades(); return gs.length < 2 ? '' : `<div class="fg-grades" role="group" aria-label="Ore grade">${gs.map(g => `<button data-grade="${g}" aria-pressed="${g === grade}" style="--rc:${RARITY_COLOR[g]}"><i></i>${RARITY[g]} <b>${ORDER.reduce((a, e) => a + Math.max(0, left(`${e}:${g}`)), 0)}</b></button>`).join('')}</div>`; };

export function forgeHtml(c: ForgeCtx): string {
  C = c; for (let i = mix.length - 1; i >= 0; i--) if (left(mix[i]) < 0) mix.splice(i, 1);
  if (first) { const e = first, r = [0, 1, 2, 3].find(q => (C.mats[`${e}:${q}`] ?? 0) > 0); first = null; mix.length = 0; if (r !== undefined) mix.push(`${e}:${r}`); }
  heartOff(C); if (!grades().includes(grade)) grade = grades()[0] ?? 0;
  // The very first visit: the ore for the first piece is already in the furnace, so the one thing to do is to smelt it.
  if (C.first && !primed && !mix.length) { const r = RECIPES.find(q => C.knows(q.key) && fillFor(q)); if (r) { primed = true; mix.push(...fillFor(r)!); } }
  const s = say(), r = match(), lack = ORDER.filter(unseen).length;
  return `<section class="fg" data-tone="${s.tone}">
    <div class="fg-left"><h1>The Forge</h1>
      <div class="fg-scene"><div class="fg-still" aria-hidden="true"><img src="${FORGE_STILL}" alt="" fetchpriority="high"></div><div class="fg-ghost${r ? ' on' : ''}" aria-hidden="true">${r ? thing(r) : ''}</div></div>
      <p class="fg-say" role="status"><b>${s.a}</b><span>${s.b}</span></p>
      <div class="fg-bar"><div class="fg-socks">${[0, 1, 2, 3].map(socket).join('')}</div>
        ${C.hearts ? `<button class="fg-heart" aria-pressed="${heart.on}" aria-label="Rift Heart: makes a Legendary piece. Needs one Mythic ore and a strike of 80 or better.">${C.img('heart-sm')}<span>Heart <b>${C.hearts}</b></span></button>` : C.level >= LEGEND_AT && grades().some(g => g >= 2) ? `<button class="fg-heart fg-ms${C.glass < C.glassCost ? ' short' : ''}" aria-pressed="${heart.on}" aria-label="Legendary piece for ${C.glassCost} Minisol. Needs one Mythic ore and a strike of 80 or better."><img src="/img/v44/r-minisol.webp?v=1" alt=""><span>Legendary <b>${C.glassCost}</b></span></button>` : ''}
        <button class="btn ${lit(s) ? 'primary ' : ''}big" id="smelt">${s.go}</button></div></div>
    <div class="fg-right">
      <div class="fg-know"><h2>${RECIPES.some(r => C.knows(r.key)) ? 'You can make' : 'Recipes to find'}</h2><div class="fg-cards">${cardsHtml()}</div></div>
      <div class="fg-store"><div class="fg-sh"><h2>Ore</h2>${gradesHtml()}</div><div class="fg-ores">${oreHtml()}</div>${lack && lack < ORDER.length ? `<p class="fg-lack">${lack === 1 ? 'One more kind lies in the Rift.' : `${lack} more kinds lie in the Rift.`}</p>` : ''}</div>
      ${C.forged}
    </div></section>`;
}

/** Redraws only what a pick changes, so the scene, the scroll and the focus stay where they are. */
function update(hideFrom = 9) {
  if (!root?.isConnected) return; const q = (s: string) => root!.querySelector<HTMLElement>(s)!, s = say(), r = match(), ae = document.activeElement as HTMLElement | null, f = ae && root.contains(ae) ? ['data-ore', 'data-make', 'data-grade'].map(a => ae.getAttribute(a) ? `[${a}="${ae.getAttribute(a)}"]` : '').find(Boolean) ?? (ae.dataset.out ? '.fg-sock.full:last-of-type, [data-ore]' : '') : '';
  root.dataset.tone = s.tone; const line = q('.fg-say'); if (line.dataset.said !== s.a + s.b) { line.dataset.said = s.a + s.b; line.innerHTML = `<b>${s.a}</b><span>${s.b}</span>`; }
  q('.fg-socks').innerHTML = [0, 1, 2, 3].map(socket).join(''); root.querySelectorAll('.fg-sock').forEach((e, i) => { if (i >= hideFrom && i < mix.length) e.classList.add('coming'); });
  const cards = q('.fg-cards'); cards.querySelectorAll<HTMLElement>('[data-make]').forEach(b => { const on = mix.length > 0 && b.dataset.make === recipeKey(mix.map(el)); b.classList.toggle('on', on); b.classList.toggle('can', !on && opens(b.dataset.make!)); b.setAttribute('aria-pressed', String(on)); });
  // the tiles stay, only their numbers and marks change: rebuilt pictures would blink
  const fresh = document.createElement('div'); fresh.innerHTML = oreHtml(); [...q('.fg-ores').children].forEach((o, i) => { const n = fresh.children[i]; for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); for (const a of [...n.attributes]) o.setAttribute(a.name, a.value); o.querySelector(':scope > b')!.textContent = n.querySelector(':scope > b')!.textContent; o.querySelector(':scope > em')?.remove(); const em = n.querySelector(':scope > em'); if (em) o.append(em); });
  const sh = q('.fg-sh'); sh.innerHTML = `<h2>Ore</h2>${gradesHtml()}`;
  const g = q('.fg-ghost'), want = r ? (C.knows(r.key) ? r.key : '?') : ''; if (g.dataset.k !== want) { g.dataset.k = want; g.classList.remove('on'); if (r) { g.innerHTML = thing(r); C.art(g); void g.offsetWidth; g.classList.add('on'); } }
  const h = root.querySelector<HTMLElement>('.fg-heart'); h?.setAttribute('aria-pressed', String(heart.on));
  const go = q('#smelt') as HTMLButtonElement; go.classList.toggle('primary', lit(s)); go.textContent = s.go;
  stage?.fill(mix.map(k => ELEMENTS[el(k)].color), !!r);
  C.art(q('.fg-socks')); wire(); if (f) root.querySelector<HTMLElement>(f)?.focus({ preventScroll: true });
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

function put(k: string, from: DOMRect) {
  if (mix.length >= open() || left(k) <= 0) { if (left(k) <= 0) nudge(k); else if (open() < 4) shut(SOCKET_AT[open() + 1]); return; }
  mix.push(k); const i = mix.length - 1; C.sfx('tap'); update(i); const s = root!.querySelectorAll('.fg-sock')[i]; fly(pic(el(k)), from, s.getBoundingClientRect(), 0, () => land(i, ELEMENTS[el(k)].color));
}
/** No ore of this grade: show the grade that has some, or say where it comes from. */
function nudge(k: string) {
  const e = el(k), g = [0, 1, 2, 3].find(r => left(`${e}:${r}`) > 0); if (g !== undefined) { grade = g; C.sfx('tap'); update(); return; }
  note(`No ${ELEMENTS[e].name} left`, `Found in ${RIFTS.filter(r => r.els.includes(e)).map(r => r.name).slice(0, 2).join(' and ')}.`);
}
const shut = (at: number) => { C.sfx('bad'); note(`Opens at Forge level ${at}`, 'Raise the Forge on the base.'); root!.dataset.tone = ''; }; // a lock is not a mistake: no red
function note(a: string, b: string) { const l = root!.querySelector<HTMLElement>('.fg-say')!; l.innerHTML = `<b>${a}</b><span>${b}</span>`; root!.dataset.tone = 'no'; }
function make(key: string, card: HTMLElement) {
  const r = RECIPES.find(q => q.key === key)!; if (mix.length && recipeKey(mix.map(el)) === key) { mix.length = 0; C.sfx('tap'); update(); return; }
  mix.length = 0; const f = fillFor(r); if (!f) { update(); const m = lacks(r); note(`${r.name} needs more ${m.map(e => ELEMENTS[e].name).join(' and ')}`, `Found in ${[...new Set(m.flatMap(e => RIFTS.filter(q => q.els.includes(e)).map(q => q.name)))].slice(0, 2).join(' and ')}.`); C.sfx('bad'); return; }
  mix.push(...f); C.sfx('tap'); update(0); const src = card.querySelectorAll('i > span'), S = [...root!.querySelectorAll('.fg-sock')].map(s => s.getBoundingClientRect());
  f.forEach((k, i) => { const a = src[i]?.getBoundingClientRect() ?? card.getBoundingClientRect(); fly(pic(el(k)), a, S[i], i * 80, () => { land(i, ELEMENTS[el(k)].color); if (i) C.sfx('tap'); }); });
}
function out(i: number, from: DOMRect) {
  const [k] = mix.splice(i, 1); if (grade !== gr(k)) grade = gr(k); C.sfx('tap'); update(); const t = root!.querySelector<HTMLElement>(`[data-ore="${k}"]`); if (t) fly(pic(el(k)), from, t.getBoundingClientRect(), 0);
}
/** The button's own step: the best piece the store can make, else one ore that leads somewhere. */
function help(step: Step) {
  if (step === 'plain') { heart.on = false; C.sfx('tap'); update(); return; }
  if (step === 'back') { const S = root!.querySelectorAll('.fg-sock'); out(mix.length - 1, S[mix.length - 1].getBoundingClientRect()); return; }
  const card = (k: string) => root!.querySelector<HTMLElement>(`[data-make="${k}"]`), best = RECIPES.filter(r => C.knows(r.key) && (mix.length ? opens(r.key) : fillFor(r))).sort((a, b) => b.base - a.base)[0];
  if (!mix.length && best) { make(best.key, card(best.key) ?? root!); return; }
  const L = leads(), own = (e: El) => [grade, 0, 1, 2, 3].find(g => left(`${e}:${g}`) > 0), next = best ? rest(best, mix.map(el))![0] : [...L.fresh][0] ?? ORDER.find(e => RECIPES.some(r => fillFor(r) && r.key.split('+').includes(e))), g = next && own(next);
  if (!next || g === undefined) { note('No two ores here fuse', 'Runs and raids bring other kinds home.'); C.sfx('bad'); return; }
  put(`${next}:${g}`, (root!.querySelector(`[data-ore^="${next}:"]`) ?? root!).getBoundingClientRect());
}
function wire() {
  const all = (s: string, f: (b: HTMLElement) => void) => root!.querySelectorAll<HTMLElement>(s).forEach(b => { b.onclick = () => f(b); });
  all('[data-ore]', b => put(b.dataset.ore!, (b.querySelector('.mat-ic') ?? b).getBoundingClientRect())); all('[data-out]', b => out(+b.dataset.out!, b.getBoundingClientRect()));
  all('[data-shut]', b => shut(+b.dataset.shut!)); all('[data-make]', b => make(b.dataset.make!, b)); all('[data-unk]', b => { C.sfx('tap'); note('Not found yet', `It takes ${b.dataset.unk} ore. Mix them and see what comes out.`); }); all('[data-grade]', b => { grade = +b.dataset.grade!; C.sfx('tap'); update(); });
  all('.fg-heart', () => { if (!C.hearts && C.glass < C.glassCost) { C.sfx('bad'); note('Not enough Minisol', `A Legendary piece takes ${C.glassCost}. You have ${C.glass}.`); return; } heart.on = !heart.on; C.sfx('tap'); update(); }); all('#smelt', () => { const s = say(); if (s.step) help(s.step); else if (C.empty && !mix.length) C.toRift(); else C.smelt(); });
}
export function bindForge(app: HTMLElement) {
  root = app.querySelector<HTMLElement>('.fg'); if (!root) return; wire(); const r = match(); root.querySelector<HTMLElement>('.fg-ghost')!.dataset.k = r ? (C.knows(r.key) ? r.key : '?') : '';
  const host = root.querySelector<HTMLElement>('.fg-scene')!, on = (s: ForgeStage) => { host.classList.add('live'); s.attach(host); s.fill(mix.map(k => ELEMENTS[el(k)].color), !!match()); const p = s.at('bowl'); host.style.setProperty('--bx', `${p.x}%`); host.style.setProperty('--by', `${p.y}%`); };
  if (stage) { on(stage); return; }
  placeStill(host); const ro = new ResizeObserver(() => { if (!host.isConnected || host.classList.contains('live')) ro.disconnect(); else placeStill(host); }); ro.observe(host);
  if (failed) return;
  making ??= import('./forge3d').then(m => m.forgeStage(host)).catch(() => null);
  making.then(s => { making = null; if (!s) { failed = true; return; } if (stage && stage !== s) return; stage = s; (s as ForgeStage & { onGone(f: () => void): void }).onGone(() => { if (stage === s) stage = null; }); const h = root?.isConnected ? root.querySelector<HTMLElement>('.fg-scene') : null; if (h) { h.classList.add('live'); s.attach(h); s.fill(mix.map(k => ELEMENTS[el(k)].color), !!match()); const p = s.at('bowl'); h.style.setProperty('--bx', `${p.x}%`); h.style.setProperty('--by', `${p.y}%`); } });
}

/** The strike: three blows, each into a new hot stretch of the blade. Resolves with the quality, 0..100. */
export function strikeGame(width: number, onBlow: (score: number) => void): Promise<number> {
  return new Promise(resolve => {
    const scene = root!.querySelector<HTMLElement>('.fg-scene')!, still = quiet(); scrollTo({ top: 0, behavior: 'auto' });
    // the ore leaves the sockets for the bowl
    const bowl = scene.getBoundingClientRect(), bp = stage?.at('bowl') ?? { x: 50, y: 60 }, to = new DOMRect(bowl.x + bowl.width * bp.x / 100 - 14, bowl.y + bowl.height * bp.y / 100 - 6, 28, 28);
    root!.querySelectorAll<HTMLElement>('.fg-sock.full').forEach((s, i) => { const c = ELEMENTS[el(mix[i])].color; fly(pic(el(mix[i])), s.getBoundingClientRect(), to, i * 90, () => { stage?.splash(c); C.buzz(8); }); s.classList.add('spent'); });
    const ghost = scene.querySelector<HTMLElement>('.fg-ghost')!, ap = stage?.at('anvil') ?? { x: 70, y: 64 }; if (!C.knows(recipeKey(mix.map(el)))) ghost.innerHTML = C.itemImg(match()!.icon); C.art(ghost); ghost.style.setProperty('--ax', `${ap.x}%`); ghost.style.setProperty('--ay', `${ap.y}%`); ghost.dataset.heat = '0'; ghost.classList.add('work');
    const W = Math.max(16, Math.min(38, width)), d = document.createElement('div'); d.className = 'fg-duel'; d.setAttribute('role', 'dialog'); for (const [k, v] of [['x', bowl.x], ['y', bowl.y], ['w', bowl.width], ['h', bowl.height]] as const) d.style.setProperty(`--s${k}`, `${v}px`); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'fg-dh');
    d.innerHTML = `<div class="fg-dbox"><h2 id="fg-dh">Strike when the hammer is over the glow</h2>${heart.on ? '<p class="fg-hn">It becomes Legendary from an average of 80.</p>' : ''}
      <div class="fg-blade"><svg viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fgb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9aa0ab"/><stop offset=".1" stop-color="#4d525d"/><stop offset=".47" stop-color="#2b2f38"/><stop offset=".5" stop-color="#7d838f"/><stop offset=".56" stop-color="#3a3e48"/><stop offset="1" stop-color="#15171c"/></linearGradient></defs><path d="M0 12H352L400 32L352 52H0Z" fill="url(#fgb)" stroke="#0b0d12" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><i class="hot"></i><i class="ham"><img src="/img/v44/r-hammer.webp?v=1" alt=""></i></div>
      <ol class="fg-blows" aria-live="polite"><li class="now">1</li><li>2</li><li>3</li></ol><button class="btn primary big" id="hit">Strike</button></div>`;
    document.body.append(d); const hot = d.querySelector<HTMLElement>('.hot')!, ham = d.querySelector<HTMLElement>('.ham')!, btn = d.querySelector<HTMLButtonElement>('#hit')!, lis = d.querySelectorAll('li'), app = root!.closest<HTMLElement>('#app'); app?.setAttribute('inert', '');
    const hits: number[] = [], speed = 0.9 + Math.random() * 0.5; let z = 0, pos = 0, raf = 0, wait = performance.now() + 300 /* a second tap on Smelt is not a blow */, t0 = wait, closed = false;
    const place = () => { z = 8 + Math.random() * (80 - W); hot.style.left = `${z}%`; hot.style.width = `${W}%`; hot.classList.remove('in'); void hot.offsetWidth; hot.classList.add('in'); };
    place(); btn.focus({ preventScroll: true }); const icon = ghost.querySelector<HTMLImageElement>('img'); stage?.duel(true, icon ? { src: icon.currentSrc || icon.src, blade: match()!.slot === 'weapon' } : undefined); if (stage && icon) ghost.classList.add('gone');
    const loop = (t: number) => { if (closed) return; raf = requestAnimationFrame(loop); if (t < wait) return; pos = 50 - 50 * Math.cos((t - t0) / 1000 * Math.PI * speed); ham.style.left = `${pos}%`; stage?.lift(0.35 + 0.65 * Math.max(0, 1 - Math.abs(pos - z - W / 2) / 45)); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      const now = performance.now(); if (hits.length >= 3 || now < wait) return;
      const off = Math.abs(pos - z - W / 2), score = Math.round(off <= W / 2 ? 100 - (off / (W / 2)) * 20 : Math.max(0, 78 - (off - W / 2) * 3)), good = score >= 80, word = score >= 94 ? 'Perfect' : good ? 'Good' : score >= 50 ? 'Glancing' : 'Cold';
      hits.push(score); C.buzz(good ? [20, 30, 40] : 30); { const ring = () => C.sfx(good ? 'hitGood' : 'hit', { rate: 0.94 + (hits.length - 1) * 0.06 }); if (stage) stage.strike(score, ring); else ring(); } /* v104: it rings when the hammer lands; each blow a little higher */ onBlow(score);
      const li = lis[hits.length - 1]; li.className = good ? 'good' : score >= 50 ? 'mid' : 'bad'; li.innerHTML = `<b>${score}</b> ${word}`; lis[hits.length]?.classList.add('now'); ham.classList.remove('fall'); void ham.offsetWidth; ham.classList.add('fall'); ghost.dataset.heat = String(hits.length); if (good && !still) ghost.animate([{ scale: '1.35', filter: 'brightness(3)' }, { scale: '1', filter: 'none' }], { duration: 260, easing: 'ease-out' });
      const shift = 420; wait = now + shift; t0 += shift;
      if (hits.length === 3) { btn.disabled = true; removeEventListener('keydown', key); setTimeout(() => { closed = true; cancelAnimationFrame(raf); app?.removeAttribute('inert'); d.remove(); { const r = ghost.getBoundingClientRect(), s = scene.getBoundingClientRect(), q = stage?.at('anvil'); made = q ? new DOMRect(s.x + s.width * q.x / 100 - 42, s.y + s.height * q.y / 100 - 42, 84, 84) : r; } stage?.duel(false); resolve(Math.round(hits.reduce((a, b) => a + b) / 3)); }, still ? 500 : 780); }
      else setTimeout(place, 260);
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) hit(); } };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); hit(); }); btn.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); }); btn.addEventListener('click', e => { if (!e.detail) hit(); }); /* a screen reader or a switch sends only the click */ addEventListener('keydown', key);
  });
}


export interface Forged { icon: number; name: string; rarity: number; slot: string; quality: number; power: number; props: string[]; head: string; best: number; first: boolean; equip?: { label: string; gain: number } }
/** What came off the anvil. The piece is the picture; how well it was struck is a blade that fills to its mark. */
export function forgedHtml(f: Forged, itemImg: (icon: number) => string): string {
  const rank = f.best < 0 ? `Your first ${f.slot}` : f.power > f.best ? `Your strongest ${f.slot}, ${f.power - f.best} above the last best` : `Your best ${f.slot} has +${f.best}`;
  return `<div class="fgr" style="--rc:${RARITY_COLOR[f.rarity]};--q:${f.quality}"><p class="fgr-head">${f.head}</p>
    <div class="fgr-art"><i class="fgr-rays"></i>${itemImg(f.icon)}</div>
    <h2>${f.name}</h2><p class="fgr-kind"><b>${RARITY[f.rarity]}</b> ${f.slot}</p>
    <p class="fgr-pow" aria-label="+${f.power} power"><b data-n="${f.power}">+${f.power}</b> power</p><p class="fgr-rank${f.power > f.best ? ' up' : ''}">${rank}</p>
    <div class="fgr-q"><span>Strike quality</span><b>${f.quality}</b><i class="q90"><em></em></i></div>${f.quality < 90 ? '<p class="fgr-tip">90 or better can raise the rarity.</p>' : ''}
    <ul class="fgr-props">${f.props.map(p => `<li>${p}</li>`).join('')}</ul>
    ${f.first ? '<p class="fgr-note">Your name is now in the Book of Recipes as its discoverer.</p>' : ''}
    <div class="fgr-go"><button class="btn ghost" id="stay">Forge another</button><button class="btn primary" id="ok">${f.equip ? `${f.equip.label}<small>+${f.equip.gain} power</small>` : 'See it in Heroes'}</button></div></div>`;
}
/** The piece leaves the anvil and lands in the middle; the light, the numbers and the blade follow it. */
export function playForged(m: HTMLElement, landed: () => void) {
  const art = m.querySelector<HTMLElement>('.fgr-art')!, img = art.querySelector<HTMLElement>('img')!, from = made; made = null;
  if (quiet() || !from) { m.classList.add('in'); landed(); return; }
  const to = art.getBoundingClientRect(), dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.height / 2 - to.y - to.height / 2, k = from.width / to.width, n = m.querySelector<HTMLElement>('.fgr-pow b')!, N = +n.dataset.n!; n.textContent = '+0';
  img.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k})`, filter: 'brightness(2.6)' }, { transform: `translate(${dx * 0.35}px, ${Math.min(0, dy) - 60}px) scale(${(1 + k) / 2}) rotate(-14deg)`, filter: 'brightness(1.8)', offset: 0.5 }, { transform: 'scale(1.16)', filter: 'brightness(2.4)', offset: 0.84 }, { transform: 'none', filter: 'none' }], { duration: 620, easing: 'cubic-bezier(.4, 0, .3, 1)' });
  setTimeout(() => { if (!m.isConnected) return; m.classList.add('in'); landed(); const t0 = performance.now(), run = (t: number) => { const p = Math.min(1, (t - t0) / 650); n.textContent = `+${Math.round(N * (1 - (1 - p) ** 3))}`; if (p < 1 && m.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run); }, 520);
}
