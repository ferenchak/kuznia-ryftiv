// Procedural fallback art: ink engraving + neon runes.
import { ELEMENTS, RARITY_COLOR, type El, type Rarity } from './data';

let uid = 0;
const id = (p: string) => `${p}${++uid}`;

const hatch = (pid: string, color = '#d8cfb8', angle = 35, gap = 3, op = 0.18) =>
  `<pattern id="${pid}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
     <line x1="0" y1="0" x2="0" y2="${gap}" stroke="${color}" stroke-width="0.6" opacity="${op}"/></pattern>`;

const glow = (fid: string, sd = 2.2) =>
  `<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}" result="b"/>
   <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

export function elementIcon(el: El, rarity: Rarity, size = 44): string {
  const e = ELEMENTS[el], g = id('g'), h = id('h');
  return `<svg class="mat" width="${size}" height="${size}" viewBox="0 0 24 24">
  <defs>${glow(g, 0.9)}${hatch(h, e.color, 45, 1.6, 0.35)}</defs>
  <circle cx="12" cy="12" r="11" fill="#0b0910" stroke="${RARITY_COLOR[rarity]}" stroke-width="0.8"/>
  <path d="${e.glyph}" fill="url(#${h})" stroke="${e.color}" stroke-width="1" filter="url(#${g})" transform="translate(4 4) scale(0.66)"/>
</svg>`;
}
