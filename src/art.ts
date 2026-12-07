// Procedural fallback art: ink engraving + neon runes.
import { CLASSES, ELEMENTS, RARITY_COLOR, type El, type HeroClass, type Rarity } from './data';

let uid = 0;
const id = (p: string) => `${p}${++uid}`;

const hatch = (pid: string, color = '#d8cfb8', angle = 35, gap = 3, op = 0.18) =>
  `<pattern id="${pid}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
     <line x1="0" y1="0" x2="0" y2="${gap}" stroke="${color}" stroke-width="0.6" opacity="${op}"/></pattern>`;

const glow = (fid: string, sd = 2.2) =>
  `<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}" result="b"/>
   <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

// Rune ring: outer circle with glyph ticks.
function runeRing(cx: number, cy: number, r: number, color: string, f: string, spin = true) {
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r1 = r - (i % 3 === 0 ? 7 : 3);
    return `<line x1="${cx + Math.cos(a) * r}" y1="${cy + Math.sin(a) * r}" x2="${cx + Math.cos(a) * r1}" y2="${cy + Math.sin(a) * r1}"/>`;
  }).join('');
  return `<g class="${spin ? 'spin' : ''}" style="transform-origin:${cx}px ${cy}px" filter="url(#${f})" stroke="${color}" stroke-width="1.1" fill="none">
    <circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${r - 10}" stroke-dasharray="2 5"/>${ticks}</g>`;
}

// Class silhouettes: simple but readable.
function silhouette(cls: HeroClass, color: string, f: string) {
  const ink = '#0b0910';
  const body: Record<HeroClass, string> = {
    smith: `<path d="M60 250 Q62 180 100 168 Q138 180 140 250 Z" fill="${ink}"/>
            <path d="M74 120 Q74 86 100 84 Q126 86 126 120 Q126 156 100 162 Q74 156 74 120 Z" fill="${ink}"/>
            <path d="M128 196 L162 150 L172 158 L140 204 Z" fill="${ink}"/><rect x="156" y="136" width="26" height="16" rx="2" fill="${ink}" transform="rotate(38 169 144)"/>`,
    hacker: `<path d="M56 250 Q60 176 100 166 Q140 176 144 250 Z" fill="${ink}"/>
            <path d="M68 132 Q66 82 100 78 Q134 82 132 132 L124 162 L76 162 Z" fill="${ink}"/>
            <rect x="80" y="118" width="40" height="8" rx="2" fill="${color}" filter="url(#${f})"/>`,
    hunter: `<path d="M58 250 Q64 182 100 170 Q136 182 142 250 Z" fill="${ink}"/>
            <path d="M70 140 L100 70 L130 140 Q120 164 100 166 Q80 164 70 140 Z" fill="${ink}"/>
            <path d="M40 120 Q30 190 64 240" stroke="${ink}" stroke-width="5" fill="none"/><line x1="44" y1="128" x2="62" y2="236" stroke="${color}" stroke-width="0.8" filter="url(#${f})"/>`,
    oracle: `<path d="M50 250 Q60 170 100 160 Q140 170 150 250 Z" fill="${ink}"/>
            <path d="M72 140 Q70 92 100 88 Q130 92 128 140 Q120 160 100 162 Q80 160 72 140 Z" fill="${ink}"/>
            <circle cx="100" cy="74" r="9" fill="none" stroke="${color}" stroke-width="1.4" filter="url(#${f})"/>`,
    warden: `<path d="M52 250 L58 178 Q100 160 142 178 L148 250 Z" fill="${ink}"/>
            <path d="M74 150 L72 96 Q100 80 128 96 L126 150 Q100 168 74 150 Z" fill="${ink}"/>
            <path d="M40 170 L72 160 L72 236 L40 226 Z" fill="${ink}" stroke="${color}" stroke-width="0.8"/>`,
    medic: `<path d="M54 250 Q60 176 100 166 Q140 176 146 250 Z" fill="${ink}"/>
            <path d="M74 132 Q72 88 100 84 Q128 88 126 132 Q120 158 100 162 Q80 158 74 132 Z" fill="${ink}"/>
            <path d="M96 196 h8 v10 h10 v8 h-10 v10 h-8 v-10 h-10 v-8 h10 Z" fill="${color}" filter="url(#${f})"/>`,
    scout: `<path d="M58 250 Q62 180 100 170 Q138 180 142 250 Z" fill="${ink}"/>
            <path d="M72 136 Q70 92 100 88 Q130 92 128 136 Q120 160 100 164 Q80 160 72 136 Z" fill="${ink}"/>
            <circle cx="100" cy="86" r="7" fill="${color}" filter="url(#${f})"/>`,
  };
  const eyes = cls === 'hacker' ? '' :
    `<circle cx="90" cy="124" r="2.4" fill="${color}" filter="url(#${f})"/><circle cx="110" cy="124" r="2.4" fill="${color}" filter="url(#${f})"/>`;
  return body[cls] + eyes;
}

