// v52: what owning a hero means, on the hero's own card and on the guild's roll. The numbers come from flames.ts.
// The plate is a picture of the hero with its number, flames and deeds, drawn on the player's device, to keep or show.
import { G, type CHero } from './ctx';
import { CLASSES, HERO_POOL, shortName, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { isLegend } from './legends';
import { ashNumbers, FLAME, flameCap, FLAMES, flamesOf, daysHeld, nextFlame, nextTitle, originOf, POOL_ALL, rollOf, snapshot, standing, titleOf, underOath } from './flames';
import { flameRow, openPyre } from './pyre';
import { sfx } from './sound';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en');
const some = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

/** Next to the rarity strip: the flames it carries and the way to the Pyre. */
export function flameStrip(h: CHero) {
  const n = flamesOf(h), next = nextFlame(h);
  return `<button class="rs42 pyre52" data-act="pyre" style="--tc:#ffb02e"><span>${n ? `<b>${FLAME[n - 1].name}</b>` : '<b>No flame yet</b>'}${flameRow(h)}<small>${next ? `Next: ${FLAME[next.n].name}. ${FLAME[next.n].text}` : n >= FLAMES ? 'Carries all five.' : `Room for ${flameCap(h)} at ${TIER[h.rarity]}.`}</small></span><em>To the Pyre</em></button>`;
}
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
    ${kin.length ? `<div class="rec-kin"><span>${kin.slice(0, 7).map(k => `<i>${faceImg({ cls: 'smith', hid: k })}</i>`).join('')}</span><p>${some((h.kin ?? []).length, 'hero burned', 'heroes burned')} for ${esc(shortName(h.name))}. Their deeds are counted here.</p></div>` : ''}
    ${nt ? `<p class="rec-n">${nt}.</p>` : ''}
    <div class="rec-a"><button class="btn sm" data-act="oath" role="switch" aria-checked="${oath}">${G.svg(oath ? '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' : '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', 17)}${oath ? 'Under oath' : 'Put under oath'}</button><button class="btn sm" data-act="plate">Save the plate</button></div></section>`;
}
export function bindHolder(m: HTMLElement, h: CHero, shut: () => void) {
  const on = (k: string, f: () => void) => m.querySelector<HTMLButtonElement>(`[data-act="${k}"]`)?.addEventListener('click', f);
  on('pyre', () => { sfx('tap'); shut(); setTimeout(() => openPyre(h.id), 240); });
  on('roll', () => { sfx('tap'); rollSheet(); });
  on('oath', () => { h.keep = !underOath(h); G.save(); sfx('tap'); G.render(); G.toast(h.keep ? `${shortName(h.name)} is under oath. Nothing can use them up.` : `The oath is lifted. ${shortName(h.name)} can be burned now.`); });
  on('plate', () => { void savePlate(h); });
}

// ---------- the guild's roll ----------
const NONE = 'This is a prototype on a test network. Standing is a count of what you own and did, not money, and no reward is promised for it.';
export function rollSheet() {
  track('roll_opened', {});
  sheet('roll', () => { const r = rollOf(), all = r.reduce((a, x) => a + x.s.all, 0), ash = ashNumbers(), left = G.S.pool.reduce((a, b) => a + b, 0);
    return `${closeBtn()}<div class="sh16-body roll52"><h2>The roll</h2>
    <p class="roll-t">Your guild stands at <b>${num(all)}</b> with ${some(r.length, 'hero', 'heroes')}.</p>
    <ol>${r.map(({ h, s }) => `<li style="--tc:${TIER_COLOR[h.rarity]}"><button data-open="${h.id}" aria-label="${esc(shortName(h.name))}, standing ${num(s.all)}"><i>${faceImg(h)}</i><span><b>${esc(shortName(h.name))}${flameRow(h, false)}</b><small>${titleOf(h) || (h.born ? `${TIER[h.born.t]} number ${num(h.born.n)}` : isLegend(h.hid) ? 'Legend' : TIER[h.rarity])}</small></span><em>${num(s.all)}</em></button></li>`).join('')}</ol>
    <h3>What makes standing</h3><ul class="roll-w"><li><b>Rarity</b>From 10 for a Common to 1,500 for a Legendary, and twice that for a Legend.</li><li><b>Flames</b>50 for the first, 4,600 for all five.</li><li><b>Deeds</b>One for ten halls, two for a duel won, five for a guardian, up to 1,000.</li><li><b>Time</b>Each day with you counts one, and one more for each step of rarity, for a year.</li></ul>
    <h3>The ten thousand</h3><div class="roll-ash"><img src="/img/v52/ash.webp?v=1" alt="" width="112" height="41"><p>${num(HERO_POOL.reduce((a, b) => a + b, 0))} numbered heroes, never more. ${num(left)} still sleep in chests, ${num(POOL_ALL - left)} were drawn${ash ? `, and ${some(ash, 'number is', 'numbers are')} ash for good` : ''}. Every hero burned makes the rest rarer.</p></div>
    <p class="sh16-line">${NONE}</p><div class="sh16-act"><button class="btn" data-act="copy">Copy the roll as text</button></div></div>`; }, m => {
    m.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(b => b.onclick = () => { sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (!document.querySelector('.sh16-hero')) setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.open })), 240); else { document.querySelectorAll<HTMLButtonElement>('.sh16-hero [data-close]').forEach(x => x.click()); setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.open })), 260); } });
    m.querySelector<HTMLButtonElement>('[data-act="copy"]')?.addEventListener('click', async () => { const t = JSON.stringify(snapshot(), null, 1); try { await navigator.clipboard.writeText(t); G.toast('The roll is copied: heroes, numbers and deeds, nothing about you.'); } catch { G.toast('The browser did not let the game copy. Try again after a tap.', 'warn'); } });
  });
}

// ---------- the plate ----------
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const flamePath = new Path2D('M11 0c1 6 9 10 9 19a9 10 0 0 1-18 1c0-5 3-6 4-11 2 2 3 4 3 6 2-4 3-9 2-15z');
export async function drawPlate(h: CHero): Promise<HTMLCanvasElement> {
  const W = 1122, H = 1402, c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = W; c.height = H;
  const [plate, hall, hero] = await Promise.all([load('/img/v52/plate.webp?v=1'), load('/img/v52/pyre-tall.webp?v=1'), load(G.ART(G.heroCut(h, false).replace(/^h-/, 'c-'))), document.fonts.load('700 60px Almendra'), document.fonts.load('600 30px "Exo 2"')]);
  const cut = (t: string, w: number) => { while (x.measureText(t).width > w && t.length > 3) t = t.slice(0, -2).trimEnd() + '\u2026'; return t; };
  x.drawImage(plate, 0, 0, W, H);
  // the hall behind the hero, inside the frame's window
  x.save(); x.beginPath(); x.roundRect(80, 82, 962, 1052, 44); x.clip(); const s = 1052 / (hall.height * 0.7); x.drawImage(hall, W / 2 - hall.width * s / 2, 82 - hall.height * s * 0.06, hall.width * s, hall.height * s);
  const g = x.createLinearGradient(0, 620, 0, 1134); g.addColorStop(0, '#06081200'); g.addColorStop(0.55, '#060812b0'); g.addColorStop(1, '#060812f2'); 
  const hh = 760, hw = hh * hero.width / hero.height, by = 920; x.save(); x.fillStyle = '#000a'; x.filter = 'blur(14px)'; x.beginPath(); x.ellipse(W / 2, by - 8, 210, 26, 0, 0, 7); x.fill(); x.restore();
  x.shadowColor = flamesOf(h) ? '#ffb347' : '#0008'; x.shadowBlur = 12 + 10 * flamesOf(h); x.drawImage(hero, W / 2 - hw / 2, by - hh, hw, hh); x.shadowBlur = 0; x.fillStyle = g; x.fillRect(80, 82, 962, 1052); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#fff3d8'; x.font = '700 78px Almendra'; x.fillText(cut(shortName(h.name), 900), W / 2, 958);
  x.font = '600 36px "Exo 2"'; x.fillStyle = TIER_COLOR[h.rarity]; x.fillText(`${isLegend(h.hid) ? 'Legend' : TIER[h.rarity]} ${CLASSES[h.cls].name.toLowerCase()}${titleOf(h) ? `, ${titleOf(h)}` : ''}`, W / 2, 1006);
  const d = h.deed ?? {}, facts = [d.rooms ? some(d.rooms, 'hall') : '', d.guards ? some(d.guards, 'guardian') : '', d.duels ? some(d.duels, 'duel') : '', h.kin?.length ? `${num(h.kin.length)} burned for them` : ''].filter(Boolean);
  x.fillStyle = '#d9d3c6'; x.font = '500 32px "Exo 2"'; x.fillText(cut(facts.length ? facts.join(', ') : `Power ${num(G.heroPower(h))}`, 860), W / 2, 1050);
  const n = flamesOf(h); for (let i = 0; i < FLAMES; i++) { x.save(); x.translate(W / 2 + (i - 2) * 48 - 16, 1070); x.scale(1.45, 1.45); const f = x.createLinearGradient(0, 0, 0, 30); f.addColorStop(0, '#fff0c0'); f.addColorStop(0.55, '#ffb02e'); f.addColorStop(1, '#f0731a'); x.fillStyle = i < n ? f : '#ffffff2e'; x.fill(flamePath); x.restore(); }
  x.fillStyle = '#ece3d0'; x.font = '600 38px "Exo 2"'; x.fillText(cut(h.born ? `Number ${num(h.born.n)} of ${num(HERO_POOL[h.born.t])} ${TIER[h.born.t]}` : `Standing ${num(standing(h).all)}`, 880), W / 2, 1264);
  return c;
}
async function savePlate(h: CHero) {
  try {
    const c = await drawPlate(h), name = `riftforge-${shortName(h.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`, url = c.toDataURL('image/png'); track('plate_made', {});
    sheet('plate', () => `${closeBtn()}<div class="sh16-body plate52"><h2>${esc(shortName(h.name))}</h2><img src="${url}" alt="Plate of ${esc(shortName(h.name))}: ${TIER[h.rarity]}, ${flamesOf(h)} flames"><div class="sh16-act"><a class="btn primary" href="${url}" download="${name}">Save the picture</a></div></div>`, () => { /* the link does it all */ });
  } catch { G.toast('The plate could not be drawn. Check your connection and try again.', 'warn'); }
}
