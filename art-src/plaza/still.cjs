const { chromium } = require('playwright'), fs = require('fs');
(async () => { const [,, dir, ...names] = process.argv, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(names.map(async n => { const p = await b.newPage(); await p.goto(`http://localhost:5199/art-src/plaza/plaza.html?w=600&n=${n}`); await p.waitForFunction('window.OK');
    const d = await p.evaluate(() => { P.draw(.8); return P.canvas.toDataURL('image/png'); }); fs.writeFileSync(`${dir}/${n}-still.png`, Buffer.from(d.split(',')[1], 'base64')); })); await b.close(); })();
