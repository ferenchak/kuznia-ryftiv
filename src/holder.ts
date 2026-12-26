// v52: what owning a hero means, on the hero's own card and on the guild's roll. The numbers come from flames.ts.
// The plate is a picture of the hero with its number, flames and deeds, drawn on the player's device, to keep or show.
import { G, type CHero } from './ctx';
import { HERO_POOL, shortName, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { bound, ashNumbers, FLAME, flameCap, FLAMES, flamesOf, daysHeld, nextFlame, nextTitle, originOf, rollOf, snapshot, standing, titleOf, underOath } from './flames';
import { flameRow, openPyre } from './pyre';
import { savePlate } from './plate53';
import { S } from './state';
import { sfx } from './sound';
import { castHTML, lookCss, paintCasts } from './cast';
import { sealSVG } from './seal';
import { fullName } from './ten';
import { placeOf, proofUrl, world } from './ledger';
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
  const d = h.deed ?? {}, L: string[] = []; if (d.musters) L.push(`Took the fire of ${some(d.musters, 'Muster')}.`);
  if (d.rooms) L.push(`Cleared <b>${some(d.rooms, 'hall')}</b>${d.deep ? `, down to floor ${d.deep}` : ''}.`);
  if (d.guards) L.push(`Brought down <b>${some(d.guards, 'guardian')}</b>.`);
  if (d.duels) L.push(`Won <b>${some(d.duels, 'duel')}</b> in the arena.`);
  return L;
}
export function recordHTML(h: CHero) {
  const t = titleOf(h), L = deedLines(h), kin = [...new Set((h.kin ?? []).slice().reverse())], s = standing(h), oath = underOath(h), nt = nextTitle(h), days = daysHeld(h);
  return `<section class="rec52" aria-label="Record"><div class="rec-h"><h3>${t || 'Record'}</h3><button class="rec-s" data-act="roll" aria-label="Standing ${num(s.all)}. What it is made of">Standing <b>${num(s.all)}</b></button></div>
    <p>${originOf(h)}${days ? ` ${some(days, 'day')} with you.` : ''}</p>${placeOf(h) ? `<a class="rec-l53" href="${proofUrl(h.born!.t, h.born!.n)}" target="_blank" rel="noopener">See how this number was drawn</a><button class="rec-l53 rec-l74" data-act="copy74">${S.copies?.[`${h.born!.t}-${h.born!.n}`]?.ok ? 'See the copy on Solana devnet' : 'Make a copy on Solana devnet'}</button>` : ''}${L.length ? `<p>${L.join(' ')}</p>` : '<p>No deeds yet. The first run writes the first line.</p>'}
    ${kin.length ? `<div class="rec-kin"><span>${kin.slice(0, 7).map(k => `<i>${faceImg({ cls: 'smith', hid: k })}</i>`).join('')}</span><p>${some((h.kin ?? []).length, 'hero gave themselves', 'heroes gave themselves')} for ${esc(shortName(h.name))}. Their deeds are counted here.</p></div>` : ''}
    ${nt ? `<p class="rec-n">${nt}.</p>` : ''}
    <div class="rec-a">${bound(h) ? '' : `<button class="btn sm" data-act="oath" role="switch" aria-checked="${oath}">${G.svg(oath ? '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' : '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>', 17)}${oathWord(oath)}</button>`}<button class="btn sm" data-act="plate">Show this hero</button></div></section>`;
}
export function bindHolder(m: HTMLElement, h: CHero, shut: () => void) {
  const on = (k: string, f: () => void) => m.querySelector<HTMLButtonElement>(`[data-act="${k}"]`)?.addEventListener('click', f);
  on('pyre', () => { sfx('tap'); if (G.onExped(h.id) || G.listed(h.id)) { G.toast(`${shortName(h.name)} is ${G.listed(h.id) ? 'on sale' : 'away'}. The Pyre waits until they are home.`); return; } shut(); setTimeout(() => openPyre(h.id), 240); });
  on('roll', () => { sfx('tap'); rollSheet(); });
  on('oath', () => { h.keep = !underOath(h); G.save(); sfx('tap'); const b = m.querySelector('[data-act="oath"]'); b?.setAttribute('aria-checked', String(h.keep)); if (b?.lastChild) b.lastChild.textContent = oathWord(h.keep); G.render(); G.toast(h.keep ? `${shortName(h.name)} is under oath. Nothing can use them up.` : `The oath is lifted. ${shortName(h.name)} can be burned now.`); });
  on('copy74', () => { sfx('tap'); void import('./mirror74').then(x => x.copySheet(h)).catch(() => G.toast('This page did not load. Check your connection and try again.', 'warn')); });
  on('plate', () => { void savePlate(h, m); });
}

