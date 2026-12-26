// v53: two lists of people. The book of ash: everyone this guild has burned, with their last words. The thirty: every
// Legendary number and who it is. Other screens open them with openAshBook() and openThirty().
import { G } from './ctx';
import { S, type Hero } from './state';
import { HERO_POOL, HEROES, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { castHTML, paintCasts } from './cast';
import { BOOK_MAX, unnamed, type Grave } from './graves';
import { FIRE } from './flames';
import { joinName, personOf } from './people';
import { THIRTY } from './thirty';
import { sfx } from './sound';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en'), some = (n: number, one: string) => `${num(n)} ${n === 1 ? one : `${one}s`}`;
const face = (hid: string) => faceImg({ hid, cls: HEROES.find(h => h.id === hid)?.cls ?? 'smith' });
const day = (at: number) => at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
/** Fire of a hero burned before v101 is reckoned from its rarity: what it carried itself was not written down. */
const fireOf = (g: Grave) => g.f ?? FIRE[g.t];
const gave = (g: Grave) => `<p class="a1-gave" role="img" aria-label="Gave ${fireOf(g)} fire, ${num(g.g ?? 0)} gold and ${num(g.d ?? 0)} dust"><span><img src="/img/v52/flame.webp?v=1" alt="">${fireOf(g)}</span>${g.g ? `<span><i class="coin"></i>${num(g.g)}</span>` : ''}${g.d ? `<span><i class="dust"></i>${num(g.d)}</span>` : ''}</p>`;
const row = (g: Grave) => {
  const did = [g.days ? some(g.days, 'day') + ' at the base' : '', g.rooms ? some(g.rooms, 'hall') : '', g.guards ? some(g.guards, 'guardian') : '', g.duels ? some(g.duels, 'duel') + ' won' : ''].filter(Boolean);
  return `<li style="--tc:${TIER_COLOR[g.b?.t ?? g.t]}"><i>${face(g.hid)}</i><div><b>${esc(g.name)}</b><small>${g.b ? `${TIER[g.b.t]} ${num(g.b.n)} of ${num(HERO_POOL[g.b.t])}` : g.old ? 'Drawn in the first age, without a number' : 'A Founder, without a number'}</small>
    ${gave(g)}${g.w ? `<q>${esc(g.w)}</q>` : ''}<p><span>${esc(g.toName)}</span>${g.at ? `<span>${day(g.at)}</span>` : ''}${did.map(x => `<span>${x}</span>`).join('')}</p></div></li>`;
};
/** The total counts each hero's own fire once: what a hero had been given before it burned is already in the rows above it. */
export function openAshBook() {
  track('ash_book_opened', {}); let show = 20;
  sheet('ash53', () => { const L = [...(S.graves ?? [])].reverse(), old = unnamed();
    return `${closeBtn()}<div class="sh16-body ash53"><h2>The book of ash</h2>${L.length ? `<p class="a1-sum"><img src="/img/v52/flame.webp?v=1" alt="">${num(L.reduce((a, g) => a + FIRE[g.t], 0))}<small>fire from ${L.length === 1 ? 'one hero' : `${num(L.length)} heroes`}</small></p>` : '<p class="ash-t">No names yet. Whoever burns in the Pyre is written down here, with their last words.</p>'}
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
    <ol>${THIRTY.map((g, i) => `<li class="${mine.has(i + 1) ? 'on' : ''}" style="--tc:${TIER_COLOR[4]}"><button data-n="${i + 1}"><i>${castHTML(HERO(g.hid, i + 1), 'face')}</i><span><b>${esc(joinName(personOf(4, i + 1).name, g.byname))}</b><small>Legendary ${i + 1} of 30${mine.has(i + 1) ? ', at your base' : ''}</small><em>${esc(g.tale)}</em></span></button></li>`).join('')}</ol></div>`; }, m => { paintCasts(m); m.querySelectorAll<HTMLButtonElement>('[data-n]').forEach(b => b.onclick = () => { sfx('tap'); void import('./ten').then(x => x.openPlace(4, Number(b.dataset.n))); }); });
}
// other screens may also just say it: dispatchEvent(new Event('rf-thirty'))
addEventListener('rf-thirty', () => openThirty()); addEventListener('rf-ashbook', () => openAshBook());
