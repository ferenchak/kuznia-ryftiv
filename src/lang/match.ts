// v55: finds the words of another language for an English text that is already on the screen. No page and no document in here (tested in
// tests/lang55.test.mjs). A book is { English: translation }. "{0}" is a hole: whatever stood there comes back, translated if it can be.
// Counting: {0|герой|герої|героїв} picks the form for the number in hole 0; {-|…} for the last number before this text on the screen
// (one form more at the end is for the word on its own, with no number in front).
export type Book = Record<string, string>;
/** A name the player typed: these marks (invisible) go round it, and it comes back as it is, also when it is a word of the game ("Forge"). */
export const asIs = (s: string) => (s ? `\u2060${s}\u2060` : s);
const OWN = /\u2060([^\u2060]*)\u2060/g, MARK = 0xe000, MARKS = /[\ue000-\ue0ff]/g;
/** How a language joins known pieces, where not like English; and 1st, 2nd, 3rd. */
const JOIN: Record<string, { colon?: string; comma?: string; stop?: string; gap?: string; q?: [string, string]; and?: string }> = { fr: { colon: '\u00a0: ', q: ['«\u00a0', '\u00a0»'] }, uk: { q: ['«', '»'] }, es: { q: ['«', '»'] }, de: { q: ['„', '“'] }, pl: { q: ['„', '”'] }, zh: { colon: '：', comma: '，', stop: '。', gap: '', and: '和' }, ja: { colon: '：', comma: '、', stop: '。', gap: '', and: 'と' } };
const NTH: Record<string, (n: string) => string> = { uk: n => `${n}-${/^[78]$/.test(n) ? 'ме' : 'те'}`, fr: n => (n === '1' ? '1er' : `${n}e`), it: n => `${n}º`, es: n => `${n}.º`, pl: n => `${n}.`, de: n => `${n}.`, zh: n => `第${n}`, ja: n => `第${n}`, pt: n => `${n}º`, tr: n => `${n}.` };
interface Pat { key: string; to: string; holes: number[]; size: number; re?: RegExp }
/** The plural forms a language writes down, in this order; what Intl says beyond them takes the form behind the arrow. */
const FORMS: Record<string, string[]> = { uk: ['one', 'few', 'many'], pl: ['one', 'few', 'many'] }, ELSE: Record<string, number> = { uk: 1, pl: 1 };
const HOLE = /\{(\d+)\}/g, WORD = /[A-Za-z][A-Za-z']*/g, MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December', DAYS = 'Mon|Tue|Wed|Thu|Fri|Sat|Sun';
const DATE = new RegExp(`^(\\d{1,2}) (${MONTH})(?: (\\d{4}))?$`), WEEKDAY = new RegExp(`^(${DAYS}),? (\\d{1,2})$`);
const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const numberIn = (t: string) => { const s = t.replace(/(\d)[\u00a0\u202f](?=\d{3})/g, '$1'), m = /-?\d[\d,]*(?:\.\d+)?(?=\D*$)/.exec(s); return m ? { n: Number(m[0].replace(/,/g, '')), big: /^\s*[kKmM]/.test(s.slice(m.index + m[0].length)) } : null; };

const LIMIT = 1200;
const SENTENCE = /(?<=[.!?]["”’]?)\s+(?=[A-Z“"\d+])/;
const PAIRS = 'Rune [Hh]acker|Field [Mm]edic|Tunnel [Ss]cout|Rift [Bb]one|Silver [Tt]hread|Tide [Pp]earl', COUNT = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], NUMBER = `(\\d[\\d.,]*(?:[kKmM%]|st|nd|rd|th)?|(?:${COUNT.slice(2).join('|')})(?![a-z])|(?:${COUNT.slice(2).map(x => x[0].toUpperCase() + x.slice(1)).join('|')})(?![a-z]))`;
/** The key as a pattern. A hole behind a sign, in front of the "s" of seconds or in front of a counted word only takes a number; a class of two words stays one piece. */
const pattern = (key: string, to: string) => { const count = /^\{0\} (?:of (?:\{1\}|\d+)|(?:Common|Uncommon|Rare|Mythic|Legendary)(?: ore)?|Minisol|[Dd]ust|Rift Dust|[Gg]old|energy|Laurels|Guild keys?)$/.test(key), x = key.split(/(\{\d+\})/); return new RegExp(`^${x.map((t, i) => (i % 2 ? (count || /[+×−]$/.test(x[i - 1]) || (/^[a-z]{1,2}$/.test(x[i + 1]) && i === x.length - 2) || to.includes(`${t.slice(0, -1)}|`) ? NUMBER : `(${PAIRS}|.*?)`) : safe(t))).join('')}$`, 's'); };
/** "Bor, of the Lost Street", "TR-6, the Wall": people keep their names. */
const PERSON = /^[A-Z][\w'’-]*(?: [A-Z][\w'’-]*){0,2}, (?:the|of the|who|Who|from(?: the)?|with the) (?:[A-Z][\w'’-]*|[a-z]{2,3})(?: (?:[A-Z][\w'’-]*|[a-z]{2,3}))*$/;

