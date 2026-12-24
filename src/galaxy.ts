// v50: the star map, in place of Neighbours. Two scales of one sky: the galaxy with its six stars, and a star with its five worlds.
// A tap flies there. The bottom card is where the map says what it is for: which star the guilds fight over this week, what the
// chosen world asks, and the one button that acts on it. Rules of the season live in season.ts, worlds in worlds.ts.
import { G } from './ctx';
import { cx, chips, glassIcon, fmtN, fmtLeft, svg, CLOSE, sheet } from './econ';
import { SYSTEMS, WORLDS, LAST_WORLD, PER_SYSTEM, systemIx, worldArt, type StarSystem } from './worlds';
import { needPower } from './rooms';
import { season, seasonOpen, seasonStar, standings, myRank, bannersOn, holds, tributeReady, takeTribute, tribute, takeResult, seasonResult, weekEnds, prizeOf, PRIZES, TAKE, LIGHT, SEASON_FLOOR } from './season';
import { sfx } from './sound';
import { track } from './analytics';
import { esc } from './grid';
import './v50.css';

export interface GalaxyDeps { /** the deepest world open now */ open(): number; best(d: number): number; rooms: number; /** why a world is shut */ lock(d: number): string; enter(d: number): void; power(): number; keep(): void }
let D: GalaxyDeps;
export const setGalaxy = (d: GalaxyDeps) => { D = d; };

const V = 1, star = (s: StarSystem) => `/img/v50/${s.id}-star.webp?v=${V}`, planet = (d: number) => `/img/v50/${SYSTEMS[systemIx(d)].id}-${(d - 1) % PER_SYSTEM + 1}.webp?v=${V}`;
const CROWN = '<path d="M5 3v18M5 4h13l-3.5 4.5L18 13H5"/>', LOCK = '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', BACK = '<path d="M15 5l-7 7 7 7"/>', TICK = '<path d="M5 13l5 5 9-11"/>';
const reach = (i: number) => i <= systemIx(D.open());
const nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => matchMedia('(min-width: 900px) and (orientation: landscape)').matches;
const timeLeft = () => { const ms = weekEnds() - Date.now(); return ms > 172800_000 ? `${Math.floor(ms / 86400_000)} days` : fmtLeft(ms); };
const first = (d: number) => (d - 1) * PER_SYSTEM + 1;

