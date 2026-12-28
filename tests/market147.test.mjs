import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const market = readFileSync('src/market.ts', 'utf8'), shop = readFileSync('src/shop94.ts', 'utf8'), main = readFileSync('src/main.ts', 'utf8');
test('v147: a stall offers your own piece first when it is as strong', () => {
  assert.match(market, /const better = [^\n]*bagBest\(u\.h[^\n]*>= itemPower\(g\.item/);
  assert.match(market, /own \? `<button class="btn primary big" data-act="own">Wear yours/);
  assert.match(shop, /bagBest = [^\n]*!G\.worn\(i\.id\) && !G\.listed\(i\.id\)[^\n]*canWear\(i, h\)/);
});
test('v147: a piece somebody could use is sold by holding', () => assert.match(market, /const dear = [^\n]*i\.rarity >= 2 \|\| !!bestUse\(i\)/));
test('v147: a pasted save says what it holds before it replaces the base', () => assert.match(main, /peekSave\(t\.value\)/));
