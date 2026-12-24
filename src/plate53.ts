// v53: the plate, a picture of one hero to keep and show (owner of this file: blogger). Two shapes: a card in the forged frame and
// a tall one for stories. After the figure, the number is the loudest thing on it, because the number is what nobody else has.
import { tr } from './lang/lang';
import { G, type CHero } from './ctx';
import { CLASSES, HERO_POOL, HEROES, shortName, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { castImage } from './cast';
import { sealSVG } from './seal';
import { personOf } from './people';
import { isLegend } from './legends';
import { FLAMES, flamesOf, titleOf } from './flames';
import { placeOf } from './ledger';
import { SPOTS } from './pyre';
import { canShare, copyLink, shareHero } from './share';
import { sfx } from './sound';
import { track } from './analytics';
import { frameOn } from './arena55';

const num = (n: number) => n.toLocaleString('en');
const some = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export type Shape = 'card' | 'story';
const SIZE: Record<Shape, [number, number]> = { card: [1122, 1402], story: [1080, 1920] };
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const UI = (w: number) => (p: number) => `${w} ${p}px "Exo 2"`, DISPLAY = (p: number) => `700 ${p}px Almendra`;

export async function drawPlate(h: CHero, shape: Shape = 'card', frame = frameOn()): Promise<HTMLCanvasElement> {
  const [W, H] = SIZE[shape], card = shape === 'card', c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = W; c.height = H;
  const n = flamesOf(h), gold = n >= FLAMES, p = placeOf(h), col = TIER_COLOR[p?.t ?? h.rarity], sealCol = `color-mix(in srgb, ${col} 70%, #fff)`;
  const [plate, orn, hall, hero, fl, seal] = await Promise.all([card ? load(frame ? `/img/v55/plate-${frame}.webp?v=1` : '/img/v52/plate.webp?v=1') : null, card && frame ? load(`/img/v55/orn-${frame}.webp?v=1`) : null, load('/img/v52/pyre-tall.webp?v=1'), castImage(h), load('/img/v52/flame.webp?v=1'),
    p ? load(`data:image/svg+xml,${encodeURIComponent(sealSVG(p.t, p.n, 400).replace(/<svg (?![^>]*xmlns)/, '<svg xmlns="http://www.w3.org/2000/svg" ').replace('<svg ', `<svg style="color:${sealCol}" `))}`).catch(() => null) : null,
    document.fonts.load('700 60px Almendra'), ...[500, 600, 700].map(w => document.fonts.load(`${w} 30px "Exo 2"`))]);
  const cut = (t: string, w: number) => { while (x.measureText(t).width > w && t.length > 3) t = t.slice(0, -2).trimEnd() + '\u2026'; return t; };
  /** as large as it can be on one line */
  const fit = (t: string, w: number, px: number, min: number, font: (px: number) => string) => { t = tr(t); do { x.font = font(px); px -= 2; } while (px >= min && x.measureText(t).width > w); return cut(t, w); };
  const wrap = (t: string, w: number, max: number) => { const L: string[] = []; let l = ''; for (const s of tr(t).split(' ')) { if (l && x.measureText(`${l} ${s}`).width > w) { L.push(l); l = s; } else l = l ? `${l} ${s}` : s; } if (l) L.push(l); if (L.length > max) { L.length = max; L[max - 1] = cut(`${L[max - 1]}\u2026\u2026`, w); } return L; };
  /** the window the hero stands in, and where the feet and the first words are */
  const w0 = card ? { x: 80, y: 82, w: 962, h: 1052 } : { x: 0, y: 0, w: W, h: H }, feet = card ? 884 : 1190, tall = card ? 768 : 960, top = card ? 944 : 1300;
  if (plate) x.drawImage(plate, 0, 0, W, H);
  // the hall behind the hero, with the flames this hero carries burning in its bowls
  x.save(); if (card) { x.beginPath(); x.roundRect(w0.x, w0.y, w0.w, w0.h, 44); x.clip(); }
  const S = SPOTS.tall, hh = card ? 1500 : 1980, hw = hh * hall.width / hall.height, X = W / 2 - hw / 2, Y = Math.min(w0.y, feet - hh * S.feet[1] / 100), fw = hw * 0.16, fh = fw * fl.height / fl.width; x.drawImage(hall, X, Y, hw, hh);
  const back = x.createRadialGradient(W / 2, feet - tall * 0.55, 0, W / 2, feet - tall * 0.55, tall * 0.62); back.addColorStop(0, `${col}66`); back.addColorStop(1, `${col}00`); x.fillStyle = back; x.fillRect(w0.x, w0.y, w0.w, w0.h);
  S.bowls.slice(0, n).forEach(([bx, by]) => { const cx = X + hw * bx / 100, cy = Y + hh * by / 100, g = x.createRadialGradient(cx, cy - fh / 2, 0, cx, cy - fh / 2, fw * 1.3); g.addColorStop(0, '#ff9a2e66'); g.addColorStop(1, '#ff9a2e00'); x.fillStyle = g; x.fillRect(cx - fw * 1.3, cy - fh / 2 - fw * 1.3, fw * 2.6, fw * 2.6); x.drawImage(fl, cx - fw / 2, cy - fh * 0.96, fw, fh); });
  if (orn) { x.restore(); x.drawImage(orn, 0, 0, W, H); x.save(); x.beginPath(); x.roundRect(w0.x, w0.y, w0.w, w0.h, 44); x.clip(); } // the crest hangs behind the hero
  let th = tall, tw = th * hero.width / hero.height; if (tw > w0.w * 0.96) { th *= w0.w * 0.96 / tw; tw = w0.w * 0.96; }
  x.save(); x.fillStyle = '#000b'; x.filter = 'blur(12px)'; x.beginPath(); x.ellipse(W / 2, feet - 6, tw * 0.36, 24, 0, 0, 7); x.fill(); x.restore();
  x.shadowColor = '#ff9d3a'; x.shadowBlur = n * 9; x.drawImage(hero, W / 2 - tw / 2, feet - th, tw, th); x.shadowBlur = 0;
  const shade = feet - 70, g = x.createLinearGradient(0, shade, 0, w0.y + w0.h); g.addColorStop(0, '#06081200'); g.addColorStop(card ? 0.3 : 0.16, '#060812c8'); g.addColorStop(1, '#060812fa'); x.fillStyle = g; x.fillRect(w0.x, shade, w0.w, w0.y + w0.h - shade);
  x.restore(); // the seal stands by the number it is made of
  if (seal && card) x.drawImage(seal, 122, 1198, 106, 106);
  const shine = x.createLinearGradient(0, top + (card ? 0 : 252) - 70, 0, top + (card ? 0 : 252) + 6); shine.addColorStop(0, '#fff6d6'); shine.addColorStop(0.55, '#ffc247'); shine.addColorStop(1, '#e07b1c');
  if (gold && card) { x.save(); x.strokeStyle = shine; x.lineWidth = 6; x.shadowColor = '#ffb347'; x.shadowBlur = 26; x.beginPath(); x.roundRect(83, 85, 956, 1046, 42); x.stroke(); x.restore(); }

  // who it is
  const one = p && personOf(p.t, p.n), who = one?.hid === h.hid ? one : null, by = who?.byname, name = by ? `${who.name.replace(/,$/, "")}${/^(the|of|from|with|who)\b/i.test(by) ? ', ' : ' '}${by}` : shortName(h.name), wide = card ? 880 : 920;
  const rank = `${isLegend(h.hid) ? 'Legend' : TIER[h.rarity]} ${CLASSES[h.cls].name.toLowerCase()}${p && h.rarity > p.t ? `, born ${TIER[p.t]}` : ''}${titleOf(h) ? `, ${titleOf(h)}` : ''}`;
  const d = h.deed ?? {}, facts = [d.rooms ? some(d.rooms, 'hall') : '', d.guards ? some(d.guards, 'guardian') : '', d.duels ? some(d.duels, 'duel') : '', n ? some(n, 'flame') : ''].filter(Boolean).join(', ');
  const say = who?.vow || HEROES.find(q => q.id === h.hid)?.line || '';
  x.textAlign = 'center'; let y = top;
  /** the number, with what it is a number of beside it (card) or under it (story) */
  const number = (yy: number, px: number) => {
    if (!p) { x.fillStyle = '#fff3d8'; x.fillText(fit((h as { old?: unknown }).old ? 'Drawn before the record began' : 'A Founder, without a number', wide - 60, card ? 54 : 64, 36, UI(600)), W / 2, yy - (card ? 26 : 60)); return; }
    const a = num(p.n), b = `of ${num(HERO_POOL[p.t])} ${TIER[p.t]}`; x.fillStyle = col;
    if (!card) { x.font = UI(700)(px); const wa = x.measureText(a).width, sw = seal ? 184 : 0; x.fillText(a, W / 2 + sw / 2, yy); if (seal) x.drawImage(seal, W / 2 - (wa + sw) / 2, yy - 150, 150, 150); x.fillStyle = '#fff3d8'; x.font = UI(600)(58); x.fillText(b, W / 2, yy + 76); return; }
    x.font = UI(700)(px); const wa = x.measureText(a).width; x.font = UI(600)(50); const wb = x.measureText(b).width, x0 = W / 2 + (seal ? 56 : 0) - (wa + 26 + wb) / 2; x.textAlign = 'left'; x.fillStyle = '#fff3d8'; x.fillText(b, x0 + wa + 26, yy); x.fillStyle = col; x.font = UI(700)(px); x.fillText(a, x0, yy); x.textAlign = 'center';
  };
  if (!card) { number(y + 74, 210); y += 252; }
  x.fillStyle = gold ? shine : '#fff3d8'; x.fillText(fit(name, wide, card ? 84 : 92, 50, DISPLAY), W / 2, y); y += card ? 48 : 58;
  x.fillStyle = `${TIER_COLOR[h.rarity]}`; x.fillText(fit(rank, wide, card ? 38 : 42, 30, UI(600)), W / 2, y); y += card ? 42 : 56;
  x.fillStyle = '#e6e0d3'; x.font = UI(500)(card ? 32 : 38); for (const l of facts ? [fit(facts, wide, card ? 36 : 40, 30, UI(500))] : wrap(say, card ? 840 : 900, 2)) { x.fillText(l, W / 2, y); y += card ? 38 : 48; }
  if (card) { number(1290, 114); x.fillStyle = '#ffd98a'; x.font = UI(600)(28); x.fillText('Riftforge, 10,000 heroes and not one more', W / 2, 1117); }
  else { x.fillStyle = '#ffc247'; x.font = DISPLAY(64); x.fillText('Riftforge', W / 2, 1802); x.fillStyle = '#e6e0d3'; x.font = UI(500)(36); x.fillText('10,000 heroes. Not one more, ever.', W / 2, 1856); }
  return c;
}

/** One picture, ready to save or send. */
async function shot(h: CHero, shape: Shape) {
  const c = await drawPlate(h, shape), b = await new Promise<Blob>((ok, no) => c.toBlob(x => (x ? ok(x) : no(new Error('no picture'))), 'image/jpeg', 0.92));
  const file = new File([b], `riftforge-${shortName(h.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}${shape === 'story' ? '-story' : ''}.jpg`, { type: 'image/jpeg' }); return { file, url: URL.createObjectURL(b) };
}
let drawing = false;
/** Opens the plate: the picture in two shapes, and the ways to show it. */
export async function savePlate(h: CHero, from?: HTMLElement) {
  if (drawing) return; drawing = true;
  try {
    const pics: Partial<Record<Shape, Awaited<ReturnType<typeof shot>>>> = { card: await shot(h, 'card') }; let shape: Shape = 'card';
    if (from && (!from.isConnected || from.classList.contains('closing'))) { URL.revokeObjectURL(pics.card!.url); return; } track('plate_made', { numbered: !!placeOf(h) });
    const name = esc(shortName(h.name)), share = canShare();
    const { m } = sheet('plate', () => { const q = pics[shape] ?? pics.card!, p = placeOf(h);
      return `${closeBtn()}<div class="sh16-body plate53"><h2>${name}</h2>
      <div class="pl-two" role="group" aria-label="Shape of the picture">${(['card', 'story'] as Shape[]).map(s => `<button data-act="shape-${s}" data-shape="${s}" aria-pressed="${s === shape}">${s === 'card' ? 'Card' : 'Story'}</button>`).join('')}</div>
      <div class="pl-pic ${shape}"><img src="${q.url}" alt="Plate of ${name}: ${p ? `${TIER[p.t]} ${num(p.n)} of ${num(HERO_POOL[p.t])}` : `${TIER[h.rarity]}, without a number`}, ${some(flamesOf(h), 'flame')}"></div>
      <div class="pl-act">${share ? '<button class="btn primary big" data-act="share">Share</button>' : ''}<button class="btn ${share ? '' : 'primary big'}" data-act="link">Copy the link</button><a class="btn" data-act="save" href="${q.url}" download="${q.file.name}">Save the picture</a></div>
      <p class="pl-say">${p ? 'The link opens a page about this hero that anyone can see. It shows no name or wallet of yours.' : 'This hero has no number in the record, so the link opens the front page of the game.'}</p></div>`; }, el => {
      el.querySelector('[data-act="share"]')?.addEventListener('click', () => { sfx('tap'); void shareHero(h, (pics[shape] ?? pics.card!).file); });
      el.querySelector('[data-act="link"]')!.addEventListener('click', () => { sfx('tap'); void copyLink(h); });
      el.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(b => b.onclick = async () => { const s = b.dataset.shape as Shape; if (s === shape) return; sfx('tap'); shape = s;
        el.querySelectorAll('[data-shape]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); el.querySelector('.pl-pic')!.className = `pl-pic ${s}${pics[s] ? '' : ' wait'}`;
        try { pics[s] ??= await shot(h, s); } catch { G.toast('The picture could not be drawn. Try again in a moment.', 'warn'); shape = 'card'; }
        if (!el.isConnected || (shape !== s && pics[s])) return; const q = pics[shape]!, i = el.querySelector<HTMLImageElement>('.pl-pic img')!, a = el.querySelector<HTMLAnchorElement>('[data-act="save"]')!;
        i.src = q.url; a.href = q.url; a.download = q.file.name; el.querySelector('.pl-pic')!.className = `pl-pic ${shape}`; el.querySelectorAll<HTMLElement>('[data-shape]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.shape === shape))); });
    });
    const gone = new MutationObserver(() => { if (m.isConnected) return; gone.disconnect(); setTimeout(() => Object.values(pics).forEach(q => URL.revokeObjectURL(q!.url)), 60000); }); gone.observe(document.body, { childList: true });
  } catch (e) { console.warn('plate:', e); G.toast('The plate could not be drawn. Check your connection and try again.', 'warn'); } finally { drawing = false; }
}
