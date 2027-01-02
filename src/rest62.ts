// v62 (owner 2026-12-25): each Marshal tires on their own. The first two runs of a day pay in full, the next two half, and after that a
// tenth, so a squad of five goes farther than one strong hero. v158: a run of fifty rooms counts for two, one that ended before room 20 (and
// Survival) for one: a Marshal has one long run a day in full and one at half. Rift Dust buys rest: one Marshal is fresh again, twice a day for the whole
// squad, and it is never sold for Minisol. A run itself is always open. Halls, records, light, shards and chests count in full.
// The numbers are copied into art-src/balance/sim.mjs.
import { S, newDay, sameDay } from './state';
import { five, isMarshal } from './five59';
import { shortName } from './data';
import { G, type CHero } from './ctx';
import { sfx } from './sound';
import { fmtLeft } from './econ';
import { track } from './analytics';
import './keys62.css';

export const FRESH = 2, HALF = 4, RESTS = 2, REST_PAY = [1, 0.5, 0.1];
type Uses = { d: string; n: number };
const uses = (x?: Uses) => x && typeof x === 'object' && typeof x.d === 'string' && Number.isFinite(x.n) && sameDay(x, 'd') ? Math.max(0, x.n) : 0;
const add = (x: Uses | undefined, by = 1) => { const o = x && typeof x === 'object' && typeof x.d === 'string' ? x : { d: '', n: 0 }; if (newDay(o, 'd')) o.n = 0; o.n = Math.max(0, (Number(o.n) || 0) + by); return o; };
type H = Pick<CHero, 'id' | 'name' | 'hire' | 'tired'>;

/** What this hero has behind them today: one for a short run, two for a long one. */
export const ran = (h: H) => uses(h.tired);
/** What the squad may still do in full today, whoever does it: two for each Marshal and two for each rest. Changing the squad brings no more. */
const fullOpen = () => Math.max(0, FRESH * (five().length + uses(S.rests)) - uses(S.full62));
/** Someone outside the squad starts the day half tired; a hired blade works like a Marshal for its one day. */
const at = (h: H) => ran(h) + (h.hire || isMarshal(h.id) ? 0 : FRESH);
/** The share of gold, dust and ore the next run of this hero pays. */
export const payOf = (h: H) => { const n = at(h); return REST_PAY[n < FRESH && (h.hire || fullOpen()) ? 0 : n < HALF ? 1 : 2]; };
export const countRun = (h: H, long = false) => { const n = long ? 2 : 1; if (!h.hire && payOf(h) === 1) S.full62 = add(S.full62, n); h.tired = add(h.tired, n); };
/** Long runs this hero can still start today for full pay. */
export const fullLeft = (h: H) => Math.ceil(Math.min(h.hire ? FRESH : fullOpen(), Math.max(0, FRESH - at(h))) / 2);
/** Full runs the squad still has today. */
export const squadFull = () => Math.min(Math.ceil(fullOpen() / 2), five().reduce((a, h) => a + fullLeft(h), 0));
/** The Marshal to send next: the least tired, and of those the strongest. */
export const freshest = (): CHero | undefined => five().map(h => ({ h, n: ran(h), p: G.heroPower(h) })).sort((a, b) => Math.min(a.n, HALF) - Math.min(b.n, HALF) || b.p - a.p)[0]?.h;

/** Until midnight here, when everyone is fresh. */
const toFresh = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return fmtLeft(d.getTime() - Date.now()); };
export const restsLeft = () => Math.max(0, RESTS - uses(S.rests));
/** Dust for the next rest: more on a higher base, and twice as much for the second of a day. */
export const restCost = () => (40 + 10 * G.level()) * (RESTS - restsLeft() + 1);
export const canRest = (h: H) => isMarshal(h.id) && ran(h) > 0 && restsLeft() > 0;
export function rest(h: H): boolean {
  const c = restCost(); if (!canRest(h) || (S.dust ?? 0) < c) return false;
  S.dust = (S.dust ?? 0) - c; S.rests = add(S.rests); h.tired!.n = 0; G.save(); return true;
}
/** Whole sentences, one for each case, so they can be translated as they stand. */
export function restLine(h: H) {
  const who = shortName(h.name), p = payOf(h);
  if (p < 0.5) return `${who} is worn out: a run brings a tenth today.`;
  if (!h.hire && !isMarshal(h.id)) return `${who} is not in the squad: a run brings half the gold, dust and ore.`;
  return p < 1 ? `${who} is tired: the next run brings half.` : `${who} is fresh: the next run pays in full.`;
}
export const squadLine = () => { const n = squadFull(); return n > 1 ? `Your squad has ${n} runs with full pay left today.` : n === 1 ? 'Your squad has one run with full pay left today.' : `All your Marshals are tired. They are fresh in ${toFresh()}.`; };
/** The line about one hero with the button that lets them rest. Whoever shows it binds it with bindRest(). */
export function restBox(h: H) {
  const c = restCost(), poor = (S.dust ?? 0) < c, tired = ran(h) > 0 && isMarshal(h.id);
  const more = (a: string) => `<details class="rs1-more"><summary aria-label="More about resting">${G.svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.500h.01"/>', 22)}</summary><small>${a} Everyone is fresh in ${toFresh()}.</small></details>`;
  const btn = !tired ? '' : !restsLeft() ? `<small>Everyone is fresh in ${toFresh()}.</small>` : `<button class="btn sm" type="button" data-rest="${h.id}" ${poor ? 'aria-disabled="true"' : ''}>Let ${shortName(h.name)} rest<small><i class="dust"></i>${c}</small></button>${more(restsLeft() === RESTS ? `The next one today costs ${2 * c}.` : 'This is the last rest of today.')}`;
  return `<div class="rs62-box">${restMarks(h)}<p>${restLine(h)}</p>${btn}</div>`;
}
export function bindRest(root: ParentNode, done: (h: CHero) => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-rest]').forEach(b => b.onclick = () => {
    const h = five().find(x => x.id === b.dataset.rest), c = restCost(); if (!h) return;
    if (!rest(h)) { sfx('bad'); if (restsLeft()) G.toast(`A rest takes ${c} dust, and you have ${S.dust ?? 0}.`, 'warn'); return; }
    sfx('good'); track('marshal_rested', { left: restsLeft(), dust: c }); G.toast(`${shortName(h.name)} is fresh again.`, 'ok'); done(h);
  });
}
/** One mark: lit while a run still pays in full. */
export const restMarks = (h: H) => `<span class="rs62" aria-hidden="true">${Array.from({ length: FRESH / 2 }, (_, i) => `<i class="${i < fullLeft(h) ? 'on' : ''}"></i>`).join('')}</span>`;
