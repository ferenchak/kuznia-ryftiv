// v67: the page of the Centre, third beside the clan's and the guild's, and the sheet that shares a finished season. Rules: centre67.ts.
//
// Design plan (v102). The page answers "where are we, and what do I get": one row of thirteen weeks that ends in the prize, the last one
// twice as wide because it counts twice, and under it the prize itself. What the share is made of waits behind one line, one bar for each
// of the three parts, all by one measure. Palette and type are the guild's (guildhall66.ts). No motion here.
//   Week 4 of 13   [#][#][#][=][ ][ ][ ][ ][ ][ ][ ][ ][  ] (laurel)
//   At this pace you get: Laurels, dust, Minisol, shards
//   Today: 40 of 150 influence  [Go to the rift]
//   > What your share is made of
//   nine guilds | what else brings influence
import { G } from './ctx';
import { glassIcon, sheet } from './econ';
import { esc } from './grid';
import { sfx } from './sound';
import { keysHeld, room, SHARD_PIC } from './keys62';
import { guildSeal } from './guildhall66';
import { guildNameOf } from './guild66';
import { lastView, shared } from './clannet';
import { CUP67, centreNow, DAY_CAP, GIFT67, GUILD_TOP, LAND67, legacy, NEED_WEEKS, OWN_TOP, past111, payOf, shareDay, SPLIT, sumOf, takeLegacy, WEEK_MIN, WEEKS, type Parts } from './centre67';
import { halls73, halls73Open, ready73 } from './halls73';
import type { Front } from './place84state';
import { seasonBar } from './clan102';
import { faceImg } from './avatars';
import { HEROES, shortName } from './data';
import { crownIcon } from './clan102';
import './centre67.css';

