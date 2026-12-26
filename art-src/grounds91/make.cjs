// v91: five grounds that tell a hero's rarity at a glance. Built on the paintings of v59; each has one sign of its own
// that stays clear of the hero: plain stone, a green glow, a rune ring, lightning, a sun with rays. node art-src/grounds91/make.cjs [out]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), out = process.argv[2] ?? path.join(R, 'public/img/v91'); fs.mkdirSync(out, { recursive: true });
const W = 900, H = 990, CX = 450, CY = 350;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const src = i => 'data:image/webp;base64,' + fs.readFileSync(path.join(R, `public/img/v59/bg-${i}.webp`)).toString('base64');
const paint = (i, y0, f) => `<image href="${src(i)}" x="0" y="${-y0 * W / 590}" width="${W}" height="${1690 * W / 590}" preserveAspectRatio="xMidYMid slice" style="filter:${f}"/>`;
const pol = (r, a) => [CX + r * Math.cos(a), CY + r * Math.sin(a)].map(x => x.toFixed(1)).join(' ');
const bolt = (x0, y0, x1, y1, w, n = 7) => { const p = [[x0, y0]]; for (let i = 1; i < n; i++) { const t = i / n, k = 46 * (1 - Math.abs(t - .5)); p.push([x0 + (x1 - x0) * t + (rnd() - .5) * 2 * k, y0 + (y1 - y0) * t + (rnd() - .5) * 2 * k]); } p.push([x1, y1]); const d = 'M' + p.map(q => q.map(x => x.toFixed(0)).join(' ')).join('L');
  return `<path d="${d}" fill="none" stroke="#a24dff" stroke-width="${w * 5}" stroke-linejoin="round" opacity=".55" filter="url(#b)"/><path d="${d}" fill="none" stroke="#f3e2ff" stroke-width="${w * 1.5}" stroke-linejoin="round" stroke-linecap="round"/>`; };
const glow = (id, c, r, o = 1) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${r}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
// made-up marks (moon, drop, step, eye...), not letters of any real script
const RUNES = ['M0 -16A16 16 0 1 0 14 8A13 13 0 1 1 0 -16Z', 'M-14 14L0 -14L14 14Z', 'M-14 0H14M0 -5V-16M0 5V16', 'M-12 -12H12V12H-12Z', 'M-15 10Q0 -18 15 10', 'M0 -16V-2M-12 12L0 -2L12 12M-12 12H12', 'M-14 -10L0 4L14 -10M-14 6L0 20L14 6', 'M-14 0A14 14 0 0 1 14 0A14 14 0 0 1 -14 0'];
const G = [
  () => paint(0, 420, 'grayscale(1) brightness(1.02) contrast(1.02)'),
  () => paint(1, 420, 'grayscale(1) brightness(.95)') + `<rect width="${W}" height="${H}" fill="#2f9a48" style="mix-blend-mode:color"/><rect width="${W}" height="${H}" fill="#1d6a35" opacity=".35"/>${paint(1, 420, 'saturate(2) hue-rotate(18deg) brightness(.9)').replace('style="', 'opacity=".45" style="')}<defs>${glow('g1', '#a8ff9a', 470, .85)}</defs><rect width="${W}" height="${H}" fill="url(#g1)" style="mix-blend-mode:screen"/>`,
  () => paint(2, 200, 'brightness(.62) saturate(1.25)') + `<defs>${glow('g2', '#2f8dff', 560, .75)}</defs><rect width="${W}" height="${H}" fill="url(#g2)" style="mix-blend-mode:screen"/><g stroke="#bfe4ff" fill="none"><g stroke="#3fa8ff" filter="url(#b)" opacity=".9"><circle cx="${CX}" cy="${CY}" r="334" stroke-width="20"/><circle cx="${CX}" cy="${CY}" r="250" stroke-width="14"/></g><circle cx="${CX}" cy="${CY}" r="334" stroke-width="9"/><circle cx="${CX}" cy="${CY}" r="250" stroke-width="6"/>${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `<path d="${RUNES[i % 8]}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" transform="translate(${pol(292, a)}) rotate(${a * 180 / Math.PI + 90}) scale(1.2)"/>`; }).join('')}</g>`,
  () => paint(3, 60, 'brightness(.8) saturate(1.3)') + `<defs>${glow('g3', '#8a2bff', 620, .5)}</defs><rect width="${W}" height="${H}" fill="url(#g3)" style="mix-blend-mode:screen"/>${bolt(20, 0, 250, 520, 9)}${bolt(880, 0, 660, 500, 9)}${bolt(150, 260, 0, 470, 5, 5)}${bolt(770, 250, 900, 440, 5, 5)}${bolt(230, 480, 40, 860, 7)}${bolt(680, 470, 870, 820, 7)}${bolt(330, 0, 380, 200, 5, 4)}${bolt(600, 0, 540, 190, 5, 4)}`,
  () => paint(4, 340, 'brightness(.85) saturate(1.15)') + `<defs>${glow('g4', '#ffd257', 760, .95)}</defs><g fill="url(#g4)" style="mix-blend-mode:screen">${Array.from({ length: 20 }, (_, i) => { const a = (i + .5) / 20 * Math.PI * 2, w = i % 2 ? .075 : .045; return `<path d="M${pol(230, a - w * .5)}L${pol(1100, a - w)}L${pol(1100, a + w)}L${pol(230, a + w * .5)}Z"/>`; }).join('')}</g><g fill="none"><circle cx="${CX}" cy="${CY}" r="300" stroke="#ffc247" stroke-width="40" opacity=".8" filter="url(#b)"/><circle cx="${CX}" cy="${CY}" r="300" stroke="#fff3c4" stroke-width="16"/></g>`,
];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  for (const [i, g] of G.entries()) {
    await p.setContent(`<style>body{margin:0;background:#1c2538}svg{display:block}</style><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter></defs>${g()}</svg>`);
    await p.waitForTimeout(400); fs.writeFileSync(`/tmp/w/g91-${i}.png`, await p.screenshot());
  }
  await b.close();
  require('child_process').execFileSync('python3', ['-c', `from PIL import Image
for i in range(5):
    a=Image.open(f'/tmp/w/g91-{i}.png').convert('RGB'); a.save(f'${out}/bg-{i}.webp',quality=80,method=6); a.resize((420,462),Image.LANCZOS).save(f'${out}/bg-{i}-s.webp',quality=80,method=6)`]);
})();
