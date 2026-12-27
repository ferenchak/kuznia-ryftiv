// v102: what people of a shared clan can say to each other. A fixed list instead of free chat: nothing to moderate, nothing to translate
// twice, and the server keeps only the number of a phrase. New ones go to the end, because a number already said must keep its meaning.
export interface Word { text: string; icon: string }
const p = (d: string) => `<path d="${d}"/>`;
export const WORDS102: Word[] = [
  { text: 'Hello, everyone!', icon: p('M7 12V6.5a1.5 1.5 0 0 1 3 0V11M10 11V4.5a1.5 1.5 0 0 1 3 0V11M13 11V5.5a1.5 1.5 0 0 1 3 0V13M16 9.5a1.5 1.5 0 0 1 3 0V15c0 3.5-2.5 6-6 6-3 0-4.5-1.5-6-4l-2.5-4c-.8-1.4 1-2.6 2-1.4L7 14') },
  { text: 'Strike the boss today', icon: p('M4 4l11 11M13 17l4-4M15 15l4 4M20 4L9 15M7 13l4 4M9 15l-4 4') },
  { text: 'One more strike and it falls', icon: p('M12 3c1 5 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 .5 1.5 1.5 2 2 2 0-3 0-6 2-9z') },
  { text: 'Fill the stores', icon: p('M4 9h16v11H4zM3 5h18v4H3zM10 13h4') },
  { text: 'Good luck in the cup', icon: p('M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3.5 5M17 5h3c0 3-1 5-3.5 5M12 14v4M8 20h8') },
  { text: 'Well fought!', icon: p('M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8z') },
  { text: 'Thank you!', icon: p('M12 20C6 15.5 3.5 12.5 3.5 9A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 20.5 9c0 3.5-2.5 6.5-8.5 11z') },
  { text: 'I am back tomorrow', icon: p('M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5z') },
];
/** How long a word stays, and how many a clan keeps. */
export const WORDS_FOR = 36 * 36e5, WORDS_KEPT = 9;
export const wordIcon = (n: number, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WORDS102[n]?.icon ?? ''}</svg>`;
