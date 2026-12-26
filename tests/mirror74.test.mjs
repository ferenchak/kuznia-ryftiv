// v74: heroes' copies on Solana devnet: mirror.mjs and shared/mirror.mjs. The chain is played by a table here. Run: node --test tests/mirror74.test.mjs
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import * as web3 from '@solana/web3.js';
import bs58 from 'bs58';
import { devnetRpc, openMirror } from '../mirror.mjs';
import * as M from '../shared/mirror.mjs';

const sig64 = () => bs58.encode(randomBytes(64)), addr = () => bs58.encode(randomBytes(32)), W = { name: 'Kael Rare 12', symbol: 'RIFT', uri: '' };
const token = (words, over = {}, ext = [], at = 'M') => ({ owner: M.PROGRAM, data: { parsed: { type: 'mint', info: { supply: '1', decimals: 0, mintAuthority: null, freezeAuthority: null, extensions: [{ extension: 'nonTransferable' }, { extension: 'metadataPointer', state: { authority: null, metadataAddress: at } }, { extension: 'tokenMetadata', state: { updateAuthority: null, additionalMetadata: [], ...words } }, ...ext], ...over } } } });
const lying = (amount = '1') => ({ data: { parsed: { info: { tokenAmount: { amount } } } } });

async function server(t, opt = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'rf-m-')), heroes = new Map(), chain = new Map(), clock = { t: Date.UTC(2026, 11, 26) }, net = { down: false, asked: 0 };
  const rpc = async (m, [a, b]) => { net.asked++; if (net.down) throw new Error('down https://secret.example/token'); if (net.wait) await net.wait; if (m === 'getTransaction') return [...chain.values()].find(x => x.sig === a)?.tx ?? null; if (m === 'getTokenAccountsByOwner' && !chain.has(b.mint)) throw new Error('could not find mint'); return m === 'getAccountInfo' ? { value: chain.get(a)?.mint ?? null } : { value: chain.get(b.mint)?.wallet === a ? [{ account: lying() }] : [] }; };
  const make = () => openMirror({ dir, record: () => 'devnet-1', place: (t, n) => heroes.get(`${t}-${n}`) ?? { state: 'asleep', guild: null }, who: () => 'Kael', rpc, now: () => clock.t, ip: () => opt.ip ?? '', limits: opt.limits }); let one = make();
  const s = createServer(async (q, a) => { if (!(await one.handle(q, a))) a.writeHead(404).end('no'); }); await new Promise(ok => s.listen(0, '127.0.0.1', ok)); t.after(() => { s.close(); rmSync(dir, { recursive: true, force: true }); });
  const site = `http://127.0.0.1:${s.address().port}`, get = async p => { const r = await fetch(site + p); return { s: r.status, b: await r.json() }; };
  const base = () => { const k = generateKeyPairSync('ec', { namedCurve: 'P-256' }), pk = k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-65), g = createHash('sha256').update(pk).digest('hex').slice(0, 16);
    return { g, set: async (b, rec = 'devnet-1') => { const raw = JSON.stringify(b), sig = sign('sha256', Buffer.from(`riftforge|${rec}|/api/mirror/set|${raw}`), { key: k.privateKey, dsaEncoding: 'ieee-p1363' }); const r = await fetch(`${site}/api/mirror/set`, { method: 'POST', body: raw, headers: { 'x-rf-key': pk.toString('base64url'), 'x-rf-sig': sig.toString('base64url') } }); return { s: r.status, b: await r.json() }; } }; };
  const words = { ...W, uri: `${site}/chain/devnet-1/rare-12.json` }, put = (over, ext) => { const mint = addr(), wallet = addr(), sig = sig64(); chain.set(mint, { mint: token(words, over, ext, mint), wallet, sig, tx: { meta: { err: null }, transaction: { message: { accountKeys: [{ pubkey: wallet, signer: true }, { pubkey: mint, signer: true }] } } } }); return { t: 2, n: 12, mint, wallet, sig }; };
  return { dir, heroes, chain, clock, net, site, get, base, words, put, again: () => { one = make(); } };
}

