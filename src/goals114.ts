// v114 (owner 2026-12-27: "goals and gifts must be intuitive, simpler, there is too much to read, and clear what one waits for").
// The Goals sheet, from top to bottom: one big goal with what it still needs, the three tasks of the day with their box, and since v116
// the week's bar and the month's stars (rhythm116.ts), each with its prizes in sight. Every line is a picture of the prize, a bar or a
// number, and one press. Whatever used to be a sentence is said only when somebody presses the picture. No story here.
// main.ts owns the rules and hands over plain data; this file draws it.
import './goals114.css';
import { costN, fmtN, redraw, sheet } from './econ';
import { sfx } from './sound';
import type { Goal } from './grow';

export interface DayTask { k: string; /** the whole sentence, for a screen reader and for the hint */ say: string; /** one word under the picture */ word: string; art: string; have: number; need: number; /** its own small part can be taken */ due: boolean }
export interface Day { list: DayTask[]; paid: boolean; ready: boolean; /** what the box holds, as pictures */ prize: string; prizeSay: string; part: string; /** time until the next three, in words */ next: string; swap?: string }
export interface Prize { at: number; pic: string; /** what it is, in words */ what: string; /** more than one of it */ n?: number; got: boolean; due: boolean }
/** A bar with its prizes: the week or the month. */
export interface Bar { k: 'w' | 'm'; title: string; left: string; art: string; face?: boolean; /** pictures of what counts twice */ twice?: string[]; /** in place of the button, when it is used up */ done?: string; name: string; say: string; have: number; unit: string; prizes: Prize[]; /** the button; none when there is nothing to press today */ go?: string; goSay?: string }
export interface Goals { day: Day; goal?: Goal; bars: Bar[] }
export interface Hands { /** a prize of the week or the month */ prize(k: Bar['k'], i: number, at: DOMRect): void; /** the bar's own button */ bar(k: Bar['k']): void;  data(): Goals; take(k: string, at: DOMRect): void; claim(): void; swap(k: string): void; toTask(k: string): void }

const TICK = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STAR = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2l3 6.6 7 .8-5.2 4.8L18.2 21.5 12 18l-6.2 3.5 1.4-7.3L2 9.4l7-.8z" fill="#ffc247"/></svg>';
const SWAP = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const n = (x: number) => x.toLocaleString('en');
const bar = (share: number) => `<i class="go-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, Math.round(share * 100)))}%"></i></i>`;

function big(g: Goal) {
  const o = g.opens[0];
  return `<section class="go-big"><div class="go-need"><h3>${g.title}</h3>${g.line ? `<p>${g.line}</p>` : ''}${g.needs.length ? `<ul>${g.needs.map(x => { const ok = x.have >= x.need; return `<li><button ${ok ? 'class="ok"' : ''} data-say="${ok ? x.name : x.from ?? x.name}" aria-label="${x.name}, ${n(Math.min(x.have, x.need))} of ${n(x.need)}"><span aria-hidden="true">${x.icon}</span>${bar(x.have / x.need)}<b aria-hidden="true">${ok ? TICK : `${fmtN(x.have)}<small>/${costN(x.need)}</small>`}</b></button></li>`; }).join('')}</ul>` : bar(g.share)}</div>
    <svg class="go-to" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><button class="go-prize" data-say="${o.what || o.name}"><img src="${o.art}" alt="" decoding="async"><b>${o.name}</b></button>
    <button class="btn big" data-goal>${g.go.label}</button></section>`;
}
function today(d: Day, only: boolean) {
  const done = d.list.filter(t => t.have >= t.need).length;
  return `<section class="go-day">${only && (d.ready || d.paid) ? '' : `<div class="go-h">${only ? '' : '<h3>Today</h3>'}${d.ready || d.paid ? '' : `<span class="go-hp"><i class="gd-box" aria-hidden="true"></i>${d.prize}</span>`}</div>`}
    <div class="go-three">${d.list.map(x => { const ok = x.have >= x.need, t = d.ready ? { ...x, due: false } : x; /* v152: all three done is one press, and it pays every part */
    return `<div class="go-one"><button class="go-task${ok ? ' ok' : ''}${t.due ? ' due' : ''}" ${t.due ? `data-due="${t.k}"` : ok ? `data-say="${t.say}"` : `data-task="${t.k}"`} aria-label="${t.say}. ${t.due ? 'Done, take your part' : ok ? 'Done' : `${t.have} of ${t.need}`}"><span class="go-ring" style="--p:${Math.min(1, t.have / t.need)}"><img src="${t.art}" alt="">${ok ? `<i>${TICK}</i>` : ''}</span>
      <b>${t.due ? 'Take' : ok ? 'Done' : `${t.have}/${t.need}`}</b><small>${t.due ? d.part : t.word}</small></button>${d.swap === t.k ? `<button class="go-swap" data-swap="${t.k}" aria-label="Swap one task for another, once a day"><i>${SWAP}</i></button>` : ''}</div>`; }).join('')}
      <button class="go-task go-box${d.ready ? ' due' : ''}${d.paid ? ' ok' : ''}" ${d.ready ? 'data-claim' : `data-say="${d.paid ? 'New tasks tomorrow.' : d.prizeSay}"`} aria-label="${d.paid ? 'Taken today' : `${done} of 3 done. ${d.prizeSay}`}"><i class="gd-box${d.paid ? ' done' : ''}" aria-hidden="true"></i><b>${d.paid ? d.next : `${done}/3`}</b><small>${d.paid ? 'New ones' : 'Prize'}</small></button></div>
    ${d.ready ? `<button class="btn primary big" data-claim><span>Open</span>${d.prize}</button>` : ''}</section>`;
}
/** The bar runs evenly from prize to prize, so a far step does not squeeze the near ones together. */
const along = (p: Prize[], have: number) => { const i = p.findIndex(x => have < x.at); if (i < 0) return 1; const from = i ? p[i - 1].at : 0; return (i + (have - from) / (p[i].at - from) - .5 * (i ? 1 : (have - from) / (p[i].at - from))) / p.length; };
function barHTML(b: Bar) {
  const last = b.prizes[b.prizes.length - 1].at, star = b.k === 'm' ? STAR : '', next = b.prizes.findIndex(p => b.have < p.at), ready = b.prizes.findIndex(p => p.due); // v153: one press takes them all, so the word stands once
  return `<section class="go-bar116 ${b.k}"><div class="go-h"><h3>${b.title}</h3><small>${b.left}</small></div><div class="gb-box">
    <div class="gb-top"><button class="gb-pic${b.face ? ' face' : ''}" data-say="${b.say}" aria-label="${b.name}. ${b.say}"><img src="${b.art}" alt="" decoding="async"></button><p><b>${b.name}</b><span aria-label="${n(b.have)} of ${n(last)} ${b.unit}">${star}${n(Math.min(b.have, last))}${b.have >= last ? '' : `<small>/${n(last)}</small>`}</span>${b.twice ? `<em aria-hidden="true">${b.twice.map(x => `<img src="${x}" alt="">`).join('')}<i>×2</i></em>` : ''}</p>${b.go ? `<button class="btn" data-bar="${b.k}" ${b.goSay ? `aria-label="${b.goSay}"` : ''}>${b.go}</button>` : b.done ? `<small class="gb-done">${TICK}${b.done}</small>` : ''}</div>
    <ol class="gb-road" style="--n:${b.prizes.length}"><i class="gb-line" aria-hidden="true"><i style="width:${(along(b.prizes, b.have) * 100).toFixed(1)}%"></i></i>${b.prizes.map((p, i) => `<li><button class="${p.got ? 'ok' : p.due ? 'due' : i === next ? 'next' : ''}" ${p.due ? `data-prize="${b.k}-${i}"` : `data-say="${p.what}"`} aria-label="${p.what}, ${n(p.at)} ${b.unit}${p.got ? ', taken' : p.due ? ', take it' : ''}"><span class="gb-gift"><img src="${p.pic}" alt="" decoding="async">${p.n && p.n > 1 ? `<em>${p.n}</em>` : ''}</span><b>${p.got ? TICK : i === ready ? 'Take' : n(p.at)}</b></button></li>`).join('')}</ol></div></section>`;
}

