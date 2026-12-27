// v59: the settings, first on the profile page: sound, how loud, and the language with the flag of its country.
// The game starts in English; another language is only ever chosen here.
import './settings59.css';
import { ICON, svg } from './icons';
import { lang, ready, setLang } from './lang/lang';
import { isMuted } from './sound';
import { soundSet } from './soundset';
import { S, save } from './state';

const bands = (dir: 'h' | 'v', ...c: string[]) => c.map((f, i) => dir === 'h' ? `<path fill="${f}" d="M0 ${20 * i / c.length}h30v${20 / c.length}H0z"/>` : `<path fill="${f}" d="M${30 * i / c.length} 0h${30 / c.length}v20H${30 * i / c.length}z"/>`).join('');
const star = (x: number, y: number, r: number, turn = 0) => `<path fill="#ffde00" d="M${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - .5) + turn, q = i % 2 ? r * .382 : r; return `${(x + q * Math.cos(a)).toFixed(2)} ${(y + q * Math.sin(a)).toFixed(2)}`; }).join('L')}z"/>`;
/** Flags are drawn here, because Windows shows no flag letters. */
const FLAG: Record<string, string> = {
  en: '<path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="4" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" stroke-width="1.600" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" stroke-width="6.600" d="M15 0v20M0 10h30"/><path stroke="#c8102e" stroke-width="4" d="M15 0v20M0 10h30"/>',
  uk: bands('h', '#0057b7', '#ffd700'), fr: bands('v', '#0055a4', '#fff', '#ef4135'), it: bands('v', '#008c45', '#f4f5f0', '#cd212a'), pl: bands('h', '#fff', '#dc143c'), de: bands('h', '#000', '#d00', '#ffce00'),
  es: '<path fill="#aa151b" d="M0 0h30v20H0z"/><path fill="#f1bf00" d="M0 5h30v10H0z"/>',
  zh: `<path fill="#de2910" d="M0 0h30v20H0z"/>${star(5, 5, 3)}${star(10, 2, 1, .4)}${star(12, 4, 1, .1)}${star(12, 7, 1)}${star(10, 9, 1, .3)}`,
};
export const flag = (c: string) => `<svg class="flag59" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">${FLAG[c] ?? ''}</svg>`;

export const settingsView = () => `<section class="box set59" aria-labelledby="set59-h"><h3 id="set59-h">Settings</h3>
  <button class="btn ghost" id="mute2">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}${isMuted() ? 'Sound is off' : 'Sound is on'}</button>${soundSet()}
  <h4 id="set59-l">Language</h4><div class="langs59" role="group" aria-labelledby="set59-l" translate="no">${ready().map(([c, n]) => `<button data-lang="${c}" id="lang-${c}" lang="${c}" aria-pressed="${c === lang()}">${flag(c)}<span>${n}</span></button>`).join('')}</div>
  <p class="muted">The story is always told in English.</p>
  <h4 id="set59-s">Superpower button in a run</h4><div class="side103" role="group" aria-labelledby="set59-s">${(['left', 'right'] as const).map(x => `<button data-side="${x}" aria-pressed="${(x === 'left') === !!S.flags.lefty}"><i aria-hidden="true"></i><span>${x === 'left' ? 'Left hand' : 'Right hand'}</span></button>`).join('')}</div></section>`;
export function bindSettings(root: ParentNode, say: (text: string) => void, redraw: () => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-side]').forEach(b => b.onclick = () => { S.flags.lefty = b.dataset.side === 'left'; save(); redraw(); });
  root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(b => b.onclick = async () => {
    if (b.dataset.lang === lang()) return; b.setAttribute('aria-busy', 'true');
    if (!(await setLang(b.dataset.lang!))) say('This language could not be loaded. Try again in a moment.'); redraw();
  });
}
