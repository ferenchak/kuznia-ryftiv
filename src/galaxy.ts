// v50: the star map, in place of Neighbours. Two scales of one sky: the galaxy with its six stars, and a star with its five worlds.
// A tap flies there. The bottom card is where the map says what it is for: which star the guilds fight over this week, what the
// chosen world asks, and the one button that acts on it. Rules of the season live in season.ts, worlds in worlds.ts.
import { G } from './ctx';
import { cx, chips, glassIcon, fmtN, fmtLeft, svg, CLOSE, sheet } from './econ';
import { SHARE_AT } from './guild66';
import { SYSTEMS, WORLDS, LAST_WORLD, PER_SYSTEM, systemIx, worldArt, worldShard, type StarSystem } from './worlds';
import { needPower } from './rooms';
import { legacy } from './centre67';
import { legacySheet } from './centrehall67';
import { season, seasonOpen, seasonStar, standings, myRank, bannersOn, holds, tributeReady, takeTribute, tribute, takeResult, seasonResult, weekEnds, prizeOf, paidFor, type SeasonResult, sundayFight, FULL_AT, ALONE, rivalsUp, toBanner, PRIZES, TAKE, LIGHT, SEASON_FLOOR } from './season';
import { sfx } from './sound';
import { rivalByGuild, rivalSheet } from './rivals';
import type { RivalId } from './tale';
import { track } from './analytics';
import { esc } from './grid';
import { bossOf, PAYS } from './clan60';
import { paySteps } from './clanhall60';
import { prizeHTML, type Prize102 } from './clan102';
import { owed102, takeOwed, type Owed } from './post102';
import { weekWaits } from './week102';
import './v50.css';

export interface GalaxyDeps { /** the deepest world open now */ open(): number; best(d: number): number; rooms: number; /** why a world is shut */ lock(d: number): string; enter(d: number): void; power(): number; /** the Keep's level */ level(): number; keep(): void }
let D: GalaxyDeps;
export const setGalaxy = (d: GalaxyDeps) => { D = d; };

const V = 1, star = (s: StarSystem) => `/img/v50/${s.id}-star.webp?v=${V}`, shard = worldShard;
const CROWN = '<path d="M5 3v18M5 4h13l-3.5 4.5L18 13H5"/>', LOCK = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', BACK = '<path d="M15 5l-7 7 7 7"/>', TICK = '<path d="M5 13l5 5 9-11"/>';
const reach = (i: number) => i <= systemIx(D.open());
const nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => matchMedia('(min-width: 900px) and (orientation: landscape), (max-height: 500px) and (orientation: landscape)').matches;
const timeLeft = () => { const ms = weekEnds() - Date.now(); return ms > 172800_000 ? `${Math.floor(ms / 86400_000)} days` : fmtLeft(ms); };
const first = (d: number) => (d - 1) * PER_SYSTEM + 1;

