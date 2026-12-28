// v151: scripts and styles leave the server in brotli, made once by the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync, gzipSync } from 'node:zlib';
import { packTwins } from '../share/pack.mjs';

test('every script and style gets a twin that unpacks to the same bytes; pictures do not', async () => {
  const d = mkdtempSync(join(tmpdir(), 'rf-pack-')), js = 'export const a = "Рифт 裂隙";\n'.repeat(400);
  writeFileSync(join(d, 'main-1.js'), js); writeFileSync(join(d, 'main-1.css'), '.a{color:red}'.repeat(200)); writeFileSync(join(d, 'p.webp'), 'x');
  const r = await packTwins(d); assert.equal(r.files, 2); assert.deepEqual(readdirSync(d).sort(), ['main-1.css', 'main-1.css.br', 'main-1.js', 'main-1.js.br', 'p.webp']);
  const z = readFileSync(join(d, 'main-1.js.br')); assert.equal(brotliDecompressSync(z).toString('utf8'), js); assert.ok(z.length < gzipSync(js).length); rmSync(d, { recursive: true });
});
test('the build makes the twins, and texts gone from the game are not sent to players', () => {
  assert.match(JSON.parse(readFileSync('package.json', 'utf8')).scripts.build, /share\/pack\.mjs/);
  assert.ok(JSON.parse(readFileSync('src/lang/unused.json', 'utf8')).length < 400, 'run extract.mjs, then drop what no code says any more');
});
