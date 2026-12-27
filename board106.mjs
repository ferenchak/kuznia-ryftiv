// v106: the hundred strongest bases. What counts is the power of a base's five strongest numbered heroes as the server believes it (saves.mjs, `five`):
// the record must know each number as the base's own, a save that grew faster than playing allows counts with its last honest power, and a
// base can not stand higher than its days allow (ROOM), so a save written by hand gains nothing over playing. A base is shown by a name made from its code, never by
// a name somebody typed, and the list says nothing of who plays it. Only bases played in the last thirty days stand in it.
//   GET /api/board          the hundred, and how many bases are counted
//   GET /api/board?g=<code> the same, with the place of this base
export const TOP = 100, FRESH = 30 * 864e5;
/** The most a base may show: at the start, and more for each day since its first save. The keenest player of the simulation gains about 110 a day. */
export const ROOM = { start: 600, day: 200 };
const room = x => ROOM.start + ROOM.day * Math.max(0, x.at - (x.first ?? x.at)) / 864e5;
const NAMES = [32, 24]; // the two lists of src/names61.ts
export const nameOfBase = g => [parseInt(g.slice(0, 4), 16) % NAMES[0], parseInt(g.slice(4, 8), 16) % NAMES[1]];
/** What a base brings to the list, or null when it has no hero the server believes in. */
export function rowOf(x) {
  const five = Object.entries(x?.five ?? {}).filter(([, p]) => Number.isFinite(p) && p > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5);
  return five.length ? { score: Math.round(Math.min(room(x), five.reduce((a, [, p]) => a + p, 0))), hid: five[0][0], n: five.length, at: x.at } : null;
}
/** `each(f)` calls f(base, its save's face) for every base on the disk, without holding the server. */
export function openBoard({ each, now = Date.now, keep = 30_000 }) {
  const rows = new Map(); let ready = null, sorted = null, when = 0;
  const put = (g, x) => { const r = x && rowOf(x), was = rows.get(g); if (r) { if (!was || was.at <= r.at) rows.set(g, r); } else if (rows.delete(g)) sorted = null; };
  const list = () => { const t = now(); if (!sorted || t - when > keep) { when = t; sorted = [...rows].filter(([, r]) => t - r.at < FRESH).sort((a, b) => b[1].score - a[1].score || a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1)); } return sorted; };
  async function view(g) {
    await (ready ??= each((b, x) => { if (!rows.has(b)) put(b, x); }).catch(e => { ready = null; throw e; })); const all = list(), show = ([b, r], i) => ({ place: i + 1, name: nameOfBase(b), hid: r.hid, score: r.score, n: r.n, ...(b === g ? { you: true } : {}) }), i = g ? all.findIndex(([b]) => b === g) : -1;
    return { bases: all.length, top: all.slice(0, TOP).map(show), ...(i >= 0 ? { you: show(all[i], i), need: i >= TOP ? all[TOP - 1][1].score - all[i][1].score + 1 : 0 } : {}) };
  }
  return { put, view };
}
