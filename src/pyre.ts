// v52: the Pyre. One photographed hall: the heir stands on the dais, five bowls wait behind for flames, the heroes to
// burn are picked below. The one big moment is the burning itself: each face breaks into embers of its own colours,
// they fly into the heir, and the next bowl takes fire. The rules are in flames.ts.
// v83: one rule and one gesture. The panel says who burns, who takes the fire and what changes by it (flames, power), never
// a sum of fire; every burning is a long press, twice as long for a Mythic or a Legendary. When one hero more came than the
// squad has places, the same screen asks who leaves, and the newcomer and the one on the dais may be chosen too.
import { isMarshal } from './five59';
import { gaveWord } from './tale';
import { G, type CHero } from './ctx';
import { HEROES, shortName, TIER, TIER_COLOR } from './data';
import { esc } from './grid';
import { faceImg } from './avatars';
import { AT, bound, FLAME, FLAMES, flamesAt, flamesOf, fireFrom, FULL, nextFlame, crownWaits, toAsh } from './flames';
import { lastToGo, refundOf } from './skillview';
import { sfx } from './sound';
import { speak } from './voices';
import { castInto } from './cast';
import { note } from './chronicle';
import { crowd, fullName } from './people';
import { FRIEND, MOURN } from './voicetext';
import { openAshBook } from './ashbook';
import { track } from './analytics';
import { crisp } from './crisp';
import { CROWN_GLASS } from './econ55';
import { glassBalance, spendGlass } from './premium';
import { chips } from './econ';
import { seated, tooMany } from './calling';
import { placesOpen } from './five59';
import { rise } from './answer69';
import './pyre83.css';
import { openPurse } from './purse55';

const V = '?v=1', ART = '/img/v52/';
/** Where things stand in the two pictures, in percent of the picture: the dais under the feet, the hero's height, the mouths of the bowls. */
export const SPOTS = {
  // the outer bowls light first, the one over the hero's head last
  tall: { feet: [50, 64.5], h: 39, bowls: [[12.7, 23.6], [87.3, 23.6], [30.7, 26.2], [69.3, 26.2], [50, 23.8]], fire: 15 },
  wide: { feet: [50, 69.5], h: 41, bowls: [[28.9, 27.6], [71.2, 27.6], [39.5, 29.4], [60.6, 29.4], [50, 28.2]], fire: 8.6 },
} as const;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (n: number) => n.toLocaleString('en');
const nth = ['first', 'second', 'third', 'fourth', 'fifth'];

