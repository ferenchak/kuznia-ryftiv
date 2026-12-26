// v67: the page of the Centre, third beside the clan's and the guild's, and the sheet that shares a finished season. Rules: centre67.ts.
//
// Design plan. The page answers "what do I get when the season ends, and what makes it more". Its one picture is a dial of thirteen
// weeks around the galaxy's heart: a real clock, so the weeks may stand in a ring; the last one is twice as wide because it counts
// twice. Under it the share, then the three parts it is made of as one bar each, all by one measure. Nothing else is loud.
// Palette and type are the guild's (guildhall66.ts). Motion: none here; the sheet of the share has the galaxy's own.
//   ( dial: week 4 of 13 )   At this pace you get  Laurels, dust, Minisol, shards, each by name
//   Today: 40 of 150 influence  [Go to the rift]
//   Your guild ▇▇▇▇▇▁▁ 132 | What you bring ▇▇▇▁▁▁▁ 50 | For taking part ▇▁▁ 1 of 8 weeks
//   nine guilds | what else brings influence
import { G } from './ctx';
import { glassIcon, sheet } from './econ';
import { esc } from './grid';
import { sfx } from './sound';
import { keysHeld, room, SHARD_PIC } from './keys62';
import { guildSeal } from './guildhall66';
import { guildNameOf } from './guild66';
import { lastView, shared } from './clannet';
import { CUP67, centreNow, DAY_CAP, GIFT67, GUILD_TOP, LAND67, legacy, NEED_WEEKS, OWN_TOP, payOf, placeInf, shareDay, SPLIT, sumOf, takeLegacy, USUAL, WEEK_MIN, WEEKS, type Now, type Parts } from './centre67';
import { halls73, halls73Open, ready73 } from './halls73';
import type { Front } from './place84state';
import './centre67.css';

