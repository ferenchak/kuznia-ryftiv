// Riftforge server for Railway: serves the built client and the illustrations.
// Art is downloaded once from art-sources.json, processed with sharp (sheet cropping,
// background cut-out for objects) and kept as WebP on the persistent disk (ART_DIR, Railway volume /data).
import { createServer } from 'node:http';
import { readFile, stat, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

const root = join(process.cwd(), 'dist');
const ART_DIR = process.env.ART_DIR || (existsSync('/data') ? '/data/art' : join(process.cwd(), '.art'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

// Remove the flat studio background: flood-fill from the image border over pixels close to the corner colour,
// with a soft edge so glows survive.
async function cutout(sharp, input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = (x, y) => (y * w + x) * 4;
  const corners = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].map(([x, y]) => px(x, y));
  const bg = [0, 1, 2].map(c => corners.reduce((a, i) => a + data[i + c], 0) / 4);
  const dist = i => Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);
  const HARD = 20, SOFT = 46;
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, 0, x, h - 1);
  for (let y = 0; y < h; y++) stack.push(0, y, w - 1, y);
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const k = y * w + x; if (seen[k]) continue; seen[k] = 1;
    const i = k * 4, d = dist(i);
    if (d > SOFT) continue;
    data[i + 3] = d <= HARD ? 0 : Math.round(255 * (d - HARD) / (SOFT - HARD));
    if (d <= HARD + 6) stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

async function syncArt() {
  const cfg = JSON.parse(await readFile(process.env.ART_SOURCES || join(process.cwd(), 'art-sources.json'), 'utf8'));
  const dir = join(ART_DIR, cfg.version);
  await mkdir(dir, { recursive: true });
  const sharp = (await import('sharp')).default;
  const cut = new Set(cfg.cutout || []);
  const fetchBuf = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
  const write = async (name, buf, wide, alpha) => {
    let src = alpha ? await cutout(sharp, buf) : buf;
    if (alpha) src = await sharp(src).trim({ threshold: 10 }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    await sharp(src).resize({ width: wide, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toFile(join(dir, `${name}.webp`));
    await sharp(src).resize({ width: Math.round(wide / 2), withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 90 }).toFile(join(dir, `${name}-sm.webp`));
  };
  for (const [name, url] of Object.entries(cfg.items)) {
    if (existsSync(join(dir, `${name}.webp`))) continue;
    try {
      const wide = name.startsWith('hero') ? 760 : name.startsWith('enc') || name === 'map' ? 1400 : 900;
      await write(name, await fetchBuf(url), wide, cut.has(name));
      console.log(`art ${name}: ready`);
    } catch (e) { console.warn(`art ${name}: ${e.message}`); }
  }
  for (const [sheet, s] of Object.entries(cfg.sheets || {})) {
    if (s.names.every(n => existsSync(join(dir, `${n}.webp`)))) continue;
    try {
      const buf = await fetchBuf(s.url);
      const meta = await sharp(buf).metadata();
      const cw = Math.floor(meta.width / s.cols), chh = Math.floor(meta.height / s.rows);
      for (let i = 0; i < s.names.length; i++) {
        const ix = Math.round(cw * 0.05), iy = Math.round(chh * 0.05);
        const cell = await sharp(buf).extract({ left: (i % s.cols) * cw + ix, top: Math.floor(i / s.cols) * chh + iy, width: cw - 2 * ix, height: chh - 2 * iy }).png().toBuffer();
        await write(s.names[i], cell, 360, true);
      }
      console.log(`art sheet ${sheet}: ${s.names.length} icons ready`);
    } catch (e) { console.warn(`art sheet ${sheet}: ${e.message}`); }
  }
  console.log('art in storage:', (await readdir(dir)).length, 'files', cfg.version);
}

async function send(res, file, longCache) {
  const body = await readFile(file);
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream',
    'cache-control': longCache ? 'public, max-age=31536000, immutable' : 'no-cache', 'access-control-allow-origin': '*' });
  res.end(body);
}

createServer(async (req, res) => {
  let url;
  try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400).end('Bad request'); return; }
  try {
    if (url === '/health') { res.writeHead(200).end('ok'); return; }
    if (url.startsWith('/art/')) {
      const f = normalize(join(ART_DIR, url.slice(5)));
      if (!f.startsWith(ART_DIR + sep) || !existsSync(f)) { res.writeHead(404).end(); return; }
      await send(res, f, true); return;
    }
    let file = normalize(join(root, url));
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch { file = join(root, 'index.html'); }
    await send(res, file, url.startsWith('/assets/'));
  } catch { res.writeHead(404).end('Not found'); }
}).listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Riftforge listening on', process.env.PORT || 3000, 'art:', ART_DIR);
  syncArt().catch(e => console.error('syncArt', e));
});
