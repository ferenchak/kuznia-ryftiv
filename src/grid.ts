// v16: one grid for heroes, inventory and the market. Tiles are art first: a tier-coloured inlay on the bottom edge,
// a short name, one small fact. Columns follow the grid's own width (container query in v16screens.css):
// 3 on a 360-390 px phone, 4 at 430, 5 on tablets, 6 to 8 in the 1600 x 900 desktop stage.
import './v16screens.css';
import { G } from './ctx';

/** Art image that loads only when it scrolls near (bindArt fades it in; a missing file leaves the fallback glyph). */
export const limg = (n: string, cls = '', alt = '') => `<img class="${cls}" data-art loading="lazy" src="${G.ART(n)}" alt="${alt}" decoding="async" draggable="false">`;
export const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const coin = (n: number) => `<span class="g16-price"><i class="coin" aria-hidden="true"></i><b>${n.toLocaleString('en')}</b></span>`;

export interface Tile {
  /** data attribute that opens this tile's sheet, e.g. data-hero="h1" */
  open: string;
  label: string;
  art: string;
  name: string;
  fact?: string;
  tc: string;
  /** step on the one rarity scale, 0 Common to 4 Legendary (data.ts TIER): drawn as 1 to 5 pips, so rarity never rests on colour alone */
  tier?: number;
  locked?: boolean;
  mark?: string;
  foot?: string;
  cls?: string;
}
/** 1 to 5 small diamonds in the rarity colour: the non-colour cue for rarity, the same on every screen. */
export const pipsHTML = (tier: number) => `<span class="g17-pips" aria-hidden="true">${'<i></i>'.repeat(Math.max(0, Math.min(4, tier)) + 1)}</span>`;
// v17 round 3: compact tiles. The name sits on the art (a dark scrim at the bottom), the fact on the same line, the
// rarity as a 3 px bar plus pips. A tile is about 30% shorter, so three rows of heroes fit on a 390 px phone.
export function tileHTML(t: Tile) {
  return `<li class="gt g17 ${t.locked ? 'lk' : ''} ${t.cls ?? ''}" style="--tc:${t.tc}">
    <button class="gt-hit" ${t.open} aria-label="${esc(t.label)}"><span class="gt-art">${t.art}${t.mark ?? ''}${t.locked ? `<span class="gt-lock" aria-hidden="true">${G.svg(G.ICON.lock, 14)}</span>` : ''}
      <span class="g17-cap">${(t.tier !== undefined && !t.locked) || t.fact ? `<span class="g17-top">${t.tier !== undefined && !t.locked ? pipsHTML(t.tier) : '<i></i>'}${t.fact ? `<small>${t.fact}</small>` : ''}</span>` : ''}<b class="g17-name">${t.name}</b></span></span></button>${t.foot ?? ''}</li>`;
}
/** Class marks for hero tiles (16 px, top left): one simple shape per trade. */
export const CLASS_GLYPH: Record<string, string> = {
  smith: '<path d="M4 9h10l2-3h4v5h-4l-2-2M9 9v11"/>',
  hacker: '<path d="M8 4L4 12l4 8M16 4l4 8-4 8M13 5l-2 14"/>',
  hunter: '<path d="M6 3c8 3 8 15 0 18M6 3v18M3 12h17M17 9l3 3-3 3"/>',
  oracle: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  warden: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  medic: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  scout: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
};
/** sq: in the raid squad, drawn as a cyan ring round the mark (the label says it too). */
export const classMark = (cls: string, name: string, sq = false) => `<span class="g17-cls ${sq ? 'sq' : ''}" title="${esc(name)}" aria-hidden="true">${G.svg(CLASS_GLYPH[cls] ?? CLASS_GLYPH.warden, 14)}</span>`;
export function gridHTML(tiles: Tile[], label: string, empty: string) {
  return tiles.length ? `<div class="g16-wrap"><ul class="g16" aria-label="${label}">${tiles.map(tileHTML).join('')}</ul></div>` : `<p class="g16-empty">${empty}</p>`;
}

