// v92: a finger that shows the next press, for a player who does not read. It waits until the screen has been still for a
// moment, points at one button at a time, goes away with the first touch, and never comes back for a button once used.
// Only a base founded after v92 sees it (S.flags.hands). The run has its own hand (handHTML in rift.ts).
import { G } from './ctx';
import './hand91.css';

const HAND = '<svg class="h91-f" viewBox="0 0 64 72" aria-hidden="true"><path d="M24 6c4 0 7 3 7 7v18l3-1c3-1 6 0 7 3 3-2 7-1 8 3 4-1 7 1 7 5v12c0 11-7 17-18 17-8 0-12-3-16-9L10 45c-2-3-1-6 1-8s6-2 8 1l-2-1V13c0-4 3-7 7-7z" fill="#fff3d6" stroke="#1b2230" stroke-width="4" stroke-linejoin="round"/><path d="M31 31v10M41 34v8M49 38v7" stroke="#1b2230" stroke-width="3" stroke-linecap="round"/></svg>';
/** kind: tap (a press), drag (a thumb that pulls), up (the way forward) */
export const handHTML = (kind: 'tap' | 'drag' | 'up') => kind === 'up' ? '<span class="h91 up" aria-hidden="true"><i></i><i></i><i></i></span>' : `<span class="h91 ${kind}" aria-hidden="true"><i></i>${HAND}</span>`;

interface Point { id: string; sel: string; /** how many times it may be shown before it gives up */ max?: number; /** the screen it belongs to, when that screen hides all the others */ in?: string; ok?: () => boolean }
const list: Point[] = [];
/** Points in the order of their importance: the first one in sight is shown. */
export const points = (...p: Point[]) => { list.push(...p); };

const IDLE = 2200; let last = Date.now(), el: HTMLElement | null = null, at: HTMLElement | null = null, id = '', sel = '', raf = 0, told = 0;
const key = (i: string) => `h91-${i}`, seen = (i: string) => +(G.S.flags[key(i)] ?? 0);
const inSight = (b: HTMLElement) => { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (!r.width || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const t = document.elementFromPoint(x, y); return !!t && (b === t || b.contains(t)); };
function hide() { cancelAnimationFrame(raf); el?.remove(); el = at = null; }
function follow() { if (!el || !at) return; const r = at.getBoundingClientRect(); if (!at.isConnected || !r.width) { hide(); return; } el.style.transform = `translate(${Math.round(r.x + r.width * (r.width > 160 ? 0.72 : 0.5))}px, ${Math.round(r.y + r.height * 0.55)}px)`; raf = requestAnimationFrame(follow); }
function look() {
  if (document.hidden || !G.S?.flags.hands) return;
  if (at) { if (!at.isConnected || !at.matches(sel) || (at as HTMLButtonElement).disabled || !inSight(at)) hide(); /* v157: a fighter whose power went off, or who fell, is pointed at no more */ return; }
  if (Date.now() - last < IDLE || document.querySelector('.holdrun, .story-play')) return;
  const ring = !!document.querySelector('.b5');
  for (const p of list) { if (ring !== (p.in === '.b5') || seen(p.id) >= (p.max ?? 3) || p.ok && !p.ok()) continue;
    const b = [...document.querySelectorAll<HTMLElement>(p.sel)].find(x => !(x as HTMLButtonElement).disabled && x.getAttribute('aria-disabled') !== 'true' && inSight(x)); if (!b) continue;
    at = b; id = p.id; sel = p.sel; if (told !== last) { told = last; G.S.flags[key(id)] = seen(id) + 1; G.save(); } /* a redraw under the hand is not a second showing */ el = document.createElement('div'); el.className = 'h91-at'; el.innerHTML = handHTML('tap'); document.body.append(el); follow(); return; }
}
/** Call once at the start. fresh: this base has not been in the Rift yet. */
export function startHands(fresh: boolean) {
  if (fresh) G.S.flags.hands = true; if (!G.S.flags.hands) return;
  for (const e of ['pointerdown', 'keydown', 'wheel'] as const) addEventListener(e, ev => { last = Date.now(); if (at && e === 'pointerdown' && at.contains(ev.target as Node)) { G.S.flags[key(id)] = 99; G.save(); } hide(); }, { capture: true, passive: true });
  setInterval(look, 500);
}