export function matcher(lang: string, book: Book) {
  const exact = new Map<string, string>(), low = new Map<string, string>(), byWord = new Map<string, Pat[]>(), any: Pat[] = [], memo = new Map<string, string>(), rules = new Intl.PluralRules(lang), forms = FORMS[lang] ?? ['one', 'other'];
  const pats: { p: Pat; w: string[] }[] = [], often = new Map<string, number>();
  for (const [k0, t0] of Object.entries(book)) {
    const names = [...new Set(k0.match(/\{[a-z]+\}/g) ?? [])], hole = (t: string) => t.replace(/\{[a-z]+\}/g, n => (names.includes(n) ? `{${90 + names.indexOf(n)}}` : n)); // the letters write {hero}, {gold}
    const key = names.length ? hole(k0) : k0, to = names.length ? hole(t0) : t0; if (!to || /^\{\d+\}$/.test(key)) continue; if (!key.includes('{')) { exact.set(key, to); const l = key.toLowerCase(); if (!low.has(l)) low.set(l, to); continue; }
    const holes = [...key.matchAll(HOLE)].map(m => +m[1]), bones = key.replace(HOLE, '\u0001'), w = [...new Set((bones.match(/[^\s]*\u0001[^\s]*|[A-Za-z][A-Za-z']*/g) ?? []).filter(x => !x.includes('\u0001')))];
    for (const x of w) often.set(x, (often.get(x) ?? 0) + 1); pats.push({ p: { key, to, holes, size: bones.replace(/[\u0001\s]/g, '').length }, w });
  }
  for (const { p, w } of pats) { const best = w.sort((a, b) => often.get(a)! - often.get(b)!)[0]; if (!best) any.push(p); else { const l = byWord.get(best); if (l) l.push(p); else byWord.set(best, [p]); } }
  const form = (s: string, list: string[]) => { const q = numberIn(s); if (!q) return s ? list[forms.length - 1] ?? list[list.length - 1] : list[forms.length] ?? list[0]; const i = q.big ? forms.length - 1 : forms.indexOf(rules.select(Math.abs(q.n))); return list[i >= 0 ? Math.min(i, list.length - 1) : ELSE[lang] ?? list.length - 1]; };
  const month = (d: string, m: string, y?: string) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' as const } : {}) }).format(new Date(Date.UTC(+(y ?? 2024), MONTH.split('|').indexOf(m), +d, 12)));

  let work = 0; const none = new Set<string>(), J = JOIN[lang] ?? {}, gap = J.gap ?? ' ';
  /** `look` with a limit: the same piece is not tried twice, and a long unknown text gives up instead of holding the frame. */
  function find(s: string, depth: number): string | null { const k = `${depth}${s}`; if (work > LIMIT || none.has(k)) return null; const r = look(s, depth); if (r === null) none.add(k); return r; }
  /** The translation of one trimmed text, or null when the book has none. `{-|…}` is still in it. */
  function look(s: string, depth: number): string | null {
    const e = exact.get(s); if (e !== undefined) return e; if (!/[A-Za-z]/.test(s)) return s;
    const q = /^“([^“”]+)”$/.exec(s), qt = q && find(q[1], depth + 1); if (qt) return `${(J.q ?? '“”')[0]}${qt}${(J.q ?? '“”')[1]}`;
    const o = /^(\d+)(?:st|nd|rd|th)$/.exec(s); if (o) return NTH[lang]?.(o[1]) ?? s;
    const d = DATE.exec(s); if (d) return month(d[1], d[2], d[3]); const wd = WEEKDAY.exec(s); if (wd) return new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(new Date(Date.UTC(2024, 0, 1 + DAYS.split('|').indexOf(wd[1]), 12))) + ` ${wd[2]}`;
    const lo = low.get(s.toLowerCase()); if (lo !== undefined) return /^[a-z]/.test(s) ? (lang === 'de' && !/^(?:un)?common$|^rare$|^mythic$|^legendary$/.test(s) ? lo : lo[0].toLowerCase() + lo.slice(1)) : /^[A-Z]/.test(s) ? lo[0].toUpperCase() + lo.slice(1) : lo;
    const dot = /^(.*[A-Za-z%)])([.:!?…])$/s.exec(s), de = dot && exact.get(dot[1]); if (de) return de + stop(dot[2]);
    if (depth > 4) return null;
    const it = /^(?:He|She|It) ([a-z].*)$/s.exec(s); if (it) { const r = exact.get(it[1][0].toUpperCase() + it[1].slice(1)); if (r) return r; } // "He has a scar …" is "Has a scar …" with the hero in front
    const list: Pat[] = []; for (const w of new Set(s.match(WORD) ?? [])) { const l = byWord.get(w); if (l) list.push(...l); } list.push(...any); list.sort((a, b) => b.size - a.size);
    if (PERSON.test(s)) return depth ? s : null;
    let spare: string | null = null, split: string | null | undefined; const cut2 = () => { if (depth >= 3) return null; const c = /^([A-Z][^:.]*): ([^:]+)$/.exec(s), c1 = c && exact.get(c[1]), c2 = c1 && find(c[2], depth + 1); if (c2) return `${c1}${J.colon ?? ': '}${c2}`; const l = s.split(SENTENCE); if (l.length < 2) return null; const r = l.map(x => find(x, depth + 1)); return r.every(x => x !== null) ? r.join(gap) : null; };
    for (const p of list) {
      if (++work > LIMIT) return null;
      const m = (p.re ??= pattern(p.key, p.to)).exec(s); if (!m) continue;
      if ((p.size < 12 || /^\{\d+\} \{/.test(p.key)) && !/[.!?] /.test(p.key)) { split ??= cut2(); if (split) return split; } // "Blades for hire. Hire" is two texts, not "{0} for {1}"
      const got: string[] = [], raw: string[] = []; let clean = true, clash = false;
      p.holes.forEach((h, i) => { const c = COUNT.indexOf(m[i + 1].toLowerCase()), v = c > 1 ? String(c) : m[i + 1]; /* "Two" in a hole is 2: a word would need its own form */ if (raw[h] !== undefined) { if (raw[h] !== v) clash = true; return; } raw[h] = v; const t = v.trim(), r = t ? find(t, depth + 1) : ''; if (r === null) { got[h] = v; if (!named(t)) { clean = false; if (t.length > 24) clash = true; } } else got[h] = v.replace(t, () => r.replace(/\{-\|([^}]*)\}/g, (_, f: string) => form('', f.split('|')))); });
      if (clash || (!clean && (spare !== null || p.size < 6))) continue;
      const out = p.to.replace(/\{(\d+)(?:\|([^}]*))?\}/g, (_, h: string, f?: string) => (f === undefined ? got[+h] ?? '' : form(raw[+h] ?? '', f.split('|')))); if (clean) return out; spare = out;
    }
    if (depth < 3) { // several sentences in one text, each known on its own
      const parts = s.split(SENTENCE); if (parts.length > 1) { const all = parts.map(x => find(x, depth + 1)); if (all.every(x => x !== null)) return all.join(gap); }
    }
    if (spare !== null) return spare;
    // Put together from known pieces: "“…”", "40 dust", "Rift Dust, 9,000", "Rich seams: +5% gold from rooms". All of it has to be known.
    const end = /^(.*[^.:,;!?…\s])([.:,;!?…]+)$/s.exec(s); if (end) { const r = find(end[1], depth + 1); if (r !== null) return r + stop(end[2]); } // "Foresight:", "Speed +10%."
    const pre = /^([+×-]?\d[\d.,/]*%?|×) ?([A-Za-z].*)$/.exec(s); if (pre && !pre[2].includes(', ')) { const r = find(pre[2], depth + 1); if (r !== null) return `${pre[1]}${s[pre[1].length] === ' ' ? ' ' : ''}${r.replace(/\{-\|([^}]*)\}/g, (_, f: string) => form(pre[1], f.split('|')))}`; }
    const post = /^([A-Za-z].*?) ([+×-]?\d[\d.,/]*%?)$/.exec(s); if (post) { const r = find(post[1], depth + 1); if (r !== null) return `${r} ${post[2]}`; }
    for (const cut of [/: /, /, /, / and /]) { const l = s.split(cut); if (l.length < 2 || l.length > 14) continue; const got = l.map(x => find(x.trim(), depth + 1) ?? (named(x) ? x : null)); if (got.every(x => x !== null) && got.some((x, i) => x !== l[i])) return got.join(cut.source === ' and ' ? J.and ?? ` ${exact.get('and') ?? 'and'} ` : cut.source === ', ' ? J.comma ?? ', ' : J.colon ?? ': '); }
    const two = /^([A-Za-z]+) ([A-Za-z][A-Za-z ]*)$/.exec(s); if (two) { const a = word(two[1]), b = word(two[2]); if (a && b) return `${a}${J.comma ?? ', '}${lang === 'de' ? b : b[0].toLowerCase() + b.slice(1)}`; } // "Gnome rune hacker"
    return null;
  }
  /** 12,345.6 as this language writes it. */
  const sep = Object.fromEntries(new Intl.NumberFormat(lang).formatToParts(12345.6).map(x => [x.type, x.value])) as Record<string, string>, same = sep.group === ',' && sep.decimal === '.';
  const nums = (s: string) => (same || !/\d[.,]\d/.test(s) ? s : s.replace(/(?<![\w.,])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?!\w|,\d)|(?<![\w.,])\d+\.\d{1,2}(?=[kKmM]?(?!\w|\.\d))/g, m => m.replace(/[,.]/g, c => (c === ',' ? sep.group : sep.decimal))));
  const stop = (e: string) => (J.stop && e === '.' ? J.stop : J.colon && e === ':' ? J.colon.trimEnd() : e);
  const word = (s: string) => exact.get(s) ?? low.get(s.toLowerCase());
  /** A name or a code: nothing to translate, nothing missing. */
  const named = (t: string) => /^(?:[A-Z0-9“"][\w'’“”".-]*,?\s*|(?:of|the|to|and|from)\s+)+$/.test(t) || !/[A-Za-z]{2}/.test(t);
  /** `before` gives the text that stands in front, for {-|…}. */
  return (text: string, before?: () => string): string => {
    const own: string[] = [], src = text.includes('\u2060') ? text.replace(OWN, (_, n: string) => String.fromCharCode(MARK + own.push(n) - 1)) : text;
    if (!/[A-Za-z]/.test(src) || same === false && !(lang in { uk: 1, pl: 1 }) && /^[+−-]?\d[\d.,]*k$/.test(src)) return own.length ? text : nums(src); let r = memo.get(src);
    if (r === undefined) { const t = src.trim(), one = t.replace(/\s+/g, ' '); work = 0; none.clear(); const f = find(one, 0); r = f === null || f === one ? (one.length < 25 ? nums(src) : src) : nums(src.replace(t, () => f.replace(/([\dº])\.\.(?!\.)/g, '$1.'))); if (memo.size > 6000) memo.clear(); memo.set(src, r); }
    if (r.includes('{-|')) r = r.replace(/\{-\|([^}]*)\}/g, (_, f: string) => form(before?.() ?? '', f.split('|')));
    return own.length ? r.replace(MARKS, c => asIs(own[c.charCodeAt(0) - MARK] ?? c)) : r;
  };
}