/** `only`: just the three tasks, for the Rift screen. */
export function goalsSheet(h: Hands, only = false) {
  let d = h.data(); const first = d.bars.filter(b => b.prizes.some(p => p.due)).map(b => b.k); // what can be taken stands on top, and stays there while the sheet is open
  const body = () => { d = h.data(); const main = !d.day.ready, up = d.bars.filter(b => first.includes(b.k)), down = d.bars.filter(b => !first.includes(b.k));
    // the day comes second at the latest: its three tasks are always on the first screen
    const goal = only || !d.goal ? '' : big(d.goal).replace('class="btn big" data-goal', `class="btn ${main ? 'primary ' : ''}big" data-goal`), parts = [...(only ? [] : up.map(barHTML)), goal, ...(only ? [] : down.map(barHTML))].filter(Boolean);
    parts.splice(d.day.ready ? 0 : Math.min(1, parts.length), 0, today(d.day, only));
    return `<div class="ec-body go114">${parts.join('')}<p class="go-hint" role="status"></p></div>`; };
  const { m, close } = sheet('go-sheet', only ? 'Today' : 'Goals', body()); let t = 0;
  const box = () => m.querySelector('.ec-sheet')!;
  const again = (focus?: string) => { const y = box().scrollTop; redraw(m, body(), focus); box().scrollTop = y; bind(); };
  const say = (b: HTMLElement) => { const p = m.querySelector<HTMLElement>('.go-hint')!; p.textContent = b.dataset.say!; p.classList.add('on'); clearTimeout(t); t = window.setTimeout(() => p.classList.remove('on'), 4500); };
  const leave = (f: () => void) => { sfx('tap'); close(); setTimeout(f, 260); };
  const on = (s: string, f: (b: HTMLButtonElement) => void) => m.querySelectorAll<HTMLButtonElement>(s).forEach(b => b.addEventListener('click', () => f(b)));
  function bind() {
    on('[data-say]', b => { sfx('tap'); say(b); }); on('[data-goal]', () => leave(d.goal!.go.run)); on('[data-task]', b => leave(() => h.toTask(b.dataset.task!)));
    on('[data-due]', b => { h.take(b.dataset.due!, b.getBoundingClientRect()); again('[data-due], [data-claim]'); });
    on('[data-claim]', () => { h.claim(); again('[data-goal], [data-close]'); }); on('[data-swap]', b => { h.swap(b.dataset.swap!); again('[data-task]'); });
    on('[data-prize]', b => { const [k, i] = b.dataset.prize!.split('-'); h.prize(k as Bar['k'], +i, b.getBoundingClientRect()); again('[data-prize], [data-goal]'); }); on('[data-bar]', b => leave(() => h.bar(b.dataset.bar as Bar['k'])));
  }
  bind();
  // a day that turns while the sheet is open brings its new tasks at once
  const same = () => { const x = h.data(), y = x.day; return JSON.stringify([y.list, y.paid, y.ready, x.bars.map(b => [b.name, b.have, b.go])]); }; let was = same();
  const clock = setInterval(() => { if (!m.isConnected) { clearInterval(clock); return; } const x = same(); if (x !== was) { was = x; again(); } }, 5000);
}
