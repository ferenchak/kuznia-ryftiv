// Every sound and tune the code names has its file, and every tune is as long as music.ts believes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
test('every cue has its recordings', () => {
  const s = readFileSync('src/cues.ts', 'utf8').split('export const CUES')[0], names = [];
  for (const m of s.matchAll(/n\('(\w+)', (\d+)\)/g)) for (let i = 1; i <= +m[2]; i++) names.push(m[1] + i);
  for (const m of s.matchAll(/f: \[([^\]]+)\]/g)) names.push(...m[1].split(',').map(x => x.trim().replaceAll("'", '')));
  assert.ok(names.length > 100); assert.deepEqual(names.filter(f => !existsSync(`public/audio/sfx/${f}.mp3`)), []);
});
test('every tune is there and holds its loop and its seam', () => {
  const rows = [...readFileSync('src/music.ts', 'utf8').matchAll(/f: '(\w+)', vol: [\d.]+, loop: ([\d.]+), seam: ([\d.]+)/g)]; assert.equal(rows.length, 7);
  for (const [, f, loop, seam] of rows) { const size = readFileSync(`public/audio/music/${f}.mp3`).length, sec = size * 8 / 112000; assert.ok(Math.abs(sec - loop - seam) < 0.6, `${f}: ${sec} s against ${+loop + +seam}`); }
});
