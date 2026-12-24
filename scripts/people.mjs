// v53: checks the ten thousand people: node scripts/people.mjs [how many to print] [seed]
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { SUPPLY, hidOf } from '../shared/places.mjs';
const WANT = 'c462ab9e5711aa5c';
const r = await build({ stdin: { contents: "export * from './src/people'; export * from './src/voicetext'; export { BYNAMES, HOMES, MARKS, PLATES, VOWS, MEMORIES, LOGS } from './src/peopletext'; export { THIRTY } from './src/thirty'; export { HEROES } from './src/data';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node' });
const m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
let bad = 0; const ok = (c, t) => { if (!c) { bad++; console.log('FAIL', t); } };
const all = SUPPLY.flatMap((k, t) => Array.from({ length: k }, (_, i) => ({ t, n: i + 1, ...m.personOf(t, i + 1) })));
ok(all.length === 10000, 'ten thousand'); ok(all.every(p => p.hid === hidOf(p.t, p.n)), 'character from places');
ok(all.every(p => p.name && p.byname && p.home && p.mark && p.vow && p.memory), 'nobody has a gap');
ok(new Set(all.map(p => m.joinName(p.name, p.byname))).size === 10000, 'ten thousand different full names');
ok(new Set(all.map(p => [p.hid, p.home, p.mark, p.vow, p.memory].join('|'))).size === 10000, 'ten thousand different lives');
const g = (a, b) => b ? g(b, a % b) : a;
for (const L of [[m.HOMES, m.MARKS, m.VOWS, m.MEMORIES], [m.HOMES, m.PLATES, m.VOWS, m.LOGS]]) for (const a of L) for (const b of L) if (a !== b) ok(g(a.length, b.length) === 1, `lengths ${a.length} and ${b.length}`);
for (const k of ['BYNAMES', 'MARKS', 'PLATES', 'VOWS', 'MEMORIES', 'LOGS']) { ok(new Set(m[k]).size === m[k].length, `${k} repeats`); if (k !== 'BYNAMES') for (const x of m[k]) ok(/[.?!"]$/.test(x) && x.length <= 95, `${k}: ${x}`); }
ok(m.BYNAMES.every(x => x.length <= 24), 'bynames fit'); ok(m.THIRTY.length === 30 && m.THIRTY.every((x, i) => x.hid === hidOf(4, i + 1)), 'the thirty stand on their numbers');
ok(m.THIRTY.every(x => !m.BYNAMES.includes(x.byname)), 'the thirty share no byname');
const ids = m.HEROES.map(h => h.id), said = [];
for (const id of ids) { ok(m.SAY[id]?.length === 5, `${id} five lines`); ok(m.LAST[id]?.length === 2, `${id} last words`); ok(m.FRIEND[id] && m.FRIEND[m.FRIEND[id].hid]?.hid === id, `${id} friend`); ok(m.GREET[id] && m.MOURN[id], `${id} greeting and mourning`); said.push(m.GREET[id], m.MOURN[id], ...(m.SAY[id] ?? []), ...(m.LAST[id] ?? []), m.FRIEND[id]?.line); }
ok(new Set(said).size === said.length, 'a line said twice'); for (const x of said) ok(x && x.length <= 90, `long: ${x}`);
const text = [...said, ...all.map(p => p.byname + p.home + p.mark + p.vow + p.memory), ...m.THIRTY.map(x => x.tale)]; ok(!text.some(x => /[\u00b7\u0400-\u04ff\u2014]|undefined/.test(x)), 'odd characters');
for (const p of all) { const l = m.lifeOf(p); if (!(/^[A-Z]/.test(l) && l.startsWith(p.name))) { ok(false, `life: ${l}`); break; } }
ok(m.crowd([{ name: 'Mother Eos' }, { name: 'Mother Eos' }, { name: 'Bor Anvilson' }]) === 'two Mother Eoses and Bor', 'crowd');
const sum = createHash('sha256').update(all.map(p => [p.hid, p.byname, p.home, p.mark, p.vow, p.memory].join('|')).join('\n')).digest('hex').slice(0, 16);
ok(sum === WANT, `people changed: ${sum}, expected ${WANT}`);
let s = Number(process.argv[3] ?? 7); for (let i = 0; i < Number(process.argv[2] ?? 0); i++) { s = (s * 1103515245 + 12345) % 2147483648; const p = all[s % 10000]; console.log(`${m.joinName(p.name, p.byname)} (${p.t}/${p.n}). ${m.lifeOf(p)} "${p.memory}"`); }
console.log(bad ? `${bad} problems` : `ok, ${sum}`); process.exit(bad ? 1 : 0);
