// v55: the purse. The top bar shows at most four resources, the ones this place uses, and each only once it means something to the
// guild. A tap on any of them opens one sheet for all seven: what it is for, how today still pays, where it comes from and what it
// burns into, every line with a button that goes there. The rules and the numbers are in econ55.ts.
import './purse55.css';
import { cx, fmtN, resIcon, sheet } from './econ';
import { energy, energyCap, energyPill, nextPoint, RUN_COST } from './energy';
import { fmtLeft } from './econ';
import { S } from './state';
import { EMBER_AT, oreCount, raidLine, raidPay, raidsToday, runLine, RUNS_FULL, RUNS_HALF, runsToday, stokesLeft } from './econ55';
import { exchangeSheet, exLeft, exOpen, EX_KEEP } from './exchange55';
import { stockLeft, WEEK_STOCK } from './season';
import { heroKeys } from './calling';
import { sfx } from './sound';
import { track } from './analytics';
import type { BId } from './data';

export type Res = 'energy' | 'gold' | 'dust' | 'ore' | 'key' | 'laurels' | 'minisol';
export interface PurseDeps {
  go(tab: string): void; open(tab: never): boolean; has(tab: string): boolean; run(): void; raids(): void; build(id: BId): void; pyre(): void; talents(): void; steps(): void; gear(): void;
  energy(): void; packs(): void; gifts(): void; tasks(): void; wells(): number; /** a building that can use something now */ next(): BId;
}
let D: PurseDeps; export const purseInit = (d: PurseDeps) => { D = d; };
const isOpen = (t: string) => D.has(t) && D.open(t as never);

const NAME: Record<Res, string> = { energy: 'Energy', gold: 'Gold', dust: 'Rift Dust', ore: 'Ore', key: 'Guild keys', laurels: 'Laurels', minisol: 'Minisol' };
const FOR: Record<Res, string> = {
  energy: 'Lets you go down into the Rift. It comes back by itself.',
  gold: 'Builds your town and pays your people.',
  dust: 'Makes heroes stronger.',
  ore: 'Becomes gear in the Forge, and fuel for every big fire.',
  key: 'Opens chests and calls new heroes.',
  laurels: 'Won only in the arena, spent only there.',
  minisol: 'The rare one. It feeds the rarest fires.',
};
const ALL: Res[] = ['energy', 'gold', 'dust', 'ore', 'key', 'laurels', 'minisol'];
/** What each place uses, the most needed first. */
const PLACE: Record<string, Res[]> = {
  rift: ['energy', 'gold', 'dust', 'ore'], home: ['energy', 'gold', 'dust', 'ore'], map: ['energy', 'gold', 'dust', 'ore'], forge: ['ore', 'dust', 'gold', 'minisol'], squad: ['gold', 'dust', 'key', 'minisol'],
  chests: ['key', 'gold', 'dust', 'minisol'], market: ['gold', 'minisol', 'key', 'dust'], arena: ['laurels', 'gold', 'key', 'minisol'],
};
const have = (r: Res): number => r === 'energy' ? energy() : r === 'gold' ? S.gold : r === 'dust' ? S.dust ?? 0 : r === 'ore' ? oreCount() : r === 'key' ? S.bkeys ?? 0 : r === 'laurels' ? S.laurels ?? 0 : S.glass ?? 0;
/** A newcomer meets a resource when there is something to do with it. */
function known(r: Res) {
  const runs = S.hold?.runs ?? 0;
  if (r === 'laurels') return D.has('arena') && (isOpen('arena') || have(r) > 0);
  if (!S.flags.gate) return true;
  return r === 'energy' ? runs > 0 : r === 'gold' || r === 'dust' ? runs > 0 : r === 'ore' ? isOpen('forge') : r === 'key' ? have(r) > 0 || isOpen('chests') : have(r) > 0 && isOpen('home');
}
const pic = (r: Res, s: number, cls = '') => resIcon(r === 'laurels' ? 'laurel' : r, s, cls);

/** The chips of the top bar. `shown` is the gold still on screen while it counts up. */
export function purseHTML(tab: string, shown = S.gold) {
  return (PLACE[tab] ?? ['energy', 'gold', 'dust', 'key']).filter(known).slice(0, 4).map(r => r === 'energy' ? energyPill()
    : `<button class="chip p55 p-${r}" data-info="${r}" aria-label="${have(r).toLocaleString('en')} ${NAME[r]}">${pic(r, 24)}<b${r === 'gold' ? ' id="gold"' : ''}>${fmtN(r === 'gold' ? shown : have(r))}</b></button>`).join('');
}
export function bindPurse(app: ParentNode) {
  app.querySelectorAll<HTMLButtonElement>('.res .chip').forEach(c => c.onclick = () => openPurse((c.dataset.info ?? 'energy') as Res));
}