/** What a star is to this guild now, in a few words under its name. */
function standingOf(s: StarSystem, i: number) {
  if (!reach(i)) return D.level() < s.keep ? `Needs Keep ${s.keep}` : `After ${SYSTEMS[i - 1].name}`;
  if (holds(s.id)) return 'Yours';
  if (seasonOpen() && seasonStar().id === s.id) return 'Fought over now';
  const n = s.worlds.filter((_, k) => D.best(first(i + 1) + k) >= D.rooms).length; return n === PER_SYSTEM ? 'All cleared' : `${n} of ${PER_SYSTEM} cleared`;
}
function galaxyHTML() {
  const pts = SYSTEMS.map(s => s.at), far = systemIx(D.open());
  const line = (tall: boolean, a: number, b: number) => pts.slice(a, b + 1).map(([x, y]) => (tall ? `${x},${y}` : `${y},${100 - x}`)).join(' ');
  const ways = (tall: boolean) => `<svg class="gx-way ${tall ? 'tall' : 'wide'}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline class="far" points="${line(tall, far, 5)}"/><polyline points="${line(tall, 0, far)}"/></svg>`;
  return `<div class="gx-sky">${ways(true)}${ways(false)}${SYSTEMS.map((s, i) => { const [x, y] = s.at, fight = seasonOpen() && seasonStar().id === s.id;
    return `<button class="gx-star ${reach(i) ? '' : i === far + 1 ? 'far' : 'far later'} ${holds(s.id) ? 'held' : ''} ${fight ? 'fight' : ''}" data-sys="${i}" style="--x:${x}%;--y:${y}%;--xw:${y}%;--yw:${100 - x}%;--sun:${s.light}" aria-label="${esc(s.name)}. ${standingOf(s, i)}. Fly there">
      <img src="${star(s)}" alt="" draggable="false" decoding="async"><span class="gx-n"><b>${esc(s.name)}</b><small>${holds(s.id) ? svg(CROWN, 14) : reach(i) ? '' : svg(LOCK, 13)}${standingOf(s, i)}</small></span></button>`; }).join('')}</div>`;
}
function flags(id: string) { const n = bannersOn(id); return `<span class="gx-flags" role="img" aria-label="${n} of ${TAKE} banners">${Array.from({ length: TAKE }, (_, k) => `<i class="${k < n ? 'on' : ''}">${svg(CROWN, 16)}</i>`).join('')}</span>`; }
function galaxyCard() {
  if (!seasonOpen()) return `<div class="gx-card"><h3>Six stars, and the guilds that want them</h3><p>Your chain reaches ${esc(SYSTEMS[systemIx(D.open())].name)}. Beat the guardian of floor ${SEASON_FLOOR} and your guild may raise its banner: the stars pay in Minisol.</p><div class="gx-acts"><button class="btn primary" data-gx="go">Go to floor ${D.open()}</button></div></div>`;
  const s = season(), st = seasonStar(), r = myRank(), t = tribute(), ready = tributeReady(), p = prizeOf(r);
  const n = bannersOn(st.id), lack = s.light ? toBanner() : 0;
  return `<div class="gx-card"><h3>Fight for ${esc(st.name)}</h3>
    <p>${sundayFight() ? `Your guild stands <b>${nth(r)} of 9</b> by light. On Sunday its master fights from that seat, and the winner gets <b>${prizeOf(1).glass} Minisol</b>. <span class="gx-more">${s.light >= FULL_AT ? 'You have earned your whole share.' : `You have ${s.light.toLocaleString('en')} of ${FULL_AT} light for your whole share.`}</span>` : s.light ? `You are <b>${nth(r)} of 9</b>. Finish there on Monday and win <b>${p.glass} Minisol</b>. <span class="gx-more">${lack ? `${lack.toLocaleString('en')} more light brings a banner.` : 'A banner is yours if you hold the place.'}${rivalsUp() ? ` The rivals are ${rivalsUp()}% stronger, because you hold ${season().held.length === 1 ? 'a star' : `${season().held.length} stars`}.` : ''}</span>` : 'The brightest guild wins <b>120 Minisol</b> on Monday. Every cleared room adds light.'}</p>
    <p class="gx-when"><span>${flags(st.id)}${n} of ${TAKE} banners</span><span>${timeLeft()} left</span></p>
    <div class="gx-acts"><button class="btn ${ready ? '' : 'primary'}" data-gx="rank">Standings</button>${ready ? `<button class="btn primary" data-gx="tribute">Today's pay${chips({ glass: t.glass, gold: t.gold, dust: t.dust })}</button>` : `<button class="btn" data-gx="fly">Fly to it</button>`}</div></div>`;
}
/** A star with its five shards of rock, each with the place of its fight on it. */
function systemHTML(i: number, sel: number) {
  const s = SYSTEMS[i], side = (k: number) => { const n = SYSTEMS[i + k]; return n ? `<button class="gx-next ${k < 0 ? 'l' : 'r'} ${reach(i + k) ? '' : 'far'}" data-to="${i + k}" aria-label="Fly to ${esc(n.name)}"><img src="${star(n)}" alt="" draggable="false"><span>${esc(n.name)}</span></button>` : ''; };
  return `<div class="gx-sys" style="--sun:${s.light}"><svg class="gx-orbits" aria-hidden="true">${s.worlds.map(() => '<circle/>').join('')}</svg>
    <span class="gx-sun ${s.id === 'verge' ? 'hole' : ''}" aria-hidden="true"><img src="${star(s)}" alt="" draggable="false"></span>
    ${s.worlds.map((w, k) => { const d = first(i + 1) + k, shut = d > D.open(), done = D.best(d) >= D.rooms;
      return `<button class="gx-world ${shut ? 'shut' : ''} ${done ? 'done' : ''} ${d === D.open() ? 'now' : ''}" data-w="${d}" aria-pressed="${d === sel}" aria-label="Floor ${d}, ${esc(w.name)}. ${shut ? 'Closed' : done ? 'Cleared' : `Best room ${D.best(d)} of ${D.rooms}`}"><i class="gx-ball"><img src="${shard(d)}" alt="" draggable="false" decoding="async"></i><span class="gx-n"><b>${esc(w.name)}</b><small>${shut ? svg(LOCK, 13) : done ? svg(TICK, 13) : ''}${shut ? `Power ${needPower(d)}` : done ? 'Cleared' : D.best(d) ? `Room ${D.best(d)} of ${D.rooms}` : 'New'}</small></span></button>`; }).join('')}
    ${side(-1)}${side(1)}</div>`;
}
function worldCard(d: number) {
  const w = WORLDS[d - 1], shut = d > D.open(), have = D.power(), need = needPower(d), s = SYSTEMS[systemIx(d)], keepShort = shut && !reach(systemIx(d)) && cx().bl('keep') < s.keep;
  return `<div class="gx-card world"><img class="gx-art" src="${worldArt(d)}" alt="" decoding="async"><div class="gx-ct"><h3>${esc(w.name)}</h3><span class="gx-fl">Floor ${d}</span></div>
    <p>${shut ? D.lock(d) : `${esc(w.line)} ${esc(w.boss)} waits in the last room.`}</p>
    <div class="gx-acts"><span class="gx-pw ${have >= need ? 'ok' : 'low'}">Power <b>${have}</b> of ${need}</span>${shut ? (keepShort ? '<button class="btn" data-gx="keep">Raise the Keep</button>' : `<button class="btn" data-gx="go">Go to floor ${D.open()}</button>`) : `<button class="btn primary" data-gx="enter">Go there</button>`}</div></div>`;
}

