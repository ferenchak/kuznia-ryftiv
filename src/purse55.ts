// v55: the purse. The top bar shows at most four resources, the ones this place uses, and each only once it means something to the
// guild. A tap on any of them opens one sheet for all seven: what it is for, how today still pays, where it comes from and what it
// burns into, every line with a button that goes there. The rules and the numbers are in econ55.ts.
import './purse55.css';
import { cx, fmtLeft, fmtN, resIcon, sheet, svg } from './econ';
import { energy, energyCap, energyPill, nextPoint, RUN_COST } from './energy';
import { S } from './state';
import { CROWN_GLASS, EMBER_AT, oreCount, oreFor, STOKE, raidLine, raidPay, raidsToday, stokesLeft } from './econ55';
import { exchangeSheet, exCost, exLeft, exOpen, EX_KEEP } from './exchange55';
import { stockLeft, WEEK_STOCK } from './season';
import { KEY_SHARDS, keysHeld, SHARD_DUST, SHARD_PIC, SHARD_WAIT, shardRow, shards, shardsText, weekLeft, weekText } from './keys62';
import { restCost, restMarks, restsLeft, squadLine } from './rest62';
import { five } from './five59';
import { musterOpen, musterSheet } from './muster';
import { faceImg } from './avatars';
import { TIER_COLOR } from './data';
import { crownWaits } from './flames';
import { LEGEND_AT } from './recipes100';
import { sfx } from './sound';
import { track } from './analytics';
import type { BId } from './data';

export type Res = 'energy' | 'gold' | 'dust' | 'ore' | 'key' | 'laurels' | 'minisol';
export interface PurseDeps {
  go(tab: string): void; /** the Temple with the Hero chest on the altar */ temple(): void; open(tab: never): boolean; has(tab: string): boolean; run(): void; clan(): void; raids(): void; build(id: BId): void; pyre(): void; talents(): void; steps(): void; gear(): void; /** there is a Legendary piece that can still be tempered */ hot(): boolean; temper(): void;
  energy(): void; packs(): void; gifts(): void; tasks(): void; wells(): number; /** a building that can use something now */ next(): BId;
  /** the player has met this: raids, town, tasks, gift */ met(k: string): boolean; /** the building to raise now */ build1(): { id: BId; name: string; level: number } | undefined; /** the leader, when a level can be paid */ train(): string | undefined; call(): boolean;
}
let D: PurseDeps; export const purseInit = (d: PurseDeps) => { D = d; };
const isOpen = (t: string) => D.has(t) && D.open(t as never);

const NAME: Record<Res, string> = { energy: 'Energy', gold: 'Gold', dust: 'Rift Dust', ore: 'Ore', key: 'Keys', laurels: 'Laurels', minisol: 'Minisol' };
const ONE: Partial<Record<Res, string>> = { key: 'Key', laurels: 'Laurel' };
const FOR: Record<Res, string> = {
  energy: 'Every run in the Rift takes some. It comes back by itself.',
  gold: 'Pays for buildings, hero levels and hiring.',
  dust: 'Pays for hero levels, talents and buildings.',
  ore: 'Makes gear in the Forge and builds the higher levels.',
  key: 'Ten shards make a key, and a key opens a Hero chest.',
  laurels: 'Won in the arena. Pay in the arena shop.',
  minisol: 'Pays for the rarest things and finishes buildings at once.',
};
const ALL: Res[] = ['energy', 'gold', 'dust', 'ore', 'key', 'laurels', 'minisol'];
const have = (r: Res): number => r === 'energy' ? energy() : r === 'gold' ? S.gold : r === 'dust' ? S.dust ?? 0 : r === 'ore' ? oreCount() : r === 'key' ? S.bkeys ?? 0 : r === 'laurels' ? S.laurels ?? 0 : S.glass ?? 0;
/** A newcomer meets a resource when there is something to do with it. */
function known(r: Res) {
  const runs = S.hold?.runs ?? 0;
  if (r === 'laurels') return D.has('arena') && (isOpen('arena') || have(r) > 0);
  if (!S.flags.gate) return true;
  return r === 'energy' || r === 'gold' ? runs > 0 : r === 'dust' ? isOpen('squad') || (S.bld?.keep ?? 1) > 1 : r === 'ore' ? isOpen('forge') : r === 'key' ? isOpen('chests') && (have(r) > 0 || shards() > 0 || (S.called ?? 0) > 0) : have(r) > 0 && ((S.hold?.depth ?? 1) > 1 || (S.bld?.keep ?? 1) > 1);
}
const pic = (r: Res, s: number, cls = '') => resIcon(r === 'laurels' ? 'laurel' : r, s, cls);

