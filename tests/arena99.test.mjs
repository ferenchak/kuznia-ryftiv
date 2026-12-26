// v99: the arena's rounds 21 to 30: every style of rivals is fair, every power has a picture of its own, health saved is counted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { begin, release, ROLE, step } from '../src/clash5.ts';
import { LOOK } from '../src/powerfx.ts';
const read = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const rng = s => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const HERO = [...read('data.ts').matchAll(/id: '(\w+)'[^\n]*?cls: '(smith|hacker|hunter|oracle|warden|medic|scout)'/g)].map(m => ({ hid: m[1], cls: m[2] }));
const MIXED = ['tank', 'tank', 'support', 'damage', 'damage'], HELPED = ['tank', 'tank', 'support', 'support', 'damage'];
const STYLES = [...read('duels.ts').matchAll(/^  (\w+): \{ name: '\w+', glyph: .*?, of: \[(.*?)\], plan: (\w+), names/gm)].map(m => ({ id: m[1], of: m[2].match(/\w+/g), plan: m[3] === 'HELPED' ? HELPED : MIXED }));
const LEGEND = ['alder', 'kael', 'oles', 'svit', 'vira', 'vovk', 'zoryana'], unit = h => ({ ...h, name: h.hid, power: 70, guard: 0 });
const pick = (r, l) => l[Math.floor(r() * l.length)], by = k => HERO.filter(h => ROLE[h.cls] === k);
test('every hero belongs to one style of rivals', () => { assert.equal(STYLES.length, 5); assert.deepEqual(STYLES.flatMap(s => s.of).sort(), HERO.map(h => h.hid).sort()); });
test('no style wins or loses by itself against a mixed squad of the same power', () => {
  for (const s of STYLES) { let w = 0; for (let i = 1; i <= 400; i++) { const r = rng(i * 71), A = []; for (const k of s.plan) { const free = by(k).filter(h => !A.some(a => a.hid === h.hid) && !LEGEND.includes(h.hid)), own = free.filter(h => s.of.includes(h.hid)); A.push(unit(pick(r, own.length ? own : free))); }
    const f = begin(A, MIXED.map(k => unit(pick(r, by(k)))), rng(i * 13), true); let n = 0; while (f.won < 0 && n++ < 2000) step(f, 0.1); w += f.won === 0; } assert.ok(w / 400 > 0.36 && w / 400 < 0.64, `${s.id} ${w / 400}`); }
});
test('every hero has a move of their own in the ring, and the picture of what they throw is there', () => {
  const moves = Object.fromEntries([...read('fx99.ts').matchAll(/(\w+): \['(\w+)', (\d+), ([\d.]+)\]/g)].map(m => [m[1], m.slice(2).join()])), seen = new Set();
  for (const h of HERO) { const l = LOOK[h.hid]; assert.ok(moves[h.hid], h.hid); assert.ok(existsSync(new URL(`../public/img/v99/${l.prop}-${l.hue.toString(16).padStart(6, '0')}.webp`, import.meta.url)), h.hid); const k = `${l.prop}${l.hue}${moves[h.hid]}`; assert.ok(!seen.has(k), `${h.hid} looks like another one`); seen.add(k); }
});
test('health healed and held off is put down to whoever did it', () => {
  const five = l => l.map(([cls, hid]) => ({ cls, hid, name: hid, power: 70, guard: 0 })), A = five([['warden', 'tor'], ['smith', 'bor'], ['medic', 'olena'], ['hunter', 'wren'], ['scout', 'ivo']]), f = begin(A, five([['warden', 'halyna'], ['smith', 'hnat'], ['medic', 'marta'], ['hunter', 'yarko'], ['scout', 'sava']]), rng(4), false), out = [];
  f.units[1].hp = 100; f.units[2].charge = 1; release(f, 2, out); assert.ok(f.units[2].saved > 100); f.units[0].charge = 1; release(f, 0, out); for (let i = 0; i < 35; i++) step(f, 0.1); assert.ok(f.units[0].saved > 0); assert.equal(f.units[3].saved, 0);
});
