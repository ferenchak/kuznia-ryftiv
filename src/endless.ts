// v43: Endless. The waves themselves are in rift.ts (o.endless) and rooms.ts (waveKind, hallOf); this file keeps the
// guild's best wave and the week's ladder: five prizes, each paid once a week when a run gets that far.
import './v43.css';
import { cx } from './econ';
import type { El } from './data';
import { grantRelics, rollRelic } from './relics';
import { firstWave, HALL, needPower, hallOf } from './rooms';
import { S, save, pick } from './state';

interface Prize { at: number; name: string; pic: string; give(): void }
const dust = (n: number) => { S.dust = (S.dust ?? 0) + n; };
export const LADDER: Prize[] = [
  { at: 10, name: '60 dust', pic: '/img/v36/r-dust.webp', give: () => dust(60) },
  { at: 15, name: 'Guild key', pic: '/img/v36/r-key.webp', give: () => { S.bkeys = (S.bkeys ?? 0) + 1; } },
  { at: 20, name: 'Gear chest', pic: '/img/v38/chest-gear-s.webp', give: () => { S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; } },
  { at: 30, name: '2 Mythic ore and a relic', pic: '/img/v36/r-ore.webp', give: () => { const all = ['iron', 'ash', 'crystal', 'copper'] as El[]; cx().addMat(pick(all), 2); cx().addMat(pick(all), 2); grantRelics([rollRelic(6)]); } },
  { at: 40, name: 'Hero chest', pic: '/img/v38/chest-hero-s.webp', give: () => { S.hchest = (S.hchest ?? 0) + 1; } },
];
/** The guild's Endless record. `top` and `got` belong to the week in `week` (main.ts holdState keeps that). */
export function waveState() {
  const h = S.hold! as NonNullable<typeof S.hold>, w = (h.wave ??= { best: 0, week: h.week, top: 0, got: [] });
  if (w.week !== h.week) { w.week = h.week; w.top = 0; w.got = []; }
  return w;
}
export const startWave = () => firstWave(Math.max(waveState().best, ((S.hold?.depth ?? 1) - 1) * HALL)); // floors behind the guild count as halls
/** The power the hall this run starts in asks for. */
export const startNeed = () => needPower(hallOf(startWave()));
/** A run got to this wave: the record, and what the ladder pays for it. */
export function waveDone(reached: number): { record: boolean; won: Prize[] } {
  const w = waveState(), record = reached > w.best, won = LADDER.filter(p => reached >= p.at && !w.got.includes(p.at));
  w.best = Math.max(w.best, reached); w.top = Math.max(w.top, reached); for (const p of won) { w.got.push(p.at); p.give(); }
  save(); return { record, won };
}
/** The week's ladder, for the run sheet and the result. */
export function ladderHTML(now = waveState().top) {
  const w = waveState(), next = LADDER.find(p => !w.got.includes(p.at));
  return `<section class="wl" aria-label="This week's prizes"><h3>This week's prizes</h3><ol>${LADDER.map(p => { const got = w.got.includes(p.at);
    return `<li class="${got ? 'got' : p === next ? 'next' : ''}"><i><img src="${p.pic}" alt="" width="44" height="44"></i><b>Wave ${p.at}</b><span>${got ? 'Taken' : p.name}</span></li>`; }).join('')}</ol>
    <p>${next ? `${now ? `Wave ${now} so far this week. ` : ''}Clear wave ${Math.max(next.at, startWave())} for ${next.name.replace(/^(Guild|Gear|Hero)/, 'a $1')}.` : 'All taken. New prizes on Monday.'}</p></section>`;
}
