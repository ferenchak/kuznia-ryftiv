// node src/lang/extract.mjs          collects every text the game can show and files it for the translators
// node src/lang/extract.mjs --check  only says what is missing and what is no longer used; changes nothing
//
// It reads src/*.ts with the TypeScript compiler. A template becomes whole sentences: tags cut it, ${…} becomes {0}, {1}, and a choice
// between two texts (n > 1 ? 'heroes' : 'hero') becomes two sentences. The list goes to en/ in files of about 300, by what it is:
// ui-… is the interface, story-… the tale, sayings-… what people say aloud. A second run only adds new texts, at the end; a text stays in
// its file for ever, so work in the languages is never moved or lost. Texts gone from the code are listed in unused.json, not deleted.
import ts from 'typescript';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HERE = import.meta.dirname, SRC = join(HERE, '..'), PART = 300;
const STORY = new Set(['chronicle-words', 'chronicle', 'data-letters', 'tale', 'storyplayer', 'peopletext', 'ties', 'thirty', 'tales158']), SAYINGS = new Set(['voicetext', 'storyvoice']);
/** No text for players in these. */
const SKIP = new Set(['analytics', 'fx', 'cast.worker', 'names61']);
const QUIET = new Set(['track', 'querySelector', 'querySelectorAll', 'closest', 'getElementById', 'addEventListener', 'removeEventListener', 'matches', 'matchMedia', 'getItem', 'setItem', 'removeItem', 'seeded', 'log', 'warn', 'error', 'sfx', 'add', 'remove', 'toggle', 'contains', 'has', 'get', 'set', 'append', 'getContext', 'createElement', 'createElementNS', 'setProperty', 'getPropertyValue', 'Event', 'CustomEvent', 'URL', 'RegExp', 'includes', 'startsWith', 'endsWith', 'indexOf', 'split', 'replace', 'replaceAll', 'join', 'toLocaleString', 'fetch', 'Worker', 'ART', 'img', 'load', 'play', 'preload', 'removeAttribute', 'getAttribute', 'hasAttribute', 'insertAdjacentHTML#0', 'setAttribute', 'heroCut', 'Color', 'Error', 'shaderMaterial', 'read', 'ask', 'svg']);
const ATTR = /(?:^|\s)(aria-label|title|placeholder|alt|data-max|data-why|aria-valuetext|aria-roledescription)="([^"]*)"/g;
const BREAK = '\u0003', NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', times: '×', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', mdash: '—', ndash: '–', minus: '−', middot: '·', rarr: '→', larr: '←' };
const plainText = s => s.replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : NAMED[e] ?? m));

const files = readdirSync(SRC).filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts') && !SKIP.has(f.slice(0, -3))).map(f => [f.slice(0, -3), join(SRC, f)]);
files.push(['tale', join(SRC, '../shared/night.mjs')]);
const trees = files.map(([name, f]) => [name, ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true)]);
/** Every word used as a class in the style sheets: a string made only of these is a class list, not a text. */
const classes = new Set(readdirSync(SRC).filter(f => f.endsWith('.css')).flatMap(f => [...readFileSync(join(SRC, f), 'utf8').matchAll(/\.([a-z][\w-]*)/gi)].map(m => m[1])));

// ---------- which functions give back markup ----------
const markup = new Set(['svg', 'img', 'icon', 'glyph', 'resIcon']), own = new Map(), brought = new Map(), isStr = n => ts.isStringLiteralLike(n) || ts.isTemplateExpression(n);
const bare = n => { while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isSatisfiesExpression?.(n))) n = n.expression; return n; };
const firstText = n => { n = bare(n); if (!n) return ''; if (ts.isStringLiteralLike(n)) return n.text; if (ts.isTemplateExpression(n)) return n.head.text; if (ts.isConditionalExpression(n)) return firstText(n.whenTrue) || firstText(n.whenFalse); if (ts.isBinaryExpression(n)) return firstText(n.left); return ''; };
for (const [mod, sf] of trees) { own.set(mod, own.get(mod) ?? new Set()); brought.set(mod, new Set(sf.statements.filter(ts.isImportDeclaration).flatMap(i => i.importClause?.namedBindings?.elements?.map(e => e.name.text) ?? []))); const see = n => {
  const name = n.name && ts.isIdentifier(n.name) ? n.name.text : '';
  const body = ts.isVariableDeclaration(n) || ts.isPropertyAssignment(n) ? bare(n.initializer) : ts.isFunctionDeclaration(n) ? n : null;
  if (name && body) { const f = ts.isArrowFunction(body) || ts.isFunctionExpression(body) || ts.isFunctionDeclaration(body) ? body.body : body; let t = '';
    if (f && ts.isBlock(f)) f.forEachChild(function q(x) { if (ts.isReturnStatement(x) && x.expression) t ||= firstText(x.expression).trim(); else if (!ts.isArrowFunction(x) && !ts.isFunctionExpression(x)) x.forEachChild(q); }); else t = firstText(f).trim();
    if (t.startsWith('<')) { own.get(mod).add(name); if (!ts.isPropertyAssignment(n) || ts.isArrowFunction(body)) markup.add(name); } }
  n.forEachChild(see); }; see(sf); }
