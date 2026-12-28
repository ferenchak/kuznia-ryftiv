import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('v149: raids come home one way, on the sheet that names everything', () => {
  assert.doesNotMatch(read('src/main.ts') + read('src/raids57.ts'), /collectAllRaids/);
  assert.match(read('src/main.ts'), /if \(raids \|\| !more\) meetRaid\(undefined, more\)/);
});
test('v149: every road event has a painted picture of its own', () => {
  const arts = new Set([...(read('src/data.ts') + read('src/road.ts')).matchAll(/art: 'enc-([a-z]+)'/g)].map(m => m[1])), known = read('src/cards.ts').match(/raidPic = [^\n]*/)[0];
  assert.ok(arts.size >= 10); for (const a of arts) { assert.ok(known.includes(`'${a}'`), a); assert.ok(existsSync(new URL(`../public/img/raids/${a}.webp`, import.meta.url)), a); }
});
