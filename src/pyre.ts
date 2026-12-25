// v52: the Pyre. One photographed hall: the heir stands on the dais, five bowls wait behind for flames, the heroes to
// burn are picked below. The one big moment is the burning itself: each face breaks into embers of its own colours,
// they fly into the heir, and the next bowl takes fire. The rules are in flames.ts.
import { isMarshal } from './five59';
import { gaveWord } from './tale';
import { G, type CHero } from './ctx';
import { HEROES, shortName, TIER, TIER_COLOR } from './data';
import { esc } from './grid';
import { faceImg } from './avatars';
import { ashNumbers, FLAME, FLAMES, flameCap, flamesAt, flamesOf, fireFrom, nextFlame, crownWaits, tenth, POOL_ALL, toAsh, underOath } from './flames';
import { keepers, lastToGo, refundOf } from './skillview';
import { sfx } from './sound';
import { speak } from './voices';
import { castInto } from './cast';
import { note } from './chronicle';
import { crowd, fullName, lastWords, personFor } from './people';
import { FRIEND, MOURN } from './voicetext';
import { firstAge } from './graves';
import { openAshBook } from './ashbook';
import { track } from './analytics';
import { crisp } from './crisp';
import { BURN_GLASS, CROWN_GLASS } from './econ55';
import { glassBalance, spendGlass } from './premium';
import { chips } from './econ';
import { tooMany } from './calling';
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

/** Five small flames in a row: how many burn, and how many this rarity can carry. */
export const flameRow = (h: { fire?: number; rarity: number; crown?: boolean }, all = true) => { const n = flamesOf(h), cap = flameCap(h); return !n && !all ? '' : `<span class="fl52" role="img" aria-label="${n} of ${FLAMES} flames">${Array.from({ length: all ? FLAMES : n }, (_, i) => `<i class="${i < n ? 'on' : i < cap ? '' : 'shut'}"></i>`).join('')}</span>`; };
/** Behind the hero on the card: the flames it carries, standing in an arc. */
export const flameArc = (h: { fire?: number; rarity: number; crown?: boolean }) => { const n = flamesOf(h); return n ? `<span class="arc52 n${n}" aria-hidden="true">${Array.from({ length: n }, () => `<img src="${ART}flame.webp${V}" alt="">`).join('')}</span>` : ''; };
export const pyrePictures = () => [`${ART}pyre-${innerWidth >= innerHeight ? 'wide' : 'tall'}.webp${V}`, `${ART}flame.webp${V}`];

const canGive = (h: CHero, heir: CHero, keep: Set<string>) => h.id !== heir.id && !keep.has(h.id) && !G.listed(h.id) && !G.onExped(h.id) && !underOath(h);
/** The keepers of a post stand last in the row, so nobody burns one by haste. */
const givers = (heir: CHero, posts = false) => { const keep = keepers(posts), all = lastToGo(); return G.S.heroes.filter(h => canGive(h, heir, keep)).sort((a, b) => +all.has(a.id) - +all.has(b.id) || fireFrom(heir, a) - fireFrom(heir, b) || G.heroPower(a) - G.heroPower(b)); };
const canTake = (h: CHero) => !h.hire && !G.onExped(h.id) && !G.listed(h.id);

