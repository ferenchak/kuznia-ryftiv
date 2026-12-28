import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const t = f => readFileSync(`src/${f}`, 'utf8');
test('v153: a lack is never an orange button, and a raid at home comes before a hire', () => {
  const s = t('raids57.ts'); assert.match(s, /class="btn big" data-tab="squad"/); assert.match(s, /raids\(\)\.some\(back\) \? '' : 'primary'\} big" data-tab="market"/);
});
test('v153: one press takes every prize a bar has ready; a finished week says so and offers no way on', () => {
  const s = t('main.ts'); assert.match(s, /for \(const j of \[i, \.\.\.\(\(k === 'w' \? weekNow\(\) : monthNow\(\)\)\?\.steps/); assert.match(s, /w\.steps\.every\(s => s\.got\) \? \{ done: 'All taken' \}/);
});