/** Five small flames in a row: how many burn. */
export const flameRow = (h: { fire?: number; crown?: boolean }, all = true) => { const n = flamesOf(h); return !n && !all ? '' : `<span class="fl52" role="img" aria-label="${n} of ${FLAMES} flames">${Array.from({ length: all ? FLAMES : n }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; };
/** Behind the hero on the card: the flames it carries, standing in an arc. */
export const flameArc = (h: { fire?: number; crown?: boolean }) => { const n = flamesOf(h); return n ? `<span class="arc52 n${n}" aria-hidden="true">${Array.from({ length: n }, () => `<img src="${ART}flame.webp${V}" alt="">`).join('')}</span>` : ''; };
export const pyrePictures = () => [`${ART}pyre-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp${V}`, `${ART}flame.webp${V}`];

const home = (h: CHero) => !G.listed(h.id) && !G.onExped(h.id);
/** Who can burn: everyone at home but the Founder and hired blades. One too many: only those who hold a place, for only they free one. */
const givers = (heir: CHero, six = false) => { const last = lastToGo(); return (six ? seated() : G.S.heroes.filter(h => h !== heir)).filter(h => !bound(h) && home(h)).sort((a, b) => (six ? +(a === heir) - +(b === heir) : +last.has(a.id) - +last.has(b.id)) || fireFrom(a) - fireFrom(b) || G.heroPower(a) - G.heroPower(b)); };
const canTake = (h: CHero) => !h.hire && home(h);

/** For the "Get stronger" list: enough spare heroes to light a flame right now. */
export function flameReady(h: CHero) {
  const n = nextFlame(h); if (!n || !canTake(h) || crownWaits(h)) return null; const last = lastToGo(), have = givers(h).filter(o => o.rarity <= 1 && !last.has(o.id)).reduce((a, o) => a + fireFrom(o), 0);
  return have >= n.at - (h.fire ?? 0) ? { nth: nth[n.n], gain: FLAME[n.n].pow } : null;
}
export function openPyre(heirId?: string) {
  const S = G.S, asked = heirId ? S.heroes.find(h => h.id === heirId) : undefined; if (asked && !canTake(asked)) { G.toast(`${shortName(asked.name)} is away. The Pyre waits until they are home.`); return; } let heir = S.heroes.find(h => h.id === heirId && canTake(h)) ?? S.heroes.filter(canTake).sort((a, b) => G.heroPower(b) - G.heroPower(a))[0];
  if (!heir) { G.toast('Everyone is away. The Pyre waits for a hero at home.'); return; }
  let sel = new Set<string>(), choosing = false, busy = false; track('pyre_opened', {});
  const spot = (o: (typeof SPOTS)['tall' | 'wide']) => o.bowls.map(([x, y], i) => `--x${i}:${x}%;--y${i}:${y}%`).join(';') + `;--fx:${o.feet[0]}%;--fy:${o.feet[1]}%;--fh:${o.h}%;--fn:${o.fire / 100}`;
  const wide = innerWidth >= innerHeight, m = G.modal(`<div class="py" role="document" style="${spot(SPOTS[wide ? 'wide' : 'tall'])}">
    <div class="py-room"><div class="py-pic"><picture><source media="(min-aspect-ratio: 1/1)" srcset="${ART}pyre-wide.webp${V}"><img src="${ART}pyre-tall.webp${V}" alt="" decoding="sync"></picture>
      <div class="py-bowls" aria-hidden="true"></div><button class="py-hero" data-say></button></div><canvas class="py-fx" aria-hidden="true"></canvas></div>
    <header class="py-top"><h2 tabindex="-1" data-focus>The Pyre</h2><button class="btn sm py-book" data-book>Book of ash</button><button class="iconbtn x" data-close aria-label="Close">${G.svg(G.ICON.close, 18)}</button></header>
    <section class="py-panel" aria-live="polite"></section></div>`);
  m.classList.add('m-py');
  const $ = <T extends HTMLElement>(s: string) => m.querySelector<T>(s)!, panel = $('.py-panel'), fx = embers($<HTMLCanvasElement>('.py-fx'));
  let drop = () => {}; /* lets go of a press that is still held: its button is about to go */
  const close = () => { if (busy) return; drop(); fx.stop(); removeEventListener('resize', turn); G.closeModal(m); G.render(); };
  const turn = () => { $('.py').setAttribute('style', spot(SPOTS[innerWidth >= innerHeight ? 'wide' : 'tall'])); }; addEventListener('resize', turn);
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { if (choosing) { choosing = false; draw(); refocus('[data-choose]'); } else close(); } });
  $('[data-close]').onclick = close; $('[data-book]').onclick = () => { if (!busy) { sfx('tap'); openAshBook(); } };

  const refocus = (q: string) => (panel.querySelector<HTMLElement>(q) ?? $('.py-top h2')).focus({ preventScroll: true });
  const stage = (lit = flamesOf(heir)) => {
    $('.py-bowls').innerHTML = Array.from({ length: FLAMES }, (_, i) => `<span class="py-bowl b${i} ${i < lit ? 'lit' : ''}" style="left:var(--x${i});top:var(--y${i})">${i < lit ? `<img src="${ART}flame.webp${V}" alt="">` : ''}</span>`).join('');
    const b = $('.py-hero'); b.setAttribute('aria-label', `${shortName(heir.name)}, ${lit} of ${FLAMES} flames`); b.className = `py-hero l${lit}`; b.innerHTML = G.img(G.heroCut(heir, false).replace(/^h-/, 'c-'), '', ''); G.bindArt(b); const pic = b.querySelector('img'); if (pic) castInto(pic, heir);
  };
  $('.py-hero').onclick = () => { if (!busy) { sfx('tap'); speak($('.py-pic'), heir, $('.py-hero img')); } };

  const best = (not?: CHero) => S.heroes.filter(h => h !== not && canTake(h)).sort((a, b) => G.heroPower(b) - G.heroPower(a))[0];
  /** What the fire of these makes of this hero. */
  const with_ = (h: CHero, list: CHero[]) => { const fire = (h.fire ?? 0) + list.reduce((a, o) => a + fireFrom(o), 0); return { fire, lit: flamesAt(fire, h.crown), power: G.heroPower({ ...h, fire }) }; };
  const draw = () => {
    drop(); const six = tooMany(), name = esc(shortName(heir.name)), next = nextFlame(heir), have = heir.fire ?? 0;
    const pool = givers(heir, six), mine = pool.filter(h => sel.has(h.id));
    if (choosing) {
      const can = S.heroes.filter(h => canTake(h) && !sel.has(h.id)).sort((a, b) => +(flamesOf(a) >= FLAMES) - +(flamesOf(b) >= FLAMES) || flamesOf(b) - flamesOf(a) || G.heroPower(b) - G.heroPower(a));
      panel.innerHTML = `<div class="py-h"><h3>Who takes the fire</h3><button class="btn sm" data-back>Back</button></div>
        <div class="py-row" role="group" aria-label="Heroes at home">${can.map(h => { const gain = with_(h, mine).power - G.heroPower(h), full = flamesOf(h) >= FLAMES, say = full ? FLAME[4].name : gain ? `+${gain} power` : TIER[h.rarity]; return `<button data-heir="${h.id}" class="${full ? 'full' : ''}" aria-pressed="${h === heir}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${esc(shortName(h.name))}, ${TIER[h.rarity]}, power ${G.heroPower(h)}, ${flamesOf(h)} of ${FLAMES} flames${gain ? `, +${gain} power from this fire` : ''}"><span>${faceImg(h)}</span><b>${esc(shortName(h.name))}</b>${flameRow(h)}<small class="${gain ? 'up' : ''}">${say}</small></button>`; }).join('')}</div>`;
      panel.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => { choosing = false; draw(); refocus('[data-choose]'); };
      panel.querySelectorAll<HTMLButtonElement>('[data-heir]').forEach(b => b.onclick = () => { heir = S.heroes.find(h => h.id === b.dataset.heir)!; choosing = false; sfx('tap'); stage(); draw(); refocus('[data-choose]'); });
      panel.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }); return;
    }
    if (crownWaits(heir) && !six) { // v55: all the fire is there; the fifth flame itself takes Minisol
      const poor = glassBalance() < CROWN_GLASS;
      panel.innerHTML = `<div class="py-h"><h3>${name}</h3>${flameRow(heir)}<button class="btn sm" data-choose>Change</button></div>
        <p class="py-goal">The fifth flame is ready: <b>${FLAME[4].name}</b> ${FLAME[4].text} <span>+${FLAME[4].pow} power</span></p>
        <p class="py-n">${poor ? `It takes ${CROWN_GLASS} Minisol to light, and you have ${num(glassBalance())}. The fire waits for as long as you need.` : `It takes ${CROWN_GLASS} Minisol to light, and it burns for good.`}</p>
        <div class="py-act"><button class="btn primary big" data-crown>${poor ? 'Get Minisol' : 'Light the fifth flame'}${poor ? '' : chips({ glass: CROWN_GLASS })}</button></div>`;
      panel.querySelector<HTMLButtonElement>('[data-choose]')!.onclick = () => { choosing = true; sel.clear(); sfx('tap'); draw(); };
      panel.querySelector<HTMLButtonElement>('[data-crown]')!.onclick = () => { if (poor) { close(); setTimeout(() => openPurse('minisol'), 220); return; } void crown(); }; return;
    }
    const to = with_(heir, mine), was = flamesOf(heir), was2 = G.heroPower(heir), ready = !heir.crown && to.fire >= FULL, back = refundOf(mine), gold = Math.round(back.gold), dust = Math.round(back.dust), rare = mine.some(h => h.rarity >= 3), given = mine.filter(h => gaveWord(h.born)), late = six ? [...pool].sort((a, b) => (b.since ?? 0) - (a.since ?? 0))[0] : undefined;
    const goal = !mine.length ? (next ? `Next flame: <b>${FLAME[next.n].name}.</b> ${FLAME[next.n].text} <span>+${FLAME[next.n].pow} power</span>` : `${name} carries all five flames. No hero can carry more.`)
      : to.lit > was ? `New flame: <b>${FLAME[to.lit - 1].name}.</b> ${FLAME[to.lit - 1].text} <span>Power ${num(was2)} to ${num(to.power)}</span>`
        : ready ? `That is all the fire it takes. Then ${CROWN_GLASS} Minisol light the fifth flame.` : next ? `No new flame yet. ${num(AT[next.n] - to.fire)} more fire for ${FLAME[next.n].name}.` : `${name} carries all five flames already. Choose someone else to take the fire.`;
    panel.innerHTML = `${six ? `<p class="py-six"><b>${seated().length} heroes, ${placesOpen()} places.</b> Choose who leaves.</p>` : ''}
      <div class="py-h"><h3>${name} takes the fire</h3><button class="btn sm" data-choose>Change</button></div>
      <div class="py-track" role="img" aria-label="${was} of ${FLAMES} flames${mine.length ? `, ${to.lit} after this` : ''}"><i style="width:${Math.min(100, to.fire / FULL * 100)}%"></i><b style="width:${Math.min(100, have / FULL * 100)}%"></b>${AT.map((n, i) => `<s class="${i < was ? 'on' : i < to.lit ? 'soon' : ''}" style="left:${n / FULL * 100}%"></s>`).join('')}</div>
      <p class="py-goal">${goal}</p>
      ${pool.length ? `<h4 class="py-who">${six ? 'Who leaves' : 'Who burns'}</h4><div class="py-row" role="group" aria-label="${six ? 'Who leaves' : 'Who burns'}">${pool.map(h => { const f = fireFrom(h); return `<button data-pick="${h.id}" aria-pressed="${sel.has(h.id)}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${esc(fullName(h))}, ${TIER[h.rarity]}, level ${h.lvl ?? 1}, power ${G.heroPower(h)}, gives ${f} fire${h === late ? ', just came' : ''}"><span>${faceImg(h)}${h === late ? '<em class="py-new">New</em>' : h === heir ? '<em class="py-new dais">On the dais</em>' : ''}</span><b>${esc(shortName(h.name))}</b><small>Power ${num(G.heroPower(h))}</small><small class="f"><i class="py-f" aria-hidden="true"></i>${f} fire</small></button>`; }).join('')}</div>`
        : `<p class="py-n">${six ? 'Everyone who could leave is away. Come back when they are home.' : 'Nobody else is at home to burn. New heroes come out of the Hero chest.'}</p>`}
      ${pool.length ? `<div class="py-act"><button class="btn big ${mine.length ? 'primary' : ''}" data-burn ${mine.length ? '' : 'disabled'}><i class="py-hold" aria-hidden="true"></i><span>${mine.length ? `Hold to burn ${mine.length === 1 ? esc(shortName(mine[0].name)) : `${mine.length} heroes`}` : six ? 'Choose who leaves' : 'Choose who burns'}</span></button></div>
      <p class="py-ash ${mine.length ? 'now' : ''}">${mine.length ? `${given.length ? `<span>You gave your word: never ${esc(fullName(given[0]))}.</span> ` : ''}${!six && mine.some(h => isMarshal(h.id)) ? '<span>A Marshal of your squad is among them.</span> ' : ''}<span>${gold ? `Gone for good. Their gear, ${num(gold)} gold and ${num(dust)} dust stay with you.` : 'Gone for good. Their gear stays with you.'}</span>` : 'A Common gives 1 fire, then 2, 4, 8 and 16 for a Legendary.'}</p>` : six ? '' : '<div class="py-act"><button class="btn primary big" data-temple>Go to the Temple</button></div>'}`;
    panel.querySelector<HTMLButtonElement>('[data-choose]')!.onclick = () => { choosing = true; sfx('tap'); draw(); };
    panel.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => { const id = b.dataset.pick!, x = panel.querySelector('.py-row')!.scrollLeft, on = sel.has(id); if (id === heir.id && !best(heir)) { rise(b, 'Nobody else is at home to take the fire', 'why'); return; } if (six) sel.clear(); if (on) sel.delete(id); else sel.add(id);
      if (id === heir.id) { heir = best(heir) ?? heir; stage(); } // the one on the dais leaves: the strongest of the others steps up
      sfx('tap'); draw(); panel.querySelector('.py-row')!.scrollLeft = x; panel.querySelector<HTMLElement>(`[data-pick="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); });
    panel.querySelector<HTMLButtonElement>('[data-temple]')?.addEventListener('click', () => { close(); setTimeout(() => G.go('chests'), 220); });
    const fire = panel.querySelector<HTMLButtonElement>('[data-burn]'); if (fire && mine.length) drop = longPress(fire, rare ? 1500 : 750, () => void burn(mine));
  };

  /** v55: the fifth flame, paid in Minisol. Saved before the show, like every burning. */
  async function crown() {
    if (busy || !crownWaits(heir) || !spendGlass(CROWN_GLASS, 'fifth_flame')) return; busy = true; heir.crown = true; G.save(); track('fifth_flame', {});
    note('flame', { name: fullName(heir), born: heir.born }, { flame: FLAME[4].name }); sfx('flame'); sfx('epic');
    panel.innerHTML = `<div class="py-done"><h3>${esc(shortName(heir.name))} is Eternal</h3><p><b>${FLAME[4].name}.</b> ${FLAME[4].text} Power ${num(G.heroPower(heir))}.</p><div class="py-act"><button class="btn primary big" data-on>Continue</button></div></div>`;
    if (!reduced()) { const f = $('.py-hero').getBoundingClientRect(), q = m.querySelector('.b4')?.getBoundingClientRect(); if (q) await fx.shoot({ x: f.left + f.width / 2, y: f.top + f.height * 0.38 }, { x: q.left, y: q.top - innerHeight * 0.03 }); }
    stage(FLAMES); busy = false; const on = panel.querySelector<HTMLButtonElement>('[data-on]')!; on.onclick = () => { sfx('tap'); draw(); refocus('[data-choose]'); }; on.focus({ preventScroll: true });
  }
  async function burn(list: CHero[]) {
    // Everything is checked and saved before the show: closing the page halfway through changes nothing.
    const six = tooMany(), now = givers(heir, six), gone = list.filter(h => h !== heir && now.includes(h)); if (busy || !gone.length || gone.length !== list.length) { sel.clear(); draw(); return; }
    busy = true; const was = flamesOf(heir), was2 = G.heroPower(heir), add = gone.reduce((a, h) => a + fireFrom(h), 0), back = refundOf(gone), faces = [...panel.querySelectorAll<HTMLElement>('[data-pick][aria-pressed="true"] img')].map(x => ({ img: x as HTMLImageElement, r: x.getBoundingClientRect() }));
    heir.fire = (heir.fire ?? 0) + add; toAsh(gone, heir); const ids = new Set(gone.map(h => h.id)); S.heroes = S.heroes.filter(h => !ids.has(h.id)); S.gold += Math.round(back.gold); S.dust = (S.dust ?? 0) + Math.round(back.dust); G.save(); sel.clear();
    const lit = flamesOf(heir); track('heroes_burned', { n: gone.length, fire: add, flames: lit });
    for (const h of gone) note('burned', { name: fullName(h), born: h.born }, { heir: fullName(heir) }); if (lit > was) note('flame', { name: fullName(heir), born: heir.born }, { flame: FLAME[lit - 1].name });
    panel.inert = true; panel.classList.add('gone'); sfx('flame');
    if (reduced()) { sfx(lit > was ? 'epic' : 'good'); stage(lit); } else {
      const f = $('.py-hero').getBoundingClientRect(), heart = { x: f.left + f.width / 2, y: f.top + f.height * 0.38 }; await fx.fly(faces, heart); $('.py-hero').classList.add('take'); if (lit === was) sfx('good');
      // the fire goes out of the heir's chest into each new bowl, and the hall lights up with it
      for (let i = was; i < lit; i++) { const q = m.querySelector(`.b${i}`)?.getBoundingClientRect(); if (q) await fx.shoot(heart, { x: q.left, y: q.top - innerHeight * 0.03 }); stage(i + 1); m.querySelector(`.b${i}`)?.classList.add('new'); sfx(i === lit - 1 ? 'epic' : 'go'); $('.py-pic').animate([{ filter: 'brightness(1.45)' }, { filter: 'brightness(1)' }], { duration: 700, easing: 'ease-out' }); }
      setTimeout(() => $('.py-hero')?.classList.remove('take'), 900); if (lit >= FLAMES && was < FLAMES) await new Promise(r => setTimeout(r, 1100));
    }
    const one = gone.length === 1, tail = one ? fullName(gone[0]) : crowd(gone), sad = gone.map(g => FRIEND[g.hid ?? '']?.hid).find(f => f && f !== heir.hid && S.heroes.some(h => h.hid === f)) ?? (gone.some(g => FRIEND[g.hid ?? '']?.hid === heir.hid) ? heir.hid : undefined);
    const n = nextFlame(heir), full = crownWaits(heir), done = six && !tooMany();
    panel.innerHTML = `<div class="py-done"><h3>${lit > was ? (lit - was > 1 ? `${lit - was} flames light` : `The ${nth[lit - 1]} flame lights`) : `${esc(shortName(heir.name))} takes the fire`}</h3>
      <p>${lit > was ? `<b>${FLAME[lit - 1].name}.</b> ${FLAME[lit - 1].text} <span>Power ${num(was2)} to ${num(G.heroPower(heir))}</span>` : full ? '' : n ? `No new flame yet. ${num(n.at - heir.fire)} more fire for ${FLAME[n.n].name}.` : ''}${full ? ' <span>All the fire for the fifth flame is here. Light it when you are ready.</span>' : ''}</p>
      ${sad && MOURN[sad] ? `<blockquote class="py-last">\u201c${esc(MOURN[sad])}\u201d <cite>${esc(shortName(HEROES.find(h => h.id === sad)!.name))}, at your base</cite></blockquote>` : ''}<p class="py-kin">${esc(shortName(heir.name))} carries the fire of ${esc(tail)} now. ${one ? 'The name stands' : 'All the names stand'} in the book of ash.${done ? ' <span>Everyone else has a place.</span>' : ''}</p>
      <div class="py-act"><button class="btn primary big" data-on>${done ? 'To the squad' : 'Continue'}</button></div></div>`;
    panel.inert = false; panel.classList.remove('gone'); busy = false; const on = panel.querySelector<HTMLButtonElement>('[data-on]')!; on.onclick = () => { sfx('tap'); if (done) { close(); setTimeout(() => G.go('squad'), 220); return; } draw(); refocus('[data-pick], [data-crown], [data-temple], [data-choose]'); }; on.focus({ preventScroll: true });
  }
  stage(); draw(); G.bindArt(m);
}