test('numbers, names and the size of the words', () => {
  assert.deepEqual(M.seatOf('rare-12'), [2, 12]); for (const x of ['rare-0', 'rare-012', 'legendary-31', 'x-1', 'rare-12x', '', null]) assert.equal(M.seatOf(x), null, String(x));
  assert.equal(M.nameOf(2, 12, 'Kael'), 'Kael Rare 12'); for (const t of [0, 1, 2, 3, 4]) { const s = M.nameOf(t, 30, 'A very long name of somebody from the far north'); assert.ok(s.length <= 32 && s.endsWith(' 30'), s); }
});
test('the instructions: one token, nobody can make more, send it or change its words', () => {
  const owner = web3.Keypair.generate().publicKey, mint = web3.Keypair.generate().publicKey, words = { ...W, uri: 'https://game-production-fbe48374.up.railway.app/chain/devnet-0123456789/legendary-30.json' };
  const ix = M.copyInstructions(web3, { owner, mint, words, rent: 4e6 }), first = ix.map(x => x.data[0]);
  assert.deepEqual(first.slice(1, 4), [32, 39, 20]); assert.deepEqual([...ix[7].data], [7, 1, 0, 0, 0, 0, 0, 0, 0]); assert.deepEqual([...ix[8].data], [6, 0, 0]); assert.equal(ix[3].data.length, 35);
  // the first eight bytes are the name of the call, as the interface defines them
  const call = s => [...createHash('sha256').update(`spl_token_metadata_interface:${s}`).digest().subarray(0, 8)];
  assert.deepEqual([...ix[4].data.subarray(0, 8)], call('initialize_account')); assert.deepEqual([...ix[5].data], [...call('update_the_authority'), ...Array(32).fill(0)]);
  const signers = new Set(ix.flatMap(x => x.keys.filter(k => k.isSigner).map(k => k.pubkey.toBase58()))); assert.deepEqual([...signers].sort(), [owner, mint].map(k => k.toBase58()).sort());
  const tx = new web3.Transaction({ feePayer: owner, blockhash: addr(), lastValidBlockHeight: 1 }).add(...ix); assert.ok(tx.serialize({ verifySignatures: false, requireAllSignatures: false }).length < 1000);
});
test('a token that is not ours is told apart', () => {
  const ok = token(W), bad = (o, e, h = lying()) => M.wrongCopy(token(W, o, e), h, W, 'M'); assert.equal(M.wrongCopy(ok, lying(), W, 'M'), '');
  assert.ok(bad({ supply: '2' })); assert.ok(bad({ mintAuthority: 'x' })); assert.ok(bad({ freezeAuthority: 'x' })); assert.ok(bad({ decimals: 1 })); assert.ok(bad({}, [{ extension: 'permanentDelegate' }])); assert.ok(bad({ extensions: [] })); assert.ok(bad({}, [], lying('0'))); assert.ok(bad({}, [], null));
  assert.ok(M.wrongCopy(token(W, {}, [], 'other'), lying(), W, 'M'));
  assert.ok(M.wrongCopy(token({ ...W, name: 'Buy here Rare 12' }), lying(), W, 'M')); assert.ok(M.wrongCopy(token({ ...W, updateAuthority: 'x' }), lying(), W, 'M')); assert.ok(M.wrongCopy({ ...ok, owner: 'x' }, lying(), W, 'M')); assert.ok(M.wrongCopy(null, null, W, 'M'));
});
test('the copy counts for the base that holds the hero, survives a restart, and ends with the hero', async t => {
  const S = await server(t), a = S.base(), b = S.base(), x = S.put(); let p = await S.get('/api/mirror/rare-12'); assert.deepEqual(p.b, { ...S.words, copy: null });
  assert.equal((await a.set(x)).b.error, 'not-yours'); assert.equal(S.net.asked, 0); S.heroes.set('2-12', { state: 'held', guild: a.g });
  assert.equal((await b.set(x)).b.error, 'not-yours'); assert.equal((await a.set(x, 'other')).s, 401);
  const r = await a.set(x); assert.equal(r.s, 200); assert.equal(r.b.copy.mint, x.mint); assert.equal((await a.set(x)).b.copy.mint, x.mint); assert.equal(readFileSync(join(S.dir, 'mirror.jsonl'), 'utf8').trim().split('\n').length, 1);
  appendFileSync(join(S.dir, 'mirror.jsonl'), '{"torn'); S.again(); assert.equal((await S.get('/api/mirror/rare-12')).b.copy.wallet, x.wallet);
  const y = S.put(); assert.equal((await a.set(y)).b.copy.mint, y.mint); S.again(); assert.equal((await S.get('/api/mirror/rare-12')).b.copy.mint, y.mint); assert.equal((await a.set(x)).b.error, 'taken');
  const c = await S.get('/chain/devnet-1/rare-12.json'); assert.equal(c.b.name, 'Kael Rare 12'); assert.equal(c.b.copy.mint, y.mint); assert.ok(!JSON.stringify(c.b).includes(y.wallet) && !JSON.stringify(c.b).includes(a.g));
  S.heroes.set('2-12', { state: 'ash', guild: a.g }); const d = await S.get('/chain/devnet-1/rare-12.json'); assert.equal(d.b.copy, null); assert.equal(d.b.attributes[2].value, 'Burned'); assert.equal((await S.get('/chain/devnet-2/rare-12.json')).s, 404); assert.equal((await S.get('/chain/devnet-1/rare-99999.json')).s, 404);
});
test('refusals: a token not there yet, a wrong one, a silent chain, damaged questions, a hero lost meanwhile', async t => {
  const S = await server(t), a = S.base(); S.heroes.set('2-12', { state: 'held', guild: a.g }); const e = async b => (await a.set(b)).b.error;
  assert.equal(await e({ t: 2, n: 12, mint: addr(), wallet: addr(), sig: sig64() }), 'not-there'); assert.equal(await e(S.put({ mintAuthority: addr() })), 'wrong'); assert.equal(await e({ ...S.put(), wallet: addr() }), 'wrong');
  for (const b of [{ t: 2, n: 0, mint: addr(), wallet: addr(), sig: sig64() }, { t: 9, n: 1, mint: addr(), wallet: addr(), sig: sig64() }, { t: 2, n: 12, mint: 'x', wallet: addr(), sig: sig64() }, { t: 2, n: 12, mint: addr(), sig: sig64() }, { ...S.put(), sig: 'x' }]) assert.equal(await e(b), 'bad');
  S.net.down = true; const r = await a.set(S.put()); assert.equal(r.b.error, 'chain'); assert.ok(!r.b.text.includes('secret')); S.net.down = false;
  const st = S.put(); S.chain.get(st.mint).tx.transaction.message.accountKeys[0].signer = false; assert.equal(await e(st), 'wrong'); // put into a stranger's wallet
  const q = S.put(), w = S.chain.get(q.mint).wallet; S.chain.get(q.mint).wallet = ''; assert.equal(await e(q), 'not-there'); S.chain.get(q.mint).wallet = w; const both = await Promise.all([a.set(q), a.set(q)]); assert.deepEqual(both.map(x => x.s), [200, 200]); S.net.asked = 0;
  const old = S.put(); S.chain.get(old.mint).tx = null; assert.equal(await e(old), 'old'); S.net.asked = 0;
  let go; S.net.wait = new Promise(ok => { go = ok; }); const late = a.set(S.put()); while (S.net.asked < 1) await new Promise(ok => setTimeout(ok, 5)); S.heroes.set('2-12', { state: 'ash', guild: a.g }); go(); assert.equal((await late).b.error, 'not-yours');
});
test('limits: an address and a base', async t => {
  const S = await server(t, { ip: '9.9.9.9', limits: { setTen: 3, baseDay: 2 } }), a = S.base(); S.heroes.set('2-12', { state: 'held', guild: a.g });
  await a.set(S.put()); await a.set(S.put()); assert.equal((await a.set(S.put())).b.error, 'slow'); S.clock.t += 6e5; assert.match((await a.set(S.put())).b.text, /base today/); S.clock.t += 864e5; assert.equal((await a.set(S.put())).s, 200);
});
test('another chain is never asked, and the second address steps in', async () => {
  const seen = [], net = gen => async (u, o) => { const { method } = JSON.parse(o.body); seen.push([u, method]); return { ok: gen[u] !== 'down', status: 500, json: async () => ({ result: method === 'getGenesisHash' ? gen[u] : 'fine' }) }; };
  assert.equal(await devnetRpc(['a', 'b'], net({ a: 'mainnet', b: M.DEVNET }))('getAccountInfo', []), 'fine'); assert.ok(!seen.some(([u, m]) => u === 'a' && m !== 'getGenesisHash')); assert.equal(await devnetRpc(['a', 'b'], net({ a: 'down', b: M.DEVNET }))('x', []), 'fine');
  await assert.rejects(devnetRpc(['a'], net({ a: 'mainnet' }))('x', []));
});