const lastName = e => (ts.isPropertyAccessExpression(e) ? e.name.text : ts.isIdentifier(e) ? e.text : ts.isCallExpression(e) || ts.isNewExpression(e) ? lastName(e.expression) : ts.isElementAccessExpression(e) ? lastName(e.expression) : '');

/** Does this piece of code give markup? By its name: made in this file, brought in from another, or called on an object. */
const isMarkup = n => { const e = ts.isCallExpression(n) ? n.expression : n; if (ts.isIdentifier(e)) return own.get(file).has(e.text) || (brought.get(file).has(e.text) && markup.has(e.text)) || ['svg', 'img'].includes(e.text); return ts.isCallExpression(n) && ts.isPropertyAccessExpression(e) && markup.has(e.name.text) && !['name', 'text', 'say', 'line'].includes(e.name.text); };
// ---------- one text, all the ways it can read ----------
/** Pieces of a text: strings as they are, holes by the code in them. `rest` gets what must be looked into on its own. */
function ways(n, rest, depth = 0) {
  n = bare(n); if (depth > 12) { rest.push(n); return [[{ h: '?' }]]; }
  if (ts.isStringLiteralLike(n)) return [[n.text]];
  if (n.kind === ts.SyntaxKind.NullKeyword || ts.isIdentifier(n) && n.text === 'undefined') return [['']];
  if (ts.isTemplateExpression(n)) {
    let parts = n.templateSpans.map(s => { const more = []; return { s, more, w: ways(s.expression, more, depth + 1) }; }); const size = () => parts.reduce((a, p) => a * p.w.length, 1);
    while (size() > 24) { const big = parts.filter(p => p.w.length > 1).sort((a, b) => b.w.length - a.w.length)[0]; big.w = [[{ h: big.s.expression.getText() }]]; big.more = [big.s.expression]; }
    let out = [[n.head.text]]; for (const p of parts) { rest.push(...p.more); out = out.flatMap(a => p.w.map(w => [...a, ...w, p.s.literal.text])); } return out;
  }
  if (ts.isConditionalExpression(n)) { look(n.condition); return [...ways(n.whenTrue, rest, depth + 1), ...ways(n.whenFalse, rest, depth + 1)]; }
  if (ts.isBinaryExpression(n)) {
    const op = n.operatorToken.kind; if (op === ts.SyntaxKind.PlusToken) { const s = []; const l = ways(n.left, s, depth + 1), r = ways(n.right, s, depth + 1); if ([...l, ...r].some(w => w.some(p => typeof p === 'string')) && l.length * r.length <= 24) { rest.push(...s); return l.flatMap(a => r.map(b => [...a, ...b])); } }
    if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) return [...ways(n.left, rest, depth + 1), ...ways(n.right, rest, depth + 1)];
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) { look(n.left); return [[''], ...ways(n.right, rest, depth + 1)]; }
  }
  if (ts.isElementAccessExpression(n)) { const o = bare(n.expression), list = ts.isArrayLiteralExpression(o) ? o.elements : ts.isObjectLiteralExpression(o) ? o.properties.map(p => p.initializer).filter(Boolean) : null; if (list?.length && list.length <= 12 && list.every(e => isStr(bare(e)) || ts.isConditionalExpression(bare(e)))) return list.flatMap(e => ways(e, rest, depth + 1)); }
  rest.push(n); const c = ts.isCallExpression(n) ? lastName(n.expression) : ts.isIdentifier(n) || ts.isPropertyAccessExpression(n) ? lastName(n) : '';
  if (isMarkup(n)) return [[BREAK]]; if (c === 'join' && ts.isCallExpression(n)) { let q = false; const see = x => { if (isStr(x) && firstText(x).includes('<')) q = true; if (x !== n && isMarkup(x)) q = true; x.forEachChild(see); }; see(n); if (q) return [[BREAK]]; }
  return [[{ h: n.getText() }]];
}

