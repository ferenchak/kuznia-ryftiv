// v103: before the wallet itself opens, one plain card: the game needs no wallet, what one is for, and that no real money is asked for.
import './wallet103.css';
import { G } from './ctx';
import { hasPhantom, viaApp } from './wallet';

const tick = '<path d="M5 12.500l4.500 4.500L19 7.500"/>', lock = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>';
export function walletSheet(connect: () => Promise<boolean>) {
  const row = (ic: string, b: string, t: string) => `<li>${G.svg(ic, 22)}<span><b>${b}</b>${t}</span></li>`, phone = viaApp(), has = hasPhantom();
  const m = G.modal(`<div class="panel wl103"><button class="iconbtn x" data-x aria-label="Close">${G.svg(G.ICON.close, 18)}</button><h2>A wallet is your choice</h2>
    <ul>${row(tick, 'The whole game works without it', 'Your base, heroes and progress are yours either way.')}${row(G.ICON.wallet, 'With it, a hero gets a public copy', 'It stands on Solana’s test network under your address. Anyone can look it up.')}${row(lock, 'No real money', 'This is a test network with free test coins. The game sees only your address, and you confirm every step in the wallet yourself.')}</ul>
    <p class="wl103-why" role="alert"></p>
    ${has || phone ? `<button class="btn primary big" data-go>${has ? 'Connect Phantom' : 'Open in the Phantom app'}</button><button class="btn ghost" data-x>Play without a wallet</button>`
      : '<button class="btn primary big" data-x data-focus>Play without a wallet</button><a class="btn ghost" href="https://phantom.app/download" target="_blank" rel="noopener">Get Phantom</a>'}</div>`);
  const shut = () => G.closeModal(m);
  m.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', shut)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') shut(); });
  m.querySelector<HTMLButtonElement>('[data-go]')?.addEventListener('click', async e => {
    const b = e.currentTarget as HTMLButtonElement; b.disabled = true; const ok = await connect(); if (ok) { shut(); return; }
    b.disabled = false; m.querySelector('.wl103-why')!.textContent = phone ? 'Go on in the Phantom app: the game opens there.' : 'The wallet was not connected. Nothing has changed.';
  });
}
