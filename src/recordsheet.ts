// v53: the devnet record inside the game: the world's count, heroes from the first age, and what the record can not prove.
// Opens from the count line in the Temple (vaulthall.ts) and once from a notice, when old heroes may get a true number.
import { G } from './ctx';
import { S, save, type Hero } from './state';
import { shortName, TIER, TIER_COLOR } from './data';
import { hidOf } from '../shared/places.mjs';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { claim, firstAge, guildCode, look, placeOf, proofUrl, refused, shownWallet, showWallet, world } from './ledger';
import { sealSVG } from './seal';
import { shortAddr } from './wallet';
import { sfx } from './sound';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en'), sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
/** The one line of truth for the Temple. A dash when it is not known. */
export const countLine = () => { const w = world(); return w ? `${num(sum(w.asleep))} of 10,000 still asleep` : 'The count of 10,000 can not be read now'; };
const LIMIT = 5;
const able = () => { const w = world(), c = S.rec?.claimed ?? { n: 0, high: 0 }; return w?.firstAge.open ? firstAge().filter(h => h.old && (h.old.t === 4) === isL(h.hid) && c.n < LIMIT && (h.old.t < 3 || !c.high) && w.firstAge.taken[h.old.t] < w.firstAge.of[h.old.t]) : []; };
const LEG = new Set(Array.from({ length: 30 }, (_, i) => hidOf(4, i + 1))), isL = (hid?: string) => LEG.has(hid);

