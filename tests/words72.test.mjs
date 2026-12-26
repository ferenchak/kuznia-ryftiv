// v72: a player's message on its way (words.mjs). Run: node --test tests/words72.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { hush } from '../shared/hush.mjs';
import { openWords } from '../words.mjs';

async function server(t, opt = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'rf-w-')), out = [], h = openWords({ dir, now: () => Date.UTC(2026, 11, 26), send: async (id, p) => { out.push({ id, ...p }); if (opt.down) throw new Error('down'); }, ip: () => opt.ip ?? '' });
  const s = createServer(async (q, a) => { if (!(await h(q, a))) a.writeHead(404).end(); }); await new Promise(ok => s.listen(0, '127.0.0.1', ok)); t.after(() => { s.close(); rmSync(dir, { recursive: true, force: true }); });
  const u = `http://127.0.0.1:${s.address().port}/api/word`; return { out, u, post: async b => (await fetch(u, { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) })).status, file: () => readdirSync(join(dir, 'words')).flatMap(f => readFileSync(join(dir, 'words', f), 'utf8').trim().split('\n').map(l => JSON.parse(l))) };
}
test('a message is written down and passed on, without anything it should not carry', async t => { const S = await server(t);
  assert.equal(await S.post({ topic: 'broken', text: 'The chest \u202e did not open\u0000', id: 'abcdefgh-1', about: { floor: 3, lang: 'uk', 'bad key': 1, deep: { a: 1 } }, wallet: 'X' }), 200); const [l] = S.file(); assert.equal(l.text, 'The chest   did not open'); assert.deepEqual(l.about, { floor: 3, lang: 'uk', deep: '' }); assert.ok(!('wallet' in l) && !('id' in l)); assert.equal(S.out[0].game, 'riftforge'); assert.equal(S.out[0].id, 'abcdefgh-1');
  assert.equal(await S.post({ topic: 'third', mood: 'lost' }), 200); assert.equal(S.out[1].mood, 'lost'); assert.equal(S.out[1].id, 'nobody'); });
test('what is empty, damaged or too long is refused', async t => { const S = await server(t); for (const b of ['', 'null', '[]', { topic: 'x', text: 'a' }, { topic: 'idea', text: '  ' }, { topic: 'third', mood: 'angry' }]) assert.equal(await S.post(b), 400); assert.equal(await S.post({ topic: 'idea', text: 'x'.repeat(9000) }), 413); assert.equal((await fetch(S.u)).status, 405); await S.post({ topic: 'idea', text: 'yes '.repeat(900) }); assert.equal(S.file()[0].text.length, 1000); });
test('one connection can not flood us, and a message is kept when the analytics are down', async t => { const S = await server(t, { ip: '1.2.3.4', down: true }); for (let i = 0; i < 5; i++) assert.equal(await S.post({ topic: 'idea', text: 'more' }), 200); assert.equal(await S.post({ topic: 'idea', text: 'more' }), 429); assert.equal(S.file().length, 5); });
test('a base code, a save, a wallet and a mail address never leave a message', async t => {
  for (const [a, b] of [['My code AB12-CD34-EF56-GH78-JK90 fails', 'My code [code] fails'], ['ab12 cd34 ef56 gh78 jk90', '[code]'], ['0123456789ABCDEFGHJK', '[code]'], ['RF1.eyJhIjoxfQ== broken', '[save] broken'], ['9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin!', '[code]!'], ['write to me@mail.com', 'write to [mail]'], ['at https://x.app/a?code=1#b now', 'at https://x.app/a now']]) assert.equal(hush(a), b);
  for (const s of ['The chest did not open after floor 30', 'This text just goes into four word rows', 'Рівень 10: герой не росте', 'Floor 1234 then 5678 broke']) assert.equal(hush(s), s);
  const S = await server(t); await S.post({ topic: 'broken', text: 'code AB12-CD34-EF56-GH78-JK90', about: { game: 'x', topic: 'y' } }); assert.equal(S.file()[0].text, 'code [code]'); assert.equal(S.out[0].game, 'riftforge'); assert.equal(S.out[0].topic, 'broken'); });
