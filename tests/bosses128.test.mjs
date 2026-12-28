// Ten bodies for thirty guardians, and ten bosses for the clan.
import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild'; import { existsSync, readFileSync } from 'node:fs';
const load = async f => { const r = await build({ entryPoints: [new URL('../' + f, import.meta.url).pathname], bundle: true, write: false, format: 'esm', logLevel: 'silent' }); return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); };
const file = p => new URL('../' + p, import.meta.url), { worldAt } = await load('src/worlds.ts'), { STYLES } = await load('src/foeai.ts'), { BOSSES60, bossOf } = await load('src/clan60.ts');
const bodies = Array.from({ length: 30 }, (_, i) => worldAt(i + 1).body), star = i => bodies.slice(i * 5, i * 5 + 5);
test('the first ten floors show ten different guardians, and no star shows one twice', () => { assert.equal(new Set(bodies.slice(0, 10)).size, 10); for (let i = 0; i < 6; i++) assert.equal(new Set(star(i)).size, 5, `star ${i + 1}`); });
test('two floors in a row never share a body, and every body comes back', () => { bodies.forEach((b, i) => i && assert.notEqual(b, bodies[i - 1])); for (let b = 0; b < 10; b++) assert.ok(bodies.filter(x => x === b).length >= 2, `body ${b}`); });
test('every body fights in its own way: no two open with the same attack', () => { assert.equal(STYLES.length, 10); assert.equal(new Set(STYLES.slice(4).map(s => s.seq[0])).size, 6); assert.equal(new Set(STYLES.map(s => s.seq.join())).size, 10); });
test('ten weeks bring ten clan bosses, each with a picture, and the week of the change kept its own', () => {
  const week = n => new Date(Date.parse('2026-12-28') + n * 7 * 864e5).toISOString().slice(0, 10);
  assert.equal(new Set(Array.from({ length: 10 }, (_, i) => bossOf(week(i)).pic)).size, 10); assert.equal(bossOf('2026-12-28').name, BOSSES60[2].name); assert.equal(bossOf('2026-12-21').name, BOSSES60[1].name);
  for (const b of BOSSES60) assert.ok(existsSync(file(`public/img/v57/guard-${b.pic}.webp`)), b.pic);
});
test('the six new figures ship with a shape of their own', () => { const f = JSON.parse(readFileSync(file('public/models/foes/foes.json'), 'utf8')).foes; for (let a = 22; a < 28; a++) { assert.ok(f.some(x => x.art === a), `figure ${a}`); assert.ok(existsSync(file(`public/models/foes/f/${a}.bin`))); for (const p of [`v49/foe-${a}`, `v49/foe-${a}-s`, `v128/foe-${a}`]) assert.ok(existsSync(file(`public/img/${p}.webp`)), p); } });