export function openGalaxy(at?: number) {
  let sys = at ? systemIx(Math.min(at, LAST_WORLD)) : -1, sel = at ?? D.open(), busy = false;
  track('galaxy_opened', { from: at ? 'rift' : 'town' });
  const m = G.modal(`<div class="gx" role="document"><header class="gx-bar"><button class="iconbtn" data-gx="up" aria-label="Back to the galaxy">${svg(BACK, 20)}</button><div class="gx-title" aria-live="polite"></div><button class="gx-purse" data-gx="minisol" aria-label="Minisol: where it comes from"></button><button class="iconbtn x" data-gx="close" aria-label="Close">${svg(CLOSE, 20)}</button></header><div class="gx-view"></div><div class="gx-foot"></div></div>`);
  m.classList.add('m16', 'm16-full', 'gx-modal');
  const root = m.querySelector<HTMLElement>('.gx')!, view = m.querySelector<HTMLElement>('.gx-view')!, foot = m.querySelector<HTMLElement>('.gx-foot')!;
  const close = () => { removeEventListener('resize', lay); G.closeModal(m); };
  const lay = () => { const sky = view.lastElementChild?.querySelector<HTMLElement>('.gx-sky'), e = view.lastElementChild?.querySelector<HTMLElement>('.gx-sys'); if (sky) placeSky(sky, view, foot); if (e && sys >= 0) place(e, SYSTEMS[sys], foot.offsetHeight); };
  addEventListener('resize', lay);
  const head = () => {
    const s = SYSTEMS[sys]; root.classList.toggle('in', sys >= 0);
    m.querySelector('.gx-title')!.innerHTML = s ? `<h2>${esc(s.name)}</h2><p>${holds(s.id) ? 'Held by your guild. ' : ''}${esc(s.line)}</p>` : `<h2>The galaxy</h2><p>${(n => (n ? `Your guild holds ${n} of 6 stars.` : 'Thirty worlds under six stars.'))(season().held.length)}</p>`;
    m.querySelector('.gx-purse')!.innerHTML = `${glassIcon(20)}<b>${fmtN(cx().S().glass ?? 0)}</b>`;
  };
  const card = () => { foot.innerHTML = sys < 0 ? galaxyCard() : worldCard(sel); G.bindArt(foot); };
  const pick = (d: number) => { sel = d; view.querySelectorAll<HTMLElement>('[data-w]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.w! === d))); card(); };
  const scene = () => { const e = document.createElement('div'); e.className = 'gx-lay'; e.innerHTML = sys < 0 ? galaxyHTML() : systemHTML(sys, sel); return e; };
  const top = () => m.isConnected && [...document.querySelectorAll('.modal:not(.closing)')].pop() === m;
  const fresh = () => { if (!m.isConnected) return; head(); card(); if (sys < 0 && !busy) { view.replaceChildren(scene()); lay(); } };
  const result = () => { if (!busy && top() && weekWaits()) resultSheet(fresh); };
  /** The one motion of this screen: the sky rushes past while the eye keeps the star it flies to. */
  const fly = async (to: number) => {
    if (busy || to === sys) return; busy = true; const was = sys, old = view.firstElementChild as HTMLElement, on = document.activeElement, box = view.getBoundingClientRect(); sfx('go'); old.inert = true;
    sys = to; if (to >= 0 && systemIx(sel) !== to) sel = Math.max(first(to + 1), Math.min(first(to + 1) + PER_SYSTEM - 1, D.open()));
    const point = (el: Element | null) => { const r = (el ?? view).getBoundingClientRect(); return `${r.left + r.width / 2 - box.left}px ${r.top + r.height / 2 - box.top}px`; };
    const next = scene(); view.appendChild(next); head(); card(); lay();
    if (!still()) {
      const ease = 'cubic-bezier(.6,0,.2,1)', ms = 760, side = Math.sign(to - was);
      if (was >= 0 && to >= 0) {
        next.classList.add('fly'); old.classList.add('fly');
        old.animate([{ transform: 'none', opacity: 1, maskSize: '300% 300%' }, { maskSize: '104% 104%', offset: .14 }, { transform: `translateX(${-70 * side}%) scale(.7)`, opacity: 0 }], { duration: ms, easing: ease, fill: 'both' });
        await next.animate([{ transform: `translateX(${90 * side}%) scale(.35)`, opacity: 0, maskSize: '100% 100%' }, { opacity: 1, offset: .5 }, { maskSize: '104% 104%', offset: .86 }, { transform: 'none', opacity: 1, maskSize: '300% 300%' }], { duration: ms, easing: ease }).finished.catch(() => 0);
      } else {
        const inn = to >= 0, sky = inn ? old : next, near = inn ? next : old, o = point(sky.querySelector(`[data-sys="${inn ? to : was}"] img`));
        sky.style.transformOrigin = o; near.style.transformOrigin = o; next.style.zIndex = '1';
        const a = sky.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .35 }, { transform: 'scale(9)', opacity: 0 }], { duration: ms, easing: ease, direction: inn ? 'normal' : 'reverse', fill: 'both' });
        near.classList.add('fly'); // seen through a soft round window that opens as it nears, so its frame never shows
        near.animate([{ transform: 'scale(.06)', opacity: 0, maskSize: '100% 100%' }, { opacity: 1, offset: .55 }, { maskSize: '104% 104%', offset: .86 }, { transform: 'none', opacity: 1, maskSize: '300% 300%' }], { duration: ms, easing: ease, direction: inn ? 'normal' : 'reverse', fill: 'both' });
        await a.finished.catch(() => 0); next.getAnimations().forEach(x => x.cancel());
      }
      next.classList.remove('fly');
    }
    old.remove(); busy = false; const f = to >= 0 ? view.querySelector<HTMLElement>(`[data-w="${sel}"]`) : view.querySelector<HTMLElement>(`[data-sys="${was}"]`); if (top() && (on === document.activeElement || !root.contains(document.activeElement) || document.activeElement === document.body)) f?.focus({ preventScroll: true });
    result();
  };
  const enter = (d: number) => { close(); setTimeout(() => D.enter(d), 200); };
  m.addEventListener('click', e => {
    const t = e.target as HTMLElement, s = t.closest<HTMLElement>('[data-sys]'), w = busy ? null : t.closest<HTMLElement>('[data-w]'), n = t.closest<HTMLElement>('[data-to]'), a = t.closest<HTMLElement>('[data-gx]')?.dataset.gx;
    if (s) void fly(+s.dataset.sys!); else if (n) void fly(+n.dataset.to!); else if (w) { sfx('tap'); pick(+w.dataset.w!); }
    else if (a === 'close') close(); else if (a === 'up') void fly(-1); else if (a === 'go') enter(D.open()); else if (a === 'enter') enter(sel);
    else if (a === 'fly') void fly(SYSTEMS.indexOf(seasonStar())); else if (a === 'rank') standingsSheet(); else if (a === 'minisol') void import('./premium').then(p => p.premiumSheet(fresh));
    else if (a === 'keep') { close(); setTimeout(D.keep, 200); }
    else if (a === 'tribute') { const got = takeTribute(); if (got) { sfx('coin'); cx().toast('Collected', 'ok', { gains: [{ icon: '<i class="coin"></i>', n: got.gold, name: 'gold' }, { icon: '<i class="dust"></i>', n: got.dust, name: 'dust' }, { icon: glassIcon(20), n: got.glass, name: 'Minisol' }] }); G.render(); head(); card(); foot.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); } }
  });
  m.addEventListener('keydown', e => { const k = (e as KeyboardEvent).key; if (k === 'Escape') { if (sys >= 0 && !at) void fly(-1); else close(); }
    else if (sys >= 0 && (k === 'ArrowRight' || k === 'ArrowLeft')) { const d = sel + (k === 'ArrowRight' ? 1 : -1); if (d >= first(sys + 1) && d < first(sys + 1) + PER_SYSTEM) { pick(d); view.querySelector<HTMLElement>(`[data-w="${d}"]`)?.focus({ preventScroll: true }); } } });
  view.appendChild(scene()); head(); card(); lay();
  setTimeout(result, still() ? 0 : 500);
}

