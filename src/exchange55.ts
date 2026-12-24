// v55: gold for Minisol. One way, a little each day, and out of the same weekly stock as the packs, so there is never more of it
// than the week holds. The first ten of a day cost 200 gold each, the next ten 400. Minisol never turns back into gold.
import { cx, fmtN, glassIcon, sheet, redraw } from './econ';
import { S, newDay, sameDay, save } from './state';
import { season, stockLeft, WEEK_STOCK } from './season';
import { track } from './analytics';
import { sfx } from './sound';

export const EX_DAY = 20, EX_CHEAP = 10, EX_PRICE = [200, 400], EX_KEEP = 4;
export const exOpen = () => cx().bl('keep') >= EX_KEEP;
const done = () => S.exch && sameDay(S.exch, 'd') ? S.exch.n ?? 0 : 0;
export const exLeft = () => Math.max(0, Math.min(EX_DAY - done(), stockLeft()));
/** What the next `k` of today cost together. */
export const exCost = (k: number, from = done()) => { let g = 0; for (let i = from; i < from + k; i++) g += EX_PRICE[i < EX_CHEAP ? 0 : 1]; return g; };
/** As many as the gold in hand and the day allow. */
export const exMax = () => { let k = 0; while (k < exLeft() && exCost(k + 1) <= S.gold) k++; return k; };
export function exchange(k: number) {
  const cost = exCost(k); if (!exOpen() || k < 1 || k > exLeft() || S.gold < cost) return false;
  const n = done() + k; S.gold -= cost; S.glass = (S.glass ?? 0) + k; season().bought += k;
  const e = (S.exch ??= { day: '', spent: 0 }); newDay(e, 'd'); e.n = n; save(); track('gold_exchanged', { amount: k, gold: cost }); return true;
}
export function exchangeSheet() {
  let k = Math.max(1, Math.min(10, exMax()));
  const body = () => {
    const left = exLeft(), max = exMax(), top = Math.max(1, max); k = Math.min(k, top); const next = exCost(1);
    const why = !exOpen() ? `Opens when the Keep reaches level ${EX_KEEP}.` : !stockLeft() ? 'This week\'s Minisol is gone. The Market fills it again on Monday.' : !left ? 'That is all for today. Come back tomorrow.' : !max ? `The next Minisol costs ${next} gold. You have ${S.gold.toLocaleString('en')}.` : '';
    return `<div class="ec-body ex55"><p class="ec-line">The Market gives Minisol for gold, a little each day. It never buys it back.</p>
      <div class="ex-now"><span><i class="coin big"></i><b data-xg>${exCost(k).toLocaleString('en')}</b></span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg><span>${glassIcon(34)}<b data-xm>${k}</b></span></div>
      ${why ? `<p class="ec-line" role="status">${why}</p>` : `<label class="ex-l" for="ex-r">How much Minisol</label><div class="ex-row"><button class="btn sm" data-x-less aria-label="One less">−</button><input type="range" id="ex-r" min="1" max="${top}" value="${k}" ${top < 2 ? 'disabled' : ''}><button class="btn sm" data-x-more aria-label="One more">+</button></div>
      <button class="btn primary big" data-x-go>${say(k)}</button>`}
      <ul class="ex-rates"><li><b>200 gold each</b><span>the first ${EX_CHEAP} of a day</span></li><li><b>400 gold each</b><span>the next ${EX_DAY - EX_CHEAP}</span></li></ul>
      <p class="ec-fine">${left === 1 ? 'You can take 1 more today.' : `You can take ${left} more today.`}</p><p class="ec-fine">${stockLeft()} of ${WEEK_STOCK} are left for your guild this week.</p></div>`;
  };
  const say = (n: number) => `Trade ${exCost(n).toLocaleString('en')} gold for ${n} Minisol`;
  const { m } = sheet('ex55-s', 'Gold for Minisol', body());
  const bind = () => {
    const r = m.querySelector<HTMLInputElement>('#ex-r'); if (!r) return;
    const set = (n: number) => { k = Math.max(1, Math.min(+r.max, n)); r.value = String(k); r.setAttribute('aria-valuetext', say(k)); m.querySelector('[data-xg]')!.textContent = exCost(k).toLocaleString('en'); m.querySelector('[data-xm]')!.textContent = String(k); m.querySelector('[data-x-go]')!.textContent = say(k); };
    r.oninput = () => set(+r.value); set(k);
    m.querySelector<HTMLElement>('[data-x-less]')!.onclick = () => { sfx('tap'); set(k - 1); }; m.querySelector<HTMLElement>('[data-x-more]')!.onclick = () => { sfx('tap'); set(k + 1); };
    m.querySelector<HTMLElement>('[data-x-go]')!.onclick = () => { const n = k; if (!exchange(n)) return; sfx('coin'); cx().toast(`+${fmtN(n)} Minisol`, 'epic'); cx().render(); redraw(m, body(), '[data-x-go]'); bind(); };
  };
  bind();
}
