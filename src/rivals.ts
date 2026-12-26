// v53: six guilds with a face and a memory. They are characters of the game's world, run by the game, and the screens say
// so. What they think of you comes from letters, the road, the Pyre and the season; it decides who walks with you on a raid,
// which letters come and how their leaders speak. They never claim numbers of the ten thousand and never report a purchase.
import { sheet } from './econ';
import type { HeroClass } from './data';
import { MOOD, moodAt, RIVAL_IDS, trustOf, type RivalId } from './tale';

export interface Rival { id: RivalId; guild: string; lead: string; /** seal wax */ wax: string; /** crest, 48 by 48, filled */ crest: string; who: string; /** how they speak of you, from enemies to sworn friends */ say: [string, string, string, string, string]; heroes: HeroClass[] }
export const RIVALS: Record<RivalId, Rival> = {
  ferry: { id: 'ferry', guild: 'Grey Ferrymen', lead: 'Selma Spark', wax: '#5b6b7d', heroes: ['hunter', 'warden'],
    crest: '<path d="M7 27h34l-6 10H13z"/><path d="M22 8h4v17h-4z"/><path d="M27 10l10 13H27z"/>',
    who: 'Pays every debt and counts yours. Has never once been first into the Book.',
    say: ['The ferry leaves when it sees your banner. Swim.', 'I carry you because the river is paid for. Do not talk to me on the way.', 'We have crossed twice. I have no opinion yet. I am told that is rare.', 'Your side of the rope is always tied well. I check. I always check.', 'My boats are your boats. If anyone asks, I never said that.'] },
  lantern: { id: 'lantern', guild: 'Ashen Lanterns', lead: 'Brother Osk', wax: '#a0522a', heroes: ['medic', 'oracle'],
    crest: '<path d="M18 7h12v4H18z"/><path d="M15 13h18l3 22H12z"/><path d="M20 38h8v4h-8z"/><path d="M24 18c4 5 5 8 0 12-5-4-4-7 0-12z" fill="var(--wx)"/>',
    who: 'Buries strangers, and asks who left them there.',
    say: ['We light a lamp for you each night. It is the kind we light for the dead.', 'You walk past things. We have started to walk past you.', 'We pray for everyone on the road. That includes you, for now.', 'There is a seat by our fire. Nobody will ask you for anything.', 'When your day comes, we will carry you ourselves. Take that as it is meant.'] },
  choir: { id: 'choir', guild: 'Copper Choir', lead: 'Ysolde Rook', wax: '#2f8f7a', heroes: ['oracle', 'smith'],
    crest: '<path d="M14 5h5v16a5 5 0 0 0 10 0V5h5v16a10 10 0 0 1-7.500 9.700V39a4 4 0 1 1-5 0v-8.300A10 10 0 0 1 14 21z"/><path d="M6 12c-3 5-3 9 0 14M42 12c3 5 3 9 0 14" fill="none" stroke="var(--wx-l)" stroke-width="3" stroke-linecap="round"/>',
    who: 'Has never lit a pyre, and will tell you so.',
    say: ['We took your name out of the evening song. It scans better without it.', 'I read your letters. I do not answer them. Guess which part is deliberate.', 'I have heard you described. I would rather hear you.', 'The altos like you. The altos are never wrong.', 'If your hall ever falls silent, we will come and be loud in it.'] },
  gate: { id: 'gate', guild: 'The Ninth Gate', lead: 'Commander Thane Vell', wax: '#8f2a2a', heroes: ['warden', 'hacker'],
    crest: '<path d="M8 8h6v6h6V8h8v6h6V8h6v32H28V28a4 4 0 0 0-8 0v12H8z"/>',
    who: 'Burns the weak and thinks that you are slow.',
    say: ['There is a list. You are on the first page.', 'You waste my time by being in it.', 'You are neither a threat nor a lesson. Pick one.', 'You finish what you start. Most do not.', 'I would hold a wall with you. I have said that to two people.'] },
  salt: { id: 'salt', guild: 'Saltmarsh Wardens', lead: 'Old Merrit', wax: '#b08a2e', heroes: ['scout', 'smith'],
    crest: '<path d="M24 5l4 9 9-3-3 9 9 4-9 4 3 9-9-3-4 9-4-9-9 3 3-9-9-4 9-4-3-9 9 3z"/>',
    who: 'Sells anything twice. Remembers both buyers fondly.',
    say: ['For you, friend, there is a special price. Nobody else pays that much.', 'I have nothing in stock. No, that is not stock. Do not look at that.', 'A new customer! Or an old one. My eyes are bad and so are my books.', 'I only sold it once this time. I felt strange all evening.', 'For you I weigh it with my thumb off the scale. Tell no one.'] },
  bell: { id: 'bell', guild: 'Hollow Bell Company', lead: 'Ivy Knell', wax: '#5a4a86', heroes: ['medic', 'warden'],
    crest: '<path d="M22 5h4v5h-4z"/><path d="M24 9c10 1 10 12 13 24H11C14 21 14 10 24 9zm0 7c-4 1-5 8-6 13h12c-1-5-2-12-6-13z" fill-rule="evenodd"/><path d="M8 35h32v4H8z"/>',
    who: 'Rings once for every hero who is gone.',
    say: ['We ring for yours too. We do not enjoy how often.', 'You asked for silence. We only have two sounds, and that is one of them.', 'We have not rung for you. That is the best we say of anyone.', 'We keep a rope free for you. Come and pull it, one evening.', 'If we ever stop hearing from you, the bell will know before the news does.'] },
};
/** Names other screens show for guilds run by the game: the six first. duels.ts keeps an index into it, so only add at the end. */
export const GUILD_NAMES = [...RIVAL_IDS.map(i => RIVALS[i].guild), 'Kiln Sisters', 'Lamplit Order', 'Iron Psalm', 'Moth Court Exiles'];
export const rivalByGuild = (name: string) => RIVAL_IDS.map(i => RIVALS[i]).find(r => r.guild === name);
/** Who may walk with your squad: never an enemy or a guild gone cold; the warmer, the more often. Returns an index into RIVAL_IDS. */
export function pickAlly(rnd: () => number): number {
  const w = RIVAL_IDS.map(i => [0, 0, 2, 4, 7][moodAt(trustOf(i))]), sum = w.reduce((a, b) => a + b, 0); if (!sum) return 0;
  let x = rnd() * sum; for (let i = 0; i < w.length; i++) { if (x < w[i]) return i; x -= w[i]; } return 0;
}
export const allyOf = (i: number) => RIVALS[RIVAL_IDS[i] ?? 'ferry'];
/** What a guild that trusts you, or does not, asks for the same thing. Never under 1.05 of fair value by itself: the caller keeps its own floor. */
export const priceFactor = (guild: string) => { const r = rivalByGuild(guild); return r ? 1 - .1 * trustOf(r.id) / 6 : 1; };

