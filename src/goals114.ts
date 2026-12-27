// v114 (owner 2026-12-27: "goals and gifts must be intuitive, simpler, there is too much to read, and clear what one waits for").
// The Goals sheet, from top to bottom: one big goal with what it still needs, the three tasks of the day with their box, what can be
// started now, and what comes later. Every line is a picture of the prize, a bar or a number, and one press. Whatever used to be a
// sentence is said only when somebody presses the picture. No story here.
// main.ts owns the rules and hands over plain data; this file draws it.
import './goals114.css';
import { costN, fmtN, redraw, sheet } from './econ';
import { sfx } from './sound';
import type { Go, Goal } from './grow';

export interface DayTask { k: string; /** the whole sentence, for a screen reader and for the hint */ say: string; /** one word under the picture */ word: string; art: string; have: number; need: number; /** its own small part can be taken */ due: boolean }
export interface Day { list: DayTask[]; paid: boolean; ready: boolean; /** what the box holds, as pictures */ prize: string; prizeSay: string; part: string; /** time until the next three, in words */ next: string; swap?: string }
export interface Now { art: string; name: string; /** a number in the corner of the picture */ tag?: string; go: Go; /** what the press costs or brings, as pictures */ chips?: string; /** the press spends something */ stay?: boolean }
export interface Later { art: string; name: string; /** what it waits for, in two words or a number */ at: string; share: number; hint: string }
export interface Goals { day: Day; goal?: Goal; now: Now[]; later: Later[] }
export interface Hands { data(): Goals; take(k: string, at: DOMRect): void; claim(): void; swap(k: string): void; toTask(k: string): void }

const TICK = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3h1v10H6V11zm2 0h6V8a3 3 0 00-6 0z" fill="currentColor"/></svg>';
const SWAP = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const n = (x: number) => x.toLocaleString('en');
const bar = (share: number) => `<i class="go-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, Math.round(share * 100)))}%"></i></i>`;

function big(g: Goal) {
  const o = g.opens[0];
  return `<section class="go-big"><div class="go-need"><h3>${g.title}</h3>${g.line ? `<p>${g.line}</p>` : ''}${g.needs.length ? `<ul>${g.needs.map(x => { const ok = x.have >= x.need; return `<li><button ${ok ? 'class="ok"' : ''} data-say="${ok ? x.name : x.from ?? x.name}" aria-label="${x.name}, ${n(Math.min(x.have, x.need))} of ${n(x.need)}"><span aria-hidden="true">${x.icon}</span>${bar(x.have / x.need)}<b aria-hidden="true">${ok ? TICK : `${fmtN(x.have)}<small>/${costN(x.need)}</small>`}</b></button></li>`; }).join('')}</ul>` : bar(g.share)}</div>
    <svg class="go-to" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><button class="go-prize" data-say="${o.what || o.name}"><img src="${o.art}" alt="" decoding="async"><b>${o.name}</b></button>
    <button class="btn big" data-goal>${g.go.label}</button></section>`;
}
function today(d: Day) {
  const done = d.list.filter(t => t.have >= t.need).length;
  return `<section class="go-day"><div class="go-h"><h3>Today</h3>${d.ready || d.paid ? '' : d.prize}</div>
    <div class="go-three">${d.list.map(t => { const ok = t.have >= t.need;
    return `<div class="go-one"><button class="go-task${ok ? ' ok' : ''}${t.due ? ' due' : ''}" ${t.due ? `data-due="${t.k}"` : ok ? `data-say="${t.say}"` : `data-task="${t.k}"`} aria-label="${t.say}. ${t.due ? 'Done, take your part' : ok ? 'Done' : `${t.have} of ${t.need}`}"><span class="go-ring" style="--p:${Math.min(1, t.have / t.need)}"><img src="${t.art}" alt="">${ok ? `<i>${TICK}</i>` : ''}</span>
      <b>${t.due ? 'Take' : ok ? 'Done' : `${t.have}/${t.need}`}</b><small>${t.due ? d.part : t.word}</small></button>${d.swap === t.k ? `<button class="go-swap" data-swap="${t.k}" aria-label="Swap one task for another, once a day"><i>${SWAP}</i></button>` : ''}</div>`; }).join('')}
      <button class="go-task go-box${d.ready ? ' due' : ''}${d.paid ? ' ok' : ''}" ${d.ready ? 'data-claim' : `data-say="${d.paid ? 'New tasks tomorrow.' : d.prizeSay}"`} aria-label="${d.paid ? 'Taken today' : `${done} of 3 done. ${d.prizeSay}`}"><i class="gd-box${d.paid ? ' done' : ''}" aria-hidden="true"></i><b>${d.paid ? d.next : `${done}/3`}</b><small>${d.paid ? 'New ones' : 'Prize'}</small></button></div>
    ${d.ready ? `<button class="btn primary big" data-claim><span>Open</span>${d.prize}</button>` : ''}</section>`;
}
const nowHTML = (l: Now[]) => `<section><div class="go-h"><h3>Ready now</h3></div><ul class="go-now">${l.map((x, i) => `<li><span class="go-pic"><img src="${x.art}" alt="" decoding="async">${x.tag ? `<em>${x.tag}</em>` : ''}</span><b>${x.name}</b><button class="btn" data-now="${i}" aria-label="${x.go.label}: ${x.name}"><span>${x.go.label}</span>${x.chips ?? ''}</button></li>`).join('')}</ul></section>`;
const laterHTML = (l: Later[]) => `<section><div class="go-h"><h3>Later</h3></div><ul class="go-later">${l.map(x => `<li><button data-say="${x.hint}" aria-label="${x.name}. ${x.hint}"><img src="${x.art}" alt="" decoding="async"><b>${x.name}</b>${bar(x.share)}<small>${LOCK}<span>${x.at}</span></small></button></li>`).join('')}</ul></section>`;

/** `only`: just the three tasks, for the Rift screen. */
export function goalsSheet(h: Hands, only = false) {
  let d = h.data();
  const body = () => { d = h.data(); const main = !d.day.ready;
    return `<div class="ec-body go114">${d.day.ready ? today(d.day) : ''}${only || !d.goal ? '' : big(d.goal).replace('class="btn big" data-goal', `class="btn ${main ? 'primary ' : ''}big" data-goal`)}${d.day.ready ? '' : today(d.day)}${only ? '' : (d.now.length ? nowHTML(d.now) : '') + (d.later.length ? laterHTML(d.later) : '')}<p class="go-hint" role="status"></p></div>`; };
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
    on('[data-now]', b => { const x = d.now[+b.dataset.now!]; if (x.stay) { x.go.run(); again('[data-now]'); } else leave(x.go.run); });
  }
  bind();
  // a day that turns while the sheet is open brings its new tasks at once
  const same = () => { const x = h.data().day; return JSON.stringify([x.list, x.paid, x.ready]); }; let was = same();
  const clock = setInterval(() => { if (!m.isConnected) { clearInterval(clock); return; } const x = same(); if (x !== was) { was = x; again(); } }, 5000);
}
