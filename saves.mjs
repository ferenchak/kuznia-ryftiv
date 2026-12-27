// v71: the player's progress, kept on the server. The page is src/save71.ts, what a save is worth is counted in shared/worth.mjs.
//
// A base is known by its key, as in the record (ledger.mjs): every question is signed with riftforge|<record>|/api/save/<op>|<body>.
// The key itself is never sent. To open the base elsewhere the page locks the key with a code only the player has and leaves the locked
// box here ("box"): the server can hand it out, not open it.
//
// Storage: <record's directory>/saves. bases/<2>/<base>.gz the newest copy, <base>.old the copy of an earlier day or the one a player
// chose to replace, boxes/<2>/<id>.json the locked keys. Files are written beside and renamed, so a crash leaves the older copy whole.
// The run is still played in the browser: this file checks that a base does not grow faster than time allows and holds down what others see
// of it (powers). It never deletes or changes a save because of that.
import { createHash, createPublicKey, verify } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { openBoard } from './board106.mjs';
import { callerOf } from './client.mjs';
import { TEST } from './mode106.mjs';
import { bestPowers, briefOf, judge, numberedPowers, worthOf } from './shared/worth.mjs';

/** `first`: what a new base may take packed; `roomNew`: from here on only bases already known are kept, so that nobody can crowd them out. */
export const SAVE_LIMITS = { postMinute: 60, putMinute: 30, boxMinute: 10, boxDay: 100, newDay: 60, first: 100_000, body: 400_000, save: 1_500_000, bases: 60_000, roomNew: 350e6, bytes: 600e6 };
class No extends Error { constructor(status, code, text, more) { super(text); this.status = status; this.code = code; this.more = more; } }
const plain = x => !!x && typeof x === 'object' && !Array.isArray(x), sha = x => createHash('sha256').update(x).digest('hex');
const LATER = 'Too many questions in one minute. Wait a moment.', BAD = 'The question was damaged.', ID = /^[0-9a-f]{32}$/, DEV = /^[0-9a-f]{8,32}$/, BOX = /^[\w-]{40,1200}$/;