const num = (n: number) => Math.round(n).toLocaleString('en'), pc = (x: number) => Math.round(x * 100), lang = () => document.documentElement.lang || 'en';
const LAUREL = '/img/v55/laurel.webp?v=1';
const prize = (p: ReturnType<typeof payOf>) => `<ul class="c7-pay"><li><img src="${LAUREL}" width="26" height="26" alt=""><b>${num(p.laurels)}</b><span>Laurels</span></li><li><i class="dust"></i><b>${num(p.dust)}</b><span>Rift Dust</span></li><li>${glassIcon(24)}<b>${num(p.glass)}</b><span>Minisol</span></li><li><img src="${SHARD_PIC}" width="26" height="26" alt=""><b>${num(p.key)}</b><span>Key shards</span></li></ul>`;
/** Thirteen weeks around the heart of the galaxy; the last takes two places. */
function dial(k: Now) {
  const at = (a: number, r: number) => `${(100 + r * Math.sin(a)).toFixed(1)} ${(100 - r * Math.cos(a)).toFixed(1)}`, one = Math.PI * 2 / (WEEKS + 1), gap = .035;
  const arcs = Array.from({ length: WEEKS }, (_, i) => { const a = i * one + gap, b = (i === WEEKS - 1 ? WEEKS + 1 : i + 1) * one - gap, n = i + 1; return `<path class="${n < k.week ? 'gone' : n === k.week ? 'now' : ''}" d="M${at(a, 88)}A88 88 0 0 1 ${at(b, 88)}"/>`; }).join('');
  return `<div class="c7-dial"><svg viewBox="0 0 200 200" aria-hidden="true">${arcs}</svg><p><b>Week ${k.week}</b><span>of ${WEEKS}</span></p></div>`;
}
const TOP: Parts = { guild: SPLIT.guild * 9 * GUILD_TOP, own: SPLIT.own * OWN_TOP, even: SPLIT.even }, WIDE = Math.max(TOP.guild, TOP.own, TOP.even);
/** What the prize is made of, counted in Laurels, because all of it grows alike. `even`: how full the third bar is, 0 to 1. */
function partsHTML(k: { parts: Parts }, even: number, note: { guild: string; own: string; even: string }) {
  const all = payOf(sumOf(k.parts)).laurels, g = payOf(k.parts.guild).laurels, e = payOf(k.parts.even).laurels;
  const row = (what: string, say: string, n: number, top: number, full: number) => `<li><div><b>${what}</b><strong><img src="${LAUREL}" width="20" height="20" alt="Laurels">${num(n)}</strong></div><i style="width:${top / WIDE * 100}%"><u style="width:${Math.min(100, full * 100)}%"></u></i><p>${say}</p></li>`;
  return `<ul class="c7-parts">${row('Your guild’s influence', note.guild, g, TOP.guild, k.parts.guild / TOP.guild)}${row('Your own influence', note.own, all - g - e, TOP.own, k.parts.own / TOP.own)}${row('For taking part', note.even, e, TOP.even, even)}</ul>`;
}
const weeks = (n: number) => n === 1 ? '1 week' : `${n} weeks`;
const against = (x: number) => x < .6 ? 'Much less than an ordinary commander gets.' : x < .9 ? 'A little less than an ordinary commander gets.' : x < 1.1 ? 'About as much as an ordinary commander gets.' : x < 1.4 ? 'More than an ordinary commander gets.' : 'Much more than an ordinary commander gets.';
export function centreHTML(): string {
  const k = centreNow(), day = shareDay(k.no).toLocaleDateString(lang(), { day: 'numeric', month: 'long', timeZone: 'UTC' }), all = sumOf(k.parts), mine = guildNameOf(shared() ? lastView()?.guild?.code ?? '' : ''), full = k.today >= DAY_CAP;
  return `<div class="cl60 c67"><header class="cl-head"><div><h2>Season ${k.no}</h2><p>On ${day} the season ends, and nine guilds share the prize of the Centre. ${k.week === WEEKS ? 'This is the last week, and it counts twice.' : 'The last week counts twice.'}</p></div></header>
    <section class="cl-main c7-main" aria-label="Your share"><div class="c7-top">${dial(k)}<div class="c7-get"><h3>At this pace you get</h3>${prize(payOf(all))}<p>${against(all)}</p></div></div>
      <div class="c7-day"><p><b>Today: ${k.today} of ${DAY_CAP} influence</b></p><i><u style="width:${Math.min(100, k.today / DAY_CAP * 100)}%"></u></i>${full ? '<p>That is all that runs and the arena bring in a day. More tomorrow.</p>' : '<button class="btn primary big" data-c7="run">Go to the rift<small>Runs, Survival and arena wins bring influence</small></button>'}</div>
      ${partsHTML(k, Math.min(1, k.played / NEED_WEEKS), { guild: k.clan ? `Place ${k.place} of 9. Runs and the arena raise it all week, and Sunday’s fight adds up to ${placeInf(1)}.` : 'Join a clan, and its guild earns this part.', own: `${num(k.own)} this season. An ordinary commander brings about ${USUAL} a week.`, even: k.can ? `${k.played} of ${NEED_WEEKS} weeks. You get this part once you have ${NEED_WEEKS}, each with at least ${WEEK_MIN} influence.` : `It takes ${NEED_WEEKS} weeks, and this season has too few left. The next one starts on ${day}.` })}</section>
    ${halls73Open() ? `<section class="cl-box c7-halls"><h3>Halls and goals of the season</h3><p>${(s => `${s.seals} of 39 seals, ${s.week} of 13 halls open.`)(halls73())}</p><button class="btn" data-c7="halls">Open</button></section>` : ''}
    <div class="cl-low"><section class="cl-box"><h3>What else brings influence</h3>
      <ul class="c7-from"><li><span>A win in the cup of the clan, the guild or the star</span><b>${CUP67}</b></li><li><span>A Marshal’s land joined to the Centre</span><b>${LAND67}</b></li><li><span>A gift to the clan’s stores</span><b>${GIFT67}</b></li>${halls73Open() ? '<li><span>A seal of a hall</span><b>10 to 25</b></li><li><span>A step of a season goal</span><b>10 to 50</b></li>' : ''}</ul></section>
    <section class="cl-box"><h3>Nine guilds of the season</h3><p>No guild is counted for more than ${pc(GUILD_TOP)}% of all influence, so there is something left for the others.</p><ol class="cl-nine">${k.rows.map((r, i) => `<li class="${r.you ? 'me' : ''}"><em>${i + 1}</em><i class="wax">${guildSeal(r.you ? mine : r.name, 38)}</i><b>${esc(r.you ? mine : r.name)}${r.you ? '<small class="bot">Your guild</small>' : ''}</b><span>${num(r.inf)}</span></li>`).join('')}</ol></section></div>
    <p class="ar-note">The game leads the other guilds for now, not other players.</p></div>`;
}
/** The district on its map: nine guilds around the Centre. */
export function centreFront(): Front {
  const k = centreNow(), mine = guildNameOf(shared() ? lastView()?.guild?.code ?? '' : ''), left = DAY_CAP - k.today, by = [...k.rows].sort((a, b) => a.name.localeCompare(b.name)), get = payOf(sumOf(k.parts));
  return { title: 'The District', line: 'Influence of nine guilds this season', mid: `<p><b>Week ${k.week} of ${WEEKS}</b><span>Your share <img src="${LAUREL}" width="20" height="20" alt="Laurels">${num(get.laurels)}</span></p>`,
    spots: k.rows.map(r => { const name = r.you ? mine : r.name; return { i: r.you ? -1 : by.indexOf(r), face: guildSeal(name, 44), val: r.inf, name, line: r.you ? 'Your guild' : 'A guild led by the game', crown: r === k.rows[0], seal: true }; }),
    ...(left > 0 ? { act: `<button class="btn primary big" data-c7="run">Go to the rift<small>${k.today} of ${DAY_CAP} influence today</small></button>` } : { say: `All ${DAY_CAP} influence of the day is in. More tomorrow.` }) };
}
export function bindCentre(app: HTMLElement): boolean {
  const root = app.querySelector('.c67, .p-centre'); if (!root) return false; const b = root.querySelector<HTMLButtonElement>('[data-c7="run"]'); if (b) b.onclick = () => { sfx('tap'); G.go('rift'); };
  root.querySelector<HTMLButtonElement>('[data-c7="halls"]')?.addEventListener('click', () => { sfx('tap'); G.season73(ready73() ? { tab: 'goals' } : {}); });
  if (legacy()) setTimeout(() => { if (!document.querySelector('.modal')) legacySheet(); }, 300); return true;
}

