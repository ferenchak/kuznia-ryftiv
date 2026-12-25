// v53, redone in v60: painting a casting. Pure pixels, no page: runs in a worker (cast.worker.ts), on the server (share.mjs)
// and in tests. Every hero is painted in a colour world of their own, and a number must not take it away. So a number
// changes three things only: the tone of the bare metal, how the hero's own colours are finished, and the light they carry.
// Every highlight and shadow of the painting stays.
export interface Look { metal: number; cloth: number; light: number }
type Paint = [r: number, g: number, b: number, /** how much of the colour */ sat: number, /** brightness */ val: number];
const hex = (c: string, sat: number, val: number): Paint => { const v = parseInt(c, 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255, m = Math.max(r, g, b); return [r / m, g / m, b / m, sat, val]; };
/** The bare metal. 0 is the painting as it is. The last, black steel, is kept for the first hundredth of each rarity. */
export const METALS: { name: string; rim: string; p: Paint | null }[] = [
  { name: 'Steel', rim: '#a4abb6', p: null }, { name: 'Silver', rim: '#c9d6e4', p: hex('dbe8fa', 0.1, 1.2) }, { name: 'Copper', rim: '#c4663f', p: hex('e8926a', 0.4, 0.98) },
  { name: 'Iron', rim: '#7c8087', p: hex('b4bac4', 0.08, 0.7) }, { name: 'Pale gold', rim: '#e6cf8c', p: hex('f4d489', 0.42, 1.08) }, { name: 'Black steel', rim: '#59616e', p: hex('8fa3c4', 0.22, 0.42) },
];
/** How the hero's own colours are finished: a turn of the hue in degrees, how much colour, how bright. 0 is the painting. */
export const FINISHES: { name: string; p: [turn: number, sat: number, val: number] | null }[] = [
  { name: 'true', p: null }, { name: 'deep', p: [0, 1.2, 0.8] }, { name: 'pale', p: [0, 0.72, 1.16] }, { name: 'warm', p: [-16, 1.08, 1.02] },
  { name: 'cool', p: [16, 1.02, 0.98] }, { name: 'faded', p: [0, 0.48, 1] }, { name: 'vivid', p: [0, 1.42, 1.04] }, { name: 'smoky', p: [-6, 0.62, 0.74] },
];
export const LIGHTS: { name: string; css: string; p: Paint }[] = [
  { name: 'cyan', css: '#46e6ff', p: hex('4adfff', 1.05, 1) }, { name: 'ember', css: '#ff9a3c', p: hex('ff8a24', 1.1, 1.03) }, { name: 'green', css: '#5cf08e', p: hex('3df07c', 0.95, 1) }, { name: 'rose', css: '#ff78c4', p: hex('ff58b8', 0.95, 1.03) },
  { name: 'white', css: '#e8f2ff', p: hex('dfeaff', 0.35, 1.08) }, { name: 'violet', css: '#ab80ff', p: hex('9a6cff', 1, 1.04) }, { name: 'gold', css: '#ffd257', p: hex('ffc93a', 1.05, 1.03) }, { name: 'red', css: '#ff5548', p: hex('ff3a30', 1.1, 1.03) },
];
/** The light a hero carries: its hues, and how strong a colour and how bright a pixel must be to count as light. A hero who is not here carries none: the light then falls on their edge from one side. */
const GLOW: Record<string, [h0: number, h1: number, sat: number, val: number]> = {
  bor: [4, 60, 0.55, 0.78], lira: [168, 204, 0.3, 0.6], wren: [180, 215, 0.25, 0.7], eos: [255, 305, 0.25, 0.5], tor: [28, 56, 0.6, 0.85], olena: [85, 145, 0.4, 0.5], danka: [165, 212, 0.38, 0.66], ruzha: [28, 58, 0.62, 0.93],
  mia: [255, 322, 0.28, 0.55], nyx: [225, 282, 0.18, 0.66], ostap: [12, 52, 0.55, 0.84], marta: [72, 172, 0.36, 0.42], kael: [190, 222, 0.32, 0.6], zoryana: [8, 48, 0.42, 0.86], myron: [168, 205, 0.3, 0.55], lesya: [222, 275, 0.25, 0.6], bila: [190, 222, 0.28, 0.72],
  vovk: [180, 215, 0.22, 0.68], zina: [50, 92, 0.45, 0.76], iryna: [0, 14, 0.42, 0.6], svit: [30, 56, 0.5, 0.93], fedir: [90, 146, 0.35, 0.55], lada: [80, 150, 0.55, 0.7], orysia: [250, 300, 0.25, 0.5], mykyta: [34, 58, 0.35, 0.92], vira: [170, 205, 0.25, 0.55], alder: [255, 302, 0.3, 0.5], hnat: [4, 42, 0.7, 0.8],
};
/** Where each face is: centre x, centre y and size, in shares of the picture (x of its width, the rest of its height); the big picture, then the small one. From art-src/heroes60/faces.py. */
export const FACE: Record<string, number[]> = { bor: [.517, .197, .244, .500, .197, .244], lira: [.616, .084, .150, .581, .084, .150], wren: [.523, .094, .159, .459, .094, .159], eos: [.471, .157, .168, .528, .155, .169], tor: [.529, .136, .201, .500, .136, .201], olena: [.589, .113, .188, .512, .113, .188], pylyp: [.494, .157, .206, .544, .155, .206], danka: [.526, .089, .150, .647, .089, .150], bohdan: [.507, .108, .190, .487, .108, .190], ruzha: [.545, .174, .183, .553, .173, .183], sava: [.497, .189, .244, .559, .189, .244], mia: [.531, .211, .145, .519, .211, .145], nyx: [.483, .194, .159, .541, .192, .159], vixen: [.643, .136, .220, .588, .136, .220], ostap: [.439, .251, .184, .447, .249, .184], marta: [.534, .115, .197, .509, .115, .197], kael: [.565, .230, .206, .500, .230, .206], zoryana: [.514, .095, .150, .409, .094, .150], kit: [.573, .175, .272, .472, .174, .273], myron: [.478, .084, .164, .519, .084, .164], lesya: [.568, .142, .150, .500, .141, .150], yarko: [.592, .136, .231, .519, .135, .231], bila: [.476, .192, .164, .447, .192, .164], vovk: [.504, .122, .234, .547, .122, .234], zina: [.455, .130, .150, .506, .129, .150], iryna: [.502, .080, .136, .544, .080, .136], svit: [.549, .305, .188, .650, .305, .188], stepan: [.520, .119, .222, .525, .119, .222], halyna: [.429, .084, .150, .525, .084, .150], fedir: [.465, .199, .197, .562, .199, .197], lada: [.582, .113, .169, .588, .113, .169], ivo: [.493, .118, .178, .562, .117, .178], orysia: [.470, .106, .169, .494, .105, .169], mykyta: [.645, .192, .303, .641, .192, .303], oles: [.502, .098, .164, .578, .098, .164], vira: [.546, .103, .145, .537, .103, .145], yevka: [.435, .147, .187, .494, .145, .188], taras: [.498, .208, .197, .525, .206, .197], alder: [.480, .195, .200, .594, .195, .200], hnat: [.475, .223, .234, .537, .223, .234] };
/** Heroes whose skin, hair or fur can be seen: a number never changes it. The number: how far round the face, 1 by itself, more for a long beard or loose hair. */
const BARE: Record<string, number> = { bor: 1.35, lira: 1, wren: 1.2, eos: 1, olena: 1.3, pylyp: 1, danka: 1.7, ruzha: 1.1, sava: 1.15, mia: 1.2, nyx: 1, vixen: 1.2, zoryana: 2, kit: 1.15, lesya: 1.3, yarko: 1.1, bila: 0.8, vovk: 1, zina: 1.1, iryna: 1, svit: 0.75, stepan: 1.15, halyna: 1.1, fedir: 1.25, lada: 1.1, ivo: 1.1, orysia: 0.8, mykyta: 1, oles: 1, vira: 1.6, yevka: 1.3, taras: 1.2, alder: 1, hnat: 1 };
/** Bare arms and hands far from the face: a finish hardly touches skin tones on these heroes. */
const SKIN = new Set(['bor', 'lesya', 'olena', 'danka', 'zoryana', 'ruzha', 'sava', 'eos', 'yevka', 'ivo', 'fedir', 'taras', 'mykyta', 'zina']);
const ramp = (x: number, a: number, b: number) => x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
/** The colour matrix of a finish: turn the hue, then the strength of the colour, then the brightness. */
function mix([turn, sat, val]: [number, number, number]): number[] {
  const c = Math.cos(turn * Math.PI / 180), n = Math.sin(turn * Math.PI / 180), R = 0.3, G = 0.59, B = 0.11, t = [R + c * (1 - R) - n * R, G - c * G - n * G, B - c * B + n * (1 - B), R - c * R + n * 0.143, G + c * (1 - G) + n * 0.14, B - c * B - n * 0.283, R - c * R - n * (1 - R), G - c * G + n * G, B + c * (1 - B) + n * B];
  return t.map((v, i) => (v * sat + [R, G, B][i % 3] * (1 - sat)) * val);
}

/** Repaints RGBA pixels in place. `kind`: the big figure, the small one, or the face picture. */
export function paint(d: Uint8ClampedArray, W: number, H: number, hid: string, look: Look, kind: 'big' | 'small' | 'face') {
  const M = METALS[look.metal].p, F = FINISHES[look.cloth].p, L = LIGHTS[look.light].p, K = GLOW[hid], X = F && mix(F), arms = !!X && SKIN.has(hid), e1 = Math.max(1, Math.round(W * 0.008)), e2 = e1 * 2;
  const f = FACE[hid], bare = f ? BARE[hid] ?? 0 : 0, k = kind === 'small' ? 3 : 0;
  const fx = kind === 'face' ? W / 2 : (f?.[k] ?? 0.5) * W, fy = kind === 'face' ? H / 2 : (f?.[k + 1] ?? 0.1) * H, side = kind === 'face' ? H : (f?.[k + 2] ?? 0.2) * H, rx = side * 0.46 * bare, ry = side * 0.56 * bare;
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    const al = d[o + 3]; if (al < 3) continue;
    const r = d[o], g = d[o + 1], b = d[o + 2], mx = Math.max(r, g, b), c = mx - Math.min(r, g, b); if (mx < 14) continue;
    const s = c / mx; let m = 1; if (bare) { const q = Math.hypot((x - fx) / rx, (y - fy) / ry); m = ramp(q, 0.85, 1.15); }
    let R = r, G = g, B = b, l = 0, h = -1;
    if (c > 6) { h = (mx === r ? (g - b) / c : mx === g ? 2 + (b - r) / c : 4 + (r - g) / c) * 60; if (h < 0) h += 360; }
    if (!K && kind !== 'face' && al > 200) { // no light of their own: a rim along the left edge, where the figure turns away
      const a1 = x < e1 ? 0 : d[o + 3 - e1 * 4], a2 = x < e2 ? 0 : d[o + 3 - e2 * 4], e = (a1 < 60 ? 0.62 : a2 < 60 ? 0.34 : 0) * m; if (e) { const w = 70 + mx * 0.7; l = e; R = w * L[0]; G = w * L[1]; B = w * L[2]; }
    } else if (K && c > 10) {
      const air = al < 200 ? 0.6 : 1; l = ramp(h, K[0] - 8, K[0]) * (1 - ramp(h, K[1], K[1] + 8)) * ramp(s, K[2] * 0.7 * air, K[2] * air) * ramp(mx / 255, (K[3] - 0.12) * air, K[3] * air) * m;
      if (l > 0.02) { const q = Math.min(1, s * L[3]), w = mx * L[4], n = 1 - q; R = w * (n + q * L[0]); G = w * (n + q * L[1]); B = w * (n + q * L[2]); }
    }
    let br = r, bg = g, bb = b;
    if (m > 0.02 && l < 0.98) {
      // metal is grey or cool; hair, skin, paper, leather and white-hot fire are pale too, but warm
      const warm = r >= g && g >= b, e = M && al > 200 ? warm ? 1 - (hid === 'marta' ? ramp(s, 0.3, 0.5) /* porcelain, all of it takes the tone */ : ramp(s, 0.1, 0.2)) : 1 - ramp(s, 0.2, 0.32) : 0;
      const f0 = arms && h > 4 && h < 42 && mx > 90 ? 1 - 0.85 * ramp(s, 0.16, 0.24) * (1 - ramp(s, 0.62, 0.72)) : 1;
      if (X && c > 8) { br = r * X[0] + g * X[1] + b * X[2]; bg = r * X[3] + g * X[4] + b * X[5]; bb = r * X[6] + g * X[7] + b * X[8]; if (f0 < 1) { br = r + (br - r) * f0; bg = g + (bg - g) * f0; bb = b + (bb - b) * f0; } }
      if (e > 0.02) { const w = (r * 0.3 + g * 0.59 + b * 0.11) * M![4], q = M![3], n = 1 - q; br += (w * (n + q * M![0]) - br) * e; bg += (w * (n + q * M![1]) - bg) * e; bb += (w * (n + q * M![2]) - bb) * e; }
      br = r + (br - r) * m; bg = g + (bg - g) * m; bb = b + (bb - b) * m;
    }
    d[o] = br + (R - br) * l; d[o + 1] = bg + (G - bg) * l; d[o + 2] = bb + (B - bb) * l;
  }
}
