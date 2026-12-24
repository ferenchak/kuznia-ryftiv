// v53: the Muster. Every Monday five seats, the same for every guild, and each must be filled by a different hero. A seat is filled at the
// end of an ordinary run when the hero and the run both fit it, so there is no new mode to learn. One seat pays a Guild key; all five give
// one fire to a hero of the player's choice, the only fire in the game nobody has to burn for. Opens with floor 3.
//   Always possible: two seats any guild can fill from its Commons and its second row, one for a trade (a blade for hire counts), two open to all.
//   Any floor counts, so a weak hero can do its part on an easy one.
import { CLASSES, shortName, TIER, TIER_COLOR, type HeroClass, type Tier } from './data';
import { G } from './ctx';
import { S, sameDay, save, WEEK_AHEAD, type Hero } from './state';
import { sheet } from './econ';
import { faceImg } from './avatars';
import { birthOf, flamesOf, nextFlame, tenth } from './flames';
import { hires } from './hire';
import { postLine, postOf } from './posts';
import { weekOf } from './season';
import { note } from './chronicle';
import { sfx } from './sound';
import { track } from './analytics';

/** What a run was, as the seats see it. */
export interface Ran { halls: number; cleared: boolean; left: boolean; supers: number; depth: number }
interface Seat { id: string; /** who is wanted */ who: string; /** what they do */ what: string; fits(h: Hero): boolean; done(r: Ran): boolean }
export interface MusterSave { week: string; seats: ({ h: string; hid?: string; cls: HeroClass; name: string } | null)[]; /** who got the fire */ fire?: string }
export const SEATS = 5, KEY_EACH = 1;

const halls = (n: number) => (r: Ran) => r.halls >= n, any = () => true;
const strongest = () => new Set([...S.heroes].filter(h => !h.hire).sort((a, b) => G.heroPower(b) - G.heroPower(a)).slice(0, 3).map(h => h.id));
const trade = (a: HeroClass, b: HeroClass, n = 8): Seat => ({ id: `${a}-${b}`, who: `${/^[aeiou]/.test(CLASSES[a].name.toLowerCase()) ? 'An' : 'A'} ${CLASSES[a].name.toLowerCase()} or ${CLASSES[b].name.toLowerCase()}`, what: `Clears ${n} halls in one run`, fits: h => h.cls === a || h.cls === b, done: halls(n) });
/** Three lists, two seats from the first, one from the second, two from the third. */
const LISTS: [number, Seat[]][] = [
  [2, [
    { id: 'common', who: 'A hero born Common', what: 'Clears 5 halls in one run', fits: h => h.src === 'start' || (!h.hire && birthOf(h) === 0), done: halls(5) },
    { id: 'row2', who: 'Someone outside your three strongest', what: 'Clears 6 halls in one run', fits: h => !strongest().has(h.id), done: halls(6) },
    { id: 'cold', who: 'A hero without a flame', what: 'Clears 10 halls in one run', fits: h => !flamesOf(h), done: halls(10) },
    { id: 'low', who: 'A hero of level 10 or lower', what: 'Clears 4 halls in one run', fits: h => (h.lvl ?? 1) <= 10, done: halls(4) },
  ]],
  [1, [trade('smith', 'warden'), trade('hunter', 'scout'), trade('oracle', 'medic'), trade('hacker', 'smith'), trade('scout', 'hacker'), trade('warden', 'medic')]],
  [2, [
    { id: 'guard', who: 'Anyone', what: 'Drives back a guardian, on any floor', fits: any, done: r => r.cleared },
    { id: 'far', who: 'Anyone', what: 'Clears 15 halls in one run', fits: any, done: halls(15) },
    { id: 'quiet', who: 'Anyone', what: 'Clears 6 halls and never uses the superpower', fits: any, done: r => r.halls >= 6 && !r.supers },
    { id: 'loud', who: 'Anyone', what: 'Uses the superpower 8 times in one run', fits: any, done: r => r.supers >= 8 },
    { id: 'home', who: 'Anyone', what: 'Clears 8 halls and leaves the Rift on their own feet', fits: any, done: r => r.halls >= 8 && r.left },
  ]],
];
/** The five seats of a week. */
export function seatsOf(week: string): Seat[] {
  const r = G.seeded(`muster-${week}`); return LISTS.flatMap(([n, l]) => l.map(s => ({ s, k: r() })).sort((a, b) => a.k - b.k).slice(0, n).map(x => x.s));
}
/** This week's Muster. A clock set back keeps the week it is in. */
export function muster(): MusterSave {
  const w = weekOf(), m = S.muster; if (!m || !sameDay(m, 'week', w, WEEK_AHEAD)) return (S.muster = { week: w, seats: Array(SEATS).fill(null) }); return m;
}
export const musterOpen = () => (S.hold?.depth ?? 1) >= 3;
const count = (m: MusterSave) => m.seats.filter(Boolean).length;
const sits = (m: MusterSave, id: string) => m.seats.some(s => s?.h === id);
const free = (h: Hero) => !postOf(h.id) && !G.onExped(h.id);
/** Heroes at home who could take this seat now, the strongest first. */
const fitting = (m: MusterSave, s: Seat) => S.heroes.filter(h => !sits(m, h.id) && free(h) && s.fits(h)).sort((a, b) => G.heroPower(b) - G.heroPower(a));

