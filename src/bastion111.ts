// v111: the Bastion, the one building a whole guild raises. All light the guild gathers and the places of its Sundays go into it from the
// first week of a season to the last, so it can only grow; the next season begins with its first stone. Each floor brings 2% more gold
// home from every run, for everybody in the guild. Rules: guild66.ts BASTION; the server counts it for clans of people (clanhost.ts).
//
// Design plan. One picture that changes with every floor, five squares under it that say how far, and one line that says what it gives.
// The pictures are the keeps of v45: a yard with a scaffold, a watchtower, three keeps, and the last one lit in gold. No button: it grows
// from what the player does anyway. Palette and type are the guild's. No motion.
import { lastView, net, shared } from './clannet';
import { weekOf } from './season';
import { guildInf } from './centre67';
import { BASTION, BASTION_GOLD, bastionOf, seasonNo } from './guild66';

const num = (n: number) => Math.round(n).toLocaleString('en');
/** What has been put into it this season. */
export const bastionNow = () => { const h = shared() ? net()?.hall : undefined, was = h && h.no === seasonNo(weekOf()) && Number.isFinite(h.n) ? h.n : undefined, n = (shared() ? lastView()?.guild?.hall ?? was : undefined) ?? guildInf(); return { n, ...bastionOf(n) }; };
/** Gold of a run, times this. */
export const bastionGold = () => 1 + BASTION_GOLD / 100 * bastionNow().lv;
const PIC = ['scaffold', 'tower', 'keep1', 'keep2', 'keep3', 'keep3'];
export function bastionHTML(): string {
  const b = bastionNow(), top = b.to === undefined, part = top ? 1 : (b.n - b.from) / (b.to! - b.from);
  return `<section class="cl-box b111 l${b.lv}"><div class="b111-pic" aria-hidden="true"><img src="/img/v45/${PIC[b.lv]}.webp?v=2" alt="" loading="lazy"></div>
    <div class="b111-t"><h3>The Bastion</h3><ol class="b111-f" role="img" aria-label="Floor ${b.lv} of ${BASTION.length}">${BASTION.map((_, i) => `<li class="${i < b.lv ? 'on' : i === b.lv ? 'now' : ''}" style="--v:${i === b.lv ? part.toFixed(3) : 0}"><i></i></li>`).join('')}</ol>
    <p>${b.lv ? `<b class="b111-g"><i class="coin"></i>+${b.lv * BASTION_GOLD}%</b> gold from every run, for the whole guild.` : 'The guild’s influence raises it. Each floor brings more gold from every run.'}</p>
    <p class="b111-n">${top ? 'It stands whole until the season ends.' : `<b>${num(b.n)}</b> of ${num(b.to!)} influence to ${b.lv ? 'the next' : 'the first'} floor`}</p></div></section>`;
}
