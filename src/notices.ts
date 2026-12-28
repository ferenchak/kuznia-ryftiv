// The small notices ("toasts"): one at a time, where the page has room for them, never over a run.
// Plain words are the default. A notice can also carry a picture (a building, a story chapter), a row of gains with their
// own icons, and one button.
import { G } from './ctx';

export type Kind = 'ok' | 'warn' | 'epic';
export type Gain = { icon: string; n: number; name: string };
export type Extra = { /** false: the late answer to something the player did (a payment), so it shows at once wherever they are */ news?: boolean; /** a tip about the page under it: waits while any sheet is open */ home?: boolean; now?: boolean; pic?: string; wide?: boolean; gains?: Gain[]; act?: { label: string; run: () => void; still?: () => boolean } };
type Note = Extra & { msg: string; kind: Kind };

const queue: Note[] = [];
let showing = false, wait = 0;
/** The notice on screen: `aside` takes it down at once, news comes back afterwards. */
let now: { kind: Kind; aside: () => void } | null = null;
const RUN = '.holdrun, .co-ov, .fg-duel';
/** The last tap: a gold notice that comes right after one is its answer, any other is news. */
let tapped = -1e9; for (const e of ['pointerup', 'keydown', 'click']) addEventListener(e, () => { tapped = performance.now(); }, true);

export function toast(msg: string, kind: Kind = 'ok', extra: Extra = {}) {
  if (!extra.gains && queue.some(q => q.msg === msg)) return; // the same words twice say nothing; gains are always shown
  const at = kind === 'epic' ? -1 : queue.findIndex(q => q.kind === 'epic'); // news waits, an answer to a tap does not
  queue.splice(extra.now ? 0 : at < 0 ? queue.length : at, 0, { msg, kind, news: kind === 'epic' && (!!extra.act || performance.now() - tapped > 900), ...extra });
  const old = queue.filter(q => q.news && !q.act); if (old.length > 3) queue.splice(queue.indexOf(old[0]), 1); // a long evening of runs must not end in a minute of old news
  // An answer to a tap never waits behind news: the tap would look dead. `now` also replaces the answer before it.
  if (now && kind !== 'epic' && (now.kind === 'epic' || extra.now)) now.aside();
  else if (!showing || (!now && wait && kind !== 'epic')) { clearTimeout(wait); wait = 0; next(); } // an answer does not wait out the breath between two pieces of news
}

/** Notices wait until the run screen is gone; news and notices with a button also wait for an open sheet. v84, v85: news is read in the Town only, so it never lies over the page of something else; the answer to a tap shows where the tap was. */
const blocked = (q: Note) => !!document.querySelector(q.kind === 'epic' || q.act || q.home ? `${RUN}, .modal, .story-play, body > .title` : `${RUN}, .modal .du`) || (!!q.news && !document.querySelector('main.v-home'));

/** What its button is for was done another way (the haul was taken at the Raid Gate): the notice has nothing left to say. */
const stale = (q: Note) => !!q.act?.still && !q.act.still();

/** v129: the names of the buildings that a notice would cut in half stay hidden while it is there. */
function shade(t?: HTMLElement) {
  const box = t?.getBoundingClientRect();
  document.querySelectorAll<HTMLElement>('main.v-home .plaque').forEach(e => { const r = e.getBoundingClientRect(); e.classList.toggle('under-note', !!box && r.width > 0 && r.top < box.bottom + 4 && r.bottom > box.top - 4 && r.left < box.right && r.right > box.left); });
}

/** On a phone every screen is full: the notice takes the strip between the resource bar and the dock with the fewest
 *  buttons under it, and leaves the main button of the page alone whatever happens. Between equal strips, the lowest. */