/** For a blade in the Market: the first open seat it could take, in words. */
export const seatFor = (h: Pick<Hero, 'id'>) => { if (!musterOpen()) return ''; const m = muster(), s = seatsOf(m.week).find((x, i) => !m.seats[i] && x.fits(h as Hero)); return s ? `${s.what.charAt(0).toLowerCase()}${s.what.slice(1)}` : ''; };
/** Why nobody can go for this seat now: who would fit, and where they are. */
function whyNot(m: MusterSave, s: Seat) {
  const all = S.heroes.filter(h => !sits(m, h.id) && s.fits(h)), kept = all.find(h => postOf(h.id)), out = all.find(h => G.onExped(h.id));
  return out ? `${shortName(out.name)} fits, but is away now.` : kept ? `${shortName(kept.name)} fits, but ${postLine(kept.id).replace(/^K/, 'k')}.` : S.heroes.some(h => s.fits(h)) ? 'Whoever fits has a seat already.' : 'Nobody in the guild fits.';
}
/** After an ordinary run: takes the seat this hero earned. Of several, the one fewest others could take. Pays at once. */
export function musterRun(h: Hero, r: Ran): { n: number; what: string } | null {
  if (!musterOpen()) return null; const m = muster(); if (sits(m, h.id)) return null;
  const list = seatsOf(m.week).map((s, i) => ({ s, i })).filter(x => !m.seats[x.i] && x.s.fits(h) && x.s.done(r)).map(x => ({ ...x, others: S.heroes.filter(o => o.id !== h.id && !sits(m, o.id) && x.s.fits(o)).length })).sort((a, b) => a.others - b.others);
  const won = list[0]; if (!won) return null;
  m.seats[won.i] = { h: h.id, hid: h.hid, cls: h.cls, name: shortName(h.name) }; S.bkeys = (S.bkeys ?? 0) + KEY_EACH; const n = count(m); track('muster_seat', { seat: won.s.id, n }); return { n, what: won.s.what };
}
/** The fire for five seats, once a week. */
function giveFire(h: Hero) {
  const m = muster(); if (count(m) < SEATS || m.fire || h.hire) return false; const was = flamesOf(h);
  h.fire = tenth((h.fire ?? 0) + 1); (h.deed ??= {}).musters = (h.deed.musters ?? 0) + 1; m.fire = h.id; const now = flamesOf(h);
  if (now > was) note('flame', { name: h.name, born: h.born }, { n: now }); track('muster_fire', { flames: now }); save(); return true;
}

/** For the button on the Rift screen. */
export const musterMark = () => { const m = muster(), n = count(m); return { n, ring: n / SEATS, ready: n === SEATS && !m.fire }; };

