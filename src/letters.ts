// v53: one letter a day. It waits until it is answered, letters never pile up and a missed day costs nothing. Every answer
// says its price before the tap; some of them come back as another letter. A guild reads each letter once.
import { asIs } from './lang/match';
import { cx, chips, sheet, type Reward } from './econ';
import { grant } from './gifts';
import { type HeroClass, shortName } from './data';
import { esc } from './grid';
import { sfx } from './sound';
import { track } from './analytics';
import { S, dayKey, localDay, save, type Hero } from './state';
import { LETTERS, NUMBERED, type Answer, type Letter } from './data-letters';
import { note, openChronicle } from './chronicle';
import { addTrust, giveWord, isLent, lentNow, MOOD, moodAt, tale, trustOf, type RivalId } from './tale';
import { guildsSheet, RIVALS, sealOf, waxSeal } from './rivals';
import { seasonOpen } from './season';
import { fullName, midway, personFor, personOf } from './people';
import { momentOf } from './night';
import { world } from './ledger';
import { HERO_POOL, TIER } from './data';

const LEND_MS = 8 * 3600_000;
const byId = (id: string) => LETTERS.find(l => l.id === id) ?? NUMBERED.find(l => l.id === id);
const grow = () => Math.min(6, 1 + (cx().level() - 1) / 8), price = (n = 0) => Math.round(n * grow() / 5) * 5;
const gainOf = (g: Answer['gain'] = {}): Reward => ({ ...(g.gold ? { gold: price(g.gold) } : {}), ...(g.dust ? { dust: price(g.dust) } : {}), ...(g.ore ? { ore: g.ore } : {}) });
const seeded = (seed: string) => { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** The post starts after the first run: before that there is enough to learn. */
export const postOpen = () => !!S.intro && ((S.hold?.runs ?? 0) > 0 || (S.xp ?? 0) > 0);
const fits = (l: Letter) => {
  if (l.only || tale().seen[l.id]) return false;
  if (l.needs === 'raid' && !(S.flags.raid || S.flags.oreRun)) return false;
  if (l.needs === 'burned' && !tale().burned && !S.ash?.n) return false;
  if (l.needs === 'numbered' && !S.heroes.some(h => h.born)) return false;
  if (l.needs === 'season' && !seasonOpen()) return false;
  if (l.mood && l.from in RIVALS) { const m = moodAt(trustOf(l.from as RivalId)); if (l.mood === 'fair' ? m < 2 : l.mood === 'warm' ? m < 3 : m > 1) return false; }
  return true;
};
// ---------- letters from the ten thousand ----------
type Seat = [t: number, n: number];
const seenKey = (l: Letter, b?: Seat) => b ? `${l.id}#${b[0]}:${b[1]}` : l.id;
/** Every numbered hero of the guild can write each of these once: whoever has written least, with the letter read least often. */
function fromNumbers(today: string): { l: Letter; b: Seat } | null {
  const seen = Object.keys(tale().seen), who = S.heroes.filter(h => h.born && !h.hire && personFor(h)), all = who.flatMap(h => { const b: Seat = [h.born!.t, h.born!.n];
    return NUMBERED.filter(l => !tale().seen[seenKey(l, b)] && !(l.needs === 'burned' && !tale().burned && !S.ash?.n) && !(l.id === 'n-asleep' && !world()))
      .map(l => ({ l, b, k: seen.filter(k => k.startsWith(l.id + '#')).length * 10 + seen.filter(k => k.endsWith(`#${b[0]}:${b[1]}`)).length * 9 + seeded(`${today}${l.id}${b}`) })); });
  return all.sort((a, b) => a.k - b.k)[0] ?? null;
}
const holds = (b: Seat) => S.heroes.some(h => h.born?.t === b[0] && h.born.n === b[1]);
/** The first letter from a number comes soon after it is drawn, then every third letter is one; when the riders have nothing else, all are. */
const theirTurn = () => { const all = Object.keys(tale().seen), n = all.filter(k => k.includes('#')).length; return n * 3 <= all.length - n; };

/** Today's letter, dealt when it is first asked for. Null: answered already, or every letter has been read. */
export function letterNow(): Letter | null {
  if (!postOpen()) return null; const t = tale(), today = dayKey();
  if (t.cur) { const l = byId(t.cur.id); if (l && (!t.cur.b || holds(t.cur.b))) return l; delete t.cur; } // whoever is gone does not write any more
  if (t.last && t.last >= today) return null;
  const back = t.due.filter(d => d.at <= today && byId(d.id)).sort((a, b) => a.at.localeCompare(b.at))[0];
  const deck = back ? [] : LETTERS.filter(fits), them = !back && (theirTurn() || !deck.length) ? fromNumbers(today) : null;
  if (them) { t.cur = { id: them.l.id, day: today, b: them.b }; save(); return them.l; }
  const l = back ? byId(back.id)! : deck[Math.floor(seeded(`letter-${today}`) * deck.length)]; if (!l) return null;
  t.cur = { id: l.id, day: today }; save(); return l;
}
export const letterWaits = () => !!letterNow();

/** Whom the letter speaks of: the one a follow-up remembers, a numbered hero for the weaver, or the strongest at home. */
function subject(l: Letter): string {
  const t = tale(), who = t.due.find(d => d.id === l.id)?.who; if (who) return who;
  if (t.cur?.b) { const p = personOf(...t.cur.b); return fullName({ name: p.name, hid: p.hid, born: { t: t.cur.b[0], n: t.cur.b[1] } } as Hero); }
  const list = l.needs === 'numbered' ? S.heroes.filter(h => h.born) : S.heroes, h = [...list].sort((a, b) => a.id.localeCompare(b.id))[Math.floor(seeded(`who-${t.cur?.day ?? ''}`) * list.length)]; return h ? fullName(h) : 'somebody';
}
/** The weakest hero at home, never the only one and never the strongest. */
function helper(cls: HeroClass | 'any'): Hero | undefined {
  const home = S.heroes.filter(h => !h.hire && !cx().busy(h.id)).sort((a, b) => cx().heroPower(b) - cx().heroPower(a)).slice(1);
  return home.filter(h => cls === 'any' || h.cls === cls).pop();
}
/** Everything a letter may say about the number it is about. */
function facts(b?: Seat): Record<string, string> {
  if (!b) return {}; const p = personOf(...b), m = momentOf(...b), w = world(), n = w?.asleep.reduce((a, x) => a + x, 0);
  return { memory: p.memory, vow: p.vow, mark: p.mark, town: /^Settled in (.+?), /.exec(p.home)?.[1] ?? 'the lower town', beat: m.beat.toLocaleString('en'), time: m.time, seat: `${TIER[b[0]]} ${b[1].toLocaleString('en')} of ${HERO_POOL[b[0]].toLocaleString('en')}`, asleep: n === undefined ? 'Most' : n.toLocaleString('en') };
}
const say = (t: string, hero: string, f: Record<string, string>) => midway(t, '{hero}', hero).replace(/\{(memory|vow|mark|town|beat|time|seat|asleep)\}/g, (_, k) => f[k] ?? '');
const fill = (t0: string, hero: string, l: Letter, f: Record<string, string> = {}) => { const t = say(t0, hero, f); const g = l.answers.find(a => a.gold)?.gold, d = l.answers.find(a => a.dust)?.dust, gain = l.answers.find(a => a.gain?.gold)?.gain?.gold;
  return esc(t.replace(/\{guild\}/g, asIs(S.guild ?? '') || 'your guild').replace(/\{gold\}/g, price(g).toLocaleString('en')).replace(/\{dust\}/g, price(d).toLocaleString('en')).replace(/\{gain\}/g, price(gain).toLocaleString('en'))); };

const DARK = ['#6b7384', '#3f8f3c', '#2a72b8', '#7a48c8', '#b8861f'], FLAME = '<path d="M24 5c2 8 11 12 11 23a11 11 0 0 1-22 0c0-6 4-8 5-14 3 2 4 4 4 7 3-4 3-10 2-16z"/>';
const QUILL = '<path d="M38 6C22 8 13 19 11 34l-3 8 3 1 3-8c12 0 20-6 22-16l-6 1 8-6c1-3 1-6 0-8z"/>', EYE = '<path d="M24 12c9 0 15 6 19 12-4 6-10 12-19 12S9 30 5 24c4-6 10-12 19-12z"/><circle cx="24" cy="24" r="6" fill="var(--wx)"/>';
const seal = (l: Letter, size: number) => l.from === 'hero' ? waxSeal(DARK[tale().cur?.b?.[0] ?? 0], FLAME, size) : l.from === 'orindel' ? waxSeal('#2f6f9a', EYE, size) : l.from === 'other' ? waxSeal('#7a5a44', QUILL, size) : sealOf(l.from, size);
const signed = (l: Letter, hero: string) => l.from === 'hero' ? [hero, tale().cur?.b ? facts(tale().cur!.b).seat : ''] : l.from === 'orindel' ? ['Orindel', 'Surveyor of the Keep'] : l.from === 'other' ? [(l.sign ?? '').split(', ')[0], (l.sign ?? '').split(', ').slice(1).join(', ')] : [RIVALS[l.from].lead, RIVALS[l.from].guild];
const footer = '<div class="lt53-foot"><button class="btn" data-book>Guild chronicle</button><button class="btn" data-guilds>The six guilds</button></div>';

export function openLetters() {
  const l = letterNow(); track('letter_opened', { letter: l?.id ?? 'none' });
  const away = lentNow(), who = away && S.heroes.find(h => h.id === away.h);
  const none = () => `<p class="lt53-none"><b>No letter today.</b> ${tale().due.length || LETTERS.some(fits) || fromNumbers(dayKey()) ? 'The next rider comes tomorrow.' : 'You have read every letter the riders carried. Heroes from the Hero chest write letters of their own.'}${who ? ` ${esc(shortName(who.name))} is away helping and will be home in ${left(away!.until)}.` : ''}</p>${footer}`;
  const { m } = sheet('lt53', l ? 'A letter' : 'Letters', `<div class="ec-body">${l ? '' : none()}</div>`), body = m.querySelector<HTMLElement>('.ec-body')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const foot = () => { m.querySelector('[data-book]')?.addEventListener('click', openChronicle); m.querySelector('[data-guilds]')?.addEventListener('click', guildsSheet); };
  if (!l) { foot(); return; }
  const hero = subject(l), b = tale().cur?.b, f = facts(b), [name, of] = signed(l, hero), f_ = (t: string, h: string) => fill(t, h, l, f);
  const closed = () => {
    body.innerHTML = `<button class="lt53-shut" data-break aria-label="Break the seal. From ${esc(name)}${of ? `, ${esc(of)}` : ''}"><span class="lt53-flap"></span>${seal(l, 104)}<span class="lt53-to"><b>${esc(name)}</b>${of ? `<small>${esc(of)}</small>` : ''}</span></button><p class="lt53-hint">Tap to break the seal</p>`;
    const b = body.querySelector<HTMLElement>('[data-break]')!; b.focus({ preventScroll: true });
    b.addEventListener('click', () => { sfx('hit'); tale().cur!.open = true; save(); if (calm) { open(); return; } b.classList.add('broken'); setTimeout(() => open(true), 420); }, { once: true });
  };
  const open = (fresh = false) => {
    body.innerHTML = `<article class="lt53-page ${fresh ? 'unfold' : ''}" tabindex="-1">${l.text.map(p => `<p>${f_(p, hero)}</p>`).join('')}<footer><span><b>${esc(name)}</b>${of ? `<small>${esc(of)}</small>` : ''}</span>${seal(l, 60)}</footer></article>
      <div class="lt53-ans" role="group" aria-label="Your answer">${l.answers.map((a, i) => { const h = a.lend ? helper(a.lend) : undefined, g = price(a.gold), d = price(a.dust), poor = S.gold < g || (S.dust ?? 0) < d, no = poor || (!!a.lend && (!h || !!lentNow()));
        const cost = a.lend ? (lentNow() ? 'Somebody is already away helping' : h ? `${esc(shortName(h.name))} is away for 8 hours` : 'Nobody can be spared today') : g || d ? `Costs ${g ? `${g.toLocaleString('en')} gold` : `${d.toLocaleString('en')} dust`}${poor ? ', more than you hold' : ''}` : a.gain?.gold && l.id === 'camp' ? `Brings ${price(a.gain.gold).toLocaleString('en')} gold` : '';
        return `<button data-a="${i}" ${no ? 'disabled' : ''}><b>${f_(a.say, a.lend && h ? fullName(h) : hero)}</b>${cost ? `<small>${cost}</small>` : ''}</button>`; }).join('')}</div>`;
    if (fresh) body.querySelector<HTMLElement>('.lt53-page')!.focus({ preventScroll: true });
    m.querySelector('.ec-sheet')!.scrollTop = 0;
    body.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => b.addEventListener('click', () => answer(+b.dataset.a!)));
  };
  const answer = (i: number) => {
    const t = tale(), a = l.answers[i]; if (!a || t.cur?.id !== l.id) return; const g = price(a.gold), d = price(a.dust), h = a.lend ? helper(a.lend) : undefined;
    if (S.gold < g || (S.dust ?? 0) < d || (a.lend && (!h || lentNow()))) { open(); return; }
    // everything is settled and saved before the answer is shown, so closing the page changes nothing
    const name2 = a.lend && h ? fullName(h) : hero, gain = gainOf(a.gain), moved: RivalId[] = [];
    S.gold -= g; if (d) S.dust = (S.dust ?? 0) - d; grant(gain, 'letter');
    if (h) t.lent = { h: h.id, to: l.from, until: Date.now() + LEND_MS };
    for (const [k, n] of Object.entries(a.trust ?? {}) as [RivalId, number][]) if (n && addTrust(k, n)) moved.push(k);
    t.due = t.due.filter(x => x.id !== l.id); if (a.later) t.due.push({ id: a.later[0], at: localDay(Date.now() + a.later[1] * 864e5), who: name2 });
    t.seen[seenKey(l, b)] = dayKey(); t.last = dayKey(); delete t.cur; if (a.vow && b) giveWord({ t: b[0], n: b[1] });
    note('letter', b && { name: personOf(...b).name, hid: personOf(...b).hid }, { text: say(a.log, name2, f), ...(a.keep ? { keep: 1 } : {}) }); save(); track('letter_answered', { letter: l.id, answer: i }); sfx(a.gain ? 'good' : 'tap');
    const got = chips(gain);
    body.innerHTML = `<div class="lt53-end" tabindex="-1" role="status"><p>${f_(a.reply, name2)}</p>${Object.keys(gain).length ? `<div class="lt53-got">${got}</div>` : ''}${moved.map(k => `<p class="lt53-mood">${sealOf(k, 34)}<span>${RIVALS[k].guild} and you: <b>${MOOD[moodAt(trustOf(k))].toLowerCase()}</b></span></p>`).join('')}
      <p class="lt53-wrote">The scribe has written it down.</p></div><button class="btn primary big" data-done>Done</button>${footer}`;
    m.querySelector('.ec-head h2')!.textContent = 'Your answer is on its way'; m.querySelector('.ec-sheet')!.scrollTop = 0;
    body.querySelector<HTMLElement>('.lt53-end')!.focus({ preventScroll: true }); body.querySelector('[data-done]')!.addEventListener('click', () => { cx().closeModal(m); }); foot(); cx().render();
  };
  if (tale().cur?.open) open(); else closed();
}
const left = (t: number) => { const h = Math.ceil((t - Date.now()) / 3600_000); return h <= 1 ? 'less than an hour' : `${h} hours`; };
export { isLent };

/** The Town button's picture: a folded letter with its wax. */
export const letterIcon = (waits: boolean) => `<svg class="qb-ic lt53-ic" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lt53g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b9dc"/><stop offset="1" stop-color="#4b5d8a"/></linearGradient></defs><g transform="rotate(-8 24 24)"><path d="M4 12h40v26H4z" fill="url(#lt53g)" stroke="#0c1020" stroke-width="2"/><path d="M4 38l15-14M44 38L29 24" stroke="#26335a" stroke-width="1.600"/><path d="M4 12l20 16 20-16z" fill="#8798c4" stroke="#1a2342" stroke-width="1.600" stroke-linejoin="round"/>${waits ? '<circle cx="24" cy="26" r="7" fill="#c0392f" stroke="#5e1414" stroke-width="1.500"/><path d="M21.500 24a4 4 0 0 1 4-2" stroke="#ffb3a0" stroke-width="1.600" fill="none" stroke-linecap="round"/>' : ''}</g></svg>`;
