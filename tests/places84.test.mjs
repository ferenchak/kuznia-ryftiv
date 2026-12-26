// v84: the four places. Nine spots stand on each painting without touching one another, and a map knows who is out of a cup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src'), read = f => readFileSync(join(src, f), 'utf8');
const js = (await build({ entryPoints: [join(src, 'place84state.ts')], bundle: true, format: 'esm', write: false })).outputFiles[0].text, m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

test('each painting has nine spots, inside it and a thumb apart on a phone', () => {
  const code = read('places84.ts'), yards = eval(`(${code.match(/const YARDS[^=]*= (\{[\s\S]*?\n\});/)[1]})`), W = 390, H = W / .5617;
  assert.deepEqual(Object.keys(yards).sort(), ['centre', 'clan', 'guild']);
  for (const [page, { me, at }] of Object.entries(yards)) {
    assert.equal(at.length, 9, page); assert.ok(at[me], page);
    at.forEach(([x, y], i) => { assert.ok(x * W / 100 > 24 && x * W / 100 < W - 24, `${page} ${i}`); assert.ok(y > 8 && y < 84, `${page} ${i}`); for (const [a, b] of at.slice(i + 1)) assert.ok(Math.hypot((x - a) * W / 100, (y - b) * H / 100) >= 52, `${page} ${i}`); });
  }
});
test('who lost is out, a fight not yet fought puts nobody out', () => {
  assert.deepEqual([...m.lostOf([{ a: 1, b: 2, won: 1 }, { a: -1, b: 4, won: 4 }, { a: 1, b: 4, won: null }])], [2, -1]);
});
test('the Muster feeds up to four flames, the fifth asks for twenty fire', () => {
  assert.match(read('flames.ts'), /AT = \[1, 3, 6, 10, 20\]/); assert.match(read('muster.ts'), /MUSTER_TOP = FLAMES - 1/);
});
