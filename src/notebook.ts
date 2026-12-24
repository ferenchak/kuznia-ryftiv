// v53: Orindel's notebook. Eight pages in the Surveyor's own hand, about what the ten thousand are and where the heart came
// from. They open by what the guild has done; no narrator reads them. After the last world the last page asks one question, and
// the guild's answer is written down for good. It changes no rule and pays nothing: both answers are right.
import { G } from './ctx';
import { closeBtn, esc, sheet } from './grid';
import { isLegend } from './legends';
import { floorRooms } from './rooms';
import { S, save } from './state';
import { sfx } from './sound';
import { track } from './analytics';

interface Page { id: string; title: string; /** what opens it, after "Opens when" */ when: string; open(): boolean; text: string[] }
const cleared = (d: number) => (S.hold?.depth ?? 0) > d || (S.hold?.rooms?.[d] ?? 0) >= floorRooms(false);
export const PAGES: Page[] = [
  { id: 'count', title: 'The count', when: 'a hero with a number joins you', open: () => !!S.quiet?.length || S.heroes.some(h => h.born), text: [
    'The well hums before a surge. I have written down the dates for years, and never once asked what it was humming.',
    'Tonight I sat with a Heart from one of your chests on my knee and my watch beside it, and counted. It is a night. One night, going round and round: a beat to a second, from midnight to nearly a quarter to three. Ten thousand beats. Not about ten thousand. Ten thousand. I counted again, because I did not like it.',
    'Your new recruit has a number. I asked where they had been standing when the city went, and they told me, to the minute. I looked it up. It was the right beat.',
    'So that is what they are. Forty people stood close enough to be remembered, and the heart remembered them the way anyone remembers a night like that: in pieces, and every piece alive. A city can only fall once. There will not be any more of them.' ] },
  { id: 'quiet', title: 'A beat short', when: 'the first number burns in your Pyre', open: () => !!S.quiet?.length || (S.ash?.nums ?? []).some(n => n > 0), text: [
    'The well hummed a beat short tonight. I went up to ask who had lit the Pyre. I did not have to ask.',
    'I want it written down that it does not kill them. It lets the beat go, and a beat will not go out into the dark. It goes into whoever is standing there. I have seen yours since. Same face, more weather in it. This morning they stopped in a doorway and used a word that was never theirs.',
    'All the same. I have sat by this well long enough to know a silence when I hear one. I have marked the place in the margin. It is a wide margin. I would be glad not to fill it.' ] },
  { id: 'watch', title: 'Only looking', when: 'you clear the Heart of the Rift', open: () => cleared(10), text: [
    'You have been to the bottom, and for the length of one beat the whole of the Marches went quiet. You know that part. This is the part you do not know.',
    'Little Lumiel was sitting on the edge of the well, swinging her feet. The hum stopped. I stopped. She said, "It is only looking," and it started again.',
    'I asked what it was looking at. She thought that was a strange question. Then she showed me her watch, so that I would feel better.',
    'It is a clock-keeper\'s watch, made in the capital. She does not know who gave it to her. She says an old man carried her for a while, and then she carried the light. I set my watch by hers. It was mine that was wrong.' ] },
  { id: 'ash', title: 'Wounds do not line up', when: 'you clear the Ember Throne', open: () => cleared(15), text: [
    'Your squad came home from the Ember Drift grey to the knees, so I swept up after them and weighed it. I weigh things. It does not make me popular.',
    'It is forge ash. The same as Bor carries out every morning, and older than the hills. Somebody was working iron under that star before there was anyone to sell it to.',
    'Then I laid the chart of the Rift over the chart of the stars, only to save space on the table. The holes match. Every one. Seven years I have called the Crack a wound. Wounds do not line up. Something came through all of it in one straight line, and it was not aimed. It was dropped.' ] },
  { id: 'tide', title: 'Room for ten thousand', when: 'you clear the Tidemother\'s Throne', open: () => cleared(20), text: [
    'I asked your squad to time the tide on the throne steps. They were very good about it. From the lowest step to the highest it takes ten thousand beats, one to the second, and then the water turns and goes out.',
    'It was doing that before our capital had its first wall.',
    'So our night did not teach the heart to count. It brought the count with it. It had room in it for ten thousand moments, no more and no fewer, and when it reached us it was empty. I put the pen down for a while after that one.' ] },
  { id: 'verb', title: 'The wrong verb', when: 'you clear the Hollow Throne', open: () => cleared(25), text: [
    'You went where there is no star at all, and found a crown and a cloak with nobody in them, ruling well. One of yours said that the throne looked back. I asked what it had looked like it wanted. She thought about it. "Company," she said.',
    'A thing made to hold something, with nothing in it. I know one of those. I sit beside it most nights.',
    'For seven years I have asked why the heart took our city. I believe I had the wrong verb. It fell on us, the way a cup falls. And then it saw what it had done, and there was so little time, and it held on to everyone it could reach.' ] },
  { id: 'forge', title: 'The first hammer', when: 'you clear the First Forge', open: () => cleared(30), text: [
    'The first hammer, across the first anvil, as if he had only gone to wash his hands. And in the ash behind it, a mould. It is cracked down the middle. It is the shape of a heart.',
    'He taught every smith there ever was, and once he tried to make a thing that would remember. It came out too hot to hold. He let go. That is all it was. A whole city, and seven years, and at the far end of it a man who dropped something.',
    'His recipe is on the wall. Bor read it to me twice. Every recipe in the Book ends with what the piece is for: a blade to cut, a lamp to see by. This one stops just before that line. Nobody ever told the heart what it was for.',
    'Bor took his cap off again. He said, "Then that is the last page."' ] },
  { id: 'last', title: 'The last page', when: 'you clear the First Forge', open: () => cleared(30), text: [
    'The heart can do one of two things with what it holds, and I have measured both.',
    'It can be allowed to set them down. Every beat that goes quiet is one it need not carry, and when the last one is quiet, I think the Crack will close.',
    'Or it can be kept full, every beat that is left, until a whole night is remembered at once from beginning to end. Then I think the city comes back up.',
    'I do not know which is kinder. I am a surveyor. So I am asking the ones who carry them. Tell me what it is for, and I will write it down in ink.' ] },
];
export type Oath = 'rest' | 'rise';
const OATH: Record<Oath, { name: string; what: string; ink: string; after: string; line: string }> = {
  rest: { name: 'Let it rest', what: 'It has carried them long enough. We will take them from here.', ink: 'What it is for: to be set down, once everyone in it has been carried home.', line: 'Your guild has asked the heart to rest.',
    after: 'The well was quiet tonight for the length of one breath. I think it heard. Little Lumiel came by to wind her watch, and asked if the heart was sad. I said that it was tired, and that somebody had finally told it that it may stop one day.' },
  rise: { name: 'Bring them up', what: 'Keep every beat that is left. A city remembered whole has nowhere left to fall.', ink: 'What it is for: to hold a city until there is ground to put it on.', line: 'Your guild has asked the heart to hold on.',
    after: 'The well hummed tonight, and for the first time I knew the tune. It is the evening bell, the one before the gate was shut. Little Lumiel stopped on the path with her head on one side. "That is our street," she said.' },
};
/** What this guild asked of the heart after the last world, or null while it has not answered. */
export const oathOf = (): Oath | null => (S.flags.oath53 === 'rest' || S.flags.oath53 === 'rise' ? S.flags.oath53 : null);
/** The answer in one sentence, '' while there is none. */
export const oathLine = () => { const o = oathOf(); return o ? OATH[o].line : ''; };

