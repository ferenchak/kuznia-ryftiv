// v71: the players' progress on the server: saves.mjs and shared/worth.mjs. Run: node --test tests/saves71.test.mjs
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { openSaves } from '../saves.mjs';
import * as W from '../shared/worth.mjs';

const src = f => readFileSync(join(import.meta.dirname, '../src', f), 'utf8'), DAY = 864e5;
const game = (o = {}) => ({ v: 3, gold: 100, dust: 50, heroes: [{ id: 'a', hid: 'bor', cls: 'smith', name: 'Bor', rarity: 0, base: 10, lvl: 3 }], items: [], bld: { keep: 2 }, hold: { depth: 4 }, ...o });
const hexId = n => n.toString(16).padStart(32, '0'), BOX = 'A'.repeat(60);

async function server(t, opt = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'rf-s-')), clock = { t: Date.UTC(2026, 11, 26, 9) }, make = () => openSaves({ dir, record: () => 'rec', now: () => clock.t, strict: false, ...opt, ip: () => opt.ip ?? '' }); let one = make();
  const s = createServer(async (q, a) => { if (!(await one.handle(q, a))) a.writeHead(404).end(); }); await new Promise(ok => s.listen(0, '127.0.0.1', ok)); t.after(() => { s.close(); rmSync(dir, { recursive: true, force: true }); });
  const url = `http://127.0.0.1:${s.address().port}/api/save/`, open = async id => { const r = await fetch(`${url}open`, { method: 'POST', body: JSON.stringify({ id }) }); return { s: r.status, b: await r.json() }; };
  const base = () => { const k = generateKeyPairSync('ec', { namedCurve: 'P-256' }), pk = k.publicKey.export({ type: 'spki', format: 'der' }).subarray(-65), g = createHash('sha256').update(pk).digest('hex').slice(0, 16);
    const ask = async (op, b = {}, rec = 'rec') => { const raw = JSON.stringify(b), sig = sign('sha256', Buffer.from(`riftforge|${rec}|/api/save/${op}|${raw}`), { key: k.privateKey, dsaEncoding: 'ieee-p1363' }); const r = await fetch(url + op, { method: 'POST', body: raw, headers: { 'x-rf-key': pk.toString('base64url'), 'x-rf-sig': sig.toString('base64url') } }); return { s: r.status, b: await r.json() }; };
    return { g, ask, put: (rev, dev, save, more) => ask('put', { rev, dev, save: JSON.stringify(save), ...more }) }; };
  return { dir, clock, url, open, base, again: () => { one = make(); return one; }, get one() { return one; } };
}

