// v103: back after a break. What the base did in the meantime stands on one card as pictures with figures, and one button takes it all.
import './back103.css';
import { G } from './ctx';
import { S, save } from './state';

export const AWAY = 6 * 3600_000;
export interface Got { id: string; pic: string; n: number; name: string }
export interface BackDeps { /** what waits, empty things left out */ got(): Got[]; take(): void; /** something else has the screen, or the player is elsewhere */ busy(): boolean; art(): string; lead(): string }
/** How long the base was alone, in hours; 0 when it was not long, or the player has hardly begun. */
export const awayHours = (seen: number, now: number, runs: number) => runs >= 3 && seen > 0 && now - seen >= AWAY ? Math.floor((now - seen) / 3600_000) : 0;
export const awayText = (h: number) => h < 48 ? `${h} hours without you` : `${Math.floor(h / 24)} days without you`;

let due = 0;
/** Looked at when the page opens and when the phone wakes; noted while the player is here. */
export function watchBack(d: BackDeps) {
  const look = () => { if (document.hidden) return; const h = awayHours(+(S.flags.seenAt ?? 0), Date.now(), S.hold?.runs ?? 0); if (h) due = h; note(); if (due) show(0); };
  const note = () => { S.flags.seenAt = Date.now(); save(); };
  const show = (n: number) => { if (!due) return; if (d.busy()) { setTimeout(() => show(n + 1), n < 40 ? 1500 : 5000); return; } const h = due; due = 0; card(d, h); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!due) note(); } else look(); });
  setInterval(() => { if (!document.hidden) { if (Date.now() - +(S.flags.seenAt ?? 0) >= AWAY) look(); else note(); } }, 60_000);
  look();
}
function card(d: BackDeps, h: number) {
  const got = d.got(); if (!got.length) return;
  const m = G.modal(`<div class="panel bk103"><button class="iconbtn x" data-x aria-label="Close">${G.svg(G.ICON.close, 18)}</button>
    <div class="bk103-top" style="--fl:url('${d.art()}')">${d.lead()}</div><h2>Welcome back</h2><p>${awayText(h)}</p>
    <div class="haul-grid">${got.map((g, i) => `<span class="htile" style="--i:${i}">${g.pic}<small>${g.n > 0 ? `+${g.n.toLocaleString('en')} ` : ''}${g.name}</small></span>`).join('')}</div>
    <button class="btn primary big" data-focus data-take>Take all</button></div>`);
  G.bindArt(m);
  const shut = () => G.closeModal(m);
  m.querySelector('[data-x]')!.addEventListener('click', shut); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') shut(); });
  m.querySelector('[data-take]')!.addEventListener('click', () => { shut(); setTimeout(d.take, 260); }, { once: true });
}
