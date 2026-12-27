// Every sound and tune the code names has its file, and every tune is as long as music.ts believes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
test('every cue has its recordings', () => {
  const s = readFileSync('src/cues.ts', 'utf8').split('export const CUES')[0], names = [];
  for (const m of s.matchAll(/n\('(\w+)', (\d+)\)/g)) for (let i = 1; i <= +m[2]; i++) names.push(m[1] + i);
  for (const m of s.matchAll(/f: \[([^\]]+)\]/g)) names.push(...m[1].split(',').map(x => x.trim().replaceAll("'", '')));
  names.push(...['town', 'forge', 'temple', 'cave'].map(a => `air-${a}`)); // air.ts
  assert.ok(names.length > 100); assert.deepEqual(names.filter(f => !existsSync(`public/audio/sfx/${f}.mp3`)), []);
});
test('every tune is there and holds its end and its seam', () => {
  const s = readFileSync('src/music.ts', 'utf8'), rows = [...s.matchAll(/^  (\w+): \{ end: ([\d.]+), seam: ([\d.]+)(?:, back: ([\d.]+))? \}/gm)], named = [...s.matchAll(/f: \[([^\]]+)\], vol/g)].flatMap(m => m[1].split(',').map(x => x.trim().replaceAll("'", '')));
  assert.deepEqual([...new Set(named)].sort(), rows.map(r => r[1]).sort());
  for (const [, f, end, seam, back] of rows) { const sec = readFileSync(`public/audio/music/${f}.mp3`).length * 8 / 112000; assert.ok(Math.abs(sec - end - seam) < 0.6, `${f}: ${sec} s against ${+end + +seam}`); assert.ok(+(back ?? 0) < end - 30, f); }
});
