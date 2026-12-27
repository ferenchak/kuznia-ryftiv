// v102: the small pictures the clan, the guild and the district share: whose tower it is, who struck today, the next fight of a cup, a
// star with its law and its prize, and where the season is. Only drawing; numbers come from clanhall60, guildhall66 and centrehall67.
//
// Design plan. Each picture answers one question without its words: how big is this one's part (one bar, their slice bright), who came
// today (three ticks), who meets whom (two faces and swords), what is it for (the prize itself). Palette as in places84.ts: bone #f3e6c8,
// gold #d9ae5b for what is earned, cyan #3fe6ff for the player, the boss #ff4f7d. No motion.
import { esc, closeBtn, sheet } from './grid';
import { SHARD_PIC } from './keys62';
import { LAWS, type StarLaw } from './worlds';
import type { Spot } from './place84state';
import { STRIKES } from './clan60';
import './clan102.css';

const num = (n: number) => Math.round(n).toLocaleString('en');
const line = (d: string, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const swords = (s = 20) => line('M4 4l11 11M13 17l4-4M15 15l4 4M20 4L9 15M7 13l4 4M9 15l-4 4', s);
export const gift = (s = 20) => line('M4 10h16v10H4zM3 6h18v4H3zM12 6v14M12 6C9 6 7 5 7.5 3.5S11 3 12 6c1-3 4-4 4.5-2.5S15 6 12 6', s);
const horn = (s = 20) => line('M12 3l2 5 5-1-2 5 4 3-5 1 0 5-4-3-4 3 0-5-5-1 4-3-2-5 5 1z', s), crown = (s = 20) => line('M3 18L2 7l5.5 4L12 4l4.5 7L22 7l-1 11z', s);

export const crownIcon = crown;
/** Three ticks of the day: how many strikes were spent. */
export const pips = (n: number) => `<u class="c2-pips" aria-hidden="true">${Array.from({ length: STRIKES }, (_, i) => `<s class="${i < n ? 'on' : ''}"></s>`).join('')}</u>`;
/** Everybody's part as one bar, the biggest first. `me`: the slice that is spoken of. */
function sharesHTML(all: { i: number; val: number }[], me: number) {
  const sum = Math.max(1, all.reduce((a, x) => a + Math.max(0, x.val), 0)); return `<div class="c2-shares" aria-hidden="true">${[...all].sort((a, b) => b.val - a.val).filter(x => x.val > 0).map(x => `<i class="${x.i === me ? 'on' : ''}" style="flex-grow:${x.val / sum}"></i>`).join('')}</div>`;
}
/** Whose tower this is: the face, their part, what they did today, their squad. `whole` names what the part is of. */
export function towerSheet(s: Spot, all: Spot[], whole: string, mine: number, more: { html: string; bind: (m: HTMLElement, close: () => void) => void }) {
  const sum = all.reduce((a, x) => a + Math.max(0, x.val), 0), pc = sum ? Math.round(Math.max(0, s.val) / sum * 100) : 0, place = [...all].sort((a, b) => b.val - a.val).findIndex(x => x.i === s.i) + 1, d = s.did;
  const fact = (icon: string, val: string, say: string, on = true) => `<li class="${on ? '' : 'off'}">${icon}<b>${val}</b><span>${say}</span></li>`;
  const { close } = sheet('plnear', () => `${closeBtn()}<div class="sh16-body c2-tower ${s.i === -1 ? 'me' : ''}"><header><i class="${s.seal ? 'seal' : ''}">${s.face}</i><div><h2>${esc(s.name)}</h2><p>${s.crown ? `<span class="c2-crown">${crown(18)}</span>` : ''}${s.line}</p>${s.hours ? `<p class="c2-hours">${s.hours}</p>` : ''}</div></header>
    <section class="c2-part"><p><b>${pc}%</b><span>${whole}</span><strong>${num(s.val)}</strong></p>${sharesHTML(all, s.i)}<small>Place ${place} of ${all.length}</small></section>
    ${d ? `<ul class="c2-did">${d.week ? fact(swords(22), `${pips(d.hits)}<em class="sr-only">${d.hits} of ${STRIKES}</em>`, 'Strikes today', d.hits > 0) + fact(horn(22), `${d.part}%`, 'Of the clan’s damage', d.part > 0) : ''}${fact(gift(22), d.gave ? 'Given' : 'Not yet', 'Gift today', d.gave)}</ul>` : ''}
    ${s.power || s.five?.length ? `<section class="c2-squad">${s.five?.length ? `<div class="pw-five">${s.five.map(x => `<i>${x}</i>`).join('')}</div>` : ''}${s.power ? `<p><span>Squad power</span><b class="${s.i === -1 ? '' : s.power > mine ? 'up' : 'down'}">${num(s.power)}</b>${s.i === -1 ? '' : `<small>yours ${num(mine)}</small>`}</p>` : ''}</section>` : ''}${more.html}</div>`, m => more.bind(m, () => close()));
}
/** The next fight of a cup: two faces, two powers. */
export const versusHTML = (us: { face: string; power: number }, foe: { face: string; name: string; power: number }) => `<div class="c2-vs" role="img" aria-label="${esc(foe.name)}: power ${num(foe.power)}, yours ${num(us.power)}"><i class="me">${us.face}</i>${swords(30)}<i>${foe.face}</i></div><p class="c2-vs-p" aria-hidden="true"><b class="${us.power >= foe.power ? 'more' : ''}">${num(us.power)}</b><b class="${us.power < foe.power ? 'more' : ''}">${num(foe.power)}</b></p>`;
/** Somebody has won: their face under the crown. */
export const wonHTML = (face: string, you: boolean) => `<div class="c2-vs won ${you ? 'me' : ''}"><i>${face}</i><span>${crown(30)}</span></div>`;

export type Prize102 = 'glass' | 'hero' | 'chest' | 'laurels' | 'dust' | 'key';
const PIC: Record<Prize102, [src: string, name: string]> = { glass: ['/img/v44/r-minisol.webp?v=1', 'Minisol'], hero: ['/img/v44/chest-hero-s.webp?v=1', 'Hero chest'], chest: ['/img/v44/chest-res-s.webp?v=1', 'Supply chest'], laurels: ['/img/v55/laurel.webp?v=1', 'Laurels'], dust: ['/img/v44/r-dust.webp?v=1', 'Rift Dust'], key: [SHARD_PIC, 'Key shards'] };
/** A prize as its things, each with its number. Same kinds are put together. */
export function prizeHTML(l: [Prize102, number | undefined][], names = false) {
  const sum = new Map<Prize102, number>(); for (const [k, n] of l) if (n) sum.set(k, (sum.get(k) ?? 0) + n);
  return `<ul class="c2-prize ${names ? 'names' : ''}">${[...sum].map(([k, n]) => `<li><img src="${PIC[k][0]}" alt="${names ? '' : PIC[k][1]}" width="34" height="34"><b>${num(n)}</b>${names ? `<span>${PIC[k][1]}</span>` : ''}</li>`).join('')}</ul>`;
}
const LAW: Record<Exclude<StarLaw, ''>, string> = { ember: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3M12 10v4M10 12h4', salt: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 3 3-3M9 20.5l3-3 3 3', verge: 'M12 12a1.5 1.5 0 0 1 1.5 1.5A3 3 0 1 1 12 9a5 5 0 1 1-5 5.5A8 8 0 1 1 13 5.5', first: 'M12 20C6 15.5 3.5 12.5 3.5 9A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 20.5 9c0 3.5-2.5 6.5-8.5 11zM12 10v5M9.5 12.5h5' };
/** The law of a star: its sign and its one sentence. The first two stars have none. */
export const lawHTML = (id: string) => { const l = LAWS[id as Exclude<StarLaw, ''>]; return l ? `<p class="c2-law">${line(LAW[id as Exclude<StarLaw, ''>], 24)}<span>${l.text}</span></p>` : ''; };

/** Thirteen weeks in a row, the prize at the end; the last one is twice as wide because it counts twice. */
export const seasonBar = (week: number, weeks: number) => `<div class="c2-season" role="img" aria-label="Week ${week} of ${weeks}">${Array.from({ length: weeks }, (_, i) => `<i class="${i + 1 < week ? 'gone' : i + 1 === week ? 'now' : ''}"></i>`).join('')}<img src="${PIC.laurels[0]}" alt="" width="30" height="30"></div>`;
