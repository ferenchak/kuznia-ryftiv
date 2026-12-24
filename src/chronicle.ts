// v53: the guild's chronicle, written only from things that happened (owner of this file: story-events). note() takes the
// fact, this file finds the words. Two hundred ordinary lines are kept, firsts and numbered heroes for good.
import { hidOf } from '../shared/places.mjs';
import { faceImg } from './avatars';
import { HERO_POOL, HEROES, shortName, TIER, WHERE } from './chronicle-words';
import { sheet } from './econ';
import { esc } from './grid';
import { S, save, type Hero } from './state';
import { fullName, midway, personFor } from './people';
import { addTrust, gaveWord, newBook, tale, type Line } from './tale';

export type Deedline = 'drawn' | 'burned' | 'flame' | 'risen' | 'floor' | 'duel' | 'letter' | 'road' | 'post' | 'hired' | 'season';
type Who = { name: string; born?: { t: number; n: number }; hid?: string };
type More = Record<string, string | number>;
const LIMIT = 200, KEPT = 400;
const num = (n: number) => n.toLocaleString('en'), nth = ['first', 'second', 'third', 'fourth', 'fifth'];
const seat = (b: { t: number; n: number }) => `${TIER[b.t]} ${num(b.n)} of ${num(HERO_POOL[b.t])}`;
/** A number's own full name (people.ts) stands as it is; a character's name is said short. */
const called = (n: string) => (HEROES.some(h => h.name === n) ? shortName(n) : n);
/** A number is always called by its full name, whoever passes the fact in: two Bors are two people. */
const hidFor = (who: Who) => who.hid ?? HEROES.find(h => h.name === who.name || shortName(h.name) === shortName(who.name))?.id ?? (who.born ? hidOf(who.born.t, who.born.n) : undefined);
const whole = (who: Who) => { const h = { name: who.name, hid: hidFor(who), born: who.born } as Hero; return personFor(h) && HEROES.some(d => d.name === who.name || shortName(d.name) === who.name) ? fullName(h) : called(who.name); };
const inLine = (n: string) => midway('{} a', '{}', n).slice(0, -2);
const FLAMES = ['Kindled', 'Fireborn', 'Blazing', 'Starfire', 'Eternal'];
const first = (m: More, ...ks: string[]) => { for (const k of ks) if (m[k] !== undefined && m[k] !== '') return m[k]; };
const day = (t: number) => new Date(t).toDateString();

