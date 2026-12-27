// v105: the first fight comes quickly, pictures go out small, a closed page costs no loot, a lost line is said out loud.
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto'; import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'; import { mkdtemp } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const at = f => new URL(`../${f}`, import.meta.url), src = f => readFileSync(at(`src/${f}`), 'utf8');
test('every moving figure has a file of its own, as long as its shape and skin', () => {
  const rows = JSON.parse(readFileSync(at('public/models/foes/foes.json'), 'utf8')).foes; assert.equal(rows.length, 27);
  for (const r of rows) assert.equal(statSync(at(`public/models/foes/f/${r.art}.bin`)).size, r.v * 14 + r.i * 2 + r.v * 8, `figure ${r.art}`);
});
test('a small twin stands next to its picture and is really smaller', () => {
  const go = d => readdirSync(at(d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? go(`${d}/${e.name}`) : e.name.endsWith('.avif') ? [`${d}/${e.name}`] : []), all = go('public/img'); assert.ok(all.length > 150, `${all.length}`);
  const of = JSON.parse(readFileSync(at('art-src/avif/of.json'), 'utf8'));
  for (const f of all) { const w = f.replace(/avif$/, 'webp'); assert.ok(existsSync(at(w)), w); assert.ok(statSync(at(f)).size <= statSync(at(w)).size * 0.8, f);
    assert.equal(of[w.slice(11)]?.[0], createHash('sha256').update(readFileSync(at(w))).digest('hex').slice(0, 12), `${w} changed: run python3 art-src/avif/make.py`); }
});
test('the server hands the twin only to a browser that reads it', { timeout: 40_000 }, async () => {
  const port = 4487, s = spawn('node', [at('server.mjs').pathname], { env: { ...process.env, PORT: port, LEDGER_DIR: await mkdtemp(join(tmpdir(), 'rf105-')) }, stdio: 'ignore' });
  try { for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${port}/health`); break; } catch { await new Promise(f => setTimeout(f, 250)); } }
    const ask = accept => fetch(`http://localhost:${port}/img/v45/town-tall.webp?v=2`, { headers: { accept } }), a = await ask('image/avif,image/webp,*/*'), b = await ask('image/webp,*/*');
    assert.equal(a.headers.get('content-type'), 'image/avif'); assert.equal(b.headers.get('content-type'), 'image/webp'); for (const r of [a, b]) { assert.equal(r.headers.get('vary'), 'accept'); assert.match(r.headers.get('cache-control'), /immutable/); }
    assert.ok((await a.arrayBuffer()).byteLength < (await b.arrayBuffer()).byteLength * 0.8);
  } finally { s.kill(); }
});
test('a run tells what it has won at every door, and the next visit pays it once', () => {
  const r = src('rift.ts'), m = src('main.ts'); assert.match(r, /snap = \{ ore, hearts, gkeys, oreRooms \}; landed = true; lastKill\.x = lastKill\.y = 0; soFar\(\);/); assert.match(r, /room\+\+; snap = \{ ore, hearts, gkeys, oreRooms \}; soFar\(\);/);
  assert.match(m, /onRoom: practice \|\| tutorial \? undefined/); assert.match(m, /delete hs\.openRun; if \(!practice\) delete hs\.cut;/); assert.match(m, /payCut = null; if \(hs\.cut !== c\) return false;/);
});
test('a new player waits for the fight only: no page is drawn under the title', () => { assert.match(src('main.ts'), /if \(bare\) return;/); assert.match(src('main.ts'), /const stay = \(\) => \{ bare = false;/); assert.match(src('main.ts'), /app\.inert = bare = false;/); });
test('the walk knows a new player and a late one, and a release cannot skip it', () => {
  const w = readFileSync(at('tests/walk/walk.mjs'), 'utf8'), p = JSON.parse(readFileSync(at('package.json'), 'utf8')); assert.match(w, /\{ fresh: true \}/); assert.match(w, /\{ late: true \}/); assert.match(w, /^ {2}small: \[/m); assert.equal(p.scripts.release, 'npm run build && npm run walk && npm run pace');
  const b = JSON.parse(readFileSync(at('tests/walk/budget.json'), 'utf8')); assert.deepEqual(Object.keys(b), ['home', 'squad', 'rift', 'forge', 'chests', 'market', 'arena', 'clan', 'fight']); for (const x of Object.values(b)) assert.ok(x.ms > 0 && x.ms < 100 && x.nodes < 800);
});
