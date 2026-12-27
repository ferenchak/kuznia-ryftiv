// v109: a late and lasting use for Minisol that gives no strength. Every hero can carry a colour of their own in the strike: the sweep of a
// blade, the trail of a shot, the light in the weapon's runes. A colour once taken stays with that hero, and changing between taken ones is free.
// Save: hero.strike = { on, own }. The price is copied into art-src/balance/sim.mjs.
//
// Design plan. One question: "how will it look on my hero?" So the hero stands on top with the sweep drawn in the chosen colour, the seven
// colours lie under it as stones, and one button does what is left to do. Nothing moves but the sweep, once, when a stone is pressed.
import './strike109.css';
import { G, type CHero } from './ctx';
import { cx, glassIcon } from './econ';
import { glassBalance, premiumSheet, spendGlass } from './premium';
import { climb, minisolYes } from './answer69';
import { closeBtn, esc, limg, refreshSheet, sheet } from './grid';
import { shortName } from './data';
import { ICON, svg } from './icons';
import { sfx } from './sound';
import { track } from './analytics';

export const STRIKE_COST = 120;
/** Red is a foe's colour and orange the button's, so neither is here. */
export const STRIKES = [{ name: 'Sun gold', col: '#ffc94d' }, { name: 'Moss', col: '#8fe36b' }, { name: 'Frost', col: '#9fd8ff' }, { name: 'Violet', col: '#b48cff' }, { name: 'Rose', col: '#ff9bd0' }, { name: 'Moonlight', col: '#f2f4ff' }] as const;
/** The colour each class strikes in by itself (rift.ts). */
export const CLASS_STRIKE: Record<string, string> = { smith: '#ffb35a', warden: '#cfe3f7', scout: '#dfe6f0', hunter: '#f3e2bf', hacker: '#3fe6ff', medic: '#7ee0a8', oracle: '#b48cff' };
interface Strike { /** 0 the class's own, 1 to 6 */ on: number; own: number[] }
type SH = CHero & { strike?: Strike };
const at = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= STRIKES.length;
export function strikeOf(h: object): Strike { const s = (h as SH).strike, own = Array.isArray(s?.own) ? [...new Set(s!.own.filter(at))] : []; return { own, on: at(s?.on) && own.includes(s!.on) ? s!.on : 0 }; }
/** The number for the model's address (wg=) and for a run; 0 is the class's own. */
export const strikeOn = (h: object) => strikeOf(h).on;
export const strikeCol = (h: { cls: string }) => { const n = strikeOn(h); return n ? STRIKES[n - 1].col : CLASS_STRIKE[h.cls] ?? '#ffd27a'; };
export function useStrike(h: CHero, n: number) { const s = strikeOf(h); if (n && !s.own.includes(n)) return false; (h as SH).strike = { ...s, on: n }; G.save(); return true; }
export function takeStrike(h: CHero, n: number) {
  const s = strikeOf(h); if (!at(n) || s.own.includes(n) || !spendGlass(STRIKE_COST, 'strike_colour')) return false;
  (h as SH).strike = { on: n, own: [...s.own, n] }; G.save(); track('strike_colour', { colour: n, owned: s.own.length + 1 }); return true;
}

/** The Pyre: colours paid for go on to the hero who takes the fire. */
export function passStrikes(gone: CHero[], heir: CHero) { const own = [...new Set([heir, ...gone].flatMap(h => strikeOf(h).own))]; if (own.length) (heir as SH).strike = { on: strikeOf(heir).on, own }; }

/** It comes when the first worlds are behind: before that Minisol has better uses. */
export const strikeOpen = () => cx().holdState().depth >= 8;
export const strikeRow = (h: CHero) => !strikeOpen() || h.hire ? '' : `<button class="hc20-kit st109-row" data-act="strike"><span class="hc20-kit-t">Strike colour<b>${strikeOn(h) ? STRIKES[strikeOn(h) - 1].name : 'Their own'}</b></span><i class="st109-dot" style="--sc:${strikeCol(h)}"></i>${G.svg('<path d="M9 6l6 6-6 6"/>', 16)}</button>`;

export function strikeSheet(h: CHero, done: () => void) {
  let see = strikeOn(h);
  const col = (n: number) => n ? STRIKES[n - 1].col : CLASS_STRIKE[h.cls] ?? '#ffd27a', name = (n: number) => n ? STRIKES[n - 1].name : 'Their own';
  sheet('strike', () => { const s = strikeOf(h), have = !see || s.own.includes(see), short = STRIKE_COST - glassBalance();
    return `${closeBtn()}<div class="sh16-body st109"><h2>Strike colour</h2>
      <div class="st109-see" style="--sc:${col(see)}">${limg(G.heroCut(h), '', '')}<svg viewBox="0 0 200 120" aria-hidden="true"><path class="a" d="M14 40Q96 148 188 56Q104 108 14 40Z"/><path class="b" d="M24 47Q98 134 180 60"/></svg></div>
      <p class="st109-n"><b>${name(see)}</b><span>${esc(shortName(h.name))}</span></p>
      <div class="st109-pick" role="radiogroup" aria-label="Strike colour">${[0, ...STRIKES.map((_, i) => i + 1)].map(n => `<button role="radio" aria-checked="${n === see}" data-n="${n}" style="--sc:${col(n)}" aria-label="${name(n)}${!n || s.own.includes(n) ? '' : `, ${STRIKE_COST} Minisol`}"><i>${n === s.on ? svg('<path d="M5 12.5l4.5 4.5L19 7"/>', 20) : !n || s.own.includes(n) ? '' : svg(ICON.lock, 15)}</i></button>`).join('')}</div>
      <p class="sh16-line">It colours the strikes and the runes, not the strength.</p>
      <div class="sh16-act">${see === s.on ? '<button class="btn big" disabled data-why="This colour is on now.">On now</button>' : have ? '<button class="btn primary big" data-use>Use this colour</button>' : short > 0 ? `<button class="btn primary big" data-packs>Get Minisol<small>Need ${short} more</small></button>` : `<button class="btn primary big" data-buy aria-label="Take ${name(see)} for ${STRIKE_COST} Minisol">Take it <span class="st109-c">${glassIcon(18)}${STRIKE_COST}</span></button>`}</div></div>`; },
  m => {
    const again = (q: string) => { refreshSheet(); document.querySelector<HTMLElement>(q)?.focus({ preventScroll: true }); };
    m.querySelectorAll<HTMLButtonElement>('[data-n]').forEach(b => b.onclick = () => { see = +b.dataset.n!; sfx('tap'); again(`.st109 [data-n="${see}"]`); });
    m.querySelector<HTMLButtonElement>('[data-use]')?.addEventListener('click', () => { if (useStrike(h, see)) { sfx('good'); again(`.st109 [data-n="${see}"]`); } });
    m.querySelector<HTMLButtonElement>('[data-packs]')?.addEventListener('click', () => premiumSheet());
    m.querySelector<HTMLButtonElement>('[data-buy]')?.addEventListener('click', e => { if (!minisolYes(e.currentTarget as Element, `${h.id}:strike${see}`, STRIKE_COST) || !takeStrike(h, see)) return; climb('good'); again(`.st109 [data-n="${see}"]`); });
    m.querySelector('[data-close]')?.addEventListener('click', () => setTimeout(done, 240));
  });
}
