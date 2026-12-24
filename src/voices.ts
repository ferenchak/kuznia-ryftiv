// v52: heroes answer when they are touched. v53: each of the forty speaks as itself (the words are in voicetext.ts), and
// a numbered hero also knows its own night, its friend under the same roof, its other self, and whose fire it carries.
// Nobody says the same line twice in a row.
import { G, type CHero } from './ctx';
import { shortName } from './data';
import { daysHeld, flamesOf } from './flames';
import { carriedBy, firstAge } from './graves';
import { personFor } from './people';
import { FRIEND, MOURN, SAY } from './voicetext';

let last = '';
export function sayOf(h: CHero): string {
  const d = h.deed ?? {}, own: string[] = [], p = personFor(h), home = G.S.heroes, f = FRIEND[h.hid ?? ''], from = carriedBy(h.id);
  if (p) own.push(p.memory); else if (!h.born && !firstAge(h)) own.push('I have no number. I was never kept. I just walked home.');
  if (f && home.some(o => o.hid === f.hid)) own.push(f.line); else if (f && (G.S as { graves?: { hid: string }[] }).graves?.some(g => g.hid === f.hid) && MOURN[h.hid ?? '']) own.push(MOURN[h.hid ?? '']);
  if (home.some(o => o.id !== h.id && o.hid === h.hid)) own.push(`There is another ${shortName(h.name)} at your table. We do not talk about that night.`);
  if (from.length) { const g = from[Math.floor(Math.random() * from.length)]; own.push(`${g.name.split(',')[0]} said: \u2018${g.w}\u2019 I think about that.`); }
  if (flamesOf(h) >= 5) own.push('I carry so many of them that death lost count.'); else if (flamesOf(h) >= 1) own.push('Their fire is warm. I will not waste it.');
  if ((d.guards ?? 0) >= 3) own.push(`${d.guards} guardians. I remember each one falling.`);
  if ((d.duels ?? 0) >= 5) own.push('Another duel? Let them come.');
  if (daysHeld(h) >= 7) own.push(`${daysHeld(h)} days under your banner. It suits me.`);
  const say = SAY[h.hid ?? ''] ?? ['Ready when you are.'], pool = own.length && Math.random() < 0.5 ? own : say, all = pool.filter(x => x !== last);
  return last = (all.length ? all : say)[Math.floor(Math.random() * (all.length || say.length))];
}
/** Puts the words next to the hero for as long as they take to read, and lets the figure answer with a small step. */
export function speak(host: HTMLElement, h: CHero, fig?: HTMLElement | null) {
  host.querySelector('.say52')?.remove(); const t = sayOf(h), b = document.createElement('p'); b.className = 'say52'; b.setAttribute('role', 'status'); b.textContent = t; host.append(b);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { fig?.animate([{ transform: 'none' }, { transform: 'translateY(1.2%) scale(1.012, .988)', offset: 0.25 }, { transform: 'translateY(-1%) scale(.996, 1.008)', offset: 0.55 }, { transform: 'none' }], { duration: 420, easing: 'ease-out', composite: 'add' }); }
  setTimeout(() => b.classList.add('out'), 1800 + t.length * 45); setTimeout(() => b.remove(), 2100 + t.length * 45);
}
