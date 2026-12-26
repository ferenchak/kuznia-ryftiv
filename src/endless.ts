// v43 Endless, v60 Survival: the best time and the week's ladder of nine prizes, each paid once a week when a run holds out
// that long. The minutes themselves (who comes, how strong, how many) are in survival60.ts and rift.ts.
import { giveShards, SHARD_PIC, type Got } from './keys62';
import { winGlass } from './season';
import './v43.css';
import { cx } from './econ';
import type { El } from './data';
import { grantRelics, rollRelic } from './relics';
import { S, newDay, save, pick, WEEK_AHEAD } from './state';
import { clock } from './survival60';

/** `at` is in minutes held. */
interface Prize { at: number; name: string; /** a shorter name for the tile */ tag?: string; pic: string; give(): Got | void; /** v88: how much of it was paid in dust, and whether nothing else is left to show */ dust?: number; gone?: boolean }
const dust = (n: number) => { S.dust = (S.dust ?? 0) + n; };
/** v53: a Hero chest once ever, a key shard or two in every week after: ten thousand heroes can not feed a weekly prize. The flags are
 *  those of waves 40 and 120, so nobody gets the one chest twice. */
const had = (id: string) => !!S.flags[id];
const hero = (at: number, id: string, n: number): Prize => ({ at, get name() { return had(id) ? (n > 1 ? '2 key shards' : 'Key shard') : 'Hero chest'; }, get pic() { return had(id) ? SHARD_PIC : '/img/v44/chest-hero-s.webp?v=1'; },
  give() { if (had(id)) return giveShards(n); { S.flags[id] = true; S.hchest = (S.hchest ?? 0) + 1; } } });
export const LADDER: Prize[] = [
  { at: 2, name: '60 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(60) },
  { at: 3, name: 'Key shard', pic: SHARD_PIC, give: () => giveShards(1) },
  { at: 4, name: 'Gear chest', pic: '/img/v44/chest-gear-s.webp?v=1', give: () => { S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; } },
  { at: 5, name: '2 Mythic ore and a relic', tag: 'Ore, relic', pic: '/img/v44/r-ore.webp?v=1', give: () => { const all = ['iron', 'ash', 'crystal', 'copper'] as El[]; cx().addMat(pick(all), 2); cx().addMat(pick(all), 2); grantRelics([rollRelic(6)]); } },
  hero(7, 'wh-40', 1),
  { at: 8, name: '200 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(200) },
  { at: 10, name: 'Key shard', pic: SHARD_PIC, give: () => giveShards(1) },
  { at: 12, name: '40 Minisol', pic: '/img/v44/r-minisol.webp?v=1', give: () => winGlass(40) },
  hero(15, 'wh-120', 2),
];
/** The best times in seconds. `top` and `got` belong to the week in `week` (main.ts holdState keeps that). */
export function survival() {
  const h = S.hold! as NonNullable<typeof S.hold>, w = (h.surv ??= { best: 0, week: h.week, top: 0, got: [] });
  if (newDay(w, 'week', h.week, WEEK_AHEAD)) { w.top = 0; w.got = []; }
  return w;
}
/** A run held this many seconds: the record, and what the ladder pays for it. */
export function held(sec: number): { record: boolean; won: Prize[] } {
  const w = survival(), record = sec > w.best, won = LADDER.filter(p => sec >= p.at * 60 && !w.got.includes(p.at)).map(p => ({ ...p })); // as it stands before it is given
  w.best = Math.max(w.best, sec); w.top = Math.max(w.top, sec); for (const p of won) { w.got.push(p.at); const was = S.dust ?? 0, g = p.give(); p.dust = (S.dust ?? 0) - was;
    if (g) { p.gone = !g.shards; p.name = g.shards > 1 ? '2 key shards' : 'Key shard'; } else p.gone = p.dust > 0; }
  save(); return { record, won };
}
/** The week's ladder, for the run sheet and the result. */
export function ladderHTML() {
  const w = survival(), next = LADDER.find(p => !w.got.includes(p.at));
  const from = Math.max(0, Math.min(LADDER.length - 5, next ? LADDER.indexOf(next) : LADDER.length)); // five at a time, from the first untaken
  const a = (p: Prize) => p.name.replace(/^(Key|Gear|Hero|Rift)/, 'a $1');
  return `<section class="wl" aria-label="This week's prizes"><h3>This week's prizes</h3><ol>${LADDER.slice(from, from + 5).map(p => { const got = w.got.includes(p.at);
    return `<li class="${got ? 'got' : p === next ? 'next' : ''}"><i><img src="${p.pic}" alt="" width="44" height="44"></i><b>${p.at}:00</b><span>${got ? 'Taken' : p.tag ?? p.name}</span></li>`; }).join('')}</ol>
    <p>${next ? `${w.top ? `${clock(w.top)} so far this week. ` : ''}Hold for ${next.at} minutes to get ${a(next)}.` : 'All taken. New prizes on Monday.'}</p></section>`;
}
