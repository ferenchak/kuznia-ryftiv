// v58: two sliders, music and effects. In the guild's profile and in the pause of a fight.
import './v58.css';
import { ICON, svg } from './icons';
import { isMuted, onSound, setVolume, sfx, volumeOf } from './sound';
/** v104: the button that silences the game. answer69.ts listens to it, so any screen only has to draw it. */
export const muteBtn = (cls = '', id = '') => `<button class="iconbtn ${cls}" type="button" data-mute${id && ` id="${id}"`} aria-label="${isMuted() ? 'Sound off' : 'Sound on'}">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}</button>`;
const paint = (i: HTMLInputElement) => i.style.setProperty('--v', `${i.value}%`);
/** Every such button on the page shows what is so now, whoever changed it. */
export const paintMutes = () => { onSound(() => document.querySelectorAll('[data-mute]').forEach(b => { b.setAttribute('aria-label', isMuted() ? 'Sound off' : 'Sound on'); b.innerHTML = svg(isMuted() ? ICON.mute : ICON.sound, 18); })); onSound(() => { // the settings under the bar's button say the same
  const b = document.getElementById('mute2'), box = document.querySelector('.set59 .snd58'); if (b) b.innerHTML = `${svg(isMuted() ? ICON.mute : ICON.sound, 18)}${isMuted() ? 'Sound is off' : 'Sound is on'}`;
  if (box && box.classList.contains('off') !== isMuted()) { box.classList.toggle('off', isMuted()); box.querySelectorAll<HTMLInputElement>('[data-snd]').forEach(i => { i.value = String(Math.round((isMuted() ? 0 : volumeOf(i.dataset.snd as 'music')) * 100)); paint(i); }); } }); };
export const soundSet = () => `<div class="snd58${isMuted() ? ' off' : ''}" role="group" aria-label="Loudness">${(['music', 'effects'] as const).map(b => `<label><span>${b === 'music' ? 'Music' : 'Effects'}</span><input type="range" min="0" max="100" step="5" data-snd="${b}" value="${Math.round((isMuted() ? 0 : volumeOf(b)) * 100)}"></label>`).join('')}</div>`;
export function bindSoundSet(root: ParentNode, changed?: () => void) {
  root.querySelectorAll<HTMLInputElement>('[data-snd]').forEach(i => {
    const b = i.dataset.snd as 'music' | 'effects'; paint(i);
    i.oninput = () => { const was = isMuted(); setVolume(b, +i.value / 100); paint(i); if (was && !isMuted()) { i.closest('.snd58')?.classList.remove('off'); root.querySelectorAll<HTMLInputElement>('[data-snd]').forEach(q => { q.value = String(Math.round(volumeOf(q.dataset.snd as 'music') * 100)); paint(q); }); changed?.(); } };
    if (b === 'effects') i.onchange = () => sfx('coin');
  });
}
