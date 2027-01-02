// node portrait3d.cjs <dev server address> <art> <folder>: the three-quarter look of a figure on black and on white, for portrait3d.py
const { chromium } = require('playwright'), [, , base, art, out, whole] = process.argv; // "whole": all six views, for wings.py to paint first (CELL=1024), then the front one is cut out
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, bg] of [['black', '0x000000'], ['white', '0xffffff']]) {
    const p = await b.newPage({ viewport: { width: 3072, height: 2048 } });
    await p.route('**/views.html*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('s.background = new THREE.Color(0x8a8f98)', `s.background = new THREE.Color(${bg})`) }); });
    await p.goto(`${base}/art-src/foes49/views.html?a=${art}&cell=1024${whole ? '' : '&painted=1'}`); await p.waitForFunction('window.READY', null, { timeout: 90000, polling: 200 });
    await p.screenshot({ path: `${out}/${name}.png`, ...(whole ? {} : { clip: { x: 2048, y: 1024, width: 1024, height: 1024 } }) }); await p.close();
  }
  await b.close();
})();
