// v69: every tap gets an answer. Three layers, from the smallest up:
//   1. any button: a click under the finger (sound, a short buzz); a button that is off nods and says why, when it knows (data-why).
//   2. an upgrade: "+4 power" rises from what was tapped, the number rolls up, and each quick repeat sounds a little higher.
//   3. a rare moment (a chest, a new rarity, a flame) keeps its own scene elsewhere; nothing here competes with it.
// Under reduced motion the words still appear, but nothing flies or shakes.
import { heardAt, isMuted, setMuted, setTone, sfx, type Cue } from './sound';
import { paintMutes } from './soundset';
import './answer69.css';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no vibration here */ } };
const TAPS = 'button,summary,a[href]';
/** v104: one click, five voices. The main button is the deepest and fullest, a way back is low and soft, a switch is high and
 *  short, a place in the dock sits between, everything else is the click as recorded. */
const TONES: [string, number, number][] = [['.btn.primary, #t-go', 0.84, 1.3], ['.x, .back, [data-x], [data-close], .sp-close', 0.76, 0.85], ['[aria-pressed], [role=tab], [role=switch]', 1.24, 0.9], ['.dock [data-tab]', 0.94, 1.05]];
const toneOf = (b: Element) => TONES.find(t => b.matches(t[0]));

export function initAnswers() {
  // v93: the cyan ring is for whoever walks the page with a keyboard; a finger or a mouse never leaves it on a button
  addEventListener('keydown', e => { if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key !== 'Shift' && !(e.target as Element | null)?.closest?.('input, textarea, select')) document.documentElement.classList.add('keys'); }, true); addEventListener('pointerdown', () => document.documentElement.classList.remove('keys'), true);
  addEventListener('click', e => {
    const b = (e.target as Element | null)?.closest?.(TAPS); if (!b || !e.isTrusted) return;
    const t = performance.now(), v = toneOf(b); buzz(8); setTone(v?.[1] ?? 1, v?.[2]);
    setTimeout(() => { if (heardAt() < t) sfx('tap'); setTone(1); }, 0); // most buttons speak for themselves; the silent ones get the plain click
  }, true);
  // v104: quiet at one press, wherever there is the button for it, and with M on a keyboard
  addEventListener('click', e => { if ((e.target as Element | null)?.closest?.('[data-mute]')) { setMuted(!isMuted()); sfx('tap'); } }, true);
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !(e.target as Element | null)?.closest?.('input, textarea, select, [contenteditable]')) { const own = document.querySelector<HTMLElement>('.hr-pausebox .hr-snd, .sp-voice:not([hidden]), #mute2'); if (own) own.click(); else setMuted(!isMuted()); } }); // a screen with its own words for it keeps them true
  paintMutes();
  // a key held down on a button would press it many times a second: one press, one answer
  addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && (e.target as Element | null)?.closest?.('button')) e.preventDefault(); }, true);
  // a button that is off swallows its click, so the finger going down is what is listened to
  addEventListener('pointerdown', e => {
    const b = (e.target as Element | null)?.closest?.<HTMLElement>('button'); if (!b || !(b as HTMLButtonElement).disabled || b.closest('.hr-side')) return;
    sfx('tap', { rate: 0.72, k: 0.8 }); buzz(14); nod(b); if (b.dataset.why) rise(b, b.dataset.why, 'why');
  }, true);
}
const nod = (b: HTMLElement) => { if (!calm()) b.animate([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], { duration: 240, easing: 'ease-out' }); };

