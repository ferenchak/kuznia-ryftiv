// Riftforge server for Railway: serves the built client and the illustrations.
// Art is downloaded once from art-sources.json, processed with sharp (sheet cropping,
// background cut-out for objects) and kept as WebP on the persistent disk (ART_DIR, Railway volume /data).
import { createServer } from 'node:http';
import { readFile, stat, mkdir, readdir, rename, writeFile } from 'node:fs/promises';
import { existsSync, createReadStream } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { handleLedger, ledger } from './ledger.mjs';
import { handleClans } from './clans.mjs';
import { handleSaves, saves } from './saves.mjs';
import { askDevnet, handleMirror } from './mirror.mjs';
import { handleWords } from './words.mjs';
import { handleRecord } from './recordpage.mjs';
import { handleShare } from './share.mjs';
import { marked, TEST } from './mode106.mjs';
import { keepParts, oldPart } from './olds.mjs';

const gz = promisify(gzip);

const root = join(process.cwd(), 'dist');
const ART_DIR = process.env.ART_DIR || (existsSync('/data') ? '/data/art' : join(process.cwd(), '.art'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

// Remove the flat studio background: flood-fill from the image border over pixels close to the corner colour,
// with a soft edge so glows survive.
async function cutout(sharp, input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const px = (x, y) => (y * w + x) * 4;
  const corners = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].map(([x, y]) => px(x, y));
  // Already cut out (transparent corners, e.g. rembg): keep the upload's own alpha.
  if (corners.every(i => data[i + 3] < 10)) return sharp(input).png().toBuffer();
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

const UPLOADS = join(ART_DIR, 'uploads');
const PARTS = existsSync('/data') ? '/data/old-parts' : join(ART_DIR, 'old-parts'); // parts of the game's earlier versions, for pages still open
const artWidth = name => name.startsWith('bg-') ? 1600 : name.startsWith('ic-') ? 256 : name.startsWith('av-') ? 320 : name.startsWith('hub-') ? 2048 : name === 'arena' ? 1600 : name.startsWith('enemy-') ? 360 : name.startsWith('rp-') ? 400 : name.startsWith('rg-') ? 1024 : name.startsWith('hero') || name.startsWith('h-') || name.startsWith('c-') ? 760 : name === 'key-tall' ? 1440 : name.startsWith('key-') ? 2560 : name.startsWith('story') ? 2000 : name.startsWith('enc') || name === 'map' ? 1400 : 900;
// Links in art-sources.json live for a week, so a new server (the test server, a clone on somebody's machine) cannot make these pictures again.
// It copies the finished ones from the public game. The public game itself never asks: its own pictures are on its disk. ART_FROM=0 switches this off.
const ART_FROM = process.env.ART_FROM ?? 'https://game-production-fbe48374.up.railway.app';
const copies = ART_FROM.startsWith('https://') && (TEST || !process.env.RAILWAY_ENVIRONMENT_NAME); // the test server and a clone; never the public game, whatever its address
async function copyArt(dir, version, names, again = 2) {
  const queue = names.flatMap(n => [n, `${n}-sm`]).filter(n => !existsSync(join(dir, `${n}.webp`))); let got = 0;
  const worker = async () => {
    for (let n; (n = queue.shift());) try {
      const r = await fetch(`${ART_FROM}/art/${version}/${n}.webp`, { signal: AbortSignal.timeout(15000) }); if (!r.ok || r.headers.get('content-type') !== 'image/webp') continue;
      const b = Buffer.from(await r.arrayBuffer()); if (b.toString('latin1', 8, 12) !== 'WEBP') continue;
      await writeFile(join(dir, `${n}.tmp`), b); await rename(join(dir, `${n}.tmp`), join(dir, `${n}.webp`)); got++;
    } catch { /* the loop below tries its first source */ }
  };
  await Promise.all(Array.from({ length: 6 }, worker)); if (got) console.log('art copied from the public game:', got);
  if (again && names.some(n => !existsSync(join(dir, `${n}.webp`)) || !existsSync(join(dir, `${n}-sm.webp`)))) await copyArt(dir, version, names, again - 1); // a slow line: the ones that did not come are asked for again
}
let artCfg = null;
let writeArt = null;

async function syncArt() {
  const cfg = artCfg = JSON.parse(await readFile(process.env.ART_SOURCES || join(process.cwd(), 'art-sources.json'), 'utf8'));
  const dir = join(ART_DIR, cfg.version);
  await mkdir(dir, { recursive: true }); await mkdir(UPLOADS, { recursive: true });
  const sharp = (await import('sharp')).default;
  const cut = new Set(cfg.cutout || []);
  // An uploaded source (art made by hand in Gemini etc., see /api/art) wins over the URL in art-sources.json.
  const fetchBuf = async (url, name) => {
    const up = name && join(UPLOADS, `${name}.img`);
    if (up && existsSync(up)) return readFile(up);
    const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer());
  };
  const write = writeArt = async (name, buf, wide, alpha) => {
    let src = alpha ? await cutout(sharp, buf) : buf;
    if (alpha) src = await sharp(src).trim({ threshold: 10 }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const q = /^(key|story)/.test(name) ? 88 : 82;
    await sharp(src).resize({ width: wide, withoutEnlargement: true }).webp({ quality: q, alphaQuality: 90 }).toFile(join(dir, `${name}.webp`));
    await sharp(src).resize({ width: Math.round(wide / 2), withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 90 }).toFile(join(dir, `${name}-sm.webp`));
  };
  if (copies) await copyArt(dir, cfg.version, [...Object.keys(cfg.items), ...Object.values(cfg.sheets || {}).flatMap(s => s.names)]);
  for (const [name, url] of Object.entries(cfg.items)) {
    if (existsSync(join(dir, `${name}.webp`))) continue;
    try {
      await write(name, await fetchBuf(url, name), artWidth(name), cut.has(name));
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

// Text and model files go out gzipped. Each is packed once and kept, as the built files do not change while the server runs.
const packed = new Map(), PACK = new Set(['.html', '.js', '.css', '.svg', '.json', '.bin', '.webmanifest']);
/** A file as it goes out: on the test server a page carries the server's mark (mode106.mjs). */
const bodyOf = async file => { const b = await readFile(file); return TEST && file.endsWith('.html') ? Buffer.from(marked(b.toString('utf8'))) : b; };
const pack = file => { let p = packed.get(file); if (!p) { p = bodyOf(file).then(b => gz(b, { level: 6 })); p.catch(() => packed.delete(file)); packed.set(file, p); } return p; };
// v105: a heavy picture has a smaller twin next to it (art-src/avif/make.py). It goes out under the picture's own address to a browser that reads it.
const twins = new Map(), twin = file => { let t = twins.get(file); if (t === undefined) { t = file.slice(0, -5) + '.avif'; if (!existsSync(t)) t = ''; twins.set(file, t); } return t; };
// v151: scripts and styles have a brotli twin from the build (share/pack.mjs), about a fifth lighter than gzip.
async function send(res, file, longCache, coding = '', range = '', accept = '') {
  // Sound is served in pieces: Safari plays nothing without it, and no browser can jump inside a file it cannot ask parts of.
  if (extname(file) === '.mp3') {
    const { size } = await stat(file), m = /^bytes=(\d*)-(\d*)$/.exec(range), head = { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': longCache ? 'public, max-age=31536000, immutable' : 'no-cache', 'access-control-allow-origin': '*' };
    if (!m || (!m[1] && !m[2])) { res.writeHead(200, { ...head, 'content-length': size }); createReadStream(file).on('error', () => res.destroy()).pipe(res); return; }
    const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (from > to || from >= size) { res.writeHead(416, { 'content-range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...head, 'content-range': `bytes ${from}-${to}/${size}`, 'content-length': to - from + 1 }); createReadStream(file, { start: from, end: to }).on('error', () => res.destroy()).pipe(res); return;
  }
  const pic = extname(file) === '.webp'; if (pic && accept.includes('image/avif')) file = twin(file) || file;
  const ext = extname(file), twinOf = /\bbr\b(?!\s*;\s*q=0(?:\.0*)?(?:,|\s|$))/.test(coding) && /\.(js|css)$/.test(file) ? await readFile(`${file}.br`).catch(() => null) : null;
  const zip = !twinOf && /\bgzip\b/.test(coding) && PACK.has(ext), body = twinOf || await (zip ? pack(file) : bodyOf(file));
  res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': longCache ? 'public, max-age=31536000, immutable' : 'no-cache', 'access-control-allow-origin': '*',
    ...(PACK.has(ext) ? { vary: 'accept-encoding' } : pic ? { vary: 'accept' } : {}), ...(twinOf ? { 'content-encoding': 'br' } : zip ? { 'content-encoding': 'gzip' } : {}) });
  res.end(body);
}

createServer(async (req, res) => {
  let url;
  try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400).end('Bad request'); return; }
  try {
    if (await handleLedger(req, res) || await handleClans(req, res, ledger) || await handleSaves(req, res, ledger) || await handleWords(req, res, ledger) || await handleMirror(req, res, ledger) || await handleRecord(req, res)) return;
    if (await handleShare(req, res)) return;
    if (url === '/welcome' || url === '/welcome/') { res.writeHead(302, { location: TEST ? '/#t-test' : '/', 'cache-control': 'no-store' }).end(); return; } // the link for invited players
    if (TEST && url === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nDisallow: /\n'); return; }
    if (url === '/health') { res.writeHead(200).end('ok'); return; }
    // Art upload for images made outside the pipeline (e.g. Gemini in the owner's browser).
    // Off unless UPLOAD_TOKEN is set; the name must already exist in art-sources.json.
    if (url.startsWith('/api/art/')) {
      if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'x-upload-token, content-type', 'access-control-allow-methods': 'POST' }).end(); return; }
      const name = url.slice(9);
      const token = process.env.UPLOAD_TOKEN;
      if (req.method !== 'POST' || !token || req.headers['x-upload-token'] !== token || !artCfg?.items?.[name] || !writeArt) { res.writeHead(403).end(); return; }
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > 8e6) { res.writeHead(413).end(); return; } chunks.push(c); }
      const buf = Buffer.concat(chunks);
      await writeFile(join(UPLOADS, `${name}.img`), buf);
      await writeArt(name, buf, artWidth(name), (artCfg.cutout || []).includes(name));
      console.log(`art ${name}: replaced by upload (${buf.length} bytes)`);
      res.writeHead(200, { 'access-control-allow-origin': '*' }).end('ok'); return;
    }
    // The original upload behind an art slot, for re-processing (upscale, cutout). Same token as uploads.
    if (url.startsWith('/api/art-src/')) {
      const name = url.slice(13), token = process.env.UPLOAD_TOKEN, f = join(UPLOADS, `${name}.img`);
      if (!token || req.headers['x-upload-token'] !== token || !artCfg?.items?.[name] || !existsSync(f)) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': 'application/octet-stream' }).end(await readFile(f)); return;
    }
    if (url.startsWith('/art/')) {
      const f = normalize(join(ART_DIR, url.slice(5)));
      if (!f.startsWith(ART_DIR + sep) || !existsSync(f)) { res.writeHead(404).end(); return; }
      await send(res, f, true); return;
    }
    let file = normalize(join(root, url));
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch {
      // a missing file is a 404: the page sent in its place would be kept for a year under that file's name
      const old = oldPart(PARTS, url); if (old) { await send(res, old, true, String(req.headers['accept-encoding'] || '')); return; }
      if (extname(file)) { res.writeHead(404, { 'cache-control': 'no-cache' }).end('Not found'); return; }
      file = join(root, 'index.html');
    }
    // the 3D models and their pictures carry a version in their query, so a browser keeps them until it changes
    await send(res, file, url.startsWith('/assets/') || url.startsWith('/fonts/') || (/^\/(models\/(foes|chests|heroes|weapons)|tex|audio\/(?:sfx|music)|img\/(v[3-9][0-9]))\//.test(url) && !file.endsWith('.html') && /[?&]v=\d/.test(req.url)), String(req.headers['accept-encoding'] || ''), String(req.headers.range || ''), String(req.headers.accept || ''));
  } catch { res.writeHead(404).end('Not found'); }
}).listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Riftforge listening on', process.env.PORT || 3000, 'art:', ART_DIR);
  ledger(); // opens the devnet record
  saves(ledger); // and the players' progress next to it
  void askDevnet(); // heroes' copies are read there
  keepParts(join(root, 'assets'), PARTS).catch(e => console.error('keepParts', e));
  syncArt().catch(e => console.error('syncArt', e));
});
