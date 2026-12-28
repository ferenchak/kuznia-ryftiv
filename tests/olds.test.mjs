import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { keepParts, oldPart, KEEP_MS } from '../olds.mjs';

const make = (...names) => { const d = mkdtempSync(join(tmpdir(), 'rf-parts-')); mkdirSync(join(d, 'a')); for (const n of names) writeFileSync(join(d, 'a', n), n.repeat(10)); return join(d, 'a'); };

test('a page opened before a release still finds its parts, for a while', async () => {
  const v1 = make('main-1.js', 'same.js'), v2 = make('main-2.js', 'same.js'), keep = join(make(), 'keep'), t = 1.8e12;
  await keepParts(v1, keep, t); await keepParts(v2, keep, t + 1000);
  assert.ok(oldPart(keep, '/assets/main-1.js')); assert.ok(oldPart(keep, '/assets/main-2.js'));
  await keepParts(v2, keep, t + KEEP_MS + 1);
  assert.deepEqual(readdirSync(keep).sort(), ['main-2.js', 'same.js']);
});
test('the kept parts stay inside their room, the newest first, and this version is never let go', async () => {
  const keep = join(make(), 'keep'), t = 1.8e12, vs = [1, 2, 3].map(i => make(`main-${i}.js`));
  for (const [i, v] of vs.entries()) await keepParts(v, keep, t + i * 1000, 180);
  assert.deepEqual(readdirSync(keep).sort(), ['main-2.js', 'main-3.js']);
  await keepParts(vs[2], keep, t + 9000, 1); assert.deepEqual(readdirSync(keep), ['main-3.js']);
});
test('only a plain name inside the folder is served', () => {
  const d = make('x.js'); writeFileSync(join(d, '..', 'secret.js'), 's');
  assert.ok(oldPart(d, '/assets/x.js')); for (const u of ['/assets/../secret.js', '/assets/..', '/x.js', '/assets/', '/assets/.env', '/assets/a/x.js']) assert.equal(oldPart(d, u), null);
  rmSync(d, { recursive: true });
});
test('a part that was cut short is copied again, and a folder among the parts is passed over', async () => {
  const v = make('main-1.js'), keep = join(make(), 'keep'); mkdirSync(join(v, 'sub')); mkdirSync(keep); writeFileSync(join(keep, 'main-1.js'), 'ma');
  await Promise.all([keepParts(v, keep), keepParts(v, keep)]);
  assert.equal(readFileSync(join(keep, 'main-1.js'), 'utf8'), 'main-1.js'.repeat(10)); assert.deepEqual(readdirSync(keep), ['main-1.js']);
});
