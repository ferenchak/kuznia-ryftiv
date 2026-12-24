// v52: heroes answer when they are touched. One short line by trade, sometimes one that knows what the hero has been
// through. Nobody says the same line twice in a row.
import type { CHero } from './ctx';
import type { HeroClass } from './data';
import { daysHeld, flamesOf } from './flames';

const SAY: Record<HeroClass, string[]> = {
  smith: ['Iron does not lie. People could learn.', 'Hold the light closer. Good. Now stand back.', 'I have broken better doors than that one.', 'Give me ore and an hour.'],
  hacker: ['The slates hum louder at night.', 'Every lock wants to be asked nicely.', 'I was never here. Remember that.', 'Pay first, wonder later.'],
  hunter: ['Quiet. Something is listening.', 'The wind turned. So should we.', 'One arrow is plenty.', 'Tracks go in. None come out.'],
  oracle: ['The ore sang about you.', 'I saw this hall already, in ash.', 'Stars lie less than maps.', 'Ask again when the bell stops.'],
  warden: ['Nothing passes. Not today.', 'Stand behind me and breathe.', 'Walls remember who held them.', 'I will be the last to leave.'],
  medic: ['Sit down before you fall down.', 'Bleeding can wait its turn. You cannot.', 'Everyone comes back. That is the rule.', 'Drink this. Do not smell it.'],
  scout: ['There is always a second way in.', 'I counted nine. Then ten.', 'Fast is just quiet with a smile.', 'Already been. You will hate it.'],
};
let last = '';
export function sayOf(h: CHero): string {
  const d = h.deed ?? {}, own: string[] = [];
  if (flamesOf(h) >= 5) own.push('I have burned in so many names that death lost count.'); else if (flamesOf(h) >= 1) own.push('Their fire is warm. I will not waste it.');
  if ((d.guards ?? 0) >= 3) own.push(`${d.guards} guardians. I remember each one falling.`);
  if ((d.duels ?? 0) >= 5) own.push('Another duel? Let them come.');
  if (daysHeld(h) >= 7) own.push(`${daysHeld(h)} days under your banner. It suits me.`);
  const all = [...SAY[h.cls], ...own, ...own].filter(x => x !== last); return last = all[Math.floor(Math.random() * all.length)];
}
/** Puts the words next to the hero for as long as they take to read, and lets the figure answer with a small step. */
export function speak(host: HTMLElement, h: CHero, fig?: HTMLElement | null) {
  host.querySelector('.say52')?.remove(); const t = sayOf(h), b = document.createElement('p'); b.className = 'say52'; b.setAttribute('role', 'status'); b.textContent = t; host.append(b);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { fig?.animate([{ transform: 'none' }, { transform: 'translateY(1.2%) scale(1.012, .988)', offset: 0.25 }, { transform: 'translateY(-1%) scale(.996, 1.008)', offset: 0.55 }, { transform: 'none' }], { duration: 420, easing: 'ease-out', composite: 'add' }); }
  setTimeout(() => b.classList.add('out'), 1800 + t.length * 45); setTimeout(() => b.remove(), 2100 + t.length * 45);
}
