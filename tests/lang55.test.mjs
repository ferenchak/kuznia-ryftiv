import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { build } from 'esbuild';
import { bookOf, codes, complete, missing, partsOf } from '../src/lang/books.mjs';

const root = join(import.meta.dirname, '..');
const js = (await build({ entryPoints: [join(root, 'src/lang/match.ts')], bundle: true, format: 'esm', write: false })).outputFiles[0].text;
const { matcher } = await import(`data:text/javascript,${encodeURIComponent(js)}`);
const holes = t => [...new Set([...t.matchAll(/\{(\d+)[|}]/g)].map(m => m[1]))].sort().join();

test('no text of the game is missing in en/', () => { assert.match(execFileSync('node', [join(root, 'src/lang/extract.mjs'), '--check'], { cwd: root, encoding: 'utf8' }), / 0 new /); });
test('Ukrainian is finished', () => { assert.ok(complete().includes('uk')); assert.deepEqual(missing('uk'), []); });
for (const code of codes()) {
  test(`${code}: no hole lost, whole plural forms, known keys`, () => {
    const en = bookOf('en'), few = ['uk', 'pl'].includes(code) ? 3 : 2;
    for (const [part, o] of Object.entries(partsOf(code))) for (const [k, v] of Object.entries(o)) {
      if (!v) continue; assert.ok(k in en, `${part}: not a text of the game: ${k}`); assert.equal(holes(v), holes(k), `${part}: ${k}`);
      for (const m of v.matchAll(/\{(?:\d+|-)\|([^}]*)\}/g)) { const n = m[1].split('|').length; assert.ok(n === few || (n === few + 1 && m[0][1] === '-'), `${part}: ${m[0]}`); }
    }
  });
  test(`${code}: a finished language has every interface text`, () => { if (complete().includes(code)) assert.deepEqual(missing(code, 'ui'), []); });
}
test('the matcher: counting, numbers, names, sentences', () => {
  const uk = matcher('uk', bookOf('uk')), is = (a, b) => assert.equal(uk(a).replace(/[\u00a0\u202f]/g, ' '), b);
  is('1 room', '1 кімната'); is('3 rooms', '3 кімнати'); is('12 rooms', '12 кімнат'); is('21 rooms', '21 кімната');
  is('Uncommon way', 'Незвичайний шлях'); is('3 Rare', '3 рідкісні'); is('Bor Anvilson', 'Bor Anvilson'); is('TR-6, the Wall', 'TR-6, the Wall');
  is('9,000', '9 000'); assert.equal(uk('Laurels', () => '340'), 'лаврів'); assert.equal(uk('Laurels', () => '3'), 'лаври'); assert.equal(uk('Laurels'), 'Лаври');
  is('zzz unknown words', 'zzz unknown words');
});