/** What a star is to this guild now, in a few words under its name. */
function standingOf(s: StarSystem, i: number) {
  if (!reach(i)) return `Keep ${s.keep}`;
  if (holds(s.id)) return 'Yours';
  if (seasonOpen() && seasonStar().id === s.id) return 'Fought over now';
  return `World ${Math.min(PER_SYSTEM, D.open() - i * PER_SYSTEM)} of ${PER_SYSTEM}`;
}
function galaxyHTML() {
  const pts = SYSTEMS.map(s => s.at), far = systemIx(D.open());
  const line = (tall: boolean, a: number, b: number) => pts.slice(a, b + 1).map(([x, y]) => (tall ? `${x},${y}` : `${y},${100 - x}`)).join(' ');
  const ways = (tall: boolean) => `<svg class="gx-way ${tall ? 'tall' : 'wide'}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline class="far" points="${line(tall, far, 5)}"/><polyline points="${line(tall, 0, far)}"/></svg>`;
  return `<div class="gx-sky">${ways(true)}${ways(false)}${SYSTEMS.map((s, i) => { const [x, y] = s.at, fight = seasonOpen() && seasonStar().id === s.id;
    return `<button class="gx-star ${reach(i) ? '' : 'far'} ${holds(s.id) ? 'held' : ''} ${fight ? 'fight' : ''}" data-sys="${i}" style="--x:${x}%;--y:${y}%;--xw:${y}%;--yw:${100 - x}%;--sun:${s.light}" aria-label="${esc(s.name)}. ${standingOf(s, i)}. Fly there">
      <img src="${star(s)}" alt="" draggable="false" decoding="async"><span class="gx-n"><b>${esc(s.name)}</b><small>${holds(s.id) ? svg(CROWN, 14) : ''}${standingOf(s, i)}</small></span></button>`; }).join('')}</div>`;
}
function flags(id: string) { const n = bannersOn(id); return `<span class="gx-flags" role="img" aria-label="${n} of ${TAKE} banners">${Array.from({ length: TAKE }, (_, k) => `<i class="${k < n ? 'on' : ''}">${svg(CROWN, 16)}</i>`).join('')}</span>`; }
function galaxyCard() {
  if (!seasonOpen()) return `<div class="gx-card"><h3>Six stars, and the guilds that want them</h3><p>Your chain reaches ${esc(SYSTEMS[systemIx(D.open())].name)}. Beat the guardian of floor ${SEASON_FLOOR} and your guild may raise its banner: the stars pay in Minisol.</p><div class="gx-acts"><button class="btn primary" data-gx="go">Go to floor ${D.open()}</button></div></div>`;
  const s = season(), st = seasonStar(), r = myRank(), t = tribute(), ready = tributeReady(), p = prizeOf(r);
  return `<div class="gx-card"><div class="gx-ct"><h3>Guilds fight for ${esc(st.name)}</h3>${flags(st.id)}</div>
    <p>${s.light ? `You are <b>${nth(r)}</b> of 9 with <b>${fmtN(s.light)}</b> light. ` : 'Clear rooms to bring your first light. '}Three banners take the star. ${timeLeft()} left.</p>
    <div class="gx-acts"><button class="btn ${ready ? '' : 'primary'}" data-gx="rank">Standings<small>${nth(r)} place pays ${chips({ glass: p.glass })}</small></button>${ready ? `<button class="btn primary" data-gx="tribute">Today's light${chips({ glass: t.glass, gold: t.gold, dust: t.dust })}</button>` : `<button class="btn" data-gx="fly">Fly to it</button>`}</div></div>`;
}
/** A star with its five worlds: the star is many times bigger than they are, and each keeps its own distance. */
function systemHTML(i: number, sel: number) {
  const s = SYSTEMS[i], side = (k: number) => { const n = SYSTEMS[i + k]; return n ? `<button class="gx-next ${k < 0 ? 'l' : 'r'} ${reach(i + k) ? '' : 'far'}" data-to="${i + k}" aria-label="Fly to ${esc(n.name)}"><img src="${star(n)}" alt="" draggable="false"><span>${esc(n.name)}</span></button>` : ''; };
  return `<div class="gx-sys" style="--sun:${s.light}"><svg class="gx-orbits" aria-hidden="true">${s.worlds.map(() => '<circle/>').join('')}</svg>
    <span class="gx-sun ${s.id === 'verge' ? 'hole' : ''}" aria-hidden="true"><img src="${star(s)}" alt="" draggable="false"></span>
    ${s.worlds.map((w, k) => { const d = first(i + 1) + k, shut = d > D.open(), done = D.best(d) >= D.rooms;
      return `<button class="gx-world ${shut ? 'shut' : ''} ${done ? 'done' : ''} ${d === D.open() ? 'now' : ''}" data-w="${d}" aria-pressed="${d === sel}" aria-label="Floor ${d}, ${esc(w.name)}. ${shut ? 'Closed' : done ? 'Cleared' : `Best room ${D.best(d)} of ${D.rooms}`}"><i class="gx-ball"><img src="${planet(d)}" alt="" draggable="false" decoding="async"></i><span class="gx-n"><b>${esc(w.name)}</b><small>${shut ? svg(LOCK, 13) : done ? svg(TICK, 13) : ''}${shut ? `Power ${needPower(d)}` : done ? 'Cleared' : D.best(d) ? `Room ${D.best(d)} of ${D.rooms}` : 'New'}</small></span></button>`; }).join('')}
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
  const lay = () => { const e = view.lastElementChild?.querySelector<HTMLElement>('.gx-sys'); if (e && sys >= 0) place(e, SYSTEMS[sys], foot.offsetHeight); };
  addEventListener('resize', lay);
  const head = () => {
    const s = SYSTEMS[sys]; root.classList.toggle('in', sys >= 0);
    m.querySelector('.gx-title')!.innerHTML = s ? `<h2>${esc(s.name)}</h2><p>${holds(s.id) ? 'Held by your guild. ' : ''}${esc(s.line)}</p>` : `<h2>The galaxy</h2><p>${(n => (n ? `Your guild holds ${n} of 6 stars.` : 'Thirty worlds under six stars.'))(season().held.length)}</p>`;
    m.querySelector('.gx-purse')!.innerHTML = `${glassIcon(20)}<b>${fmtN(cx().S().glass ?? 0)}</b>`;
  };
  const card = () => { foot.innerHTML = sys < 0 ? galaxyCard() : worldCard(sel); G.bindArt(foot); };
  const pick = (d: number) => { sel = d; view.querySelectorAll<HTMLElement>('[data-w]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.w! === d))); card(); };
  const scene = () => { const e = document.createElement('div'); e.className = 'gx-lay'; e.innerHTML = sys < 0 ? galaxyHTML() : systemHTML(sys, sel); return e; };
  /** The one motion of this screen: the sky rushes past while the eye keeps the star it flies to. */
  const fly = async (to: number) => {
    if (busy || to === sys) return; busy = true; const was = sys, old = view.firstElementChild as HTMLElement, box = view.getBoundingClientRect(); sfx('go');
    sys = to; if (to >= 0 && systemIx(sel) !== to) sel = Math.max(first(to + 1), Math.min(first(to + 1) + PER_SYSTEM - 1, D.open()));
    const point = (el: Element | null) => { const r = (el ?? view).getBoundingClientRect(); return `${r.left + r.width / 2 - box.left}px ${r.top + r.height / 2 - box.top}px`; };
    const next = scene(); view.appendChild(next); head(); card(); lay();
    if (!still()) {
      const ease = 'cubic-bezier(.6,0,.2,1)', ms = 760, side = Math.sign(to - was);
      if (was >= 0 && to >= 0) {
        old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-70 * side}%) scale(.7)`, opacity: 0 }], { duration: ms, easing: ease, fill: 'both' });
        await next.animate([{ transform: `translateX(${90 * side}%) scale(.35)`, opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: ease }).finished.catch(() => 0);
      } else {
        const inn = to >= 0, sky = inn ? old : next, near = inn ? next : old, o = point(sky.querySelector(`[data-sys="${inn ? to : was}"] img`));
        sky.style.transformOrigin = o; near.style.transformOrigin = o; next.style.zIndex = '1';
        const a = sky.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .35 }, { transform: 'scale(9)', opacity: 0 }], { duration: ms, easing: ease, direction: inn ? 'normal' : 'reverse', fill: 'both' });
        near.animate([{ transform: 'scale(.06)', opacity: 0 }, { opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: ease, direction: inn ? 'normal' : 'reverse', fill: 'both' });
        await a.finished.catch(() => 0); next.getAnimations().forEach(x => x.cancel());
      }
    }
    old.remove(); busy = false; const f = to >= 0 ? view.querySelector<HTMLElement>(`[data-w="${sel}"]`) : view.querySelector<HTMLElement>(`[data-sys="${was}"]`); f?.focus({ preventScroll: true });
  };
  const enter = (d: number) => { close(); setTimeout(() => D.enter(d), 200); };
  m.addEventListener('click', e => {
    const t = e.target as HTMLElement, s = t.closest<HTMLElement>('[data-sys]'), w = t.closest<HTMLElement>('[data-w]'), n = t.closest<HTMLElement>('[data-to]'), a = t.closest<HTMLElement>('[data-gx]')?.dataset.gx;
    if (s) void fly(+s.dataset.sys!); else if (n) void fly(+n.dataset.to!); else if (w) { sfx('tap'); pick(+w.dataset.w!); }
    else if (a === 'close') close(); else if (a === 'up') void fly(-1); else if (a === 'go') enter(D.open()); else if (a === 'enter') enter(sel);
    else if (a === 'fly') void fly(SYSTEMS.indexOf(seasonStar())); else if (a === 'rank') standingsSheet(); else if (a === 'minisol') void import('./premium').then(p => p.premiumSheet());
    else if (a === 'keep') { close(); setTimeout(D.keep, 200); }
    else if (a === 'tribute') { const got = takeTribute(); if (got) { sfx('coin'); cx().toast('Today\'s light', 'ok', { gains: [{ icon: '<i class="coin"></i>', n: got.gold, name: 'gold' }, { icon: '<i class="dust"></i>', n: got.dust, name: 'dust' }, { icon: glassIcon(20), n: got.glass, name: 'Minisol' }] }); G.render(); head(); card(); foot.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); } }
  });
  m.addEventListener('keydown', e => { const k = (e as KeyboardEvent).key; if (k === 'Escape') { if (sys >= 0 && !at) void fly(-1); else close(); }
    else if (sys >= 0 && (k === 'ArrowRight' || k === 'ArrowLeft')) { const d = sel + (k === 'ArrowRight' ? 1 : -1); if (d >= first(sys + 1) && d < first(sys + 1) + PER_SYSTEM) { pick(d); view.querySelector<HTMLElement>(`[data-w="${d}"]`)?.focus({ preventScroll: true }); } } });
  view.appendChild(scene()); head(); card(); lay();
  if (seasonResult()) setTimeout(resultSheet, still() ? 0 : 500);
}

