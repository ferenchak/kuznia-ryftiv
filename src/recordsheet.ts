// v53: the devnet record inside the game: the world's count, heroes from the first age, and what the record can not prove.
// Opens from the count line in the Temple (vaulthall.ts) and once from a notice, when old heroes may get a true number.
import { G } from './ctx';
import { S, save } from './state';
import { shortName, TIER, TIER_COLOR } from './data';
import { hidOf } from '../shared/places.mjs';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { claim, firstAge, guildCode, look, placeOf, refused, shownWallet, showWallet, world } from './ledger';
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
  track('record_opened', {}); let code = '', msg = '', word = '', busy = false; const sel = new Set<string>(), won: string[] = [];
  const room = () => LIMIT - (S.rec?.claimed?.n ?? 0);
  const fill = () => { let high = S.rec?.claimed?.high ?? 0; for (const h of [...able()].sort((a, b) => b.old!.t - a.old!.t || G.heroPower(b) - G.heroPower(a))) { if (sel.size >= room()) break; if (h.old!.t > 2 && high++) continue; sel.add(h.id); } };
  fill();
  const old = () => {
    const all = firstAge(), can = new Set(able().map(h => h.id)), w = world(); if (!all.length && !won.length) return '';
    return `<section class="rc53-old"><h3>Heroes from the first age</h3>
      <p>Before this record every browser counted its own ten thousand, so many guilds hold the same numbers. Your heroes keep their strength, flames and deeds. Up to five of them, one above Rare, can get a number that is theirs alone.</p>
      ${won.length ? `<p class="rc53-won">${won.join(' ')}</p>` : ''}<p class="rc53-m" role="status">${msg}</p>
      ${all.length ? `<div class="rc53-row" role="group" aria-label="Who gets a number">${all.map(h => { const ok = can.has(h.id); return `<button data-who="${h.id}" id="rc-${h.id}" aria-pressed="${sel.has(h.id)}" ${ok && !busy ? '' : 'disabled'} style="--tc:${TIER_COLOR[h.old!.t]}"><i>${faceImg(h)}</i><b>${esc(shortName(h.name))}</b><small>${TIER[h.old!.t]}</small></button>`; }).join('')}</div>` : ''}
      ${can.size ? `<button class="btn big primary" id="rc-go" ${sel.size && !busy ? '' : 'disabled'}>${busy ? 'Writing into the record' : sel.size > 1 ? `Give ${sel.size} heroes their numbers` : 'Give one hero a number'}</button><p class="rc53-s">Open until ${new Date(w!.firstAge.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, first come, first served. Nobody can prove an old draw, so the places are few and the record marks them as first age.</p>`
        : all.length ? `<p class="rc53-s">${w ? 'No more of them can get a number. They stay with you and fight as before.' : 'The record can not be reached now. They stay with you as they are.'}</p>` : ''}</section>`;
  };
  const view = () => { const w = world(), held = S.heroes.filter(h => placeOf(h)).length, wal = shownWallet();
    return `${closeBtn()}<div class="sh16-body rc53"><h2>The devnet record</h2>
    ${S.rec?.broken ? '<p class="rc53-bad" role="alert">The record no longer holds a line your game saw before. Someone changed it, or an older copy was put back. Do not trust its count until this is explained.</p>' : ''}
    ${w ? `<p class="rc53-l">One count for every player. ${num(sum(w.asleep))} sleep, ${num(sum(w.held))} ${sum(w.held) === 1 ? 'is' : 'are'} held in guilds, ${num(sum(w.ash))} ${sum(w.ash) === 1 ? 'is' : 'are'} ash.</p>${able().length || won.length ? old() : ''}
    <table><thead><tr><th scope="col">Rarity</th><th scope="col">Asleep</th><th scope="col">Held</th><th scope="col">Ash</th></tr></thead><tbody>${[4, 3, 2, 1, 0].map(t => `<tr style="--tc:${TIER_COLOR[t]}"><th scope="row">${TIER[t]}</th><td>${num(w.asleep[t])}</td><td>${num(w.held[t])}</td><td>${num(w.ash[t])}</td></tr>`).join('')}</tbody></table>`
      : '<p class="rc53-l">The record can not be reached now. Hero chests stay shut and your keys are safe. Everything else works.</p><button class="btn" id="rc-again">Try again</button>'}
    ${w && (able().length || won.length) ? '' : old()}
    <h3>Your guild</h3><p>${code ? `The record knows you as <b class="rc53-c">${code}</b>. It holds no name and nothing else about you.` : 'The record does not know you yet. Your first Hero chest gives your guild a code.'} ${held ? `${held === 1 ? 'One hero has' : `${held} heroes have`} a number there.` : ''}</p>
    ${code && held ? `<p>${wal ? `Your wallet ${esc(shortAddr(wal))} is shown next to your heroes.` : 'You can show your wallet next to your heroes, for anyone who reads the list of holders. It becomes public, and hiding it later does not wipe the old line. No reward is promised for it.'}</p><button class="btn" id="rc-w" ${busy || (!wal && !S.wallet) ? 'disabled' : ''}>${wal ? 'Hide my wallet' : S.wallet ? `Show ${esc(shortAddr(S.wallet))}` : 'Connect a wallet first'}</button>` : ''}
    <p class="rc53-m" id="rc-wm" role="status">${word}</p>
    <h3>What it proves, and what not</h3><p>Anyone can check that no number is held twice, that the count only falls, and that each draw follows from a secret fixed before the first one. It can not prove that every key was earned by playing, or that we did not use the secrets ourselves. It lives on our server, not on a chain. A launch on mainnet would open a new record.</p>
    <div class="sh16-act"><a class="btn" href="/record" target="_blank" rel="noopener">Open the whole record</a></div></div>`; };
  const s = sheet('rec', view, m => {
    const q = (id: string) => m.querySelector<HTMLButtonElement>(`#${id}`);
    m.querySelectorAll<HTMLButtonElement>('[data-who]').forEach(b => b.onclick = () => { const id = b.dataset.who!, h = firstAge().find(x => x.id === id); if (!h) return; sfx('tap');
      if (!sel.delete(id)) { if (h.old!.t > 2) for (const o of firstAge()) if (o.old!.t > 2) sel.delete(o.id); if (sel.size >= room()) { msg = `At most ${LIMIT} for one guild. Leave one out first.`; redraw(); return; } sel.add(id); } msg = ''; redraw(); });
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
    (G.toast as (m: string, k: 'epic', x: { act: { label: string; run(): void } }) => void)('The world keeps one record now. Your old heroes can get numbers of their own.', 'epic', { act: { label: 'See who', run: recordSheet } }); }, 2500);
}
