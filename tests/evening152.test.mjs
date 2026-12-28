import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const t = f => readFileSync(`src/${f}`, 'utf8');
test('v152: when the fights of the day are used up, nothing in the arena is orange', () => assert.match(t('arena55.ts'), /\$\{left \? 'primary ' : ''\}big ar-go/));
test('v152: the Forge does not lead to a weaker piece than the one in the bag', () => {
  assert.match(t('main.ts'), /weak: itemPower\(bagBest\(who, rec\.slot\) \?\? it\) > itemPower\(it\)/); assert.match(t('forge35.ts'), /f\.equip\?\.weak \? 'primary' : 'ghost'\}" id="stay"/);
});
test("v152: a hero's page has one leading button: the level, the barracks or the way to a run", () => {
  const s = t('squad59.ts'); assert.match(s, /lead = !!short && !c\.why && !job && !roadDue\(h\)/); assert.match(s, /levelBox\(h, !lead && !roadDue\(h\), !roadDue\(h\)\)/); assert.match(s, /\$\{lead \? 'primary' : ''\} big" data-sq="guard"/);
});
