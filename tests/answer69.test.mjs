// v69: the day's tasks pay in parts, gear always grows, Minisol is never spent by a held or repeated press.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const plus = (power, n) => power + Math.max(n, Math.round(power * 0.08 * n));
test('every gear level adds at least one power', () => {
  assert.match(src('upgrades.ts'), /it\.power \+ Math\.max\(it\.plus \?\? 0, Math\.round\(it\.power \* 0\.08 \* \(it\.plus \?\? 0\)\)\)/);
  for (let p = 1; p < 400; p++) for (let n = 1; n <= 10; n++) assert.ok(plus(p, n) > plus(p, n - 1), `${p} +${n}`);
});
test('the three parts and the rest make the same day, even when the base grows between them', () => {
  const part = g => Math.round(g / 5);
  for (const day of [[140, 140, 140, 140], [140, 160, 160, 180], [168, 168, 200, 200]]) { let paid = 0; for (const g of day.slice(0, 3)) paid += part(g); const rest = Math.max(0, day[3] - paid); assert.equal(paid + rest, day[3]); assert.ok(rest > 0); }
  assert.match(src('main.ts'), /g\.gold - \(p\?\.gold \?\? 0\)/);
});
test('a held press never reaches Minisol, a tap asks twice', () => {
  const s = src('upgrades.ts'); assert.match(s, /return !!c\?\.ok && !c\.glass && gear/); assert.equal(s.match(/!minisolYes\(/g).length, 2);
  assert.match(src('answer69.ts'), /e\.repeat && \(e\.key === 'Enter'/); assert.match(src('answer69.ts'), /visibilitychange/);
});
