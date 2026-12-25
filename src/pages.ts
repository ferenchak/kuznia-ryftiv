// The quiet pages: the Book of Recipes, the Story list and Help. They only read the save and return HTML; main.ts binds their buttons.
import { glassIcon } from './econ';
import { itemImg, matImg } from './cards';
import { CHAPTERS, ELEMENTS, FAQ, RECIPES, slotName, type El } from './data';
import { ICON, svg } from './icons';
import { S, save } from './state';
import { isRead, storyLength, storyPoster } from './storyplayer';
import { nightSection } from './nightview';
import { notebookSection } from './notebook';

export const head = (_kicker: string, title: string, sub = '') => `<div class="vhead"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

/** Every piece the Forge can make: the ones you know as pictures with their ore, the others as a dark shape by size of mix. */
export function bookView() {
  const known = (r: typeof RECIPES[number]) => !!S.found[r.key] || S.scrolls.includes(r.key);
  const have = RECIPES.filter(known), left = RECIPES.filter(r => !known(r)).sort((a, b) => a.key.split('+').length - b.key.split('+').length);
  return `${head('Base record', `Book of Recipes <span class="count">${have.length} of ${RECIPES.length}</span>`)}
  ${have.length ? `<ul class="rb-have">${have.map(r => `<li><div class="rb-pic">${itemImg(r.icon)}</div><div><b>${r.name}</b><div class="rel">${(r.key.split('+') as El[]).map(e => `<span>${matImg(e)}<small>${ELEMENTS[e].name}</small></span>`).join('')}</div>
    <small>${S.found[r.key] ? S.found[r.key].by === 'You' ? 'You made it' : `First made by ${S.found[r.key].by}` : 'From a scroll, not made yet'}</small></div></li>`).join('')}</ul>` : ''}
  ${left.length ? `<h2 class="rb-h">Still to find</h2><p class="rb-p">Mix ores in the Forge that you have not tried together. Raids sometimes bring a scroll that shows a recipe.</p>
  <ul class="rb-left">${left.map(r => `<li aria-label="A ${slotName(r.slot)} not found yet, made of ${r.key.split('+').length} ore">${itemImg(r.icon)}<small>${r.key.split('+').length} ore</small></li>`).join('')}</ul>
  <button class="btn primary big rb-go" data-tab="forge">Mix ores</button>` : '<p class="rb-p">Every recipe is found. The Book is full.</p>'}`;
}

// The text stays open when a chapter heard to its end redraws the page; leaving the page folds it again.
let textOpen = false;
document.addEventListener('toggle', e => { const t = e.target as HTMLDetailsElement; if (t.isConnected && t.classList?.contains('stp-text')) textOpen = t.open; }, true);

/** `open` says which chapters the player has reached. The next one not finished yet is the big picture on top; every other
 *  chapter is a small picture below it, in the order of the book. */
export function storyView(open: (id: string) => boolean) {
  S.flags.readCh = S.seenCh.length; save();
  const reached = CHAPTERS.filter(c => open(c.id)), heard = (id: string) => !!S.flags[`heard-${id}`], next = reached.find(c => !heard(c.id)), lead = next ?? reached[0];
  const play = svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', 20), said = reached.length - reached.filter(c => heard(c.id)).length;
  // No chapter numbers: chapters open out of order (a squad-power chapter can come before a Keep one).
  return `${head('The Marches', 'Story')}
  <section class="stp">
    ${lead ? `<button type="button" class="stp-lead" data-story="${lead.id}"><img src="${storyPoster(lead.id, true)}" alt="" width="1600" height="900" decoding="async">
      <span class="stp-cap"><i aria-hidden="true">${play}</i><span><b>${lead.title}</b><small>${isRead(lead.id) ? next ? 'Read it. 5 Minisol for reaching the end' : 'Read again' : `${next ? 'Listen' : 'Listen again'}, ${storyLength(lead.id)}${next ? '. 5 Minisol for hearing it to the end' : ''}`}</small></span></span></button>` : ''}
    ${nightSection()}
    ${notebookSection()}
    <h2 class="stp-h">Chapters</h2><p class="stp-sum">${reached.length} of ${CHAPTERS.length} open${said && said < reached.length ? `, ${said} not finished yet` : ''}</p>
     <button type="button" class="btn ch53-open" data-chronicle>Read your base's chronicle</button>
    <ul class="stp-grid">${CHAPTERS.filter(c => c.id !== lead?.id).map(c => open(c.id)
      ? `<li><button type="button" class="stp-t ${heard(c.id) ? 'heard' : ''}" data-story="${c.id}" aria-label="${c.title}. ${isRead(c.id) ? heard(c.id) ? 'Finished. Read again' : 'Read it' : `${heard(c.id) ? 'Heard. Listen again' : 'Listen'}, ${storyLength(c.id)}`}"><span class="stp-pic"><img src="${storyPoster(c.id)}" alt="" width="640" height="360" loading="lazy" decoding="async">${heard(c.id) ? `<i>${svg('<path d="M5 12l5 5 9-10"/>', 15)}</i>` : `<em class="stp-gem">${glassIcon(16)}5</em>`}</span><b>${c.title}</b></button></li>`
      : `<li><div class="stp-t lk"><span class="stp-pic">${svg(ICON.lock, 22)}</span><b>${c.title}</b><small>Opens when you ${c.unlock}</small></div></li>`).join('')}</ul>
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
