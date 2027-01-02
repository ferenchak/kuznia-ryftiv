// v16 energy, Archero-style: a bar of 20 (the Wardtower and a Guild talent raise it); v158: a run of fifty rooms costs 10 (twenty rooms cost 5),
// one point comes back every 12 minutes. Gifts and refills may push it above the cap; regen stops there.
import { works } from './posts';
import { cx, talent, sheet, redraw, boltIcon, fmtClock, fmtLeft, chips } from './econ';
import { sfx } from './sound';
import { track } from './analytics';
import { newDay, sameDay } from './state';

export const RUN_COST = 10;
/** Survival and the quick patrol, as short as they were. */
export const SHORT_COST = 5;
export const costOf = (mode: string) => mode === 'hold' ? SHORT_COST : RUN_COST;
export const ENERGY_BASE = 20;
export const REGEN_MIN = 12;
/** v50: a refill costs Rift Dust, not Minisol (that is for upgrades alone): +20 energy, dearer with each refill of the day and with the Keep. */
export const REFILL_ENERGY = 20;
export const REFILLS = 4;
const refillN = () => { const g = cx().S().gifts; return g?.refill && sameDay(g.refill, 'day') ? g.refill.n : 0; };
export const refillPrice = () => (30 + 15 * cx().bl('keep')) * (1 + refillN());
export const refillsLeft = () => Math.max(0, REFILLS - refillN());

export const energyCap = () => ENERGY_BASE + 2 * works('tower') + talent('cap');
export const regenMs = () => (REGEN_MIN * 60 - 30 * talent('regen')) * 1000;

/** Brings the bar up to date. Saves from before v16 turn their charges into energy (4 per charge, up to the cap). */
export function refreshEnergy() {
  const S = cx().S(), cap = energyCap(), ms = regenMs(), now = Date.now();
  if (!S.energy) { S.energy = { n: Math.min(cap, Math.max(0, S.charges?.n ?? 5) * 4), at: now }; delete S.charges; }
  const e = S.energy;
  if (e.n >= cap || e.at > now) e.at = now; // a clock that ran ahead does not stop the bar
  if (e.n >= cap) return e;
  const k = Math.floor((now - e.at) / ms);
  if (k > 0) { e.n = Math.min(cap, e.n + k); e.at += k * ms; }
  if (e.n >= cap) e.at = now;
  return e;
}
export const energy = () => refreshEnergy().n;
/** Time to the next point, 0 when the bar is full. */
export const nextPoint = () => { const e = refreshEnergy(); return e.n >= energyCap() ? 0 : Math.max(0, e.at + regenMs() - Date.now()); };
/** Time until the bar holds `n`, 0 when it already does. */
export function msUntil(n = RUN_COST) {
  const e = refreshEnergy(); if (e.n >= n) return 0;
  return nextPoint() + (n - e.n - 1) * regenMs();
}
export const canRun = (n = RUN_COST) => energy() >= n;
export function spendEnergy(n = RUN_COST) {
  const e = refreshEnergy(); if (e.n < n) return false;
  if (e.n >= energyCap()) e.at = Date.now(); // regen starts from the moment the bar drops below the cap
  e.n -= n; return true;
}
/** Gifts and refills: may go above the cap. */
export function addEnergy(n: number) { const e = refreshEnergy(); e.n += n; if (e.n >= energyCap()) e.at = Date.now(); }

// ---------- top bar ----------
export function energyPill() {
  const n = energy(), cap = energyCap(), full = n >= cap;
  return `<button class="rz en-chip ${n < RUN_COST ? 'low' : ''}" data-en aria-label="${n} of ${cap} energy${full ? '' : `, next point in ${fmtLeft(nextPoint())}`}. Refill">${boltIcon(16)}<span class="chg-n"><b>${n}/${cap}</b><small id="en-t" ${full ? 'hidden' : ''}>${full ? '' : fmtClock(nextPoint())}</small></span></button>`;
}
/** Called by the game tick: keeps the countdown live. Returns true when a point came in (the caller re-renders). */
export function tickEnergy() {
  const el = document.getElementById('en-t'); if (!el) return false;
  const before = cx().S().energy?.n ?? 0, n = energy();
  if (n !== before) return true;
  const ms = nextPoint(); el.hidden = !ms; el.textContent = ms ? fmtClock(ms) : '';
  return false;
}

// ---------- refill ----------
/** The energy sheet: what you have, when the next run is affordable, and the ways to fill up now. */
export async function energySheet(opts: { practise?: () => void } = {}) {
  const { giftEnergyReady, giftSheet } = await import('./gifts');
  const body = () => {
    const n = energy(), cap = energyCap(), wait = msUntil(RUN_COST), price = refillPrice(), left = refillsLeft(), dust = cx().S().dust ?? 0, gifts = giftEnergyReady();
    return `<div class="ec-body">
      <p class="rg-lore">Each run, the Keep's chains hold the way down open. Then they need time to draw tight again.</p>
      <div class="en-meter" role="img" aria-label="${n} of ${cap} energy"><span class="en-big">${boltIcon(28)}<b>${n}</b><small>/ ${cap}</small></span>
        <span class="en-bar"><i style="width:${Math.min(100, n / cap * 100)}%"></i></span></div>
      <p class="ec-line">${n >= RUN_COST ? `Enough for ${Math.floor(n / RUN_COST)} ${Math.floor(n / RUN_COST) === 1 ? 'run' : 'runs'}.` : `Next run in ${fmtLeft(wait)}.`} A run costs ${RUN_COST}. One point every ${Math.round(regenMs() / 60000)} min${n >= cap ? ', paused while full' : ''}.</p>
      <ul class="ec-rows">
        ${gifts ? `<li><span class="ec-what"><b>Gifts</b>${chips({ energy: gifts })}</span><button class="btn sm primary" data-gifts>Open gifts</button></li>` : ''}
        <li><span class="ec-what"><b>Refill</b>${chips({ energy: REFILL_ENERGY })}</span>${left ? `<button class="btn sm ${dust >= price ? 'teal' : ''}" data-refill ${dust >= price ? '' : `disabled data-why="You need ${price - dust} more dust."`} aria-label="Refill for ${price} Rift Dust"><i class="dust"></i>${price}</button>` : '<small>Four a day. More tomorrow.</small>'}</li>
      </ul>
      ${opts.practise && n < RUN_COST ? '<button class="ec-link" data-practise>Practise without rewards</button>' : ''}</div>`;
  };
  const { m, close } = sheet('en-sheet', 'Energy', body());
  const bindAll = () => {
    m.querySelector('[data-gifts]')?.addEventListener('click', () => { close(); giftSheet(); });
    m.querySelector('[data-practise]')?.addEventListener('click', () => { close(); opts.practise!(); });
    m.querySelector('[data-refill]')?.addEventListener('click', () => {
      const price = refillPrice();
      const S = cx().S(); if (!refillsLeft() || (S.dust ?? 0) < price) return; S.dust = (S.dust ?? 0) - price;
      const g = (S.gifts ??= {}), f = (g.refill ??= { day: '', n: 0 }); if (newDay(f, 'day')) f.n = 0; f.n++;
      addEnergy(REFILL_ENERGY); cx().save(); sfx('good'); track('energy_refill', { price });
      cx().toast(`+${REFILL_ENERGY} energy`); redraw(m, body(), '[data-refill]'); bindAll(); cx().render();
    });
  };
  bindAll();
}
