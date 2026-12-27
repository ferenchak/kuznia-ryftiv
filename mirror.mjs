// v74: which token on Solana devnet is the true copy of which hero. The page is src/mirror74.ts, the token's shape shared/mirror.mjs.
// The player's own wallet makes the token and pays for it; this server signs nothing and has no key on the chain. It looks at the
// finished token, and when it is right and the base that asks holds the hero, writes one line to <record's directory>/mirror.jsonl.
// The newest line of a number counts, and only while the base that asked still holds the hero.
//   GET  /chain/<record>/<rarity>-<n>.json   the words a wallet or an explorer reads about the token
//   GET  /api/mirror/<rarity>-<n>            the words to write, and the copy that counts
//   GET  /api/mirror/check/<token>           v106: is this token the copy that counts, an old one, or not ours at all
//   POST /api/mirror/set                     "here is my copy", signed with the base's key as every question of the record is
import { createHash, createPublicKey, verify } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import bs58 from 'bs58';
import { callerOf } from './client.mjs';
import { SUPPLY } from './shared/places.mjs';
import { DEVNET, madeBy, nameOf, seatOf, seatWord, SYMBOL, TIER_WORD, wrongCopy } from './shared/mirror.mjs';

export const MIRROR_LIMITS = { setTen: 20, baseDay: 40, body: 1000, lines: 200_000 };
class No extends Error { constructor(status, code, text) { super(text); this.status = status; this.code = code; } }
const key32 = x => { try { return typeof x === 'string' && x.length < 50 && bs58.decode(x).length === 32; } catch { return false; } };
const sig64 = x => { try { return typeof x === 'string' && x.length < 100 && bs58.decode(x).length === 64; } catch { return false; } };
const SITE = 'https://game-production-fbe48374.up.railway.app';
/** The address written into a token stays there for good, so on the real server it never comes from the question. */
const siteOf = req => process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '') ? `http://${req.headers.host}` : SITE;

/** Asks a devnet RPC: ours first, then the public one. Refuses a chain that is not devnet. */
export function devnetRpc(urls = [process.env.VITE_SOLANA_RPC, 'https://api.devnet.solana.com'].filter(Boolean), get = fetch) {
  const good = new Set();
  const one = async (url, method, params) => { const r = await get(url, { method: 'POST', headers: { 'content-type': 'application/json', referer: `${SITE}/`, origin: SITE }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(7000) });
    const j = r.ok ? await r.json() : null; if (!j || j.error || !('result' in j)) throw new Error(`rpc ${r.status} ${j?.error?.code ?? ''}`); return j.result; };
  return async (method, params) => { let last; for (const u of urls) try { if (!good.has(u)) { if (await one(u, 'getGenesisHash', []) !== DEVNET) throw new Error('not devnet'); good.add(u); } return await one(u, method, params); } catch (e) { last = e; } throw last ?? new Error('no rpc'); };
}

