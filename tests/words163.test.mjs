import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const r = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
test('v163: after an arena fight "Get stronger" names no floor\'s power', () => {
  assert.match(r('main.ts'), /stronger: \(\) => strongerSheet\(0\)/); assert.match(r('main.ts'), /need: depth \? needPower\(depth\) : 0/);
  assert.match(r('grow.ts'), /!p\.need \? 'Get stronger'/);
});
test('v163: a forged piece is equipped by the short name', () => assert.match(r('main.ts'), /`Equip on \$\{shortName\(who\.name\)\}`/));
test('v163: on a phone the dark of the strike belongs to its own box', () => assert.match(r('block108.css'), /\.fg-dbox::before \{[^}]*inset: -58px/));
test('v163: the Temple moves on to a chest that waits, and the Town tells of one place a visit', () => {
  assert.match(r('main.ts'), /S\.gearCh \?\? 0\) - 1\); nextOnAltar\(\);/); assert.doesNotMatch(r('main.ts'), /if \(placeNew\(\)\) setTimeout\(placeSeen/);
});
