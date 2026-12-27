// v38: one place that answers "what do I need, and what will it open?". The Grow sheet (Town), the goal strip above
// Enter the Rift, the land card behind the next rock's sign, and the plan behind "Get stronger" on the Rift screen.
// main.ts owns the rules and hands over plain data; this file draws it and sends every button to the place that helps.
import './grow38.css';
import { sheet } from './econ';
import { sfx } from './sound';

export interface Need { icon: string; name: string; have: number; need: number; /** where it comes from, shown while it is short */ from?: string }
export interface Go { label: string; run: () => void }
export interface Opens { name: string; what: string; art: string }
export interface Goal { title: string; opens: Opens[]; line?: string; needs: Need[]; go: Go; ready: boolean; share: number; strip: string }
/** One thing on the road ahead. `at` is the condition in words; have/need draw its bar. */
export interface Row { art: string; name: string; what: string; at: string; have?: number; need?: number; go?: Go }
export interface Wells { used: number; open: number; max: number; bits: number; need: number; sure: number; cost: number; build?: Go; /** what building one now would cost the goal */ warn?: string; why: string; run: Go }
export interface Plan { hero: string; have: number; need: number; steps: { icon: string; what: string; gain: string; cost: string; go: Go }[]; /** how far this hero can still go */ road?: string; locked: string[] }

const n = (x: number) => x.toLocaleString('en');
const bar = (have: number, need: number) => `<span class="g38-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(100 * have / Math.max(1, need)))}%"></i></span>`;
export const opensHTML = (o: Opens[]) => `<ul class="g38-opens">${o.map(x => `<li><img src="${x.art}" alt="" decoding="async"><span><b>${x.name}</b><small>${x.what}</small></span></li>`).join('')}</ul>`;
const needsHTML = (l: Need[]) => `<ul class="g38-needs">${l.map(x => { const ok = x.have >= x.need; return `<li class="${ok ? 'ok' : ''}"><span class="g38-ic" aria-hidden="true">${x.icon}</span><span class="g38-nm">${x.name}</span><span class="g38-n"><b>${n(Math.min(x.have, x.need))}</b> of ${n(x.need)}</span>${bar(x.have, x.need)}${!ok && x.from ? `<small class="g38-from">${x.from}</small>` : ''}</li>`; }).join('')}</ul>`;

/** Wires every [data-g] button to its own action; the sheet closes first. */
function wire(m: HTMLElement, close: () => void, acts: Go[]) {
  m.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.addEventListener('click', () => { sfx('tap'); close(); const a = acts[+b.dataset.g!]; setTimeout(() => a.run(), 260); }));
}
export const stripHTML = (g: Goal) => `<button class="g38-strip ${g.ready ? 'ready' : ''}" id="goal38" aria-label="Your next goal. ${g.strip}. ${Math.round(g.share * 100)}% there. Opens the plan"><span class="g38-st"><b>${g.strip}</b>${bar(g.share, 1)}</span>${g.ready ? '<span class="g38-pc" aria-hidden="true">Ready</span>' : ''}</button>`;

