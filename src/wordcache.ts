// v43: short words over the fight (damage numbers, "Slowed") as small ready pictures. Setting a font on a canvas makes the
// browser look the whole style up again; with a dozen numbers in the air that was half of a frame's work on a phone.
import { lang } from './lang/lang';
interface Word { cv: HTMLCanvasElement; w: number; h: number }
const FINE = 3, CAP = 240, kept = new Map<string, Word>();
let ready = !document.fonts; void document.fonts?.load('700 20px "Exo 2"').then(() => { ready = true; kept.clear(); }, () => { ready = true; });

/** Draws `txt` centred on x with its baseline on y. Sizes in the canvas's own units. */
export function word(ctx: CanvasRenderingContext2D, txt: string, x: number, y: number, size: number, fill: string, stroke: string, line: number) {
  const key = `${lang()}${txt}|${size}|${fill}|${stroke}|${line}`; let k = kept.get(key);
  if (!k) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d')!, font = `700 ${size}px "Exo 2", sans-serif`; c.font = font;
    const w = Math.ceil(c.measureText(txt).width + line * 2 + 2), h = Math.ceil(size * 1.5 + line * 2);
    cv.width = w * FINE; cv.height = h * FINE; c.scale(FINE, FINE); c.font = font; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = stroke; c.lineWidth = line;
    c.strokeText(txt, w / 2, line + size); c.fillStyle = fill; c.fillText(txt, w / 2, line + size); k = { cv, w, h };
    if (kept.size >= CAP) kept.delete(kept.keys().next().value!); // the oldest one goes
    if (ready) kept.set(key, k);
  } else { kept.delete(key); kept.set(key, k); }
  ctx.drawImage(k.cv, x - k.w / 2, y - line - size, k.w, k.h);
}
