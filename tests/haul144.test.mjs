import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { stripTypeScriptTypes } from 'node:module';
const read = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
test('v144: a prize says what it gave, and gives it once', () => {
  const src = read('prizes.ts'), given = { dust: 0, glass: 0, mats: [], items: 0, gear: 0, relics: 0 }, S = { dust: 0, glass: 0, flags: {} };
  const js = stripTypeScriptTypes(src).replace(/^import .*$/gm, '').replace(/let d\b[^;]*;.*$/m, '').replace(/export /g, '');
  const lib = new Function('S', 'G', 'RIFTS', `const cx=()=>({S:()=>S,addMat:(e,r)=>G.mats.push([e,r]),dayKey:()=>'d1'}),sameDay=(f,k)=>f[k]==='d1',grantRelics=l=>{G.relics+=l.length;return l},rollRelic=n=>({id:n,name:'x',r:0}),d={weapon:()=>({name:'w',rarity:2,icon:1}),addItem:()=>G.items++,gearChest:()=>G.gear++};${js};return{PRIZES,givePrize}`)(S, given, ['rust', 'prism', 'bell', 'hollow', 'spire', 'crack'].map(id => ({ id, els: ['iron', 'ash', 'bone'] })));
  const told = { dust: 0, glass: 0, mats: 0, relics: 0, items: 0, gear: 0 };
  for (const id of Object.keys(lib.PRIZES)) { const w = lib.givePrize(id, [{ cls: 'warden' }]); assert.ok(w, id); assert.equal(lib.givePrize(id, []), null); told.dust += w.dust ?? 0; told.glass += w.glass ?? 0; told.mats += w.ore?.length ?? 0; told.relics += w.relics?.length ?? 0; told.items += w.item ? 1 : 0; told.gear += w.gear ? 1 : 0; }
  assert.deepEqual(told, { dust: S.dust, glass: S.glass, mats: given.mats.length, relics: given.relics, items: given.items, gear: given.gear });
});
test('v144: the sheet of a haul leaves nothing out', () => {
  const s = read('raids57.ts'), f = s.slice(s.indexOf('function showHaul'), s.indexOf('/** Every raid that is home'));
  for (const k of ['h.ore', 'w.ore', 'h.gold', 'h.dust', 'w.dust', 'w.glass', 'w.gear', 'w.item', 'w.relics', 'h.relic', 'h.scroll', 'h.chest']) assert.ok(f.includes(k), k);
});
