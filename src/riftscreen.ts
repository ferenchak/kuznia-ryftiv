// v17: the Rift main screen. All tunnels in a row, one in front of the hero; swipe or the arrows to walk the row.
// Side columns of round buttons (patrol, quick patrol, tasks on the left; endless and raids on the right; gifts live in Town),
// the floor's chest rail and the Start button below. main.ts builds the model (all game state lives there);
// this file only draws it and wires the taps, so switching tunnels never re-renders the screen or the 3D hero.
import './v17rift.css';
import { roomPicture } from './rooms47';
import { worldShard } from './worlds';
import { closeBtn, sheet } from './grid';
import { fmtN } from './econ';

export interface RsChest { id: string; at: number; what: string; /** the same as icons, for the line under the rail */ brings: string; state: 'done' | 'ready' | ''; pos: number }
export interface RsFloor {
  d: number; name: string; line?: string; /** v50: the star it circles; none until the map is known */ star?: { id: string; name: string }; art: string; best: number; rooms: number; rec: number; fill: number; chests: RsChest[];
  locked: boolean; /** v51: it pays a chest again today */ again?: boolean; /** v158: pages of its tale found, of five */ tale?: number; lock: string; // why it is locked, in one sentence
}
export interface RsSide { key: string; label: string; aria: string; icon: string; badge?: boolean; ring?: number; ember?: boolean; /** what it is, in a few words */ say?: string; /** v129: what this run mostly brings, as pictures */ pay?: string[] }
export interface RsModel {
  floors: RsFloor[]; cur: number; first: boolean;
  hero?: { name: string; power: number; cut: string };
  canRaise: boolean;
  /** the other run modes and the day's extras, behind one quiet button above Start */
  modes?: RsSide[];
  /** only while the hero is tired: why the next run pays less */ pay?: string;
  start: { afford: boolean; cost: number; wait: string };
  left: RsSide[]; right: RsSide[];
}
export interface RsDeps { svg: (d: string, s?: number) => string; lock: string; bolt: string }
export interface RsActions {
  floor(d: number): void; tale(d: number): void; map(d: number): void; start(): void; hero(): void; claim(id: string): void; raise(): void; gear(): void;
  side(key: string): void; locked(msg: string): void; mountHero(host: HTMLElement): void; art(scope: ParentNode): void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

// v17 round 3: the header is the floor number, the name and one line of lore (tap it for the rest). The best room is
// a chip on the arch's crown, so the tunnel gets the height.
function info(f: RsFloor) {
  return `<button class="rs-no ${f.star ? 'rs-map' : ''}" data-rs-map ${f.star ? '' : 'disabled'} aria-label="Floor ${f.d}${f.star ? `, ${esc(f.star.name)}. Open the star map` : ''}">${f.star ? `<img src="${worldShard(f.d, true)}" alt="" width="40" height="40">${esc(f.star.name)}<span>Floor ${f.d}</span>` : `Floor ${f.d}`}</button><h1 class="rs-name">${esc(f.name)}</h1>`;
}
function best(f: RsFloor, first: boolean) {
  const t = f.locked ? '' : first ? 'Ten rooms, a guardian in the last' : f.best >= f.rooms ? `Cleared, ${f.rooms} of ${f.rooms}` : f.best ? `Best ${f.best} of ${f.rooms}` : 'Not entered yet';
  return t ? `<span class="rs-best">${f.again && f.tale ? '' /* v163: the ticks above say "cleared"; three texts ran off a phone */ : t}${f.again ? `<b class="rs-again"${f.tale ? ' style="margin:0"' : ''}>A chest again today</b>` : ''}</span>${f.tale && !first ? `<button type="button" class="rs-tale" data-rs-tale aria-label="The tale of this floor, ${f.tale} of 5 pages found. Read">Tale, ${f.tale} of 5</button>` : ''}` : '';
}
// Power against the floor's suggested power: green when it is enough, ember when it is not. The hero is on screen,
// so the name is only in the label.
/** v128: far below what the floor asks for: the lit button is the one that helps, and Start steps back. */
const weak = (m: RsModel, f: RsFloor) => !m.first && m.canRaise && !!m.hero && m.hero.power < f.rec * .6;
function pow(m: RsModel, f: RsFloor) {
  const h = m.hero; if (!h) return '';
  const low = h.power < f.rec;
  // v20: no hero stands in the tunnel art (the owner: it popped from 2D to 3D with broken shadows); the pill carries the
  // hero's face and opens the picker.
  return `<button class="rs-pow ${low ? 'low' : 'ok'}" id="rv-hero" aria-label="${esc(h.name)}: power ${h.power}, this floor asks for ${f.rec}${low ? ', so foes will be tougher' : ''}. Change hero"><span class="rs-face" aria-hidden="true">${h.cut}</span><span class="rs-pv">Power <b>${fmtN(h.power)}</b></span><span class="rs-pa">Advised <b>${fmtN(f.rec)}</b></span></button>${low && m.canRaise ? `<button class="rs-gearb rs-raise${weak(m, f) ? ' lit' : ''}" data-rs-raise>Get stronger</button>` : `<button class="rs-gearb" data-rs-gear aria-label="Gear: each hero's own weapon and armour"><img class="rs-pic" src="/img/v40/ri-gear.webp?v=1" alt="" width="24" height="24" decoding="async"><span>Gear</span></button>`}`;
}
const TICK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5 9-11"/></svg>';
/** v43: one line under the rail says what a chest holds and how far it is. The next chest first; a tap on another asks for that one. */
function chestLine(f: RsFloor, c?: RsChest) {
  const left = c ? c.at - f.best : 0;
  return `<p class="rs-cl ${c?.state ?? ''}" aria-live="polite">${!c ? 'Every chest of this floor is open.' : `<b>${c.state === 'ready' ? 'Yours' : c.state === 'done' ? 'Taken' : f.best ? `${left} ${left === 1 ? 'room' : 'rooms'}` : `Room ${c.at}`}</b><span class="rs-vh">${esc(c.what)}</span><span aria-hidden="true">${c.brings}</span>`}</p>`;
}
// The ten-room first run can only reach the chests at rooms 5 and 10: the rail shows those two, at half and full.
function rail(f: RsFloor, first = false) {
  const chests = first ? f.chests.filter(c => c.at <= 10).map(c => ({ ...c, pos: c.at * 10 })) : f.chests;
  const fill = first ? Math.min(100, f.best * 10) : f.fill;
  const next = chests.find(c => !c.state)?.id; // the next chest to reach gets a brass glow
  if (f.locked) return `<p class="rs-why">${esc(f.lock)}</p>`;
  return `<div class="rs-rail ${first ? 'short' : ''}"><span class="rs-fill" aria-hidden="true"><i style="width:${fill}%"></i></span>${chests.map((c, i) =>
    `<button class="rs-chest ${c.state} ${c.id === next ? 'next' : ''}" style="--at:${c.pos}%" data-ms="${c.id}" aria-label="Room ${c.at} chest, ${esc(c.what)}. ${c.state === 'done' ? 'Claimed' : c.state === 'ready' ? 'Tap to claim' : `Reach room ${c.at}`}"><img src="/img/v44/chest-${i === chests.length - 1 && chests.length > 1 ? 'hero' : i ? 'gear' : 'res'}${c.state === 'done' ? '-open' : ''}-s.webp?v=1" alt="" width="48" height="48" decoding="async" draggable="false"><small aria-hidden="true">${c.state === 'done' ? TICK : c.at}</small></button>`).join('')}</div>${chestLine(f, chests.find(c => c.state === 'ready') ?? chests.find(c => c.id === next))}`;
}
function go(m: RsModel, f: RsFloor, d: RsDeps) {
  const bolt = `<span class="rs-cost">${d.bolt}${m.start.cost}</span>`;
  if (f.locked) return `<button class="btn secondary big rs-start lk" id="rs-start" aria-disabled="true" aria-label="Locked. ${esc(f.lock)}">${d.svg(d.lock, 20)}Locked</button>`;
  if (m.first) return `<button class="btn primary big rs-start" id="rs-start" aria-label="Start. The first run is free">Start<small>First run is free</small></button>`;
  if (m.start.afford) return `<button class="btn ${weak(m, f) ? 'secondary' : 'primary'} big rs-start" id="rs-start" aria-label="Start. Costs ${m.start.cost} energy">Start${bolt}</button>${m.pay ? `<p class="rs-pay">${m.pay}</p>` : ''}`;
  return `<button class="btn secondary big rs-start wait" id="rs-start" aria-label="Not enough energy: ${m.start.cost} in ${m.start.wait}. Refill">Refill<small>${m.start.cost} energy in ${m.start.wait}</small></button>`;
}
/** v47: the tunnels are seen through the arches of a photographed hall (its openings are cut out), so they have real stone around them */
function tunnel(f: RsFloor, i: number, cur: number, d: RsDeps) {
  return `<div class="rw-slide ${i === cur ? 'on' : ''} ${f.locked ? 'locked' : ''}" data-i="${i}" aria-hidden="${i !== cur}"><img class="rw-far" ${Math.abs(i - cur) > 1 ? `data-far="${f.art}"` : `src="${f.art}"`} alt="" decoding="async" draggable="false">${f.locked ? `<span class="rw-lock">${d.svg(d.lock, 34)}</span>` : ''}</div>`;
}
const besides = (m: RsModel, cur: number, d: RsDeps) => [-1, 1].map(k => { const f = m.floors[cur + k]; return `<span class="rw-win ${k < 0 ? 'l' : 'r'} ${f?.locked ? 'locked' : ''}" ${f ? `data-rs-step="${k}"` : ''}>${f ? `<img class="rw-far" src="${f.art}" alt="" decoding="async" draggable="false">${f.locked ? `<span class="rw-lock">${d.svg(d.lock, 26)}</span>` : ''}` : ''}</span>`; }).join('');
function side(s: RsSide) {
  return `<button class="rs-sb ${s.ember ? 'ember' : ''}" data-rs-side="${s.key}" aria-label="${esc(s.aria)}">
    <span class="rs-disc" ${s.ring !== undefined ? `style="--ring:${Math.round(s.ring * 100)}%"` : ''}>${s.ring !== undefined ? '<i class="rs-ring" aria-hidden="true"></i>' : ''}${s.icon}</span>
    <span class="rs-sl">${s.label}</span>${s.badge ? '<b class="rs-dot" aria-hidden="true"></b>' : ''}</button>`;
}

export function riftScreen(m: RsModel, d: RsDeps) {
  const f = m.floors[m.cur], many = m.floors.length > 1;
  return `<section class="rs ${m.first ? 'first' : ''}" style="--n:${m.floors.length}" aria-roledescription="Rift tunnels">
    <header class="rs-info" aria-live="polite">${info(f)}</header>
    ${m.left.length ? `<nav class="rs-side l" aria-label="Patrol and tasks">${m.left.map(side).join('')}</nav>` : ''}
    ${m.right.length ? `<nav class="rs-side r" aria-label="Modes and tasks">${m.right.map(side).join('')}</nav>` : ''}
    <div class="rs-stage rw"><div class="rw-room"><div class="rw-beside" aria-hidden="true">${besides(m, m.cur, d)}</div>
      <div class="rw-win m"><div class="rw-strip" style="--i:${m.cur}">${m.floors.map((x, i) => tunnel(x, i, m.cur, d)).join('')}</div></div>
      ${roomPicture('rift', 'rw-pic')}<span class="rw-light" aria-hidden="true"><img src="${f.art}" alt="" decoding="async" draggable="false"></span></div>
    <div class="rw-ui"><div class="rs-bestrow">${best(f, m.first)}</div><div class="rs-deeprow">${deepest(m, m.cur)}</div>
      ${many ? `<button class="rs-arrow l" data-rs-step="-1" aria-label="Previous floor" ${m.cur <= 0 ? 'disabled' : ''}>${d.svg('<path d="M15 5l-7 7 7 7"/>', 22)}</button>
      <button class="rs-arrow r" data-rs-step="1" aria-label="Next floor" ${m.cur >= m.floors.length - 1 ? 'disabled' : ''}>${d.svg('<path d="M9 5l7 7-7 7"/>', 22)}</button>` : ''}
      <div class="rs-powrow">${pow(m, f)}</div>
    </div></div>
    <div class="rs-track">${rail(f, m.first)}</div>
    ${m.modes?.length ? `<div class="rs-modes"><button class="rs-mode" data-rs-more aria-haspopup="dialog">Other runs${m.modes.some(s => s.badge) ? '<b class="rs-dot" aria-hidden="true"></b>' : ''}</button></div>` : ''}
    <div class="rs-go">${go(m, f, d)}</div>
  </section>`;
}

/** v51: thirty tunnels are a long walk: one tap back to the deepest open one. */
function deepest(m: RsModel, cur: number) {
  const i = m.floors.filter(f => !f.locked).length - 1; return Math.abs(cur - i) > 2 ? `<button class="rs-deep" data-rs-deep="${i}">To the deepest, floor ${i + 1}</button>` : '';
}
/** v84: everything beside the floor itself, one line each, behind one button. */
function moreSheet(m: RsModel, a: RsActions) {
  const { close } = sheet('rsmore', () => `${closeBtn()}<div class="sh16-body"><h2>Other runs</h2><ul class="rs-list">${m.modes!.map(s => `<li><button data-rs-side="${s.key}" aria-label="${esc(s.aria)}"><i>${s.icon}</i><span><b>${s.label}</b><small>${s.say ?? ''}</small></span>${s.pay ? `<em class="rs-pay" aria-hidden="true">${s.pay.map(k => `<img src="/img/${k === 'shard' ? 'v62/shard' : k === 'laurel' ? 'v55/laurel' : `v44/${k}`}.webp?v=1" alt="">`).join('')}</em>` : ''}${s.badge ? '<b class="rs-dot" aria-hidden="true"></b>' : ''}</button></li>`).join('')}</ul></div>`, el =>
    el.querySelectorAll<HTMLButtonElement>('[data-rs-side]').forEach(b => b.onclick = () => { close(); setTimeout(() => a.side(b.dataset.rsSide!), 260); }));
}
export function bindRift(root: ParentNode, m: RsModel, d: RsDeps, a: RsActions) {
  const sec = root.querySelector<HTMLElement>('.rs'); if (!sec) return;
  const strip = sec.querySelector<HTMLElement>('.rw-strip')!, stage = sec.querySelector<HTMLElement>('.rs-stage')!;
  let cur = m.cur;
  const show = (i: number) => {
    i = Math.max(0, Math.min(m.floors.length - 1, i)); if (i === cur) { strip.style.setProperty('--dx', '0px'); return; }
    cur = i; const f = m.floors[i];
    strip.style.setProperty('--i', String(i)); strip.style.setProperty('--dx', '0px');
    strip.querySelectorAll<HTMLElement>('.rw-slide').forEach((s, k) => { const im = s.querySelector<HTMLImageElement>('[data-far]'); if (im && Math.abs(k - i) <= 1) { im.src = im.dataset.far!; delete im.dataset.far; } s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', String(k !== i)); });
    sec.querySelector('.rs-info')!.innerHTML = info(f);
    sec.querySelector('.rs-bestrow')!.innerHTML = best(f, m.first);
    sec.querySelector('.rs-deeprow')!.innerHTML = deepest(m, i);
    sec.querySelector('.rs-powrow')!.innerHTML = pow(m, f);
    sec.querySelector('.rs-track')!.innerHTML = rail(f, m.first);
    sec.querySelector('.rw-beside')!.innerHTML = besides(m, i, d); const light = sec.querySelector<HTMLImageElement>('.rw-light img'); if (light) light.src = f.art;
    sec.querySelector('.rs-go')!.innerHTML = go(m, f, d);
    a.art(sec.querySelector('.rs-powrow')!);
    sec.querySelectorAll<HTMLButtonElement>('[data-rs-step]').forEach(b => b.disabled = +b.dataset.rsStep! < 0 ? i <= 0 : i >= m.floors.length - 1);
    a.floor(f.d);
  };
  // one delegated listener: the parts below the tunnel are redrawn on every switch
  let swiped = false;
  sec.addEventListener('click', e => {
    if (swiped) { swiped = false; e.preventDefault(); e.stopPropagation(); return; }
    const t = e.target as HTMLElement, f = m.floors[cur];
    const step = t.closest<HTMLElement>('[data-rs-step]'); if (step) { show(cur + +step.dataset.rsStep!); return; }
    const dp = t.closest<HTMLElement>('[data-rs-deep]'); if (dp) { show(+dp.dataset.rsDeep!); sec.querySelector<HTMLElement>('#rs-start')?.focus({ preventScroll: true }); return; }
    const ch = t.closest<HTMLElement>('[data-ms]'); if (ch) { if (ch.classList.contains('ready')) a.claim(ch.dataset.ms!); else { const c = f.chests.find(x => x.id === ch.dataset.ms), ln = sec.querySelector('.rs-cl'); if (c && ln) { ln.outerHTML = chestLine(f, c); sec.querySelector('.rs-cl')!.classList.add('asked'); } sec.querySelectorAll('.rs-chest').forEach(x => x.classList.toggle('sel', x === ch)); } return; }
    if (t.closest('[data-rs-raise]')) { a.raise(); return; }
    if (t.closest('[data-rs-tale]')) { a.tale(f.d); return; }
    if (t.closest('[data-rs-map]')) { a.map(f.d); return; }
    if (t.closest('[data-rs-gear]')) { a.gear(); return; }
    if (t.closest('[data-rs-more]')) { moreSheet(m, a); return; }
    const sb = t.closest<HTMLElement>('[data-rs-side]'); if (sb) { a.side(sb.dataset.rsSide!); return; }
    if (t.closest('#rs-start')) { if (f.locked) a.locked(f.lock); else a.start(); return; }
    if (t.closest('#rv-hero')) { a.hero(); return; }
  }, true);
  sec.addEventListener('keydown', e => {
    if ((e.target as HTMLElement).closest('input, select, textarea')) return;
    if (e.key === 'ArrowLeft') { show(cur - 1); e.preventDefault(); } else if (e.key === 'ArrowRight') { show(cur + 1); e.preventDefault(); }
    else if (e.key === 'Home') { show(0); e.preventDefault(); } else if (e.key === 'End') { show(m.floors.filter(f => !f.locked).length - 1); e.preventDefault(); }
  });
  // swipe: the strip follows the finger, and past a third of a tunnel it walks one step
  if (m.floors.length < 2) return;
  let x0 = 0, y0 = 0, id = -1, horiz: boolean | null = null;
  stage.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; horiz = null; });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (horiz === null && Math.hypot(dx, dy) > 8) { horiz = Math.abs(dx) > Math.abs(dy); if (horiz) { strip.classList.add('drag'); stage.setPointerCapture(id); } }
    if (horiz) strip.style.setProperty('--dx', `${dx}px`);
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return; id = -1; strip.classList.remove('drag');
    if (!horiz) return;
    const dx = e.clientX - x0, w = strip.querySelector<HTMLElement>('.rw-slide')!.offsetWidth;
    swiped = Math.abs(dx) > 8;
    if (Math.abs(dx) > Math.min(70, w / 3)) show(cur + (dx < 0 ? 1 : -1)); else strip.style.setProperty('--dx', '0px');
    setTimeout(() => { swiped = false; }, 50);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
}