/** The galaxy stands between the header and the card, as large as its six stars and their names allow. */
function placeSky(e: HTMLElement, view: HTMLElement, foot: HTMLElement) {
  const w = wide(), W = view.clientWidth, H = view.clientHeight, low = H < 500, top = w ? (low ? 34 : 70) : 84, end = w ? H - 10 : H - foot.offsetHeight - 4, a = w ? .24 : .21, b = w ? .76 : .74;
  const half = w ? 36 : 26, label = w ? 62 : H < 740 ? 70 : 88, h = Math.min(w ? Math.max(H, W / 1.5) : Math.max(W * 1.5, H * .9), (end - top - half - label) / (b - a));
  e.style.height = `${h}px`; e.style.width = `${w ? h * 1.5 : Math.max(h / 1.5, Math.min(W * 1.06, h / 1.05))}px`; e.style.top = `${top + half + (end - top - half - label - h * (b - a)) / 2 - h * a}px`; e.style.left = `${low && w ? (W - 300) / 2 : W / 2}px`;
}
/** Puts the star, the orbits and the worlds where they stand. On a phone the star hangs over the top edge; on a wide screen, over the left one. */
function place(e: HTMLElement, s: StarSystem, foot: number) {
  const w = wide(), low = w && e.clientHeight < 500, head = w ? (low ? 44 : 84) : 0, W = e.clientWidth - (low ? 340 : 0), H = e.clientHeight - (low ? 0 : Math.max(0, foot - (w ? 30 : 44))), long = w ? W : H, across = w ? H - head - (low ? 32 : 0) : W;
  const sun = Math.min(across * (w ? 1.05 : .72), long * (low ? .36 : .5)), c = (s.id === 'verge' ? .1 : -.1) * sun, r0 = Math.max(c + sun / 2, w ? 0 : 128), room = long - r0 - (w ? 90 : 46), base = Math.min(across * (low ? .3 : w ? .38 : .32), long * (low ? .165 : .2)), mid = head + across / 2;
  const put = (el: HTMLElement | SVGElement, x: number, y: number, size: number) => { const q = (el as HTMLElement).style; q.left = `${w ? x : y}px`; q.top = `${w ? y : x}px`; q.setProperty('--s', `${size}px`); };
  put(e.querySelector<HTMLElement>('.gx-sun')!, c, mid, sun);
  const at = s.worlds.map(q => { const [dist, deg, size] = q.map, R = r0 - c + room * (dist - .55) / 4.55, px = base * (.78 + .22 * size), lim = Math.max(0, across / 2 - px * .5 - (low ? 46 : w ? 86 : 34));
    const side = -R * Math.cos(deg * Math.PI / 180) * (w ? .9 : .85), off = low ? Math.sign(side) * lim : Math.max(-lim, Math.min(lim, side)); return { px, off, x: c + Math.sqrt(Math.max(0, R * R - off * off)) }; });
  // names never print over each other: neighbours keep a gap along the way out, first pushed outwards, then back from the edge
  const gap = Math.min(w ? 96 : 66, room / 5), last = long - (w ? 90 : 44);
  at.forEach((q, k) => { q.x = Math.max(q.x, k ? at[k - 1].x + gap : (w ? r0 + 40 : 172)); });
  for (let k = at.length - 1; k >= 0; k--) at[k].x = Math.min(at[k].x, (k === at.length - 1 ? last : at[k + 1].x - gap));
  const rings = e.querySelectorAll('circle'); e.querySelectorAll<HTMLElement>('.gx-world').forEach((b, k) => {
    const { px, off, x } = at[k]; put(b, x, mid + off, px); b.classList.toggle('left', !w && off > 0);
    const q = rings[k]; q.setAttribute('cx', String(w ? c : mid)); q.setAttribute('cy', String(w ? mid : c)); q.setAttribute('r', String(Math.hypot(x - c, off)));
  });
}

