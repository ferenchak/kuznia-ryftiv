// Takes the story's still pictures, one per paragraph: node art-src/foes/storyshots.cjs wide|tall out-dir [id,id]  (the dev server must run on 5199)
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [,, mode, out, only] = process.argv, wide = mode === 'wide'; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ deviceScaleFactor: 2, viewport: wide ? { width: 1280, height: 720 } : { width: 585, height: 720 } });
  p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:5199/art-src/foes/storyscene.html' + (wide ? '?foot' : '')); await p.waitForFunction('window.READY', null, { timeout: 60000 });
  const ids = only ? only.split(',') : ['tale1', 'tale2', 'tale3', 'night', 'edge', 'breach', 'firstcraft', 'firstraid', 'lanterns', 'heart', 'minisol', 'ground', 'prism', 'foundry', 'spire', 'well', 'bottom', 'skip'];
  for (const id of ids) { const n = await p.evaluate(x => go(x), id); for (let i = 0; i < n; i++) { const d = await p.evaluate(i => shot(para(i), 12), i); fs.writeFileSync(`${out}/${id}-${i}-${wide ? 'w' : 't'}.jpg`, Buffer.from(d.split(',')[1], 'base64')); } console.log(id, n); }
  await b.close();
})();
