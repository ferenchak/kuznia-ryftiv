// The ten thousand places: which of the forty people every number is. Shared by the game and the server, so both read the
// same list. FROZEN: once a record is open its first line carries placesHash(); changing anything here makes a new world.
// A place is a rarity (0 Common to 4 Legendary) and a number from 1 to SUPPLY[rarity].
export const SUPPLY = [6000, 2500, 1200, 270, 30];
export const SEED = 'riftforge/places/1';
/** the seven Legends: only they are born Legendary */
const LEGENDS = ["kael", "vira", "zoryana", "vovk", "svit", "oles", "alder"];
/** everybody else, with a weight: how many of each rarity's places they hold */
const REST = [["bor", 6], ["lira", 6], ["wren", 6], ["eos", 6], ["tor", 6], ["olena", 6], ["pylyp", 6], ["hnat", 3], ["danka", 3], ["bohdan", 3], ["ruzha", 3], ["sava", 3], ["mia", 3], ["nyx", 2], ["vixen", 2], ["ostap", 2], ["marta", 2], ["yevka", 3], ["taras", 2], ["kit", 6], ["myron", 3], ["lesya", 2], ["yarko", 3], ["bila", 2], ["zina", 3], ["iryna", 2], ["stepan", 6], ["halyna", 2], ["fedir", 6], ["lada", 3], ["ivo", 6], ["orysia", 3], ["mykyta", 2]];

/** A small repeatable generator (cyrb53 seed, mulberry32 steps): the same words always give the same numbers. */
export function rng(words) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < words.length; i++) { const c = words.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  let s = (a ^ (b >>> 7)) >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Exact shares of a supply by weight, the rest to the largest remainders. */
function shares(total, list) {
  const sum = list.reduce((a, x) => a + x[1], 0), out = list.map(([id, w], i) => ({ id, i, n: Math.floor(total * w / sum), r: (total * w / sum) % 1 }));
  let left = total - out.reduce((a, x) => a + x.n, 0);
  for (const x of [...out].sort((p, q) => q.r - p.r || p.i - q.i)) { if (!left) break; x.n++; left--; }
  return out;
}
const TABLE = SUPPLY.map((total, t) => {
  const row = shares(total, t === 4 ? LEGENDS.map(id => [id, 1]) : REST).flatMap(x => Array(x.n).fill(x.id)), r = rng(`${SEED}/${t}`);
  for (let i = row.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [row[i], row[j]] = [row[j], row[i]]; }
  return row;
});
/** The character a number is, or undefined when there is no such place. */
export const hidOf = (t, n) => TABLE[t]?.[n - 1];
/** How many places of a rarity a character holds. */
export const countOf = (hid, t) => TABLE[t].reduce((a, x) => a + (x === hid ? 1 : 0), 0);
/** All numbers of a rarity a character holds. */
export const numbersOf = (hid, t) => TABLE[t].flatMap((x, i) => (x === hid ? [i + 1] : []));
/** The whole list as one text, for hashing. */
export const placesText = () => TABLE.map((row, t) => `${t}:${row.join(',')}`).join('\n');
