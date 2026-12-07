// Riftforge server for Railway: serves the built client and the illustrations.
// Art is downloaded once from art-sources.json, compressed to WebP
// and kept on the persistent disk (ART_DIR, Railway volume /data).
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const root = join(process.cwd(), 'dist');
const ART_DIR = process.env.ART_DIR || (existsSync('/data') ? '/data/art' : join(process.cwd(), '.art'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

async function syncArt() {
  await mkdir(ART_DIR, { recursive: true });
  const cfg = JSON.parse(await readFile(join(process.cwd(), 'art-sources.json'), 'utf8'));
  const dir = join(ART_DIR, cfg.version);
  await mkdir(dir, { recursive: true });
  const sources = cfg.items;
  let sharp = null;
  try { sharp = (await import('sharp')).default; } catch { console.warn('sharp unavailable, storing PNG as is'); }
  for (const [name, url] of Object.entries(sources)) {
    const out = join(dir, `${name}.webp`);
    if (existsSync(out)) continue;
    try {
      const r = await fetch(url);
      if (!r.ok) { console.warn(`art ${name}: HTTP ${r.status}`); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      
      if (sharp) {
        const obj = /^(chest|key|heart|mat-)/.test(name);
        const wide = name.startsWith('hero') ? 760 : obj ? 640 : 1600;
        await sharp(buf).resize({ width: wide, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
        if (obj) await sharp(buf).resize({ width: 160 }).webp({ quality: 78 }).toFile(join(dir, `${name}-sm.webp`));
        if (name.startsWith('hero')) await sharp(buf).resize({ width: 380 }).webp({ quality: 78 }).toFile(join(dir, `${name}-sm.webp`));
      } else await writeFile(out, buf);
      console.log(`art ${name}: ready`);
    } catch (e) { console.warn(`art ${name}: ${e.message}`); }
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
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  try {
    if (url === '/health') { res.writeHead(200).end('ok'); return; }
    if (url.startsWith('/art/')) {
      const f = normalize(join(ART_DIR, url.slice(5)));
      if (!f.startsWith(ART_DIR) || !existsSync(f)) { res.writeHead(404).end(); return; }
      await send(res, f, true); return;
    }
    let file = normalize(join(root, url));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch { file = join(root, 'index.html'); }
    await send(res, file, url.startsWith('/assets/'));
  } catch { res.writeHead(404).end('Not found'); }
}).listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Riftforge listening on', process.env.PORT || 3000, '· art:', ART_DIR);
  syncArt().catch(e => console.error('syncArt', e));
});