// ---------- standings ----------
/** v66: how far a guild's master came on Sunday, in the order of PRIZES. */
const SUNDAY = ['The star', 'The final', 'Last four', 'Last eight', 'First round'];
function prizeText(p: { glass: number; hero?: number; chests?: number }) { return `${chips({ glass: p.glass })}${p.hero ? `<span class="gx-ch"><img src="/img/v44/chest-hero-s.webp?v=1" alt="">Hero chest${p.hero > 1 ? ` ×${p.hero}` : ''}</span>` : ''}${p.chests ? `<span class="gx-ch"><img src="/img/v44/chest-res-s.webp?v=1" alt="">Supply chest${p.chests > 1 ? ` ×${p.chests}` : ''}</span>` : ''}`; }
export function standingsSheet() {
  const s = season(), rows = standings(), top = Math.max(1, rows[0].light), st = seasonStar();
  const { m } = sheet('gx-rank', 'Season standings', `<div class="ec-body"><p class="ec-line">The guilds fight for <b>${esc(st.name)}</b>, ${timeLeft()} left. The first three hang banners. Three banners take the star, and a star you hold pays 3 Minisol and 60 gold every day.${sundayFight() ? ' Light sets the seats, and the place is fought out on Sunday.' : ' Without a clan your guild is paid as third at best. Join a clan in the arena to fight for the star itself.'}</p>
    <ol class="gx-rows">${rows.map((r, i) => `<li class="${r.you ? 'you' : ''}"><b class="gx-p">${i + 1}</b><span class="gx-who">${r.you ? esc(G.guildName()) : rivalByGuild(r.name) ? `<button data-rival="${rivalByGuild(r.name)!.id}">${esc(r.name)}</button>` : esc(r.name)}<i style="width:${Math.max(1, r.light / top * 100)}%"></i></span><span class="gx-li">${r.light.toLocaleString('en')}</span>${r.you && !r.light ? '<small class="gx-none">No prize yet</small>' : sundayFight() ? '' : chips({ glass: prizeOf(Math.max(ALONE, i + 1)).glass })}</li>`).join('')}</ol>
    <h3>Prizes on Monday</h3><ul class="gx-prizes">${PRIZES.map((x, i) => !sundayFight() && x.upTo < ALONE ? '' : `<li><b>${sundayFight() ? SUNDAY[i] : x.upTo === ALONE ? '1st to 3rd' : x.say}</b><span>${prizeText(x.p)}${x.p.banners ? `<em>${x.p.banners} ${x.p.banners === 1 ? 'banner' : 'banners'}</em>` : ''}</span></li>`).join('')}</ul>
    <h3>What brings light</h3><ul class="gx-from"><li><span>A cleared room</span><b>${LIGHT.room}</b></li><li><span>A guardian</span><b>${LIGHT.guardian}</b></li><li><span>A minute in Survival</span><b>${LIGHT.wave}</b></li><li><span>A counted win in the arena</span><b>${LIGHT.duel}</b></li></ul>
    <p class="ec-fine">${s.light ? `You have brought ${s.light.toLocaleString('en')} light this week.${sundayFight() ? ` ${FULL_AT} earns the whole prize, ${SHARE_AT} earns half the Minisol.` : ''}` : 'Clear one room to enter this week.'} The other guilds are run by the game for now.</p></div>`);
  m.querySelectorAll<HTMLElement>('[data-rival]').forEach(b => b.addEventListener('click', () => rivalSheet(b.dataset.rival as RivalId)));
}
/** v102: the week's letter: what the clan's boss still owes, Sunday's star, and one button for all of it. It opens by itself once, on the map or on Town. */
export function resultSheet(done?: () => void) {
  const stars = season().results ?? [], owed = owed102(); if (!stars.length && !owed.length) return legacySheet(done); if (document.querySelector('.gx-res')) return;
  const last = stars[stars.length - 1], st = SYSTEMS.find(x => x.id === last?.sys), won = stars.find(r => r.took || r.galaxy);
  const bossRow = (o: Owed) => { const l = o.steps.map(n => PAYS.find(s => s.at === n)!), k = bossOf(o.week); return `<li class="boss"><i><img src="/img/v57/guard-${k.pic}.webp?v=1" alt=""></i><div><b>${k.name}</b><small>${(b => b.length ? `${Math.max(...b)}% worn down` : 'The goal of the week is reached')(o.steps.filter(n => n <= 100))}</small>${prizeHTML(l.flatMap(s => [['dust', s.dust], ['key', s.keys], ['laurels', s.laurels], ['glass', s.glass]] as [Prize102, number | undefined][]))}</div></li>`; };
  const starRow = (r: SeasonResult) => { const x = SYSTEMS.find(y => y.id === r.sys) ?? SYSTEMS[0], p = paidFor(r), sun = SUNDAY[PRIZES.findIndex(y => r.rank <= y.upTo)], few = r.cup && r.light < FULL_AT;
    return `<li style="--sun:${x.light}"><i><img src="${star(x)}" alt=""></i><div><b>${esc(x.name)}</b><small>${r.cup ? sun : `${nth(r.rank)} of 9`}</small>${flags(x.id)}${p.glass || r.galaxy ? prizeHTML([['glass', p.glass], ['hero', (p.hero ?? 0) + (r.galaxy ? 2 : 0)], ['chest', p.chests]]) : ''}${few ? `<p>${r.light < SHARE_AT ? `${SHARE_AT} light in a week earns half the Minisol, ${FULL_AT} the whole prize.` : `${FULL_AT} light in a week earns the whole prize.`} You brought ${r.light.toLocaleString('en')}.</p>` : ''}</div></li>`; };
  const older = Math.max(0, owed.length - 2) + Math.max(0, stars.length - 2), pays = owed.length > 0 || stars.some(r => paidFor(r).glass || r.galaxy);
  const { m, close } = sheet('gx-res c2-post', won ? won.galaxy ? 'The galaxy is yours' : `${SYSTEMS.find(x => x.id === won.sys)!.name} is yours` : 'The week is over', `<div class="ec-body" style="--sun:${st?.light ?? '#d9ae5b'}">${won ? `<span class="gx-rs"><img src="${star(SYSTEMS.find(x => x.id === won.sys)!)}" alt=""></span><p class="ec-line">${won.galaxy ? 'Six stars fly your banner. Two more Hero chests come with the last one.' : 'It pays your guild every day from now on. The banner moves to the next star.'}</p>` : ''}
    <ul class="c2-owed">${owed.slice(-2).map(bossRow).join('')}${stars.slice(-2).map(starRow).join('')}</ul>${older > 0 ? `<p class="ec-line">Earlier weeks, paid with these: ${older}</p>` : ''}<button class="btn primary big" data-focus data-take>${pays ? 'Take all' : 'Close the week'}</button></div>`);
  m.querySelector('[data-take]')!.addEventListener('click', () => {
    for (const s of takeOwed()) paySteps(s); for (let r = seasonResult(); r; r = seasonResult()) if (!takeResult(r.week)) break;
    cx().save(); track('week_letter', { boss: owed.length, stars: stars.length }); sfx(won ? 'epic' : 'good'); close(); G.render(); done?.(); if (legacy()) setTimeout(() => legacySheet(done), 400); }, { once: true });
}
