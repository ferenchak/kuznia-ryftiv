// The superpower button's metal (v92): a forged ring with a worn face, drawn once and saved as a picture. node art-src/super92/make.cjs
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const S = 384, out = path.join(__dirname, '../../public/img/v92');
const noise = (id, f, sc) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="4" seed="7" result="n"/><feDiffuseLighting in="n" surfaceScale="${sc}" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting><feComposite in="l" in2="SourceAlpha" operator="in" result="lt"/><feBlend in="SourceGraphic" in2="lt" mode="multiply"/></filter>`;
const metal = (a, b, c, d) => `conic-gradient(from 215deg, ${b}, ${a} 9%, ${b} 18%, ${c} 34%, ${d} 50%, ${c} 62%, ${b} 74%, ${a} 82%, ${b} 90%, ${b})`;
const ring = (r0, r1, bg, f, extra = '') => `<div style="position:absolute;inset:${S / 2 - r1}px;border-radius:50%;background:${bg};-webkit-mask:radial-gradient(circle,transparent ${r0 - .5}px,#000 ${r0 + .5}px);filter:url(#${f});${extra}"></div>`;
const edge = (r, w, c) => `<circle cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const IRON = ['#7d8596', '#4a5162', '#2c3240', '#191d27'], BRASS = ['#f6dda0', '#c9a05a', '#8a6530', '#4d3517'];
const rivet = (a, r) => { const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r; return `<circle cx="${x + 1.5}" cy="${y + 2.5}" r="8.5" fill="#0009"/><circle cx="${x}" cy="${y}" r="8" fill="url(#rv)" stroke="#3a2812" stroke-width="1.5"/>`; };
const rivets = (n, r, o = 0) => Array.from({ length: n }, (_, i) => rivet(o + i / n * Math.PI * 2, r)).join('');
const V = {
  // a: iron collar between two brass lips, four rivets; the charge runs in the groove (r 138..154)
  a: ring(155, 190, metal(...IRON), 'n1') + ring(182, 191, metal(...BRASS), 'n2') + ring(126, 137, metal(...BRASS), 'n2') + `<svg>${edge(191, 2, '#0b0d14')}${edge(181.5, 2, '#0008')}${edge(155, 3, '#05070b')}${edge(137.5, 2, '#05070b')}${edge(125.5, 3, '#05070b')}${rivets(4, 168, Math.PI / 4)}</svg>`,
  // b: one heavy brass porthole
  b: ring(146, 190, metal(...BRASS), 'n2') + ring(146, 156, metal(...IRON), 'n1') + `<svg>${edge(191, 2, '#0b0d14')}${edge(157, 3, '#2a1c0c')}${edge(145, 4, '#05070b')}${edge(184, 1.5, '#fff3c855')}${rivets(8, 172, Math.PI / 8)}</svg>`,
  // c: dark iron with eight notches left open for the eight lights
  c: ring(134, 190, metal(...IRON), 'n1') + ring(134, 143, metal(...BRASS), 'n2') + `<svg>${edge(191, 2, '#0b0d14')}${edge(133, 4, '#05070b')}${edge(143.5, 2, '#05070b')}${edge(185, 1.5, '#ffffff22')}</svg>`,
};
(async () => { const only = process.argv[2]; const b = await chromium.launch(), p = await b.newPage({ viewport: { width: S, height: S } }); fs.mkdirSync(out, { recursive: true });
  for (const [k, h] of Object.entries(V)) { if (only && k !== only) continue; await p.setContent(`<style>body{margin:0;background:transparent}svg{position:absolute;inset:0;width:${S}px;height:${S}px}</style><svg width="0" height="0"><defs>${noise('n1', '.09', 2.2)}${noise('n2', '.05', 1.1)}</defs></svg>${h.replace('<svg>', '<svg><defs><radialGradient id="rv" cx=".35" cy=".3"><stop offset="0" stop-color="#ffe9b4"/><stop offset=".45" stop-color="#c08f45"/><stop offset="1" stop-color="#4a3114"/></radialGradient></defs>')}`);
    const f = `/tmp/super-${k}.png`; await p.screenshot({ path: f, omitBackground: true }); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],quality=90)', f, path.join(out, `super-${k}.webp`)]); }
  await b.close(); })();
