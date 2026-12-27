// v106: the first chest on the test server: one plain sheet, one signature, and the chest opens. One wallet answers for one base (gate106.mjs).
import { G } from './ctx';
import { S, save } from './state';
import { closeBtn, sheet } from './grid';
import { ask, guildCode, refused, world } from './ledger';
import { connectWallet, hasPhantom, viaApp } from './wallet';
import { track } from './analytics';
import './block106.css';

/** Asks the wallet for its word. True when the first chest may be opened now. */
export const firstWord = () => new Promise<boolean>(done => {
  let ok = false; const has = hasPhantom(), phone = viaApp();
  const { m, close } = sheet('gate106', () => `${closeBtn()}<div class="sh16-body"><h2>Your first chest</h2>
    <p class="sh16-line">On the test server one wallet opens one first chest, so that every player gets the same start.</p>
    <p class="sh16-line">The wallet signs a message. It pays nothing, and no funds move.</p><p class="g106-why" role="alert"></p>
    ${has || phone ? `<button class="btn primary big" data-sign>${has ? 'Sign with the wallet' : 'Open in the Phantom app'}</button>` : '<a class="btn primary big" href="https://phantom.app/download" target="_blank" rel="noopener">Get Phantom</a>'}
    ${phone ? '<p class="sh16-line">The app starts a new base. To go on with this one, take its code first.</p><button class="btn" data-code>Show the code of this base</button>' : ''}</div>`, () => {});
  const why = m.querySelector('.g106-why')!, b = m.querySelector<HTMLButtonElement>('[data-sign]');
  b?.addEventListener('click', async () => {
    b.disabled = true; why.textContent = '';
    try {
      const wallet = await connectWallet(); if (!wallet) { why.textContent = phone ? 'Go on in the Phantom app: the game opens there.' : 'The wallet was not connected. Nothing has changed.'; return; }
      const g = await guildCode(), id = world()?.id; if (!g || !id) { why.textContent = 'The record can not be reached. Nothing was spent, try again in a moment.'; return; }
      let sig = ''; try { sig = await (await import('./chain')).signText(`Riftforge test server\nOne first chest for base ${g}.\nWallet: ${wallet}\nRecord: ${id}\nIt moves no funds.`); } catch { why.textContent = 'The wallet did not sign. Nothing was changed.'; return; }
      const a = await ask<{ ok: true }>('first', { wallet, sig }); if (refused(a)) { why.textContent = a.error; track('gate_refused', { code: a.code }); return; }
      S.wallet = wallet; save(); ok = true; track('gate_opened'); close();
    } finally { b.disabled = false; if (b.isConnected) b.focus({ preventScroll: true }); }
  });
  m.querySelector('[data-code]')?.addEventListener('click', () => { close(); void import('./save71').then(x => x.codeSheet()); });
  const left = new MutationObserver(() => { if (m.isConnected && !m.classList.contains('closing')) return; left.disconnect(); done(ok); if (ok) G.render(); });
  left.observe(document.body, { childList: true }); left.observe(m, { attributes: true, attributeFilter: ['class'] });
});
