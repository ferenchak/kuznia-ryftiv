// v73: the sheet of the season: its thirteen halls and its twelve great goals. Rules: halls73.ts; main.ts starts the run (RunDeps).
//
// Design plan. The sheet answers "what is new this week, and am I strong enough". It borrows the one a player knows from every run
// (runsetup.ts): the hall's own painting with the hero in it, who goes, the power line, one orange button. New is a row of thirteen
// stones, one a week: they are numbered because they do come in that order, and each carries its three seals as wax drops.
// The second tab is a plain list: what is counted, how far, what the next step brings. A step that can be taken stands on top.
// Palette and type are the game's. The loud thing is the painting; motion only as the answer to a "Take".
//   [ Halls | Season goals ]
//   ( painting, hero, name of the hall )
//   (1)(2)(3)(4)...(13)   its law, a word of advice
//   [first seal 90][second 150][third 210]   heroes   power line   [Enter the hall]
import { bindRest, payOf, restBox, restMarks } from './rest62';
import { heroCut, img } from './cards';
import { TIER_COLOR } from './data';
import { boltIcon, glassIcon } from './econ';
import { canRun, energy, energyCap, energySheet, msUntil, RUN_COST } from './energy';
import { ICON, svg } from './icons';
import { faceImg } from './avatars';
import { G } from './ctx';
import { floorRooms, needPower } from './rooms';
import { S, save } from './state';
import { sfx } from './sound';
import { SHARD_PIC } from './keys62';
import { askOf, foesOf73, goals73, halls73, lateGifts, ready73, ROAD73, type Gift73, SEAL, STEP, takeGoal, type GoalId, type GoalNow, type HallNow } from './halls73';
import type { RunDeps } from './runsetup';
import './halls73.css';

