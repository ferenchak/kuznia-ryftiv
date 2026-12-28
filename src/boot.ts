// Entry point. Two layouts:
// - Browser (landscape window at least 900 x 540, wider than 6:5): the game runs at a fixed 1600 x 900 design size inside
//   an iframe "stage" that is scaled uniformly to fit the window, letterboxed on a blurred key-art backdrop. Inside the
//   frame the viewport really is 1600 x 900, so media queries, vh units, position: fixed and pointer coordinates
//   (three.js raycasts, drags) all work in stage pixels with no maths in the game code.
// - Phone, portrait tablet, small window: the full-viewport layout, unchanged.
// ?stage=0 forces the full-viewport layout (handy for tests), ?stage=1 forces the stage.
import { startLang } from './lang/lang';
/** v154: the picture index.html shows while the code is on its way. */
const shut = () => document.getElementById('door')?.remove();
const STAGE_W = 1600, STAGE_H = 900;
const q = new URLSearchParams(location.search);
const force = q.get('stage');
const inFrame = (() => { try { return self !== top; } catch { return true; } })();
// Hysteresis: the stage needs 900 x 560 and 1.25:1 to start, and only goes below 860 x 520 or 1.15:1, so a window
// dragged around the threshold does not flip layouts back and forth.
const wantStage = (now: boolean) => now
  ? innerWidth >= 860 && innerHeight >= 520 && innerWidth / innerHeight >= 1.15
  : innerWidth >= 900 && innerHeight >= 560 && innerWidth / innerHeight >= 1.25;
// A layout switch reloads the page; never in the middle of a run, a dialog or the title screen.
const busy = (d: Document | null | undefined) => !!d?.querySelector('.holdrun, .modal, .title, .story-play');
// Phones and tablets resize all the time (address bar, keyboard): there the layout is checked on rotation only.
const coarse = matchMedia('(pointer: coarse)').matches;
/** Calls `check` after resizes settle (or on rotation on touch screens). When the switch is wanted but the game is busy,
 *  checks again every second until the run or dialog is over, then reloads. */
function watchLayout(wanted: () => boolean, doc: () => Document | null | undefined, onResize?: () => void) {
  let tm = 0, poll = 0;
  const check = () => {
    if (!wanted()) { clearInterval(poll); poll = 0; return; }
    if (!busy(doc())) { location.reload(); return; }
    if (!poll) poll = window.setInterval(check, 1000); // skipped during a run: look again when it ends
  };
  addEventListener('resize', () => { onResize?.(); if (coarse) return; clearTimeout(tm); tm = window.setTimeout(check, 500); });
  addEventListener('orientationchange', () => { clearTimeout(tm); tm = window.setTimeout(check, 500); });
}

if (inFrame || force === '0' || (force !== '1' && !wantStage(false))) {
  if (inFrame) {
    document.documentElement.classList.add('in-stage');
    // Wallet extensions inject into the top page; lend the frame the same provider objects (same origin).
    const w = window as unknown as Record<string, unknown>, t = top as unknown as Record<string, unknown>;
    for (const k of ['phantom', 'solana']) if (!(k in w)) Object.defineProperty(w, k, { configurable: true, get: () => { try { return t[k]; } catch { return undefined; } } });
  } else if (force !== '0') watchLayout(() => wantStage(false), () => document);
  // the language first, so that nothing English flashes by; English itself costs nothing
  void startLang().then(() => import('./main')).then(shut);
} else {
  const css = document.createElement('style');
  css.textContent = `
    html, body { margin: 0; height: 100%; overflow: hidden; background: #0d1118; }
    .stage-bd { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
    .stage-bd img { position: absolute; inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); object-fit: cover; filter: blur(22px) saturate(.8) brightness(.55); }
    .stage-bd::after { content: ''; position: absolute; inset: 0; background: radial-gradient(120% 90% at 50% 50%, transparent 40%, #0d1118d9 100%); }
    .stage-box { position: fixed; overflow: hidden; border-radius: 6px; background: #12161d; box-shadow: 0 0 0 1px #ffffff14, 0 24px 80px #000000b3; }
    .stage-frame { position: absolute; left: 0; top: 0; width: ${STAGE_W}px; height: ${STAGE_H}px; border: 0; transform-origin: 0 0; display: block; background: #12161d; }
    @media (forced-colors: active) { .stage-box { border: 1px solid CanvasText; } }`;
  document.head.appendChild(css);
  const bd = document.createElement('div'); bd.className = 'stage-bd'; bd.setAttribute('aria-hidden', 'true');
  bd.innerHTML = '<img alt="" src="/img/v53/title-wide.webp?v=1" decoding="async">';
  const box = document.createElement('div'); box.className = 'stage-box';
  const fr = document.createElement('iframe'); fr.className = 'stage-frame'; fr.title = 'Riftforge';
  fr.setAttribute('allow', 'autoplay; fullscreen; clipboard-write; web-share');
  fr.src = location.pathname + location.search + location.hash;
  box.appendChild(fr);
  const app = document.getElementById('app'); app?.remove();
  document.body.append(bd, box); shut();
  const fit = () => {
    const s = Math.min(innerWidth / STAGE_W, innerHeight / STAGE_H);
    const w = Math.round(STAGE_W * s), h = Math.round(STAGE_H * s);
    Object.assign(box.style, { width: `${w}px`, height: `${h}px`, left: `${Math.floor((innerWidth - w) / 2)}px`, top: `${Math.floor((innerHeight - h) / 2)}px` });
    fr.style.transform = `scale(${w / STAGE_W})`;
    document.documentElement.style.setProperty('--stage-scale', String(s));
  };
  fit();
  if (force !== '1') watchLayout(() => !wantStage(true), () => fr.contentDocument, fit);
  else addEventListener('resize', fit);
  // A click on the backdrop gives the keyboard back to the game; keys pressed before that are passed into the frame.
  // (after the browser's own mousedown focus, which would otherwise move focus back to the top page's body)
  document.addEventListener('pointerdown', () => setTimeout(() => fr.focus(), 0));
  const forward = (e: KeyboardEvent) => {
    const d = fr.contentDocument; if (!d) return;
    const t = d.activeElement ?? d.body; if (!t) return;
    const w = fr.contentWindow as (Window & typeof globalThis) | null; if (!w) return;
    const ev = new w.KeyboardEvent(e.type, { key: e.key, code: e.code, keyCode: e.keyCode, repeat: e.repeat, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, bubbles: true, cancelable: true });
    if (!t.dispatchEvent(ev)) e.preventDefault();
    if (e.type === 'keydown') fr.focus();
  };
  document.addEventListener('keydown', forward); document.addEventListener('keyup', forward);
  // Keyboard goes straight to the game; the frame keeps the address bar's #tab in step.
  fr.addEventListener('load', () => {
    fr.focus();
    try { fr.contentWindow!.addEventListener('hashchange', () => history.replaceState(null, '', fr.contentWindow!.location.hash)); } catch { /* cross-origin */ }
  });
}
