// v16 Minisol: the premium currency. Bought with a signed devnet SOL payment (same flow as a key),
// or given as gifts. It is bound to the player: it cannot be sold, listed, traded, or turned into SOL or gold.
// It is spent only on upgrades: finishing a building now, energy refills, hero steps past the Hall's cap, gear upgrades.
import { cx, sheet, redraw, glassIcon, fmtN, chips } from './econ';
import { payOnDevnet, explorerTx } from './chain';
import { sfx } from './sound';
import { track } from './analytics';

export const PREMIUM_NAME = 'Minisol';
export interface PremiumPack { id: 'pouch' | 'cluster' | 'geode'; name: string; glass: number; sol: number }
/** Devnet prices. Devnet SOL is free test money and goes to the incinerator. */
export const PREMIUM_PACKS: PremiumPack[] = [
  { id: 'pouch', name: 'Pouch', glass: 60, sol: 0.01 },
  { id: 'cluster', name: 'Jar', glass: 300, sol: 0.04 },
  { id: 'geode', name: 'Lantern', glass: 1000, sol: 0.1 },
];
export const glassBalance = () => cx().S().glass ?? 0;
/** Gifts and milestones. */
export function grantGlass(n: number, why: string) { if (n <= 0) return; const S = cx().S(); S.glass = (S.glass ?? 0) + n; track('premium_granted', { amount: n, why }); }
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
  buying = true;
  try {
    const sig = await payOnDevnet(S.wallet, p.sol);
    S.glass = (S.glass ?? 0) + p.glass; S.glassBought = (S.glassBought ?? 0) + p.glass;
    (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${p.glass} Minisol for ${p.sol} devnet SOL.`, sig });
    cx().save(); sfx('coin'); track('premium_bought', { pack: p.id, chain: 'devnet' });
    cx().toast(`+${p.glass} Minisol`, 'epic'); cx().render();
    return true;
  } catch (err) {
    cx().toast((err as Error).message?.slice(0, 140) || 'The payment was not signed.', 'warn');
    return false;
  } finally { buying = false; }
}

// ---------- top bar ----------
export const glassPill = () => `<button class="chip rg-chip" data-glass aria-label="${glassBalance()} Minisol. Get more">${glassIcon(18)}<b>${fmtN(glassBalance())}</b></button>`;

// ---------- the Minisol sheet ----------
export function premiumSheet() {
  const body = () => {
    const S = cx().S(), last = (S.trades ?? []).find(t => t.text.includes('Minisol') && t.sig);
    return `<div class="ec-body">
      <p class="rg-bal">${glassIcon(30)}<b>${fmtN(glassBalance())}</b></p>
      <p class="rg-lore">Beads of the Crack's first light, cooled to violet glass. Each burns like a little sun.</p>
      <p class="ec-line">Hurry builds, refill energy, train past the Hall, upgrade gear. Bound to you.</p>
      <ul class="rg-packs">${PREMIUM_PACKS.map(p => `<li><span class="rg-pk">${glassIcon(22)}<b>${p.glass.toLocaleString('en')}</b><small>${p.name}</small></span>
        <button class="btn sm ${S.wallet ? 'primary' : ''}" data-pack="${p.id}">${S.wallet ? `${p.sol} devnet SOL` : 'Connect wallet'}</button></li>`).join('')}</ul>
      <p class="ec-fine">Devnet only: free test SOL, burned on payment. Also from gifts: daily gift, level-ups, floor clears.</p>
      ${last ? `<a class="ec-link" href="${explorerTx(last.sig!)}" target="_blank" rel="noopener">Last purchase on the explorer</a>` : ''}
    </div>`;
  };
  const { m } = sheet('rg-sheet', PREMIUM_NAME, body());
  const bindAll = () => m.querySelectorAll<HTMLButtonElement>('[data-pack]').forEach(b => b.onclick = async () => {
    if (!cx().S().wallet) { document.getElementById('wallet')?.click(); return; }
    m.querySelectorAll<HTMLButtonElement>('[data-pack]').forEach(x => x.disabled = true);
    b.textContent = 'Waiting for your wallet…';
    await buyPremiumPack(b.dataset.pack as PremiumPack['id']);
    if (m.isConnected) { redraw(m, body(), `[data-pack="${b.dataset.pack}"]`); bindAll(); }
  });
  bindAll();
}
/** A Minisol price as a chip (for upgrade buttons). */
export const glassCost = (n: number) => chips({ glass: n }, { glass: glassBalance() });
