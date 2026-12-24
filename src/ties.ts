// v53: who a hero knows. Twenty pairs of friends among the forty (voicetext.ts), and the other moments of the same
// person. Shown when three answer the chest, and on the hero card. Words only: it gives no power.
import { countOf } from '../shared/places.mjs';
import { G, type CHero } from './ctx';
import { HEROES, shortName } from './data';
import { esc } from './grid';
import { faceImg } from './avatars';
import { plural } from './people';
import { S, type Hero } from './state';
import { FRIEND, GREET } from './voicetext';
import { sfx } from './sound';

const num = (n: number) => n.toLocaleString('en'), nameOf = (hid: string) => shortName(HEROES.find(h => h.id === hid)?.name ?? '');
/** How many of the ten thousand are this person. */
export const momentsOf = (hid: string) => [0, 1, 2, 3, 4].reduce((a, t) => a + countOf(hid, t), 0);
/** What a caller hears from one of the three, and what that one has to do with the guild. */
export function answerOf(h: Pick<Hero, 'hid' | 'id' | 'name'>): { say: string; tie: string } {
  const hid = h.hid ?? '', name = shortName(h.name), f = FRIEND[hid], twin = G.S.heroes.filter(o => o.hid === hid && o.id !== h.id).length;
  const tie = f && G.S.heroes.some(o => o.hid === f.hid) ? `An old friend of ${nameOf(f.hid)}, who is in your guild.` : f && S.graves?.some(g => g.hid === f.hid) ? `An old friend of ${nameOf(f.hid)}, whom your guild burned.`
    : twin ? twin === 1 ? `Another ${name} is in your guild, from another moment.` : `${num(twin)} ${plural(name)} are in your guild, each from another moment.` : `One of the ${num(momentsOf(hid))} moments the night kept.`;
  return { say: GREET[hid] ?? '', tie };
}
export function tiesHTML(h: CHero): string {
  const hid = h.hid ?? '', f = FRIEND[hid]; if (!f) return '';
  const pal = G.S.heroes.filter(o => o.hid === f.hid).sort((a, b) => b.rarity - a.rarity || G.heroPower(b) - G.heroPower(a))[0], name = nameOf(f.hid), grave = pal ? undefined : [...(S.graves ?? [])].reverse().find(g => g.hid === f.hid), mine = G.S.heroes.filter(o => o.hid === hid).length;
  const where = pal ? 'In your guild. Go to them' : grave ? `Burned. ${grave.toName}${grave.toName.includes(',') ? ',' : ''} carries the fire` : `Not with you. ${num(momentsOf(f.hid))} of the ten thousand are ${name}`;
  const inner = `<i>${faceImg({ hid: f.hid, cls: HEROES.find(d => d.id === f.hid)!.cls })}</i><span><b>Friend of ${esc(name)}</b><q>${esc(f.line)}</q><small>${esc(where)}</small></span>`;
  return `<section class="tie53" aria-label="Who ${esc(shortName(h.name))} knows">${pal ? `<button class="tie-r on" data-tie="${pal.id}">${inner}</button>` : `<div class="tie-r ${grave ? 'ash' : ''}">${inner}</div>`}
    <p>The night kept ${esc(shortName(h.name))} at ${num(momentsOf(hid))} of its ten thousand moments. ${mine > 1 ? `${num(mine)} of them live under your roof.` : h.born ? 'This is the one you have.' : 'This one is not among them.'}</p></section>`;
}
export function bindTies(m: HTMLElement) {
  m.querySelector<HTMLButtonElement>('[data-tie]')?.addEventListener('click', e => { const id = (e.currentTarget as HTMLElement).dataset.tie; sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: id })), 260); });
}
