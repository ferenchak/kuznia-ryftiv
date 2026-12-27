// v104: takes of one cue are equally loud, every hall has its own air, nothing sounds before a touch, quiet is one press away.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
test('every trim belongs to a recording and is small', () => {
  const rows = [...src('trims104.ts').matchAll(/(\w+): ([\d.]+)/g)].filter(m => m[1] !== 'string'); assert.ok(rows.length > 20);
  for (const [, f, k] of rows) { assert.ok(existsSync(new URL(`../public/audio/sfx/${f}.mp3`, import.meta.url)), f); assert.ok(+k >= 0.5 && +k <= 2, `${f} ${k}`); }
  assert.match(src('sound.ts'), /TRIM\[v\.f\[i\]\] \?\? 1/);
});
test('every air names a recorded bed, and every tab an air that exists', () => {
  const s = src('air.ts'), airs = [...s.matchAll(/(\w+): \{ f: '(\w+)', vol: ([\d.]+)/g)]; assert.equal(airs.length, 9);
  for (const [, a, f, v] of airs) { assert.ok(existsSync(new URL(`../public/audio/sfx/air-${f}.mp3`, import.meta.url)), a); assert.ok(+v <= 0.3, a); }
  const map = src('main.ts').match(/const AIR_OF[^=]*= \{([^}]*)\}/)[1]; for (const [, a] of map.matchAll(/: '(\w+)'/g)) assert.ok(airs.some(x => x[1] === a), a);
});
test('nothing is made or asked for before the first touch', () => {
  const s = src('sound.ts'); assert.match(s, /if \(muted \|\| !awake \|\| document\.hidden\) return;/); assert.match(s, /if \(!muted && awake\) for/);
  for (const f of ['music.ts', 'air.ts']) assert.match(src(f), /whenAwake\(/);
});
test('a button that silences the game stands on the first screen, in the ring, and M does it on a keyboard', () => {
  assert.match(src('title53.ts'), /muteBtn\(/); assert.match(src('arena59.ts'), /muteBtn\(/); assert.match(src('main.ts'), /muteBtn\('', 'mute'\)/); assert.match(src('answer69.ts'), /KeyM/); assert.match(src('storyplayer.ts'), /sp-voice/);
});
test('the hammer rings on the frame it lands, the chest lets the music back whatever happens', () => {
  assert.match(src('forge3d.ts'), /due = 0; met\?\.\(\)/); assert.match(src('main.ts'), /\}\)\(\)\.finally\(hush\)/);
});
