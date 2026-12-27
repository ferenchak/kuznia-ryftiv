// v82: the sheet of the far side. Rules: far81.ts; main.ts starts the run (RunDeps).
//
// Design plan. It answers "where now, and am I strong enough", in the frame a player knows from every run (runsetup.ts, hallpage73.ts).
// What is its own: the world's painting is turned over, left for right, under a cold violet light, since this is the same place from behind;
// and the six stars hang on one chain that is drawn gold as far as the anchors hold. That chain is the one loud thing here.
// Under a star with an anchor stand its five worlds, each with two marks. Under the next star stands its price, and then it is the orange button.
//   ( painting turned over, hero, name of the world )
//   o--o--o..o..o..o   the chain of six stars
//   [w1][w2][w3][w4][w5]   what its two marks pay, the two laws, heroes, power, [Enter the far side]
import { bindRest, payOf, restBox, restMarks } from './rest62';
import { heroCut, img } from './cards';
import { TIER_COLOR } from './data';
import { boltIcon, glassIcon } from './econ';
import { canRun, energy, energyCap, energySheet, msUntil, RUN_COST } from './energy';
import { ICON, svg } from './icons';
import { faceImg } from './avatars';
import { G } from './ctx';
import { floorRooms } from './rooms';
import { S, save } from './state';
import { sfx } from './sound';
import { ANCHOR, ANCHOR_GOLD, anchors, anchorState, dropAnchor, farAsk, farMarks, farNext, farPay, type FarPay, farWorld, FAR_ROOM, MARKS_ON, marksOf, starMarks, starOf, STAR_PRIZE, STARS, sunOf, worldOf } from './far81';
import { LAST_WORLD, PER_SYSTEM, SYSTEMS, worldShard } from './worlds';
import type { RunDeps } from './runsetup';
import './halls73.css';
import './far81.css';