const num = (n: number) => Math.round(n).toLocaleString('en'), lang = () => document.documentElement.lang || 'en';
const LAUREL = '/img/v55/laurel.webp?v=1';
const prize = (p: ReturnType<typeof payOf>) => `<ul class="c7-pay"><li><img src="${LAUREL}" width="26" height="26" alt=""><b>${num(p.laurels)}</b><span>Laurels</span></li><li><i class="dust"></i><b>${num(p.dust)}</b><span>Rift Dust</span></li><li>${glassIcon(24)}<b>${num(p.glass)}</b><span>Minisol</span></li><li><img src="${SHARD_PIC}" width="26" height="26" alt=""><b>${num(p.key)}</b><span>Key shards</span></li></ul>`;
const TOP: Parts = { guild: SPLIT.guild * 9 * GUILD_TOP, own: SPLIT.own * OWN_TOP, even: SPLIT.even }, WIDE = Math.max(TOP.guild, TOP.own, TOP.even);
/** What the prize is made of, counted in Laurels, because all of it grows alike. `even`: how full the third bar is, 0 to 1. */
function partsHTML(k: { parts: Parts }, even: number, note: { guild: string; own: string; even: string }) {
  const all = payOf(sumOf(k.parts)).laurels, g = payOf(k.parts.guild).laurels, e = payOf(k.parts.even).laurels;
  const row = (what: string, say: string, n: number, top: number, full: number) => `<li><div><b>${what}</b><strong><img src="${LAUREL}" width="20" height="20" alt="Laurels">${num(n)}</strong></div><i style="width:${top / WIDE * 100}%"><u style="width:${Math.min(100, full * 100)}%"></u></i><p>${say}</p></li>`;
  return `<ul class="c7-parts">${row('Your guild’s influence', note.guild, g, TOP.guild, k.parts.guild / TOP.guild)}${row('Your own influence', note.own, all - g - e, TOP.own, k.parts.own / TOP.own)}${row('For taking part', note.even, e, TOP.even, even)}</ul>`;
}
const weeks = (n: number) => n === 1 ? '1 week' : `${n} weeks`;
export function centreHTML(): string {
  const k = centreNow(), day = shareDay(k.no).toLocaleDateString(lang(), { day: 'numeric', month: 'long', timeZone: 'UTC' }), all = sumOf(k.parts), mine = guildNameOf(shared() ? lastView()?.guild?.code ?? '' : '');
  return `<div class="cl60 c67"><header class="cl-head"><div><h2>Season ${k.no}</h2><p>${k.week === WEEKS ? 'The last week counts twice.' : `Ends on ${day}.`}</p></div></header>
    <section class="cl-main c7-main" aria-label="Your share"><div class="c7-top"><p class="c7-week"><b>Week ${k.week}</b><span>of ${WEEKS}</span></p>${seasonBar(k.week, WEEKS)}<h3>At this pace you get</h3>${prize(payOf(all))}</div>
      <div class="c7-day"><p><b>Today: ${k.today} of ${DAY_CAP} influence</b></p><i><u style="width:${Math.min(100, k.today / DAY_CAP * 100)}%"></u></i><button class="btn ${k.today < DAY_CAP ? 'primary' : ''}" data-c7="run">Start a run</button></div>
      <details class="c7-why"><summary>What your share is made of</summary>${partsHTML(k, Math.min(1, k.played / NEED_WEEKS), { guild: k.clan ? `Place ${k.place} of 9` : 'Join a clan, and its guild earns this part.', own: `${num(k.own)} this season`, even: k.can ? `${k.played} of ${NEED_WEEKS} weeks with ${WEEK_MIN} influence` : `It takes ${NEED_WEEKS} weeks, and this season has too few left. The next one starts on ${day}.` })}</details></section>
    ${halls73Open() ? `<section class="cl-box c7-halls"><h3>Halls and goals of the season</h3><p>${(s => `${s.seals} of 39 seals, ${s.week} of 13 halls open.`)(halls73())}</p><button class="btn" data-c7="halls">Open</button></section>` : ''}
    <div class="cl-low"><section class="cl-box"><h3>What brings influence</h3>
      <ul class="c7-from"><li><span>Runs, Survival and arena wins, in a day</span><b>up to ${DAY_CAP}</b></li><li><span>A win in the cup of the clan, the guild or the star</span><b>${CUP67}</b></li><li><span>A Marshal’s land joined to the Centre</span><b>${LAND67}</b></li><li><span>A gift to the clan’s stores</span><b>${GIFT67}</b></li>${halls73Open() ? '<li><span>A seal of a hall</span><b>10 to 25</b></li><li><span>A step of a season goal</span><b>10 to 50</b></li>' : ''}</ul></section>
    <section class="cl-box"><h3>Nine guilds of the season</h3><p>One guild can take up to ${Math.round(GUILD_TOP * 100)}% of the guilds’ part.</p><ol class="cl-nine">${k.rows.map((r, i) => `<li class="${r.you ? 'me' : ''}"><em>${i + 1}</em><i class="wax">${guildSeal(r.you ? mine : r.name, 38)}</i><b>${esc(r.you ? mine : r.name)}${r.you ? '<small class="bot">Your guild</small>' : ''}</b><span>${num(r.inf)}</span></li>`).join('')}</ol></section></div>
    ${fameHTML(k.no, day)}<p class="ar-note">The game leads the other guilds for now, not other players.</p></div>`;
}
const guildName = (name: string) => name || guildNameOf(shared() ? lastView()?.guild?.code ?? '' : '');
/** v111: the seasons behind, one stone for each: who came first, where the player's guild stood, who led the squad. */
function fameHTML(now: number, day: string) {
  const l = past111(); return `<section class="cl-box f111"><h3>Hall of fame</h3>${l.length ? `<ol>${l.map(p => { const h = HEROES.find(x => x.id === p.first), w = p.top[0] ?? ''; return `<li class="${w ? '' : 'me'}"><i class="wax">${guildSeal(guildName(w), 48)}<u>${crownIcon(20)}</u></i><div><b>Season ${p.n}</b><p>${w ? `${esc(w)} came first. Your guild: place ${p.place}.` : 'Your guild came first.'}</p><small>You brought ${num(p.own)} influence</small></div>${h ? `<i class="f111-h">${faceImg({ cls: h.cls, hid: h.id })}<span class="sr-only">Led by ${shortName(h.name)}</span></i>` : ''}</li>`; }).join('')}</ol>` : `<p>Season ${now} ends on ${day}. The guild that comes first gets the first stone here.</p>`}</section>`;
}
/** The three guilds of a finished season on their steps, the player's own beside them when it is not among the three. */
function podium(rows: { name: string }[], place: number) {
  const step = (i: number) => { const r = rows[i], n = guildName(r.name); return `<li class="p${i + 1} ${r.name ? '' : 'me'}">${i ? '' : `<u>${crownIcon(34)}</u>`}<i class="wax">${guildSeal(n, i ? 60 : 76)}</i><b>${esc(n)}</b><span>${i + 1}</span></li>`; };
  return `<ol class="f111-pod" aria-label="The first three guilds">${[1, 0, 2].map(step).join('')}</ol><p class="ec-line f111-you">${place === 1 ? 'Your guild came first.' : place < 4 ? `Your guild came ${place === 2 ? 'second' : 'third'}.` : `Your guild came to place ${place} of 9.`}</p>`;
}
/** The district on its map: nine guilds around the Centre. */
export function centreFront(): Front {
  const k = centreNow(), mine = guildNameOf(shared() ? lastView()?.guild?.code ?? '' : ''), left = DAY_CAP - k.today, by = [...k.rows].sort((a, b) => a.name.localeCompare(b.name)), get = payOf(sumOf(k.parts));
  return { title: 'The District', line: 'Influence of nine guilds this season', mid: `<div class="c2-plate"><b>Week ${k.week} of ${WEEKS}</b>${seasonBar(k.week, WEEKS)}<span>Your share <img src="${LAUREL}" width="20" height="20" alt="Laurels">${num(get.laurels)}</span></div>`,
    spots: k.rows.map(r => { const name = r.you ? mine : r.name; return { i: r.you ? -1 : by.indexOf(r), face: guildSeal(name, 44), val: r.inf, name, line: r.you ? 'Your guild' : 'A guild led by the game', crown: r === k.rows[0], seal: true }; }),
    ...(left > 0 ? { act: `<button class="btn primary big" data-c7="run">Start a run<small>${k.today} of ${DAY_CAP} influence today</small></button>` } : { say: `All ${DAY_CAP} influence of the day is in. More tomorrow.` }) };
}
export function bindCentre(app: HTMLElement): boolean {
  const root = app.querySelector('.c67, .p-centre'); if (!root) return false; const b = root.querySelector<HTMLButtonElement>('[data-c7="run"]'); if (b) b.onclick = () => { sfx('tap'); G.go('rift'); };
  root.querySelector<HTMLButtonElement>('[data-c7="halls"]')?.addEventListener('click', () => { sfx('tap'); G.season73(ready73() ? { tab: 'goals' } : {}); });
  if (legacy()) setTimeout(() => { if (!document.querySelector('.modal')) legacySheet(); }, 300); return true;
}