export function heroCard(cls: HeroClass, name: string, rarity: Rarity, power: number): string {
  const c = CLASSES[cls].color, rc = RARITY_COLOR[rarity];
  const h = id('h'), g = id('g'), bg = id('bg'), sol = id('s');
  const gems = Array.from({ length: rarity + 1 }, (_, i) =>
    `<path d="M${92 - rarity * 6 + i * 12} 282 l4 -5 l4 5 l-4 5 z" fill="${rc}" filter="url(#${g})"/>`).join('');
  return `<svg class="card r${rarity}" viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg">
  <defs>${hatch(h)}${glow(g)}
    <radialGradient id="${bg}" cx="50%" cy="38%" r="60%"><stop offset="0" stop-color="${c}" stop-opacity="0.35"/><stop offset="1" stop-color="#0b0910" stop-opacity="0"/></radialGradient>
    <linearGradient id="${sol}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient>
  </defs>
  <rect width="200" height="300" rx="10" fill="#120f18"/>
  <rect width="200" height="300" rx="10" fill="url(#${h})"/>
  <rect width="200" height="300" rx="10" fill="url(#${bg})"/>
  ${runeRing(100, 118, 62, c, g)}
  ${silhouette(cls, c, g)}
  <rect x="6" y="6" width="188" height="288" rx="8" fill="none" stroke="#c9a86a" stroke-width="1.4" opacity="0.85"/>
  <rect x="11" y="11" width="178" height="278" rx="6" fill="none" stroke="url(#${sol})" stroke-width="0.9" filter="url(#${g})" opacity="0.9"/>
  <path d="M6 30 L30 6 M170 6 L194 30 M6 270 L30 294 M170 294 L194 270" stroke="#c9a86a" stroke-width="1.2"/>
  <rect x="18" y="228" width="164" height="42" rx="4" fill="#0b0910" stroke="#c9a86a" stroke-width="0.8"/>
  <text x="100" y="246" text-anchor="middle" class="t-name">${name}</text>
  <text x="100" y="262" text-anchor="middle" class="t-sub" fill="${c}">${CLASSES[cls].name} · power ${power}</text>
  <circle cx="30" cy="30" r="14" fill="#0b0910" stroke="${rc}" stroke-width="1.2" filter="url(#${g})"/>
  <text x="30" y="35" text-anchor="middle" class="t-pow" fill="${rc}">${power}</text>
  ${gems}
</svg>`;
}

export function elementIcon(el: El, rarity: Rarity, size = 44): string {
  const e = ELEMENTS[el], g = id('g'), h = id('h');
  return `<svg class="mat" width="${size}" height="${size}" viewBox="0 0 24 24">
  <defs>${glow(g, 0.9)}${hatch(h, e.color, 45, 1.6, 0.35)}</defs>
  <circle cx="12" cy="12" r="11" fill="#0b0910" stroke="${RARITY_COLOR[rarity]}" stroke-width="0.8"/>
  <path d="${e.glyph}" fill="url(#${h})" stroke="${e.color}" stroke-width="1" filter="url(#${g})" transform="translate(4 4) scale(0.66)"/>
</svg>`;
}