/** The line for one fact. Keys other files may pass in `more`: text (used as it is), heir, n (which flame, or its name), to (rarity), floor, guardian, rival, rank, place, days. */
function words(kind: Deedline, who: Who | undefined, m: More): { t: string; keep?: boolean } {
  const ready = first(m, 'text'); if (ready !== undefined) return { t: String(ready), keep: m.keep === 1 };
  const w = who ? inLine(whole(who)) : 'Someone', b = who?.born, had = (k: string) => tale().log.some(l => l.k === k), one = !had(kind);
  switch (kind) {
    case 'drawn': return b ? { t: `${w} woke. ${seat(b)}, and there is only one of that number.`, keep: true } : { t: `${w} joined the guild.` };
    case 'burned': { const h = first(m, 'heir', 'for', 'to'), into = h ? `for ${called(String(h))}` : 'into the fire'; return b ? { t: `${w} went into the fire${h ? ` ${into}` : ''}. ${seat(b)} is quiet now, and stays quiet.${gaveWord(b) ? ' The guild had given its word.' : ''}`, keep: true } : { t: `${w} went into the fire${h ? ` ${into}` : ''}. The Pyre does not ask twice.`, keep: one }; }
    case 'flame': { const f = first(m, 'n', 'flames', 'flame', 'name'), n = Number(f) || FLAMES.indexOf(String(f)) + 1, name = FLAMES[n - 1]; return { t: n >= 5 ? `${w} carries five flames. The hall was too bright to stand in.` : `The ${nth[n - 1] ?? 'next'} flame lit behind ${w}${name ? `. They call it ${name}` : ''}.`, keep: one || n >= 4 }; }
    case 'risen': { const x = first(m, 'to', 't', 'tier', 'rarity'), to = typeof x === 'number' ? TIER[x] : x; return { t: `${w} rose${to ? ` to ${to}` : ' in rank'}. ${b ? `The number stays what it was: ${seat(b)}` : 'Nobody had to make room'}.`, keep: one || x === 4 || x === 'Legendary' }; }
    case 'floor': { const f = first(m, 'floor', 'depth', 'd', 'n'), g = first(m, 'guardian', 'boss'); return { t: `${g ? `${g} fell for the first time` : f ? `Floor ${f} was cleared for the first time` : 'A guardian fell'}${who ? `. ${w} struck last` : ''}.`, keep: true }; }
    case 'duel': { const r = first(m, 'rival', 'vs'), k = first(m, 'rank'); return k ? { t: `${w} left the ring a ${String(k).toLowerCase()}.`, keep: true } : { t: r ? `${w} beat ${called(String(r))} in the ring.` : `${w} won in the ring.`, keep: one }; }
    case 'post': { const p = first(m, 'place', 'post', 'building'), d = Number(first(m, 'days') ?? 0); return { t: d ? `${w} has kept ${p ? `the ${String(p).replace(/^the /i, '')}` : 'one post'} for ${d} days.` : `${w} took charge of ${p ? `the ${String(p).replace(/^the /i, '')}` : 'a post'}.`, keep: one }; }
    case 'hired': { const g = first(m, 'guild', 'from'); return { t: `${w} came over${g ? ` from the ${String(g).replace(/^the /i, '')}` : ''} for a day's pay.${one ? ' A blade for hire has no number and makes no promises.' : ''}`, keep: one }; }
    default: return { t: '' };
  }
}
/** Notes one true event; the words are written here. The same thing is never written twice on one day. */
export function note(kind: Deedline, who?: Who, more: Record<string, string | number> = {}) {
  const T = tale(), x = words(kind, who, more); if (!x.t) return;
  if (kind === 'burned') { T.burned++; if ([1, 5, 15, 40].includes(T.burned)) { addTrust('choir', -1); addTrust('gate', 1); } }
  const now = Date.now(), old = T.log.find(l => l.t === x.t); if (old && (x.keep || day(old.at) === day(now))) return;
  const hid = who && (hidFor(who) ?? (who.born ? hidOf(who.born.t, who.born.n) : undefined));
  put({ k: kind, at: now, t: x.t, ...(hid ? { hid } : {}), ...(x.keep ? { keep: true } : {}) }); save();
}
function put(l: Line) {
  const T = tale(); T.log.unshift(l); T.log.sort((a, b) => b.at - a.at); let plain = 0, kept = 0; T.log = T.log.filter(x => (x.keep ? ++kept <= KEPT : ++plain <= LIMIT));
}
// A guild older than the book: only what the save itself can prove goes in, with the day it happened.
if (newBook && (S.xp ?? 0) > 0) {
  put({ k: 'book', at: Date.now(), t: 'The scribe opened this book. What came before is told by those who were there.', keep: true });
  for (const h of S.heroes) if (h.born && h.since && h.from !== 'old') put({ k: 'drawn', at: h.since, t: words('drawn', h, {}).t, hid: h.hid, keep: true });
}

// ---------- the book ----------
const week = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const weekName = (d: Date) => { const n = Math.round((week(Date.now()).getTime() - d.getTime()) / 6048e5); return n <= 0 ? 'This week' : n === 1 ? 'Last week' : `Week of ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })}`; };
const when = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
export function chronicleHTML(): string {
  const log = tale().log; if (!log.length) return '<p class="ch53-none">The first page is still clean. Whatever you do next goes here.</p>';
  let last = '', out = '';
  for (const l of log) {
    const w = weekName(week(l.at)); if (w !== last) { out += `${last ? '</ol>' : ''}<h3>${w}</h3><ol class="ch53">`; last = w; }
    const face = l.hid && HEROES.find(h => h.id === l.hid);
    out += `<li class="k-${esc(l.k)}${l.keep ? ' keep' : ''}"><span class="ch53-f" aria-hidden="true">${face ? faceImg({ cls: face.cls, hid: face.id }) : WHERE[l.k] ?? WHERE.book}</span><p>${esc(l.t)}</p><time datetime="${new Date(l.at).toISOString().slice(0, 10)}">${when(l.at)}</time></li>`;
  }
  return `${out}</ol>`;
}
export function openChronicle() { sheet('ch53-sheet', 'Guild chronicle', `<div class="ec-body">${chronicleHTML()}</div>`); }
// Any button with data-chronicle opens the book, so another page needs only the button.
document.addEventListener('click', e => { if ((e.target as Element | null)?.closest?.('[data-chronicle]')) openChronicle(); });