interface Way { a: string; b: string; go?: string; run?: () => void }
const upTo = (x: (Way | false)[]) => x.filter((w): w is Way => !!w);
function from(r: Res): Way[] {
  const run: Way = { a: 'Runs in the Rift', b: r === 'ore' ? 'Elites, guardians and hidden rooms drop it' : 'Every room you clear', go: 'Go', run: D.run }, raid = isOpen('home') && (S.bld?.gate ?? 0) > 0 && { a: 'Raids', b: 'Your heroes go alone', go: 'Send', run: D.raids };
  const tasks = isOpen('home') || (S.hold?.runs ?? 0) > 0 ? { a: 'Daily tasks', b: r === 'key' ? 'One key a day for all three' : 'All three together', go: 'See', run: D.tasks } : false;
  switch (r) {
    case 'energy': return upTo([{ a: 'Time', b: nextPoint() ? `The next point in ${fmtLeft(nextPoint())}` : 'It is full, so it waits' }, { a: 'Refill', b: 'With Rift Dust, four times a day', go: 'Refill', run: D.energy }, isOpen('home') && { a: 'Gifts', b: 'The daily gift and the courier', go: 'Open', run: D.gifts }]);
    case 'gold': return upTo([run, raid, (S.bld?.sluice ?? 0) > 0 && { a: 'The Ore Sluice', b: 'Fills while you are away', go: 'See', run: () => D.build('sluice') }, tasks]);
    case 'dust': return upTo([run, raid, D.wells() > 0 && { a: 'Rift Taps', b: 'The wells in your town', go: 'See', run: () => D.go('home') }, tasks]);
    case 'ore': return upTo([run, raid, (S.bld?.sluice ?? 0) > 0 && { a: 'The Ore Sluice', b: 'Fills while you are away', go: 'See', run: () => D.build('sluice') }]);
    case 'key': return upTo([tasks, { a: 'Guild levels', b: 'One with each new level', go: 'Go', run: D.run }, D.has('arena') && isOpen('arena') && { a: 'The arena shop', b: 'Up to four a week, for Laurels', go: 'Go', run: () => D.go('arena') }, isOpen('home') && { a: 'Gifts', b: 'The seventh day of the week', go: 'See', run: D.gifts }]);
    case 'laurels': return [{ a: 'Arena fights', b: 'Five a day bring Laurels', go: 'Fight', run: () => D.go('arena') }];
    default: return upTo([{ a: 'Trade gold', b: exOpen() ? (exLeft() === 1 ? 'You can take 1 more today' : `You can take ${exLeft()} more today`) : `Opens at Keep level ${EX_KEEP}`, go: exOpen() ? 'Trade' : undefined, run: exchangeSheet },
      { a: 'New floors', b: 'From the chests on the way down', go: 'Go', run: D.run }, isOpen('home') && { a: 'Gifts and the guild season', b: 'A little each day and every Monday', go: 'See', run: D.gifts }, isOpen('market') && { a: 'The Market', b: 'Packs for free devnet SOL', go: 'See', run: D.packs }]);
  }
}
function into(r: Res): Way[] {
  const home = isOpen('home'), squad = isOpen('squad'), rare = squad && S.heroes.some(h => h.rarity >= 2), keep = S.bld?.keep ?? 0;
  const talents = home && { a: 'Guild talents', b: 'Better runs, faster works, cheaper calls', go: 'Learn', run: D.talents }, build = home && { a: 'Buildings', b: 'Each level opens something new', go: 'Build', run: () => D.build(D.next()) };
  const ember = keep >= EMBER_AT && { a: 'The Keep\'s ember', b: 'Every hero grows by 1 power', go: 'Feed', run: () => D.build('keep') };
  switch (r) {
    case 'energy': return [{ a: 'A run', b: `${RUN_COST} energy each time`, go: 'Go', run: D.run }];
    case 'gold': return upTo([build, squad && { a: 'Hero levels', b: 'More power for good', go: 'Train', run: () => D.go('squad') }, talents, isOpen('market') && { a: 'Blades for hire', b: 'Extra hands for a day', go: 'Hire', run: () => D.go('market') }, exOpen() && { a: 'Minisol', b: 'A little each day', go: 'Trade', run: exchangeSheet }, ember]);
    case 'dust': return upTo([squad && { a: 'Hero levels and rarity', b: 'More power for good', go: 'Train', run: () => D.go('squad') }, squad && { a: 'Attack, health and more', b: 'Ten steps each', go: 'Train', run: D.steps }, talents, build, ember]);
    case 'ore': return upTo([isOpen('forge') && { a: 'New gear', b: 'Two to four ore a piece', go: 'Forge', run: () => D.go('forge') }, squad && S.items.length > 0 && { a: 'Better gear', b: 'Up to +10 on every piece', go: 'Improve', run: D.gear }, home && { a: 'Stoking the works', b: stokesLeft() ? `30 minutes off a building, ${stokesLeft()} left today` : 'Done for today', go: S.builds?.length ? 'Stoke' : undefined, run: () => D.build(D.next()) }, build, ember]);
    case 'key': return upTo([{ a: 'The Hero chest', b: `The next call takes ${heroKeys()} keys`, go: 'Go', run: () => D.go('chests') }, { a: 'Supply chests', b: S.chests ? (S.chests === 1 ? 'One key each, 1 chest waits' : `One key each, ${S.chests} chests wait`) : 'One key each', go: isOpen('squad') ? 'See' : undefined, run: () => document.dispatchEvent(new CustomEvent('rf-supply', { detail: 'any' })) }]);
    case 'laurels': return [{ a: 'The arena shop', b: 'Keys, gear chests, seals and looks', go: 'Go', run: () => D.go('arena') }];
    default: return upTo([rare && { a: 'Burning a Mythic or a Legendary', b: '30 or 100 for the fire they leave', go: 'Pyre', run: D.pyre }, rare && { a: 'The fifth flame', b: '300, once for a hero', go: 'Pyre', run: D.pyre }, isOpen('forge') && { a: 'A Legendary piece', b: '60, with Mythic ore and a good strike', go: 'Forge', run: () => D.go('forge') }, home && { a: 'Finishing a building now', b: '1 for every ten minutes', go: 'Build', run: () => D.build(D.next()) }, squad && { a: 'Training past the Hall', b: 'And the ore a gear upgrade lacks', go: 'Train', run: D.steps }]);
  }
}
/** Twelve marks for the runs of a day: tall ones pay in full, short ones half. What is spent has gone dark. */
function limit(r: Res) {
  if (r === 'energy') { const n = energy(), cap = energyCap(); return `<div class="pu-lim"><span class="pu-bar" aria-hidden="true"><i style="width:${Math.min(100, n / cap * 100)}%"></i></span><p>${n >= RUN_COST ? (Math.floor(n / RUN_COST) === 1 ? 'Enough for 1 run' : `Enough for ${Math.floor(n / RUN_COST)} runs`) : `Not enough for a run, which takes ${RUN_COST}`}</p></div>`; }
  if (r === 'minisol') return `<div class="pu-lim"><span class="pu-bar vio" aria-hidden="true"><i style="width:${stockLeft() / WEEK_STOCK * 100}%"></i></span><p>${stockLeft()} of ${WEEK_STOCK} left to trade or buy this week</p></div>`;
  if (r === 'key' || r === 'laurels') return '';
  const n = runsToday();
  return `<div class="pu-lim"><span class="pu-runs" aria-hidden="true">${Array.from({ length: RUNS_HALF }, (_, i) => `<i class="${i < RUNS_FULL ? 'full' : 'half'}${i < n ? ' out' : ''}"></i>`).join('')}</span><p>${runLine()}</p>${isOpen('home') && (S.bld?.gate ?? 0) > 0 && (raidsToday() || raidPay() < 1) ? `<p class="pu-raid">${raidLine()}</p>` : ''}</div>`;
}
const list = (id: string, title: string, w: Way[]) => w.length ? `<section class="pu-${id}"><h3>${title}</h3><ul>${w.map((x, i) => `<li><span><b>${x.a}</b><small>${x.b}</small></span>${x.go ? `<button class="btn sm" data-pu="${id}${i}" aria-label="${x.a}. ${x.go}">${x.go}</button>` : ''}</li>`).join('')}</ul></section>` : '';

