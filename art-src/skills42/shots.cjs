// npx vite --port 4190, then: node art-src/skills42/shots.cjs <out folder>  (PNG, 384 px; cwebp or Pillow makes the WebP)
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 384, height: 384 } }); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto('http://localhost:4190/art-src/skills42/icons.html'); await p.waitForFunction('window.ready', null, { timeout: 40000 });
  for (const n of await p.evaluate('names')) fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await p.evaluate(x => shoot(x), n)).split(',')[1], 'base64')); await b.close(); })();