/** `record()`: the devnet record's number. `place(t, n)`: what it knows of a hero. `who(t, n)`: the hero's name in the story. */
export function openMirror({ dir, record, place, who, rpc = devnetRpc(), now = Date.now, ip: ipOf = callerOf, limits = {} }) {
  const L = { ...MIRROR_LIMITS, ...limits }, FILE = join(dir, 'mirror.jsonl'), last = new Map(), taken = new Map(), seen = new Map(); let lines = 0;
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const learn = x => { last.set(x.s, x); taken.set(x.mint, x.s); lines++; };
  if (existsSync(FILE)) { const raw = readFileSync(FILE, 'utf8'); for (const l of raw.split('\n')) if (l) try { const x = JSON.parse(l); if (x.rec === record()) learn(x); } catch { console.warn('mirror: a torn line was passed over'); } if (raw && !raw.endsWith('\n')) appendFileSync(FILE, '\n'); }
  const many = (k, ms, max) => { if (seen.size > 20000) seen.clear(); const w = Math.floor(now() / ms), x = seen.get(k), n = x?.w === w ? x.n + 1 : 1; seen.set(k, { w, n }); return n > max; };
  const words = async (site, t, n) => ({ name: nameOf(t, n, await who(t, n)), symbol: SYMBOL, uri: `${site}/chain/${record()}/${seatWord(t, n)}.json` });
  /** The copy that counts, or null. */
  const copyOf = (t, n) => { const x = last.get(seatWord(t, n)), p = x && place(t, n); return x && p?.state === 'held' && p.guild === x.g ? { mint: x.mint, wallet: x.wallet, at: x.at } : null; };

  /** v106: what a token is worth to the game: 'true' the copy that counts, 'old' one of ours that counts no more, 'none' never on the list, whatever its name and picture say. */
  const check = mint => { const s = taken.get(mint); if (!s) return { is: 'none' }; const [t, n] = seatOf(s), c = copyOf(t, n); return { is: c?.mint === mint ? 'true' : 'old', t, n, state: place(t, n)?.state ?? null }; };

  async function set(g, b, site) {
    const s = Number.isInteger(b.t) && Number.isInteger(b.n) ? seatOf(`${TIER_WORD[b.t]}-${b.n}`) : null; if (!s || !key32(b.mint) || !key32(b.wallet) || !sig64(b.sig)) throw new No(400, 'bad', 'The question was damaged.');
    const [t, n] = s, w = seatWord(t, n), mine = () => { const p = place(t, n); if (p?.state !== 'held' || p.guild !== g) throw new No(409, 'not-yours', 'The record says this hero is not at your base.'); }; mine();
    /** The answer got lost, or a second question ran beside the first: the same token is no news. */
    const again = () => { const had = last.get(w); if (had?.mint === b.mint && had.g === g) return copyOf(t, n); if (taken.has(b.mint)) throw new No(409, 'taken', 'This token is already the copy of a hero.'); return null; }, had = again(); if (had) return had;
    if (many(`g|${g}`, 864e5, L.baseDay)) throw new No(429, 'slow', 'Too many copies from one base today. Try again tomorrow.');
    if (lines >= L.lines) throw new No(507, 'full', 'The list of copies is full.');
    // One after another: an RPC answers with an error, not with nothing, when it is asked for the accounts of a token it does not know.
    const opt = { encoding: 'jsonParsed', commitment: 'confirmed' }, soon = () => new No(404, 'not-there', 'The token is not on devnet yet. Look again in a minute.'); let tx, mint, held;
    try { tx = await rpc('getTransaction', [b.sig, { ...opt, maxSupportedTransactionVersion: 0 }]); mint = (await rpc('getAccountInfo', [b.mint, opt]))?.value; if (!mint) throw soon(); if (!tx) throw new No(424, 'old', 'Devnet shows the token but not how it was made. Look again in a minute.'); held = (await rpc('getTokenAccountsByOwner', [b.wallet, { mint: b.mint }, opt]))?.value?.[0]?.account; }
    catch (e) { if (e instanceof No) throw e; console.warn('mirror: devnet does not answer:', String(e.message).replace(/https?:\S+/g, 'rpc')); throw new No(424, 'chain', 'Solana devnet does not answer now. Your token is safe, try again in a minute.'); }
    if (!madeBy(tx, b.wallet, b.mint) || (held && wrongCopy(mint, held, await words(site, t, n), b.mint))) throw new No(422, 'wrong', 'This token is not a copy the game made.');
    if (!held) throw soon(); // one node knows the token, another not yet its place in the wallet
    mine(); const now2 = again(); if (now2) return now2; // the world moved on while devnet was asked
    const x = { rec: record(), s: w, g, mint: b.mint, wallet: b.wallet, at: new Date(now()).toISOString() }; appendFileSync(FILE, `${JSON.stringify(x)}\n`, { mode: 0o600 }); learn(x); return copyOf(t, n);
  }
  /** What a wallet or an explorer shows. The state is the record's word of this moment, not the token's. */
  async function card(site, t, n) {
    const p = place(t, n), w = await words(site, t, n), up = s => s[0].toUpperCase() + s.slice(1), state = { asleep: 'Asleep', held: 'Held at a base', ash: 'Burned' }[p?.state] ?? 'Unknown', c = copyOf(t, n), pic = `${site}/hero/${TIER_WORD[t]}/${n}.jpg`;
    return { name: w.name, symbol: SYMBOL, description: `A copy of one of the 10,000 heroes of Riftforge, on Solana devnet, a test network. It can not be sold or sent and has no money value. The hero lives in the game, and the game's own list says who holds it.`, image: pic, external_url: `${site}/hero/${TIER_WORD[t]}/${n}`,
      attributes: [{ trait_type: 'Rarity', value: up(TIER_WORD[t]) }, { trait_type: 'Number', value: n, max_value: SUPPLY[t] }, { trait_type: 'State', value: state }], properties: { category: 'image', files: [{ uri: pic, type: 'image/jpeg' }] }, copy: c ? { mint: c.mint, since: c.at } : null };
  }
  async function handle(req, res) {
    const path = (req.url || '').split('?')[0], file = /^\/chain\/([\w-]{1,40})\/([a-z]+-\d+)\.json$/.exec(path); if (!file && !path.startsWith('/api/mirror/')) return false;
    const say = (s, b, more = {}) => { res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(req.method === 'POST' ? {} : { 'access-control-allow-origin': '*' }), ...more }).end(JSON.stringify(b)); return true; };
    try {
      const ip = ipOf(req), site = siteOf(req);
      if (req.method === 'GET' || req.method === 'HEAD') {
        if (path.startsWith('/api/mirror/check/')) { const m = path.slice(18); if (!key32(m)) throw new No(400, 'bad', 'This is not the address of a token.'); return say(200, check(m)); }
        const s = seatOf(file ? file[2] : path.slice(12)); if (!s || (file && file[1] !== record())) throw new No(404, 'number', 'There is no such number.');
        return file ? say(200, await card(site, ...s), { 'cache-control': 'public, max-age=300' }) : say(200, { ...await words(site, ...s), copy: copyOf(...s) });
      }
      if (req.method !== 'POST' || path !== '/api/mirror/set') throw new No(req.method === 'POST' ? 404 : 405, 'path', 'There is nothing here.');
      if (ip && many(`i|${ip}`, 6e5, L.setTen)) throw new No(429, 'slow', 'Too many questions in a short time. Wait a few minutes.');
      const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > L.body) throw new No(413, 'big', 'Too long.'); chunks.push(c); } const raw = Buffer.concat(chunks);
      const pk = Buffer.from(String(req.headers['x-rf-key'] ?? ''), 'base64url'), sg = Buffer.from(String(req.headers['x-rf-sig'] ?? ''), 'base64url'); let ok = false;
      try { ok = pk.length === 65 && sg.length === 64 && verify('sha256', Buffer.concat([Buffer.from(`riftforge|${record()}|${path}|`), raw]), { key: createPublicKey({ key: Buffer.concat([Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex'), pk]), format: 'der', type: 'spki' }), dsaEncoding: 'ieee-p1363' }, sg); } catch { /* not a key */ }
      if (!ok) throw new No(401, 'sig', 'Your base\'s signature does not fit.');
      let b; try { b = JSON.parse(raw.toString('utf8')); } catch { b = null; } if (!b || typeof b !== 'object') throw new No(400, 'bad', 'The question was damaged.');
      return say(200, { copy: await set(createHash('sha256').update(pk).digest('hex').slice(0, 16), b, site) });
    } catch (e) {
      if (!(e instanceof No)) console.error('mirror:', e); if (res.headersSent) { res.destroy(); return true; }
      return say(e.status ?? 500, { error: e.code ?? 'server', text: e instanceof No ? e.message : 'The list of copies had an accident. Nothing was changed.' });
    }
  }
  return { handle, copyOf, check };
}

let one = null;
const mirror = ledger => { const l = ledger(); if (!l || !l.state.open) return null; return one ??= openMirror({ dir: l.dir, record: () => l.state.id, place: l.placeRecord,
  who: async (t, n) => { try { return String((await import('./build/words.mjs')).personOf(t, n).name).replace(/,$/, '') || 'Hero'; } catch { return 'Hero'; } } }); };
export async function handleMirror(req, res, ledger) {
  if (!/^\/(api\/mirror|chain)\//.test(req.url || '')) return false; let m = null; try { m = mirror(ledger); } catch (e) { console.error('mirror: closed:', e.message); } if (m) return m.handle(req, res);
  res.writeHead(503, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end('{"error":"closed","text":"The list of copies can not be reached."}'); return true;
}
/** Said once in the log at the start, so a wrong or missing RPC is seen before a player meets it. The address is never written: it holds a key. */
export const askDevnet = () => devnetRpc()('getSlot', []).then(n => console.log(`mirror: devnet answers, slot ${n}`), e => console.warn('mirror: devnet does not answer:', String(e.message).replace(/https?:\S+/g, 'rpc')));
