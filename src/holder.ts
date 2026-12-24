// v52: what owning a hero means, on the hero's own card and on the guild's roll. The numbers come from flames.ts.
// The plate is a picture of the hero with its number, flames and deeds, drawn on the player's device, to keep or show.
import { G, type CHero } from './ctx';
import { CLASSES, HERO_POOL, shortName, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { isLegend } from './legends';
import { ashNumbers, FLAME, flameCap, FLAMES, flamesOf, daysHeld, nextFlame, nextTitle, originOf, POOL_ALL, rollOf, snapshot, standing, titleOf, underOath } from './flames';
import { flameRow, openPyre, SPOTS } from './pyre';
import { sfx } from './sound';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en');
const some = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

/** Next to the rarity strip: the flames it carries and the way to the Pyre. */
export function flameStrip(h: CHero) {
  const n = flamesOf(h), next = nextFlame(h);
  return `<button class="rs42 pyre52" data-act="pyre" style="--tc:#ffb02e"><span>${n ? `<b>${FLAME[n - 1].name}</b>` : '<b>No flame yet</b>'}${flameRow(h)}<small>${next ? `Next: ${FLAME[next.n].name}. ${FLAME[next.n].text}` : n >= FLAMES ? 'Carries all five.' : `Room for ${flameCap(h)} at ${TIER[h.rarity]}.`}</small></span><em>To the Pyre</em></button>`;
}
const oathWord = (on: boolean) => on ? 'Under oath' : 'Put under oath';
function deedLines(h: CHero) {
  const d = h.deed ?? {}, L: string[] = [];
  if (d.rooms) L.push(`Cleared <b>${some(d.rooms, 'hall')}</b>${d.deep ? `, down to floor ${d.deep}` : ''}.`);
  if (d.guards) L.push(`Brought down <b>${some(d.guards, 'guardian')}</b>.`);
  if (d.duels) L.push(`Won <b>${some(d.duels, 'duel')}</b> in the Oath Ring.`);
  return L;
}
export function recordHTML(h: CHero) {
  const t = titleOf(h), L = deedLines(h), kin = [...new Set((h.kin ?? []).slice().reverse())], s = standing(h), oath = underOath(h), nt = nextTitle(h), days = daysHeld(h);
  return `<section class="rec52" aria-label="Record"><div class="rec-h"><h3>${t || 'Record'}</h3><button class="rec-s" data-act="roll" aria-label="Standing ${num(s.all)}. What it is made of">Standing <b>${num(s.all)}</b></button></div>
    <p>${originOf(h)}${days ? ` ${some(days, 'day')} with you.` : ''}</p>${L.length ? `<p>${L.join(' ')}</p>` : '<p>No deeds yet. The first run writes the first line.</p>'}
    ${kin.length ? `<div class="rec-kin"><span>${kin.slice(0, 7).map(k => `<i>${faceImg({ cls: 'smith', hid: k })}</i>`).join('')}</span><p>${some((h.kin ?? []).length, 'hero gave themselves', 'heroes gave themselves')} for ${esc(shortName(h.name))}. Their deeds are counted here.</p></div>` : ''}
    ${nt ? `<p class="rec-n">${nt}.</p>` : ''}
    <div class="rec-a"><button class="btn sm" data-act="oath" role="switch" aria-checked="${oath}">${G.svg(oath ? '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' : '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', 17)}${oathWord(oath)}</button><button class="btn sm" data-act="plate">See the plate</button></div></section>`;
}
export function bindHolder(m: HTMLElement, h: CHero, shut: () => void) {
  const on = (k: string, f: () => void) => m.querySelector<HTMLButtonElement>(`[data-act="${k}"]`)?.addEventListener('click', f);
  on('pyre', () => { sfx('tap'); if (G.onExped(h.id) || G.listed(h.id)) { G.toast(`${shortName(h.name)} is ${G.listed(h.id) ? 'on sale' : 'away'}. The Pyre waits until they are home.`); return; } shut(); setTimeout(() => openPyre(h.id), 240); });
  on('roll', () => { sfx('tap'); rollSheet(); });
  on('oath', () => { h.keep = !underOath(h); G.save(); sfx('tap'); const b = m.querySelector('[data-act="oath"]'); b?.setAttribute('aria-checked', String(h.keep)); if (b?.lastChild) b.lastChild.textContent = oathWord(h.keep); G.render(); G.toast(h.keep ? `${shortName(h.name)} is under oath. Nothing can use them up.` : `The oath is lifted. ${shortName(h.name)} can be burned now.`); });
  on('plate', () => { void savePlate(h, m); });
}

// ---------- the guild's roll ----------
const NONE = 'This is a prototype on a test network. Standing is a count of what you own and did, not money, and no reward is promised for it.';
export function rollSheet() {
  track('roll_opened', {}); let allRoll = false;
  sheet('roll', () => { const r = rollOf(), all = r.reduce((a, x) => a + x.s.all, 0), ash = ashNumbers(), left = G.S.pool.reduce((a, b) => a + b, 0);
    return `${closeBtn()}<div class="sh16-body roll52"><h2>The roll</h2>
    <p class="roll-t">Your guild stands at <b>${num(all)}</b> with ${some(r.length, 'hero', 'heroes')}.</p>
    <ol>${r.slice(0, allRoll ? r.length : 6).map(({ h, s }) => `<li style="--tc:${TIER_COLOR[h.rarity]}"><button data-open="${h.id}" aria-label="${esc(shortName(h.name))}, standing ${num(s.all)}"><i>${faceImg(h)}</i><span><b>${esc(shortName(h.name))}${flameRow(h, false)}</b><small>${titleOf(h) || (h.born ? `${TIER[h.born.t]} number ${num(h.born.n)}` : isLegend(h.hid) ? 'Legend' : TIER[h.rarity])}</small></span><em>${num(s.all)}</em></button></li>`).join('')}</ol>${r.length > 6 && !allRoll ? `<button class="btn" data-act="all">Show all ${r.length}</button>` : ''}
    <h3>What makes standing</h3><ul class="roll-w"><li><b>Rarity</b>From 10 for a Common to 1,500 for a Legendary, and twice that for a Legend.</li><li><b>Flames</b>50 for the first, 4,600 for all five.</li><li><b>Deeds</b>One for ten halls, two for a duel won, five for a guardian, up to 1,000.</li><li><b>Time</b>Each day with you counts one, and one more for each step of rarity, for a year.</li></ul>
    <h3>The ten thousand</h3><div class="roll-ash"><img src="/img/v52/ash.webp?v=1" alt="" width="112" height="41"><p>${num(HERO_POOL.reduce((a, b) => a + b, 0))} numbered heroes, never more. ${num(left)} still sleep in chests, ${num(POOL_ALL - left)} were drawn${ash ? `, and ${some(ash, 'number is', 'numbers are')} ash for good` : ''}. Every hero burned makes the rest rarer.</p></div>
    <p class="sh16-line">${NONE}</p><div class="sh16-act"><button class="btn" data-act="copy">Copy the roll as text</button></div></div>`; }, m => {
    m.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(b => b.onclick = () => { sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (!document.querySelector('.sh16-hero')) setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.open })), 240); else { document.querySelectorAll<HTMLButtonElement>('.sh16-hero [data-close]').forEach(x => x.click()); setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.open })), 260); } });
    m.querySelector<HTMLButtonElement>('[data-act="all"]')?.addEventListener('click', () => { allRoll = true; G.render(); m.querySelectorAll<HTMLElement>('[data-open]')[6]?.focus(); });
    m.querySelector<HTMLButtonElement>('[data-act="copy"]')?.addEventListener('click', async () => { const t = JSON.stringify(snapshot(), null, 1); try { await navigator.clipboard.writeText(t); G.toast('The roll is copied: heroes, numbers and deeds, nothing about you.'); } catch { G.toast('The browser did not let the game copy. Try again after a tap.', 'warn'); } });
  });
}

// ---------- the plate ----------
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function drawPlate(h: CHero): Promise<HTMLCanvasElement> {
  const W = 1122, H = 1402, c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = W; c.height = H;
  const n = flamesOf(h), gold = n >= FLAMES;
  const [plate, hall, hero, fl] = await Promise.all([load('/img/v52/plate.webp?v=1'), load('/img/v52/pyre-tall.webp?v=1'), load(G.ART(G.heroCut(h, false).replace(/^h-/, 'c-'))), load('/img/v52/flame.webp?v=1'), document.fonts.load('700 60px Almendra'), document.fonts.load('600 30px "Exo 2"')]);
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
