// The thirteen weeks of a season on paper: node art-src/balance/season73.mjs. When does each player earn the seals and the goals of halls73.ts?
// The numbers of the halls and goals are read from src/halls73.ts; power by week comes from sim.mjs (v96, mode far) run for 91 days, the middle of each week, and what a player
// does in a day from the same three habits: 5, 12 and 24 runs. A hall is won in the first week whose power reaches what it asks, so skill is left out.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/halls73.ts', import.meta.url), 'utf8'), take = re => (0, eval)(`(${src.match(re)[1]})`);
const ASK = take(/export const ASK[^=]*= (\[\[.*?\]\]);/s), SEAL = take(/export const SEAL = (\[.*?\]);/s), STEP = take(/export const STEP = (\[.*?\]);/s);
const GOALS = [...src.matchAll(/id: '(\w+)', name: [^\n]*steps: (\[[^\]]*\])/g)].map(m => [m[1], JSON.parse(m[2])]);
const POWER = { casual: [356, 474, 502, 589, 651, 682, 722, 759, 816, 836, 929, 952, 976], daily: [414, 526, 606, 755, 841, 961, 997, 1025, 1051, 1129, 1161, 1196, 1231], keen: [440, 581, 695, 884, 976, 1120, 1178, 1252, 1353, 1456, 1532, 1616, 1692] };
/** A day of each player: [casual, daily, keen]. */
const DAY = { rooms: [70, 185, 380], guards: [1.2, 3.4, 7], faces: [.08, .15, .25], minutes: [1.5, 5, 10], arena: [.6, 1.9, 3], raids: [3.5, 13, 26], forged: [2.5, 8, 15], levels: [.7, 1.4, 1.8], strikes: [.7, 1.4, 1.6], cups: [.15, .5, .8], gifts: [.4, .8, 1], days: [.4, .8, .95] };
let bad = 0;
Object.entries(POWER).forEach(([who, pow], w) => {
  const seals = pow.map((p, i) => ASK.slice(0, i + 1).reduce((s, a) => s + a.filter(x => p >= x).length, 0));
  const done = GOALS.map(([id, st]) => [id, st.map(n => Math.ceil(n / DAY[id][w]))]), steps = done.flatMap(([, d]) => d).filter(d => d <= 91), all = Math.max(...done.map(([, d]) => d[3]));
  const inf = done.reduce((s, [, d]) => s + d.reduce((q, x, i) => q + (x <= 91 ? STEP[i].inf : 0), 0), 0), glass = done.reduce((s, [, d]) => s + d.reduce((q, x, i) => q + (x <= 91 ? STEP[i].glass : 0), 0), 0);
  let sInf = 0, lau = 0; ASK.forEach(a => a.forEach((x, k) => { if (pow[12] >= x) { sInf += SEAL[k].inf; lau += SEAL[k].laurels; } }));
  console.log(`${who}: seals by week ${seals.join(' ')}; goal steps ${steps.length} of 48, by day 7: ${steps.filter(d => d <= 7).length}, day 30: ${steps.filter(d => d <= 30).length}; influence ${inf} + ${sInf}, a week ${Math.round((inf + sInf) / 13)}; Minisol ${glass}; Laurels ${lau}; last goal on day ${all}`);
  for (const [id, d] of done) console.log(`   ${id.padEnd(8)}${d.map(x => x <= 91 ? `d${x}` : '-').join('  ')}`);
  if (who === 'keen' && (all < 75 || seals[11] >= 39)) bad++;
});
if (bad) { console.log('A keen player is done too early.'); process.exitCode = 1; }