export function growSheet(d: { goal: Goal; /** v70: what could work and does not */ idle: Row[]; town: Row[]; rift: Row[]; wells: Wells }) {
  const acts: Go[] = [], b = (g: Go, cls: string) => { acts.push(g); return `<button class="${cls}" data-g="${acts.length - 1}">${g.label}</button>`; };
  const row = (r: Row) => `<li class="g38-row"><img src="${r.art}" alt="" decoding="async"><span class="g38-rt"><b>${r.name}</b>${r.what ? `<small>${r.what}</small>` : ''}<span class="g38-at">${r.at}</span>${r.need ? bar(r.have ?? 0, r.need) : ''}</span>${r.go ? b(r.go, 'btn sm') : ''}</li>`;
  const w = d.wells, g = d.goal;
  const { m, close } = sheet('g38', 'What opens next', `<div class="ec-body">
    <section class="g38-goal"><h3>${g.title}</h3>${g.line ? `<p>${g.line}</p>` : ''}${opensHTML(g.opens)}${needsHTML(g.needs)}${b(g.go, 'btn primary big')}</section>
    ${d.idle.length ? `<section><h3>Standing idle</h3><ul class="g38-rows">${d.idle.map(row).join('')}</ul></section>` : '<p class="g38-busy">Every hand is busy. Come back when one is free.</p>'}
    ${d.town.length ? `<section><h3>Town</h3><ul class="g38-rows">${d.town.map(row).join('')}</ul></section>` : ''}
    <section><h3>Rift Taps</h3><div class="g38-wells"><span class="g38-dots" role="img" aria-label="${w.used} of ${w.open} open plots used, ${w.max} in all">${Array.from({ length: w.max }, (_, i) => `<i class="${i < w.used ? 'on' : i < w.open ? 'free' : ''}"><img src="/img/v45/thumb-tap.webp?v=2" alt="" decoding="async"></i>`).join('')}</span>
      <p class="g38-key" aria-hidden="true"><b>${w.used} built</b>${w.open > w.used ? `, <b class="free">${w.open - w.used} free</b>` : ''}${w.max > w.open ? `, ${w.max - w.open} not open yet` : ''}</p>
      <p>A Tap draws Rift Dust while you are away.</p>
      ${w.build ? b(w.build, 'btn teal') + (w.warn ? `<p class="g38-why">${w.warn}</p>` : '') : `<p class="g38-why">${w.why}</p>`}
      ${w.need ? `<div class="g38-stone"><span><b>Next plot: ${w.bits} of ${w.need} Driftstone</b><small>${stoneLine(w)}</small></span>${bar(w.bits, w.need)}</div>` : ''}</div></section>
    ${d.rift.length ? `<section><h3>Rift and heroes</h3><ul class="g38-rows">${d.rift.map(row).join('')}</ul></section>` : ''}</div>`);
  wire(m, close, acts);
}
export const stoneLine = (w: { sure: number }) => `Runs that reach room 5 can bring one. ${w.sure <= 1 ? 'Your next such run brings it for sure.' : `You get one at least every ${w.sure} such runs.`}`;

/** The next rock, before it docks: what it is, what will stand there, how far the Keep has to go. */
export function landSheet(l: { name: string; art: string; opens: Opens[]; keep: number; at: number; go: Go }) {
  const { m, close } = sheet('g38 g38-land', l.name, `<div class="ec-body"><img class="g38-rock" src="${l.art}" alt="" decoding="async">
    <p>New ground, still adrift. The Keep's chains pull it in at level ${l.keep}.</p>
    <ol class="g38-pips" aria-label="Keep level ${l.at} of ${l.keep}">${Array.from({ length: l.keep }, (_, i) => `<li class="${i < l.at ? 'on' : ''}">${i + 1}</li>`).join('')}</ol>
    <p class="g38-cap">Your Keep is level ${l.at}. It will carry:</p>${opensHTML(l.opens)}<button class="btn primary big" data-g="0">${l.go.label}</button></div>`);
  wire(m, close, [l.go]);
}
/** The next small plot, still in the mist. */
export function plotSheet(w: Wells) {
  const { m, close } = sheet('g38 g38-land', 'A plot in the mist', `<div class="ec-body"><img class="g38-rock tap" src="/img/v45/thumb-tap.webp?v=2" alt="" decoding="async">
    <p>Driftstone clears the mist and leaves room for one more Rift Tap.</p>
    ${needsHTML([{ icon: '<i class="g38-ds"></i>', name: 'Driftstone', have: w.bits, need: w.need }])}<p class="g38-cap">${stoneLine(w)}</p>
    <button class="btn primary big" data-g="0">${w.run.label}</button></div>`);
  wire(m, close, [w.run]);
}
/** "Get stronger": the best steps first, each with what it gives and what it costs. */
export function planSheet(p: Plan) {
  const { m, close } = sheet('g38', p.need > p.have ? `${n(p.need - p.have)} more power` : 'Strong enough', `<div class="ec-body">
    <p>${p.hero} has <b>${n(p.have)}</b>. This floor asks for <b>${n(p.need)}</b>. With less, foes are tougher, but you may still go.</p>${bar(p.have, p.need)}
    <ol class="g38-steps">${p.steps.map((s, i) => `<li><span class="g38-ic" aria-hidden="true">${s.icon}</span><span class="g38-rt"><b>${s.what}</b><small>${s.cost}</small></span><b class="g38-gain">${s.gain}</b><button class="btn sm${i ? '' : ' primary'}" data-g="${i}">${s.go.label}</button></li>`).join('')}</ol>
    ${p.road ? `<p class="g38-road">${p.road}</p>` : ''}
    ${p.locked.length ? `<p class="g38-cap">Later: ${p.locked.join(' ')}</p>` : ''}</div>`);
  wire(m, close, p.steps.map(s => s.go));
}
