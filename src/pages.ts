// The quiet pages: the Book of Recipes, the Story list and Help. They only read the save and return HTML; main.ts binds their buttons.
import { glassIcon } from './econ';
import { itemImg } from './cards';
import { CHAPTERS, FAQ, RECIPES, SlotName } from './data';
import { KINDS } from './recipes100';
import { ICON, svg } from './icons';
import { S, save } from './state';
import { isRead, storyLength, storyPoster } from './storyplayer';
import { nightSection } from './nightview';
import { notebookSection } from './notebook';

export const head = (_kicker: string, title: string, sub = '') => `<div class="vhead"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

/** Every piece the Forge can make, kind by kind: the ones you made in colour, the others as a dark shape. v113: there are no recipes to know, so no ore here. */
export function bookView() {
  const n = RECIPES.filter(r => S.found[r.key]).length, NOTE = (r: typeof RECIPES[number]) => { const f = S.found[r.key]; return f ? f.by === 'You' ? 'You made it' : `First made by ${f.by}` : S.scrolls.includes(r.key) ? 'Comes next, by a scroll' : 'Not made yet'; };
  return `${head('Base record', `Book of Recipes <span class="count">${n} of ${RECIPES.length}</span>`)}
  ${KINDS.map(k => `<h2 class="rb-h">${SlotName(k)}</h2><ul class="rb-all">${RECIPES.filter(r => r.slot === k).map(r => `<li class="${S.found[r.key] ? '' : 'no'}${!S.found[r.key] && S.scrolls.includes(r.key) ? ' next' : ''}">${itemImg(r.icon)}<b>${r.name}</b><small>${NOTE(r)}</small></li>`).join('')}</ul>`).join('')}
  <button class="btn primary big rb-go" data-tab="forge">Forge</button>`;
}

// The text stays open when a chapter heard to its end redraws the page; leaving the page folds it again.
let textOpen = false;
document.addEventListener('toggle', e => { const t = e.target as HTMLDetailsElement; if (t.isConnected && t.classList?.contains('stp-text')) textOpen = t.open; }, true);

/** `open` says which chapters the player has reached. The next one not finished yet is the big picture on top; every other
 *  chapter is a small picture below it, in the order of the book. */
export function storyView(open: (id: string) => boolean) {
  S.flags.readCh = S.seenCh.length; save();
  const reached = CHAPTERS.filter(c => open(c.id)), heard = (id: string) => !!S.flags[`heard-${id}`], next = reached.find(c => !heard(c.id)), lead = next ?? reached[0];
  const play = svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', 20);
  // No chapter numbers: chapters open out of order (a squad-power chapter can come before a Keep one).
  return `${head('The Marches', 'Story')}
  <section class="stp">
    ${lead ? `<button type="button" class="stp-lead" data-story="${lead.id}"><img src="${storyPoster(lead.id, true)}" alt="" width="1600" height="900" decoding="async">
      <span class="stp-cap"><i aria-hidden="true">${play}</i><span><b>${lead.title}</b><small>${isRead(lead.id) ? next ? 'Read it. 5 Minisol for reaching the end' : 'Read again' : `${next ? 'Listen' : 'Listen again'}, ${storyLength(lead.id)}${next ? '. 5 Minisol for hearing it to the end' : ''}`}</small></span></span></button>` : ''}
    <h2 class="stp-h">Chapters</h2><p class="stp-sum">${reached.length} of ${CHAPTERS.length} open</p>
    <ul class="stp-grid">${CHAPTERS.filter(c => c.id !== lead?.id).map(c => open(c.id)
      ? `<li><button type="button" class="stp-t ${heard(c.id) ? 'heard' : ''}" data-story="${c.id}" aria-label="${c.title}. ${isRead(c.id) ? heard(c.id) ? 'Finished. Read again' : 'Read it' : `${heard(c.id) ? 'Heard. Listen again' : 'Listen'}, ${storyLength(c.id)}`}"><span class="stp-pic"><img src="${storyPoster(c.id)}" alt="" width="640" height="360" loading="lazy" decoding="async">${heard(c.id) ? `<i>${svg('<path d="M5 12l5 5 9-10"/>', 15)}</i>` : `<em class="stp-gem">${glassIcon(16)}5</em>`}</span><b>${c.title}</b></button></li>`
      : `<li><div class="stp-t lk"><span class="stp-pic">${svg(ICON.lock, 22)}</span><b>${c.title}</b><small>Opens when you ${c.unlock}</small></div></li>`).join('')}</ul>
    <button type="button" class="btn ch53-open" data-chronicle>Read your base's chronicle</button>
    ${nightSection()}
    ${notebookSection()}
    <details class="stp-text" ${textOpen ? 'open' : ''}><summary>Read the story as text</summary>${reached.map(c => `<article><img src="${storyPoster(c.id)}" alt="" width="640" height="360" loading="lazy" decoding="async"><h2>${c.title}</h2>${c.text.map(p => `<p>${p}</p>`).join('')}<button type="button" class="btn sm" data-story="${c.id}">${play}${isRead(c.id) ? 'Open it' : 'Listen to it'}</button></article>`).join('')}</details>
  </section>`;
}

const FAQ_GROUPS: [string, string[]][] = [
  ['Play', ['What is Riftforge?', 'What is the Rift?', 'What changes every day?', 'How do arena fights work?', 'What are Laurels?', 'How do I use a superpower well?', 'How do raids work?', 'Can I play on my phone?', 'Is my progress saved?']],
  ['Heroes and gear', ['What are heroes for?', 'How many heroes can I have?', 'Why are there exactly ten thousand?', 'What is a hero\'s rarity for?', 'What is the Pyre?', 'What is standing?', 'What do weapons do?', 'What are relics?', 'What is inside a chest?']],
  ['Base and season', ['What do guilds fight for?', 'What is Minisol?', 'What is gold for?']]];
const ASKED = new Set(FAQ_GROUPS.flatMap(g => g[1])); FAQ_GROUPS.push(['Keys and money', FAQ.map(f => f[0]).filter(q => !ASKED.has(q))]); // a new question is never lost
export function faqView() {
  return `${head('Help', 'Questions')}<nav class="faq-go" aria-label="Topics">${FAQ_GROUPS.map(([t], i) => `<a href="#faq-${i}" data-faq="${i}">${t}</a>`).join('')}</nav><div class="faq51">${FAQ_GROUPS.map(([t, n], i) => `<section class="faq" id="faq-${i}" tabindex="-1"><h2>${t}</h2>${FAQ.filter(([q]) => n.includes(q)).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`).join('')}</div>`;
}