/** v56: the top bar. Every resource the player has met, always in the same order, so each keeps its place on every screen.
    `shown` is the gold still on screen while it counts up. */
export function purseHTML(shown = S.gold) {
  return ALL.filter(known).map(r => r === 'energy' ? energyPill()
    : r === 'key' && !keysHeld() ? `<button class="rz" data-info="key" aria-label="No key yet, ${shardsText()}"><img class="sh62-ic" src="${SHARD_PIC}" alt="" width="24" height="24"><b>${shards()}/${KEY_SHARDS}</b></button>` : `<button class="rz" data-info="${r}" aria-label="${have(r).toLocaleString('en')} ${have(r) === 1 && ONE[r] || NAME[r]}">${pic(r, 24)}<b${r === 'gold' ? ' id="gold"' : ''}>${fmtN(r === 'gold' ? shown : have(r))}</b></button>`).join('');
}
export function bindPurse(app: ParentNode) {
  app.querySelectorAll<HTMLButtonElement>('.res .rz').forEach(c => c.onclick = () => openPurse((c.dataset.info ?? 'energy') as Res));
}

interface Way { a: string; b: string; /** its picture */ i?: string; go?: string; run?: () => void }
/** v100: every source and every use has the picture of its place, the same one as in the dock and the town, so the list reads without its words. */
const PIC: Record<string, string> = { 'Runs in the Rift': 'v44/dock-rift', 'A run': 'v44/dock-rift', 'New floors': 'v44/dock-rift', 'Base levels': 'v44/dock-town', Raids: 'v44/r-map', 'Daily tasks': 'v44/ri-tasks', 'The arena shop': 'v55/dock-arena', 'Arena fights': 'v55/dock-arena', 'The clan': 'v44/s-guild',
  'Survival and the Deep run': 'v44/ri-deep', 'The Muster': 'v44/dock-heroes', Gifts: 'v44/gift', 'Gifts and the guild season': 'v44/gift', 'The Market': 'v44/dock-shop', 'Blades for hire': 'v44/dock-shop', 'The Hero chest': 'v44/dock-temple', 'Shards above 12 a week': 'v44/r-dust', 'New gear': 'v44/dock-forge', 'A Legendary piece': 'v44/dock-forge', 'Better gear': 'v44/r-hammer', Tempering: 'v44/r-hammer',
  Buildings: 'v44/dock-town', 'Finishing a building now': 'v44/dock-town', 'Hero levels': 'v44/dock-heroes', 'Hero levels and rarity': 'v44/dock-heroes', 'The barracks': 'v44/r-shield', 'Trade gold': 'v44/r-gold', Minisol: 'v44/r-minisol', 'Base talents': 'v44/r-book', 'The Ore Sluice': 'v44/r-ore', 'Rift Taps': 'v44/r-dust', Refill: 'v44/r-dust', Time: 'v44/r-energy',
  'Rest for a tired Marshal': 'v44/r-heal', 'Attack, health and more': 'v44/r-heart', 'Training past the Hall': 'v44/r-heart', 'The fifth flame': 'v55/crown', 'The Keep\'s ember': 'v44/r-energy', 'Stoking the works': 'v44/r-hammer' };