export function chestSvg(open = false): string {
  const g = id('g'), h = id('h'), sol = id('s');
  return `<svg class="chest ${open ? 'open' : ''}" viewBox="0 0 220 180">
  <defs>${glow(g, 3)}${hatch(h, '#d8cfb8', 30, 2.6, 0.25)}
    <linearGradient id="${sol}" x1="0" x2="1"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient></defs>
  <ellipse cx="110" cy="160" rx="90" ry="10" fill="url(#${sol})" opacity="0.35" filter="url(#${g})"/>
  <g class="lid"><path d="M28 70 Q110 10 192 70 L192 84 L28 84 Z" fill="#1a1522" stroke="#c9a86a" stroke-width="2"/>
    <path d="M28 70 Q110 10 192 70 L192 84 L28 84 Z" fill="url(#${h})"/>
    <path d="M60 52 Q110 24 160 52" stroke="url(#${sol})" stroke-width="2" fill="none" filter="url(#${g})"/></g>
  <rect x="28" y="84" width="164" height="70" fill="#1a1522" stroke="#c9a86a" stroke-width="2"/>
  <rect x="28" y="84" width="164" height="70" fill="url(#${h})"/>
  <path d="M48 84 V154 M172 84 V154" stroke="#c9a86a" stroke-width="2"/>
  <rect x="96" y="92" width="28" height="34" rx="4" fill="#0b0910" stroke="url(#${sol})" stroke-width="2" filter="url(#${g})"/>
  <circle cx="110" cy="106" r="4" fill="#14f195" filter="url(#${g})"/><path d="M110 108 L110 118" stroke="#14f195" stroke-width="3"/>
  <g class="beam" opacity="0"><path d="M60 84 L110 -40 L160 84 Z" fill="url(#${sol})" opacity="0.5" filter="url(#${g})"/></g>
</svg>`;
}

export function keySvg(): string {
  const g = id('g'), sol = id('s');
  return `<svg class="key" viewBox="0 0 120 48"><defs>${glow(g, 1.6)}
   <linearGradient id="${sol}" x1="0" x2="1"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient></defs>
   <g filter="url(#${g})" stroke="url(#${sol})" stroke-width="3" fill="none">
   <circle cx="22" cy="24" r="14"/><circle cx="22" cy="24" r="6"/><path d="M36 24 H110 M92 24 V36 M102 24 V32"/></g></svg>`;
}

export function heartSvg(): string {
  const g = id('g');
  return `<svg class="heart" viewBox="0 0 24 24" width="44" height="44"><defs>${glow(g, 1.2)}</defs>
  <path d="M12 21 C3 14 2 8 6 5 C9 3 11 5 12 7 C13 5 15 3 18 5 C22 8 21 14 12 21 Z" fill="#0b0910" stroke="#14f195" stroke-width="1.2" filter="url(#${g})"/>
  <path d="M12 8 L10 13 L13 13 L11 18" stroke="#9945ff" stroke-width="1.2" fill="none" filter="url(#${g})"/></svg>`;
}

export function itemIcon(slot: string, rarity: Rarity, color: string): string {
  const g = id('g');
  const shape = slot === 'weapon' ? 'M5 19 L17 7 L19 5 L19 7 L7 19 Z M4 16 L8 20' :
    slot === 'armor' ? 'M6 4 L12 6 L18 4 L18 12 Q18 18 12 21 Q6 18 6 12 Z' : 'M12 3 L14 10 L21 12 L14 14 L12 21 L10 14 L3 12 L10 10 Z';
  return `<svg width="44" height="44" viewBox="0 0 24 24"><defs>${glow(g, 0.9)}</defs>
  <circle cx="12" cy="12" r="11" fill="#0b0910" stroke="${RARITY_COLOR[rarity]}" stroke-width="0.9"/>
  <path d="${shape}" fill="none" stroke="${color}" stroke-width="1.3" filter="url(#${g})" transform="translate(2.4 2.4) scale(0.8)"/></svg>`;
}

// Backdrop: engraved sky with the rift crack.
export function riftBackdrop(): string {
  const g = id('g'), h = id('h'), sol = id('s');
  return `<svg class="backdrop" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
  <defs>${glow(g, 6)}${hatch(h, '#d8cfb8', 20, 5, 0.06)}
   <linearGradient id="${sol}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9945ff"/><stop offset="1" stop-color="#14f195"/></linearGradient></defs>
  <rect width="1200" height="800" fill="#07060b"/><rect width="1200" height="800" fill="url(#${h})"/>
  ${[180, 260, 340, 420].map(r => `<circle cx="900" cy="140" r="${r}" fill="none" stroke="#d8cfb8" stroke-opacity="0.05"/>`).join('')}
  <path class="rift" d="M760 -10 L820 120 L790 160 L870 290 L840 330 L930 520 L900 560 L980 820" stroke="url(#${sol})" stroke-width="3" fill="none" filter="url(#${g})"/>
  <path d="M0 700 L120 640 L180 660 L260 600 L340 630 L420 560 L520 610 L600 580 L700 640 L820 600 L940 660 L1080 620 L1200 670 L1200 800 L0 800 Z" fill="#0d0b12" stroke="#d8cfb8" stroke-opacity="0.12"/>
</svg>`;
}
