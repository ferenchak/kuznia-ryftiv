// v84: the clan, the guild and the district as places. Town is the base; each of the other three is one painted map with nine spots.
// This file owns the maps, the switch between the four places and the sheet of a neighbour. What a place says comes from
// clanFront (clanhall60.ts), guildFront (guildhall66.ts) and centreFront (centrehall67.ts); the full pages are theirs too.
//
// Design plan. The owner asked for lighter and simpler screens, so a map carries one title, one line, one thing in the middle and one
// orange button. A spot is a face and a number; the name, the power and the squad come with a tap, everything else with "Details".
// Palette: the painting, night #0b0d14, bone #f3e6c8, gold #f2d79a, you #3fe6ff. Type: Almendra for the title, Exo 2 for the rest.
// Motion: none of its own.
//   The Anvil Oath            [Details]
//   Together against one boss
//        (o)512      (o)490
//   (o)          boss 56%       (o)
//   [        Strike the boss         ]
//   [ Base | Clan | Guild | District ]
import { G } from './ctx';
import { esc, segHTML } from './grid';
import { sfx } from './sound';
import { shared } from './clannet';
import { at84, type Front, type Page, type Spot } from './place84state';
import { bindClan, clan, clanFront, clanPage } from './clanhall60';
import { guildFront, guildHTML } from './guildhall66';
import { centreFront, centreHTML } from './centrehall67';
import { track } from './analytics';
import { STRIKES } from './clan60';
import { swords, towerSheet } from './clan102';
import { friendDoor, sayRow, bindSay } from './clanhall61';
import { WORDS102, wordIcon } from './words102';
import { ringPower } from './five59';
import './places84.css';

/** Where the nine yards are in each painting, in percent, and which of them is the player's. */
const YARDS: Record<Page, { me: number; at: [number, number][]; /** v87: the same yards in the wide painting for a computer screen */ wide: [number, number][] }> = {
  clan: { me: 5, at: [[50.5, 18], [24, 24.5], [77, 24.5], [11, 37], [89, 37], [11, 55.5], [89, 55], [29, 68.5], [72, 68.5]], wide: [[50, 20], [68, 26], [17, 36], [83, 37], [11.5, 55], [50, 76], [88.5, 55], [31, 71], [69, 71]] },
  guild: { me: 5, at: [[50, 15.5], [20, 20.5], [80, 20.5], [11, 38.5], [89, 38.5], [11, 65], [89, 65], [31, 79], [69, 79]], wide: [[50, 13], [28, 20], [71, 21], [15, 32], [83.5, 33], [26, 74], [73, 74], [10.5, 53], [89, 57]] },
  centre: { me: 6, at: [[12, 42], [88, 42], [11, 56], [89, 58], [14, 69], [33, 75.5], [50, 79], [69, 76], [86, 67]], wide: [[6, 42], [95, 41], [16.6, 53], [85, 51], [27.5, 62], [74, 62], [51, 73], [39, 68], [62.5, 68]] },
};
const FILE: Record<Page, string> = { clan: 'clan', guild: 'guild', centre: 'district' };
/** A computer screen, or a tablet on its side. The same words stand in places84.css. */
const WIDE = '(min-width: 900px) and (min-height: 501px) and (min-aspect-ratio: 5/4)';
const num = (n: number) => Math.round(n).toLocaleString('en'), small = (n: number) => n >= 1e4 ? `${Math.floor(n / 1000)}k` : num(n);
const joined = () => shared() || !!clan();
const CROWN = '<svg viewBox="0 0 24 18" width="16" height="12" aria-hidden="true"><path d="M2 17L0 4l7 5 5-9 5 9 7-5-2 13z" fill="#ffd36b" stroke="#0b0d14" stroke-width="1.5"/></svg>';

/** The bar with the four places, over the dock. Town shows it too, once there is a clan to visit. */
export const placesHTML = (on: 'home' | Page) => segHTML('pl', [['home', 'Base'], ['clan', 'Clan'], ['guild', 'Guild'], ['centre', 'District']], on, 'Your base, clan, guild or district').replace('seg16', 'seg16 pw-switch');