const num = (n: number) => n.toLocaleString('en'), LAUREL = '/img/v55/laurel.webp?v=1', starPic = (i: number) => `/img/v50/${sunOf(i).id}-star.webp?v=1`;
const pips = (n: number) => `<span class="h73-pips" aria-hidden="true">${[0, 1].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

export function farSheet(d: RunDeps, at: { n?: number } = {}) {
  if (document.querySelector('.holdpick')) return; const pool = d.heroes(); let lead = d.lead(), n = at.n ?? farNext();
  // a star that could be anchored now is shown first, unless the player comes back to a world
  let star = !anchors() ? 0 : at.n === undefined && anchors() < STARS && anchorState(anchors()) === 'ready' ? anchors() : starOf(n);
  const close = () => d.closeModal(m), inStar = (s: number) => { for (let k = 0; k < PER_SYSTEM; k++) if (marksOf(s * PER_SYSTEM + k + 1) < 2) return s * PER_SYSTEM + k + 1; return s * PER_SYSTEM + 1; };

  const say = (i: number) => { const st = anchorState(i); return st === 'done' ? `${starMarks(i)} of 10 marks` : st === 'far' ? 'Too far for the chain' : `Anchor: ${num(ANCHOR[i])} gold`; };
  const ring = () => Math.floor(star / SYSTEMS.length);
  /** The second ring shows itself once the last star of the first one can hold the chain further. */
  const rings = () => anchors() < SYSTEMS.length ? '' : `<div class="f81-rings" role="group" aria-label="Ring of stars">${['First ring', 'Second ring'].map((t, k) => `<button data-ring="${k}" aria-pressed="${k === ring()}" class="${k === ring() ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const chain = () => rings() + `<div class="f81-chain" role="listbox" aria-label="The six stars">${SYSTEMS.map((s, k) => [s, k + 6 * ring()] as const).map(([s, i]) => `<button role="option" class="${i < anchors() ? 'held' : i === anchors() ? 'next' : 'far'} ${i === star ? 'on' : ''}" data-star="${i}" aria-selected="${i === star}" aria-label="${s.name}: ${say(i)}"><img src="${starPic(i)}" alt="" width="44" height="44" decoding="async"><small>${i < anchors() ? `${starMarks(i)}/10` : `<i class="coin"></i>${ANCHOR[i] / 1000}k`}</small></button>`).join('')}</div>`;
  const road = () => `<div class="h73-road f81-road"><p><b>${farMarks(ring())} of ${2 * LAST_WORLD} marks</b><span>A Hero chest for all of them</span></p><i class="h73-bar"><u style="width:${farMarks(ring()) / (2 * LAST_WORLD) * 100}%"></u></i></div>`;

  const anchorHTML = () => {
    const s = sunOf(star), st = anchorState(star), cost = ANCHOR[star], first = !anchors(), gain = `${Math.round(ANCHOR_GOLD * 100)}%`;
    const why = st === 'far' ? `The chain goes from star to star. Anchor ${sunOf(star - 1).name} first.` : st === 'marks' ? `Win ${MARKS_ON} marks under ${sunOf(star - 1).name} first. You have ${starMarks(star - 1)}.` : st === 'gold' ? `You have ${num(S.gold)} of ${num(cost)} gold.` : '';
    return `<div class="h73-a"><div class="rs40-stage f81-stage" style="--fl:url('${d.floorImg(worldOf(star * PER_SYSTEM + 1))}')"><img class="f81-star" src="${starPic(star)}" alt=""><h2>${s.name}</h2></div>${chain()}</div>
      <div class="h73-b"><p class="rs40-line">${first ? 'You drove the Rift out of thirty worlds, and it grew back on their far side. Drop an anchor at a star and the chain of your Keep will hold there. Then clear its worlds once more.' : `An anchor here opens the far side of its five worlds. ${farWorld(star * PER_SYSTEM + 1).starText}`}</p>
      <p class="f81-gain">Every anchor also adds ${gain} to the gold of all your runs, for good.</p>${why ? `<p class="h73-shut">${why}</p>` : ''}${first ? '' : road()}</div>
      <div class="rs40-go"><button class="btn ${st === 'ready' ? 'primary' : ''} big" id="fanchor" ${st === 'ready' ? '' : 'disabled'}>Drop the anchor<small><i class="coin"></i>${num(cost)} gold</small></button></div>`;
  };
  const worldHTML = () => {
    const w = farWorld(n), got = marksOf(n), ask = farAsk(n), have = lead ? d.heroPower(lead) : 0, low = have < ask * .98, hard = ask / Math.max(1, have);
    const pay = (p: FarPay) => `<span class="f81-pay"><span><i class="dust"></i>${num(p.dust)}<em class="sr-only"> dust</em></span><span><img src="${LAUREL}" width="18" height="18" alt="Laurels">${p.laurels}</span>${p.glass ? `<span>${glassIcon(17)}${p.glass}<em class="sr-only"> Minisol</em></span>` : ''}</span>`;
    const tough = !low ? '<span>strong enough</span>' : `<span>${hard >= 6 ? 'foes far too tough' : `foes ${Math.max(1.1, hard).toFixed(1)} times tougher`}</span>`;
    const go = !lead ? '<div class="rs40-go"><p class="h73-shut">All your heroes are away on raids. Wait for one to come back.</p></div>'
      : `<div class="rs40-go"><p class="h73-ready ${low ? 'low' : ''}"><b>${num(have)} of ${num(ask)} power</b>${tough}</p><button class="btn primary big" id="hgo">${canRun() ? 'Enter the far side' : `${RUN_COST} energy in ${d.fmtLeft(msUntil())}`}<small>${boltIcon(14)}${RUN_COST} of your ${energy()}/${energyCap()}</small></button></div>`;
    return `<div class="h73-a"><div class="rs40-stage f81-stage" style="--fl:url('${d.floorImg(worldOf(n))}');--tc:${TIER_COLOR[lead?.rarity ?? 0]}">${lead ? img(heroCut(lead, false), 'rs40-hero', '') : ''}<h2>${w.name}</h2></div>${chain()}
      <p class="f81-need">Power each world asks for</p><div class="f81-worlds" role="radiogroup" aria-label="${sunOf(star).name}">${Array.from({ length: PER_SYSTEM }, (_, k) => star * PER_SYSTEM + k + 1).map(i => `<button role="radio" class="${i === n ? 'on' : ''} ${marksOf(i) === 2 ? 'full' : ''}" aria-checked="${i === n}" data-w="${i}" aria-label="${farWorld(i).name}, ${num(farAsk(i))} power, ${marksOf(i)} of 2 marks"><img src="${worldShard(worldOf(i), true)}" alt="" width="46" height="46" decoding="async"><b>${num(farAsk(i))}</b>${pips(marksOf(i))}</button>`).join('')}</div></div>
      <div class="h73-b"><ul class="f81-aim">${[`Room ${FAR_ROOM}`, `The guardian, room ${floorRooms(false)}`].map((t, k) => `<li class="${k < got ? 'won' : k === got ? 'now' : ''}"><i aria-hidden="true">${k < got ? '✓' : ''}</i><b>${t}</b>${k < got ? '<span>Marked</span>' : pay(farPay(n, k))}</li>`).join('')}</ul>${got > 1 ? '<p class="h73-tip">Both marks are yours. Rooms here still pay 20% more gold.</p>' : ''}
      <p class="rs40-line">${w.starText} ${w.ownText}</p>
      ${starMarks(star) < 10 ? `<p class="h73-tip">All ten marks of this star also bring ${STAR_PRIZE.shards} key shards and a Gear chest.</p>` : ''}
      ${lead ? `<div class="hp-row" role="listbox" aria-label="Who goes">${pool.map(h => `<button role="option" class="hp-h t${h.rarity} ${h === lead ? 'on' : ''}" data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${h.name}, power ${d.heroPower(h)}" aria-selected="${h === lead}">${faceImg(h)}<b>${d.heroPower(h)}</b>${restMarks(h)}</button>`).join('')}</div>${payOf(lead) < 1 ? restBox(lead) : ''}` : ''}${road()}</div>${go}`;
  };

  const draw = () => {
    m.innerHTML = `<div class="panel holdpick rs40 h73 f81"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button><h2 class="f81-t">The far side</h2>${star < anchors() ? worldHTML() : anchorHTML()}</div>`; d.bindArt(m);
    const again = (back: string) => { const q = (s: string) => m.querySelector<HTMLElement>(s), a = q('.hp-row')?.scrollLeft ?? 0, top = q('.panel')!.scrollTop; draw(); const h = q('.hp-row'); if (h) h.scrollLeft = a; q('.panel')!.scrollTop = top; q(back)?.focus({ preventScroll: true }); };
    const on = (sel: string, run: (b: HTMLButtonElement) => string) => m.querySelectorAll<HTMLButtonElement>(sel).forEach(b => b.onclick = () => { sfx('tap'); again(run(b)); });
    on('[data-star]', b => { star = +b.dataset.star!; if (star < anchors() && starOf(n) !== star) n = inStar(star); return `[data-star="${star}"]`; });
    on('[data-ring]', b => { const k = +b.dataset.ring!; star = k ? Math.min(STARS - 1, Math.max(SYSTEMS.length, anchors() - (anchorState(anchors()) === 'ready' ? 0 : 1))) : Math.min(SYSTEMS.length, anchors()) - 1; if (star < anchors()) n = inStar(star); return `[data-ring="${k}"]`; });
    on('[data-w]', b => { n = +b.dataset.w!; return `[data-w="${n}"]`; });
    on('[data-h]', b => { lead = pool.find(x => x.id === b.dataset.h)!; d.hold().last = lead.id; save(); return `[data-h="${lead.id}"]`; });
    bindRest(m, h => again(`[data-h="${h.id}"]`));
    m.querySelector('#hx')!.addEventListener('click', close);
    m.querySelector('#fanchor')?.addEventListener('click', () => { if (!dropAnchor(star)) return; sfx('epic'); n = inStar(star); G.render(); again('#hgo'); m.querySelector('.f81-chain .on')?.classList.add('drop'); G.toast(`The anchor holds at ${sunOf(star).name}. All your runs bring ${Math.round(ANCHOR_GOLD * 100)}% more gold.`, 'epic'); }, { once: true });
    m.querySelector('#hgo')?.addEventListener('click', () => { const h = lead!, hall = { no: 0, week: 0, k: 0, far: n }; close(); if (!canRun()) energySheet({ practise: () => d.start(h, LAST_WORLD, true, false, 'hall', hall) }); else d.start(h, LAST_WORLD, false, false, 'hall', hall); });
  };
  const m = d.modal(''); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  draw(); requestAnimationFrame(() => (m.querySelector<HTMLElement>('#hgo, #fanchor:not(:disabled)') ?? m.querySelector<HTMLElement>('#hx'))?.focus({ preventScroll: true }));
}