export function openSaves({ dir, record, holds = () => true, now = Date.now, limits = {}, strict = TEST || process.env.SAVES_STRICT === '1', ip: ipOf = callerOf }) {
  const L = { ...SAVE_LIMITS, ...limits }, root = join(dir, 'saves'); let bases = 0, bytes = 0;
  for (const k of ['bases', 'boxes']) { const d = join(root, k); mkdirSync(d, { recursive: true, mode: 0o700 }); for (const two of readdirSync(d)) for (const f of readdirSync(join(d, two))) { if (f.endsWith('.new')) { rmSync(join(d, two, f)); continue; } bytes += statSync(join(d, two, f)).size; if (f.endsWith('.gz')) bases++; } }
  const at = (kind, id, end) => join(root, kind, id.slice(0, 2), `${id}.${end}`), size = f => { try { return statSync(f).size; } catch { return 0; } };
  const put = (f, buf) => { mkdirSync(join(f, '..'), { recursive: true, mode: 0o700 }); const was = size(f); writeFileSync(`${f}.new`, buf, { mode: 0o600, flush: true }); renameSync(`${f}.new`, f); bytes += buf.length - was; };
  const drop = f => { bytes -= size(f); rmSync(f, { force: true }); };
  /** { rev, at, dev, sum, first, day, ok, seen, pow, five, brief, boxes, save } */
  const any = g => { const f = at('bases', g, 'gz'); return existsSync(f) ? JSON.parse(gunzipSync(readFileSync(f)).toString('utf8')) : null; };
  const read = g => { const x = any(g); return x?.gone ? null : x; };
  const write = (g, x) => { const f = at('bases', g, 'gz'), fresh = !existsSync(f); put(f, gzipSync(JSON.stringify(x))); if (fresh) bases++; };
  const seen = new Map(), slow = (ip, kind, ms, max, text) => { if (!ip) return; const w = Math.floor(now() / ms), k = `${kind}|${ip}`, x = seen.get(k); if (seen.size > 20000) seen.clear(); const n = x?.w === w ? x.n + 1 : 1; seen.set(k, { w, n }); if (n > max) throw new No(429, 'slow', text); };
  const face = x => ({ rev: x.rev, at: x.at, dev: x.dev, brief: x.brief, boxes: x.boxes });
  const board = openBoard({ now, each: async f => { let n = 0; for (const two of readdirSync(join(root, 'bases'))) for (const x of readdirSync(join(root, 'bases', two))) if (x.endsWith('.gz')) { try { f(x.slice(0, -3), read(x.slice(0, -3))); } catch { /* a damaged copy stands in no list */ } if (++n % 50 === 0) await new Promise(r => setImmediate(r)); } } });
  const powers = new Map(); // what others may see of a base, remembered between questions

  const DO = {
    /** `gone`: the player had it removed, so their other devices stop sending too. */
    meta: g => { const x = any(g); return x && !x.gone ? face(x) : { rev: 0, ...(x ? { gone: true } : {}) }; },
    get: g => { const x = read(g); if (!x) throw new No(404, 'none', 'The server holds no progress of this base.'); return { ...face(x), save: x.save }; },
    put(g, b, ip) {
      if (!Number.isInteger(b.rev) || !DEV.test(b.dev ?? '')) throw new No(400, 'bad', BAD);
      let text = b.save; if (typeof b.gz === 'string') try { text = gunzipSync(Buffer.from(b.gz, 'base64'), { maxOutputLength: L.save }).toString('utf8'); } catch { throw new No(400, 'bad', BAD); }
      let s; try { s = typeof text === 'string' && text.length <= L.save ? JSON.parse(text) : null; } catch { s = null; }
      if (!plain(s) || s.v !== 3 || !Array.isArray(s.heroes) || !s.heroes.length || !Array.isArray(s.items) || !Number.isFinite(s.gold)) throw new No(400, 'bad', BAD);
      if (s.seal && 'd' in s.seal) { delete s.seal.d; text = JSON.stringify(s); } // the key is never kept here, even if a page sends it
      slow(ip, 'w', 6e4, L.putMinute, LATER); const had = any(g); if (had?.gone && !b.back) throw new No(410, 'gone', 'This base was removed from the server.');
      const x = had?.gone ? null : had, t = now(), sum = sha(text), day = new Date(t).toISOString().slice(0, 10);
      if (x && x.sum === sum) return { ...face(x), same: true };
      if (x && b.rev !== x.rev && b.dev !== x.dev) throw new No(409, 'newer', 'This base was played on another device.', face(x));
      if (!x) { slow(ip, 'n', 864e5, L.newDay, 'Too many new bases from this connection today.'); if (bases >= L.bases || bytes >= L.roomNew || gzipSync(text).length > L.first) throw new No(507, 'full', 'The server has no room for new bases now. Your progress is safe in this browser.'); }
      if (bytes >= L.bytes) throw new No(507, 'full', 'The server has no room now. Your progress is safe in this browser.');
      if (x && (x.day !== day || b.over)) put(at('bases', g, 'old'), readFileSync(at('bases', g, 'gz')));
      const j = judge(x?.seen, t, worthOf(s, strict), strict), own = (a, n) => holds(g, a, n); if (!j.ok && (x?.ok ?? true)) console.warn(`saves: base ${g.slice(0, 6)} grew faster than time allows`);
      const y = { rev: (x?.rev ?? 0) + 1, at: t, dev: b.dev, sum, first: x?.first ?? t, day, ok: j.ok, seen: j.seen, pow: j.ok ? bestPowers(s, own, t) : x?.pow ?? {}, five: j.ok ? numberedPowers(s, own, t) : x?.five ?? {}, brief: briefOf(s), boxes: x?.boxes ?? {}, save: text };
      write(g, y); board.put(g, y); powers.set(g, y.pow); if (powers.size > 5000) powers.clear(); return face(y);
    },
    /** The base's key under the player's lock. A new box takes the place of the older one of its kind, whose code then opens nothing. */
    box(g, b) {
      if (!['code', 'wallet'].includes(b.kind) || !ID.test(b.id ?? '') || !BOX.test(b.box ?? '')) throw new No(400, 'bad', BAD);
      const x = read(g); if (!x) throw new No(404, 'none', 'The server holds no progress of this base.'); const f = at('boxes', b.id, 'json'), had = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
      if (had && had.g !== g) throw new No(409, 'taken', 'Another base is already kept with this wallet.');
      put(f, Buffer.from(JSON.stringify({ g, kind: b.kind, box: b.box }))); const old = x.boxes[b.kind]; if (old && old !== b.id) drop(at('boxes', old, 'json')); if (old !== b.id) { x.boxes[b.kind] = b.id; write(g, x); } return face(x);
    },
    /** Everything the server keeps of the base's progress goes. The record of the ten thousand stays as it is. */
    wipe(g) { const x = read(g); if (x) { for (const id of Object.values(x.boxes)) drop(at('boxes', id, 'json')); drop(at('bases', g, 'old')); put(at('bases', g, 'gz'), gzipSync(JSON.stringify({ gone: true, at: now() }))); } powers.delete(g); board.put(g, null); return { rev: 0, gone: true }; },
  };
  async function handle(req, res) {
    const path = (req.url || '').split('?')[0]; if (path !== '/api/board' && path !== '/api/rivals' && !path.startsWith('/api/save/')) return false;
    const say = (status, body) => { const b = Buffer.from(JSON.stringify(body)); res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-length': b.length }).end(b); return true; };
    try {
      if (path === '/api/rivals') { if (req.method !== 'GET') throw new No(405, 'method', 'Only GET.'); slow(ipOf(req), 'b', 6e4, L.postMinute, LATER); const q = new URL(req.url, 'http://x').searchParams, g = q.get('g') ?? ''; return say(200, { list: await board.near(Number(q.get('p')), /^[0-9a-f]{16}$/.test(g) ? g : '') }); }
      if (path === '/api/board') { if (req.method !== 'GET') throw new No(405, 'method', 'Only GET.'); slow(ipOf(req), 'b', 6e4, L.postMinute, LATER); const g = new URL(req.url, 'http://x').searchParams.get('g') ?? ''; return say(200, await board.view(/^[0-9a-f]{16}$/.test(g) ? g : '')); }
      if (req.method !== 'POST') throw new No(405, 'method', 'Only POST.'); const ip = ipOf(req), op = path.slice(10); slow(ip, 'p', 6e4, L.postMinute, LATER);
      const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > L.body) throw new No(413, 'big', 'Too long.'); chunks.push(c); } const raw = Buffer.concat(chunks);
      let b; try { b = JSON.parse(raw.toString('utf8')); } catch { b = null; } if (!plain(b)) throw new No(400, 'bad', BAD);
      if (op === 'open') { // not signed: the one who asks has only the code yet
        slow(ip, 'o', 6e4, L.boxMinute, LATER); slow(ip, 'O', 864e5, L.boxDay, 'Too many codes were tried from this connection today.');
        const f = ID.test(b.id ?? '') && at('boxes', b.id, 'json'); if (!f || !existsSync(f)) throw new No(404, 'none', 'No base is kept under this code.'); return say(200, { box: JSON.parse(readFileSync(f, 'utf8')).box });
      }
      const pk = Buffer.from(String(req.headers['x-rf-key'] ?? ''), 'base64url'), sg = Buffer.from(String(req.headers['x-rf-sig'] ?? ''), 'base64url'); let ok = false;
      try { ok = pk.length === 65 && sg.length === 64 && verify('sha256', Buffer.concat([Buffer.from(`riftforge|${record()}|${path}|`), raw]), { key: createPublicKey({ key: Buffer.concat([Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex'), pk]), format: 'der', type: 'spki' }), dsaEncoding: 'ieee-p1363' }, sg); } catch { /* not a key */ }
      if (!ok) throw new No(401, 'sig', 'Your base\'s signature does not fit.'); if (!Object.hasOwn(DO, op)) throw new No(404, 'path', 'There is nothing here.');
      return say(200, DO[op](sha(pk).slice(0, 16), b, ip));
    } catch (e) {
      if (!(e instanceof No)) console.error('saves:', e); if (res.headersSent) { res.destroy(); return true; }
      return say(e.status ?? 500, { ...e.more, error: e.code ?? 'server', text: e instanceof No ? e.message : 'The server could not keep your progress. It is safe in this browser.' });
    }
  }
  /** A squad as others will see it: no hero stronger than in the base's own save, and a recruit no stronger than its best hero. A base without a save here is held to NEW. */
  const NEW = 400, SOON = 4; // a level or a seal of the last minute may not be here yet
  function hold(g, five) {
    if (!Array.isArray(five)) return five; let p = powers.get(g); if (!p) { try { p = read(g)?.pow; } catch { p = undefined; } if (p) powers.set(g, p); }
    const best = p ? Math.max(1, ...Object.values(p)) : NEW; return five.map(e => (plain(e) && Number.isFinite(e.power) ? { ...e, power: Math.min(e.power, p ? (e.hid === undefined ? best : Object.hasOwn(p, String(e.hid)) ? p[e.hid] : 1) + SOON : NEW) } : e));
  }
  return { handle, hold, read, stats: () => ({ bases, bytes }) };
}
let one; // opened at the first question
/** The saves of this server, or null when they are closed; `ledger` opens the record. */
export function saves(ledger) {
  if (one !== undefined) return one;
  try { const l = ledger(); if (!l) return null; one = openSaves({ dir: l.dir, record: () => l.state.id, holds: (g, t, n) => l.state.owner.get(`${t}-${n}`) === g }); console.log(`saves: ${one.stats().bases} bases, ${Math.round(one.stats().bytes / 1e3)} kB`); } catch (e) { one = null; console.error('saves: closed:', e.message); } return one;
}
export async function handleSaves(req, res, ledger) {
  if (!/^\/api\/(save\/|(board|rivals)(\?|$))/.test(req.url || '')) return false; const s = saves(ledger); if (s) return s.handle(req, res);
  res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end('{"error":"closed","text":"The server can not keep progress now. It is safe in this browser."}'); return true;
}
