// npx vite --port 4190, then: node art-src/rarity43/shots.cjs <out folder>  (PNG, 900x760; Pillow makes the WebP)
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 760 } }); p.on('pageerror', e => console.log(e.message));
  await p.goto('http://localhost:4190/art-src/rarity43/lights.html'); await p.waitForFunction('window.ready', null, { timeout: 40000 });
  for (const n of [1, 2, 3, 4]) fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate(x => shoot(x), n)).split(',')[1], 'base64')); await b.close(); })();
