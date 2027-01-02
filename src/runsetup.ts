// "Set up a run": the sheet before a Floor run, a Deep run or Survival. Who goes, how deep, and whether they are strong enough.
// It only chooses; main.ts starts the run (holdRun) and hands over its helpers in RunDeps.
import { bindRest, freshest, payOf, restBox, restMarks } from './rest62';
import { LAST_WORLD } from './worlds';
import { heroCut, img } from './cards';
import { TIER_COLOR } from './data';
import { boltIcon } from './econ';
import { canRun, energy, energyCap, energySheet, msUntil, costOf } from './energy';
import { ICON, svg } from './icons';
import { faceImg } from './avatars';
import { ladderHTML, survival } from './endless';
import { tideOf } from './twists';
import './block108.css';
import { clock } from './survival60';
import { floorRooms, needPower } from './rooms';
import { S, save, type Hero } from './state';
import { farOpen } from './far81';

export type RunMode = 'delve' | 'hold' | 'deep' | 'hall';
/** v73: a hall of the season (halls73.ts): the season, its week, and the seal the run is for, 0 to 2 */
export interface HallPick { no: number; week: number; k: number; /** v81: not a hall but a world on its far side, 1 to 30 (far81.ts) */ far?: number }
export interface RunDeps {
  modal(html: string): HTMLElement; closeModal(m: HTMLElement): void; bindArt(scope: ParentNode): void;
  /** v108 */ clanDeep(): string;
  hold(): { depth: number; runs: number; week: string; mode?: RunMode; deep?: number; last?: string };
  heroes(): Hero[]; lead(): Hero | undefined; heroPower(h: Hero): number; superHTML(h: Hero): string;
  endless(): boolean; deep(): boolean; deepDepth(): number; reachOpen: number; floorImg(depth: number): string;
  fmtLeft(ms: number): string; start(h: Hero, depth: number, practice: boolean, first: boolean, mode: RunMode, hall?: HallPick): void;
}

