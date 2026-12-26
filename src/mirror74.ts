// v74: a hero's copy on Solana devnet: what it is, making it, and where to see it. Loaded with the first tap.
// The token is built in chain.ts from shared/mirror.mjs; the server (mirror.mjs) looks at it and says which copy counts.
// Design: the hero struck on a coin with its number is the one picture; plain sentences under it, one orange button. The coin is
// dull until the copy exists and lands once when it does.
import { G, type CHero } from './ctx';
import { S, save } from './state';
import { shortName, TIER, TIER_COLOR } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { ask, placeOf, refused } from './ledger';
import { COPY_COST, explorerToken, makeCopy, NoSol, REFUSED } from './chain';
import { connectWallet, shortAddr } from './wallet';
import { seatWord, type Words } from '../shared/mirror.mjs';
import { sfx } from './sound';
import { track } from './analytics';
import './mirror74.css';

interface Copy { mint: string; wallet: string; at: string }
const FAUCET = 'https://faucet.solana.com/', num = (n: number) => n.toLocaleString('en'), nap = (ms: number) => new Promise(r => setTimeout(r, ms));
/** After this long a token that never reached the chain never will: its block is too old. */
const LOST = 180_000;
/** Heroes whose copy waits for a signature right now, also when the sheet was closed and opened again. */
const signing = new Set<string>();

