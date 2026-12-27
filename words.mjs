// v72: what players tell us. The page is src/word72.ts. A message is written to <record's directory>/words/<month>.jsonl and passed on to
// the owner's analytics (PostHog, event `feedback_text`), where it can be read next to the game's own events. No name, no address, no
// wallet and no base number go with it; the sheet asks people not to write any.
import { appendFileSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { callerOf } from './client.mjs';
import { TEST } from './mode106.mjs';
import { hush } from './shared/hush.mjs';

export const WORD_LIMITS = { ten: 5, day: 20, body: 6000, text: 1000, file: 20e6 };
export const TOPICS = ['broken', 'unclear', 'idea', 'third'], MOODS = ['more', 'fine', 'lost', 'bored'];
// The same public key as in src/analytics.ts: it can only send events.
const KEY = process.env.VITE_POSTHOG_KEY || 'phc_ufMjRBCSCYhCBgTJC78VQA8aPCjQ3cZib74c7BHnY8Md', HOST = process.env.VITE_POSTHOG_HOST || 'https://eu.i.posthog.com';
const pass = (id, properties) => fetch(`${HOST}/i/v0/e/`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ api_key: KEY, event: 'feedback_text', distinct_id: id, properties }), signal: AbortSignal.timeout(8000) });
/** Control marks out, blank lines closed up. */
const clean = (x, max) => (typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');

export function openWords({ dir, now = Date.now, send = pass, ip: ipOf = callerOf, limits = {} }) {
  const L = { ...WORD_LIMITS, ...limits }, root = join(dir, 'words'); mkdirSync(root, { recursive: true, mode: 0o700 }); const seen = new Map();
  const many = (ip, ms, max) => { if (!ip) return false; if (seen.size > 20000) seen.clear(); const w = Math.floor(now() / ms), k = `${ms}|${ip}`, x = seen.get(k), n = x?.w === w ? x.n + 1 : 1; seen.set(k, { w, n }); return n > max; };
  return async function handle(req, res) {
    if ((req.url || '').split('?')[0] !== '/api/word') return false;
    const say = (s, b) => { if (!res.headersSent) res.writeHead(s, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(b)); else res.destroy(); return true; };
    try {
      if (req.method !== 'POST') return say(405, { error: 'method' }); const ip = ipOf(req); if (many(ip, 6e5, L.ten) || many(ip, 864e5, L.day)) return say(429, { error: 'slow' });
      const chunks = []; let n = 0; for await (const c of req) { n += c.length; if (n > L.body) return say(413, { error: 'big' }); chunks.push(c); }
      let b; try { b = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { b = null; } if (!b || typeof b !== 'object' || !TOPICS.includes(b.topic)) return say(400, { error: 'bad' });
      const text = hush(clean(b.text, L.text)), mood = MOODS.includes(b.mood) ? b.mood : undefined; if (!text && !mood) return say(400, { error: 'empty' });
      const about = {}; for (const [k, v] of Object.entries(b.about ?? {}).slice(0, 12)) if (/^[a-z]{1,12}$/.test(k)) about[k] = Number.isFinite(v) ? v : clean(v, 60);
      const t = now(), line = { at: new Date(t).toISOString(), topic: b.topic, mood, text, about }, f = join(root, `${line.at.slice(0, 7)}.jsonl`); let size = 0; try { size = statSync(f).size; } catch { /* the month's first */ }
      if (size < L.file) appendFileSync(f, `${JSON.stringify(line)}\n`, { mode: 0o600 });
      const id = /^[\w-]{8,64}$/.test(b.id ?? '') ? b.id : 'nobody'; void Promise.resolve(send(id, { ...about, game: 'riftforge', server: TEST ? 'test' : 'main', topic: b.topic, mood, text })).catch(e => console.warn('words: not passed on:', e.message));
      return say(200, { ok: true });
    } catch (e) { console.error('words:', e); return say(500, { error: 'server' }); }
  };
}
let one;
export async function handleWords(req, res, ledger) {
  if ((req.url || '').split('?')[0] !== '/api/word') return false;
  if (one === undefined) try { const l = ledger(); one = l ? openWords({ dir: l.dir, ...(process.env.WORDS_QUIET ? { send: async () => {} } : {}) }) : null; } catch (e) { one = null; console.error('words: closed:', e.message); }
  if (one) return one(req, res); res.writeHead(503, { 'content-type': 'application/json' }).end('{"error":"closed"}'); return true;
}