const upTo = (x: (Way | false)[]) => x.filter((w): w is Way => !!w);
function from(r: Res): Way[] {
  const run: Way = { a: 'Runs in the Rift', b: r === 'ore' ? 'Elites, guardians and hidden rooms drop it' : 'Every room you clear', go: 'Go', run: D.run }, raid = D.met('raids') && { a: 'Raids', b: 'Your heroes go alone', go: 'Send', run: D.raids };
  const tasks = D.met('tasks') ? { a: 'Daily tasks', b: r === 'key' ? 'One shard a day for all three' : 'All three together', go: 'See', run: D.tasks } : false;
  switch (r) {
    case 'energy': return upTo([{ a: 'Time', b: nextPoint() ? `The next point in ${fmtLeft(nextPoint())}` : 'It is full, so it waits' }, known('dust') && { a: 'Refill', b: 'With Rift Dust, four times a day', go: 'Refill', run: D.energy }, D.met('gift') && { a: 'Gifts', b: 'The daily gift and the courier', go: 'Open', run: D.gifts }]);
    case 'gold': return upTo([run, raid, (S.bld?.sluice ?? 0) > 0 && { a: 'The Ore Sluice', b: 'Fills while you are away', go: 'See', run: () => D.build('sluice') }, tasks]);
    case 'dust': return upTo([run, raid, D.wells() > 0 && { a: 'Rift Taps', b: 'The wells in your town', go: 'See', run: () => D.go('home') }, tasks]);
    case 'ore': return upTo([run, raid, (S.bld?.sluice ?? 0) > 0 && { a: 'The Ore Sluice', b: 'Fills while you are away', go: 'See', run: () => D.build('sluice') }]);
    case 'key': return upTo([tasks, { a: 'Base levels', b: 'One shard with each new level', go: 'Go', run: D.run }, D.has('arena') && isOpen('arena') && { a: 'The arena shop', b: 'Two shards a week, for Laurels', go: 'Go', run: () => D.go('arena') }, D.has('arena') && isOpen('arena') && { a: 'The clan', b: 'Up to three shards a week for the work on the boss', go: 'Go', run: D.clan }, { a: 'Survival and the Deep run', b: 'Up to six shards a week, for long runs', go: 'Go', run: D.run }, musterOpen() && { a: 'The Muster', b: 'One shard for each of its five seats', go: 'See', run: musterSheet }, D.met('gift') && { a: 'Gifts', b: 'Two shards on the seventh day', go: 'See', run: D.gifts }]);
    case 'laurels': return [{ a: 'Arena fights', b: 'Five a day bring Laurels', go: 'Fight', run: () => D.go('arena') }];
    default: return upTo([{ a: 'Trade gold', b: exOpen() ? (exLeft() === 1 ? 'You can take 1 more today' : `You can take ${exLeft()} more today`) : `Opens at Keep level ${EX_KEEP}`, go: exOpen() ? 'Trade' : undefined, run: exchangeSheet },
      { a: 'New floors', b: 'From the chests on the way down', go: 'Go', run: D.run }, isOpen('home') && { a: 'Gifts and the guild season', b: 'A little each day and every Monday', go: 'See', run: D.gifts }, isOpen('market') && { a: 'The Market', b: 'Packs for free devnet SOL', go: 'See', run: D.packs }]);
  }
}
function into(r: Res): Way[] {
  const home = D.met('town'), squad = isOpen('squad'), keep = S.bld?.keep ?? 0;
  const talents = home && squad && (S.bld?.keep ?? 1) >= 2 && { a: 'Base talents', b: 'Better runs, faster works, cheaper calls', go: 'Learn', run: D.talents }, build = home && { a: 'Buildings', b: 'Each level opens something new', go: 'Build', run: () => D.build(D.next()) };
  const ember = keep >= EMBER_AT && { a: 'The Keep\'s ember', b: 'Burn it here, and every hero grows by 1 power', go: 'Feed', run: () => D.build('keep') };
  const hot = D.hot(), temper = hot && { a: 'Tempering', b: r === 'ore' ? '1 Mythic ore each time, for a Legendary piece' : 'A Legendary piece gains 4 power each time, up to ten times', go: 'See', run: () => D.temper() };
  const men = squad && { a: 'The barracks', b: r === 'ore' ? 'Soldiers of your Marshals, from their second level' : 'Soldiers for each of your Marshals', go: 'See', run: () => D.go('squad') };
  switch (r) {
    case 'energy': return [{ a: 'A run', b: `${RUN_COST} energy each time`, go: 'Go', run: D.run }];
    case 'gold': return upTo([build, squad && { a: 'Hero levels', b: 'More power for good', go: 'Train', run: () => D.go('squad') }, talents, isOpen('market') && { a: 'Blades for hire', b: 'Extra hands for a day', go: 'Hire', run: () => D.go('market') }, exOpen() && { a: 'Minisol', b: 'Trade a little gold each day', go: 'Trade', run: exchangeSheet }, temper, ember]);
    case 'dust': return upTo([squad && restsLeft() > 0 && { a: 'Rest for a tired Marshal', b: `${restCost()} dust, and the next two runs pay in full`, go: 'See', run: () => D.go('squad') }, men, squad && { a: 'Hero levels and rarity', b: 'More power for good', go: 'Train', run: () => D.go('squad') }, squad && { a: 'Attack, health and more', b: 'Ten steps each', go: 'Train', run: D.steps }, talents, build, ember]);
    case 'ore': return upTo([men, isOpen('forge') && { a: 'New gear', b: 'From two ore a piece', go: 'Forge', run: () => D.go('forge') }, squad && S.items.length > 0 && { a: 'Better gear', b: 'Up to +10 on every piece', go: 'Improve', run: D.gear }, temper, home && !!S.builds?.length && { a: 'Stoking the works', b: stokesLeft() ? `Burn ore and a building is done 30 minutes sooner, ${stokesLeft()} left today` : 'Done for today', go: S.builds?.length ? 'Stoke' : undefined, run: () => D.build(D.next()) }, (S.bld?.keep ?? 1) >= 2 && build, ember]);
    case 'key': return upTo([{ a: 'The Hero chest', b: 'One key, one hero', go: 'Go', run: () => D.temple() }, { a: 'Shards above 12 a week', b: `${SHARD_WAIT} wait for Monday, the rest become ${SHARD_DUST} dust each` }]);
    case 'laurels': return [{ a: 'The arena shop', b: 'Key shards, gear chests, seals and looks', go: 'Go', run: () => D.go('arena') }];
    default: return upTo([squad && { a: 'The fifth flame', b: '300, once for a hero', go: 'Pyre', run: D.pyre }, temper, isOpen('forge') && (S.bld?.furnace ?? 0) >= LEGEND_AT && { a: 'A Legendary piece', b: '60, with Mythic ore and a good strike', go: 'Forge', run: () => D.go('forge') }, home && { a: 'Finishing a building now', b: '1 for every ten minutes', go: 'Build', run: () => D.build(D.next()) }, squad && { a: 'Training past the Hall', b: 'And the ore a gear upgrade lacks', go: 'Train', run: D.steps }]);
  }
}
/** The one sensible thing to do now with it: a sentence, and a button when there is something to press. */
function lead(r: Res): Way {
  const run: Way = { a: 'Go down into the Rift for more.', b: '', go: 'Go', run: D.run }, b1 = D.met('town') ? D.build1() : undefined, hero = D.train(), job = S.builds?.[0];
  const raise: Way | undefined = b1 && { a: b1.level > 1 ? `Raise the ${b1.name.replace(/^The /, '')} to level ${b1.level}.` : `Build the ${b1.name.replace(/^The /, '')}.`, b: '', go: 'Build', run: () => D.build(b1.id) }, train: Way | undefined = hero ? { a: `${hero} can grow a level now.`, b: '', go: 'Train', run: () => D.go('squad') } : undefined;
  switch (r) {
    case 'energy': return energy() >= RUN_COST ? { a: 'You have enough for a run.', b: '', go: 'Go', run: D.run } : { a: `The next point comes in ${fmtLeft(nextPoint())}.`, b: '', go: known('dust') ? 'Refill' : undefined, run: D.energy };
    case 'gold': return raise ?? train ?? run;
    case 'dust': return train ?? raise ?? run;
    case 'ore': return oreCount() < 2 ? run : !S.items.length ? { a: 'Make your first gear.', b: '', go: 'Forge', run: () => D.go('forge') } : job && stokesLeft() && oreFor(STOKE.ore) ? { a: 'Burn some, and your building is done 30 minutes sooner.', b: '', go: 'Stoke', run: () => D.build(job.id) } : raise ?? { a: 'Make better gear.', b: '', go: 'Forge', run: () => D.go('forge') };
    case 'key': return D.call() ? { a: 'A Hero chest can be opened.', b: '', go: 'Open', run: () => D.temple() } : !weekLeft() ? { a: 'This week\'s shards are all found. More come on Monday.', b: '' } : D.met('tasks') ? { a: 'Do today\'s three tasks for one more shard.', b: '', go: 'See', run: D.tasks } : { a: 'A new base level brings one more shard.', b: '', go: 'Go', run: D.run };
    case 'laurels': return { a: 'Win a fight in the arena.', b: '', go: 'Fight', run: () => D.go('arena') };
    default: return S.heroes.some(crownWaits) && have(r) >= CROWN_GLASS ? { a: 'A fifth flame can be lit.', b: '', go: 'Pyre', run: D.pyre } : exOpen() && exLeft() && S.gold >= exCost(1) * 5 ? { a: 'Trade some gold for it today.', b: '', go: 'Trade', run: exchangeSheet } : { a: 'Clear new floors for more, and save it for a rare piece.', b: '', go: 'Go', run: D.run };
  }
}
/** What limits it: the energy, the week, or how fresh each Marshal is. */
function limit(r: Res) {
  if (r === 'energy') { const n = energy(), cap = energyCap(); return `<div class="pu-lim"><span class="pu-bar" aria-hidden="true"><i style="width:${Math.min(100, n / cap * 100)}%"></i></span><p>${n >= RUN_COST ? (Math.floor(n / RUN_COST) === 1 ? 'Enough for 1 run' : `Enough for ${Math.floor(n / RUN_COST)} runs`) : `Not enough for a run, which takes ${RUN_COST}`}</p></div>`; }
  if (r === 'minisol') return `<div class="pu-lim"><span class="pu-bar vio" aria-hidden="true"><i style="width:${stockLeft() / WEEK_STOCK * 100}%"></i></span><p>${stockLeft()} of ${WEEK_STOCK} left to trade or buy this week</p></div>`;
  if (r === 'laurels') return '';
  if (r === 'key') return `<div class="pu-lim">${shardRow()}<p>${shardsText()}. ${weekText()}</p></div>`;
  return `<div class="pu-lim"><div class="pu-sq" aria-hidden="true">${five().map(h => `<span style="--tc:${TIER_COLOR[h.rarity]}">${faceImg(h)}${restMarks(h)}</span>`).join('')}</div><p>${squadLine()}</p>${D.met('raids') && (raidsToday() || raidPay() < 1) ? `<p class="pu-raid">${raidLine()}</p>` : ''}</div>`;
}
const list = (id: string, title: string, w: Way[]) => w.length ? `<section class="pu-${id}"><h3>${title}</h3><ul>${w.map((x, i) => `<li>${PIC[x.a] ? `<img class="pu-ic" src="/img/${PIC[x.a]}.webp?v=1" alt="" loading="lazy">` : '<i class="pu-ic"></i>'}<span><b>${x.a}</b><small>${x.b}</small></span>${x.go ? `<button class="btn sm" data-pu="${id}${i}" aria-label="${x.a}. ${x.go}">${x.go}</button>` : ''}</li>`).join('')}</ul></section>` : '';

