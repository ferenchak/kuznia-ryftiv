// draws the row of dock icons with the game's own plaza renderer
const { chromium } = require('playwright'), fs = require('fs');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', e => console.log(e.message));
  await p.goto('http://localhost:5199/art-src/plaza/plaza.html?w=720&n=_' + process.argv[3]); await p.waitForFunction('window.OK');
  const d = await p.evaluate(() => { P.draw(.8); return P.canvas.toDataURL('image/png'); }); fs.writeFileSync(`${process.argv[2]}/${process.argv[3]}.png`, Buffer.from(d.split(',')[1], 'base64')); await b.close(); })();