const unread = () => PAGES.filter(p => p.open() && !S.flags[`nb-${p.id}`]);
/** Says once that Orindel has written something. Called with the check for new chapters. */
export function checkPages() {
  const nu = PAGES.filter(p => p.open() && !S.flags[`nb-${p.id}`] && !S.flags[`nbt-${p.id}`]); if (!nu.length) return;
  for (const p of nu) S.flags[`nbt-${p.id}`] = true; save();
  setTimeout(() => G.toast(nu.length > 1 ? `Orindel has written ${nu.length} pages in his notebook. They are in Story.` : `Orindel has written a page in his notebook: ${nu[0].title}. It is in Story.`, 'epic'), 2600);
}
export function notebookSection() {
  const open = PAGES.filter(p => p.open()), nu = unread(), next = PAGES.find(p => !p.open()), o = oathOf();
  return `<section class="nb53" aria-labelledby="nb53-h"><button type="button" class="nb-cover" data-notebook ${open.length ? '' : 'disabled'}><img src="/img/v38/story/well-0-s.webp?v=4" alt="" width="640" height="360" loading="lazy" decoding="async"><span><b id="nb53-h">Orindel's notebook</b>
    <small>${!open.length ? `The first page is written when ${PAGES[0].when}.` : nu.length ? `${nu.length === 1 ? 'A new page' : `${nu.length} new pages`}: ${nu[0].title}` : o ? OATH[o].line : open.length === PAGES.length ? 'The last page is waiting for your answer.' : `${open.length} of ${PAGES.length} pages. The next when ${next!.when}.`}</small></span></button></section>`;
}
export function openNotebook(id?: string) {
  const list = PAGES.filter(p => p.open()); if (!list.length) return;
  let k = Math.max(0, list.findIndex(p => p.id === (id ?? unread()[0]?.id))), armed: Oath | '' = '', ready = 0; track('notebook_opened', { page: list[k].id });
  const seen = () => { const f = `nb-${list[k].id}`; if (!S.flags[f]) { S.flags[f] = true; save(); } };
  seen();
  sheet('book', () => {
    const p = list[k], o = oathOf(), top = [...S.heroes].sort((a, b) => b.rarity - a.rarity || (b.lvl ?? 1) - (a.lvl ?? 1)).find(h => h.born || isLegend(h.hid)) ?? S.heroes[0];
    const next = PAGES.find(x => !x.open());
    return `${closeBtn()}<article class="leaf53" aria-live="polite"><h2>${p.title}</h2>${p.text.map(t => `<p>${t}</p>`).join('')}
      ${p.id !== 'last' ? '' : o ? `<div class="lf-ink"><p>${OATH[o].ink}</p><small>${G.guildName()}${top ? `, with ${esc(top.name.split(',')[0])} as witness` : ''}</small></div><p>${OATH[o].after}</p>`
        : `<div class="lf-ask">${(['rest', 'rise'] as Oath[]).map(x => `<button type="button" class="btn ${armed === x ? 'sure' : ''}" data-act="${x}"><b>${armed === x ? `${OATH[x].name}. Tap again to sign` : OATH[x].name}</b><small>${OATH[x].what}</small></button>`).join('')}</div><p class="lf-n">This is your guild's word on how the story ends. It gives no power and pays nothing, and it can not be taken back.</p>`}
      ${p.id === 'watch' && S.heroes.some(h => h.hid === 'svit') ? `<p class="lf-side">One of yours has her name. She has never asked for the watch back.</p>` : ''}</article>
      <div class="lf-nav"><button type="button" class="btn" data-act="prev" ${k ? '' : 'disabled'}>Page before</button><span>${k + 1} of ${PAGES.length}</span><button type="button" class="btn" data-act="next" ${k < list.length - 1 ? '' : 'disabled'}>Next page</button></div>
      ${k === list.length - 1 && next ? `<p class="lf-next">He writes the next one when ${next.when}.</p>` : ''}`;
  }, m => {
    const go = (d: number) => { k += d; armed = ''; seen(); sfx('tap'); G.render(); const b = m.querySelector<HTMLElement>('.sh16'); if (b) b.scrollTop = 0; m.querySelector<HTMLElement>(d > 0 ? '[data-act="next"]:enabled, [data-act="prev"]' : '[data-act="prev"]:enabled, [data-act="next"]')?.focus({ preventScroll: true }); };
    m.querySelector<HTMLButtonElement>('[data-act="prev"]')!.onclick = () => go(-1); m.querySelector<HTMLButtonElement>('[data-act="next"]')!.onclick = () => go(1);
    (['rest', 'rise'] as Oath[]).forEach(x => m.querySelector<HTMLButtonElement>(`[data-act="${x}"]`)?.addEventListener('click', () => {
      if (oathOf()) return; if (armed !== x) { armed = x; ready = performance.now() + 400; sfx('tap'); G.render(); return; } if (performance.now() < ready) return;
      S.flags.oath53 = x; save(); sfx('epic'); track('oath_signed', { oath: x }); G.render(); const ink = m.querySelector<HTMLElement>('.lf-ink'); ink?.classList.add('wet'); ink?.scrollIntoView({ block: 'center' }); m.querySelector<HTMLElement>('[data-act="prev"]')?.focus({ preventScroll: true });
    }));
  });
}
document.addEventListener('click', e => { if ((e.target as HTMLElement).closest?.('[data-notebook]')) { sfx('tap'); openNotebook(); } });
