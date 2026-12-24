// The small notices ("toasts"): one at a time, under the resource bar, never over a run.
// Plain words are the default. A notice can also carry a picture (a building, a story chapter), a row of gains with their
// own icons, and one button.
import { G } from './ctx';

export type Kind = 'ok' | 'warn' | 'epic';
export type Gain = { icon: string; n: number; name: string };
export type Extra = { /** a tip about the page under it: waits while any sheet is open */ home?: boolean; now?: boolean; pic?: string; wide?: boolean; gains?: Gain[]; act?: { label: string; run: () => void; still?: () => boolean } };
type Note = Extra & { msg: string; kind: Kind };

const queue: Note[] = [];
let showing = false;
/** The notice on screen: `aside` takes it down at once, news comes back afterwards. */
let now: { kind: Kind; aside: () => void } | null = null;
const RUN = '.holdrun, .co-ov, .fg-duel';

export function toast(msg: string, kind: Kind = 'ok', extra: Extra = {}) {
  if (!extra.gains && queue.some(q => q.msg === msg)) return; // the same words twice say nothing; gains are always shown
  const at = kind === 'epic' ? -1 : queue.findIndex(q => q.kind === 'epic'); // news waits, an answer to a tap does not
  queue.splice(extra.now ? 0 : at < 0 ? queue.length : at, 0, { msg, kind, ...extra });
  // An answer to a tap never waits behind news: the tap would look dead. `now` also replaces the answer before it.
  if (now && kind !== 'epic' && (now.kind === 'epic' || extra.now)) now.aside(); else if (!showing) next();
}

/** Notices wait until the run screen is gone; news and notices with a button also wait for an open sheet. */
const blocked = (q: Note) => !!document.querySelector(q.kind === 'epic' || q.act || q.home ? `${RUN}, .modal, .story-play` : `${RUN}, .modal .du`);

/** What its button is for was done another way (the haul was taken at the Raid Gate): the notice has nothing left to say. */
const stale = (q: Note) => !!q.act?.still && !q.act.still();

function next() {
  while (queue.length && stale(queue[0])) queue.shift();
  if (queue.length && blocked(queue[0])) { showing = true; setTimeout(next, 800); return; }
  const q = queue.shift(); if (!q) { showing = false; return; }
  showing = true;
  const t = document.createElement('div');
  t.className = `toast ${q.kind}${q.pic ? ' has-pic' : ''}${q.wide ? ' wide' : ''}`; t.setAttribute('role', 'status');
  if (q.pic) { const i = new Image(); i.src = q.pic; i.alt = ''; i.onerror = () => i.remove(); t.append(i); }
  const words = document.createElement('span'); words.className = 'tn-say'; words.textContent = q.msg; t.append(words);
  if (q.gains?.length) {
    const row = document.createElement('span'); row.className = 'tn-gains';
    row.innerHTML = q.gains.map(g => `<span>${g.icon}<b>+${g.n.toLocaleString('en')}</b><span class="tn-name">${g.name}</span></span>`).join('');
    G.bindArt?.(row); t.append(row);
  }
  let gone = false;
  const end = (wait = 450) => { if (gone) return; gone = true; now = null; clearInterval(watch); t.classList.add('out'); setTimeout(() => { t.remove(); next(); }, wait); };
  now = { kind: q.kind, aside: () => { if (gone) return; gone = true; now = null; clearInterval(watch); t.remove(); if (q.kind === 'epic') { const at = queue.findIndex(n => n.kind === 'epic'); queue.splice(at < 0 ? queue.length : at, 0, q); } next(); } };
  // A sheet or a run opened while it was showing: it steps aside and comes back afterwards.
  const watch = setInterval(() => { if (!gone && stale(q)) { end(0); return; } if (!gone && blocked(q)) { gone = true; now = null; clearInterval(watch); t.remove(); if (q.kind === 'epic' || q.act || q.home) queue.unshift(q); next(); } }, 200);
  if (q.act) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = q.act.label;
    // The button goes away with the notice, so what opens next must return the focus to the page itself.
    b.onclick = () => { if (gone || blocked(q)) return; end(0); document.querySelector<HTMLElement>('.dock .on, .dock button')?.focus({ preventScroll: true }); q.act!.run(); };
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tn-x'; x.setAttribute('aria-label', 'Close'); x.innerHTML = G.svg(G.ICON.close, 16); x.onclick = () => end(0);
    t.append(b, x);
  }
  if (q.act) t.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('button')) t.querySelector<HTMLButtonElement>('.btn')!.click(); });
  else t.style.pointerEvents = 'none'; // only words: what is under it still takes the tap
  document.body.appendChild(t);
  // One with a button stays long enough to reach it, and does not leave while it is under the pointer or focused.
  const life = q.act ? 6000 : queue.length ? 2200 : 3400;
  const leave = () => { if (gone) return; if (q.act && t.matches(':hover, :focus-within')) setTimeout(leave, 1500); else end(); };
  setTimeout(leave, life);
}
