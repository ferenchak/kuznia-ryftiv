// v73: the season's halls and goals: when a hall opens, what a seal pays and how often, and what happens to a step nobody took.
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
const names = { state: '{ S, localDay }', econ: '{ setCtx }', ctx: '{ G }', centre67: '{ centreNow, cupInf }', season: '{ onStar }', halls73: '*', rooms: '{ needPower }' };
stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: Object.entries(names).map(([f, w]) => `export ${w} from './${f}';`).join('\n'), resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }], loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, logLevel: 'error' })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`), { S } = m;

const RealDate = Date; let now = RealDate.parse('2026-12-23T10:00:00Z');
const at = d => { now = RealDate.parse(`${d}T10:00:00Z`); };
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
m.setCtx({ S: () => S, dayKey: () => m.localDay(now), save() {}, holdState: () => ({ depth: 9 }), bl: () => 10, heroPower: () => 1200 }); Object.assign(m.G, { S, toast() {}, save() {} });
const fresh = d => { at(d); delete S.halls73; delete S.centre67; delete S.season; S.laurels = 0; S.glass = 0; S.chests = 0; S.gearCh = 0; S.hchest = 0; m.onStar(() => null, () => true, () => null); };
const inf = () => m.centreNow().own;

test('a hall opens every Monday and stays open', () => {
  fresh('2026-12-23'); assert.deepEqual(m.halls73().list.map(x => x.open), [true, ...Array(12).fill(false)]); assert.equal(m.halls73().list[1].opens.toISOString().slice(0, 10), '2026-12-28');
  at('2026-12-28'); assert.equal(m.halls73().list.filter(x => x.open).length, 2); at('2027-03-16'); assert.equal(m.halls73().list.filter(x => x.open).length, 13);
});
test('the next season has the same halls in another order, and the heart comes last', () => {
  const a = m.hallsOf(1).map(x => x.id), b = m.hallsOf(2).map(x => x.id); assert.notDeepEqual(a, b); assert.deepEqual([...a].sort(), [...b].sort()); assert.equal(a[12], 'heart'); assert.equal(b[12], 'heart');
});
test('a seal pays once, and a higher one brings those below it', () => {
  fresh('2026-12-23'); assert.deepEqual(m.winSeal(1, 1, 1), { laurels: 15, inf: 25, gifts: [] }); assert.equal(m.winSeal(1, 1, 1), null); assert.equal(m.winSeal(1, 1, 0), null); { const w = m.winSeal(1, 1, 2); assert.deepEqual([w.laurels, w.inf, w.gifts.map(g => g.what)], [20, 25, ['300 dust']]); }
  assert.equal(S.laurels, 35); assert.equal(inf(), 50); assert.equal(m.winSeal(2, 1, 0), null, 'a run that began in another season wins nothing here');
});
test('every third seal brings a gift, and all thirty-nine a Hero chest', () => {
  fresh('2027-03-16'); S.dust = 0; const got = []; for (let w = 1; w <= 13; w++) got.push(...m.winSeal(1, w, 2).gifts.map(g => g.what)); assert.deepEqual(got, m.ROAD73.map(g => g.what)); assert.equal(got.length, 12);
  assert.deepEqual([S.chests, S.gearCh, S.hchest, S.dust, S.glass], [4, 2, 1, 1600, 60]); assert.equal(m.halls73().seals, 39); assert.ok(m.halls73().road.every(Boolean)); assert.deepEqual(m.lateGifts(), [], 'nothing pays twice');
});
test('a save from before the longer road keeps its great gifts and gets the small ones once', async () => {
  fresh('2027-03-16'); S.dust = 0; const x = await import(`data:text/javascript;base64,${Buffer.from(js + '\n//old').toString('base64')}`); Object.assign(x.S, { ...S, halls73: { n: 1, got: [3, 3, 3, 3, 2, 0, 0, 0, 0, 0, 0, 0, 0], sum: {}, took: {}, faces: [], road: 1 }, dust: 0, chests: 0, gearCh: 0 });
  x.setCtx({ S: () => x.S, dayKey: () => x.localDay(now), save() {}, holdState: () => ({ depth: 9 }), bl: () => 10, heroPower: () => 1200 }); Object.assign(x.G, { S: x.S, toast() {}, save() {} });
  assert.deepEqual(x.lateGifts().map(g => g.at), [3, 6, 9]); assert.equal(x.S.gearCh, 0, 'the Gear chest of 13 seals was taken before'); assert.deepEqual(x.lateGifts(), []);
});
test('influence of seals and goals is the same in every week', () => { fresh('2027-03-16'); m.winSeal(1, 1, 0); assert.equal(inf(), 10); m.cupInf(); assert.equal(inf(), 70, 'a cup counts twice in the last week'); });
test('a goal is taken step by step, only when it is reached', () => {
  fresh('2026-12-23'); m.grow73('rooms', 399); assert.equal(m.takeGoal('rooms'), null); m.grow73('rooms', 6001); assert.equal(m.ready73(), 1); assert.deepEqual(m.takeGoal('rooms'), { inf: 10, glass: 5 }); assert.deepEqual(m.takeGoal('rooms'), { inf: 30, glass: 10 }); assert.equal(m.takeGoal('rooms'), null);
  m.face73('bor'); m.face73('bor'); m.face73('lira'); assert.equal(m.goals73().find(g => g.goal.id === 'faces').have, 2); m.grow73('gifts', 0); m.grow73('gifts', NaN); assert.equal(m.goals73().find(g => g.goal.id === 'gifts').have, 0);
});
test('a step nobody took is paid when the season changes, to the season it was earned in', () => {
  fresh('2027-03-20'); m.centreNow(); m.grow73('raids', 400); const glass = S.glass; at('2027-03-23'); const s = m.halls73(); assert.equal(s.no, 2); assert.equal(s.seals, 0); assert.equal(S.glass - glass, 15); assert.equal(m.goals73().find(g => g.goal.id === 'raids').have, 0); assert.equal(inf(), 0);
});
test('a clock that ran ahead and came back loses nothing and pays nothing twice', () => {
  fresh('2026-12-23'); m.winSeal(1, 1, 0); m.grow73('rooms', 500); at('2027-04-01'); m.halls73(); const glass = S.glass; at('2026-12-24'); const s = m.halls73(); assert.equal(s.no, 1); assert.equal(s.list[0].got, 1); assert.equal(m.takeGoal('rooms'), null); assert.equal(S.glass, glass);
});
test('every hall asks for a little more than the one before, and its foes fit what it asks', () => {
  for (let k = 0; k < 3; k++) for (let w = 0; w < 13; w++) { const a = m.ASK[w][k]; if (w) assert.ok(a > m.ASK[w - 1][k]); const f = m.foesOf73(a); assert.ok(f.depth >= 1 && f.depth <= 30 && f.tougher >= 1 && f.tougher < 1.6); assert.ok(m.needPower(f.depth) <= a); }
  for (const g of m.GOALS) assert.ok(g.steps[0] < g.steps[1] && g.steps[1] < g.steps[2] && g.steps[2] < g.steps[3]);
});
test('a clock that steps over the end of a season and back pays nothing twice', () => {
  fresh('2027-03-22'); assert.equal(m.halls73().no, 2); assert.ok(m.winSeal(2, 1, 2)); m.grow73('rooms', 400); assert.ok(m.takeGoal('rooms')); at('2027-03-21'); assert.equal(m.halls73().no, 1); at('2027-03-22'); const s = m.halls73(); assert.equal(s.list[0].got, 3); assert.equal(m.winSeal(2, 1, 2), null); assert.equal(m.takeGoal('rooms'), null);
});
test('a cup won on the last Sunday and heard on Monday counts for the old season', () => {
  fresh('2027-03-20'); m.grow73('cups', 11); m.takeGoal('cups'); at('2027-03-22'); m.halls73(); const glass = S.glass; m.cupInf(1, '2027-03-15'); assert.equal(S.glass - glass, 10); assert.equal(m.goals73().find(g => g.goal.id === 'cups').have, 0);
});
test('a later season asks a grown base for more, and a new one for the usual', () => {
  fresh('2027-03-20'); S.heroes = [{ id: 'a' }]; m.halls73(); assert.equal(m.askOf(1, 0), m.ASK[0][0]); at('2027-03-22'); assert.equal(m.halls73().no, 2);
  assert.equal(S.halls73.p, 1200); assert.ok(m.askOf(1, 0) >= 1000 && m.askOf(1, 2) > 1200 && m.askOf(13, 2) >= 1900);
  for (let k = 0; k < 3; k++) for (let w = 2; w <= 13; w++) assert.ok(m.askOf(w, k) >= m.askOf(w - 1, k));
  fresh('2027-03-23'); m.halls73(); assert.equal(m.askOf(1, 0), m.ASK[0][0], 'a base founded in the second season'); S.heroes = [];
});