export function openPurse(at: Res = 'gold') {
  let r = at; track('purse_opened', { resource: at });
  const seen = ALL.filter(x => known(x) || x === at);
  const { m, close } = sheet('pu55', 'Purse', '<div class="pu-in"></div>'), inner = m.querySelector<HTMLElement>('.pu-in')!;
  const draw = (focus = '') => {
    const f = from(r), b = into(r);
    inner.innerHTML = `${seen.length > 1 ? `<div class="pu-shelf" role="tablist" aria-label="What you hold">${seen.map(x => `<button role="tab" id="pu-${x}" aria-selected="${x === r}" aria-controls="pu-body" tabindex="${x === r ? 0 : -1}" data-res="${x}" aria-label="${NAME[x]}, ${have(x).toLocaleString('en')}">${pic(x, 38)}<b>${fmtN(have(x))}</b></button>`).join('')}</div>` : ''}
      <div id="pu-body" role="tabpanel" aria-labelledby="pu-${r}"><div class="pu-top">${pic(r, 92, 'pu-big')}<div><h2>${NAME[r]}</h2><p class="pu-n">${r === 'energy' ? `${energy()} of ${energyCap()}` : have(r).toLocaleString('en')}</p><p>${FOR[r]}</p></div></div>
      ${limit(r)}<div class="pu-two">${list('f', 'Where it comes from', f)}${list('b', 'What it burns into', b)}</div></div>`;
    inner.querySelectorAll<HTMLButtonElement>('[data-res]').forEach((t, i, all) => {
      t.onclick = () => { if (t.dataset.res === r) return; r = t.dataset.res as Res; sfx('tap'); draw(`#pu-${r}`); };
      t.onkeydown = e => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); all[(i + k + all.length) % all.length].click(); } };
    });
    inner.querySelectorAll<HTMLButtonElement>('[data-pu]').forEach(x => x.onclick = () => { const w = (x.dataset.pu![0] === 'f' ? f : b)[+x.dataset.pu!.slice(1)]; sfx('tap'); close(); setTimeout(() => w.run?.(), 260); });
    if (focus) inner.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  draw(); cx().bindArt(m);
}
