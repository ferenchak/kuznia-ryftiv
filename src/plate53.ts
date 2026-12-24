// v53: the plate, a picture of one hero to keep and show (owner of this file: blogger).
import { G, type CHero } from './ctx';
import { CLASSES, HERO_POOL, shortName, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { castImage } from './cast';
import { isLegend } from './legends';
import { FLAMES, flamesOf, standing, titleOf } from './flames';
import { SPOTS } from './pyre';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en');
const some = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;


// ---------- the plate ----------
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function drawPlate(h: CHero): Promise<HTMLCanvasElement> {
  const W = 1122, H = 1402, c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = W; c.height = H;
  const n = flamesOf(h), gold = n >= FLAMES;
  const [plate, hall, hero, fl] = await Promise.all([load('/img/v52/plate.webp?v=1'), load('/img/v52/pyre-tall.webp?v=1'), castImage(h), load('/img/v52/flame.webp?v=1'), document.fonts.load('700 60px Almendra'), document.fonts.load('600 30px "Exo 2"')]);
  const cut = (t: string, w: number) => { while (x.measureText(t).width > w && t.length > 3) t = t.slice(0, -2).trimEnd() + '\u2026'; return t; };
  /** as large as it can be on one line */
  const fit = (t: string, w: number, px: number, min: number, font: (px: number) => string) => { do { x.font = font(px); px -= 2; } while (px >= min && x.measureText(t).width > w); return cut(t, w); };
  x.drawImage(plate, 0, 0, W, H);
  // the hall behind the hero, inside the frame's window, with the flames this hero carries burning in its bowls
  x.save(); x.beginPath(); x.roundRect(80, 82, 962, 1052, 44); x.clip();
  const s = 1052 / (hall.height * 0.7), hw = hall.width * s, hh = hall.height * s, X = W / 2 - hw / 2, Y = 82 - hh * 0.045; x.drawImage(hall, X, Y, hw, hh);
  const S = SPOTS.tall, fw = hw * 0.16, fh = fw * fl.height / fl.width;
  S.bowls.slice(0, n).forEach(([bx, by]) => { const cx = X + hw * bx / 100, cy = Y + hh * by / 100, g = x.createRadialGradient(cx, cy - fh / 2, 0, cx, cy - fh / 2, fw * 1.3); g.addColorStop(0, '#ff9a2e66'); g.addColorStop(1, '#ff9a2e00'); x.fillStyle = g; x.fillRect(cx - fw * 1.3, cy - fh / 2 - fw * 1.3, fw * 2.6, fw * 2.6); x.drawImage(fl, cx - fw / 2, cy - fh * 0.96, fw, fh); });
  const feet = Y + hh * S.feet[1] / 100, th = hh * 0.43, tw = th * hero.width / hero.height;
  x.save(); x.fillStyle = '#000b'; x.filter = 'blur(12px)'; x.beginPath(); x.ellipse(W / 2, feet - 6, 190, 22, 0, 0, 7); x.fill(); x.restore();
  x.shadowColor = '#ff9d3a'; x.shadowBlur = n * 9; x.drawImage(hero, W / 2 - tw / 2, feet - th, tw, th); x.shadowBlur = 0;
  const g = x.createLinearGradient(0, 860, 0, 1134); g.addColorStop(0, '#06081200'); g.addColorStop(0.4, '#060812c4'); g.addColorStop(1, '#060812f5'); x.fillStyle = g; x.fillRect(80, 82, 962, 1052); x.restore();
  const shine = x.createLinearGradient(0, 910, 0, 990); shine.addColorStop(0, '#fff6d6'); shine.addColorStop(0.55, '#ffc247'); shine.addColorStop(1, '#e07b1c');
  if (gold) { x.strokeStyle = shine; x.lineWidth = 6; x.shadowColor = '#ffb347'; x.shadowBlur = 26; x.beginPath(); x.roundRect(83, 85, 956, 1046, 42); x.stroke(); x.shadowBlur = 0; }
  x.textAlign = 'center'; x.fillStyle = gold ? shine : '#fff3d8'; x.fillText(fit(shortName(h.name), 880, 92, 56, p => `700 ${p}px Almendra`), W / 2, 984);
  x.fillStyle = TIER_COLOR[h.rarity]; x.fillText(fit(`${isLegend(h.hid) ? 'Legend' : TIER[h.rarity]} ${CLASSES[h.cls].name.toLowerCase()}${titleOf(h) ? `, ${titleOf(h)}` : ''}`, 880, 44, 34, p => `600 ${p}px "Exo 2"`), W / 2, 1040);
  const d = h.deed ?? {}, facts = [d.rooms ? some(d.rooms, 'hall') : '', d.guards ? some(d.guards, 'guardian') : '', d.duels ? some(d.duels, 'duel') : '', n ? some(n, 'flame') : ''].filter(Boolean);
  x.fillStyle = '#e6e0d3'; x.fillText(fit(facts.length ? facts.join(', ') : `Power ${num(G.heroPower(h))}`, 880, 44, 34, p => `500 ${p}px "Exo 2"`), W / 2, 1096);
  x.fillStyle = '#ece3d0'; x.fillText(fit(h.born ? `Number ${num(h.born.n)} of ${num(HERO_POOL[h.born.t])} ${TIER[h.born.t]}` : `Standing ${num(standing(h).all)}`, 860, 48, 36, p => `600 ${p}px "Exo 2"`), W / 2, 1267);
  return c;
}
let drawing = false;
export async function savePlate(h: CHero, from?: HTMLElement) {
  if (drawing) return; drawing = true;
  try {
    const c = await drawPlate(h), name = `riftforge-${shortName(h.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`, url = c.toDataURL('image/png'); if (from && (!from.isConnected || from.classList.contains('closing'))) return; track('plate_made', {});
    sheet('plate', () => `${closeBtn()}<div class="sh16-body plate52"><h2>${esc(shortName(h.name))}</h2><img src="${url}" alt="Plate of ${esc(shortName(h.name))}: ${TIER[h.rarity]}, ${flamesOf(h)} flames"><div class="sh16-act"><a class="btn primary" href="${url}" download="${name}">Save the picture</a></div></div>`, () => { /* the link does it all */ });
  } catch { G.toast('The plate could not be drawn. Check your connection and try again.', 'warn'); } finally { drawing = false; }
}
