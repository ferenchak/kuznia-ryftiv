// v59: the squad screen, first under Heroes. Design plan.
// One picture: the five stand in the hall in the order they fight, two in front and three behind, so the order needs no explaining. A tap
// on one lights the ring at their feet and shows, below, their soldiers and what the next level of the barracks brings.
// Palette: night #0b0d14, bone #f3e6c8, old gold #d9ae5b, ring light #3fe6ff. Type: Almendra for names, Exo 2 for the rest.
// Motion: the chosen one steps forward, nothing else moves.
//   phone            Squad power 191        wide: the stage on the left, the barracks on the right
//     o    o    o     (places 3 4 5)
//       O     O       (places 1 2)
//   Bor Anvilson       64   [Gear][Card]
//   Hammer Guard, 3 of 10   [ Raise to 4 ]
import { roll } from './answer69';
import { G, type CHero } from './ctx';
import { CLASSES, ELEMENTS, RARITY, shortName, TIER, TIER_COLOR } from './data';
import { castHTML } from './cast';
import { faceImg } from './avatars';
import { roomSrc } from './rooms47';
import { closeBtn, esc, sheet } from './grid';
import { sfx } from './sound';
import { track } from './analytics';
import { arrange, canArrange, dismiss, doesText, drilling, five, grade, GRADES, guardMax, GUARD_POWER, guardCheck, guardLevel, place, PLACES, placesOpen, raiseGuard, room, squadPower, TROOPS } from './five59';
import { lackText, roleMark, roleOf, rowText } from './roles60';
import { inRow } from './clash5';
import { bindRest, restBox } from './rest62';
import { nextSeat, seated, tooMany } from './calling';
import { openPyre } from './pyre';
import { fmtLeft } from './econ';
import { oreFor, STOKE, stoke, stokesLeft } from './econ55';
import { bindRoad, callMark, roadBox, roadDue, roadUp } from './lands65';
import { bindLevel, hallStep, levelBox, levelLack } from './levelup69';
import './squad59.css';

let sel = '';
/** v131: the squad was opened from the arena, so a way back stands over the stage until the player goes anywhere else. */
let back = false;
export const wayBack = (on: boolean) => { back = on; };
const backBtn = () => back ? '<button class="btn sm sq-back" id="sq-back">Back to the arena</button>' : '';
export const lookAtMarshal = (id: string) => { sel = id; };
const num = (n: number) => n.toLocaleString('en');
const away = (h: CHero) => G.onExped(h.id) ? ', on a raid now' : '';