export function runSetup(d: RunDeps) {
  if (document.querySelector('.holdpick')) return;
  const hs = d.hold(), pool = d.heroes(), first = !hs.runs;
  let lead = d.lead()!, depth = Math.min(hs.depth, Math.max(1, +(S.flags.lastDepth ?? hs.depth)));
  let mode: RunMode = hs.mode === 'deep' && d.deep() ? 'deep' : d.endless() && hs.mode === 'hold' ? 'hold' : 'delve';
  const modes = ([['delve', 'Floor run', true], ['deep', 'Deep run', d.deep()], ['hold', 'Survival', d.endless()]] as [RunMode, string, boolean][]).filter(x => x[2]);
  const TAB: Record<RunMode, string> = { hall: '', delve: 'Floors', deep: 'Deep', hold: 'Survival' }; // v138: the title above says the whole name, the tab only tells them apart
  const TITLE: Record<RunMode, string> = { hall: '', delve: 'Floor run', deep: 'Deep run', hold: 'Survival' };

  const draw = () => {
    const name = lead.name.split(',')[0], have = d.heroPower(lead), floor = mode === 'hold' ? Math.max(1, hs.depth) : mode === 'deep' ? d.deepDepth() : first ? 1 : depth, need = needPower(floor), k = need / Math.max(1, have), low = mode !== 'hold' && k > 1.02, cost = costOf(mode);
    const f = first || payOf(lead) === 1 ? undefined : freshest(), fresher = f && f !== lead && payOf(f) === 1 && pool.includes(f as Hero) ? f : undefined;
    const tide = mode === 'hold' ? tideOf(hs.week) : undefined, line = mode === 'delve' ? '' // v103: the rooms stand on the Rift screen, and the hall itself teaches the moves
      : mode === 'deep' ? `Five guardians in a row, one every ten rooms, as strong as on floor ${floor}. ${(hs.deep ?? 0) >= floorRooms(false, true) ? 'Its two supply chests are yours already.' : 'The first clear leaves two supply chests.'}${hs.deep ? ` Your best is room ${hs.deep}.` : ''}`
        : `Hold out as long as you can.${survival().best ? ` Your best is ${clock(survival().best)}.` : ''}`;
    m.innerHTML = `<div class="panel holdpick rs40 ${mode}"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>
      <div class="rs40-stage" style="--fl:url('${d.floorImg(floor)}');--tc:${TIER_COLOR[lead.rarity]}">${img(heroCut(lead, false), 'rs40-hero', '')}<h2>${TITLE[mode]}</h2></div>
      ${modes.length > 1 ? `<div class="rs40-modes" role="radiogroup" aria-label="Kind of run">${modes.map(([id, n]) => `<button role="radio" class="${mode === id ? 'on' : ''}" aria-checked="${mode === id}" data-m="${id}" aria-label="${n}">${TAB[id]}</button>`).join('')}</div>` : ''}
      ${line ? `<p class="rs40-line">${line}</p>` : ''}${tide ? `<details class="tide108"><summary>${tide.name}</summary><p>${tide.text}</p></details>` : ''}
      ${mode === 'hold' || mode === 'deep' ? ladderHTML(mode === 'deep', true) + (mode === 'deep' ? d.clanDeep() : '') : ''}
      <div class="hp-row" role="listbox" aria-label="Who goes">${pool.map(h => `<button role="option" class="hp-h t${h.rarity} ${h === lead ? 'on' : ''}" data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${h.name}, power ${d.heroPower(h)}" aria-selected="${h === lead}">${faceImg(h)}<b>${d.heroPower(h)}</b>${first ? '' : restMarks(h)}</button>`).join('')}</div>
      ${first ? '' : `${restBox(lead)}${fresher ? `<button class="btn sm hp-swap" data-h="${fresher.id}">Send ${fresher.name.split(',')[0]} instead, for full pay</button>` : ''}`}
      ${first || mode === 'hold' ? '' : `<div class="rs40-pow ${low ? 'low' : ''}"><p><b>${name} has ${have} power</b><span>${mode === 'deep' ? 'The Deep run' : `Floor ${floor}`} asks for ${need}</span></p><i aria-hidden="true"><u style="width:${Math.min(100, have / need * 100)}%"></u></i>${low ? `<small>Foes will be ${k >= 6 ? 'far too tough' : `${k.toFixed(1)} times tougher`}. You may still go.</small>` : ''}</div>`}
      ${d.superHTML(lead)}
      ${first || mode !== 'delve' || hs.depth < 2 ? '' : `<div class="hp-depth"><span>Floor</span>${Array.from({ length: Math.min(10, LAST_WORLD, hs.depth) }, (_, k) => Math.min(LAST_WORLD, hs.depth) - Math.min(10, hs.depth) + k + 1).map(i => `<button class="dbtn ${i === depth ? 'on' : ''}" data-d="${i}" aria-pressed="${i === depth}">${i}</button>`).join('')}
        <small>${hs.depth < LAST_WORLD ? `Clear floor ${hs.depth}, or reach room ${d.reachOpen} there twice, to open floor ${hs.depth + 1}.` : farOpen() ? 'All floors are open. The far side is on the Rift screen.' : `Clear floor ${LAST_WORLD}, or reach room ${d.reachOpen} there twice, to find the far side.`}</small></div>`}
      <div class="rs40-go"><button class="btn primary big" id="hgo">${canRun(cost) || first ? (mode === 'delve' ? 'Enter the Rift' : mode === 'deep' ? 'Start the Deep run' : 'Start Survival') : `${cost} energy in ${d.fmtLeft(msUntil(cost))}`}<small>${first ? 'The first run is free' : `${boltIcon(14)}${cost} of your ${energy()}/${energyCap()}`}</small></button></div></div>`;
    d.bindArt(m);
    const on = (sel: string, run: (b: HTMLButtonElement) => string) => m.querySelectorAll<HTMLButtonElement>(sel).forEach(b => b.onclick = () => { const back = run(b), at = (s: string) => m.querySelector<HTMLElement>(s)!, left = at('.hp-row').scrollLeft, top = at('.panel').scrollTop; draw(); at('.hp-row').scrollLeft = left; at('.panel').scrollTop = top; m.querySelector<HTMLElement>(back)?.focus({ preventScroll: true }); });
    on('[data-h]', b => { lead = pool.find(x => x.id === b.dataset.h)!; hs.last = lead.id; save(); return `[data-h="${lead.id}"]`; });
    on('[data-m]', b => { mode = hs.mode = b.dataset.m as RunMode; return `[data-m="${mode}"]`; });
    on('[data-d]', b => { depth = +b.dataset.d!; return `[data-d="${depth}"]`; });
    bindRest(m, h => { draw(); m.querySelector<HTMLElement>(`[data-h="${h.id}"]`)?.focus({ preventScroll: true }); });
    m.querySelector('#hx')!.addEventListener('click', () => d.closeModal(m));
    m.querySelector('#hgo')!.addEventListener('click', () => {
      d.closeModal(m);
      if (!first && !canRun(costOf(mode))) energySheet({ practise: () => d.start(lead, depth, true, false, mode) });
      else d.start(lead, first ? 1 : depth, false, first, mode);
    });
  };
  const m = d.modal(''); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') d.closeModal(m); });
  draw(); requestAnimationFrame(() => m.querySelector<HTMLElement>('#hgo')?.focus({ preventScroll: true }));
}