/** The nine in their yards: the player always in the same one, the others by their seat. */
function seated(page: Page, spots: Spot[]) {
  const y = YARDS[page], free = y.at.map((_, i) => i).filter(i => i !== y.me), rest = spots.filter(s => s.i !== -1).sort((a, b) => a.i - b.i);
  return spots.map(s => ({ s, n: s.i === -1 ? y.me : free[rest.indexOf(s)] })).filter(x => x.n !== undefined);
}
/** How many of the nine stand higher; equals go by their seat. */
const above = (s: Spot, all: Spot[]) => all.filter(x => x.val > s.val || (x.val === s.val && x.i < s.i)).length;
/** v107: what stands in a yard of the clan: the higher the influence among the nine, the taller the keep; who brought nothing yet has a watchtower. */
const keepOf = (s: Spot, all: Spot[]) => { if (s.val <= 0) return 'tower'; const n = above(s, all); return n < 2 ? 'keep3' : n < 5 ? 'keep2' : 'keep1'; };
/** v107: the islands of the guild and the district are painted once; the two with the most influence stand out bigger and brighter, the weak ones lie in the dark. */
const isle = (page: Page, all: Spot[]) => ({ s, n }: { s: Spot; n: number }) => { const up = above(s, all), k = s.val <= 0 || s.lost || up > 5 ? 'low' : up < 2 ? 'big' : ''; if (!all.some(x => x.val > 0)) return ''; if (!k) return ''; const [x, y] = YARDS[page].at[n], [wx, wy] = YARDS[page].wide[n]; return `<i class="pw-isle ${k}" style="--x:${x};--y:${y};--wx:${wx};--wy:${wy}" aria-hidden="true"></i>`; };
let front: Front | null = null;
function mapHTML(page: Page, f: Front) {
  front = f;
  const spot = ({ s, n }: { s: Spot; n: number }) => { const [x, y] = YARDS[page].at[n], [wx, wy] = YARDS[page].wide[n]; return `<button class="pw-spot ${s.i === -1 ? 'me' : ''} ${s.lost ? 'lost' : ''} ${s.seal ? 'seal' : ''} ${s.crown ? 'lead' : ''}" data-spot="${s.i}" style="--x:${x}%;--y:${y}%;--wx:${wx}%;--wy:${wy}%;--n:${n};--d:${Math.min(1, .72 + (y - 18) * .0076).toFixed(2)};--wd:${Math.min(1, .75 + (wy - 20) * .008).toFixed(2)}" aria-label="${esc(s.name)}, ${num(s.val)} influence${s.did?.week ? `, ${s.did.hits} of ${STRIKES} strikes today` : ''}">${page === 'clan' ? `<img class="pw-keep ${keepOf(s, f.spots)}" src="/img/v45/${keepOf(s, f.spots)}-s.webp" alt="" decoding="async" draggable="false">` : ''}<i>${s.face}</i>${s.crown ? CROWN : ''}${s.word !== undefined && WORDS102[s.word] ? `<q class="c2-word">${wordIcon(s.word, 20)}</q>` : s.did?.week && s.did.hits ? `<q class="c2-hit">${swords(15)}</q>` : ''}<b>${small(s.val)}</b><em aria-hidden="true">${esc(s.name)}</em></button>`; };
  return `<div class="pw84 p-${page}" data-page="${page}"><div class="pw-stage"><div class="pw-map"><picture><source media="${WIDE}" srcset="/img/v84/${FILE[page]}-ws.webp 1280w, /img/v84/${FILE[page]}-w.webp 2048w" sizes="min(100vw, 178vh - 340px)"><img src="/img/v84/${FILE[page]}-s.webp" srcset="/img/v84/${FILE[page]}-s.webp 780w, /img/v84/${FILE[page]}.webp 1160w" sizes="(min-width: 700px) 560px, 112vw" alt="" decoding="async"></picture>
      ${page === 'clan' ? '' : seated(page, f.spots).map(isle(page, f.spots)).join('')}<div class="pw-mid">${f.mid}</div>${seated(page, f.spots).map(spot).join('')}</div></div>
    <header class="pw-top"><div><h1>${esc(f.title)}</h1><p>${f.line}</p></div>${f.spots.length ? '<button class="btn sm" data-more>Details</button>' : ''}</header>
    <div class="pw-act">${f.say ? `<p>${f.say}</p>` : ''}${f.act ?? ''}</div></div>`;
}
/** The tab `clan`: the map of the chosen place, or its full page. */
export function placesView(): string {
  if (!joined()) at84.more = false; const page = at84.page, back = `<div class="pw-shade" aria-hidden="true"><picture><source media="${WIDE}" srcset="/img/v84/${FILE[page]}-ws.webp"><img src="/img/v84/${FILE[page]}-s.webp" alt=""></picture></div>`; let main: string;
  if (page === 'clan' && !joined()) main = back + clanPage();
  else if (page === 'guild' && !joined()) main = back + mapHTML(page, { title: 'Your guild', line: 'Nine clans, one star on Sunday', mid: '', spots: [], say: 'Your clan brings you here.', act: '<button class="btn primary big" data-to="clan">Choose a clan</button>' });
  else {
    const f = at84.more ? null : page === 'clan' ? clanFront() : page === 'guild' ? guildFront() : centreFront();
    main = back + (f ? mapHTML(page, f) : `${at84.more ? `<button class="back pw-back" data-less>${G.svg('<path d="M15 5l-7 7 7 7"/>', 18)}Map</button>` : ''}${page === 'clan' ? clanPage() : page === 'guild' ? guildHTML() : centreHTML()}`);
  }
  return `${main}${placesHTML(page)}`;
}
function neighbour(s: Spot) {
  track('neighbour_opened', { place: at84.page });
  const page = at84.page, clan_ = page === 'clan', all = front!.spots, bot = clan_ && s.i !== -1 && !s.human;
  towerSheet(s, all, clan_ ? 'of the clan’s influence' : page === 'guild' ? 'of the guild’s influence' : 'of the district’s influence', ringPower(), {
    html: `${clan_ && s.word !== undefined && WORDS102[s.word] ? `<p class="c2-said">${wordIcon(s.word)}<span>${WORDS102[s.word].text}</span></p>` : ''}${clan_ && s.i === -1 ? sayRow() : ''}${clan_ && s.visit ? '<button class="btn teal big" data-visit>Visit the base</button>' : ''}${bot ? '<button class="btn c2-invite" data-friend>Invite a friend to this place</button>' : ''}`,
    bind: (m, close) => { bindSay(m, close); m.querySelector<HTMLButtonElement>('[data-visit]')?.addEventListener('click', e => { sfx('tap'); const b = e.currentTarget as HTMLButtonElement; b.disabled = true; void import('./visit111').then(v => v.visitSheet(s.visit!, close)).finally(() => { b.disabled = false; }); }); const b = m.querySelector<HTMLButtonElement>('[data-friend]'); if (b) b.onclick = () => { sfx('tap'); close(); friendDoor(); }; } });
}
/** The switch works on Town and on the three maps alike. */
export function bindPlaces(app: HTMLElement) {
  const show = () => { sfx('tap'); G.render(); scrollTo({ top: 0 }); }, to = (p: string) => { at84.more = false; if (p === 'home') return void G.go('home'); at84.page = p as Page; if (document.querySelector('.v-clan')) show(); else G.go('clan'); };
  app.querySelectorAll<HTMLButtonElement>('[data-seg="pl"]').forEach(b => b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true') { if (!at84.more) return; at84.more = false; return show(); } to(b.dataset.v!); app.querySelector<HTMLElement>(`[data-seg="pl"][data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }); });
  if (!app.querySelector('.v-clan')) return;
  app.querySelectorAll<HTMLButtonElement>('[data-to]').forEach(b => b.onclick = () => to(b.dataset.to!));
  const more = app.querySelector<HTMLButtonElement>('[data-more]'), less = app.querySelector<HTMLButtonElement>('[data-less]');
  if (more) more.onclick = () => { at84.more = true; show(); app.querySelector<HTMLElement>('[data-less]')?.focus({ preventScroll: true }); }; if (less) less.onclick = () => { at84.more = false; show(); app.querySelector<HTMLElement>('[data-more]')?.focus({ preventScroll: true }); };
  app.querySelectorAll<HTMLButtonElement>('[data-spot]').forEach(b => b.onclick = () => { const s = front?.spots.find(x => x.i === +b.dataset.spot!); if (s) { sfx('tap'); neighbour(s); } });
  bindClan(app);
}
/** The next look at the places opens on the clan. */
export const toClan = () => { at84.page = 'clan'; at84.more = false; if (document.querySelector('.v-clan')) { G.render(); scrollTo({ top: 0 }); } else G.go('clan'); };