/** Puts the star, the orbits and the worlds where they stand. On a phone the star hangs over the top edge; on a desktop, over the left one. */
function place(e: HTMLElement, s: StarSystem, foot: number) {
  const w = wide(), W = e.clientWidth, H = e.clientHeight - Math.max(0, foot - (w ? 40 : 44)), long = w ? W : H, across = w ? H : W;
  const sun = Math.min(across * (w ? .95 : .72), long * .5), c = (s.id === 'verge' ? .1 : -.1) * sun, r0 = Math.max(c + sun / 2, w ? 0 : 138), room = long - r0 - (w ? 70 : 46), base = Math.min(across * (w ? .2 : .25), long * .15);
  const put = (el: HTMLElement | SVGElement, x: number, y: number, size: number) => { const q = (el as HTMLElement).style; q.left = `${w ? x : y}px`; q.top = `${w ? y : x}px`; q.setProperty('--s', `${size}px`); };
  put(e.querySelector<HTMLElement>('.gx-sun')!, c, across / 2, sun);
  const rings = e.querySelectorAll('circle'); e.querySelectorAll<HTMLElement>('.gx-world').forEach((b, k) => {
    const [dist, deg, size] = s.worlds[k].map, R = r0 - c + room * (dist - .55) / 4.55, px = base * size, lim = across / 2 - px * .5 - (w ? 60 : 34);
    const off = Math.max(-lim, Math.min(lim, -R * Math.cos(deg * Math.PI / 180) * (w ? .9 : .85))), along = c + Math.sqrt(Math.max(0, R * R - off * off));
    put(b, along, across / 2 + off, px); b.classList.toggle('left', !w && off > 0);
    const q = rings[k]; q.setAttribute('cx', String(w ? c : across / 2)); q.setAttribute('cy', String(w ? across / 2 : c)); q.setAttribute('r', String(R));
  });
}

