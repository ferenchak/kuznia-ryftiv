// v43 Endless, v60 Survival: the best time and the week's ladder of nine prizes, each paid once a week when a run holds out
// that long. The minutes themselves (who comes, how strong, how many) are in survival60.ts and rift.ts.
import { giveShards, SHARD_PIC, type Got } from './keys62';
import { winGlass } from './season';
import './v43.css';
import { cx } from './econ';
import type { El, Rarity } from './data';
import { grantRelics, rollRelic, type Relic } from './relics';
import { S, newDay, save, pick, WEEK_AHEAD } from './state';
import { clock } from './survival60';
import { DEEP_ROOMS } from './rooms';

/** `at` is in minutes held. */
type Week = { best: number; week: string; top: number; got: number[] };
interface Prize { at: number; name: string; /** a shorter name for the tile */ tag?: string; pic: string; give(): Got | void; /** v88: how much of it was paid in dust, and whether nothing else is left to show */ dust?: number; gone?: boolean; /** v143: ore and relics, for tiles of their own on the result */ ore?: [El, Rarity][]; relics?: Relic[] }
const dust = (n: number) => { S.dust = (S.dust ?? 0) + n; };
/** v53: a Hero chest once ever, a key shard or two in every week after: ten thousand heroes can not feed a weekly prize. The flags are
 *  those of waves 40 and 120, so nobody gets the one chest twice. */
const had = (id: string) => !!S.flags[id];
const hero = (at: number, id: string, n: number): Prize => ({ at, get name() { return had(id) ? (n > 1 ? '2 key shards' : 'Key shard') : 'Hero chest'; }, get pic() { return had(id) ? SHARD_PIC : '/img/v44/chest-hero-s.webp?v=1'; },
  give() { if (had(id)) return giveShards(n); { S.flags[id] = true; S.hchest = (S.hchest ?? 0) + 1; } } });
export const LADDER: Prize[] = [
  { at: 2, name: '60 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(60) },
  { at: 3, name: 'Key shard', pic: SHARD_PIC, give: () => giveShards(1) },
  { at: 4, name: 'Gear chest', tag: 'Chest', pic: '/img/v44/chest-gear-s.webp?v=1', give: () => { S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; } },
  { at: 5, name: '2 Mythic ore and a relic', tag: 'Ore, relic', pic: '/img/v44/r-ore.webp?v=1', give() { const all = ['iron', 'ash', 'crystal', 'copper'] as El[]; this.ore = [[pick(all), 2], [pick(all), 2]]; for (const [e, r] of this.ore) cx().addMat(e, r); this.relics = grantRelics([rollRelic(6)]); } },
  hero(7, 'wh-40', 1),
  { at: 8, name: '200 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(200) },
  { at: 10, name: 'Key shard', pic: SHARD_PIC, give: () => giveShards(1) },
  { at: 12, name: '40 Minisol', pic: '/img/v44/r-minisol.webp?v=1', give: () => winGlass(40) },
  hero(15, 'wh-120', 2),
];
/** v98: the Deep run's own week: a prize at every tenth room, so a fall in room 34 still brought something home. `at` is a room. */
export const DEEP_LADDER: Prize[] = [
  { at: 10, name: '80 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(80) },
  { at: 20, name: '2 Mythic ore', tag: 'Mythic ore', pic: '/img/v44/r-ore.webp?v=1', give() { const e = pick(['iron', 'ash', 'crystal', 'copper'] as El[]); cx().addMat(e, 2, 2); this.ore = [[e, 2], [e, 2]]; } },
  { at: 30, name: 'Gear chest', tag: 'Chest', pic: '/img/v44/chest-gear-s.webp?v=1', give: () => { S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; } },
  { at: 40, name: '240 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(240) },
  { at: DEEP_ROOMS, name: 'Key shard', pic: SHARD_PIC, give: () => giveShards(1) },
];
/** The best times in seconds. `top` and `got` belong to the week in `week` (main.ts holdState keeps that). */
export function survival() {
  const h = S.hold! as NonNullable<typeof S.hold>, w = (h.surv ??= { best: 0, week: h.week, top: 0, got: [] });
  if (newDay(w, 'week', h.week, WEEK_AHEAD)) { w.top = 0; w.got = []; }
  return w;
}
/** The same for the Deep run, in rooms. */
export function deepWeek() {
  const h = S.hold! as NonNullable<typeof S.hold>, w = (h.deepW ??= { best: 0, week: h.week, top: 0, got: [] });
  if (newDay(w, 'week', h.week, WEEK_AHEAD)) { w.top = 0; w.got = []; }
  return w;
}
export const deepHeld = (rooms: number) => reach(DEEP_LADDER, deepWeek(), rooms, 1);
/** A run held this many seconds: the record, and what the ladder pays for it. */
export const held = (sec: number) => reach(LADDER, survival(), sec, 60);
function reach(list: Prize[], w: Week, sec: number, unit: number): { record: boolean; won: Prize[] } {
  const record = sec > w.best, won = list.filter(p => sec >= p.at * unit && !w.got.includes(p.at)).map(p => ({ ...p })); // as it stands before it is given
  w.best = Math.max(w.best, sec); w.top = Math.max(w.top, sec); for (const p of won) { w.got.push(p.at); const was = S.dust ?? 0, g = p.give(); p.dust = (S.dust ?? 0) - was;
    if (g) { p.gone = !g.shards; p.name = g.shards > 1 ? '2 key shards' : 'Key shard'; } else p.gone = p.dust > 0 || !!p.ore; }
  save(); return { record, won };
}
/** The week's ladder, for the run sheet and the result. */
export function ladderHTML(deep = false, /** in the run sheet the next prize is only lit */ short = false) {
  const w = deep ? deepWeek() : survival(), list = deep ? DEEP_LADDER : LADDER, next = list.find(p => !w.got.includes(p.at));
  const from = Math.max(0, Math.min(list.length - 5, next ? list.indexOf(next) : list.length)); // five at a time, from the first untaken
  if (!short && !next) return '<p class="hr-note">All of this week\'s prizes are yours. New ones on Monday.</p>'; // v143: nothing left to look at
  const a = (p: Prize) => p.name.replace(/^(Key|Gear|Hero|Rift)/, 'a $1');
  return `<section class="wl" aria-label="This week's prizes"><h3>This week's prizes</h3><ol>${list.slice(from, from + 5).map(p => { const got = w.got.includes(p.at);
    return `<li class="${got ? 'got' : p === next ? 'next' : ''}"><i><img src="${p.pic}" alt="" width="44" height="44">${short && !got && parseInt(p.name) ? `<em aria-hidden="true">${parseInt(p.name)}</em>` : ''}</i><b>${deep ? p.at : `${p.at}:00`}</b><span class="${short && !got ? 'sr' : ''}">${got ? 'Taken' : p.tag ?? p.name}</span></li>`; }).join('')}</ol>
    ${short && next ? '' : `<p>${next && deep ? `${w.top ? `Room ${w.top} so far this week. ` : ''}Clear room ${next.at} to get ${a(next)}.` : next ? `${w.top ? `${clock(w.top)} so far this week. ` : ''}Hold for ${next.at} minutes to get ${a(next)}.` : 'All of this week\'s prizes are yours. New ones on Monday.'}</p>`}</section>`;
}