export function recordSheet() {
  track('record_opened', {}); let code = '', msg = '', word = '', busy = false; const sel = new Set<string>(), open = new Set<string>(), won: string[] = [];
  const room = () => LIMIT - (S.rec?.claimed?.n ?? 0);
  const fill = () => { let high = S.rec?.claimed?.high ?? 0; for (const h of [...able()].sort((a, b) => b.old!.t - a.old!.t || G.heroPower(b) - G.heroPower(a))) { if (sel.size >= room()) break; if (h.old!.t > 2 && high++) continue; sel.add(h.id); } };
  fill();
  /** Why a hero gets no number, in one sentence; '' when it can. */
  const whyNot = (h: Hero) => { const w = world(), c = S.rec?.claimed ?? { n: 0, high: 0 }, t = h.old!.t, name = esc(shortName(h.name)); if (!w || able().includes(h)) return '';
    return !w.firstAge.open ? 'The thirty days for old heroes are over.' : (t === 4) !== isL(h.hid) ? `${name} stays without a number: only the seven Legends are born Legendary.` : c.n >= LIMIT ? 'You have given out your five numbers.' : t > 2 && c.high ? 'Your one place above Rare is taken.' : `All places for old ${TIER[t]} heroes are taken.`; };
  const old = () => {
    const all = firstAge(), can = new Set(able().map(h => h.id)), w = world(); if (!all.length && !won.length) return '';
    return `<section class="rc53-old"><h3>${can.size ? 'Your old heroes need new numbers' : 'Your old heroes'}</h3>
      ${can.size ? `<p>Before this list, every browser counted alone, so another player may hold the same number as you. Give your heroes numbers that only you hold. Nothing else about them changes.</p>` : ''}
      ${won.length ? `<p class="rc53-won">${won.join(' ')}</p>` : ''}<p class="rc53-m" role="status">${msg}</p>
      ${all.length ? `<div class="rc53-row" role="group" aria-label="Who gets a number">${all.map(h => { const ok = can.has(h.id); return `<button data-who="${h.id}" id="rc-${h.id}" aria-pressed="${sel.has(h.id)}" ${ok && !busy ? '' : 'disabled'} style="--tc:${TIER_COLOR[h.old!.t]}"><i>${faceImg(h)}</i><b>${esc(shortName(h.name))}</b><small>${TIER[h.old!.t]}</small></button>`; }).join('')}</div>` : ''}
      ${can.size ? `<button class="btn big primary" id="rc-go" ${sel.size && !busy ? '' : 'disabled'}>${busy ? 'Writing the numbers' : !sel.size ? 'Choose a hero' : sel.size > 1 ? `Give ${sel.size} heroes new numbers` : 'Give one hero a new number'}</button><p class="rc53-s">Up to ${LIMIT} heroes a base, one of them Mythic or Legendary. Open until ${new Date(w!.firstAge.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, while places last.</p>` : ''}
      ${w ? [...new Set(all.map(whyNot).filter(Boolean))].map(x => `<p class="rc53-s">${x}</p>`).join('') : ''}${all.length > can.size ? '<p class="rc53-s">A hero without a number stays with you and fights as before.</p>' : ''}</section>`;
  };
  const view = () => { const w = world(), held = S.heroes.filter(h => placeOf(h)), wal = shownWallet(), n = w ? [w.asleep, w.held, w.ash].map(sum) : [];
    return `${closeBtn()}<div class="sh16-body rc53"><h2>One list for the whole world</h2>
    ${S.rec?.broken ? '<p class="rc53-bad" role="alert">The list no longer holds a line your game saw before. Someone changed it, or an older copy was put back. Do not trust its count until this is explained.</p>' : ''}
    <p class="rc53-l">There are 10,000 heroes and never more. When you take one in, nobody else can have that number. When one burns, the number is gone for good.</p>
    ${w ? `<div class="rc53-bar" role="img" aria-label="${num(n[0])} asleep, ${num(n[1])} held by players, ${num(n[2])} burned"><i style="flex:${n[0]}"></i><i style="flex:${n[1]}"></i><i style="flex:${n[2]}"></i></div><ul class="rc53-k" aria-hidden="true"><li><b>${num(n[0])}</b>asleep in chests</li><li><b>${num(n[1])}</b>held by players</li><li><b>${num(n[2])}</b>burned</li></ul>`
      : '<p class="rc53-l">The list can not be reached now. Hero chests stay shut and your keys are safe. Everything else works.</p><button class="btn" id="rc-again">Try again</button>'}
    ${old()}
    ${held.length ? `<h3>Numbers only you hold</h3><p>Tap one to see how it was drawn.</p><ul class="rc53-mine">${held.sort((a, b) => b.born!.t - a.born!.t || a.born!.n - b.born!.n).slice(0, 12).map(h => `<li><a href="${proofUrl(h.born!.t, h.born!.n)}" target="_blank" rel="noopener" style="--tc:${TIER_COLOR[h.born!.t]}">${sealSVG(h.born!.t, h.born!.n, 34)}<span><b>${esc(shortName(h.name))}</b><small>${TIER[h.born!.t]} ${num(h.born!.n)}</small></span></a></li>`).join('')}</ul>${held.length > 12 ? `<p class="rc53-s">And ${held.length - 12} more at your base.</p>` : ''}` : ''}
    <details id="rc-d1"><summary>Can I trust this list?</summary><p>You do not have to take our word for its count. Anyone can download the list and check that no number is held twice, that burned ones never come back, and that every Hero chest was decided by a secret fixed before the first one was opened.</p><p>Some things it can not prove: that every key was earned by playing, or that we did not use the secrets for ourselves. It lives on our server, not on a chain. A hero with a number can have a copy on Solana devnet, made from its Story page, but this list decides which copy counts. This is the devnet record, a prototype on a test network; a launch on mainnet would open a new one.</p><a class="btn" href="/record" target="_blank" rel="noopener">See and check the whole list</a></details>
    ${w ? `<details id="rc-d2"><summary>How many of each rarity are left?</summary><table><thead><tr><th scope="col">Rarity</th><th scope="col">Asleep</th><th scope="col">Held</th><th scope="col">Burned</th></tr></thead><tbody>${[4, 3, 2, 1, 0].map(t => `<tr style="--tc:${TIER_COLOR[t]}"><th scope="row">${TIER[t]}</th><td>${num(w.asleep[t])}</td><td>${num(w.held[t])}</td><td>${num(w.ash[t])}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <details id="rc-d3"><summary>What does the list know about me?</summary><p>${code ? `Only a code, <b class="rc53-c">${code}</b>, and the numbers your base holds. No name, nothing else.` : 'Nothing yet. Your first Hero chest gives your base a code, and that is all it will know.'} The key to your heroes is in your save: keep a copy from the Base page, and show it to nobody.</p>
    ${code && held.length ? `<p>${wal ? `Your wallet ${esc(shortAddr(wal))} is shown next to your heroes.` : 'If you like, you can show your wallet next to your heroes. It becomes public, and hiding it later does not wipe the old line. No reward is promised for it.'}</p><button class="btn" id="rc-w" ${busy || (!wal && !S.wallet) ? 'disabled' : ''}>${wal ? 'Hide my wallet' : S.wallet ? `Show ${esc(shortAddr(S.wallet))}` : 'Connect a wallet first'}</button>` : ''}<p class="rc53-m" id="rc-wm" role="status">${word}</p></details></div>`; };
  const s = sheet('rec', view, m => {
    m.querySelectorAll('details').forEach(d => { d.open = open.has(d.id); d.ontoggle = () => { if (d.open) open.add(d.id); else open.delete(d.id); }; });
    const q = (id: string) => m.querySelector<HTMLButtonElement>(`#${id}`);
    m.querySelectorAll<HTMLButtonElement>('[data-who]').forEach(b => b.onclick = () => { const id = b.dataset.who!, h = firstAge().find(x => x.id === id); if (!h) return; sfx('tap');
      if (!sel.delete(id)) { if (h.old!.t > 2) for (const o of firstAge()) if (o.old!.t > 2) sel.delete(o.id); if (sel.size >= room()) { msg = `At most ${LIMIT} for one base. Leave one out first.`; redraw(); return; } sel.add(id); } msg = ''; redraw(); });
    q('rc-go')?.addEventListener('click', () => void give()); q('rc-again')?.addEventListener('click', () => void look().then(redraw));
    q('rc-w')?.addEventListener('click', async () => { busy = true; word = ''; redraw(); const e = await showWallet(!shownWallet()); busy = false; word = e ? esc(e.error) : shownWallet() ? 'Shown. Lists made before today do not have it.' : 'Hidden from now on.'; redraw(); });
  });
  const redraw = () => { if (s.m.isConnected && !s.m.classList.contains('closing')) G.render(); };
  async function give() {
    busy = true; msg = ''; redraw();
    for (const id of [...sel]) { const h = S.heroes.find(x => x.id === id); if (!h) continue; const p = await claim(h); if (refused(p)) { msg = esc(p.error); if (['offline', 'slow', 'ip-day', 'over'].includes(p.code ?? '')) break; } else won.push(`<b>${esc(shortName(h.name))}</b> is ${TIER[p.t]} ${num(p.n)} now.`); sel.delete(id); }
    code = await guildCode(); busy = false; if (won.length) { sfx('epic'); track('first_age_claimed', { n: won.length }); } await look(); redraw();
  }
  addEventListener('rf-ledger', function f() { if (!s.m.isConnected) { removeEventListener('rf-ledger', f); return; } if (!sel.size && !won.length) fill(); redraw(); });
  void guildCode().then(c => { code = c; redraw(); });
}
/** One notice, once, when the player is free and has old heroes who may get a number. */
export function offerFirstAge(busy: () => boolean) {
  const t = setInterval(() => { if (S.flags.firstAge) { clearInterval(t); return; } if (busy() || !S.intro || !able().length) return; clearInterval(t); S.flags.firstAge = true; save();
    (G.toast as (m: string, k: 'epic', x: { act: { label: string; run(): void } }) => void)('Your old heroes can get numbers nobody else holds.', 'epic', { act: { label: 'See who', run: recordSheet } }); }, 2500);
}