test('a copy is kept, survives a restart, and the key never stays with it', async t => {
  const S = await server(t), a = S.base(); assert.deepEqual((await a.ask('meta')).b.rev, 0); assert.equal((await a.ask('get')).s, 404);
  const p = await a.put(0, 'aaaaaaaa', game({ seal: { x: 'x', y: 'y', d: 'SECRET' } })); assert.equal(p.s, 200); assert.equal(p.b.rev, 1); assert.deepEqual(p.b.brief, { heroes: 1, best: 14, gold: 100, keep: 2, floor: 4 });
  S.again(); const g = await a.ask('get'); assert.equal(g.b.rev, 1); assert.equal(JSON.parse(g.b.save).gold, 100); assert.ok(!g.b.save.includes('SECRET')); assert.equal(S.one.stats().bases, 1);
  const z = await a.ask('put', { rev: 1, dev: 'aaaaaaaa', gz: gzipSync(JSON.stringify(game({ gold: 7 }))).toString('base64') }); assert.equal(z.b.rev, 2); assert.equal(JSON.parse((await a.ask('get')).b.save).gold, 7);
});
test('only the base itself is heard, and only a whole save is taken', async t => {
  const S = await server(t), a = S.base(), b = S.base(); await a.put(0, 'aaaaaaaa', game()); assert.equal((await a.ask('get', {}, 'other')).s, 401); assert.equal((await fetch(`${S.url}get`, { method: 'POST', body: '{}' })).status, 401); assert.equal((await b.ask('get')).s, 404); assert.equal((await fetch(`${S.url}get`)).status, 405);
  for (const bad of [null, [], { v: 2 }, game({ heroes: [] }), game({ gold: 'x' }), game({ items: 0 })]) assert.equal((await b.put(0, 'aaaaaaaa', bad)).s, 400);
  assert.equal((await b.ask('put', { rev: 0, dev: 'zz', save: '{}' })).s, 400); assert.equal((await b.ask('put', { rev: 0, dev: 'aaaaaaaa', gz: gzipSync('x'.repeat(3e6)).toString('base64') })).s, 400); assert.equal((await b.ask('constructor')).s, 404); assert.equal((await b.ask('put', { rev: 0, dev: 'aaaaaaaa', save: 'x'.repeat(5e5) })).s, 413);
});
test('two devices: the later one is told, a lost answer is not a quarrel, a choice puts the other copy away', async t => {
  const S = await server(t), a = S.base(); await a.put(0, 'aaaaaaaa', game()); await a.put(1, 'bbbbbbbb', game({ gold: 200 })); const no = await a.put(1, 'aaaaaaaa', game({ gold: 300 })); assert.equal(no.s, 409); assert.equal(no.b.error, 'newer'); assert.equal(no.b.rev, 2); assert.equal(no.b.brief.gold, 200);
  assert.equal((await a.put(1, 'bbbbbbbb', game({ gold: 210 }))).b.rev, 3); assert.equal((await a.put(0, 'cccccccc', game({ gold: 210 }))).b.same, true);
  assert.equal((await a.put(3, 'aaaaaaaa', game({ gold: 300 }), { over: true })).b.rev, 4); const d = join(S.dir, 'saves/bases', a.g.slice(0, 2)); assert.deepEqual(readdirSync(d).sort(), [`${a.g}.gz`, `${a.g}.old`]);
});
test('the locked key is handed out by its number only, one of a kind, and goes with the base', async t => {
  const S = await server(t), a = S.base(), b = S.base(); assert.equal((await a.ask('box', { kind: 'code', id: hexId(1), box: BOX })).s, 404); await a.put(0, 'aaaaaaaa', game()); await b.put(0, 'aaaaaaaa', game());
  assert.deepEqual((await a.ask('box', { kind: 'code', id: hexId(1), box: BOX })).b.boxes, { code: hexId(1) }); assert.equal((await S.open(hexId(1))).b.box, BOX); assert.equal((await S.open(hexId(2))).s, 404); assert.equal((await S.open('../../x')).s, 404);
  await a.ask('box', { kind: 'code', id: hexId(3), box: BOX }); assert.equal((await S.open(hexId(1))).s, 404); assert.equal((await S.open(hexId(3))).s, 200); await a.ask('box', { kind: 'wallet', id: hexId(4), box: BOX }); assert.equal((await b.ask('box', { kind: 'wallet', id: hexId(4), box: BOX })).b.error, 'taken');
  await a.put(1, 'aaaaaaaa', game({ gold: 5 })); assert.deepEqual((await a.ask('meta')).b.boxes, { code: hexId(3), wallet: hexId(4) }); assert.equal((await a.ask('wipe')).b.rev, 0); assert.equal((await S.open(hexId(3))).s, 404); assert.equal((await S.open(hexId(4))).s, 404); assert.equal((await a.ask('get')).s, 404); assert.equal((await a.ask('meta')).b.gone, true); S.again(); assert.equal(S.one.stats().bases, 2);
  assert.equal((await a.put(0, 'bbbbbbbb', game())).b.error, 'gone'); assert.equal((await a.put(0, 'bbbbbbbb', game(), { back: true })).b.rev, 1); // another device does not bring it back by itself
});
test('codes can not be tried without end, and new bases neither', async t => {
  const S = await server(t, { ip: '1.2.3.4', limits: { boxMinute: 3, newDay: 2 } }); for (let i = 0; i < 3; i++) assert.equal((await S.open(hexId(i))).s, 404); assert.equal((await S.open(hexId(9))).s, 429);
  S.clock.t += 6e4; for (let i = 0; i < 2; i++) assert.equal((await S.base().put(0, 'aaaaaaaa', game())).s, 200); assert.equal((await S.base().put(0, 'aaaaaaaa', game())).s, 429);
});
test('a full disk closes the door to new things and loses nothing', async t => { const S = await server(t, { limits: { bytes: 300 } }), a = S.base(); await a.put(0, 'aaaaaaaa', game()); const no = await a.put(1, 'aaaaaaaa', game({ gold: 9 })); assert.equal(no.s, 507); assert.equal(JSON.parse((await a.ask('get')).b.save).gold, 100); });