const found = new Map(); let file = '', homes = false; // homes: "place|what is said of it", and a place keeps its name
const add = (s, sure) => {
  if (s.includes('|') && (STORY.has(file) || SAYINGS.has(file)) && !/[<{]/.test(s)) { const l = s.split(/[|\n]/); (homes ? l.slice(1) : l).forEach(t => add(t, true)); return; } // a list written as one string
  s = plainText(s).replace(/\s+/g, ' ').trim(); if (!s) return; const words = s.replace(/\{\d+\}/g, ' '); if (!/[A-Za-z]{2}/.test(words) && !/(^|[^A-Za-z])[a-z]($|[^A-Za-z])/.test(words)) return;
  if (!sure) { // a string that may be a name in the code
    if (/^[^A-Z]*$/.test(s) && (!/ /.test(s) || words.split(' ').every(w => !w || classes.has(w) || /[-_#:.=]/.test(w)))) return; if (/^[\w$./#:%{}-]+$/.test(s) && !/^[A-Z][a-z]+$/.test(s) && !/^[A-Z][a-z']+[.!?]?$/.test(s)) return;
    if (/^[A-Z]?[a-z]+[A-Z]\w*$|^(M|m)\d|^[MmLlHhVvCcSsQqTtAaZz\d\s.,-]+$/.test(s) || /^(Arrow|Escape|Enter|Tab|Space|Home|End|Page|Key|Digit|Shift)\w*$/.test(s) || /^(GET|POST|HEAD)$/.test(s)) return;
  }
  if (/^\w+\(\{?\d|\btranslate|\bcubic-bezier|\{\d+\}(px|deg|%) \{|\w \*?= |; *$|[a-z] \* [a-z(.\d]|\w\(\w+\.|scale\(|^[\w-]+=|gl_|vec[234]\b|uniform |varying |\bfloat |precision |#include|=>|\bvar\(|rgba?\(|\d(px|deg|ms|em|vh|vw)\b|url\(|calc\(|ease-|^[\w-]+: ?[\w#-]+;|https?:\/\/|\bsans-serif|image\/|^data:|^application\//.test(s) || /[{};]\s*[\w-]+\s*:/.test(words)) return;
  const e = found.get(s); if (e) e.add(file); else found.set(s, new Set([file]));
};
function cut(way, sure) {
  const ids = []; let s = ''; for (const p of way) s += typeof p === 'string' ? p : `{${ids.includes(p.h) ? ids.indexOf(p.h) : ids.push(p.h) - 1}}`;
  if (/^\s*[\w-]+="/.test(s)) s = `<x ${s}>`; if (/<style|^\s*[.#@][\w-]+[^<]*\{/.test(s)) return; const html = /<\/?[a-z]/i.test(s), again = t => { const m = new Map(); add(t.replace(/\{(\d+)\}/g, (_, d) => `{${m.get(d) ?? m.set(d, m.size).get(d)}}`), sure || html); };
  if (!html) { for (const t of s.split(BREAK)) again(t); return; }
  for (const m of s.matchAll(/<[a-z][^>]*>/gi)) for (const a of m[0].matchAll(ATTR)) again(a[2]);
  if (/^[^<]*>/.test(s)) s = s.replace(/^[^<]*?>/, ''); for (const t of s.replace(/<(br|\/?[a-z])[^>]*(>|$)/gi, BREAK).split(BREAK)) again(t);
}
const SURE = /^(name|label|title|text|line|say|desc|note|what|why|head|body|sub|hint|cta|how|go_|prop|short|by|one|many|unit)$/;
function look(n, sure = false) {
  if (!n) return; if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
  if (ts.isCaseClause(n)) { n.statements.forEach(x => look(x)); return; }
  if (ts.isTaggedTemplateExpression(n)) return;
  if (ts.isVariableDeclaration(n) && n.name.getText() === 'BYNAMES') return; if (ts.isVariableDeclaration(n) && n.name.getText() === 'HOMES') { homes = true; look(n.initializer); homes = false; return; }
  if (ts.isPropertyAssignment(n)) { look(n.initializer, SURE.test(n.name.getText())); return; }
  if (ts.isBinaryExpression(n) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.InKeyword, ts.SyntaxKind.EqualsEqualsToken].includes(n.operatorToken.kind)) { for (const x of [n.left, n.right]) if (!isStr(bare(x))) look(x); return; }
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken) { const k = lastName(n.left); if (/^(className|id|src|href|type|cssText|font|fillStyle|strokeStyle|textAlign|background|transform|cursor|filter|animation|transition)$/.test(k) || /\.(style|dataset)\./.test(n.left.getText())) return; look(n.right, SURE.test(k) || k === 'textContent'); return; }
  if (ts.isElementAccessExpression(n)) { const o = bare(n.expression); if (!ts.isArrayLiteralExpression(o) && !ts.isObjectLiteralExpression(o)) { look(n.expression); if (!isStr(n.argumentExpression)) look(n.argumentExpression); return; } }
  if (ts.isCallExpression(n) || ts.isNewExpression(n)) { const c = lastName(n.expression); look(n.expression); (n.arguments ?? []).forEach((a, i) => { const b = bare(a);
    if (c === 'setAttribute' && i === 1 && /aria-label|title|placeholder/.test(n.arguments[0].getText())) { look(a, true); return; } if (c === 'replace' && i === 1) { look(a); return; } if (QUIET.has(c) && (isStr(b) || ts.isConditionalExpression(b))) { if (ts.isTemplateExpression(b)) b.templateSpans.forEach(s => { if (!isStr(bare(s.expression)) && !ts.isConditionalExpression(bare(s.expression))) look(s.expression); }); return; } look(a); }); return; }
  if (isStr(n) || ts.isConditionalExpression(n) || (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken)) { const rest = []; for (const w of ways(n, rest)) cut(w, sure && !w.some(p => p.h)); for (const r of rest) if (r !== n) look(r); else r.forEachChild(x => look(x)); return; }
  n.forEachChild(x => look(x, sure && (ts.isArrayLiteralExpression(n) || ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isObjectLiteralExpression(n))));
}
for (const [name, sf] of trees) { file = name; look(sf); }
/** Texts the reader above can not see: put together from pieces, or written by the browser. */
const extra = join(HERE, 'extra.json'); if (existsSync(extra)) { file = 'extra'; for (const s of JSON.parse(readFileSync(extra, 'utf8'))) add(s, true); }
const leave = new Set(JSON.parse(existsSync(join(HERE, 'leave.json')) ? readFileSync(join(HERE, 'leave.json'), 'utf8') : '[]')); for (const s of leave) found.delete(s);

// ---------- into the files ----------
const EN = join(HERE, 'en'); mkdirSync(EN, { recursive: true });
const parts = Object.fromEntries(readdirSync(EN).filter(f => /^(ui|story|sayings)-\d+\.json$/.test(f)).sort().map(f => [f.slice(0, -5), JSON.parse(readFileSync(join(EN, f), 'utf8'))])), known = new Set(Object.values(parts).flatMap(Object.keys));
const fresh = [...found].filter(([s]) => !known.has(s)), unused = [...known].filter(s => !found.has(s));
const kind = fs => { const l = [...fs]; return l.every(f => SAYINGS.has(f)) ? 'sayings' : l.every(f => STORY.has(f) || SAYINGS.has(f)) ? 'story' : 'ui'; };
const count = {}; for (const [s, fs] of fresh) { const k = kind(fs); count[k] = (count[k] ?? 0) + 1; }
console.log(`${found.size} texts in the game, ${fresh.length} new ${JSON.stringify(count)}, ${unused.length} no longer used`);
if (process.argv.includes('--check')) { for (const [s, f] of fresh) console.log('new:', [...f].join(','), '|', s); process.exit(fresh.length ? 1 : 0); }
for (const [s, fs] of fresh) { const k = kind(fs); let last = Object.keys(parts).filter(p => p.startsWith(`${k}-`)).at(-1); if (!last || Object.keys(parts[last]).length >= PART) { last = `${k}-${String(+(last?.split('-')[1] ?? 0) + 1).padStart(2, '0')}`; parts[last] = {}; } parts[last][s] = [...fs].join(' '); }
for (const [p, o] of Object.entries(parts)) writeFileSync(join(EN, `${p}.json`), `${JSON.stringify(o, null, 1)}\n`);
writeFileSync(join(HERE, 'unused.json'), `${JSON.stringify(unused, null, 1)}\n`);
