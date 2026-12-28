import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const t = f => readFileSync(f, 'utf8');
test('v154: the page is never white while the code loads, and the door goes when the game is there', () => {
  const h = t('index.html'), b = t('src/boot.ts'); assert.match(h, /html \{ background: #12161d; \}/); assert.match(h, /<div id="door" aria-hidden="true">/); assert.match(h, /prefers-reduced-motion: reduce\) \{ #door/);
  assert.match(b, /import\('\.\/main'\)\)\.then\(shut\)/); assert.match(b, /append\(bd, box\); shut\(\)/);
});
test("v154: one tap finishes the striking of a hero's number", () => assert.match(t('src/reveal53.ts'), /hurry = true; \[\.\.\.skips\]/));
