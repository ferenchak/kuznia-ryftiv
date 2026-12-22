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

/** `open` says which chapters the player has reached. */
export function storyView(open: (id: string) => boolean) {
  S.flags.readCh = S.seenCh.length; save();
  // No chapter numbers: chapters open out of order (a squad-power chapter can come before a Keep one).
  return `${head('The Marches', 'Story')}
  <section class="story"><p class="story-count">${CHAPTERS.filter(c => open(c.id)).length} of ${CHAPTERS.length} chapters open</p>
  <nav class="story-toc" aria-label="Chapters">${CHAPTERS.filter(c => open(c.id)).map(c => `<button type="button" data-chjump="${c.id}">${c.title}</button>`).join('')}</nav>${CHAPTERS.map((c, i) => {
    if (!open(c.id)) return `<article class="chapter locked" id="ch-${c.id}" tabindex="-1" style="--i:${i}"><h2>${c.title}</h2><p class="muted">${svg(ICON.lock, 14)} Opens when you ${c.unlock}.</p></article>`;
    return `<article class="chapter st" id="ch-${c.id}" tabindex="-1" style="--i:${i}">
      <button type="button" class="st-go" data-story="${c.id}"><img src="${storyPoster(c.id)}" alt="" width="640" height="360" loading="lazy"><span class="st-cap"><i>${svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', 20)}</i><span><b>${c.title}</b><small>Listen, ${storyLength(c.id)}</small></span></span></button>
      <details><summary>Read the text</summary>${c.text.map(p => `<p>${p}</p>`).join('')}</details></article>`;
  }).join('')}</section>`;
}

export function faqView() {
  return `${head('Help', 'Questions')}<section class="faq">${FAQ.map(([q, a], i) => `<details style="--i:${i}"><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
}
