// v59: five places for five Marshals and never a sixth, the barracks, and the rivals of the arena.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src'), kept = new Map(), any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? [][Symbol.iterator] : any(), apply: () => any(), construct: () => any(), set: () => true });
const stub = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
stub('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) });
for (const k of ['document', 'matchMedia', 'Audio', 'Image', 'MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'screen', 'history', 'sessionStorage']) stub(k, any());
stub('window', globalThis); stub('location', { hostname: 'localhost', search: '', hash: '', href: 'http://localhost/', pathname: '/' });
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'requestAnimationFrame', 'scrollTo']) stub(k, () => 0);
const names = { state: '*', five59: '*', duels: '{ rivals, reroll, rivalArm }', ctx: '{ G }' };
stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: Object.entries(names).map(([f, w]) => `export ${w} from './${f}';`).join('\n'), resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }], loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, logLevel: 'error' })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`), { S } = m;
const { G, five, place, dismiss, isMarshal, raiseGuard, guardCheck, guardLevel, guardBack, PLACES } = m;
/** The training is over. */ const done = h => { if (h.drill) h.drill.ends = Date.now() - 1; };
const hero = (id, base, more = {}) => ({ id, cls: 'smith', hid: 'bor', name: id, rarity: 0, base, ...more });
Object.assign(G, { S, heroPower: h => h.base, listed: () => false, save() {}, bl: () => 10, seeded: () => Math.random });
const reset = n => { S.bld = { keep: 10 }; S.heroes = Array.from({ length: n }, (_, i) => hero(`h${i}`, 10 + i)); delete S.five; delete S.off5; };
const ids = () => five().map(h => h.id);

test('the strongest five fill the squad, and nothing makes it six', () => {
  reset(9); assert.deepEqual(ids(), ['h8', 'h7', 'h6', 'h5', 'h4']);
  assert.equal(place('h0', 5), false); assert.equal(place('h0', -1), false);
  for (let i = 0; i < 400; i++) { const r = Math.random(), id = `h${Math.floor(Math.random() * 9)}`; if (r < .7) place(id, Math.floor(Math.random() * 7) - 1); else dismiss(id); const l = ids(); assert.ok(l.length >= 1 && l.length <= PLACES); assert.equal(new Set(l).size, l.length); }
  S.five = [...S.heroes.map(h => h.id), 'h0', 'ghost']; assert.equal(five().length, PLACES); assert.equal(new Set(ids()).size, PLACES);
  S.five = 'junk'; S.off5 = 7; assert.equal(five().length, PLACES);
});
test('the Keep opens the places at 1, 1, 3, 5 and 7; each hero from before v57 has a place besides', () => {
  reset(9); for (const [k, n] of [[1, 2], [2, 2], [3, 3], [5, 4], [7, 5], [10, 5]]) { S.bld.keep = k; delete S.five; delete S.off5; assert.equal(five().length, n); }
  S.bld.keep = 1; S.heroes[0].old57 = true; assert.equal(five().length, 3); for (const h of S.heroes) h.old57 = true; assert.equal(five().length, 5);
});
test('a newcomer takes over a place, two Marshals change places, and one sent off stays off', () => {
  reset(7); const l = ids(); assert.equal(place('h0', 0), true); assert.equal(ids()[0], 'h0'); assert.equal(isMarshal(l[0]), false);
  assert.equal(place('h0', 2), true); assert.equal(ids()[2], 'h0'); assert.equal(ids()[0], l[2]);
  reset(5); assert.equal(dismiss('h4'), true); assert.deepEqual(ids(), ['h3', 'h2', 'h1', 'h0']); assert.equal(place('h4', 4), true); assert.equal(ids()[4], 'h4');
  reset(1); assert.equal(dismiss('h0'), false); assert.equal(five().length, 1);
});
test('hired and listed heroes never stand in the squad, and one who is gone leaves the place', () => {
  reset(3); S.heroes[2].hire = { until: Date.now() + 1e6 }; assert.deepEqual(ids(), ['h1', 'h0']); assert.equal(place('h2', 1), false);
  S.heroes = S.heroes.filter(h => h.id !== 'h1'); assert.deepEqual(ids(), ['h0']);
});
test('a barracks takes gold, dust and ore of that rarity or better, and stops at twenty in the first season, ten more a season later, and at the level of the Hall before that', () => {
  reset(1); const h = S.heroes[0]; S.gold = 40; S.dust = 28; S.mats = {}; assert.equal(raiseGuard(h), true); assert.equal(guardLevel(h), 0); assert.equal(guardCheck(h).why, 'busy'); done(h); assert.equal(guardLevel(h), 1); assert.equal(S.gold, 0); assert.equal(raiseGuard(h), false);
  S.gold = 1e6; S.dust = 1e6; const [r, n] = guardCheck(h).cost.ore; assert.equal(guardCheck(h).why, 'ore'); S.mats = { [`iron:${r}`]: n - 1, 'iron:3': 1 }; assert.equal(raiseGuard(h), true); assert.deepEqual(S.mats, {}); const half = guardBack(h); assert.equal(half.gold, 100); done(h); assert.deepEqual(guardBack(h), half);
  S.mats = { 'iron:3': 1e5 }; for (let i = 0; i < 25; i++) { raiseGuard(h); done(h); } assert.equal(guardLevel(h), 20); assert.equal(guardCheck(h).why, 'max'); const no = S.flags.born109; S.flags.born109 = no - 1; assert.equal(guardCheck(h).why, ''); S.flags.born109 = no; assert.equal(guardLevel({ guard: 'x' }), 0); assert.equal(guardLevel({ guard: 99 }), 60); const bl = G.bl; G.bl = () => 9; h.guard = 9; delete h.drill; assert.equal(guardCheck(h).why, 'hall'); G.bl = bl;
});
test('a rival may lead a hero of the same name as yours, with another weapon, and nobody stands there twice', () => {
  const us = ['bor', 'pylyp', 'tor', 'olena', 'nyx'].map(hid => ({ hid, power: 50, guard: 1, mark: 0 })), mine = new Set(us.map(e => e.hid)); let met = 0;
  for (let i = 0; i < 60; i++) { G.S.duel = { renown: 5000, best: 5000, wins: 0, losses: 0, streak: 0, day: '', today: 0 }; m.reroll(); const a = m.rivals(us); assert.deepEqual(m.rivals(us), a);
    for (const s of a) { assert.equal(new Set(s.list.map(r => r.hid)).size, 5); for (const r of s.list) { assert.ok(r.def.id === r.hid && r.sp); if (mine.has(r.hid)) met++; const arm = m.rivalArm(r); assert.ok(arm); assert.notEqual(m.rivalArm(r, [arm]), arm); } } }
  assert.ok(met > 0);
});
