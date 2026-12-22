// the props' pictures, drawn by the game's renderer (vite on 5199). usage: node props.cjs <work dir>
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const dir = process.argv[2], b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), open = async (n, w) => { const p = await b.newPage(); await p.goto(`http://localhost:5199/art-src/plaza/plaza.html?w=${w}&n=${n}`); await p.waitForFunction('window.OK'); return p; };
  const save = (f, d) => fs.writeFileSync(`${dir}/${f}.png`, Buffer.from(d.split(',')[1], 'base64'));
  const s = await open('scaf', 600); save('scaf', await s.evaluate(() => { P.draw(.8); return P.canvas.toDataURL('image/png'); }));
  const g = await open('barge', 240); save('barge', await g.evaluate(() => { const N = 16, c = document.createElement('canvas'), W = P.canvas.width; c.width = W * N; c.height = W; const x = c.getContext('2d'); for (let i = 0; i < N; i++) { P.draw(12 * i / N + .0001); x.drawImage(P.canvas, W * i, 0); } return c.toDataURL('image/png'); }));
  await b.close(); })();