/** For the "Get stronger" list: enough spare heroes to light a flame right now. */
export function flameReady(h: CHero) {
  const n = nextFlame(h); if (!n || !canTake(h) || crownWaits(h)) return null; const have = givers(h, true).filter(o => o.rarity <= 1 && !lastToGo().has(o.id)).reduce((a, o) => a + fireFrom(h, o), 0);
  return have >= n.at - (h.fire ?? 0) ? { nth: nth[n.n], gain: FLAME[n.n].pow } : null;
}
export function openPyre(heirId?: string) {
  const S = G.S, asked = heirId ? S.heroes.find(h => h.id === heirId) : undefined; if (asked && !canTake(asked)) { G.toast(`${shortName(asked.name)} is away. The Pyre waits until they are home.`); return; } let heir = S.heroes.find(h => h.id === heirId && canTake(h)) ?? S.heroes.filter(canTake).sort((a, b) => G.heroPower(b) - G.heroPower(a))[0];
  if (!heir) { G.toast('Everyone is away. The Pyre waits for a hero at home.'); return; }
  let lastPick = '';
  let sel = new Set<string>(), choosing = false, busy = false, armed = false, ready = 0; track('pyre_opened', {});
  const spot = (o: (typeof SPOTS)['tall' | 'wide']) => o.bowls.map(([x, y], i) => `--x${i}:${x}%;--y${i}:${y}%`).join(';') + `;--fx:${o.feet[0]}%;--fy:${o.feet[1]}%;--fh:${o.h}%;--fn:${o.fire / 100}`;
  const wide = innerWidth >= innerHeight, m = G.modal(`<div class="py" role="document" style="${spot(SPOTS[wide ? 'wide' : 'tall'])}">
    <div class="py-room"><div class="py-pic"><picture><source media="(min-aspect-ratio: 1/1)" srcset="${ART}pyre-wide.webp${V}"><img src="${ART}pyre-tall.webp${V}" alt="" decoding="sync"></picture>
      <div class="py-bowls" aria-hidden="true"></div><button class="py-hero" data-say></button></div><canvas class="py-fx" aria-hidden="true"></canvas></div>
    <header class="py-top"><h2 tabindex="-1" data-focus>The Pyre</h2><button class="btn sm py-book" data-book>Book of ash</button><button class="iconbtn x" data-close aria-label="Close">${G.svg(G.ICON.close, 18)}</button></header>
    <section class="py-panel" aria-live="polite"></section></div>`);
  m.classList.add('m-py');
  const $ = <T extends HTMLElement>(s: string) => m.querySelector<T>(s)!, panel = $('.py-panel'), fx = embers($<HTMLCanvasElement>('.py-fx'));
  const close = () => { if (busy) return; fx.stop(); removeEventListener('resize', turn); G.closeModal(m); G.render(); };
  const turn = () => { $('.py').setAttribute('style', spot(SPOTS[innerWidth >= innerHeight ? 'wide' : 'tall'])); }; addEventListener('resize', turn);
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { if (choosing) { choosing = false; draw(); refocus('[data-choose]'); } else close(); } });
  $('[data-close]').onclick = close; $('[data-book]').onclick = () => { if (!busy) { sfx('tap'); openAshBook(); } };

  const refocus = (q: string) => (panel.querySelector<HTMLElement>(q) ?? $('.py-top h2')).focus({ preventScroll: true });
  const stage = (lit = flamesOf(heir)) => {
    const cap = flameCap(heir);
    $('.py-bowls').innerHTML = Array.from({ length: FLAMES }, (_, i) => `<span class="py-bowl b${i} ${i < lit ? 'lit' : i < cap ? '' : 'shut'}" style="left:var(--x${i});top:var(--y${i})">${i < lit ? `<img src="${ART}flame.webp${V}" alt="">` : ''}</span>`).join('');
    const b = $('.py-hero'); b.setAttribute('aria-label', `${shortName(heir.name)}, ${lit} of ${cap} flames`); b.className = `py-hero l${lit}`; b.innerHTML = G.img(G.heroCut(heir, false).replace(/^h-/, 'c-'), '', ''); G.bindArt(b); const pic = b.querySelector('img'); if (pic) castInto(pic, heir);
  };
  $('.py-hero').onclick = () => { if (!busy) { sfx('tap'); speak($('.py-pic'), heir, $('.py-hero img')); } };

  const draw = () => {
    armed = false; const name = esc(shortName(heir.name)), next = nextFlame(heir), have = Number(heir.fire ?? 0);
    if (choosing) {
      panel.innerHTML = `<div class="py-h"><h3>Who receives the fire</h3><button class="btn sm" data-back>Back</button></div>
        <div class="py-row" role="group" aria-label="Heroes at home">${S.heroes.filter(canTake).sort((a, b) => +!nextFlame(a) - +!nextFlame(b) || flamesOf(b) - flamesOf(a) || G.heroPower(b) - G.heroPower(a)).map(h => `<button data-heir="${h.id}" class="${nextFlame(h) ? '' : 'full'}" aria-pressed="${h === heir}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${esc(shortName(h.name))}, ${TIER[h.rarity]}, power ${G.heroPower(h)}, ${flamesOf(h)} of ${flameCap(h)} flames"><span>${faceImg(h)}</span><b>${esc(shortName(h.name))}</b>${flameRow(h)}<small>${nextFlame(h) ? TIER[h.rarity] : `${TIER[h.rarity]}, full`}</small></button>`).join('')}</div>
        <p class="py-n">A hero carries one flame at Common and one more with each rarity, up to five at Legendary.</p>`;
      panel.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => { choosing = false; draw(); refocus('[data-choose]'); };
      panel.querySelectorAll<HTMLButtonElement>('[data-heir]').forEach(b => b.onclick = () => { heir = S.heroes.find(h => h.id === b.dataset.heir)!; choosing = false; sel = new Set(); sfx('tap'); stage(); draw(); panel.querySelector<HTMLElement>('[data-pick], button')?.focus({ preventScroll: true }); });
      panel.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }); return;
    }
    if (crownWaits(heir)) { // v55: all the fire is there; the fifth flame itself takes Minisol
      const poor = glassBalance() < CROWN_GLASS;
      panel.innerHTML = `<div class="py-h"><h3>${name}</h3>${flameRow(heir)}<button class="btn sm" data-choose>Change</button></div>
        <p class="py-goal">The fifth flame is ready: <b>${FLAME[4].name}</b> ${FLAME[4].text} <span>+${FLAME[4].pow} power</span></p>
        <p class="py-n">${poor ? `It takes ${CROWN_GLASS} Minisol to light, and you have ${num(glassBalance())}. The fire waits for as long as you need.` : `It takes ${CROWN_GLASS} Minisol to light, and it burns for good.`}</p>
        <div class="py-act"><button class="btn primary big" data-crown>${poor ? 'Get Minisol' : 'Light the fifth flame'}${poor ? '' : chips({ glass: CROWN_GLASS })}</button></div>`;
      panel.querySelector<HTMLButtonElement>('[data-choose]')!.onclick = () => { choosing = true; sfx('tap'); draw(); };
      panel.querySelector<HTMLButtonElement>('[data-crown]')!.onclick = () => { if (poor) { close(); setTimeout(() => openPurse('minisol'), 220); return; } void crown(); }; return;
    }
    const pool = givers(heir), mine = pool.filter(h => sel.has(h.id)), add = tenth(mine.reduce((a, h) => a + fireFrom(heir, h), 0)), after = flamesAt(have + add, heir.rarity, heir.crown), lights = after - flamesOf(heir);
    const oath = S.heroes.filter(h => h !== heir && underOath(h)).length, span = next ? next.at - next.from : 1, pct = next ? (have - next.from) / span * 100 : 100, pct2 = next ? Math.min(100, (have + add - next.from) / span * 100) : 100;
    const give = next || tooMany(); /* v62: one too many has to go even when the fire lights nothing now; it stays with the heir */
    const need = next ? tenth(next.at - have) : 0, fee = mine.reduce((a, h) => a + BURN_GLASS[h.rarity], 0), poor = fee > glassBalance(), numbered = mine.filter(h => h.born).length, easy = pool.filter(h => h.rarity <= 2 && (!tooMany() || !lastToGo().has(h.id))), can = easy.reduce((a, h) => a + fireFrom(heir, h), 0) >= need, dear = [...mine].sort((a, b) => b.rarity - a.rarity)[0];
    const who = mine.find(h => h.id === lastPick) ?? mine[mine.length - 1], words = who ? `<blockquote class="py-last">\u201c${esc(lastWords(who))}\u201d <cite>${esc(fullName(who))}</cite>${mine.filter(h => gaveWord(h.born)).map(h => `<p class="py-word">You gave your word: never ${esc(fullName(h))}.</p>`).join('')}</blockquote>` : '';
    panel.innerHTML = `<div class="py-h"><h3>${name}</h3>${flameRow(heir)}<button class="btn sm" data-choose>Change</button></div>
      ${next ? `<p class="py-goal">Next flame: <b>${FLAME[next.n].name}</b> ${mine.length ? '' : FLAME[next.n].text} <span>+${FLAME[next.n].pow} power</span></p>
        <div class="py-bar" role="img" aria-label="${have - next.from} of ${span} fire to the ${nth[next.n]} flame"><i style="width:${pct2}%"></i><b style="width:${pct}%"></b></div>
        <p class="py-n">${add ? (lights ? `${lights > 1 ? `${lights} flames light` : `The ${nth[next.n]} flame lights`}${after < flameCap(heir) ? '' : `. ${name} then carries all a ${TIER[heir.rarity]} hero can`}.` : next.n === 4 && add >= need ? `That is all the fire it takes. Then ${CROWN_GLASS} Minisol light the fifth flame.` : `${num(tenth(need - add))} fire still to go after this.`) : pool.length ? `Burn heroes to give ${name} their fire. ${next.n === 4 && !heir.crown ? `${num(need)} more, and then ${CROWN_GLASS} Minisol light the fifth flame.` : `${num(need)} more lights the ${nth[next.n]} flame.`}` : `${num(need)} fire to the ${nth[next.n]} flame.`}</p>`
      : `<p class="py-goal">${flamesOf(heir) >= FLAMES ? `${name} is Eternal. No hero can carry more.` : `${name} carries all the fire a ${TIER[heir.rarity]} hero can. Raise ${name} to ${TIER[heir.rarity + 1]} to make room for the ${nth[flamesOf(heir)]} flame.`}</p>`}
      ${give && pool.length ? `<div class="py-h2">${words || '<h4>Who burns</h4>'}${next && pool.length > 1 && (can || mine.length) ? `<button class="btn sm ghost" data-fill>${add >= need || !can ? 'Clear' : 'Enough for a flame'}</button>` : ''}</div>
        <div class="py-row" role="group" aria-label="Who burns">${pool.map(h => { const f = fireFrom(heir, h), twin = !!heir.hid && heir.hid === h.hid; return `<button data-pick="${h.id}" aria-pressed="${sel.has(h.id)}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${esc(fullName(h))}, ${TIER[h.rarity]}, level ${h.lvl ?? 1}, gives ${f} fire${twin ? `, another ${esc(shortName(h.name))}, so the fire counts twice` : ''}"><span>${faceImg(h)}</span><b>${esc(shortName(h.name))}</b><small class="by">${esc(personFor(h)?.byname || (h.born ? `Number ${num(h.born.n)}` : firstAge(h) ? 'First age' : 'Founder'))}</small><small class="r">${TIER[h.rarity]}</small><small>${f} fire${twin ? ', twice' : ''}</small></button>`; }).join('')}</div>`
      : tooMany() ? '<p class="py-n">Nobody here can burn yet. Lift the oath on a hero\'s card, and that hero can be chosen here.</p>' : next ? `<p class="py-n">Nobody here can burn. Your three strongest are safe${oath ? `, and so ${oath === 1 ? 'is the one' : `are the ${oath}`} under oath` : ''}. New heroes come out of the Hero chest.</p>` : ''}
      ${fee ? `<p class="py-n py-fee${poor ? ' no' : ''}">${poor ? `A fire this rare also takes ${fee} Minisol, and you have ${num(glassBalance())}. Tap the button to see how to get more.` : `A fire this rare also takes ${fee} Minisol. You have ${num(glassBalance())}.`}</p>` : ''}
      ${give ? `<div class="py-act">${pool.length ? `<button class="btn big ${mine.length ? 'primary' : ''}" data-burn ${mine.length ? '' : 'disabled'}>${mine.length ? `Burn ${mine.length === 1 ? shortName(mine[0].name) : `${mine.length} heroes`} for ${add} fire${fee ? chips({ glass: fee }, { glass: glassBalance() }) : ''}` : 'Pick who burns'}</button>` : '<button class="btn primary big" data-temple>Go to the Temple</button>'}</div>
      ${mine.some(h => isMarshal(h.id)) ? '<p class="py-ash now">A Marshal of your squad is among them.</p>' : ''}
      <p class="py-ash ${mine.length ? 'now' : ''}">${mine.length ? `Gone for good. ${numbered ? `${numbered === 1 ? 'One number' : `${numbered} numbers`} of the ${num(POOL_ALL)} ${numbered === 1 ? 'goes' : 'go'} quiet for ever.` : `${mine.length === 1 ? 'This hero has' : 'They have'} no number, so the ${num(POOL_ALL)} stay as they are.`} Gear and half of their training stay.` : ashNumbers() ? `You have let ${num(ashNumbers())} of the ${num(POOL_ALL)} go quiet. No chest will ever bring ${ashNumbers() === 1 ? 'that one' : 'them'} back.` : 'Each number is one beat of the night the capital fell. Here a beat goes quiet, and whoever stands on the dais carries its fire.'}</p>` : `<div class="py-act">${flamesOf(heir) >= FLAMES ? '<button class="btn primary big" data-plate>Show this hero</button>' : `<button class="btn primary big" data-raise>Raise ${name}</button>`}</div>`}`;
    panel.querySelector<HTMLButtonElement>('[data-plate]')?.addEventListener('click', () => void import('./plate53').then(x => x.savePlate(heir)));
    panel.querySelector<HTMLButtonElement>('[data-raise]')?.addEventListener('click', () => { const id = heir.id; close(); setTimeout(() => { dispatchEvent(new CustomEvent('rf-hero', { detail: id })); setTimeout(() => document.querySelector('.sh16-hero .rz')?.scrollIntoView({ block: 'center' }), 60); }, 240); });
    panel.querySelectorAll<HTMLButtonElement>('[data-choose]').forEach(b => b.onclick = () => { choosing = true; sfx('tap'); draw(); });
    panel.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => { const id = b.dataset.pick!, x = panel.querySelector('.py-row')!.scrollLeft; if (sel.has(id)) sel.delete(id); else { sel.add(id); lastPick = id; } sfx('tap'); draw(); panel.querySelector('.py-row')!.scrollLeft = x; panel.querySelector<HTMLElement>(`[data-pick="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); });
    panel.querySelector<HTMLButtonElement>('[data-fill]')?.addEventListener('click', () => { if (add >= need || !can) sel.clear(); else { let f = 0; const take: CHero[] = []; for (const h of easy) { if (f >= need) break; take.push(h); f += fireFrom(heir, h); }
      for (const h of [...take]) { const v = fireFrom(heir, h); if (f - v >= need) { f -= v; take.splice(take.indexOf(h), 1); } } // nobody burns for nothing
      sel = new Set(take.map(h => h.id)); } sfx('tap'); draw(); panel.querySelector<HTMLElement>('[data-fill]')?.focus({ preventScroll: true }); });
    panel.querySelector<HTMLButtonElement>('[data-temple]')?.addEventListener('click', () => { close(); setTimeout(() => G.go('chests'), 220); });
    panel.querySelector<HTMLButtonElement>('[data-burn]')?.addEventListener('click', e => {
      const b = e.currentTarget as HTMLButtonElement;
      if (poor) { close(); setTimeout(() => openPurse('minisol'), 220); return; }
      // a Mythic or a Legendary is named, and its second tap counts only after a breath
      if (!armed) { armed = true; ready = performance.now() + (dear.rarity >= 3 ? 900 : 250); b.classList.add('sure'); b.innerHTML = dear.rarity >= 3 ? `Burn ${esc(shortName(dear.name))}, a ${TIER[dear.rarity]}? Tap again` : 'Tap again, gone for good'; sfx('alert'); return; }
      if (performance.now() < ready) return;
      void burn(mine);
    });
  };

  /** v55: the fifth flame, paid in Minisol. Saved before the show, like every burning. */
  async function crown() {
    if (busy || !crownWaits(heir) || !spendGlass(CROWN_GLASS, 'fifth_flame')) return; busy = true; heir.crown = true; G.save(); track('fifth_flame', {});
    note('flame', { name: fullName(heir), born: heir.born }, { flame: FLAME[4].name }); sfx('flame'); sfx('epic');
    panel.innerHTML = `<div class="py-done"><h3>${esc(shortName(heir.name))} is Eternal</h3><p><b>${FLAME[4].name}.</b> ${FLAME[4].text} Power ${num(G.heroPower(heir))}.</p><div class="py-act"><button class="btn primary big" data-on>Continue</button></div></div>`;
    if (!reduced()) { const f = $('.py-hero').getBoundingClientRect(), q = m.querySelector('.b4')?.getBoundingClientRect(); if (q) await fx.shoot({ x: f.left + f.width / 2, y: f.top + f.height * 0.38 }, { x: q.left, y: q.top - innerHeight * 0.03 }); }
    stage(FLAMES); busy = false; const on = panel.querySelector<HTMLButtonElement>('[data-on]')!; on.onclick = () => { sfx('tap'); draw(); refocus('[data-plate], [data-choose]'); }; on.focus({ preventScroll: true });
  }
  async function burn(list: CHero[]) {
    // Everything is checked and saved before the show: closing the page halfway through changes nothing.
    const now = givers(heir), gone = list.filter(h => now.includes(h)); const fee = gone.reduce((a, h) => a + BURN_GLASS[h.rarity], 0); if (busy || !gone.length || gone.length !== list.length || (fee && !spendGlass(fee, 'pyre_burn'))) { sel.clear(); draw(); return; }
    busy = true; const was = flamesOf(heir), add = tenth(gone.reduce((a, h) => a + fireFrom(heir, h), 0)), back = refundOf(gone), faces = [...panel.querySelectorAll<HTMLElement>('[data-pick][aria-pressed="true"] img')].map(x => ({ img: x as HTMLImageElement, r: x.getBoundingClientRect() }));
    heir.fire = tenth(Number(heir.fire ?? 0) + add); if (heir.keep === false) delete heir.keep; /* whoever carries fire is under oath again */ toAsh(gone, heir, gone.map(h => BURN_GLASS[h.rarity])); const ids = new Set(gone.map(h => h.id)); S.heroes = S.heroes.filter(h => !ids.has(h.id)); S.gold += Math.round(back.gold); S.dust = (S.dust ?? 0) + Math.round(back.dust); G.save(); sel.clear();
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
    panel.innerHTML = `<div class="py-done"><h3>${lit >= FLAMES && was < FLAMES ? `${esc(shortName(heir.name))} is Eternal` : lit > was ? `${lit - was > 1 ? `${lit - was} flames light` : `The ${nth[lit - 1]} flame lights`}` : `${add} fire taken in`}</h3>
      <p>${lit > was ? `<b>${FLAME[lit - 1].name}.</b> ${FLAME[lit - 1].text} Power ${num(G.heroPower(heir))}.` : (n => n ? `${num(tenth(n.at - (heir.fire ?? 0)))} fire to the ${nth[n.n]} flame.` : '')(crownWaits(heir) ? null : nextFlame(heir))}${crownWaits(heir) ? 'All the fire for the fifth flame is here. Light it when you are ready.' : ''}</p>
      ${sad && MOURN[sad] ? `<blockquote class="py-last">\u201c${esc(MOURN[sad])}\u201d <cite>${esc(shortName(HEROES.find(h => h.id === sad)!.name))}, at your base</cite></blockquote>` : ''}<p class="py-kin">${esc(shortName(heir.name))} now carries the fire of ${esc(tail)}. ${one ? 'The name stands' : 'All the names stand'} in the book of ash. ${back.gold ? `${num(Math.round(back.gold))} gold and ${num(Math.round(back.dust))} dust came back from training.` : ''}</p>
      <div class="py-act"><button class="btn primary big" data-on>Continue</button></div></div>`;
    panel.inert = false; panel.classList.remove('gone'); busy = false; const on = panel.querySelector<HTMLButtonElement>('[data-on]')!; on.onclick = () => { sfx('tap'); draw(); refocus('[data-pick], [data-plate], [data-raise], [data-temple]'); }; on.focus({ preventScroll: true });
  }
  stage(); draw(); G.bindArt(m);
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
