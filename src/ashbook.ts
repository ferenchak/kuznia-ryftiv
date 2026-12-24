// v53: two lists of people. The book of ash: everyone this guild has burned, with their last words. The thirty: every
// Legendary number and who it is. Other screens open them with openAshBook() and openThirty().
import { G } from './ctx';
import { S, type Hero } from './state';
import { HERO_POOL, HEROES, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { castHTML, paintCasts } from './cast';
import { sealSVG } from './sealsvg';
import { BOOK_MAX, unnamed, type Grave } from './graves';
import { joinName, personOf } from './people';
import { THIRTY } from './thirty';
import { sfx } from './sound';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en'), some = (n: number, one: string) => `${num(n)} ${n === 1 ? one : `${one}s`}`;
const face = (hid: string) => faceImg({ hid, cls: HEROES.find(h => h.id === hid)?.cls ?? 'smith' });
const day = (at: number) => at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const row = (g: Grave) => {
  const did = [g.days ? some(g.days, 'day') + ' in the guild' : '', g.rooms ? some(g.rooms, 'hall') : '', g.guards ? some(g.guards, 'guardian') : '', g.duels ? some(g.duels, 'duel') + ' won' : ''].filter(Boolean).join(', ');
  return `<li style="--tc:${TIER_COLOR[g.b?.t ?? g.t]}"><i>${face(g.hid)}</i><div><b>${esc(g.name)}</b><small>${g.b ? `${TIER[g.b.t]} ${num(g.b.n)} of ${num(HERO_POOL[g.b.t])}` : g.old ? 'Drawn in the first age, without a number' : 'A Founder, without a number'}</small>
    ${g.w ? `<q>${esc(g.w)}</q>` : ''}<p>${did ? `${did}. ` : ''}${esc(g.toName)}${g.toName.includes(',') ? ',' : ''} carries the fire${g.at ? ` since ${day(g.at)}` : ''}.</p></div></li>`;
};
export function openAshBook() {
  track('ash_book_opened', {}); let show = 20;
  sheet('ash53', () => { const L = [...(S.graves ?? [])].reverse(), old = unnamed();
    return `${closeBtn()}<div class="sh16-body ash53"><h2>The book of ash</h2><p class="ash-t">${L.length ? `Everyone your guild has burned. ${some(L.length, 'name')} so far.` : 'No names yet. Whoever burns in the Pyre is written down here, with their last words.'}</p>
    ${L.length ? `<ol>${L.slice(0, show).map(row).join('')}</ol>` : ''}${L.length > show ? `<button class="btn" data-act="more">Show ${Math.min(20, L.length - show)} more</button>` : ''}
    ${old ? `<p class="ash-old">${L.length >= BOOK_MAX ? `${num(old)} more stand on pages that no longer fit in the book.` : `${num(old)} more burned before this book was opened. Their names were not kept.`}</p>` : ''}</div>`; }, m => {
    m.querySelector<HTMLButtonElement>('[data-act="more"]')?.addEventListener('click', () => { const at = show; show += 20; sfx('tap'); G.render(); const li = m.querySelectorAll<HTMLElement>('.ash53 li')[at]; if (li) { li.tabIndex = -1; li.focus(); } });
  });
}
const HERO = (hid: string, n: number): Hero => { const d = HEROES.find(h => h.id === hid)!; return { id: '', hid, cls: d.cls, name: d.name, rarity: 4, base: 0, born: { t: 4, n } }; };
export function openThirty() {
  track('thirty_opened', {});
  sheet('thirty53', () => { const mine = new Set(G.S.heroes.filter(h => h.born?.t === 4 && personOf(4, h.born.n).hid === h.hid).map(h => h.born!.n));
    return `${closeBtn()}<div class="sh16-body ash53 thirty53"><h2>The thirty</h2><p class="ash-t">Thirty of the ten thousand are Legendary: the seven Legends, at thirty different moments of one night. There will not be a thirty-first. Any other hero can still be raised to Legendary by hand.</p>
    <ol>${THIRTY.map((g, i) => `<li class="${mine.has(i + 1) ? 'on' : ''}" style="--tc:${TIER_COLOR[4]}"><button data-n="${i + 1}"><i>${castHTML(HERO(g.hid, i + 1), 'face')}</i><span><b>${esc(joinName(personOf(4, i + 1).name, g.byname))}</b><small>${sealSVG(4, i + 1, 30)}Legendary ${i + 1} of 30${mine.has(i + 1) ? ', in your guild' : ''}</small><em>${esc(g.tale)}</em></span></button></li>`).join('')}</ol></div>`; }, m => { paintCasts(m); m.querySelectorAll<HTMLButtonElement>('[data-n]').forEach(b => b.onclick = () => { sfx('tap'); void import('./ten').then(x => x.openPlace(4, Number(b.dataset.n))); }); });
}
// other screens may also just say it: dispatchEvent(new Event('rf-thirty'))
addEventListener('rf-thirty', () => openThirty()); addEventListener('rf-ashbook', () => openAshBook());
