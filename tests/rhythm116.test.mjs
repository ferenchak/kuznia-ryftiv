// v116: the week's bar and the month's stars: what fills them, when they turn, and that every prize is paid once.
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
const names = { state: '{ S, localDay }', econ: '{ setCtx }', ctx: '{ G }', season: '{ onStar }', halls73: '{ grow73 }', rhythm116: '*' };
stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: Object.entries(names).map(([f, w]) => `export ${w} from './${f}';`).join('\n'), resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }], loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, logLevel: 'error' })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`), { S } = m;

const RealDate = Date; let now = RealDate.parse('2026-12-23T10:00:00Z');
const at = d => { now = RealDate.parse(`${d}T10:00:00Z`); };
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
m.setCtx({ S: () => S, dayKey: () => m.localDay(now), save() {}, holdState: () => ({ depth: 9 }), bl: () => 10, heroPower: () => 1200 }); Object.assign(m.G, { S, toast() {}, save() {} });
const fresh = (d, more = {}) => { at(d); for (const k of ['halls73', 'centre67', 'season', 'rhythm', 'gifts', 'daily']) delete S[k]; Object.assign(S, { laurels: 0, glass: 0 }, more); m.onStar(() => null, () => true, () => null); };
const stars = () => m.monthNow()?.stars, dues = l => l.map((s, i) => s.due ? i : -1).filter(i => i >= 0);

test('the first day shows the day alone, the second everything', () => {
  fresh('2026-12-28'); assert.equal(m.rhythmOpen(), false); assert.equal(m.rhythmDue(), 0); at('2026-12-29'); assert.equal(m.rhythmOpen(), true);
});
test('everything played fills the week, and the play of the week counts twice', () => {
  fresh('2026-12-22'); m.grow73('rooms', 20); assert.equal(m.weekNow().pts, 40, 'the first week is the Hunt'); m.grow73('arena'); assert.equal(m.weekNow().pts, 52); m.grow73('levels', 5); assert.equal(m.weekNow().pts, 52);
  at('2026-12-29'); assert.equal(m.weekNow().pts, 0); m.grow73('rooms', 20); m.grow73('arena'); assert.equal(m.weekNow().pts, 44); m.grow73('rooms', 5, '2026-12-21'); assert.equal(m.weekNow().pts, 44, 'late word of last week stays out');
});
test('themes go round in fours, the thirteenth week doubles everything and has no month', () => {
  const l = Array.from({ length: 14 }, (_, i) => { const d = new RealDate(RealDate.parse('2026-12-21T12:00:00Z') + i * 7 * 864e5).toISOString().slice(0, 10); return [m.themeOf(d).id, m.monthOf(d)]; });
  assert.deepEqual(l.map(x => x[0]), ['hunt', 'duels', 'raids', 'forge', 'hunt', 'duels', 'raids', 'forge', 'hunt', 'duels', 'raids', 'forge', 'last', 'hunt']);
  assert.deepEqual([...new Set(l.map(x => x[1]))], ['2026-12-21', '2027-01-18', '2027-02-15', '', '2027-03-22']);
  fresh('2027-03-16'); assert.equal(m.monthNow(), null); m.grow73('raids'); m.grow73('days'); assert.equal(m.weekNow().pts, 8); assert.equal(m.lentLeft(), false); assert.equal(m.takeStep('m', 0), null);
});
test('a prize is paid once, and only when it is reached', () => {
  fresh('2026-12-22'); assert.equal(m.takeStep('w', 0), null); m.grow73('rooms', 60); assert.deepEqual(m.takeStep('w', 0), { dust: 100 }); assert.equal(m.takeStep('w', 0), null); assert.equal(m.takeStep('w', 1), null); assert.equal(m.takeStep('w', 9), null);
});
test('a finished day is a star, a full week two, once', () => {
  fresh('2026-12-21'); m.grow73('days'); assert.equal(stars(), 1); m.grow73('rooms', 499); assert.equal(stars(), 1); m.grow73('rooms', 1); assert.equal(stars(), 3); m.grow73('rooms', 900); assert.equal(stars(), 3);
  assert.equal(20 + 4 * 2 >= m.MONTH_STEPS[3].at, true, 'eight of twenty-eight days can be missed');
});
test('what was reached and not taken waits, and is paid once', () => {
  fresh('2026-12-22'); m.grow73('rooms', 150); assert.ok(m.takeStep('w', 0)); at('2026-12-28'); assert.deepEqual(m.owed116(), [{ id: 'w:2026-12-21', k: 'w', list: [{ rchest: 1 }] }]); m.payOwed('w:2026-12-21'); assert.deepEqual(m.owed116(), []);
  fresh('2026-12-21'); m.grow73('days', 13); at('2027-01-18'); assert.deepEqual(m.owed116().find(o => o.k === 'm').list, [{ dust: 200 }, { glass: 40 }]); assert.equal(stars(), 0);
  fresh('2027-03-14'); m.grow73('days', 20); at('2027-03-15'); assert.equal(m.monthNow(), null); assert.equal(m.owed116().filter(o => o.k === 'm').length, 1); at('2027-03-22'); assert.equal(stars(), 0); assert.equal(m.owed116().filter(o => o.k === 'm').length, 1);
});
test('a base from before brings its light and its finished days, a newcomer in mid-month half a star a day', () => {
  fresh('2026-12-27', { season: { week: '2026-12-21', light: 730 }, halls73: { n: 1, got: [], sum: { days: 5 }, took: {}, faces: [] }, gifts: { days: 6 }, hold: { ...S.hold, runs: 60 } });
  assert.equal(m.rhythmOpen(), true); assert.equal(m.weekNow().pts, 730); assert.equal(stars(), 5); assert.deepEqual(dues(m.weekNow().steps), [0, 1, 2, 3]);
  fresh('2027-01-06'); assert.equal(stars(), 8); fresh('2027-01-17'); assert.equal(stars(), 12);
});
test('the lent hero comes once a day', () => { fresh('2026-12-22'); assert.equal(m.lentLeft(), true); m.useLent('2026-12-21'); assert.equal(m.lentLeft(), true, 'a run of yesterday, paid today'); m.useLent('2026-12-22'); assert.equal(m.lentLeft(), false); at('2026-12-23'); assert.equal(m.lentLeft(), true); });
test('a clock that ran ahead and came back pays nothing twice', () => {
  fresh('2026-12-22'); m.grow73('rooms', 60); assert.ok(m.takeStep('w', 0)); at('2026-12-29'); m.weekNow(); at('2026-12-22'); assert.equal(m.takeStep('w', 0), null); assert.equal(m.owed116().length, 0);
  fresh('2026-12-21'); m.grow73('rooms', 130); m.grow73('days', 7); assert.ok(m.takeStep('w', 0)); assert.ok(m.takeStep('m', 0)); at('2027-03-16'); assert.equal(m.monthNow(), null); assert.equal(m.weekNow().pts, 0); at('2026-12-22'); assert.equal(m.weekNow().pts, 260); assert.equal(stars(), 7); assert.equal(m.takeStep('w', 0), null); assert.equal(m.takeStep('m', 0), null); assert.equal(m.takeStep('w', 1), null, 'it waits in Gifts'); assert.deepEqual(m.owed116().map(o => o.id), ['w:2026-12-21']);
  fresh('2027-12-28'); at('2026-12-22'); assert.equal(m.rhythmOpen(), false); at('2026-12-23'); assert.equal(m.rhythmOpen(), true, 'a first day in a wrong year hides nothing');
});
test('a broken save is put right', () => {
  fresh('2026-12-22'); S.rhythm = { week: '2026-12-21', pts: 'x', got: 1e9, mon: 7, stars: -4, mgot: null, owe: [null, { k: 'z' }, { k: 'w', at: '2026-12-14', got: 3 }] }; assert.equal(m.weekNow().pts, 0); assert.equal(stars(), 0); assert.equal(m.owed116().length, 1); S.rhythm = 5; assert.equal(m.weekNow().pts, 0);
});