// ---------- standings ----------
function prizeText(p: { glass: number; hero?: number; chests?: number }) { return `${chips({ glass: p.glass })}${p.hero ? `<span class="gx-ch"><img src="/img/v44/chest-hero-s.webp?v=1" alt="">Hero chest${p.hero > 1 ? ` ×${p.hero}` : ''}</span>` : ''}${p.chests ? `<span class="gx-ch"><img src="/img/v44/chest-res-s.webp?v=1" alt="">Supply chest${p.chests > 1 ? ` ×${p.chests}` : ''}</span>` : ''}`; }
export function standingsSheet() {
  const s = season(), rows = standings(), top = Math.max(1, rows[0].light), st = seasonStar();
  sheet('gx-rank', st.name, `<div class="ec-body"><p class="ec-line">The week ends in ${timeLeft()}. The first three hang banners; three banners take the star, and a star you hold pays 3 Minisol and 60 gold every day.</p>
    <ol class="gx-rows">${rows.map((r, i) => `<li class="${r.you ? 'you' : ''}"><b class="gx-p">${i + 1}</b><span class="gx-who">${r.you ? esc(G.guildName()) : esc(r.name)}<i style="width:${Math.max(1, r.light / top * 100)}%"></i></span><b>${r.light.toLocaleString('en')}</b></li>`).join('')}</ol>
    <h3>What brings light</h3><ul class="gx-from"><li><span>A cleared room</span><b>${LIGHT.room}</b></li><li><span>A guardian</span><b>${LIGHT.guardian}</b></li><li><span>An Endless wave</span><b>${LIGHT.wave}</b></li><li><span>A paid duel won</span><b>${LIGHT.duel}</b></li></ul>
    <h3>Prizes on Monday</h3><ul class="gx-prizes">${PRIZES.map(x => `<li><b>${x.say}</b><span>${prizeText(x.p)}${x.p.banners ? `<em>${x.p.banners} ${x.p.banners === 1 ? 'banner' : 'banners'}</em>` : ''}</span></li>`).join('')}</ul>
    <p class="ec-fine">You have brought ${s.light.toLocaleString('en')} light this week. The game leads the other guilds for now.</p></div>`);
}
/** The end of a week: the place, the banner, the prize. It opens by itself once, on the map or on Town. */
export function resultSheet() {
  const r = seasonResult(); if (!r || document.querySelector('.gx-res')) return; const st = SYSTEMS.find(x => x.id === r.sys)!, p = prizeOf(r.rank);
  const { m, close } = sheet('gx-res', r.galaxy ? 'The galaxy is yours' : r.took ? `${st.name} is yours` : `The week over ${st.name}`, `<div class="ec-body" style="--sun:${st.light}"><span class="gx-rs"><img src="${star(st)}" alt=""></span>
    <p class="gx-place"><b>${nth(r.rank)}</b> of 9 with ${r.light.toLocaleString('en')} light</p>${flags(st.id)}
    <p class="ec-line">${r.galaxy ? 'Six stars fly your banner. Two more Hero chests come with the last one.' : r.took ? 'It pays your guild every day from now on. The banner moves to the next star.' : r.banners ? `Your guild hung ${r.banners} ${r.banners === 1 ? 'banner' : 'banners'}. Three take the star.` : 'The first three guilds hang banners. More light next week.'}</p>
    <div class="gx-won">${prizeText({ ...p, hero: (p.hero ?? 0) + (r.galaxy ? 2 : 0) })}</div><button class="btn primary big" data-take>Take the prize</button></div>`);
  m.querySelector('[data-take]')!.addEventListener('click', () => { takeResult(); sfx('good'); close(); G.render(); });
  m.querySelector<HTMLElement>('[data-take]')!.focus({ preventScroll: true });
}