/** A season is over: the share and what it was made of. Opens once by itself, on Town, the map or the page. */
export function legacySheet(done?: () => void) {
  const l = legacy(); if (!l || document.querySelector('.c7-res')) return; const lost = Math.max(0, l.pay.key - room());
  const { m, close } = sheet('gx-res c7-res', `Season ${l.n} is over`, `<div class="ec-body">${podium(l.rows, l.place)}<h3>Your share</h3>${prize(l.pay)}
    <details class="c7-why"><summary>What your share is made of</summary>${partsHTML(l, Math.min(1, l.played / NEED_WEEKS), { guild: 'Shared by the influence of nine guilds.', own: 'Shared by what each commander brought.', even: l.played >= NEED_WEEKS ? `You came for ${weeks(l.played)}.` : `You came for ${weeks(l.played)}, and ${NEED_WEEKS} earn it.` })}</details>${lost ? `<p class="ec-line">You hold ${keysHeld()} keys, so ${lost} shards would become dust. Open a Hero chest first, your share waits.</p>` : ''}<button class="btn primary big" data-focus data-take>Take your share</button></div>`);
  m.querySelector('[data-take]')!.addEventListener('click', () => { const got = takeLegacy(l.n, (G.top3()[0] ?? G.S.heroes[0])?.hid); close(); if (got) sfx('epic'); G.render(); done?.(); }, { once: true });
}
