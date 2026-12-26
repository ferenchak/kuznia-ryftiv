// v53: painting a casting. Pure pixels, no page: runs in a worker (cast.worker.ts) and in tests. The photographed figures
// share three materials that stand apart by hue: brass trim, violet cloth and enamel, cyan light. Each is turned into
// another metal, another cloth and another light, keeping every highlight and shadow of the photograph.
export interface Look { metal: number; cloth: number; light: number }
type Paint = [r: number, g: number, b: number, /** how much of the colour */ sat: number, /** brightness */ val: number];
const hex = (c: string, sat: number, val: number): Paint => { const v = parseInt(c, 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255, m = Math.max(r, g, b); return [r / m, g / m, b / m, sat, val]; };
/** 0 is the photograph as it is. The last metal, black steel, is kept for the first hundredth of each rarity. */
export const METALS: { name: string; rim: string; p: Paint | null }[] = [
  { name: 'Brass', rim: '#b98d47', p: null }, { name: 'Silver', rim: '#b9c4d0', p: hex('c3d2e4', 0.5, 1.12) }, { name: 'Copper', rim: '#c4663f', p: hex('d0582c', 1.15, 0.98) },
  { name: 'Iron', rim: '#8a8f96', p: hex('a7adb6', 0.35, 0.8) }, { name: 'Pale gold', rim: '#e6cf8c', p: hex('ffe08a', 0.85, 1.2) }, { name: 'Black steel', rim: '#59616e', p: hex('8fa3c4', 0.5, 0.5) },
];
export const CLOTHS: { name: string; p: Paint | null }[] = [
  { name: 'violet', p: null }, { name: 'oxblood', p: hex('d0243c', 1.15, 1) }, { name: 'deep blue', p: hex('2f74e0', 1.15, 1.04) }, { name: 'moss', p: hex('7fae4a', 0.95, 0.92) },
  { name: 'ochre', p: hex('e2a030', 1.1, 1.05) }, { name: 'bone', p: hex('fff0d0', 0.45, 1.3) }, { name: 'soot', p: hex('b8b4c0', 0.3, 0.62) }, { name: 'teal', p: hex('1fa79c', 1.05, 0.98) },
];
export const LIGHTS: { name: string; css: string; p: Paint | null }[] = [
  { name: 'cyan', css: '#46e6ff', p: null }, { name: 'ember', css: '#ff9a3c', p: hex('ff8a24', 1.1, 1.06) }, { name: 'green', css: '#5cf08e', p: hex('3df07c', 0.95, 1) }, { name: 'rose', css: '#ff78c4', p: hex('ff58b8', 0.95, 1.06) },
  { name: 'white', css: '#e8f2ff', p: hex('dfeaff', 0.35, 1.1) }, { name: 'violet', css: '#ab80ff', p: hex('9a6cff', 1, 1.08) }, { name: 'gold', css: '#ffd257', p: hex('ffc93a', 1.05, 1.06) }, { name: 'red', css: '#ff5548', p: hex('ff3a30', 1.1, 1.06) },
];
/** Where each face is: centre x, centre y and size, in shares of the picture (x of its width, the rest of its height); the big picture, then the small one. From art-src/heroes47/faces.py. */
export const FACE: Record<string, number[]> = { alder: [0.517, 0.084, 0.192, 0.475, 0.084, 0.192], bila: [0.556, 0.098, 0.244, 0.494, 0.098, 0.244], bohdan: [0.499, 0.084, 0.192, 0.519, 0.084, 0.192], bor: [0.494, 0.111, 0.277, 0.419, 0.111, 0.277], danka: [0.492, 0.117, 0.188, 0.475, 0.117, 0.188], eos: [0.561, 0.080, 0.206, 0.625, 0.080, 0.206], fedir: [0.413, 0.070, 0.192, 0.456, 0.070, 0.192], halyna: [0.509, 0.066, 0.192, 0.481, 0.066, 0.192], hnat: [0.498, 0.070, 0.188, 0.581, 0.070, 0.188], iryna: [0.512, 0.089, 0.206, 0.556, 0.089, 0.206], ivo: [0.529, 0.080, 0.188, 0.531, 0.080, 0.188], kael: [0.507, 0.113, 0.253, 0.463, 0.113, 0.253], kit: [0.517, 0.070, 0.188, 0.494, 0.070, 0.188], lada: [0.539, 0.075, 0.188, 0.531, 0.075, 0.188], lesya: [0.523, 0.075, 0.202, 0.519, 0.075, 0.202], lira: [0.518, 0.080, 0.192, 0.625, 0.080, 0.192], marta: [0.498, 0.080, 0.197, 0.475, 0.080, 0.197], mia: [0.490, 0.113, 0.192, 0.481, 0.113, 0.192], mykyta: [0.517, 0.202, 0.216, 0.500, 0.202, 0.216], myron: [0.521, 0.070, 0.197, 0.562, 0.070, 0.197], nyx: [0.547, 0.103, 0.216, 0.544, 0.103, 0.216], olena: [0.540, 0.066, 0.183, 0.500, 0.066, 0.183], oles: [0.522, 0.150, 0.188, 0.475, 0.150, 0.188], orysia: [0.501, 0.066, 0.183, 0.425, 0.066, 0.183], ostap: [0.502, 0.085, 0.216, 0.588, 0.085, 0.216], pylyp: [0.518, 0.075, 0.201, 0.613, 0.076, 0.201], ruzha: [0.498, 0.084, 0.202, 0.438, 0.084, 0.202], sava: [0.488, 0.168, 0.245, 0.500, 0.168, 0.245], stepan: [0.488, 0.071, 0.223, 0.469, 0.071, 0.223], svit: [0.525, 0.089, 0.211, 0.456, 0.089, 0.211], taras: [0.509, 0.173, 0.192, 0.494, 0.173, 0.192], tor: [0.564, 0.131, 0.305, 0.588, 0.131, 0.305], vira: [0.513, 0.080, 0.192, 0.569, 0.080, 0.192], vixen: [0.504, 0.098, 0.234, 0.419, 0.098, 0.234], vovk: [0.457, 0.208, 0.194, 0.450, 0.208, 0.194], wren: [0.507, 0.080, 0.197, 0.419, 0.080, 0.197], yarko: [0.522, 0.096, 0.230, 0.400, 0.096, 0.230], yevka: [0.363, 0.084, 0.197, 0.406, 0.084, 0.197], zina: [0.521, 0.098, 0.202, 0.556, 0.098, 0.202], zoryana: [0.510, 0.084, 0.206, 0.562, 0.084, 0.206] };
/** Heroes whose skin, hair or fur can be seen. Skin and brass share a hue, so metal is never touched there. The number: how far round the face, 1 by itself, more for a long beard or loose hair. */
const BARE: Record<string, number> = { alder: 1, bila: 1.1, bor: 1.75, danka: 1.1, fedir: 1.1, halyna: 1.1, hnat: 1, iryna: 0.9, ivo: 1, kael: 1.1, kit: 1, lada: 1, lesya: 1, mia: 1.15, mykyta: 1.1, olena: 1.1, oles: 1.1, orysia: 1.1, pylyp: 1, ruzha: 1, sava: 1.1, stepan: 1.15, taras: 1, vira: 1.15, vixen: 1.25, vovk: 1, yevka: 1.15, zina: 1 };
const ramp = (x: number, a: number, b: number) => x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
const band = (x: number, a: number, b: number, soft: number) => ramp(x, a - soft, a) * (1 - ramp(x, b, b + soft));

/** Repaints RGBA pixels in place. `kind`: the big figure, the small one, or the face picture. */
export function paint(d: Uint8ClampedArray, W: number, H: number, hid: string, look: Look, kind: 'big' | 'small' | 'face') {
  const M = METALS[look.metal].p, C = CLOTHS[look.cloth].p, L = LIGHTS[look.light].p; if (!M && !C && !L) return;
  const f = FACE[hid], bare = BARE[hid] ?? 0, k = kind === 'small' ? 3 : 0;
  const fx = kind === 'face' ? W / 2 : (f?.[k] ?? 0.5) * W, fy = kind === 'face' ? H / 2 : (f?.[k + 1] ?? 0.1) * H, side = kind === 'face' ? H : (f?.[k + 2] ?? 0.2) * H;
  const rx = side * 0.46 * Math.min(1.3, bare), ry = side * 0.56 * bare, cy = fy + (bare > 1.5 ? side * 0.42 : 0);
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    if (d[o + 3] < 3) continue;
    const r = d[o], g = d[o + 1], b = d[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn; if (c < 14 || mx < 18) continue;
    const s = c / mx, v = mx / 255; let h = mx === r ? (g - b) / c : mx === g ? 2 + (b - r) / c : 4 + (r - g) / c; h *= 60; if (h < 0) h += 360;
    let p: Paint | null, m: number;
    if (h < 70) {
      if (!M) continue; p = M; m = band(h, 24, 54, 9) * ramp(s, 0.16, 0.36) * ramp(v, 0.1, 0.24); if (m < 0.02) continue;
      if (bare) { const q = Math.hypot((x - fx) / rx, (y - cy) / ry); if (q < 1) continue; if (q < 1.35) m *= (q - 1) / 0.35; if (q < 2.2) m *= ramp(h, 29, 34); /* neck and loose hair just outside */ }
    } else if (h > 150 && h < 225) { if (!L) continue; p = L; m = band(h, 163, 208, 10) * ramp(s, 0.28, 0.48) * ramp(v, 0.3, 0.5); }
    else if (h > 236 && h < 340) { if (!C) continue; p = C; m = band(h, 252, 322, 12) * ramp(s, 0.16, 0.34) * ramp(v, 0.06, 0.16); }
    else continue;
    if (m < 0.02) continue;
    const q = Math.min(1, s * p[3]), w = mx * p[4], n = 1 - q;
    d[o] = r + (w * (n + q * p[0]) - r) * m; d[o + 1] = g + (w * (n + q * p[1]) - g) * m; d[o + 2] = b + (w * (n + q * p[2]) - b) * m;
  }
}