function place(t: HTMLElement) {
  if (!matchMedia('(max-width: 700px), (max-height: 500px)').matches || document.querySelector('body > .title')) return;
  if (!document.querySelector('.modal') && t.querySelector('.btn') && document.querySelector('main.v-home')) { // one with a button stays longer: it stands under the resources and the round buttons, over the map
    const box = t.getBoundingClientRect(); let y = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? 60;
    for (const b of document.querySelectorAll('main.v-home .qb')) { const r = b.getBoundingClientRect(); if (r.width && r.top < innerHeight / 3 && r.right > box.left && r.left < box.right) y = Math.max(y, r.bottom); }
    t.style.setProperty('top', `${Math.round(y + 6)}px`, 'important'); t.style.setProperty('bottom', 'auto', 'important'); shade(t); return;
  }
  if (!document.querySelector('.modal')) { t.style.setProperty('top', 'calc(var(--safe-t) + 5px)', 'important'); t.style.setProperty('bottom', 'auto', 'important'); return; } // it lies over the top bar for its few seconds, so no button or title of the page is covered
  const h = t.offsetHeight, box = t.getBoundingClientRect(), W = innerWidth, top = (document.querySelector('.hud')?.getBoundingClientRect().bottom ?? 60) + 4, dock = document.querySelector('.dock')?.getBoundingClientRect(), end = (dock && dock.width > dock.height ? dock.top : innerHeight) - 12, STEP = 6;
  if (end - top < h) return;
  const taps = t.style.pointerEvents; t.style.pointerEvents = 'none'; // so that it does not find itself
  const cost: number[] = [];
  for (let y = top; y <= end; y += STEP) {
    const under = new Map<Element, number>(); let c = 0;
    for (let i = 0; i < 9; i++) {
      const el = document.elementFromPoint(Math.min(W - 2, box.left + 6 + (box.width - 12) * i / 8), y), b = el?.closest('button, a, input, select, [role="button"], [tabindex="0"]');
      if (b) { if (b.getBoundingClientRect().height < innerHeight * .4) under.set(b, 1); } else if (el?.closest('h1, h2, h3, p, b, small')) c += .15;
    }
    for (const b of under.keys()) c += b.matches('.primary, .big') ? 12 : 2;
    cost.push(c);
  }
  t.style.pointerEvents = taps;
  const n = Math.ceil(h / STEP); let best = Infinity, at = -1;
  for (let i = 0; i + n < cost.length; i++) { let c = 0; for (let j = 0; j <= n; j++) c += cost[i + j]; if (c <= best) { best = c; at = i; } }
  if (at < 0) return;
  t.style.setProperty('top', `${Math.round(top + at * STEP)}px`, 'important'); t.style.setProperty('bottom', 'auto', 'important');
}
/** News that came in together is read one at a time, with a breath between two. */
let newsAt = 0; const BREATH = 2500;

function next() {
  while (queue.length && stale(queue[0])) queue.shift();
  if (queue.length > 1 && queue[0].news && blocked(queue[0])) { const i = queue.findIndex(q => !blocked(q)); if (i > 0) queue.unshift(...queue.splice(i, 1)); } // what waits for the Town holds nobody up
  if (queue.length && (blocked(queue[0]) || (queue[0].kind === 'epic' && !queue[0].act && Date.now() - newsAt < BREATH))) { showing = true; wait = window.setTimeout(next, 800); return; }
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
  const end = (wait = 450) => { if (gone) return; gone = true; now = null; if (q.kind === 'epic') newsAt = Date.now(); clearInterval(watch); t.classList.add('out'); setTimeout(() => { t.remove(); shade(); next(); }, wait); };
  now = { kind: q.kind, aside: () => { if (gone) return; gone = true; now = null; clearInterval(watch); t.remove(); shade(); if (q.kind === 'epic') { const at = queue.findIndex(n => n.kind === 'epic'); queue.splice(at < 0 ? queue.length : at, 0, q); } next(); } };
  // A sheet or a run opened while it was showing: it steps aside and comes back afterwards.
  const page = () => document.querySelector('main')?.className ?? ''; let on = page();
  const watch = setInterval(() => { if (page() !== on) { on = page(); place(t); setTimeout(() => { if (!gone) place(t); }, 300); /* the new page has settled */ } if (!gone && stale(q)) { end(0); return; } if (!gone && blocked(q)) { gone = true; now = null; clearInterval(watch); t.remove(); shade(); if (q.kind === 'epic' || q.act || q.home) queue.unshift(q); next(); } }, 200);
  if (q.act) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = q.act.label;
    // The button goes away with the notice, so what opens next must return the focus to the page itself.
    b.onclick = () => { if (gone || blocked(q)) return; end(0); document.querySelector<HTMLElement>('.dock .on, .dock button')?.focus({ preventScroll: true }); q.act!.run(); };
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tn-x'; x.setAttribute('aria-label', 'Close'); x.innerHTML = G.svg(G.ICON.close, 16); x.onclick = () => end(0);
    t.append(b, x);
  }
  if (q.act) t.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('button')) t.querySelector<HTMLButtonElement>('.btn')!.click(); });
  else t.style.pointerEvents = 'none'; // only words: what is under it still takes the tap
  document.body.appendChild(t); place(t); for (const ms of [250, 700]) setTimeout(() => { if (!gone) place(t); }, ms); // a sheet that is still closing hides the buttons of the page
  // One with a button stays long enough to reach it, and does not leave while it is under the pointer or focused.
  const life = q.act ? 6000 : queue.length || q.msg.length < 40 ? 2200 : 3400;
  const leave = () => { if (gone) return; if (q.act && t.matches(':hover, :focus-within')) setTimeout(leave, 1500); else end(); };
  setTimeout(leave, life);
}