/** The seal: a pressed blob of wax with the guild's crest in it. */
export const waxSeal = (wax: string, crest: string, size = 64) => `<svg class="wax53" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="--wx:${wax}"><path class="w1" d="M32 2c7-1 9 4 15 5s10 5 11 11 5 9 4 15-5 8-6 14-6 9-12 10-8 5-14 4-9-4-15-6S6 48 5 42 1 34 3 28s3-9 6-14S18 9 22 6s6-3 10-4z"/><path class="w5" transform="translate(4.2 4.2) scale(.868)" d="M32 2c7-1 9 4 15 5s10 5 11 11 5 9 4 15-5 8-6 14-6 9-12 10-8 5-14 4-9-4-15-6S6 48 5 42 1 34 3 28s3-9 6-14S18 9 22 6s6-3 10-4z"/><path class="w4" d="M7 31c-1-4 2-7 4-11s5-7 10-9 7-5 11-5 7 3 12 4"/><circle class="w2" cx="32" cy="32" r="22"/><path class="w6" d="M12.500 36a20.500 20.500 0 0 1 30-21.700"/><path class="w7" d="M51.500 28a20.500 20.500 0 0 1-30 21.700"/><g class="w3" transform="translate(13.300 13.300) scale(.78)"><g class="w8" transform="translate(1.700 2)">${crest}</g><g class="w9" transform="translate(-.9 -1.100)">${crest}</g>${crest}</g></svg>`;
export const sealOf = (id: RivalId, size?: number) => waxSeal(RIVALS[id].wax, RIVALS[id].crest, size);

const TURN: Record<RivalId, string> = { ferry: 'answers when she asks for help', lantern: 'help for strangers on the road', choir: 'a cold Pyre and a kept promise', gate: 'wins, and finishing what you start', salt: 'patience with his arithmetic', bell: 'an honest answer about who is gone' };
/** One guild: who leads it, what they think of you, in their own words. */
export function rivalSheet(id: RivalId) {
  const r = RIVALS[id], n = moodAt(trustOf(id));
  sheet('rv53', r.guild, `<div class="ec-body" style="--wx:${r.wax}"><div class="rv53-top">${sealOf(id, 84)}<p><b>${r.lead}</b>${r.who}</p></div>
    <blockquote class="rv53-say m${n}"><p>${r.say[n]}</p></blockquote>
    <ol class="rv53-mood" aria-label="What they think of your base">${MOOD.map((m, i) => `<li ${i === n ? 'class="on" aria-current="true"' : ''}>${m}</li>`).join('')}</ol>
    <p class="ec-line">${n < 2 ? 'They will not walk with your raids.' : n > 2 ? 'They walk with your raids more often.' : 'Now and then they walk with your raids.'} What moves them: ${TURN[id]}.</p>
    <p class="ec-fine">This guild is run by the game for now.</p></div>`);
}
/** All six at once: a wall of seals. */
export function guildsSheet() {
  const { m } = sheet('rv53', 'The six guilds', `<div class="ec-body"><p class="ec-line">They share the roads with you. They remember what you answer, and what you do when nobody is looking.</p>
    <ul class="rv53-all">${RIVAL_IDS.map(i => `<li><button data-rival="${i}">${sealOf(i, 52)}<span><b>${RIVALS[i].guild}</b><small>${RIVALS[i].lead}</small></span><em class="m${moodAt(trustOf(i))}">${MOOD[moodAt(trustOf(i))]}</em></button></li>`).join('')}</ul>
    <p class="ec-fine">These guilds are run by the game for now.</p></div>`);
  m.querySelectorAll<HTMLElement>('[data-rival]').forEach(b => b.addEventListener('click', () => rivalSheet(b.dataset.rival as RivalId)));
}
