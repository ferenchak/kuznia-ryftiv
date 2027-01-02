import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const t = f => readFileSync(f, 'utf8');
test('v157: the hand leaves a fighter who can no longer be pressed', () => assert.match(t('src/hand91.ts'), /!at\.matches\(sel\) \|\| \(at as HTMLButtonElement\)\.disabled/));
test('v157: the level button names the building that is next, never a Hall the Keep does not allow yet', () => {
  const step = (keep, hall) => keep < Math.max(2, hall + 1) ? 'keep' : 'hall';
  assert.match(t('src/levelup69.ts'), /< Math\.max\(2, \(G\.S\.bld\?\.hall \?\? 0\) \+ 1\) \? 'keep' : 'hall'/);
  assert.equal(step(1, 0), 'keep'); assert.equal(step(2, 0), 'hall'); assert.equal(step(2, 2), 'keep'); assert.equal(step(5, 3), 'hall');
});
test('v157: a forged piece that is no better has a way on', () => { assert.match(t('src/forge35.ts'), /f\.more \? 'See it in Heroes' : 'Into the Rift'/); assert.match(t('src/main.ts'), /go\(more \? 'squad' : 'rift'\)/); });
