// v43: Endless. The waves themselves are in rift.ts (o.endless) and rooms.ts (waveKind, hallOf); this file keeps the
// guild's best wave and the week's ladder: nine prizes, each paid once a week when a run gets that far.
import { winGlass } from './season';
import './v43.css';
import { cx } from './econ';
import type { El } from './data';
import { grantRelics, rollRelic } from './relics';
import { firstWave, HALL, needPower, hallOf } from './rooms';
import { S, newDay, save, pick, WEEK_AHEAD } from './state';

interface Prize { at: number; name: string; /** a shorter name for the tile */ tag?: string; pic: string; give(): void }
const dust = (n: number) => { S.dust = (S.dust ?? 0) + n; };
/** v53: a Hero chest once ever, three Guild keys in every week after: ten thousand heroes can not feed a weekly prize. */
const had = (at: number) => !!S.flags[`wh-${at}`];
const hero = (at: number): Prize => ({ at, get name() { return had(at) ? '3 Guild keys' : 'Hero chest'; }, get pic() { return had(at) ? '/img/v44/r-key.webp?v=1' : '/img/v44/chest-hero-s.webp?v=1'; },
  give() { if (had(at)) S.bkeys = (S.bkeys ?? 0) + 3; else { S.flags[`wh-${at}`] = true; S.hchest = (S.hchest ?? 0) + 1; } } });
export const LADDER: Prize[] = [
  { at: 10, name: '60 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(60) },
  { at: 15, name: 'Guild key', pic: '/img/v44/r-key.webp?v=1', give: () => { S.bkeys = (S.bkeys ?? 0) + 1; } },
  { at: 20, name: 'Gear chest', pic: '/img/v44/chest-gear-s.webp?v=1', give: () => { S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; } },
  { at: 30, name: '2 Mythic ore and a relic', tag: 'Ore, relic', pic: '/img/v44/r-ore.webp?v=1', give: () => { const all = ['iron', 'ash', 'crystal', 'copper'] as El[]; cx().addMat(pick(all), 2); cx().addMat(pick(all), 2); grantRelics([rollRelic(6)]); } },
  hero(40),
  { at: 60, name: '200 dust', pic: '/img/v44/r-dust.webp?v=1', give: () => dust(200) },
  { at: 80, name: '2 Guild keys', pic: '/img/v44/r-key.webp?v=1', give: () => { S.bkeys = (S.bkeys ?? 0) + 2; } },
  { at: 100, name: '40 Minisol', pic: '/img/v44/r-minisol.webp?v=1', give: () => winGlass(40) },
  hero(120),
];
/** The guild's Endless record. `top` and `got` belong to the week in `week` (main.ts holdState keeps that). */
export function waveState() {
  const h = S.hold! as NonNullable<typeof S.hold>, w = (h.wave ??= { best: 0, week: h.week, top: 0, got: [] });
  if (newDay(w, 'week', h.week, WEEK_AHEAD)) { w.top = 0; w.got = []; }
  return w;
}
/** Where a hero of this power starts: two halls behind the record (floors behind the guild count as halls), but never in
 *  a hall that asks for more than the hero has, so one good run can not lock anybody into fights they lose. */
export function startWave(power: number) {
  let w = firstWave(Math.max(waveState().best, ((S.hold?.depth ?? 1) - 1) * HALL)); while (w > 1 && needPower(hallOf(w)) > power) w -= HALL; return w;
}
/** A run got to this wave: the record, and what the ladder pays for it. Prizes behind the start need a whole hall first. */
export function waveDone(reached: number, start: number): { record: boolean; won: Prize[] } {
  const w = waveState(), record = reached > w.best, won = LADDER.filter(p => reached >= p.at && (p.at >= start || reached >= start + HALL - 1) && !w.got.includes(p.at)).map(p => ({ ...p })); // as it stands before it is given
  w.best = Math.max(w.best, reached); w.top = Math.max(w.top, reached); for (const p of won) { w.got.push(p.at); p.give(); }
  save(); return { record, won };
}
/** The week's ladder, for the run sheet and the result. */
export function ladderHTML(power: number) {
  const now = waveState().top, start = startWave(power);
  const w = waveState(), open = LADDER.filter(p => !w.got.includes(p.at)), next = open[0], behind = open.filter(p => p.at < start), gate = start + HALL - 1;
  const from = Math.max(0, Math.min(LADDER.length - 5, next ? LADDER.indexOf(next) : LADDER.length)); // five at a time, from the first untaken
  const a = (p: Prize) => p.name.replace(/^(Guild|Gear|Hero|Rift)/, 'a $1'), all = open.filter(p => p.at <= gate).map(a).join(', ').replace(/, ([^,]*)$/, ' and $1');
  return `<section class="wl" aria-label="This week's prizes"><h3>This week's prizes</h3><ol>${LADDER.slice(from, from + 5).map(p => { const got = w.got.includes(p.at);
    return `<li class="${got ? 'got' : p === next || (behind.length && p.at <= gate) ? 'next' : ''}"><i><img src="${p.pic}" alt="" width="44" height="44"></i><b>Wave ${p.at}</b><span>${got ? 'Taken' : p.tag ?? p.name}</span></li>`; }).join('')}</ol>
    <p>${next ? `${now ? `Wave ${now} so far this week. ` : ''}${behind.length ? `Clear wave ${gate} for ${all}` : `Clear wave ${next.at} for ${a(next)}`}.` : 'All taken. New prizes on Monday.'}</p></section>`;
}
