// v55: the language of everything written. The game goes on writing English; this module turns each text that appears into the chosen
// language before it is painted, and keeps the English one next to it, so a switch works at once and nothing in the game has to know.
// English loads nothing and watches nothing. Another language is one file (src/lang/<code>/*.json, joined by vite.config.ts).
// A new text needs no work here: run `node src/lang/extract.mjs` and translate what it adds. translate="no" keeps a part as it is.
import { load } from 'virtual:rf-langs';
import { matcher } from './match';
import './lang.css';

export const LANGS: [code: string, name: string][] = [['en', 'English'], ['uk', 'Українська'], ['fr', 'Français'], ['it', 'Italiano'], ['pl', 'Polski'], ['zh', '中文'], ['de', 'Deutsch'], ['es', 'Español'], ['pt', 'Português'], ['tr', 'Türkçe'], ['ja', '日本語']];
/** The ones that can be chosen: English and every language whose files are complete. */
export const ready = () => LANGS.filter(([c]) => c === 'en' || c in load);
const KEY = 'riftforge-lang', ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'data-max', 'aria-valuetext'], SOME = ATTRS.map(a => `[${a}]`).join(',');
let now = 'en', say: ReturnType<typeof matcher> | null = null, eye: MutationObserver | null = null;
interface Kept { en: string; out: string }
const texts = new WeakMap<Text, Kept>(), attrs = new WeakMap<Element, Record<string, Kept>>();

export const lang = () => now;
/** A text in the chosen language, for what is drawn or timed instead of written into the page. */
export const tr = (s: string) => (say ? say(s) : s);

/** The text in front of this node, up to where its block begins: "<b>3</b> heroes". */
const front = (n: Node) => () => { let s = '', x: Node | null = n; for (let i = 0; x && i < 6 && !/\d/.test(s); i++) { while (x && !x.previousSibling && x.parentElement && /^(B|I|SPAN|EM|STRONG|SMALL)$/.test(x.parentElement.tagName)) x = x.parentElement; x = x?.previousSibling ?? null; if (x) s = (x.textContent ?? '') + s; } return s; };
const off = (e: Element | null) => !e || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(e.tagName) || !!e.closest('[translate=no]');
function text(n: Text) {
  const k = texts.get(n); if (k && n.data === k.out) return; const en = n.data; if (!say || !/[A-Za-z]|\d[.,]\d/.test(en) || off(n.parentElement)) { if (k) texts.delete(n); return; }
  const out = say(en, front(n)); if (out === en) { if (k) texts.delete(n); return; } texts.set(n, { en, out }); n.data = out;
}
function marks(e: Element) {
  const m = attrs.get(e); for (const a of ATTRS) { const v = e.getAttribute(a); if (!v || v === m?.[a]?.out || !say) continue; const out = say(v); if (out !== v && !off(e)) { (attrs.get(e) ?? attrs.set(e, {}).get(e)!)[a] = { en: v, out }; e.setAttribute(a, out); } }
}
function all(root: Node) {
  if (root instanceof Text) { text(root); return; } if (!(root instanceof Element)) return;
  if (root.matches(SOME)) marks(root); root.querySelectorAll(SOME).forEach(marks); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) text(w.currentNode as Text);
}
/** Everything back to English, from what was kept. */
function undo() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode as Text, k = texts.get(n); if (k && n.data === k.out) n.data = k.en; texts.delete(n); }
  document.querySelectorAll(SOME).forEach(e => { const m = attrs.get(e); if (m) for (const [a, k] of Object.entries(m)) if (e.getAttribute(a) === k.out) e.setAttribute(a, k.en); attrs.delete(e); });
}
function watch() {
  eye ??= new MutationObserver(l => {
    for (const r of l) { if (r.type === 'characterData') text(r.target as Text); else if (r.type === 'attributes') marks(r.target as Element); else r.addedNodes.forEach(n => { if (n.isConnected) all(n); }); }
    eye!.takeRecords(); // our own changes; nothing else can have happened in between
  });
  eye.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); all(document.body);
}
/** What is painted on a canvas (names over foes, damage words) asks the same book. */
let painted = false;
function paint() {
  if (painted || typeof CanvasRenderingContext2D === 'undefined') return; painted = true; const P = CanvasRenderingContext2D.prototype, { fillText, strokeText, measureText } = P;
  P.fillText = function (t, x, y, w) { if (w === undefined) fillText.call(this, tr(t), x, y); else fillText.call(this, tr(t), x, y, w); };
  P.strokeText = function (t, x, y, w) { if (w === undefined) strokeText.call(this, tr(t), x, y); else strokeText.call(this, tr(t), x, y, w); };
  P.measureText = function (t) { return measureText.call(this, tr(t)); };
}
async function use(code: string) {
  const book = code === 'en' ? null : (await load[code]()).default; eye?.disconnect(); if (document.body) undo();
  now = code; say = book && matcher(code, book); document.documentElement.lang = code; if (!say) return;
  // a canvas does not fetch a font by itself: ask for the letters of this alphabet before the first word is drawn
  const letters = { uk: 'Жґ', pl: 'łę', tr: 'ğş' }[code]; if (letters) for (const f of ['500 20px "Exo 2"', '600 20px "Exo 2"', '700 20px "Exo 2"', '700 20px Almendra']) void document.fonts?.load(f, letters);
  paint(); watch();
}
/** The language of the last visit; at the first one what the browser asks for, if the game speaks it. */
export async function startLang() {
  let c = ''; try { c = new URLSearchParams(location.search).get('lang') ?? localStorage.getItem(KEY) ?? ''; } catch { /* no storage */ }
  const can = ready().map(l => l[0]); if (!can.includes(c)) c = navigator.languages?.map(l => l.slice(0, 2).toLowerCase()).find(l => can.includes(l)) ?? 'en';
  if (c !== 'en') try { await use(c); } catch { /* the file did not come: English is always there */ }
}
/** Chosen in the profile. False when the file could not be loaded; the old language then stays. */
export async function setLang(code: string) { try { await use(code); } catch { return false; } try { localStorage.setItem(KEY, code); } catch { /* until the page closes */ } dispatchEvent(new Event('rf-lang')); return true; }