export function copySheet(h: CHero) {
  const p = placeOf(h); if (!p) return; const { t, n } = p, seat = `${t}-${n}`, name = shortName(h.name), all = (S.copies ??= {});
  let busy = '', msg = '', poor = false, copy: Copy | null = null, words: Words | null = null, known: 'wait' | 'yes' | 'no' = 'wait', fresh = false;
  track('copy_opened', { tier: t });
  /** What the server's list says. A token of ours it has not seen yet is never forgotten for it. */
  const learn = (c: Copy | null, seen = false) => { copy = c; if (!seen && all[seat] && !all[seat].ok) return; if (c) all[seat] = { m: c.mint, w: c.wallet, at: Date.parse(c.at), ok: 1 }; else if (all[seat]?.ok) delete all[seat]; save(); };
  const view = () => {
    const held = copy, other = held && S.wallet && S.wallet !== held.wallet, waits = !!all[seat] && !all[seat].ok;
    const note = `<p class="cp74-m" role="status">${msg}</p>`, open = G.svg('<path d="M14 5h5v5M19 5l-9 9M17 14v5H5V7h5"/>', 16);
    const act = known === 'no' ? '<button class="btn primary big" data-act="again">Try again</button>'
      : !busy && poor ? `<a class="btn primary big" href="${FAUCET}" target="_blank" rel="noopener"><span>Get free devnet SOL</span>${open}</a><button class="btn" data-act="addr">Copy my wallet address</button><button class="btn" data-act="make">I have it, go on</button>`
      : `<button class="btn ${held ? '' : 'primary big'}" data-act="${waits ? 'look' : S.wallet ? 'make' : 'wallet'}" ${busy || known === 'wait' ? 'disabled' : ''}>${busy || (known === 'wait' ? 'Looking' : waits ? 'Look for the copy again' : held ? 'Make a new copy' : S.wallet ? 'Make the copy' : 'Connect a wallet')}</button>`;
    return `${closeBtn()}<div class="sh16-body cp74" style="--tc:${TIER_COLOR[t]}"><div class="cp74-coin${held ? ' on' : ''}${fresh ? ' land' : ''}" aria-hidden="true">${faceImg(h)}<b>${num(n)}</b></div>
    ${held ? `<div class="cp74-say"><p class="cp1-free">Test network. It cost nothing.</p><h2>${esc(name)} has a public copy</h2><p class="cp74-l">The copy is ${TIER[t]} ${num(n)}. It is in the wallet ${esc(shortAddr(held.wallet))}, and anyone can look it up.</p>
      <ul><li>It cannot be sold or sent, and it has no money value.</li><li>${esc(name)} lives in the game. If the hero burns, the copy stays, and our list says it burned.</li></ul></div>
      <div class="cp74-go"><a class="btn primary big" href="${explorerToken(held.mint)}" target="_blank" rel="noopener"><span>See it on Solana Explorer</span>${open}</a>${other || waits ? `<p class="cp74-s">${waits ? 'A newer copy is on its way.' : `You use another wallet now. A new copy can be made in ${esc(shortAddr(S.wallet!))}; then only that one counts.`}</p>${note}${act}` : ''}</div>`
    : `<div class="cp74-say"><p class="cp1-free">Test network. It costs nothing.</p><h2>Make a public copy of ${esc(name)}</h2><p class="cp74-l">Your wallet gets a token with this hero's picture and number, ${TIER[t]} ${num(n)}. It goes on Solana's test network, called devnet, where anyone can look it up.</p>
      <ul><li>Nothing changes in the game: ${esc(name)} stays at your base.</li><li>It cannot be sold or sent, and it has no money value. No real money is used: the fee, about ${COPY_COST} devnet SOL, is free test money.</li>${S.wallet ? '' : '<li>A wallet is a free app that keeps tokens. This works with Phantom. You do not need it to play.</li>'}</ul></div>
      <div class="cp74-go"><p class="cp74-pub">Everyone will see your wallet's address next to this hero, for good.</p>${note}${act}${S.wallet ? `<p class="cp74-s">${poor ? 'Paste your address on that page, take the free SOL, then come back.' : `Wallet ${esc(shortAddr(S.wallet))}. If Phantom warns you or shows another network, turn on Testnet Mode in its developer settings.`}</p>` : `<a class="btn" href="https://phantom.com/download" target="_blank" rel="noopener"><span>Get Phantom</span>${open}</a>`}</div>`}</div>`;
  };
  const s = sheet('copy74', view, m => {
    const on = (k: string, f: () => void) => m.querySelector<HTMLElement>(`[data-act="${k}"]`)?.addEventListener('click', () => { sfx('tap'); f(); });
    on('wallet', () => void wallet()); on('make', () => void make()); on('look', () => void find(1)); on('again', () => void read());
    on('addr', () => void navigator.clipboard.writeText(S.wallet!).then(() => { msg = 'Your wallet address is copied.'; draw(); }, () => { msg = esc(S.wallet!); draw(); }));
  });
  const here = () => s.m.isConnected && !s.m.classList.contains('closing'), draw = () => { if (!here()) return; G.render(); if (msg) s.m.querySelector('.cp74-go')?.scrollIntoView({ block: 'nearest' }); };
  const forget = () => { delete all[seat]; learn(copy); };
  async function read() {
    known = 'wait'; msg = ''; draw();
    try { const r = await fetch(`/api/mirror/${seatWord(t, n)}`, { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); const j = await r.json() as Words & { copy: Copy | null }; words = { name: j.name, symbol: j.symbol, uri: j.uri }; learn(j.copy); known = 'yes'; }
    catch { known = 'no'; msg = 'Our list of copies can not be reached now. Try again in a moment.'; }
    if (all[seat] && !all[seat].ok && known === 'yes') await find(1); else draw();
  }
  async function wallet() {
    const a = await connectWallet(); if (a) { S.wallet = a; save(); msg = ''; } else msg = 'No wallet answered. Open the game in the Phantom app, or in a browser that has Phantom.'; draw();
  }
  /** Shows the token to the server until it has seen it on the chain. */
  async function find(tries: number) {
    const x = all[seat]; if (!x) return; busy = 'Checking the copy'; msg = ''; draw();
    for (let i = 0; i < tries; i++) {
      if (i) await nap(2500); const a = await ask<{ copy: Copy }>('set', { t, n, mint: x.m, wallet: x.w, sig: x.s }, '/api/mirror/');
      if (!refused(a)) { busy = ''; learn(a.copy, true); fresh = true; sfx('epic'); track('copy_made', { tier: t }); draw(); fresh = false; return; }
      const slow = ['not-there', 'chain', 'old', 'offline'].includes(a.code ?? ''); msg = esc(a.error);
      if (a.code === 'not-there' && Date.now() - x.at > LOST) { forget(); msg = 'The token never reached devnet. Nothing was made, you can try again.'; break; }
      if (a.code === 'old' && Date.now() - x.at > 864e5) { forget(); msg = 'Devnet no longer shows how this token was made, so it cannot count. You can make a new one.'; break; } // devnet drops old history
      if (!slow) { if (['wrong', 'taken'].includes(a.code ?? '')) forget(); break; }
    }
    busy = ''; draw();
  }
  async function make() {
    if (busy || !words || !S.wallet) return; if (signing.has(seat)) { msg = 'Your wallet still waits for an answer about this hero. Finish that first.'; draw(); return; } signing.add(seat); busy = 'Sign in your wallet'; msg = ''; poor = false; draw(); const w = S.wallet, had = all[seat]; track('copy_started', { tier: t });
    try { await makeCopy(w, words, (m, s) => { all[seat] = { m, w, s, at: Date.now() }; save(); busy = 'Writing to devnet'; draw(); }); }
    catch (e) { signing.delete(seat); busy = ''; poor = e instanceof NoSol; const sent = all[seat] !== had, why = (e as Error).message; msg = esc(why);
      // Refused by the chain: nothing is there. No answer: it may be there, so the token's address is kept and looked for.
      if (sent && why !== REFUSED) { await find(4); return; } if (sent) { if (had) all[seat] = had; else delete all[seat]; save(); } draw(); return; }
    signing.delete(seat); await find(6);
  }
  void read();
}
