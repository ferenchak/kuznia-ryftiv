// The page of the devnet record (/record) and the few files anyone needs to check it on their own.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { marked, TEST } from './mode106.mjs';
const FILES = { '/record': ['record/index.html', 'text/html; charset=utf-8'], '/record/page.mjs': ['record/page.mjs', 'text/javascript; charset=utf-8'], '/record/page.css': ['record/page.css', 'text/css; charset=utf-8'],
  '/record/record.mjs': ['shared/record.mjs', 'text/javascript; charset=utf-8'], '/record/places.mjs': ['shared/places.mjs', 'text/javascript; charset=utf-8'], '/record/words.mjs': ['build/words.mjs', 'text/javascript; charset=utf-8'], '/record/verify.mjs': ['record/verify.mjs', 'text/javascript; charset=utf-8'] };
export async function handleRecord(req, res) {
  const path = (req.url || '').split('?')[0].replace(/(.)\/$/, '$1'), f = Object.hasOwn(FILES, path) && FILES[path];
  if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) return false;
  let body = await readFile(join(import.meta.dirname, f[0])).catch(() => null); if (!body) { res.writeHead(404, { 'cache-control': 'no-store' }).end('Not here'); return true; }
  if (TEST && path === '/record') body = Buffer.from(marked(body.toString('utf8')).replace('</a></header>', '</a> <b>Record of the test server</b></header>')); // its numbers are not the public record's
  res.writeHead(200, { 'content-type': f[1], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', ...(path === '/record' ? { 'content-security-policy': "default-src 'self'; frame-ancestors 'self'; base-uri 'none'" } : {}) }).end(body);
  return true;
}