export function squadHTML(): string {
  const l = five(); if (!l.length) return ''; const h = l.find(x => x.id === sel) ?? l[0]; sel = h.id;
  const spot = (i: number) => { const x = l[i]; return x ? `<button class="sq-p p${i}" id="sq-${i}" data-m="${esc(x.id)}" aria-pressed="${x === h}" style="--tc:${TIER_COLOR[x.rarity]}" data-fig="${x.id}" aria-label="${i < 2 ? 'Front row' : 'Back row'}: ${esc(shortName(x.name))}, ${TIER[x.rarity]} ${CLASSES[x.cls].name}, ${roleOf(x.cls).name.toLowerCase()}, level ${x.lvl ?? 1}, power ${G.heroPower(x)}${away(x)}"><span class="sq-ring" aria-hidden="true"></span>${castHTML(x, 'big', 'sq-cut')}<span class="sq-tag">${roleMark(x.cls)}<b>${esc(shortName(x.name))}</b><em>${num(G.heroPower(x))}</em>${callMark(x)}</span></button>`
    : i === l.length && i < room() ? `<button class="sq-p p${i} free" id="sq-${i}" data-free="${i}"><span class="sq-ring" aria-hidden="true"></span><span class="sq-plus" aria-hidden="true"></span><span class="sq-tag"><b>Free place</b></span></button>` : `<span class="sq-p p${i} shut" aria-hidden="true"><span class="sq-ring"></span></span>`; };
  return `<section class="sq59" aria-label="Your squad">
    <div class="sq-stage"><div class="sq-room" aria-hidden="true"><picture><source media="(orientation: landscape) and (max-height: 500px)" srcset="${roomSrc('heroes', true)}"><img src="${roomSrc('heroes', false)}" alt="" decoding="sync"></picture></div>
      <p class="sq-sum">Squad power <b>${num(squadPower())}</b></p>${backBtn()}
      <div class="sq-rows">${[2, 3, 4, 0, 1].map(spot).join('')}</div></div>
    <div class="sq-side">${tooMany() ? `<div class="sq-over"><p><b>You have ${seated().length} heroes and ${placesOpen()} places.</b> Choose who leaves. Another hero takes their fire. Until then no Hero chest opens.</p><button class="btn primary" data-sq="pyre">Choose who leaves</button></div>` : ''}${panel(h, l.length, l.indexOf(h))}
      <p class="sq-note">${l.length < placesOpen() ? 'A place is free. New Marshals answer the Hero chest in the Temple.' : l.length < PLACES ? `The next place opens at Keep level ${nextSeat()}.` : lackText(l) || 'Five Marshals lead your squad, and there is never a sixth.'} The two in front take the blows first.</p>${canArrange() ? '<button class="btn ghost sm" data-sq="order">Place them by role</button>' : ''}</div></section>`;
}
function panel(h: CHero, n: number, at: number): string {
  const t = TROOPS[h.cls], lv = guardLevel(h), g = grade(h), c = guardCheck(h), job = drilling(h), next = GRADES.find(x => x > lv), S = G.S, ore = c.cost.ore, el = ELEMENTS[t.ore];
  const lack = c.why === 'hall' ? 'Raise the Hall of Oaths first' : c.why === 'gold' ? `${num(c.cost.gold - S.gold)} more gold needed` : c.why === 'dust' ? `${num(c.cost.dust - (S.dust ?? 0))} more dust needed` : c.why === 'ore' && ore ? `${ore[1] - c.have} more ${RARITY[ore[0]].toLowerCase()} ${el.name.toLowerCase()} needed` : '';
  // v152: one orange button on the page. When the purse is short for a level, the barracks leads if it can be raised, else the way to a run, and that way is shown once.
  const short = levelLack(h), lead = !!short && !c.why && !job && !roadDue(h) && !(short === 'hall' && G.canBuild(hallStep())), toRift = !!short && !lead && !roadDue(h) ? '' : '<button class="btn sm" data-sq="run">Start a run</button>';
  const road = roadBox(h), due = roadDue(h); // v157: a reward that waits stands above the lock, in sight on a short phone
  // what the next level changes, as numbers: power, and at a gold mark what the soldiers do
  const num1 = (k: number) => doesText(h.cls, k).match(/\d+%/)?.[0] ?? String(Math.round(t.step * Math.max(1, k)));
  const gain = `<p class="sq-gain"><span><small>Power</small> ${lv * GUARD_POWER}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1l6 5-6 5"/></svg><b>${c.next * GUARD_POWER}</b></span>${lv && next === c.next ? `<span>${num1(g)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1l6 5-6 5"/></svg><b>${num1(g + 1)}</b></span>` : ''}</p>`;
  return `<div class="sq-who"><h2>${esc(h.name)}</h2><p>${roleOf(h.cls).name}, ${CLASSES[h.cls].name.toLowerCase()}, level ${h.lvl ?? 1}</p><b class="sq-pw"><span data-pw="${h.id}">${num(G.heroPower(h))}</span><small>Power</small></b></div>
    ${n > 2 && !inRow(h.cls, at) ? `<p class="sq-row off">${roleMark(h.cls)}${rowText(h.cls, at)}</p>` : ''}
    ${due ? road : ''}${levelBox(h, !lead && !roadDue(h), !roadDue(h))}
    <div class="sq-do"><button class="btn" data-sq="card">Skills</button><button class="btn" data-sq="gear">Gear</button><button class="btn" data-sq="swap">${n > 1 || G.S.heroes.length > 1 ? 'Swap' : 'Order'}</button></div>
    ${restBox(h)}
    ${!due && roadUp(h) ? road : ''}<div class="sq-bar"><h3>${lv ? 'Barracks' : 'Build the barracks'}</h3>
      <div class="sq-men" role="img" aria-label="${t.name}, level ${lv} of ${guardMax()}">${Array.from({ length: Math.min(10, guardMax() - 10 * Math.floor(Math.min(lv, guardMax() - 1) / 10)) }, (_, k) => k + 10 * Math.floor(Math.min(lv, guardMax() - 1) / 10)).map(i => `<i class="${i < lv ? 'on' : ''}${GRADES.includes(i + 1) || i + 1 === guardMax() ? ' g' : ''}">${i + 1}</i>`).join('')}</div>
      <p class="sq-does"><b>${t.name}.</b> ${doesText(h.cls, g)}</p>
      ${job ? `<p class="sq-next">Level ${c.next} is in training and stands ready in <b id="sq-left">${fmtLeft(job.ends - Date.now())}</b>.</p>${stokesLeft() ? `<button class="btn" data-sq="stoke" ${oreFor(STOKE.ore) ? '' : 'aria-disabled="true"'}>Burn ore worth ${STOKE.ore}<small>30 minutes sooner, ${stokesLeft()} left today</small></button>` : ''}`
        : c.why === 'max' ? '<p class="sq-next">The barracks is full. The next season opens ten more levels.</p>' : `${gain}
      <button class="btn ${lead ? 'primary' : ''} big" data-sq="guard" ${c.why && c.why !== 'hall' ? 'aria-disabled="true"' : ''}>${c.why === 'hall' ? 'Go to the Hall of Oaths' : lv ? `Raise to level ${c.next}` : 'Build'}<small class="sq-cost"><span><i class="coin"></i>${num(c.cost.gold)}</span><span><i class="dust"></i>${num(c.cost.dust)}</span>${ore ? `<span><i class="sq-ore" style="--c:${el.color}"></i>${ore[1]} ${RARITY[ore[0]].toLowerCase()} ${el.name.toLowerCase()}</span>` : ''}</small></button>${lack ? `<div class="sq-lack"><span>${lack}</span>${c.why === 'hall' ? '' : toRift}</div>` : ''}`}</div>
    ${due || roadUp(h) ? '' : road}`;
}
/** v140: the new one steps onto the floor and the squad's power counts up to what it is now. */
function stepIn(was: number) {
  roll(document.querySelector('.sq-sum b'), was, squadPower());
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelector(`.sq-p[data-m="${CSS.escape(sel)}"] .sq-cut`)?.animate([{ opacity: 0, translate: '-50% -26px' }, { opacity: 1, translate: '-50% 0' }], { duration: 320, easing: 'cubic-bezier(.3, 0, .5, 1)' });
}
/** Who stands in this place: the four others change places with the one here, anyone from the bench takes it over. */
function choose(at: number) {
  const { close } = sheet('sq59p', () => { const l = five(), here = l[at], inFive = new Set(l.map(h => h.id)), pw = new Map(G.S.heroes.map(h => [h.id, G.heroPower(h)]));
    const fits = (h: CHero) => +inRow(h.cls, at);
    const rest = G.S.heroes.filter(h => h !== here && !h.hire && !G.listed(h.id) && (here || !inFive.has(h.id))).sort((a, b) => +inFive.has(b.id) - +inFive.has(a.id) || fits(b) - fits(a) || pw.get(b.id)! - pw.get(a.id)!);
    const row = (h: CHero, i: number) => { const m = inFive.has(h.id); return `<li style="--tc:${TIER_COLOR[h.rarity]}"><span class="ar-face">${faceImg(h)}</span><div><b>${esc(shortName(h.name))}</b><small class="role60">${roleMark(h.cls)}${roleOf(h.cls).name}</small></div><strong class="sq-pwr" aria-label="Power ${num(pw.get(h.id)!)}">${num(pw.get(h.id)!)}</strong><button class="btn sm ${m ? 'sq-swap' : !i && !here ? 'primary' : ''}" data-put="${esc(h.id)}" aria-label="${m && here ? `Change places with ${esc(shortName(h.name))}` : `Put ${esc(shortName(h.name))} here`}">${m ? '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 8h14l-4-4M20 16H6l4 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : 'Put here'}</button></li>`; };
    return `${closeBtn()}<div class="sh16-body ar-pick"><h2>${at < 2 ? 'A place in front' : 'A place behind'}</h2><p class="sh16-line">${at < 2 ? 'Best for a tank' : 'Best for damage and support'}</p>
      <ul>${rest.map(row).join('')}</ul>${rest.length ? '' : '<p class="sh16-line">You have no other hero yet. The next one answers a Hero chest.</p>'}${here && l.length > 1 ? `<div class="sh16-act row"><button class="btn ghost" data-off>Leave the place empty</button></div>` : ''}</div>`; }, m => {
    m.querySelectorAll<HTMLButtonElement>('[data-put]').forEach(b => b.onclick = () => { const was = squadPower(); if (!place(b.dataset.put!, at)) return; sel = b.dataset.put!; sfx('good'); track('marshal_placed', { place: at + 1 }); close(); G.render(); stepIn(was); });
    requestAnimationFrame(() => m.querySelector<HTMLElement>('[data-put].primary')?.focus());
    const off = m.querySelector<HTMLButtonElement>('[data-off]'); if (off) off.onclick = () => { const h = five()[at]; if (h && dismiss(h.id)) { sfx('tap'); sel = ''; close(); G.render(); } };
  });
}
export function bindSquad(app: HTMLElement, on: { card(id: string): void; gear(id: string): void }) {
  const root = app.querySelector<HTMLElement>('.sq59'); if (!root) return; const me = () => five().find(x => x.id === sel);
  root.querySelector<HTMLButtonElement>('#sq-back')?.addEventListener('click', () => { sfx('tap'); G.go('arena'); });
  root.querySelectorAll<HTMLButtonElement>('[data-m]').forEach(b => b.onclick = () => { if (sel === b.dataset.m) { on.card(sel); return; } sel = b.dataset.m!; sfx('tap'); G.render(); });
  root.querySelectorAll<HTMLButtonElement>('[data-free]').forEach(b => b.onclick = () => { sfx('tap'); choose(+b.dataset.free!); });
  const act = (k: string, f: (h: CHero) => void) => root.querySelector<HTMLButtonElement>(`[data-sq="${k}"]`)?.addEventListener('click', () => { const h = me(); if (h) f(h); });
  act('card', h => on.card(h.id)); act('gear', h => on.gear(h.id)); act('order', () => { if (arrange()) { sfx('good'); G.toast('Tanks stand in front, the others behind.', 'ok'); G.render(); } }); act('swap', h => { sfx('tap'); choose(five().indexOf(h)); });
  bindLevel(root, me()!, () => G.render(), id => G.buildingSheet(id)); act('run', () => { sfx('tap'); G.go('rift'); }); act('pyre', () => { sfx('tap'); openPyre(); }); bindRest(root, () => G.render()); bindRoad(root, me(), () => G.render());
  act('stoke', h => { const j = drilling(h); if (!j || !stoke(j, TROOPS[h.cls].ore)) { sfx('bad'); if (j && !oreFor(STOKE.ore)) G.toast('There is not enough ore to burn. Runs and raids bring more.', 'warn'); return; } G.save(); sfx('hit'); track('works_stoked', { building: 'barracks', left: stokesLeft() }); G.render(); });
  // the time that is left moves on by itself, and the page turns once when the soldiers are ready
  const left = root.querySelector<HTMLElement>('#sq-left'); if (left) { const t = setInterval(() => { if (!left.isConnected) { clearInterval(t); return; } const h = me(), j = h && drilling(h); if (j) left.textContent = fmtLeft(j.ends - Date.now()); else { clearInterval(t); G.render(); } }, 5000); }
  act('guard', h => { const c = guardCheck(h); if (c.why === 'hall') { sfx('tap'); G.buildingSheet('hall'); return; }
    if (!raiseGuard(h)) { sfx('bad'); return; } sfx('good'); track('barracks_raised', { cls: h.cls, level: guardLevel(h) + 1 }); G.toast(`${TROOPS[h.cls].name} of ${shortName(h.name)} are in training.`, 'ok'); G.render(); });
}