/** v110: all seven on one screen. What brings each one stands on its left as pictures of places, what it pays for on its right. */
const PLACE = (w: Way[], n: number) => [...new Set(w.map(x => PIC[x.a]).filter(Boolean))].slice(0, n).map(p => `<img src="/img/${p}.webp?v=1" alt="" width="24" height="24" loading="lazy">`).join('');
const MEET: Record<Res, string> = { energy: '', gold: 'Your first run brings it.', dust: 'It comes when heroes can grow.', ore: 'It comes with the Forge.', key: 'They come with the Temple.', laurels: 'They come with the arena.', minisol: 'It comes from floor 2 on.' };
const rowHTML = (r: Res) => { const met = known(r), a = met ? PLACE(from(r), 3) : '', b = met ? PLACE(into(r), 3) : '';
  return `<li><button data-all="${r}" ${met ? '' : 'disabled'}>${pic(r, 48)}<span><b>${NAME[r]}</b><small>${met ? FOR[r] : MEET[r]}</small>${a && b ? `<i class="pu-way" aria-hidden="true">${a}${svg('<path d="M4 12h14M13 6l6 6-6 6"/>', 16)}${b}</i>` : ''}</span>${met ? `<strong>${fmtN(have(r))}</strong>` : ''}</button></li>`; };