// ---------- the guild's roll ----------
const NONE = 'This is a prototype on a test network. Standing is a count of what you own and did, not money, and no reward is promised for it.';
export function rollSheet() {
  track('roll_opened', {}); let allRoll = false;
  sheet('roll', () => { const r = rollOf(), all = r.reduce((a, x) => a + x.s.all, 0), ash = ashNumbers(), w = world(), sum = (a: number[]) => num(a.reduce((x, y) => x + y, 0));
    return `${closeBtn()}<div class="sh16-body roll52"><h2>The roll</h2>
    <p class="roll-t">Your base stands at <b>${num(all)}</b> with ${some(r.length, 'hero', 'heroes')}.</p>
    <div class="top53">${r.slice(0, 3).map(({ h, s }) => `<button data-open="${h.id}" style="--tc:${TIER_COLOR[h.rarity]};--li:${lookCss(h).light}" aria-label="${esc(fullName(h))}, ${h.born ? `number ${num(h.born.n)} of the ${TIER[h.born.t]}, ` : ''}standing ${num(s.all)}"><span>${castHTML(h, 'small')}</span><b>${esc(shortName(h.name))}</b>${flameRow(h, false)}<small>${h.born ? `${sealSVG(h.born.t, h.born.n, 26)}${num(h.born.n)}` : 'No number'}</small><em>${num(s.all)}</em></button>`).join('')}</div>
    ${r.length > 3 ? `<ol>${r.slice(3, allRoll ? r.length : 9).map(({ h, s }) => `<li style="--tc:${TIER_COLOR[h.rarity]}"><button data-open="${h.id}" aria-label="${esc(fullName(h))}, standing ${num(s.all)}"><i>${castHTML(h, 'face')}</i><span><b>${esc(fullName(h))}${flameRow(h, false)}</b><small>${h.born ? `${TIER[h.born.t]} ${num(h.born.n)}` : TIER[h.rarity]}${titleOf(h) ? `, ${titleOf(h)}` : ''}</small></span><em>${num(s.all)}</em></button></li>`).join('')}</ol>` : ''}${r.length > 9 && !allRoll ? `<button class="btn" data-act="all">Show all ${r.length}</button>` : ''}
    <details class="why53"><summary>What makes standing</summary><ul class="roll-w"><li><b>Rarity</b>From 10 for a Common to 1,500 for a Legendary, and twice that for a Legend.</li><li><b>Flames</b>50 for the first, 4,600 for all five.</li><li><b>Deeds</b>One for ten halls, two for a duel won, five for a guardian, up to 1,000.</li><li><b>Time</b>Each day with you counts one, and one more for each step of rarity, for a year.</li></ul></details>
    <h3>The ten thousand</h3><div class="roll-ash"><img src="/img/v52/ash.webp?v=1" alt="" width="112" height="41"><p>${num(HERO_POOL.reduce((a, b) => a + b, 0))} numbered heroes, never more. ${w ? `${sum(w.asleep)} are asleep, ${sum(w.held)} are held and ${sum(w.ash)} are ash, by the devnet record. ` : ''}${ash ? `${some(ash, 'number', 'numbers')} went to ash at this base. ` : ''}Every hero burned makes the rest rarer.</p></div>
    <p class="sh16-line">${NONE}</p><div class="sh16-act"><button class="btn" data-act="copy">Copy the roll as text</button></div></div>`; }, m => {
    paintCasts(m); m.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(b => b.onclick = () => { sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); if (!document.querySelector('.sh16-hero')) setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.open })), 240); else { document.querySelectorAll<HTMLButtonElement>('.sh16-hero [data-close]').forEach(x => x.click()); setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: b.dataset.open })), 260); } });
    m.querySelector<HTMLButtonElement>('[data-act="all"]')?.addEventListener('click', () => { allRoll = true; G.render(); m.querySelectorAll<HTMLElement>('[data-open]')[9]?.focus(); });
    m.querySelector<HTMLButtonElement>('[data-act="copy"]')?.addEventListener('click', async () => { const t = JSON.stringify(snapshot(), null, 1); try { await navigator.clipboard.writeText(t); G.toast('The roll is copied: heroes, numbers and deeds, nothing about you.'); } catch { G.toast('The browser did not let the game copy. Try again after a tap.', 'warn'); } });
  });
}