test('growth: the keenest player is always believed, a million out of nowhere is not, and time heals', async t => {
  const S = await server(t), a = S.base(); let gold = 1000, rev = 0; const put = async g => { const r = await a.put(rev, 'aaaaaaaa', game({ gold: g, heroes: [{ id: 'a', hid: 'bor', cls: 'smith', name: 'Bor', rarity: 0, base: 10, lvl: g > 2e6 ? 33 : 3 }] })); rev = r.b.rev; return S.one.read(a.g); };
  await put(gold); for (let d = 0; d < 30; d++) { S.clock.t += DAY; gold += 27000; assert.ok((await put(gold)).ok, `day ${d}`); }
  const bad = await put(gold + 3e6); assert.equal(bad.ok, false); assert.equal(bad.pow.bor, 14); assert.equal(JSON.parse(bad.save).gold, gold + 3e6); // kept as it is, not believed
  assert.deepEqual(S.one.hold(a.g, [{ hid: 'bor', power: 900 }, { power: 900 }, { hid: 'lira', power: 50 }]).map(e => e.power), [18, 18, 5]); S.clock.t += DAY; assert.equal((await put(gold + 20000)).ok, true);
  assert.equal(S.one.hold('ffffffffffffffff', [{ hid: 'bor', power: 900 }])[0].power, 400); assert.equal(S.one.hold(a.g, 'x'), 'x');
});
test('an old base brought back from a text is believed after two weeks of honest play', () => { let r = W.judge(null, 0, { gold: 500, dust: 0 }), g = 15e6, first = 0; for (let d = 1; d < 40; d++) { r = W.judge(r.seen, d * DAY, { gold: g += 20000, dust: 0 }); if (r.ok && !first) first = d; } assert.equal(first, 15); assert.ok(r.ok);
  r = W.judge(null, 0, { gold: 500, dust: 0 }); g = 500; for (let d = 1; d < 40; d++) { r = W.judge(r.seen, d * DAY, { gold: g += 5e6, dust: 0 }); if (d > 1) assert.equal(r.ok, false); } });
test('new bases can not crowd out those already here', async t => { const S = await server(t, { limits: { roomNew: 300, first: 3000 } }), a = S.base(); assert.equal((await S.base().put(0, 'aaaaaaaa', game({ x: Array.from({ length: 4000 }, () => Math.random()) }))).s, 507); await a.put(0, 'aaaaaaaa', game()); assert.equal((await S.base().put(0, 'aaaaaaaa', game())).s, 507); assert.equal((await a.put(1, 'aaaaaaaa', game({ gold: 9 }))).s, 200); });
test('a server that starts from nothing does not take a grown base', async t => { const S = await server(t, { strict: true }), a = S.base(); await a.put(0, 'aaaaaaaa', game({ gold: 5e6 })); const x = S.one.read(a.g); assert.equal(x.ok, false); assert.deepEqual(x.pow, {}); });
test('a numbered hero of somebody else brings no power', async t => { const S = await server(t, { holds: (g, r, n) => n === 5 }), a = S.base(); await a.put(0, 'aaaaaaaa', game({ heroes: [{ id: 'a', hid: 'bor', cls: 'smith', name: 'B', rarity: 0, base: 10, born: { t: 0, n: 5 } }, { id: 'b', hid: 'lira', cls: 'hacker', name: 'L', rarity: 4, base: 40, born: { t: 4, n: 1 } }] })); assert.deepEqual(S.one.read(a.g).pow, { bor: 10 }); });