const allHTML = () => `<ul class="pu-all">${ALL.map(rowHTML).join('')}</ul>`;

export function openPurse(at: Res | 'all' = 'gold') {
  let all = at === 'all', r: Res = at === 'all' ? 'gold' : at; track('purse_opened', { resource: at });
  const { m, close } = sheet('pu55', 'Purse', '<div class="pu-in"></div>'), inner = m.querySelector<HTMLElement>('.pu-in')!;
  const seen = ALL.filter(x => known(x) || x === at), head = m.querySelector('.ec-head h2')!, flip = document.createElement('button'); flip.className = 'btn sm ghost pu-flip'; head.after(flip); flip.onclick = () => { all = !all; sfx('tap'); draw(); };
  const draw = (focus = '') => {
    head.textContent = all ? 'Seven resources' : 'Purse'; flip.textContent = all ? 'Back' : 'All seven';
    if (all) { inner.innerHTML = allHTML(); inner.querySelectorAll<HTMLButtonElement>('[data-all]').forEach(b => b.onclick = () => { r = b.dataset.all as Res; all = false; sfx('tap'); draw(`#pu-${r}`); }); return; }
    const f = from(r), b = into(r), n = lead(r);
    inner.innerHTML = `${seen.length > 1 ? `<div class="pu-shelf" role="tablist" aria-label="What you hold">${seen.map(x => `<button role="tab" id="pu-${x}" aria-selected="${x === r}" aria-controls="pu-body" tabindex="${x === r ? 0 : -1}" data-res="${x}" aria-label="${NAME[x]}, ${have(x).toLocaleString('en')}">${pic(x, 34)}<small>${NAME[x]}</small><b>${fmtN(have(x))}</b></button>`).join('')}</div>` : ''}
      <div id="pu-body" role="tabpanel" aria-labelledby="pu-${r}"><div class="pu-top">${pic(r, 92, 'pu-big')}<div><h2>${NAME[r]}</h2><p class="pu-n">${r === 'energy' ? `${energy()} of ${energyCap()}` : have(r).toLocaleString('en')}</p><p>${FOR[r]}</p></div></div>
      <p class="pu-next"><span><b>Next:</b> <span>${n.a}</span></span>${n.go ? `<button class="btn primary sm" data-pu="n0" aria-label="${n.a} ${n.go}">${n.go}</button>` : ''}</p>
      ${limit(r)}<div class="pu-two">${r === 'energy' && b.length < 2 ? '' /* the strip above already says it */ : list('b', 'What to spend it on', b)}${list('f', 'Where it comes from', f)}</div></div>`;
    inner.querySelectorAll<HTMLButtonElement>('[data-res]').forEach((t, i, all) => {
      t.onclick = () => { if (t.dataset.res === r) return; r = t.dataset.res as Res; sfx('tap'); draw(`#pu-${r}`); };
      t.onkeydown = e => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); all[(i + k + all.length) % all.length].click(); } };
    });
    inner.querySelectorAll<HTMLButtonElement>('[data-pu]').forEach(x => x.onclick = () => { const w = ({ f, b, n: [n] } as Record<string, Way[]>)[x.dataset.pu![0]][+x.dataset.pu!.slice(1)]; sfx('tap'); close(); setTimeout(() => w.run?.(), 260); });
    const on = inner.querySelector<HTMLElement>('.pu-shelf [aria-selected="true"]'), sh = on?.parentElement; if (on && sh) sh.scrollLeft = on.offsetLeft - (sh.clientWidth - on.offsetWidth) / 2;
    if (focus) (inner.querySelector<HTMLElement>(focus) ?? flip).focus({ preventScroll: true });
  };
  draw(); cx().bindArt(m);
}
