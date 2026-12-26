// The clans real people share, over HTTP. The rules are src/clanhost.ts, packed into build/clanhost.mjs by `npm run build`.
// A question is signed with the player's key, as for the record (ledger.mjs): riftforge|<record>|/api/clan/<op>|<body>.
// Storage: clans.json next to the record. One server may write to it. If anything here fails, only shared clans are closed.
import { createHash, createPublicKey, randomInt, verify } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { callerOf } from './client.mjs';
import { saves } from './saves.mjs';

export const CLAN_LIMITS = { postMinute: 60, foundDay: 4, joinHour: 20, clans: 20000, body: 4096 };
const plain = x => !!x && typeof x === 'object' && !Array.isArray(x);
/** `hold`: what of a squad's power the server believes (saves.mjs). */
export async function openClans({ dir, record, hold = (_g, five) => five, now = Date.now, limits = {}, host, ip: ipOf = callerOf }) {
  const L = { ...CLAN_LIMITS, ...limits }, H = host ?? await import(pathToFileURL(join(import.meta.dirname, 'build/clanhost.mjs')).href), FILE = join(dir, 'clans.json'); mkdirSync(dir, { recursive: true, mode: 0o700 });
  let store = { clans: {}, at: {} };
  if (existsSync(FILE)) { const x = JSON.parse(readFileSync(FILE, 'utf8')); if (!plain(x.clans) || !plain(x.at)) throw new Error('clans.json has another shape'); store = x; }
  let dirty = false, timer = null, last = 0;
  const write = () => { timer = null; if (!dirty) return; dirty = false; last = Date.now(); try { writeFileSync(`${FILE}.new`, JSON.stringify(store), { mode: 0o600 }); renameSync(`${FILE}.new`, FILE); } catch (e) { dirty = true; console.error('clans: not saved:', e.message); } };
  const changed = () => { dirty = true; if (Date.now() - last > 1000) write(); else timer ??= setTimeout(write, 1000).unref(); };
  const game = H.host(store, { now, random: () => randomInt(2 ** 40) / 2 ** 40, changed });
  let next = null; const sweep = () => { next = null; try { if (game.sweep(5)) next = setTimeout(sweep, 200).unref(); } catch (e) { console.error('clans: sweep:', e); } }; // a few at a time, so that questions are answered in between
  sweep(); const daily = setInterval(() => { if (!next) sweep(); }, 6 * 36e5).unref();
  const seen = new Map(), slow = (ip, kind, ms, max, text) => { const w = Math.floor(now() / ms), k = `${kind}|${ip}`, x = seen.get(k); if (seen.size > 20000) seen.clear(); const n = x?.w === w ? x.n + 1 : 1; seen.set(k, { w, n }); if (n > max) throw new H.No(429, 'slow', text); };
  async function handle(req, res) {
    const path = (req.url || '').split('?')[0]; if (!path.startsWith('/api/clan/')) return false;
    const say = (status, body) => { const b = Buffer.from(JSON.stringify(body)); res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-length': b.length }).end(b); return true; };
    try {
      if (req.method !== 'POST') throw new H.No(405, 'method', 'Only POST.'); const ip = ipOf(req), op = path.slice(10); if (ip) slow(ip, 'p', 6e4, L.postMinute, 'Too many questions in one minute. Wait a moment.');
      const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > L.body) throw new H.No(413, 'big', 'Too long.'); chunks.push(c); } const raw = Buffer.concat(chunks);
      const pk = Buffer.from(String(req.headers['x-rf-key'] ?? ''), 'base64url'), sg = Buffer.from(String(req.headers['x-rf-sig'] ?? ''), 'base64url'); let ok = false;
      try { ok = pk.length === 65 && sg.length === 64 && verify('sha256', Buffer.concat([Buffer.from(`riftforge|${record()}|${path}|`), raw]), { key: createPublicKey({ key: Buffer.concat([Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex'), pk]), format: 'der', type: 'spki' }), dsaEncoding: 'ieee-p1363' }, sg); } catch { /* not a key */ }
      if (!ok) throw new H.No(401, 'sig', 'Your base\'s signature does not fit.');
      let b; try { b = JSON.parse(raw.toString('utf8')); } catch { b = null; } if (!plain(b)) throw new H.No(400, 'bad', 'The question was damaged.');
      const g = createHash('sha256').update(pk).digest('hex').slice(0, 16);
      if (op === 'found') { if (Object.keys(store.clans).length >= L.clans) throw new H.No(503, 'many', 'No more clans can be opened today.'); if (ip) slow(ip, 'f', 864e5, L.foundDay, 'Too many clans were opened from this connection today.'); }
      if (op === 'join' && ip) slow(ip, 'j', 36e5, L.joinHour, 'Too many codes were tried from this connection. Wait an hour.');
      if (b.five !== undefined) b.five = hold(g, b.five);
      return say(200, game.ask(op, g, b));
    } catch (e) {
      if (!(e instanceof H.No)) console.error('clans:', e); if (res.headersSent) { res.destroy(); return true; }
      return say(e.status ?? 500, { error: e.code ?? 'server', text: e instanceof H.No ? e.message : 'The clan could not answer. Nothing was changed.' });
    }
  }
  return { handle, store, stop() { clearInterval(daily); clearTimeout(next); if (timer) clearTimeout(timer); write(); } };
}
let one; // opened at the first question
export async function handleClans(req, res, ledger) {
  if (!(req.url || '').startsWith('/api/clan/')) return false;
  one ??= (async () => { const l = ledger(); if (!l) throw new Error('no record'); const c = await openClans({ dir: l.dir, record: () => l.state.id, hold: (g, five) => saves(ledger)?.hold(g, five) ?? five }); process.once('SIGTERM', () => { c.stop(); process.exit(0); }); console.log(`clans: ${Object.keys(c.store.clans).length} open`); return c; })().catch(e => { console.error('clans: closed:', e.message); return null; });
  const c = await one; if (c) return c.handle(req, res);
  res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end('{"error":"closed","text":"Shared clans can not be reached now."}'); return true;
}