const num = (n: number) => n.toLocaleString('en'), LAUREL = '/img/v55/laurel.webp?v=1', CHECK = '<path d="M5 12.5l4.5 4.5L19 7"/>', GO = '<path d="M9 6l6 6-6 6"/>';
const day = (d: Date) => d.toLocaleDateString(document.documentElement.lang || 'en', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const SEAL_NAME = ['First seal', 'Second seal', 'Third seal'];
const giftPic = (g: Gift73, s: number) => g.glass ? glassIcon(s) : `<img src="${g.shards ? SHARD_PIC : g.dust ? '/img/v44/r-dust.webp?v=1' : `/img/v44/chest-${g.chest}-s.webp?v=1`}" width="${s}" height="${s}" alt="">`;
/** v109: the season's pass. The next gift stands large on the left, all twelve as marks along the line, the three great ones as pictures. */
function roadHTML(seals: number, got: boolean[]) {
  const i = got.findIndex(x => !x), next = ROAD73[i], left = next ? next.at - seals : 0;
  return `<div class="h73-road"><div class="h73-next">${next ? `<i>${giftPic(next, 44)}</i><p><b>${next.what}</b><span>in ${left} ${left === 1 ? 'seal' : 'seals'}</span></p>` : '<p><b>All twelve gifts are yours</b></p>'}<strong aria-label="${seals} of 39 seals">${seals}<small>/39</small></strong></div>
    <div class="h73-line" aria-hidden="true"><u style="width:${seals / 39 * 100}%"></u>${ROAD73.map((r, k) => `<i class="${got[k] ? 'got' : ''} ${r.big ? 'big' : ''} ${k === i ? 'now' : ''}" style="left:${r.at / 39 * 100}%">${r.big ? giftPic(r, 34) : ''}</i>`).join('')}</div></div>`;
}
const pips = (n: number, all: number) => `<span class="h73-pips" aria-hidden="true">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const goalTo = (to: string, close: () => void, clan: () => void) => { sfx('tap'); close(); if (to === 'clan') clan(); else G.go(to); };

function goalRow(g: GoalNow): string {
  const last = g.took >= 4, need = g.need ?? g.goal.steps[3], p = STEP[Math.min(3, g.took)], have = Math.min(g.have, need), t = g.goal;
  const body = `<b>${t.name}</b><i class="h73-bar" aria-hidden="true"><u style="width:${have / need * 100}%"></u></i><span class="h73-n">${pips(g.took, 4)}${last ? `All four steps done: ${num(g.have)}` : `${num(have)} of ${num(need)}`}</span>`;
  const pay = last ? '' : `<span class="h73-pay"><span>+${p.inf} influence</span><span>+${p.glass}${glassIcon(16)}<em class="sr-only">Minisol</em></span></span>`;
  return `<li class="${g.ready ? 'due' : last ? 'done' : ''}">${g.ready || last ? `<div class="h73-g">${body}</div>` : `<button class="h73-g" data-to="${t.to}">${body}</button>`}<div class="h73-side">${pay}${g.ready ? `<button class="btn sm teal" data-take="${t.id}" aria-label="Take the reward: ${t.name}">Take</button>` : last ? svg(CHECK, 20) : `<span class="h73-go" aria-hidden="true">${svg(GO, 16)}</span>`}</div></li>`;
}

export function seasonSheet(d: RunDeps & { clan(): void }, at: { tab?: 'halls' | 'goals'; week?: number } = {}) {
  if (document.querySelector('.holdpick')) return; const pool = d.heroes(); let lead = d.lead(), tab = at.tab ?? 'halls';
  const first = halls73(); let week = at.week ?? (first.list.find(x => x.open && x.got < 1) ?? first.list[first.week - 1]).week, k = Math.min(2, first.list[week - 1].got);
  const close = () => d.closeModal(m);

  const stone = (x: HallNow) => `<button role="option" class="h73-stone ${x.open ? '' : 'shut'} ${x.got === 3 ? 'full' : ''} ${x.week === week ? 'on' : ''}" data-week="${x.week}" aria-selected="${x.week === week}" aria-label="Week ${x.week}, ${x.hall.name}: ${x.open ? `${x.got} of 3 seals` : `opens on ${day(x.opens)}`}"><b>${x.week}</b>${x.open ? pips(x.got, 3) : x.week === first.week + 1 ? `<small>${x.opens.toLocaleDateString(document.documentElement.lang || 'en', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</small>` : ''}</button>`;
  const hallsHTML = () => {
    const s = halls73(), x = s.list[week - 1], ask = askOf(week, k), have = lead ? d.heroPower(lead) : 0, f = foesOf73(ask), hard = Math.max(1, needPower(f.depth) / Math.max(1, have)) * f.tougher, low = have < ask * .98;
    const say = !low ? '' : hard >= 6 ? 'foes far too tough' : `foes ${Math.max(1.1, hard).toFixed(1)} times tougher`;
    const go = !x.open ? '' : !lead ? '<div class="rs40-go"><p class="h73-shut">All your heroes are away on raids. Wait for one to come back.</p></div>'
      : `<div class="rs40-go"><p class="h73-ready ${low ? 'low' : ''}"><b>${have} of ${ask} power</b>${say ? `<span>${say}</span>` : '<span>strong enough</span>'}</p><button class="btn primary big" id="hgo">${canRun() ? 'Enter the hall' : `${RUN_COST} energy in ${d.fmtLeft(msUntil())}`}<small>${boltIcon(14)}${RUN_COST} of your ${energy()}/${energyCap()}</small></button></div>`;
    return `<div class="h73-a"><div class="rs40-stage ${x.open ? '' : 'shut'}" style="--fl:url('${d.floorImg(x.hall.world)}');--tc:${TIER_COLOR[lead?.rarity ?? 0]}">${lead && x.open ? img(heroCut(lead, false), 'rs40-hero', '') : ''}<h2>${x.hall.name}</h2></div>
      <div class="h73-row" role="listbox" aria-label="Halls of the season">${s.list.map(stone).join('')}</div></div><div class="h73-b"><p class="rs40-line">${x.hall.text}</p>
      ${x.open ? `<div class="h73-seals" role="radiogroup" aria-label="Which seal">${SEAL.map((p, i) => `<button role="radio" class="${i === k ? 'on' : ''} ${i < x.got ? 'won' : ''}" aria-checked="${i === k}" data-seal="${i}"><b>${SEAL_NAME[i]}</b><span>${askOf(week, i)} power</span>${i < x.got ? `<em>${svg(CHECK, 16)}Yours</em>` : `<em><img src="${LAUREL}" width="16" height="16" alt="Laurels">+${p.laurels}</em>`}</button>`).join('')}</div>
      <p class="h73-tip">${k < x.got ? 'This seal is yours. A run still pays gold, ore and dust.' : `Beat the guardian in room ${floorRooms(false)} to win this seal, and ${SEAL.slice(x.got, k + 1).reduce((a, p) => a + p.inf, 0)} influence with it.${k > x.got ? ' The seals before it come too.' : ''}`}</p>
      ${lead ? `<div class="hp-row" role="listbox" aria-label="Who goes">${pool.map(h => `<button role="option" class="hp-h t${h.rarity} ${h === lead ? 'on' : ''}" data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${h.name}, power ${d.heroPower(h)}" aria-selected="${h === lead}">${faceImg(h)}<b>${d.heroPower(h)}</b>${restMarks(h)}</button>`).join('')}</div>${payOf(lead) < 1 ? restBox(lead) : ''}` : ''}`
        : `<p class="h73-shut">${svg(ICON.lock, 18)}Opens on ${day(x.opens)}. It stays open to the end of the season.</p>`}
      ${roadHTML(s.seals, s.road)}
      </div>${go}`;
  };
  const goalsHTML = () => { const list = goals73(), end = new Date(first.list[12].opens.getTime() + 7 * 864e5);
    return `<h2 class="h73-h">Season goals</h2><p class="rs40-line">They run until ${day(end)}. Then the seals, the goals and the gifts begin again. Your heroes, gear and base stay as they are.</p>${list.filter(g => g.ready).length > 2 ? '<button class="btn teal h73-all" data-all>Take all</button>' : ''}<ul class="h73-goals">${[...list.filter(g => g.ready), ...list.filter(g => !g.ready && g.took < 4), ...list.filter(g => !g.ready && g.took >= 4)].map(goalRow).join('')}</ul>`; };

  const draw = () => {
    const n = ready73();
    m.innerHTML = `<div class="panel holdpick rs40 h73"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>
      <div class="rs40-modes" role="tablist" aria-label="Season ${first.no}"><button role="tab" class="${tab === 'halls' ? 'on' : ''}" aria-selected="${tab === 'halls'}" data-tab="halls">Halls</button><button role="tab" class="${tab === 'goals' ? 'on' : ''}" aria-selected="${tab === 'goals'}" data-tab="goals">Goals${n ? `<i class="h73-dot" aria-label="${n} to take">${n}</i>` : ''}</button></div>
      ${tab === 'halls' ? hallsHTML() : goalsHTML()}</div>`;
    d.bindArt(m);
    const again = (back: string) => { const q = (s: string) => m.querySelector<HTMLElement>(s), a = q('.hp-row')?.scrollLeft ?? 0, b = q('.h73-row')?.scrollLeft ?? 0, top = q('.panel')!.scrollTop; draw(); const h = q('.hp-row'), r = q('.h73-row'); if (h) h.scrollLeft = a; if (r) r.scrollLeft = b; q('.panel')!.scrollTop = top; q(back)?.focus({ preventScroll: true }); };
    const on = (sel: string, run: (b: HTMLButtonElement) => string) => m.querySelectorAll<HTMLButtonElement>(sel).forEach(b => b.onclick = () => { sfx('tap'); again(run(b)); });
    on('[data-tab]', b => { tab = b.dataset.tab as typeof tab; return `[data-tab="${tab}"]`; });
    on('[data-week]', b => { week = +b.dataset.week!; k = Math.min(2, halls73().list[week - 1].got); return `[data-week="${week}"]`; });
    on('[data-seal]', b => { k = +b.dataset.seal!; return `[data-seal="${k}"]`; });
    on('[data-h]', b => { lead = pool.find(x => x.id === b.dataset.h)!; d.hold().last = lead.id; save(); return `[data-h="${lead.id}"]`; });
    bindRest(m, h => again(`[data-h="${h.id}"]`));
    m.querySelectorAll<HTMLButtonElement>('[data-to]').forEach(b => b.onclick = () => goalTo(b.dataset.to!, close, d.clan));
    m.querySelectorAll<HTMLButtonElement>('[data-take]').forEach(b => b.onclick = () => { const got = takeGoal(b.dataset.take as GoalId); if (!got) return; sfx('good'); again('[data-take], [data-tab="goals"]'); G.toast(`Taken: ${got.inf} influence and ${got.glass} Minisol`, 'epic'); });
    m.querySelector<HTMLButtonElement>('[data-all]')?.addEventListener('click', () => { let inf = 0, glass = 0; for (const g of goals73()) for (let p = g.ready ? takeGoal(g.goal.id) : null; p; p = takeGoal(g.goal.id)) { inf += p.inf; glass += p.glass; } sfx('good'); again('[data-tab="goals"]'); G.toast(`Taken: ${inf} influence and ${glass} Minisol`, 'epic'); });
    m.querySelector('#hx')!.addEventListener('click', close);
    m.querySelector('#hgo')?.addEventListener('click', () => {
      const hall = { no: first.no, week, k }, h = lead!; if (halls73().no !== first.no) { close(); return; } // the season changed while the sheet was open
      close(); if (!canRun()) energySheet({ practise: () => d.start(h, 1, true, false, 'hall', hall) }); else d.start(h, 1, false, false, 'hall', hall);
    });
  };
  const m = d.modal(''); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  draw();
  const late = lateGifts(); if (late.length) { draw(); G.toast(`Your seals have also won: ${late.map(g => g.what).join(', ')}.`, 'epic'); }
  if (!S.flags.halls73) { S.flags.halls73 = true; save(); }
  requestAnimationFrame(() => { m.querySelector<HTMLElement>('.h73-stone.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); m.querySelector<HTMLElement>(tab === 'goals' ? '[data-tab="goals"]' : '#hgo')?.focus({ preventScroll: true }); });
}
