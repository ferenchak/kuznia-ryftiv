// v106: ready for invited players: one first chest a wallet, the hundred strongest, a forged copy, the mark of the test server,
// and no word in the game that promises money. Run: node --test tests/ready106.test.mjs
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import bs58 from 'bs58';
import { nameOfBase, openBoard, rowOf } from '../board106.mjs';
import { gateText, openGate } from '../gate106.mjs';
import { openLedger } from '../ledger.mjs';
import { openMirror } from '../mirror.mjs';
import { marked } from '../mode106.mjs';
import { hidOf } from '../shared/places.mjs';
import { numberedPowers, worthOf } from '../shared/worth.mjs';
import { openSaves } from '../saves.mjs';

const root = join(import.meta.dirname, '..'), text = f => readFileSync(join(root, f), 'utf8'), R = n => randomBytes(n).toString('hex'), DAY = 864e5;
const temp = t => { const d = mkdtempSync(join(tmpdir(), 'rf-r-')); t.after(() => rmSync(d, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 })); return d; };
const wallet = () => { const k = generateKeyPairSync('ed25519'), a = bs58.encode(k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32)); return { a, says: (id, g, w = a) => bs58.encode(sign(null, Buffer.from(gateText(id, g, w)), k.privateKey)) }; };

test('one wallet, one first chest: also after a restart, and the address is written nowhere', t => {
  const dir = temp(t), make = () => openGate({ dir, record: () => 'rec' }); let G = make(); const w = wallet(), a = R(8), b = R(8);
  assert.equal(G.has(a), false); assert.equal(G.take(a, w.a, wallet().says('rec', a, w.a)), 'wallet'); assert.equal(G.take(a, w.a, w.says('other', a)), 'wallet'); assert.equal(G.take(a, w.a, w.says('rec', b)), 'wallet'); assert.equal(G.take(a, null, {}), 'wallet');
  assert.equal(G.take(a, w.a, w.says('rec', a)), ''); assert.equal(G.take(a, w.a, 'x'), ''); assert.equal(G.take(b, w.a, w.says('rec', b)), 'used');
  G = make(); assert.equal(G.has(a), true); assert.equal(G.take(b, w.a, w.says('rec', b)), 'used'); const v = wallet(); assert.equal(G.take(b, v.a, v.says('rec', b)), ''); assert.equal(G.count(), 2); assert.ok(!text2(join(dir, 'gate.json')).includes(w.a));
  writeFileSync(join(dir, 'gate.json'), '{"by":'); assert.throws(make); // damaged: closed, not empty
});
const text2 = f => readFileSync(f, 'utf8');
test('with the gate the record wakes nobody before the wallet has spoken, later chests ask for nothing, and without it nothing changes', t => {
  const l = openLedger({ dir: temp(t), secrets: 200, gate: true }), free = openLedger({ dir: temp(t), secrets: 200, gate: false }); t.after(() => { l.stop(); free.stop(); }); const g = R(8), w = wallet(), code = f => { try { f(); return ''; } catch (e) { return e.code; } }, draw = () => { const c = l.do.call(g, { nonce: R(16) }, ''); return l.do.keep(g, { call: c.id, n: c.ns[0] }); };
  assert.equal(code(() => l.do.claim(g, { t: 4, hid: 'bor', nonce: R(16) }, '')), 'over'); assert.equal(code(draw), 'wallet-first'); assert.equal(l.lines.length, 1); assert.equal(code(() => l.do.first(g, { wallet: w.a, sig: 'x' })), 'wallet'); assert.deepEqual(l.do.first(g, { wallet: w.a, sig: w.says(l.state.id, g) }), { ok: true }); draw(); draw(); assert.equal(l.guild(g).holds.length, 2); assert.equal(l.guild(g).wallet, null);
  const h = R(8); assert.equal(code(() => l.do.first(h, { wallet: w.a, sig: w.says(l.state.id, h) })), 'wallet-used'); assert.equal(code(() => l.do.call(h, { nonce: R(16) }, '')), 'wallet-first');
  assert.equal(code(() => free.do.call(g, { nonce: R(16) }, '')), ''); assert.deepEqual(free.do.first(g, {}), { ok: true });
});
test('the hundred: strongest first, five heroes count, old bases leave, one\'s own place is told also below the hundred', async () => {
  let now = 40 * DAY; const g = i => i.toString(16).padStart(16, '0'), all = Array.from({ length: 130 }, (_, i) => [g(i), { at: now - i, five: { bor: 100 + i, lira: 10 } }]); all.push([g(500), { at: now - 31 * DAY, five: { bor: 9999 } }], [g(501), { at: now, five: {} }]);
  const B = openBoard({ each: async f => { for (const [a, x] of all) f(a, x); }, now: () => now, keep: 0 }), v = await B.view(g(0)); assert.equal(v.bases, 130); assert.equal(v.top.length, 100); assert.equal(v.top[0].score, 239); assert.deepEqual([v.you.place, v.you.score, v.need], [130, 110, 31]); assert.ok(!JSON.stringify(v).includes(g(0))); // nobody's code is in the list
  assert.equal(rowOf({ five: { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 }, at: 1 }).score, 20); assert.deepEqual(rowOf({ five: { a: NaN, b: -4 } }), null); now += 1; B.put(g(0), { at: now, first: now - 3 * DAY, five: { eos: 900 } }); assert.equal((await B.view(g(0))).you.place, 1); B.put(g(0), null); assert.equal((await B.view(g(0))).you, undefined);
  assert.equal(rowOf({ five: { bor: 9000 }, first: now, at: now }).score, 600); assert.equal(rowOf({ five: { bor: 9000 }, first: now - 10 * DAY, at: now }).score, 2600); // a base stands no higher than its days allow
  const [f, s] = nameOfBase('ffffffffffffffff'); assert.ok(f < 32 && s < 24); const lists = [...text('src/names61.ts').matchAll(/= \[(.+?)\];/g)].map(m => m[1].split(',').length); assert.deepEqual(lists, [32, 24]);
});
test('a save that grew too fast stands in the list with its last honest power', async t => {
  const clock = { t: 50 * DAY }, S = openSaves({ dir: temp(t), record: () => 'rec', now: () => clock.t, strict: true, holds: (_, t, n) => t === 0 && n === 7, ip: () => '' }), k = generateKeyPairSync('ec', { namedCurve: 'P-256' }), pk = k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-65), g = createHash('sha256').update(pk).digest('hex').slice(0, 16);
  const req = (method, url, body = '') => ({ method, url, headers: method === 'POST' ? { 'x-rf-key': pk.toString('base64url'), 'x-rf-sig': sign('sha256', Buffer.from(`riftforge|rec|${url}|${body}`), { key: k.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url') } : {}, async *[Symbol.asyncIterator]() { yield Buffer.from(body); } });
  const say = async q => { let out; await S.handle(q, { writeHead: s => ({ end: b => { out = { s, b: JSON.parse(b) }; } }) }); return out; }, put = (rev, s) => say(req('POST', '/api/save/put', JSON.stringify({ rev, dev: 'aaaaaaaa', gz: gzipSync(JSON.stringify(s)).toString('base64') })));
  const game = (gold, lvl) => ({ v: 3, gold, dust: 0, heroes: [{ id: 'a', hid: 'bor', cls: 'smith', name: 'Bor', rarity: 0, base: 999, lvl, born: { t: 0, n: 7 } }, { id: 'b', hid: 'eos', cls: 'medic', name: 'Eos', rarity: 4, base: 120, lvl: 1, born: { t: 4, n: 1 } }, { id: 'c', hid: 'wren', cls: 'hunter', name: 'Wren', rarity: 4, base: 120, lvl: 1 }], items: [] }); assert.equal((await put(0, game(100, 3))).s, 200); const a = (await say(req('GET', `/api/board?g=${g}`))).b; assert.equal(a.you.place, 1); assert.deepEqual([a.you.n, a.you.score], [1, 25]); // a number the record gives to nobody here, and a hero without one, count for nothing; a born strength is held to the game's
 
  clock.t += 6e4; await put(1, game(9e8, 90)); const b = (await say(req('GET', `/api/board?g=${g}`))).b; assert.equal(b.you.score, a.you.score); assert.equal((await say(req('GET', '/api/board?g=../x'))).b.you, undefined); assert.equal((await say(req('POST', '/api/board', '{}'))).s, 405);
});
test('a token with our name and picture that is not on the list is not ours', async t => {
  const dir = temp(t), A = bs58.encode(randomBytes(32)), old = bs58.encode(randomBytes(32)), hero = { state: 'held', guild: 'g1' }; writeFileSync(join(dir, 'mirror.jsonl'), [old, A].map(mint => JSON.stringify({ rec: 'r', s: 'rare-12', g: 'g1', mint, wallet: 'w', at: 'x' })).join('\n') + '\n');
  const M = openMirror({ dir, record: () => 'r', place: () => hero, who: () => 'Kael', rpc: async () => { throw new Error('not asked'); }, ip: () => '' }); assert.deepEqual(M.check(A), { is: 'true', t: 2, n: 12, state: 'held' }); assert.equal(M.check(old).is, 'old'); assert.deepEqual(M.check(bs58.encode(randomBytes(32))), { is: 'none' });
  hero.guild = 'g2'; assert.equal(M.check(A).is, 'old'); hero.guild = 'g1'; hero.state = 'ash'; assert.deepEqual(M.check(A), { is: 'old', t: 2, n: 12, state: 'ash' });
  let out; await M.handle({ method: 'GET', url: '/api/mirror/check/nonsense', headers: {} }, { writeHead: s => { out = s; return { end() {} }; } }); assert.equal(out, 400);
});
test('the test server marks its pages and has an address for the invited; the public one has neither', { timeout: 60_000 }, async t => {
  assert.ok(marked('<html lang="en"><head></head>').includes('data-server="test"') && marked('<html lang="en"><head></head>').includes('noindex'));
  for (const [RF_TEST, port] of [['1', 4391], ['', 4392]]) {
    const p = spawn('node', ['server.mjs'], { cwd: root, env: { ...process.env, RF_TEST, PORT: port, LEDGER_DIR: temp(t), ART_DIR: temp(t), WORDS_QUIET: '1', ART_FROM: '0' }, stdio: 'ignore' }); const at = `http://127.0.0.1:${port}`;
    try { // the server goes before its folders do: it may still be writing there
    for (let i = 0; i < 100; i++) { if (await fetch(`${at}/health`).then(r => r.ok, () => false)) break; await new Promise(r => setTimeout(r, 150)); }
    const html = await fetch(`${at}/`).then(r => r.text()), go = await fetch(`${at}/welcome`, { redirect: 'manual' }); assert.equal(html.includes('data-server="test"'), !!RF_TEST); assert.equal(html.includes('noindex'), !!RF_TEST); assert.equal((await fetch(`${at}/record`).then(r => r.text())).includes('Record of the test server'), !!RF_TEST); assert.equal(go.headers.get('location'), RF_TEST ? '/#t-test' : '/');
    } finally { const gone = new Promise(r => p.once('exit', r)); p.kill('SIGKILL'); await gone; }
  }
});
test('no text of the game sells for real money or promises a gain, in any language', () => {
  const src = readdirSync(join(root, 'src')).filter(f => f.endsWith('.ts')).map(f => text(`src/${f}`)).join('\n') + text('README.md'); for (const bad of [/about 1 SOL/i, /\bairdrop/i, /guaranteed (profit|income|return)/i, /\binvest(ment|or)?\b/i, /passive income/i, /heroes can be traded/i, /launch[^.\n]{0,40}\bSOL\b/i]) assert.doesNotMatch(src, bad);
  assert.match(src, /no profit, no token and no reward is promised/); assert.match(src, /Nothing in this test is sold for real money/);
});

test('one number counts once, and as the hero the record says it is', () => {
  const h = (id, hid) => ({ id, hid, cls: 'smith', rarity: 4, base: 21, lvl: 1, born: { t: 0, n: 7 } }), heroes = ['bor', 'eos', 'wren', 'lira', 'kael'].map((x, i) => h(`h${i}`, x)), got = numberedPowers({ heroes }, () => true);
  assert.deepEqual(Object.keys(got), [hidOf(0, 7)]); assert.deepEqual(numberedPowers({ heroes: [{ ...h('a', 'bor'), born: { t: 9, n: 1 } }, { ...h('b', 'bor'), born: '0' }] }, () => true), {});
  assert.ok(worthOf({ heroes: [{ ...h('a', 'bor'), lvl: 33, lvl0: 33, hire: true }] }, true).gold > 0, 'a numbered hero is nobody\'s hired hand');
});