test('the numbers are those of the page', () => {
  const arr = (f, re) => { const m = re.exec(src(f)); assert.ok(m, `${f}: ${re}`); return m[1].split(',').map(Number); };
  assert.deepEqual(W.TIER_POW, arr('skills.ts', /TIER_POW = \[([^\]]+)\]/)); assert.deepEqual(W.GROW, arr('main.ts', /const GROW = \[([^\]]+)\]/)); assert.deepEqual(W.RELIC_POW, arr('relics.ts', /const POWER = \[([^\]]+)\]/));
  assert.deepEqual(W.FIRE_AT, arr('flames.ts', /AT = \[([^\]]+)\]/)); assert.deepEqual(W.FIRE_OLD, arr('flames.ts', /O = \[([^\]]+)\]/)); const lit = flags => W.powersOf({ flags, heroes: [{ rarity: 0, fire: 6 }] })[0].power; assert.equal(lit({ fire83: true }) - lit({}), 32); assert.deepEqual(W.FLAME_POW, [...src('flames.ts').matchAll(/name: '\w+', pow: (\d+)/g)].map(m => +m[1]));
  const sets = [...src('relics.ts').matchAll(/^ {2}\[.*?\{ k: '(\w+)', v: (\d+) \}/gm)]; assert.equal(sets.length, 20); assert.deepEqual(W.SET_POW, Object.fromEntries(sets.map((m, i) => [i, m]).filter(([, m]) => m[1] === 'power').map(([i, m]) => [i, +m[2]])));
  const keep = /KEEP_GOLD: Record<number, number> = \{([^}]+)\}/.exec(src('data.ts'))[1]; assert.deepEqual(W.KEEP_GOLD, Object.fromEntries(keep.split(',').map(x => x.split(':').map(Number))));
  assert.match(src('data.ts'), /KEEP_GOLD\[l\] \?\? 100 \* l \* l : 40 \* l \* l/); assert.match(src('data.ts'), /\(id === 'keep' \? \(l > 5 \? 60 : 20\) : 10\) \* l/); assert.match(src('upgrades.ts'), /gold: 30 \* next \* next, dust: 5 \* next/); assert.match(src('upgrades.ts'), /gold: 100 \* next \* next, dust: 40 \* next \* next/); assert.match(src('five59.ts'), /gold: 40 \* Math\.min\(next, 15\) \*\* 2, dust: 20 \* next \+ 8 \* next \* next/); assert.equal(W.worthOf({ heroes: [{ guard: 16 }] }).gold - W.worthOf({ heroes: [{ guard: 15 }] }).gold, 9000); assert.match(src('five59.ts'), /Math\.min\(60, GUARD_MAX/); assert.match(src('econ55.ts'), /Math\.round\(50 \* 1\.1 \*\* n\) \* 100/);
});
test('broken saves are counted without falling over', () => { for (const s of [null, {}, [], { heroes: 'x', items: 3, relics: [], bld: 5 }, { heroes: [null, 5, { hid: 3, gear: 'x', up: 7, fire: 'z' }], gold: NaN, ember: 1e9, talents: { a: 1e9 } }, JSON.parse('{"__proto__":{"gold":5},"heroes":[{"hid":"__proto__","base":1e9}]}')]) { const w = W.worthOf(s); assert.ok(Number.isFinite(w.gold) && Number.isFinite(w.dust)); W.briefOf(s); W.bestPowers(s); } });
test('v100: keys, Minisol and Laurels grow no faster than time allows, and a copy from before counts from now', () => {
  const save = { gold: 0, dust: 0, heroes: [{ crown: 1 }], items: [{ heat: 2 }], bkeys: 1, called: 3, hchest: 1, shards: { n: 4 }, glass: 10, laurels: 7 }, w = W.worthOf(save); assert.equal(w.keys, 54); assert.equal(w.glass, 10 + 300 + 110); assert.equal(w.laurels, 7); assert.equal(w.gold, 1200);
  let r = W.judge({ t: 0, worth: { gold: 0, dust: 0 }, left: { gold: 1e6, dust: 1e5 } }, DAY, w); assert.ok(r.ok); assert.equal(r.seen.worth.keys, 54);
  assert.ok(W.judge(r.seen, 8 * DAY, { ...w, keys: w.keys + 20 }).ok); assert.equal(W.judge(r.seen, 2 * DAY, { ...w, keys: w.keys + 500 }).ok, false); assert.equal(W.judge(r.seen, 2 * DAY, { ...w, glass: 1e6 }).ok, false);
});
test('v100: a first day with gifts and four bought chests is honest, a hundred keys at once are not', () => {
  const at = keys => ({ gold: 0, dust: 0, keys }); let r = W.judge(null, 0, at(0)); r = W.judge(r.seen, 36e5, at(110)); assert.ok(r.ok);
  assert.equal(W.judge(r.seen, 2 * 36e5, at(1110)).ok, false);
});
