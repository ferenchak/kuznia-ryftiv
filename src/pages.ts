// The quiet pages: the Book of Recipes, the Story list and Help. They only read the save and return HTML; main.ts binds their buttons.
import { itemImg, matImg } from './cards';
import { CHAPTERS, FAQ, RECIPES, type El } from './data';
import { ICON, svg } from './icons';
import { S, save } from './state';
import { storyLength, storyPoster } from './storyplayer';

export const head = (_kicker: string, title: string, sub = '') => `<div class="vhead"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

export function bookView() {
  return `${head('Guild record', `Book of Recipes <span class="count">${Object.keys(S.found).length}/${RECIPES.length}</span>`)}
  <section class="recipes">${RECIPES.map((r, i) => {
    const f = S.found[r.key], sc = S.scrolls.includes(r.key);
    const els = r.key.split('+') as El[];
    return `<div class="recipe ${f ? 'found' : sc ? 'scroll' : 'locked'}" style="--i:${i}">
      <div class="rec-ic">${itemImg(r.icon)}</div>
      <b>${f || sc ? r.name : 'Unknown recipe'}</b>
      <div class="rel">${f || sc ? els.map(e => matImg(e)).join('') : els.map(() => '<span class="q">?</span>').join('')}</div>
      <small>${f ? `Discovered by ${f.by}` : sc ? 'Revealed by a scroll' : `${els.length} materials`}</small></div>`;
  }).join('')}</section>`;
}

/** `open` says which chapters the player has reached. The next one not heard yet is the big picture on top; every other
 *  chapter is a small picture below it, in the order of the book. */
export function storyView(open: (id: string) => boolean) {
  S.flags.readCh = S.seenCh.length; save();
  const reached = CHAPTERS.filter(c => open(c.id)), heard = (id: string) => !!S.flags[`heard-${id}`], next = reached.find(c => !heard(c.id)), lead = next ?? reached[0];
  const play = svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', 20), said = reached.length - reached.filter(c => heard(c.id)).length;
  // No chapter numbers: chapters open out of order (a squad-power chapter can come before a Keep one).
  return `${head('The Marches', 'Story')}
  <section class="stp">
    ${lead ? `<button type="button" class="stp-lead" data-story="${lead.id}"><img src="${storyPoster(lead.id, true)}" alt="" width="1600" height="900" decoding="async">
      <span class="stp-cap"><i aria-hidden="true">${play}</i><span><b>${lead.title}</b><small>${next ? 'Listen' : 'Listen again'}, ${storyLength(lead.id)}</small></span></span></button>` : ''}
    <p class="stp-sum">${reached.length} of ${CHAPTERS.length} chapters open${said && said < reached.length ? `, ${said} not heard yet` : ''}</p>
    <ul class="stp-grid">${CHAPTERS.map(c => open(c.id)
      ? `<li><button type="button" class="stp-t ${heard(c.id) ? 'heard' : ''}" data-story="${c.id}" aria-label="${c.title}. ${heard(c.id) ? 'Heard. Listen again' : 'Listen'}, ${storyLength(c.id)}"><span class="stp-pic"><img src="${storyPoster(c.id)}" alt="" width="640" height="360" loading="lazy" decoding="async">${heard(c.id) ? `<i>${svg('<path d="M5 12l5 5 9-10"/>', 15)}</i>` : ''}</span><b>${c.title}</b></button></li>`
      : `<li><div class="stp-t lk"><span class="stp-pic">${svg(ICON.lock, 22)}</span><b>${c.title}</b><small>Opens when you ${c.unlock}</small></div></li>`).join('')}</ul>
    <details class="stp-text"><summary>Read the story as text</summary>${reached.map(c => `<h2>${c.title}</h2>${c.text.map(p => `<p>${p}</p>`).join('')}`).join('')}</details>
  </section>`;
}

export function faqView() {
  return `${head('Help', 'Questions')}<section class="faq">${FAQ.map(([q, a], i) => `<details style="--i:${i}"><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
}