/** Words that rise from a place on the page: what the tap has just brought. */
export function rise(from: Element | DOMRect, text: string, tone: 'gain' | 'luck' | 'why' = 'gain', color?: string) {
  const r = from instanceof Element ? from.getBoundingClientRect() : from; if (!r.width) return;
  document.querySelectorAll('.rise69').forEach(o => { if (tone === 'why' || o.classList.contains('why')) o.remove(); });
  const s = document.createElement('span'); s.className = `rise69 ${tone}`; s.setAttribute('role', 'status'); s.textContent = text; if (color) s.style.setProperty('--c', color);
  document.body.appendChild(s); const put = () => { s.style.left = '8px'; const w = s.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, r.x + r.width / 2 - w / 2)), y = Math.max(8, r.y - Math.max(34, s.offsetHeight + (tone === 'why' ? 8 : 0)));
  s.style.left = `${x}px`; s.style.top = `${y}px`; }; put(); requestAnimationFrame(put); /* another language is longer, and it comes a moment after the words do */ const life = tone === 'gain' ? 950 : 1700;
  if (calm()) { setTimeout(() => s.remove(), life + 400); return; }
  s.animate(tone === 'why' ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }]
    : [{ opacity: 0, transform: 'translateY(14px) scale(.7)' }, { opacity: 1, transform: 'translateY(0) scale(1.14)', offset: 0.16 }, { transform: 'translateY(-4px) scale(1)', offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'translateY(-46px) scale(1)' }], { duration: life, easing: 'ease-out', fill: 'forwards' }).finished.then(() => s.remove(), () => s.remove());
}
/** A number that rolls from what it was to what it is. The page already holds the new one. */
export function roll(el: Element | null | undefined, from: number, to: number) {
  const n = el?.firstChild; if (!el || !n || n.nodeType !== 3 || from === to || calm()) return; const t0 = performance.now(), last = n.textContent!;
  const step = (t: number) => { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / 380); n.textContent = k < 1 ? Math.round(from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString('en') : last; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); el.animate([{ scale: 1 }, { scale: 1.16, color: '#ffe3a0' }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
}

let row = 0, rowAt = 0;
/** The sound of an upgrade: each one bought soon after the last is a step higher, up to six steps. */
export function climb(c: Cue = 'equip') { const t = performance.now(); row = t - rowAt < 1500 ? Math.min(6, row + 1) : 0; rowAt = t; sfx(c, { rate: 1 + row * 0.06 }); buzz(row > 3 ? 22 : 14); }

let asked = '', askedAt = 0;
/** A step that takes Minisol is never bought by a quick hand: the first press only names the price, a second one, after a breath, pays. */
export function minisolYes(b: Element, key: string, n: number): boolean {
  const t = performance.now(), since = t - askedAt; if (asked === key && since > 500 && since < 6000) { asked = ''; b.classList.remove('asks'); return true; }
  asked = key; askedAt = t; /* a press too soon starts the breath again, so drumming on the button never pays */ sfx('tap', { rate: 0.8 }); rise(b, `Press again to pay ${n} Minisol`, 'why');
  b.classList.add('asks'); /* v140: the words fly away, so the button itself stays lit for as long as the second press counts */ setTimeout(() => { if (performance.now() - askedAt > 5900 || asked !== key) b.classList.remove('asks'); }, 6000); return false;
}
/**
 * Hold to repeat: the first tap is the button's own click, a finger that stays buys on, faster and faster, until `buy` says no. A number instead of yes is a pause: a moment worth seeing.
 * The page may be redrawn under the finger, so the pointer is followed on the window.
 */
export function holdBuy(root: ParentNode, sel: string, buy: (b: HTMLElement) => boolean | number) {
  root.querySelectorAll<HTMLElement>(sel).forEach(b => b.addEventListener('pointerdown', e => {
    if (e.button || (b as HTMLButtonElement).disabled) return; let gap = 260, timer = 0, held = false; const x = e.clientX, y = e.clientY;
    const stop = () => { clearTimeout(timer); for (const k of ['pointerup', 'pointercancel', 'blur']) removeEventListener(k, stop); document.removeEventListener('visibilitychange', stop); removeEventListener('pointermove', slid); if (held) { const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 60); } };
    const slid = (m: PointerEvent) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 14) stop(); }; // the finger scrolls
    // the sheet closed or the page hidden under the finger: nothing more is bought
    const over = b.closest('.modal'), live = () => !document.hidden && (over ? over.isConnected && !over.classList.contains('closing') : !document.querySelector('.modal')) && !!document.querySelector(sel);
    const go = () => { const more = live() && buy(b); if (!more) return; held = true; gap = typeof more === 'number' ? 260 : Math.max(90, gap * 0.86); timer = window.setTimeout(go, typeof more === 'number' ? more : gap); };
    timer = window.setTimeout(go, 420); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, stop); document.addEventListener('visibilitychange', stop); addEventListener('pointermove', slid);
  }));
  root.querySelectorAll<HTMLElement>(sel).forEach(b => b.addEventListener('contextmenu', e => e.preventDefault()));
}
