// v67: the Centre's season: weeks, limits, the three parts, and a share that is paid once.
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
const names = { state: '{ S, localDay }', econ: '{ setCtx }', ctx: '{ G }', centre67: '*', season: '{ season, closeWeek, weekOf, onStar }' };
stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: Object.entries(names).map(([f, w]) => `export ${w} from './${f}';`).join('\n'), resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }], loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, logLevel: 'error' })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`), { S } = m;

const RealDate = Date; let now = RealDate.parse('2026-12-23T10:00:00Z');
const at = d => { now = RealDate.parse(`${d}T10:00:00Z`); };
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
m.setCtx({ S: () => S, dayKey: () => m.localDay(now), save() {}, holdState: () => ({ depth: 9 }), bl: () => 10 }); Object.assign(m.G, { S, toast() {}, save() {} });
const fresh = d => { at(d); delete S.centre67; delete S.halls73; delete S.season; S.laurels = 0; S.dust = 0; S.glass = 0; m.onStar(() => null, () => true, () => null); };
const plus = (d, n) => new RealDate(RealDate.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// first of all: the save is looked over once, as the game starts
test('a broken save does not break the page', () => { fresh('2026-12-23'); S.centre67 = { week: '2026-12-21', n: 1, own: NaN, guild: 'x', due: [null, { n: 1 }] }; const k = m.centreNow(); assert.ok(Number.isFinite(k.parts.guild)); });
test('a season has thirteen weeks, and the last one counts twice', () => {
  assert.equal(m.seasonNo('2026-12-21'), 1); assert.equal(m.weekIn('2026-12-21'), 1); assert.equal(m.weekIn('2027-03-15'), 13); assert.equal(m.seasonNo('2027-03-15'), 1); assert.equal(m.seasonNo('2027-03-22'), 2); assert.equal(m.weekIn('2027-03-22'), 1);
  assert.equal(m.weight(13), 2); assert.equal(m.weight(12), 1); assert.equal(m.shareDay(1).toISOString().slice(0, 10), '2027-03-22');
});
test('runs have a limit for a day, the last week doubles, a new day opens it again', () => {
  fresh('2026-12-23'); assert.equal(m.riftInf(100), 100); assert.equal(m.riftInf(100), 50); assert.equal(m.riftInf(100), 0); m.cupInf(2); assert.equal(S.centre67.own, 210);
  at('2026-12-24'); assert.equal(m.riftInf(500), 150); assert.equal(S.centre67.own, 360); at('2026-12-23'); assert.equal(m.riftInf(500), 0, 'a clock set back');
  fresh('2027-03-16'); assert.equal(m.riftInf(100), 200); assert.equal(m.centreNow().today, 100);
});
test('no guild counts for more than a fifth, nobody alone for more than twice the usual', () => {
  const p = m.partsOf(9e9, [1, 1], 9e9, 14, true); assert.ok(Math.abs(p.guild - .9) < 1e-9); assert.ok(Math.abs(p.own - .6) < 1e-9); assert.equal(p.even, .2);
  const e = m.partsOf(100, Array(8).fill(100), m.USUAL * 14, 14, true); assert.ok(Math.abs(m.sumOf(e) - 1) < 1e-9, 'an ordinary commander of an ordinary guild gets one even part'); assert.equal(m.partsOf(0, [1], 0, 1, false).guild, 0);
});
test('eight other guilds, each once, and their influence only grows', () => {
  for (const no of [1, 2, 7]) { const r = m.rivals67(no); assert.equal(new Set(r.map(x => x.name)).size, 8); for (const x of r) { let was = -1; for (let w = 1; w <= 13; w++) for (const f of [0, .5, 1]) { const n = m.rivalInf(x, no, w, f); assert.ok(n >= was); was = n; } } }
});
test('a whole season: weeks count, the share waits and is paid once', () => {
  fresh('2026-12-21'); let d = '2026-12-21';
  for (let w = 0; w < 13; w++) for (let i = 0; i < 7; i++) { d = plus('2026-12-21', w * 7 + i); at(d); m.season(); if (w !== 2 && w !== 5) m.riftInf(100); }
  assert.equal(m.legacy(), null); assert.equal(S.centre67.played, 10); assert.equal(S.centre67.own, 100 * 7 * 12);
  m.closeWeek(m.season(), { week: '2027-03-15', sys: S.season.sys, rank: 1, light: 900, cup: true }); assert.equal(S.centre67.guild, 2800, 'the last week, twice');
  at('2027-03-24'); const l = m.legacy(); assert.ok(l); assert.equal(l.n, 1); assert.equal(l.played, 11); assert.equal(l.parts.even, .2); assert.equal(S.centre67.n, 2); assert.equal(S.centre67.own, 0);
  assert.equal(m.takeLegacy(2), null); const got = m.takeLegacy(1); assert.ok(got.pay.laurels > 0); assert.equal(S.laurels, got.pay.laurels); assert.equal(m.takeLegacy(1), null); assert.equal(S.laurels, got.pay.laurels);
});
test('the word of the last Sunday may come late, and the share waits for it', () => {
  fresh('2027-03-20'); m.season(); m.riftInf(150); m.onStar(() => 'server', () => true, () => 700); S.season.light = 400; S.clan61 = { code: 'AAAABBBB' }; m.noteLight('2027-03-15', 700); at('2027-03-23'); m.season(); assert.ok(S.season.due); assert.equal(m.legacy(), null);
  m.closeWeek(S.season, { week: '2027-03-15', sys: S.season.sys, rank: 2, light: 400, cup: true }); assert.equal(S.centre67.due[0].guild, (700 + 350) * 2, 'the light the server said'); m.cupInf(1, '2027-03-15'); assert.equal(S.centre67.due[0].own, 300 + 60, 'a win of the last Sunday, heard on Monday'); delete S.clan61; assert.ok(m.legacy()); assert.equal(S.centre67.guild, 0);
});
test('without a clan there is no part of a guild', () => {
  fresh('2026-12-23'); m.onStar(() => null, () => false, () => null); m.season(); S.season.light = 900; m.riftInf(100); const k = m.centreNow(); assert.equal(k.parts.guild, 0); assert.equal(k.place, 9); m.closeWeek(S.season, { week: '2026-12-21', sys: S.season.sys, rank: 1, light: 900 }); assert.equal(S.centre67.guild, 0);
});
test('a clock that jumped over the end and came back closes nothing, and a paid season is never paid again', () => {
  fresh('2027-01-12'); m.riftInf(150); at('2027-04-01'); m.season(); assert.ok(m.legacy()); at('2027-01-13'); assert.equal(m.legacy(), null); assert.equal(S.centre67.n, 1); assert.equal(S.centre67.own, 150);
  at('2027-04-01'); assert.ok(m.takeLegacy(1)); at('2027-01-14'); m.riftInf(150); at('2027-04-02'); assert.equal(m.legacy(), null);
});
