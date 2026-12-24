// Joins the translators' files: src/lang/<code>/<part>.json, the same names as in en/. A language is offered in the game once every
// interface text (ui-…) has a translation; the story parts may follow later and stay English until then.
// For a translator: take en/<part>.json, write <code>/<part>.json with the same keys and your text as the value (en holds the modules a text
// comes from there). Every hole {0} of the English text has to be in yours, in any order. Counting: {0|герой|герої|героїв} are the forms
// one|few|many (uk, pl) or one|other (the rest); {-|…} takes the last number standing in front on the screen, one form more is for the word
// alone. Names of people, places, guilds and monsters stay as they are. A text left out or empty stays English.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const HERE = import.meta.dirname, PART = /^(ui|story|sayings)-\d+\.json$/;
export const partsOf = code => { const d = join(HERE, code); return existsSync(d) ? Object.fromEntries(readdirSync(d).filter(f => PART.test(f)).sort().map(f => [f.slice(0, -5), JSON.parse(readFileSync(join(d, f), 'utf8'))])) : {}; };
/** One book of everything translated; what is not is left out. */
export function bookOf(code) { const b = {}; for (const p of Object.values(partsOf(code))) for (const [k, v] of Object.entries(p)) if (v) b[k] = v; return b; }
export function missing(code, only = '') { const b = bookOf(code), out = []; for (const [p, o] of Object.entries(partsOf('en'))) if (p.startsWith(only)) for (const k of Object.keys(o)) if (!b[k]) out.push(k); return out; }
export const codes = () => readdirSync(HERE, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== 'en' && /^[a-z]{2}$/.test(d.name)).map(d => d.name);
export const complete = () => codes().filter(c => { const n = Object.entries(partsOf('en')).filter(([p]) => p.startsWith('ui')).reduce((a, [, o]) => a + Object.keys(o).length, 0); return missing(c, 'ui').length <= n * 0.02; });
/** The Vite plugin: `virtual:rf-langs` knows the finished languages, each is a file of its own. */
export const langs = () => ({ name: 'riftforge-langs',
  resolveId: id => (id.startsWith('virtual:rf-lang') ? `\0${id}` : undefined),
  load(id) {
    if (id === '\0virtual:rf-langs') return `export const load = { ${complete().map(c => `${c}: () => import('virtual:rf-lang-${c}')`).join(', ')} };`;
    const m = /^\0virtual:rf-lang-([a-z]{2})$/.exec(id); return m ? `export default JSON.parse(${JSON.stringify(JSON.stringify(bookOf(m[1])))});` : undefined;
  } });