/** A season is over: the share and what it was made of. Opens once by itself, on Town, the map or the page. */
export function legacySheet(done?: () => void) {
  const l = legacy(); if (!l || document.querySelector('.c7-res')) return; const lost = Math.max(0, l.pay.key - room());
  const { m, close } = sheet('gx-res c7-res', `Season ${l.n} is over`, `<div class="ec-body"><p class="ec-line">The Centre has shared its prize. Your guild came to place ${l.place} of 9.</p>${prize(l.pay)}
    ${partsHTML(l, Math.min(1, l.played / NEED_WEEKS), { guild: 'Shared by the influence of nine guilds.', own: 'Shared by what each commander brought.', even: l.played >= NEED_WEEKS ? `You came for ${weeks(l.played)}.` : `You came for ${weeks(l.played)}, and ${NEED_WEEKS} earn it.` })}${lost ? `<p class="ec-line">You hold ${keysHeld()} keys, so ${lost} shards would become dust. Open a Hero chest first, your share waits.</p>` : ''}<button class="btn primary big" data-focus data-take>Take your share</button></div>`);
  m.querySelector('[data-take]')!.addEventListener('click', () => { const got = takeLegacy(l.n); close(); if (got) sfx('epic'); G.render(); done?.(); }, { once: true });
}
