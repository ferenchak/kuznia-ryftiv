// NODE_PATH=$(npm root -g) node art-src/foes49/portraits.cjs <folder>   (the dev server on 4290): one PNG a guardian, cut to its figure by portraits.py
const { chromium } = require('playwright'), fs = require('fs'), out = process.argv[2];
const L = { 22: 'hue=ff8a3a&act=bellows&wind=.55&yaw=.6', 23: 'hue=7dffb0&act=volley&wind=.5&yaw=.75', 24: 'hue=ffd27a&act=net&wind=.45&yaw=.5', 25: 'hue=b48cff&act=mirror&wind=.5&yaw=.4', 26: 'hue=ffc247&act=gears&wind=.45&yaw=.7', 27: 'hue=ff6f9c&act=&yaw=.45' };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(Object.entries(L).map(async ([a, q]) => { const p = await b.newPage({ viewport: { width: 1400, height: 1400 } }); p.on('pageerror', e => console.log(a, e.message)); await p.goto(`http://localhost:4290/art-src/foes49/portrait.html?a=${a}&${q}&${process.argv[3] ?? ''}`); await p.waitForFunction('window.READY', null, { timeout: 90000, polling: 200 }); fs.writeFileSync(`${out}/${a}.png`, Buffer.from((await p.evaluate('PNG()')).split(',')[1], 'base64')); }));
  await b.close(); })();
