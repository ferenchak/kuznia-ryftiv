// v103: a new place opens with one short scene: its room stands in the dark, then its light comes on. One sentence and one
// button under it. The same card serves the Town's own places and the screens of the dock (the Forge, the arena).
import './scene103.css';
import { G } from './ctx';

export interface Scene { name: string; /** the picture: a room's wide photograph, or a building cut out of the Town */ pic: string; room: boolean; line: string; go: string; run(): void }
export function openScene(s: Scene, closed?: () => void) {
  const m = G.modal(`<div class="panel sc103"><button class="iconbtn x" data-x aria-label="Close">${G.svg(G.ICON.close, 18)}</button><span class="sc103-pic ${s.room ? 'room' : ''}"><img src="${s.pic}" alt=""></span><h2>${s.name}</h2><p>${s.line}</p><button class="btn primary big" data-focus data-go>${s.go}</button></div>`);
  const shut = () => { G.closeModal(m); closed?.(); };
  m.querySelector('[data-x]')!.addEventListener('click', shut); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') shut(); });
  m.querySelector<HTMLElement>('[data-go]')!.addEventListener('click', () => { G.closeModal(m); setTimeout(s.run, 260); });
}
