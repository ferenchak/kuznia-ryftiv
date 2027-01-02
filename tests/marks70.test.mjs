// v70: every fifth hero level makes the superpower 5% stronger, equals stay equal, one task a day can be swapped, nothing idle spends without its price.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ resolve(s, c, next) { try { return next(s, c); } catch (e) { if (s.startsWith('.') && !/\.\w+$/.test(s)) return next(s + '.ts', c); throw e; } } });
const { markOf, markMul, midMark, MARK_MAX } = await import('../src/marks70.ts');
const { arenaText, steps5 } = await import('../src/powers5.ts');
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const CLS = ['smith', 'hacker', 'hunter', 'oracle', 'warden', 'medic', 'scout'];
test('a mark comes on every fifth level and stops at six', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 29, 30, 60].map(markOf), [0, 0, 1, 1, 2, 5, 6, 6]);
  for (const bad of [undefined, NaN, -5, 'x', Infinity]) assert.ok(markOf(bad) >= 0 && markOf(bad) <= MARK_MAX, String(bad));
  assert.equal(markMul(0), 1); assert.ok(Math.abs(markMul(MARK_MAX) - 1.3) < 1e-9);
});
test('a squad led by the game is never ahead of yours', () => {
  assert.equal(midMark([]), 0); assert.equal(midMark([{ mark: 2 }, { mark: 1 }, {}]), 1);
});
test('marks change the steps of a power and the words say so', () => {
  let grew = 0;
  for (const cls of CLS) { const a = steps5(cls, undefined, 0), b = steps5(cls, undefined, 6); assert.ok(b.length >= a.length, cls); if (JSON.stringify(a) !== JSON.stringify(b)) grew++; assert.equal(typeof arenaText(cls, undefined, 6), 'string'); }
  assert.ok(grew === CLS.length, `${grew} classes grow`);
});
test('one swap a day, and only a task not finished and not paid', () => {
  const m = src('main.ts'); assert.match(m, /d\.swap \|\| d\.paid \|\| \(d\.done\[t\.k\] \?\? 0\) >= t\.n \? undefined/); assert.match(m, /d\.swap = true; save\(\)/);
});
test('a start that spends shows its price', () => { // the rows of "Ready now" that spent gold went with v116; a run is what is left
  assert.match(src('main.ts'), /id="hr-again">.{0,180}\$\{costOf\(mode\)\} energy/); assert.doesNotMatch(src('goals114.ts'), /boltIcon/); /* v153: a price of nothing is not written */ });
