// v111: a look at a friend's base. People of a shared clan may see each other's base unless its owner has closed it; the server keeps
// only the levels of the buildings, the floor and the squad (clanhost.ts `visit`). Nothing here changes anything.
//
// Design plan. The guest sees what the owner sees, without its buttons: the painting with the friend's own buildings, tall as the screen
// lets it, and one row over it with who it is. Under it three facts and the squad. One button, to go home. No motion.
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { G } from './ctx';
import { BUILDINGS } from './data';
import { visit } from './clannet';
import { refused } from './ledger';
import { ringPower } from './five59';
import { track } from './analytics';

const num = (n: number) => Math.round(n).toLocaleString('en');
/** Places that have no level of their own in the save. */
const PLACES: Record<string, string> = { market: 'Market', vault: 'Temple of Keys', relics: 'Relic Hall' };
const nameOf = (key: string) => PLACES[key] ?? BUILDINGS.find(b => b.id === key)?.name ?? '';

/** Asks the server and opens the base; `then` closes what the guest came from. */
export async function visitSheet(who: string, then: () => void = () => {}) {
  const r = await visit(who); if (refused(r)) { G.toast(r.error, 'warn'); return; }
  const { stillTown } = await import('./town2d'), { base, five, name } = r, keep = base.b.keep ?? 1, power = five.reduce((a, e) => a + e.power, 0); track('base_visited', { keep }); then();
  const lv = { ...base.b, market: 1, vault: 1, ...(base.floor >= 4 ? { relics: 1 } : {}) };
  setTimeout(() => sheet('visit111', () => `${closeBtn()}<div class="sh16-body v111"><header><h2>${esc(name)}</h2><p>Keep, level ${keep}</p></header>
    ${stillTown(lv, (k, n) => `${nameOf(k)}${PLACES[k] ? '' : ` <b>${n}</b>`}`)}
    <ul class="v111-f"><li><b>${base.far ? base.far : base.floor}</b><span>${base.far ? 'Marks of the far side' : 'Farthest floor'}</span></li><li><b>${num(base.heroes)}</b><span>Heroes</span></li><li><b>${num(power)}</b><span>Squad power</span><small>yours ${num(ringPower())}</small></li></ul>
    <div class="v111-five">${five.map(e => `<i>${faceImg({ hid: e.hid, cls: e.cls })}</i>`).join('')}</div><button class="btn big" data-close>Back to the clan</button></div>`, () => {}), 240);
}
