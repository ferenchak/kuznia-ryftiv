// v103: the language on the first screen. The game starts in English (owner, 2026-12-25); here a player who reads another language finds
// it at once: the language of their own device stands beside the current one, one press away. The flag opens all of them.
import './langs103.css';
import { flag } from './settings59';
import { lang, ready, setLang } from './lang/lang';
import { closeBtn, sheet } from './grid';
import { sfx } from './sound';
import { track } from './analytics';

/** The first language of the device that the game can speak and does not speak now. */
export function theirs(list: readonly string[], now: string, can: string[]): string { const first = list.map(l => l.toLowerCase().split('-')[0]).find(l => can.includes(l)) ?? ''; return first === now ? '' : first; }
const pill = (c: string, n: string, cls: string, label = '') => `<button class="l103 ${cls}" data-l103="${cls ? 'all' : c}" ${label ? `aria-label="${label}"` : ''}>${flag(c)}<span translate="no" lang="${c}">${n}</span>${cls ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' : ''}</button>`;
const inner = () => { const now = lang(), can = ready(), name = (c: string) => can.find(l => l[0] === c)?.[1] ?? c, own = theirs(navigator.languages ?? [navigator.language], now, can.map(l => l[0])); return (own && now === 'en' ? pill(own, name(own), '') : '') + pill(now, name(now), 'all', `Language: ${name(now)}`); };
export const langsHTML = () => `<div class="ls103">${inner()}</div>`;
export function bindLangs(root: HTMLElement) {
  const box = root.querySelector<HTMLElement>('.ls103'); if (!box) return;
  const take = async (c: string) => { box.setAttribute('aria-busy', 'true'); if (await setLang(c)) { sfx('tap'); track('language_chosen', { code: c, at: 'title' }); } box.removeAttribute('aria-busy'); draw(); box.querySelector<HTMLElement>('.all')?.focus({ preventScroll: true }); };
  const draw = () => { box.innerHTML = inner(); box.querySelectorAll<HTMLButtonElement>('[data-l103]').forEach(b => b.onclick = () => b.dataset.l103 === 'all' ? all() : void take(b.dataset.l103!)); };
  const all = () => { const { close } = sheet('langs103', () => `${closeBtn()}<div class="sh16-body"><h2>Language</h2><div class="langs59" role="group" aria-label="Language" translate="no">${ready().map(([c, n]) => `<button data-pick="${c}" lang="${c}" aria-pressed="${c === lang()}">${flag(c)}<span>${n}</span></button>`).join('')}</div></div>`, m => m.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => { close(); void take(b.dataset.pick!); })); };
  draw();
}
