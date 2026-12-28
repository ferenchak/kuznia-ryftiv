// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { appendFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import bs58 from 'bs58';
import { callerOf, netOf } from '../client.mjs';
import { linkText, openLedger } from '../ledger.mjs';
import { NEW_A_MINUTE, once, shelf } from '../share.mjs';
import { countOf, hidOf, SUPPLY } from '../shared/places.mjs';
import { apply, dice, freshState, hex, hmac, lineOf, replay, sha } from '../shared/record.mjs';

const R = n => randomBytes(n).toString('hex'), wide = { guildDay: 1e9, guildWeek: 1e9, ipDay: 1e9, worldDay: 1e9, ipOpen: 1e9, worldOpen: 1e9, postMinute: 1e9, getMinute: 1e9 }, DAY = 864e5;
const temp = t => { const d = mkdtempSync(join(tmpdir(), 'rf-')); t.after(() => rmSync(d, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 })); return d; };
const start = async (t, opt = {}) => {
  const dir = opt.dir ?? temp(t), l = openLedger({ secrets: 3000, limits: wide, ...opt, dir }), s = createServer(async (q, a) => { if (!(await l.handle(q, a))) a.writeHead(404).end(); });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${s.address().port}`; t.after(() => { s.close(); l.stop(); });
  const get = async p => { const r = await fetch(`${base}/api/ledger${p}`); return { s: r.status, b: await r.json() }; };
  return { l, dir, base, get };
};
const player = () => {
  const k = generateKeyPairSync('ec', { namedCurve: 'P-256' }), pk = k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-65);
  return { g: createHash('sha256').update(pk).digest('hex').slice(0, 16), async post(x, op, body, o = {}) {
    const raw = JSON.stringify(body), sig = sign('sha256', Buffer.from(`riftforge|${o.id ?? x.l.state.id}|/api/ledger/${o.path ?? op}|${o.signed ?? raw}`), { key: k.privateKey, dsaEncoding: 'ieee-p1363' });
    const r = await fetch(`${x.base}/api/ledger/${op}`, { method: 'POST', body: raw, headers: { 'x-rf-key': pk.toString('base64url'), 'x-rf-sig': sig.toString('base64url'), ...o.headers } }); return { s: r.status, b: await r.json() };
  } };
};
const pull = (l, g = R(8)) => { const c = l.do.call(g, { nonce: R(16) }, ''); return { g, ...l.do.keep(g, { call: c.id, n: c.ns[0] }) }; };

test('hash and hmac are the standard ones', () => { for (const s of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'ї'.repeat(999)]) { assert.equal(sha(s), createHash('sha256').update(s).digest('hex')); assert.equal(hex(hmac(s, `m${s}`)), createHmac('sha256', s).update(`m${s}`).digest('hex')); } });
test('dice are even', () => { const d = dice('s', 'm'), n = Array(7).fill(0); for (let i = 0; i < 70000; i++) n[d(7)]++; const chi = n.reduce((a, x) => a + (x - 1e4) ** 2 / 1e4, 0); assert.ok(chi < 22.5, `chi ${chi}`); });

test('200 players at once: 200 different numbers, three different people each', async t => {
  const x = await start(t), all = await Promise.all(Array.from({ length: 200 }, async () => { const p = player(), c = await p.post(x, 'call', { nonce: R(16) }); assert.equal(c.s, 200); assert.equal(new Set(c.b.ns.map(n => hidOf(c.b.t, n))).size, 3); const k = await p.post(x, 'keep', { call: c.b.id, n: c.b.ns[1] }); assert.equal(k.s, 200); return `${k.b.t}-${k.b.n}`; }));
  assert.equal(new Set(all).size, 200); const w = (await x.get('')).b; for (let q = 0; q < 5; q++) assert.equal(w.asleep[q] + w.held[q] + w.ash[q], SUPPLY[q]); assert.equal(w.drawn, 200); assert.ok(replay(x.l.lines).ok);
});
test('the same nonce, sent many times at once, is one call; a new nonce finds the open call', async t => {
  const x = await start(t), p = player(), nonce = R(16), a = await Promise.all(Array.from({ length: 12 }, () => p.post(x, 'call', { nonce }))); assert.equal(new Set(a.map(r => JSON.stringify(r.b))).size, 1);
  const b = await p.post(x, 'call', { nonce: R(16) }); assert.equal(b.b.id, a[0].b.id); const ks = await Promise.all(a[0].b.ns.map(n => p.post(x, 'keep', { call: b.b.id, n }))); assert.equal(new Set(ks.map(r => r.b.n)).size, 1);
  assert.equal((await p.post(x, 'call', { nonce })).b.kept, ks[0].b.n); assert.equal(x.l.lines.length, 3);
});
test('two quick calls, a restart in between, answers asked for again: one call, one hero', async t => {
  const dir = temp(t), p = player(), n1 = R(16), n2 = R(16); let x = await start(t, { dir });
  const [a, b] = await Promise.all([p.post(x, 'call', { nonce: n1 }), p.post(x, 'call', { nonce: n2 })]); assert.deepEqual([a.s, b.s], [200, 200]); assert.equal(a.b.id, b.b.id); x.l.stop();
  assert.equal((await p.post(x, 'keep', { call: a.b.id, n: a.b.ns[0] })).s, 503); // the server goes down before the choice
  x = await start(t, { dir }); assert.deepEqual((await p.post(x, 'call', { nonce: n1 })).b.ns, a.b.ns); const k = await p.post(x, 'keep', { call: a.b.id, n: a.b.ns[0] }); assert.equal(k.s, 200); x.l.stop();
  x = await start(t, { dir }); assert.deepEqual((await p.post(x, 'keep', { call: a.b.id, n: a.b.ns[0] })).b, k.b); assert.equal((await x.get(`/guild/${p.g}`)).b.holds.length, 1); assert.deepEqual(x.l.lines.map(q => JSON.parse(q).op), ['open', 'call', 'keep']);
});
test('wrong signatures, other places, other records, damaged and long questions are refused', async t => {
  const x = await start(t), p = player(), b = { nonce: R(16) };
  assert.equal((await p.post(x, 'call', b, { signed: '{}' })).s, 401); assert.equal((await p.post(x, 'call', b, { id: 'devnet-other' })).s, 401); assert.equal((await p.post(x, 'call', b, { path: 'keep' })).s, 401); assert.equal((await p.post(x, 'call', b, { headers: { 'x-rf-key': 'zz' } })).s, 401);
  assert.equal((await p.post(x, 'call', { nonce: 'x' })).s, 400); assert.equal((await p.post(x, 'call', null)).s, 400); assert.equal((await p.post(x, 'constructor', {})).s, 404); assert.equal((await p.post(x, 'call', { nonce: 'a'.repeat(5000) })).s, 413);
  assert.equal(x.l.lines.length, 1); assert.equal((await x.get('/hero/mythic/271')).s, 404); assert.equal((await x.get('/hero/__proto__/1')).s, 404); assert.equal((await x.get('/log?from=-1')).s, 400); assert.equal((await x.get('/secrets.json')).s, 404);
});
test('only the holder burns, once, and the total only falls', async t => {
  const x = await start(t), a = player(), b = player(), take = async p => { const c = await p.post(x, 'call', { nonce: R(16) }); return (await p.post(x, 'keep', { call: c.b.id, n: c.b.ns[0] })).b; }, h1 = await take(a), h2 = await take(a), h3 = await take(b);
  assert.deepEqual((await b.post(x, 'burn', { gone: [[h1.t, h1.n]], heir: [h3.t, h3.n] })).b, { done: [], not: [[h1.t, h1.n]] });
  const two = await Promise.all([1, 2].map(() => a.post(x, 'burn', { gone: [[h1.t, h1.n]], heir: [h2.t, h2.n] }))); two.forEach(r => assert.equal(r.b.done.length, 1));
  assert.equal(x.l.world().ash.reduce((p, q) => p + q), 1); const r = (await x.get(`/hero/${h1.t}/${h1.n}`)).b; assert.equal(r.state, 'ash'); assert.deepEqual(r.heir, [h2.t, h2.n]); assert.equal((await x.get(`/hero/${h2.t}/${h2.n}`)).b.burnedFor, 1); assert.equal(r.kin.of, countOf(r.hid, r.t));
});
test('limits: guild a day, address a day, world a day, questions a minute; a refused call writes nothing', async t => {
  let T = Date.UTC(2027, 0, 1, 12), ip = '1'; const x = await start(t, { now: () => T, ip: () => ip, limits: { guildDay: 2, guildWeek: 4, ipDay: 3, worldDay: 5, postMinute: 20, getMinute: 5, body: 4096 } }), a = player();
  const full = async p => { const c = await p.post(x, 'call', { nonce: R(16) }); if (c.s === 200) await p.post(x, 'keep', { call: c.b.id, n: c.b.ns[0] }); return c.b.error ?? 'ok'; };
  assert.equal(await full(a), 'ok'); assert.equal(await full(a), 'ok'); assert.equal(await full(a), 'guild-day'); assert.equal(await full(player()), 'ok'); assert.equal(await full(player()), 'ip-day'); ip = '2'; assert.equal(await full(player()), 'ok'); assert.equal(await full(player()), 'ok'); const n = x.l.lines.length; ip = '3'; assert.equal(await full(player()), 'world-day'); assert.equal(x.l.lines.length, n);
  T += DAY; assert.equal(await full(a), 'ok'); for (let i = 0; i < 5; i++) assert.equal((await x.get('')).s, 200); assert.equal((await x.get('')).s, 429); let s = 0; for (let i = 0; i < 21; i++) s = (await a.post(x, 'nope', {})).s; assert.equal(s, 429);
});
test('a week holds at most guildWeek heroes for one guild, and the next week is free again', async t => {
  let T = Date.UTC(2027, 0, 1, 12); const l = (await start(t, { now: () => T, limits: { ...wide, guildDay: 2, guildWeek: 4 } })).l, g = R(8), one = () => { const c = l.do.call(g, { nonce: R(16) }, ''); l.do.keep(g, { call: c.id, n: c.ns[0] }); };
  one(); one(); T += DAY; one(); one(); T += DAY; assert.throws(one, /4 heroes a week/); T += 5 * DAY; one(); one(); T += DAY; one(); one(); assert.throws(one, /a day/);
});
test('an unanswered call runs out after 48 hours; the next one is of the same rarity', async t => {
  let T = Date.UTC(2027, 0, 1); const x = await start(t, { now: () => T }), l = x.l, seen = [];
  for (let i = 0; i < 60; i++) { const g = R(8); seen.push([g, l.do.call(g, { nonce: R(16) }, '')]); } T += 2 * DAY - 1; assert.equal(l.do.call(seen[0][0], { nonce: R(16) }, '').id, seen[0][1].id); T += 1;
  assert.throws(() => l.do.keep(seen[0][0], { call: seen[0][1].id, n: seen[0][1].ns[0] }), /ran out/); assert.deepEqual(l.state.called, [0, 0, 0, 0, 0]);
  for (const [g, c] of seen) assert.equal(l.do.call(g, { nonce: R(16) }, '').t, c.t); assert.ok(replay(l.lines).ok);
});
test('first age: same person and rarity, caps per guild and world, one above Rare, closed after 30 days', async t => {
  let T = Date.UTC(2027, 0, 1); const x = await start(t, { now: () => T }), l = x.l, claim = (g, tt, hid, nonce = R(16)) => l.do.claim(g, { nonce, t: tt, hid }, ''), g = R(8), n1 = R(16), a = claim(g, 0, 'bor', n1);
  assert.equal(hidOf(0, a.n), 'bor'); assert.deepEqual(claim(g, 0, 'bor', n1), a); claim(g, 3, 'eos'); assert.throws(() => claim(g, 4, 'kael'), /one hero above Rare/); assert.throws(() => claim(R(8), 4, 'bor'), /No place/); claim(g, 1, 'bor'); claim(g, 1, 'bor'); claim(g, 2, 'bor'); assert.throws(() => claim(g, 0, 'bor'), /at most 5/);
  for (let i = 0; i < 3; i++) claim(R(8), 4, 'vira'); assert.throws(() => claim(R(8), 4, 'kael'), /are taken/); for (let i = 0; i < 12; i++) claim(R(8), 3, 'bor'); assert.throws(() => claim(R(8), 3, 'eos'), /are taken/);
  T += 30 * DAY; assert.throws(() => claim(R(8), 0, 'bor'), /are over/); assert.ok(replay(l.lines).ok);
});
test('restart, torn last line, missing secrets, changed text', async t => {
  const dir = temp(t); let l = openLedger({ dir, secrets: 3000, limits: wide }); for (let i = 0; i < 20; i++) pull(l); const n = l.lines.length, f = join(dir, 'ledger.jsonl'); l.stop();
  appendFileSync(f, '{"i":41,"at":"20'); l = openLedger({ dir, limits: wide }); assert.equal(l.lines.length, n); assert.equal(l.closed, ''); pull(l); assert.ok(readdirSync(dir).some(x => x.startsWith('torn-'))); l.stop();
  const text = readFileSync(f, 'utf8'); l = openLedger({ dir, limits: wide }); assert.equal(l.lines.length, n + 2); l.stop();
  const sec = readFileSync(join(dir, 'secrets.json')); writeFileSync(join(dir, 'secrets.json'), '[]'); l = openLedger({ dir, limits: wide }); assert.match(l.closed, /secrets/); assert.throws(() => pull(l), /closed/); assert.equal(l.world().drawn, 21); l.stop(); writeFileSync(join(dir, 'secrets.json'), sec);
  const L = text.split('\n'), k = L.findIndex(q => q.includes('"op":"keep"')); L[k] = L[k].replace(/"n":\d+/, '"n":9'); writeFileSync(f, L.join('\n')); l = openLedger({ dir, limits: wide }); assert.match(l.closed, new RegExp(`event ${k}`)); assert.throws(() => pull(l), /closed/); assert.equal(readFileSync(f, 'utf8'), L.join('\n')); l.stop();
  rmSync(f); l = openLedger({ dir, limits: wide }); assert.match(l.closed, /missing/); l.stop();
});
test('a forged line with a right hash is still caught: other numbers, a second holder, more supply', () => {
  const l = openLedger({ dir: mkdtempSync(join(tmpdir(), 'rf-')), secrets: 100, limits: wide }); pull(l); const evs = l.lines.map(q => JSON.parse(q)); l.stop();
  const forge = f => { const st = freshState(), out = []; let prev = st.head; for (const e of structuredClone(evs)) { delete e.hash; f(e); e.prev = prev; const x = lineOf(e); prev = x.hash; out.push(x.line); } return replay(out); };
  assert.ok(forge(() => {}).ok); assert.match(forge(e => { if (e.op === 'call') e.ns[0] = e.ns[0] % 200 + 1; }).why, /other numbers/); assert.match(forge(e => { if (e.op === 'keep') e.g = 'f'.repeat(16); }).why, /not in that call/); assert.match(forge(e => { if (e.op === 'open') e.supply[4] = 31; }).why, /rules/); assert.match(forge(e => { if (e.op === 'call') e.reveal = 'a'.repeat(64); }).why, /not the one promised/);
});
test('new secrets are promised before use when the old ones run out', () => { const l = openLedger({ dir: mkdtempSync(join(tmpdir(), 'rf-')), secrets: 5, limits: wide }); for (let i = 0; i < 12; i++) pull(l); assert.equal(l.lines.filter(q => q.includes('"op":"root"')).length, 2); assert.ok(replay(l.lines).ok); const dir = l.dir; l.stop(); const m = openLedger({ dir, limits: wide }); pull(m); assert.equal(m.closed, ''); m.stop(); });
test('wallet: only a signed one, not again by replay, gone from later snapshots', async t => {
  const x = await start(t), p = player(), c = await p.post(x, 'call', { nonce: R(16) }); await p.post(x, 'keep', { call: c.b.id, n: c.b.ns[0] });
  const w = generateKeyPairSync('ed25519'), wallet = bs58.encode(w.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32)), sig = bs58.encode(sign(null, Buffer.from(linkText(x.l.state.id, p.g, wallet)), w.privateKey)), body = { wallet, sig, last: 0 };
  assert.equal((await player().post(x, 'link', body)).s, 401); const r = await p.post(x, 'link', body); assert.equal(r.b.wallet, wallet); const at = x.l.state.i; assert.equal((await p.post(x, 'link', { wallet: null, last: r.b.walletAt })).b.wallet, null); assert.equal((await p.post(x, 'link', body)).s, 409);
  assert.equal((await x.get('/snapshot.json')).b.holders[0].wallet, ''); assert.equal((await x.get(`/snapshot.json?at=${at}`)).b.holders[0].wallet, wallet);
  const out = await new Promise(ok => { const q = spawn(process.execPath, ['record/verify.mjs', x.base, '--snapshot', String(at)], { cwd: join(import.meta.dirname, '..') }); let s = ''; q.stdout.on('data', d => { s += d; }); q.stderr.on('data', d => { s += d; }); q.on('close', code => ok({ code, s })); }); assert.equal(out.code, 0, out.s); assert.match(out.s, /1 heroes held/);
});
test('killed in the middle of writing, the record starts again whole', async t => {
  const dir = temp(t), code = `import {openLedger} from ${JSON.stringify(join(import.meta.dirname, '../ledger.mjs'))};import {randomBytes as R} from 'node:crypto';const l=openLedger({dir:${JSON.stringify(dir)},secrets:20000,limits:{guildDay:1e9,worldDay:1e9}});process.stdout.write('go');for(;;){const g=R(8).toString('hex'),c=l.do.call(g,{nonce:R(16).toString('hex')},'');l.do.keep(g,{call:c.id,n:c.ns[0]})}`;
  for (let i = 0; i < 3; i++) { const q = spawn(process.execPath, ['--input-type=module', '-e', code]); await new Promise(ok => q.stdout.once('data', ok)); await new Promise(ok => setTimeout(ok, 120)); q.kill('SIGKILL'); await new Promise(ok => q.once('close', ok)); }
  const l = openLedger({ dir, limits: wide }); assert.equal(l.closed, ''); assert.ok(l.lines.length > 10); assert.ok(replay(l.lines).ok); l.stop();
});
test('all ten thousand wake, exactly as many of each rarity as promised, then nobody', () => {
  const l = openLedger({ dir: mkdtempSync(join(tmpdir(), 'rf-')), limits: wide }), first = [0, 0, 0, 0, 0]; let n = 0; try { for (;;) { const h = pull(l); if (n++ < 1000) first[h.t]++; } } catch (e) { assert.match(e.message, /Nobody is left/); }
  assert.equal(n, 10000); assert.deepEqual(l.state.held, SUPPLY); assert.ok(Math.abs(first[0] - 600) < 75, `commons ${first}`); assert.ok(Math.abs(first[1] - 250) < 65, `uncommons ${first}`); l.stop();
});
test('one address: an IPv4, or an IPv6 /64; the header counts on Railway only', () => {
  assert.equal(netOf('2001:db8:1:2:aaaa::1'), netOf('2001:0db8:0001:0002::ffff:1')); assert.notEqual(netOf('2001:db8:1:2::1'), netOf('2001:db8:1:3::1')); assert.equal(netOf('::ffff:9.8.7.6'), '9.8.7.6'); assert.equal(netOf('::1'), '0:0:0:0::/64');
  const q = (real, sock) => ({ headers: real ? { 'x-real-ip': real } : {}, socket: { remoteAddress: sock } });
  assert.equal(callerOf(q('9.9.9.9', '5.5.5.5'), false), '5.5.5.5'); assert.equal(callerOf(q('9.9.9.9', '5.5.5.5'), true), '9.9.9.9'); assert.equal(callerOf(q('nonsense', '100.64.0.3'), true), '100.64.0.3'); assert.equal(callerOf(q('', '::ffff:127.0.0.1'), false), ''); assert.equal(callerOf(q('127.0.0.1', '10.0.0.1'), true), '127.0.0.1');
});
test('open calls: a cap for an address and for the world, free again once chosen; addresses are remembered through a restart', t => {
  let T = Date.UTC(2027, 0, 1); const dir = temp(t), opt = { dir, secrets: 200, now: () => T, limits: { ipOpen: 2, worldOpen: 3, ipDay: 4 } }; let l = openLedger(opt); const ask = (ip, g = R(8)) => ({ g, ...l.do.call(g, { nonce: R(16) }, ip) }), a = ask('x'); ask('x');
  assert.throws(() => ask('x'), /connection wait/); l.stop(); l = openLedger(opt); assert.throws(() => ask('x'), /connection wait/); ask('y'); assert.throws(() => ask('z'), /stand waiting/); l.do.keep(a.g, { call: a.id, n: a.ns[0] }); const b = ask('x'); l.do.keep(b.g, { call: b.id, n: b.ns[0] }); const c = ask('x'); l.do.keep(c.g, { call: c.id, n: c.ns[0] });
  assert.throws(() => ask('x'), /connection today/); assert.ok(!readFileSync(join(dir, 'near.json'), 'utf8').includes('"x"')); T += 2 * DAY; ask('x'); assert.equal(l.state.openCall.size, 1); assert.ok(replay(l.lines).ok); l.stop();
});
test('first age from one address: five, one of them above Rare, also from fresh guilds and after a restart', t => {
  const dir = temp(t), opt = { dir, secrets: 200 }; let l = openLedger(opt); const claim = (ip, tt = 0) => l.do.claim(R(8), { nonce: R(16), t: tt, hid: 'bor' }, ip);
  claim('x', 3); assert.throws(() => claim('x', 3), /One hero above Rare/); claim('x'); claim('x'); l.stop(); l = openLedger(opt); claim('x'); claim('x'); const n = l.lines.length; assert.throws(() => claim('x'), /At most 5/); assert.equal(l.lines.length, n); claim('y', 3); l.stop();
});
test('a wallet needs a hero, changes a few times a day, and can always be hidden', t => {
  const l = openLedger({ dir: temp(t), secrets: 200, limits: { ipLinks: 4 } }), w = () => { const k = generateKeyPairSync('ed25519'), wallet = bs58.encode(k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32)); return g => l.do.link(g, { wallet, sig: bs58.encode(sign(null, Buffer.from(linkText(l.state.id, g, wallet)), k.privateKey)), last: l.state.walletAt.get(g) ?? 0 }, 'x'); };
  assert.throws(() => w()(R(8)), /holds none/); const { g } = pull(l), h = pull(l).g; for (let i = 0; i < 3; i++) w()(g); assert.throws(() => w()(g), /too often/); assert.equal(l.do.link(g, { wallet: null, last: l.state.walletAt.get(g) }, 'x').wallet, null); w()(h); assert.throws(() => w()(h), /too often/); assert.ok(replay(l.lines).ok); l.stop();
});
test('old snapshots: a few new ones a minute for everybody, kept ones and the newest always', async t => {
  const x = await start(t, { limits: { ...wide, shotMinute: 3 } }); for (let i = 0; i < 5; i++) pull(x.l); for (const at of [1, 2, 3]) assert.equal((await x.get(`/snapshot.json?at=${at}`)).s, 200); assert.equal((await x.get('/snapshot.json?at=4')).s, 429); assert.equal((await x.get('/snapshot.json?at=2')).s, 200); assert.equal((await x.get('/snapshot.json')).s, 200);
});
test('the status says when the record is closed', async t => { const x = await start(t); assert.deepEqual(await x.get('/status'), { s: 200, b: { closed: false, lines: 1 } }); x.l.stop(); assert.deepEqual(await x.get('/status'), { s: 503, b: { closed: true, lines: 1 } }); });
test('drawn pictures: a limit for new ones per address, kept ones free, and the shelf never grows over its cap', async t => {
  process.env.PICS_DIR = temp(t); let n = 0; const make = async () => Buffer.from(`${n++}`), k = R(4); for (let i = 0; i < NEW_A_MINUTE; i++) assert.ok(await once(`${k}-${i}`, make, 'a')); assert.equal(once(`${k}-x`, make, 'a'), null); assert.equal(String(await once(`${k}-3`, make, 'a')), '3'); assert.ok(await once(`${k}-x`, make, 'b')); assert.equal(n, NEW_A_MINUTE + 1);
  const dir = temp(t), size = () => readdirSync(dir).reduce((s, f) => s + readFileSync(join(dir, f)).length, 0); let s = shelf(dir, 1000); for (let i = 0; i < 9; i++) { s.put(`p${i}`, Buffer.alloc(300, i)); s.get('p0'); assert.ok(size() <= 1000); } s.put('big', Buffer.alloc(1001)); assert.equal(size(), 900); assert.equal(s.get('p0')[0], 0); assert.equal(s.get('p1'), null); s = shelf(dir, 1000); assert.equal(s.size, 900); assert.equal(s.get('p8')[0], 8); s = shelf(dir, 500); assert.equal(size(), 300);
});

test('v92: the first four who answer a guild are different people, none of them Bor, and never the page\'s choice', async t => {
  const x = await start(t); for (let i = 0; i < 12; i++) { const p = player(), met = new Set(['bor']); for (let k = 0; k < 4; k++) { const c = await p.post(x, 'call', { nonce: R(16) }), want = c.b.ns.find(n => !met.has(hidOf(c.b.t, n))) ?? c.b.ns[0], r = await p.post(x, 'keep', { call: c.b.id, n: c.b.ns[2] }); assert.equal(r.s, 200); assert.equal(r.b.n, want); met.add(hidOf(c.b.t, r.b.n)); } }
});

test('v114, the Market: a hero sold and bought is one hero in one place, asked twice it moves once', async t => {
  const x = await start(t, { limits: { ...wide, buyWeek: 1, ipBuy: 9, shelf: 4, shelfMost: 5 } }), a = player(), b = player(), c = player(), take = async p => { const q = await p.post(x, 'call', { nonce: R(16) }); return (await p.post(x, 'keep', { call: q.b.id, n: q.b.ns[0] })).b; };
  const h = await take(a), sum = () => { const w = x.l.world(); return [0, 1, 2, 3, 4].every(q => w.asleep[q] + w.held[q] + w.ash[q] === SUPPLY[q]); }, at = { t: h.t, n: h.n };
  assert.equal((await b.post(x, 'sell', at)).s, 409); assert.equal((await b.post(x, 'buy', at)).b.error, 'taken');
  assert.equal((await a.post(x, 'sell', at)).s, 200); const n = x.l.lines.length; assert.equal((await a.post(x, 'sell', at)).s, 200); assert.equal(x.l.lines.length, n);
  assert.deepEqual((await x.get('')).b.shelf.map(q => [q.t, q.n]), [[h.t, h.n]]); assert.deepEqual((await x.get(`/guild/${a.g}`)).b.holds, []); assert.deepEqual((await x.get(`/guild/${a.g}`)).b.sold, [at]);
  assert.equal((await b.post(x, 'buy', at)).b.error, 'first-chest'); await take(b); await take(c);
  const r = await Promise.all([b, c].map(p => p.post(x, 'buy', at))); assert.deepEqual(r.map(q => q.s).sort(), [200, 409]); const won = r[0].s === 200 ? b : c, lost = won === b ? c : b;
  assert.equal((await won.post(x, 'buy', at)).b.how, 'pass'); assert.equal((await lost.post(x, 'buy', at)).b.error, 'taken'); assert.equal((await x.get(`/hero/${h.t}/${h.n}`)).b.guild, won.g); assert.equal((await a.post(x, 'burn', { gone: [[h.t, h.n]] })).b.done.length, 0);
  assert.equal((await won.post(x, 'sell', at)).s, 200); assert.equal((await won.post(x, 'buy', at)).b.error, 'buy-week'); assert.ok(sum()); assert.ok(replay(x.l.lines).ok);
  // a full shelf lets the lowest one sleep again; the Market's own draws follow the same rules as everybody's
  for (let i = 0; i < 8; i++) { const q = await take(a); assert.equal((await a.post(x, 'sell', { t: q.t, n: q.n })).s, 200); } assert.equal(x.l.shelf().length, 5); assert.ok(sum()); assert.ok(x.l.lines.some(l => JSON.parse(l).op === 'rest'));
  assert.ok(replay(x.l.lines).ok); const st = replay(x.l.lines).st; assert.throws(() => { const ev = { i: st.i + 1, at: st.at, op: 'pass', g: b.g, t: 0, n: 1, to: a.g, prev: st.head }; apply(st, ev, sha('x')); });
});
test('v114, a shelf nobody fills: four at the start, then one a day, never two', t => {
  let T = Date.UTC(2027, 0, 1); const l = openLedger({ dir: temp(t), secrets: 300, limits: { ...wide, buyWeek: 9, ipBuy: 9, shelf: 4, shelfMost: 12 }, now: () => T, stock: true }); assert.equal(l.shelf().length, 4); l.stock(); assert.equal(l.shelf().length, 4);
  const g = R(8); pull(l, g); for (const q of l.shelf().slice(0, 3)) l.do.buy(g, q, ''); l.stock(); assert.equal(l.shelf().length, 1); T += DAY; l.stock(); l.stock(); assert.equal(l.shelf().length, 2); assert.ok(replay(l.lines).ok); assert.equal(l.world().guilds, 1); l.stop();
});
