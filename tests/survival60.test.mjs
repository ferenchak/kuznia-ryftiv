// Survival: every minute is harder than the one before it, and nobody can hold for ever.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, crowdAt, depthAt, guardAt, nextGuard, rageAt } from '../src/survival60.ts';
test('stronger, quicker and more of them each minute', () => { for (let m = 1; m < 40; m++) { const a = crowdAt(m), b = crowdAt(m + 1), x = rageAt(m), y = rageAt(m + 1); assert.ok(depthAt(m + 1) > depthAt(m)); assert.ok(b.cap >= a.cap && b.every <= a.every && b.pack >= a.pack); assert.ok(y.hp >= x.hp && y.dmg >= x.dmg && y.spd >= x.spd); assert.ok(b.cap <= 44); } });
test('past ten minutes it runs away', () => { assert.ok(rageAt(20).hp > 15 && rageAt(10).hp === 1); });
test('guardians come at 3:00, 5:00, 8:00, 10:00, then every minute', () => { const at = []; for (let m = 1; m <= 15; m++) if (guardAt(m)) at.push(`${m - 1}${guardAt(m)[0]}`); assert.deepEqual(at, ['3m', '5b', '8m', '10b', '11m', '12m', '13m', '14m']); assert.equal(nextGuard(1), 4); });
test('the clock', () => { assert.equal(clock(0), '0:00'); assert.equal(clock(605), '10:05'); });
