// v16 Minisol: the premium currency. Bought with a signed devnet SOL payment (same flow as a key),
// or given as gifts. It is bound to the player: it cannot be sold, listed, traded, or turned into SOL or gold.
// v50: there is only so much of it. The Market sells WEEK_STOCK a week to one guild, the rest is won. It is spent only on upgrades:
// finishing a building now, hero steps past the Hall's cap, gear upgrades. Energy is refilled with Rift Dust (energy.ts).
import { exchangeSheet, exOpen } from './exchange55';
import { cx, sheet, redraw, glassIcon, fmtN, chips } from './econ';
import { winGlass, stockLeft, season, seasonOpen, WEEK_STOCK, SEASON_FLOOR } from './season';
import { payOnDevnet, explorerTx } from './chain';
import { sfx } from './sound';
import { track } from './analytics';

export const PREMIUM_NAME = 'Minisol';
export interface PremiumPack { id: 'pouch' | 'cluster' | 'geode'; name: string; glass: number; sol: number }
/** Devnet prices. Devnet SOL is free test money and goes to the incinerator. */
export const PREMIUM_PACKS: PremiumPack[] = [
  { id: 'pouch', name: 'Pouch', glass: 50, sol: 0.01 },
  { id: 'cluster', name: 'Jar', glass: 150, sol: 0.025 },
  { id: 'geode', name: 'Lantern', glass: 300, sol: 0.04 },
];
export const glassBalance = () => cx().S().glass ?? 0;
/** Gifts and milestones. */
export function grantGlass(n: number, why: string) { if (n <= 0) return; winGlass(n); track('premium_granted', { amount: n, why }); }
/** Spend on an upgrade. Returns false (and spends nothing) when the balance is short. */
export function spendGlass(n: number, what: string) {
  const S = cx().S(); if (n <= 0 || (S.glass ?? 0) < n) return false;
  S.glass = (S.glass ?? 0) - n; track('premium_spent', { amount: n, what }); return true;
}
let buying = false;
/** Buys one pack: the wallet signs a devnet payment, then the Minisol is added. Resolves true on success. */
export async function buyPremiumPack(id: PremiumPack['id']): Promise<boolean> {
  const p = PREMIUM_PACKS.find(x => x.id === id), S = cx().S();
  if (!p || buying) return false;
  if (!S.wallet) { cx().toast('Connect a wallet to buy Minisol on devnet.', 'warn'); return false; }
  if (stockLeft() < p.glass) { cx().toast('This week\'s stock is short. The Market fills it again on Monday.', 'warn'); return false; }
  buying = true;
  try {
    const sig = await payOnDevnet(S.wallet, p.sol);
    S.glass = (S.glass ?? 0) + p.glass; S.glassBought = (S.glassBought ?? 0) + p.glass; season().bought += p.glass;
    (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${p.glass} Minisol for ${p.sol} devnet SOL.`, sig });
    cx().save(); sfx('coin'); track('premium_bought', { pack: p.id, chain: 'devnet' });
    cx().toast(`+${p.glass} Minisol`, 'epic', { news: false }); cx().render();
    return true;
  } catch (err) {
    cx().toast((err as Error).message?.slice(0, 140) || 'The payment was not signed.', 'warn');
    return false;
  } finally { buying = false; }
}

// ---------- top bar ----------
export const glassPill = () => `<button class="chip rg-chip" data-glass aria-label="${glassBalance()} Minisol. Get more">${glassIcon(18)}<b>${fmtN(glassBalance())}</b></button>`;

// ---------- the Minisol sheet ----------
export function premiumSheet(done?: () => void) {
  const body = () => {
    const S = cx().S(), last = (S.trades ?? []).find(t => t.text.includes('Minisol') && t.sig);
    return `<div class="ec-body">
      <p class="rg-bal">${glassIcon(30)}<b>${fmtN(glassBalance())}</b></p>
      <p class="ec-line">Minisol speeds up your base. Win it in the season and on floors, or buy a little each week.</p>
      <h3 class="mn-h">What it does</h3><ul class="mn-ways"><li><b>Buildings</b><span>Finishes an upgrade now</span></li><li><b>Heroes</b><span>Trains them past the Hall's level limit</span></li><li><b>Gear</b><span>Pays for the last levels, and for a sure Legendary piece</span></li><li><b>The Pyre</b><span>Burns a Mythic or a Legendary, and lights the fifth flame</span></li></ul>
      ${exOpen() ? '<button class="btn big" data-gold>Trade gold for Minisol</button>' : ''}
      <h3 class="mn-h">Where to win it</h3><ul class="mn-ways">
        <li><b>Guild season</b><span>${seasonOpen() ? 'Up to 120 every Monday, by your place' : `Up to 120 every Monday. Opens after floor ${SEASON_FLOOR}`}</span></li>
        <li><b>Your stars</b><span>3 a day from each star you hold</span></li><li><b>Floors</b><span>20 from the chests on each new floor, plus a bonus for clearing it</span></li><li><b>Goals and gifts</b><span>The week, the month and new base levels</span></li></ul>
      <h3 class="mn-h">Buy it</h3>
      <div class="mn-stock"><span><b>${stockLeft()}</b> of ${WEEK_STOCK} left for your base this week</span><i><em style="width:${stockLeft() / WEEK_STOCK * 100}%"></em></i></div>
      <ul class="rg-packs">${PREMIUM_PACKS.map(p => { const out = stockLeft() < p.glass; return `<li><span class="rg-pk">${glassIcon(22)}<b>${p.glass.toLocaleString('en')}</b><small>${p.name}</small></span>
        <button class="btn sm ${S.wallet && !out ? 'primary' : ''}" data-pack="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Until Monday' : S.wallet ? `${p.sol} devnet SOL` : 'Connect wallet'}</button></li>`; }).join('')}</ul>
      <p class="ec-fine">This week you won ${season().won} and bought ${season().bought}. Devnet only: free test SOL, burned on payment.</p>
      ${last ? `<a class="ec-link" href="${explorerTx(last.sig!)}" target="_blank" rel="noopener">Last purchase on the explorer</a>` : ''}
    </div>`;
  };
  const { m } = sheet('rg-sheet', PREMIUM_NAME, body());
  m.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-gold]')) { m.querySelector<HTMLElement>('[data-close]')?.click(); setTimeout(exchangeSheet, 240); } });
  const bindAll = () => m.querySelectorAll<HTMLButtonElement>('[data-pack]').forEach(b => b.onclick = async () => {
    if (!cx().S().wallet) { document.getElementById('wallet')?.click(); return; }
    m.querySelectorAll<HTMLButtonElement>('[data-pack]').forEach(x => x.disabled = true);
    b.textContent = 'Waiting for your wallet…';
    await buyPremiumPack(b.dataset.pack as PremiumPack['id']);
    done?.(); if (m.isConnected) { redraw(m, body(), `[data-pack="${b.dataset.pack}"]`); bindAll(); }
  });
  bindAll();
}
/** A Minisol price as a chip (for upgrade buttons). */
export const glassCost = (n: number) => chips({ glass: n }, { glass: glassBalance() });