/** Segmented control. ids are stable so render() can put the focus back on the pressed one. */
export function segHTML(id: string, opts: [string, string][], on: string, label: string) {
  return `<div class="seg16" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button id="${id}-${v}" data-seg="${id}" data-v="${v}" aria-pressed="${v === on}">${l}</button>`).join('')}</div>`;
}
/** Toggle chips (rarity and the like). Each carries its colour as a small swatch, not as text colour. */
export function chipsHTML(id: string, opts: [string, string, string][], on: Set<string>, label: string) {
  return `<div class="chips16" role="group" aria-label="${label}">${opts.map(([v, l, c]) => `<button id="${id}-${v}" class="c16" data-chip="${id}" data-v="${v}" aria-pressed="${on.has(v)}" style="--tc:${c}"><i aria-hidden="true"></i>${l}</button>`).join('')}</div>`;
}
export function selectHTML(id: string, opts: [string, string][], on: string, label: string) {
  return `<label class="sel16"><span class="sr">${label}</span><select id="${id}" aria-label="${label}">${opts.map(([v, l]) => `<option value="${v}" ${v === on ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
}

/** Wires the filter controls inside root to a handler; the handler changes module state and re-renders. */
export function bindFilters(root: ParentNode, on: (kind: 'seg' | 'chip' | 'sel', id: string, v: string) => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-seg]').forEach(b => b.onclick = () => on('seg', b.dataset.seg!, b.dataset.v!));
  root.querySelectorAll<HTMLButtonElement>('[data-chip]').forEach(b => b.onclick = () => on('chip', b.dataset.chip!, b.dataset.v!));
  root.querySelectorAll<HTMLSelectElement>('.sel16 select').forEach(s => s.onchange = () => on('sel', s.id, s.value));
}
export const toggle = (set: Set<string>, v: string) => { if (set.has(v)) set.delete(v); else set.add(v); };

// ---------- sheets ----------
// A sheet is a modal (main's modal(): inert page, focus inside, focus back on close) that slides up on phones and
// sits centred in the desktop stage. Its body is a function, so a render() anywhere (gear picker, level up) refreshes it.
let live: { m: HTMLElement; body: () => string; bind: (m: HTMLElement) => void } | null = null;
export function sheet(cls: string, body: () => string, bind: (m: HTMLElement) => void) {
  const m = G.modal(`<div class="panel sh16 sh16-${cls}" role="document">${body()}</div>`);
  m.classList.add('m16');
  const under = live; // a sheet opened over another gives the live redraw back when it closes
  const close = () => { if (live?.m === m) live = under && under.m !== m && under.m.isConnected && !under.m.classList.contains('closing') ? under : null; G.closeModal(m); };
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  m.addEventListener('click', e => { if (e.target === m) close(); });
  const wire = () => { m.querySelectorAll<HTMLElement>('[data-close]').forEach(b => b.onclick = close); bind(m); };
  live = { m, body, bind: () => wire() };
  wire();
  return { m, close };
}
/** Called after every render (main's bind): redraws the open sheet so its numbers match the state. */
export function refreshSheet() {
  if (!live) return;
  const { m, body, bind } = live;
  if (!m.isConnected || m.classList.contains('closing')) { live = null; return; }
  const p = m.querySelector<HTMLElement>('.sh16'); if (!p) return;
  if (p.querySelector('.m3d.ready')) return; // a turning 3D model stays; its sheet has nothing that changes
  if (document.activeElement instanceof HTMLInputElement && p.contains(document.activeElement)) return; // never wipe a price being typed
  const ae = document.activeElement as HTMLElement | null, key = ae && p.contains(ae) ? ae.id || ae.dataset.act || '' : '';
  p.innerHTML = body(); G.bindArt(p); bind(m);
  if (key) (p.querySelector<HTMLElement>(`#${CSS.escape(key)}`) ?? p.querySelector<HTMLElement>(`[data-act="${key}"]`))?.focus({ preventScroll: true });
}
export const closeBtn = () => `<button class="iconbtn x" data-close aria-label="Close">${G.svg(G.ICON.close, 18)}</button>`;

/** Fallback glyphs drawn under the painted art, so a tile never looks empty while art loads or when a file is missing. */
export const GLYPH: Record<string, string> = {
  weapon: '<path d="M15 3h6v6L10.5 17 7 13.5zM4.5 12.5l7 7M8 16l-4.5 4.5"/>',
  armor: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  amulet: '<circle cx="12" cy="14" r="5"/><path d="M7 3l5 6 5-6"/>',
  tool: '<path d="M5 5h11l3 3v4H5zM10 12h4v9h-4z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  chest: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3"/>',
  ore: '<path d="M6 9l6-5 6 5-2 10H8z"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  scroll: '<path d="M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4"/>',
  dust: '<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  glass: '<path d="M12 2l7 7-7 13L5 9z"/><path d="M5 9h14M12 2v20"/>',
};
export const glyph = (k: string) => `<span class="g16-gl" aria-hidden="true">${G.svg(GLYPH[k] ?? GLYPH.ore, 30)}</span>`;
import './v16fix.css';
import './v17town.css';
import './v18.css';
import './v20.css';
import './v28town.css';