export function musterSheet() {
  const m = muster(), seats = seatsOf(m.week), n = count(m), all = n === SEATS, left = 7 - (new Date().getDay() + 6) % 7, taker = m.fire && S.heroes.find(h => h.id === m.fire);
  // A different hero is named for each open seat where that can be done: the seats fewest can take choose first.
  const send = new Map<Seat, Hero>(), taken = new Set<string>(); for (const { s, f } of seats.filter((_, i) => !m.seats[i]).map(s => ({ s, f: fitting(m, s) })).sort((a, b) => a.f.length - b.f.length)) { const h = f.find(x => !taken.has(x.id)) ?? f[0]; if (h) { send.set(s, h); taken.add(h.id); } }
  const row = (s: Seat, i: number) => {
    const by = m.seats[i]; if (by) return `<li><div class="ms53 on"><i>${faceImg(by)}</i><span><b>${by.name}</b><small>${s.what}</small></span><em>Seated</em></div></li>`;
    const f = send.get(s), blade = !f && hires().find(o => s.fits(o.hero as Hero));
    return `<li>${f ? `<button class="ms53 can" data-send="${f.id}"><i class="want">${faceImg(f)}</i><span><b>${s.who}</b><small>${s.what}</small></span><em>Send ${shortName(f.name)}</em></button>` : `<div class="ms53"><i class="none" aria-hidden="true"></i><span><b>${s.who}</b><small>${s.what}</small><small>${whyNot(m, s)}${blade ? ' The Market has one for hire.' : ''}</small></span></div>`}</li>`;
  };
  const heirs = all && !m.fire ? S.heroes.filter(h => !h.hire).sort((a, b) => (b.fire ?? 0) - (a.fire ?? 0) || G.heroPower(b) - G.heroPower(a)) : [];
  const next = (h: Hero) => { const x = nextFlame(h); return x ? x.at > (h.fire ?? 0) ? `${tenth(x.at - (h.fire ?? 0))} fire to the next flame` : 'The fifth flame waits in the Pyre' : 'Carries every flame it can'; };
  const { m: el, close } = sheet('ms53-s', all ? 'The Muster is full' : 'The Muster', `<div class="ec-body"><p class="ec-line">${all ? taker ? `${shortName(taker.name)} took the fire of this week. New seats on Monday.` : m.fire ? 'The fire of this week is given. New seats on Monday.' : 'Five heroes answered. Their fire goes to one of yours, and nobody has to burn for it.' : `Five seats, five different heroes, ${left === 1 ? 'until tonight' : `${left} days left`}. Each pays a Guild key; all five give one fire to a hero you choose. Any floor counts.`}</p>
    ${heirs.length ? `<ul class="post53-l">${heirs.map(h => `<li><button data-heir="${h.id}" style="--tc:${TIER_COLOR[h.rarity as Tier]}"><i>${faceImg(h)}</i><span><b>${shortName(h.name)}</b><small>${TIER[h.rarity]}. ${next(h)}</small></span><em>Give fire</em></button></li>`).join('')}</ul>` : `<ol class="ms53-l">${seats.map(row).join('')}</ol>`}</div>`);
  el.querySelectorAll<HTMLButtonElement>('[data-send]').forEach(b => b.onclick = () => { sfx('tap'); close(); setTimeout(() => G.runHero(b.dataset.send!), 260); });
  el.querySelectorAll<HTMLButtonElement>('[data-heir]').forEach(b => b.onclick = () => {
    const h = S.heroes.find(x => x.id === b.dataset.heir); if (!h) return;
    if (!b.dataset.sure) { el.querySelectorAll<HTMLButtonElement>('[data-sure]').forEach(o => { delete o.dataset.sure; o.querySelector('em')!.textContent = 'Give fire'; }); b.dataset.sure = '1'; b.querySelector('em')!.textContent = 'Tap again'; return; }
    const was = flamesOf(h); if (!giveFire(h)) return; sfx('epic'); close(); G.render(); G.toast(flamesOf(h) > was ? `${shortName(h.name)} lit a new flame.` : `${shortName(h.name)} carries the fire of the Muster.`, 'epic');
  });
}

// A pasted save may hold anything here.
if (S.muster) { const m = S.muster, seen = new Set<string>(); if (typeof m !== 'object' || typeof m.week !== 'string' || !Array.isArray(m.seats) || m.seats.length !== SEATS) delete S.muster; else m.seats = m.seats.map(s => { if (!s || typeof s.h !== 'string' || !(s.cls in CLASSES) || seen.has(s.h)) return null; seen.add(s.h); return { h: s.h, hid: typeof s.hid === 'string' && /^[a-z0-9-]+$/.test(s.hid) ? s.hid : undefined, cls: s.cls, name: String(s.name ?? '').replace(/[<>&"]/g, '').slice(0, 40) }; }); }
