// Сервер гри для Railway: віддає зібраний клієнт і ілюстрації.
// Ілюстрації один раз завантажуються з art-sources.json, стискаються у WebP
// і зберігаються на постійному диску (ART_DIR, том Railway /data).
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
  const sources = JSON.parse(await readFile(join(process.cwd(), 'art-sources.json'), 'utf8'));
  let sharp = null;
  try { sharp = (await import('sharp')).default; } catch { console.warn('sharp недоступний — зберігаю PNG як є'); }
  for (const [name, url] of Object.entries(sources)) {
    const out = join(ART_DIR, `${name}.webp`);
    if (existsSync(out)) continue;
    try {
      const r = await fetch(url);
      if (!r.ok) { console.warn(`арт ${name}: HTTP ${r.status}`); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      await writeFile(join(ART_DIR, `${name}.png`), buf);
      if (sharp) {
        const wide = name.startsWith('hero') ? 760 : name === 'chest' || name === 'key' || name === 'heart' ? 640 : 1600;
        await sharp(buf).resize({ width: wide, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
        if (name.startsWith('hero')) await sharp(buf).resize({ width: 380 }).webp({ quality: 78 }).toFile(join(ART_DIR, `${name}-sm.webp`));
      } else await writeFile(out, buf);
      console.log(`арт ${name}: готово`);
    } catch (e) { console.warn(`арт ${name}: ${e.message}`); }
  }
  console.log('арт у сховищі:', (await readdir(ART_DIR)).length, 'файлів');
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
      await send(res, f, false); return;
    }
    let file = normalize(join(root, url));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch { file = join(root, 'index.html'); }
    await send(res, file, url.startsWith('/assets/'));
  } catch { res.writeHead(404).end('Not found'); }
}).listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Кузня Рифтів слухає порт', process.env.PORT || 3000, '· арт:', ART_DIR);
  syncArt().catch(e => console.error('syncArt', e));
});
