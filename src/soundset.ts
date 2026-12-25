// v58: two sliders, music and effects. In the guild's profile and in the pause of a fight.
import './v58.css';
import { isMuted, setVolume, sfx, volumeOf } from './sound';
export const soundSet = () => `<div class="snd58${isMuted() ? ' off' : ''}" role="group" aria-label="Loudness">${(['music', 'effects'] as const).map(b => `<label><span>${b === 'music' ? 'Music' : 'Effects'}</span><input type="range" min="0" max="100" step="5" data-snd="${b}" value="${Math.round((isMuted() ? 0 : volumeOf(b)) * 100)}"></label>`).join('')}</div>`;
export function bindSoundSet(root: ParentNode, changed?: () => void) {
  const paint = (i: HTMLInputElement) => i.style.setProperty('--v', `${i.value}%`);
  root.querySelectorAll<HTMLInputElement>('[data-snd]').forEach(i => {
    const b = i.dataset.snd as 'music' | 'effects'; paint(i);
    i.oninput = () => { const was = isMuted(); setVolume(b, +i.value / 100); paint(i); if (was && !isMuted()) { i.closest('.snd58')?.classList.remove('off'); root.querySelectorAll<HTMLInputElement>('[data-snd]').forEach(q => { q.value = String(Math.round(volumeOf(q.dataset.snd as 'music') * 100)); paint(q); }); changed?.(); } };
    if (b === 'effects') i.onchange = () => sfx('coin');
  });
}
