// Renders the class weapons (src/weapons3d.ts, src/arsenal.ts) to transparent 256 px icons, public/img/v36/item-1NN.webp.
// Needs the dev server: npx vite --port 5199, then: node art-src/arsenal/icons.cjs <out dir of PNGs>
const { chromium } = require('playwright'), fs = require('fs');
const CLS = ['smith', 'warden', 'scout', 'hunter', 'hacker', 'medic', 'oracle'], TIER = [0, 2, 3, 4], out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:5199/art-src/arsenal/icons.html');
  await p.waitForFunction(() => window.shot);
  for (let c = 0; c < 7; c++) for (let r = 0; r < 4; r++) {
    const d = await p.evaluate(([c, t]) => window.shot(c, t), [CLS[c], TIER[r]]);
    fs.writeFileSync(`${out}/item-${100 + c * 4 + r}.png`, Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();