/** The one gesture of the Pyre: the button fills while it is held, and only a full one does it. A short tap only says so. A screen reader, which cannot hold, presses twice. */
function longPress(b: HTMLButtonElement, ms: number, done: () => void): () => void {
  let t = 0, twice = false; b.style.setProperty('--hold', `${ms}ms`);
  const start = () => { if (t) return; b.classList.add('held'); sfx('go'); t = window.setTimeout(() => { t = 0; if (b.isConnected) done(); }, ms); }, stop = (say = false) => { if (!t) return; clearTimeout(t); t = 0; b.classList.remove('held'); if (say) rise(b, 'Keep holding', 'why'); };
  b.addEventListener('pointerdown', e => { if (e.button === 0) start(); }); b.addEventListener('pointerup', () => stop(true)); b.addEventListener('pointerleave', () => stop());
  b.addEventListener('pointermove', e => { const q = b.getBoundingClientRect(); if (e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) stop(); }); // a finger keeps its button, so it is asked where it is
  b.addEventListener('pointercancel', () => stop()); b.addEventListener('blur', () => stop()); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (!e.repeat) start(); }); b.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stop(true); } });
  b.addEventListener('click', e => { if (e.detail) return; if (twice) done(); else { twice = true; b.querySelector('span')!.textContent = 'Press once more, gone for good'; } });
  return () => stop();
}

// ---------- embers ----------
/** seconds between one face catching fire and the next, and how long the fire takes to eat through one */
const STEP = 0.14, BURN = 0.6;
/** A soft round spark, drawn once and stamped: cheaper than a gradient for every ember. */
function spark(rgb: string) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.18, `rgba(${rgb},1)`); g.addColorStop(0.5, `rgba(${rgb},.28)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c; }
type P = { x0: number; y0: number; cx: number; cy: number; d: number; l: number; c: string; s: number };
/** One canvas over the hall. It draws only while faces burn; nothing runs in between. */
function embers(cv: HTMLCanvasElement) {
  let raf = 0, dead = false;
  return {
    stop() { dead = true; cancelAnimationFrame(raf); },
    fly(faces: { img: HTMLImageElement; r: DOMRect }[], to: { x: number; y: number }): Promise<void> {
      const ctx = cv.getContext('2d'); if (!ctx || !faces.length) return Promise.resolve();
      const box = cv.getBoundingClientRect(); size(box);
      const N = Math.max(9, Math.min(24, Math.floor(Math.sqrt(2600 / faces.length)))), t = document.createElement('canvas'); t.width = t.height = N; const tc = t.getContext('2d', { willReadFrequently: true })!; const ps: P[] = [];
      faces.slice(0, 24).forEach(({ img, r }, j) => {
        const x = Math.max(r.left, -40), vis = r.right > -10 && r.left < innerWidth + 10; let px: Uint8ClampedArray | null = null; try { tc.clearRect(0, 0, N, N); tc.drawImage(img, 0, 0, N, N); px = tc.getImageData(0, 0, N, N).data; } catch { /* picture not ready: plain gold */ }
        for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const q = (b * N + a) * 4; if (px && px[q + 3] < 90) continue; if (!vis && Math.random() < 0.7) continue;
          const x0 = (vis ? r.left : Math.min(innerWidth, x)) + (a + 0.5) / N * r.width - box.left, y0 = r.top + (b + 0.5) / N * r.height - box.top, side = Math.random() - 0.5;
          ps.push({ x0, y0, cx: x0 + side * 160, cy: Math.min(y0, to.y) - 40 - Math.random() * 120, d: j * STEP + (b / N) * BURN + Math.random() * 0.05, l: 0.85 + Math.random() * 0.5, c: px ? `${px[q]},${px[q + 1]},${px[q + 2]}` : '255,190,90', s: r.width / N }); }
      });
      return run(ps, to, faces);
    },
    /** A short burst from one place to another. */
    shoot(from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
      const box = cv.getBoundingClientRect(), x0 = from.x - box.left, y0 = from.y - box.top; size(box);
      return run(Array.from({ length: 170 }, () => { const a = Math.random() * 6.28, q = 20 + Math.random() * 70; return { x0: x0 + (Math.random() - 0.5) * 26, y0: y0 + (Math.random() - 0.5) * 26, cx: x0 + Math.cos(a) * q, cy: y0 + Math.sin(a) * q - 30, d: Math.random() * 0.16, l: 0.36 + Math.random() * 0.18, c: '255,190,90', s: 3 }; }), to, []);
    },
  };
  function size(box: DOMRect) { const k = crisp(2); cv.width = Math.round(box.width * k); cv.height = Math.round(box.height * k); return k; }
  function run(ps: P[], to: { x: number; y: number }, faces: { img: HTMLImageElement; r: DOMRect }[]): Promise<void> {
      const ctx = cv.getContext('2d'), box = cv.getBoundingClientRect(), k = crisp(2); if (!ctx || dead || !ps.length) return Promise.resolve();
      const tx = to.x - box.left, ty = to.y - box.top, end = Math.max(...ps.map(p => p.d + p.l)) + 0.1; let last = performance.now(), T = 0; const hot = spark('255,196,92'), cool = spark('255,122,40');
      return new Promise(done => {
        const skip = () => { T = end; }, host = cv.closest('.modal'); host?.addEventListener('pointerdown', skip);
        const over = () => { host?.removeEventListener('pointerdown', skip); ctx.clearRect(0, 0, cv.width, cv.height); done(); };
        const frame = (n: number) => {
          if (dead || !cv.isConnected) { over(); return; } const dt = Math.min(0.05, (n - last) / 1000); last = n; T += dt; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, box.width, box.height);
          // what has not burned yet is the picture itself, with a glowing edge where the fire eats down
          ctx.globalCompositeOperation = 'source-over'; faces.slice(0, 24).forEach(({ img, r }, j) => { const f = Math.max(0, (T - j * STEP) / BURN); if (f >= 1 || !img.naturalWidth) return; const X = r.left - box.left, Y = r.top - box.top, y = Y + r.height * f; ctx.drawImage(img, 0, img.naturalHeight * f, img.naturalWidth, img.naturalHeight * (1 - f), X, y, r.width, r.height * (1 - f)); if (f > 0) { const g = ctx.createLinearGradient(0, y - 5, 0, y + 9); g.addColorStop(0, '#ffb34700'); g.addColorStop(0.35, '#ffe9b0'); g.addColorStop(1, '#ff6a1a00'); ctx.fillStyle = g; ctx.fillRect(X, y - 5, r.width, 14); } });
          ctx.globalCompositeOperation = 'lighter';
          for (const p of ps) { const u = Math.max(0, Math.min(1, (T - p.d) / p.l)); if (u >= 1) continue;
            const e = u * u * (3 - 2 * u), i = 1 - e, x = i * i * p.x0 + 2 * i * e * p.cx + e * e * tx, y = i * i * p.y0 + 2 * i * e * p.cy + e * e * ty;
            if (u <= 0) continue;
            const z = Math.max(2.4, p.s * (2.6 - 1.7 * u)) * (0.8 + 0.35 * Math.sin(T * 14 + p.x0)); ctx.globalAlpha = u < 0.85 ? 0.9 : (1 - u) * 6;
            if (u < 0.14) { ctx.fillStyle = `rgb(${p.c})`; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s); } ctx.drawImage(u < 0.55 ? hot : cool, x - z, y - z, z * 2, z * 2); }
          ctx.globalAlpha = 1;
          if (T < end) raf = requestAnimationFrame(frame); else over();
        };
        raf = requestAnimationFrame(frame); // a tap anywhere skips the show
      });
  }
}
