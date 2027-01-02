// The balance autopilot: a player of middling skill plays whole floors with the real run code (src/rift.ts), without a picture and as
// fast as the machine allows. Start `npx vite --port 4286` and open /art-src/balance/autopilot.html?debug3d; then, in the page:
//   await window.pilot({ depth: 5, cls: 'hunter', runs: 10 })   ->  { rooms: mean, cleared, level, secs, picks }
// It stands still to shoot, steps out of what it sees coming (one time in six it sees too late), walks to the smith and the caches,
// takes the rarest power on offer and walks past the pale broker. A person dodges better than this: `grace` gives back that share of every blow it survives.
// Only the guardian: open it with ?debug3d&room=20 and give strong: 2.5 for the powers a run would have brought; bossSecs is how long the fight took, hurt how many whole lives it cost.
import { runRift } from '../../src/rift.ts';
import { needPower } from '../../src/rooms.ts';
import { POWERS } from '../../src/data.ts';
import { artsOf } from '../../src/skills.ts';

const KIT = { smith: [1.15, .95, 'bor'], hacker: [.9, 1, 'lira'], hunter: [1, 1.1, 'wren'], oracle: [1, 1, 'vira'], warden: [1.3, .9, 'tor'], medic: [1.1, 1, 'olena'], scout: [.9, 1.15, 'mia'] };
let skew = 0; const now0 = performance.now.bind(performance); performance.now = () => now0() + skew;
const st0 = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => st0(f, ms > 500 ? 0 : ms, ...a);
window.requestAnimationFrame = f => { frames.push(f); return 0; }; const frames = [];
HTMLCanvasElement.prototype.getContext = (g => function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); })(HTMLCanvasElement.prototype.getContext);
const ch = new MessageChannel(), waits = []; ch.port1.onmessage = () => waits.shift()?.();
const breathe = () => new Promise(r => { waits.push(r); ch.port2.postMessage(0); });

export async function once({ depth = 1, cls = 'hunter', power, melee = cls === 'smith' || cls === 'warden', endless, take, grace = .65, strong = 1, twist, short, deep }) {
  const [hp, spd, hid] = KIT[cls], tier = depth < 5 ? 0 : depth < 12 ? 1 : depth < 20 ? 2 : 3;
  const h = { hid, name: hid, cls, art: '', tier, power: power ?? needPower(depth) * strong, hpMul: hp, spdMul: spd, sp: POWERS[hid], startHp: 1, atkMul: 1, crit: 0, aspd: 1, mspd: 1, arts: [] };
  try { h.arts = artsOf({ hid, cls, rarity: tier, id: 'x', name: '', base: 1 }) ?? []; } catch { /* older signature */ }
  delete globalThis.__run; const res = runRift({ hero: h, depth, practice: true, tutorial: false, heartsLeft: 0, keysLeft: 0, enemyArt: () => '', endless, twist, short, deep }); // twist, short: a hall of the season (src/halls73.ts)
  let out = null; res.then(r => { out = r; });
  while (!globalThis.__run) await breathe(); const R = globalThis.__run, root = document.querySelector('.holdrun'), dt = 1 / 40;
  let think = 0, mx = 0, my = 0, spot = 0, room = -1, guard = 0, late = false, bossT = 0, bossHurt = 0, was = 0, side = 0, sideT = 0;
  while (!R.done && guard < 60 * 40 * 40) { // v158: only steps of the clock count, not the waits for a card
    const over = root.querySelector('.hr-over');
    if (!over.hidden && over.firstElementChild) {
      skew += 1000; const cards = [...over.querySelectorAll('.hr-card')], walk = over.querySelector('.hr-walk'), heal = over.querySelector('.hr-heal');
      if (walk) walk.click(); else if (heal) (R.P.hp < R.P.max * .8 ? heal : over.querySelector('.hr-up') ?? heal).click();
      else if (cards.length) { const r = c => +(c.className.match(/\br(\d)/)?.[1] ?? 0), top = Math.max(...cards.map(r)), best = cards.filter(c => r(c) === top); (take?.(cards) ?? best[Math.floor(Math.random() * best.length)]).click(); }
      else await breathe();
      if (!over.hidden) await breathe(); continue;
    }
    if (R.paused) { await breathe(); continue; }
    if (R.room !== room) { room = R.room; spot = 0; }
    if ((think -= dt) <= 0) {
      think = .12 + Math.random() * .06; late = Math.random() < 1 / 6; const P = R.P, foes = R.enemies.filter(e => !e.dead);
      const v = 260 * spd, risk = (x, y) => { let k = 0; const px = P.x + x * v * .4, py = P.y + y * v * .4;
        for (const s of R.shots) if (s.foe) { for (const t of [.1, .25, .4, .55]) { const q = Math.min(1, t / .4), d = Math.hypot(s.x + s.vx * t - (P.x + (px - P.x) * q), s.y + s.vy * t - (P.y + (py - P.y) * q)); if (d < 34) k += 3 * (1 - d / 60); } }
        for (const z of R.haz) if (z.t < .9 && Math.hypot(z.x - px, z.y - py) < z.r + 16) k += 4;
        for (const z of R.spills ?? []) if (z.k !== 'web' && Math.hypot(z.x - px, z.y - py) < z.r + 14) k += 1.5;
        for (const z of R.saws ?? []) for (const t of [.15, .4]) if (Math.hypot(z.x + z.vx * t - px, z.y + z.vy * t - py) < z.r + 26) k += 2.5; // v133: a running gear
        for (const e of foes) if (e.chan === 'bellows') { const dx = px - e.x, dy = py - e.y, d = Math.hypot(dx, dy) || 1; if (d < 420 && (dx * e.vx + dy * e.vy) / d > .75) k += 3; } else if (e.chan === 'beat' && Math.hypot(px - e.x, py - e.y) < 210) k += 3;
        for (const e of foes) { if (e.air && e.tx !== undefined && Math.hypot(e.tx - px, e.ty - py) < 110) k += 4; const d = Math.hypot(e.x - px, e.y - py); if (d < e.d.r + 34) k += 2.5; if (e.intent && e.vx !== undefined && !['shot', 'triple', 'spread', 'burst'].includes(e.intent) && d < 190) { const l = Math.hypot(e.vx, e.vy) || 1, ax = (px - e.x) * e.vx / l + (py - e.y) * e.vy / l, off = Math.abs((px - e.x) * -e.vy / l + (py - e.y) * e.vx / l); if (e.intent === 'slam' ? d < 130 : ax > 0 && off < 44) k += 3; } if (e.fuse && d < 110) k += 4; if (!melee && d < 110) k += .8; }
        if (px < 70 || px > 2 * R.spot.x - 70) k += 1.2; if (py < 190) k += 1.5; return k; };
      let bx = 0, by = 0;
      if (R.open || ['rest', 'treasure'].includes(R.kind)) { const go = ['rest', 'treasure'].includes(R.kind) && spot < 60 ? (spot++, R.spot) : { x: R.spot.x, y: 60 }; const d = Math.hypot(go.x - P.x, go.y - P.y) || 1; if (go !== R.spot || d > 60) { bx = (go.x - P.x) / d; by = (go.y - P.y) / d; } }
      else if (foes.length) {
        const stay = late ? 0 : risk(0, 0);
        if (stay > .7) { let bk = stay - .2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = risk(Math.cos(a), Math.sin(a)); if (k < bk) { bk = k; bx = Math.cos(a); by = Math.sin(a); } } }
        else if (melee) { const e = foes.reduce((a, b) => Math.hypot(a.x - P.x, a.y - P.y) < Math.hypot(b.x - P.x, b.y - P.y) ? a : b), d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 78 + e.d.r) { bx = (e.x - P.x) / d; by = (e.y - P.y) / d; } }
        if (P.spT <= 0 && foes.length > 1) R.sup();
      }
      // a pillar in the way: round it
      if ((bx || by) && Math.abs(P.x + P.y * 7 - was) < 6) { side = side ? -side : Math.random() < .5 ? -1 : 1; sideT = .6; } was = P.x + P.y * 7;
      if (sideT > 0) { sideT -= .15; bx = side; by *= .5; } else if (R.open) side = 0;
      mx = bx; my = by;
    }
    guard++; const hp0 = R.P.hp; R.joy(mx, my); R.tick(dt); if (R.enemies.some(e => e.d.boss && !e.dead)) { bossT += dt; if (R.P.hp < hp0) bossHurt += (hp0 - R.P.hp) / R.P.max; } if (R.P.hp < hp0 && R.P.hp > 0) R.P.hp += (hp0 - R.P.hp) * grace; if (guard % 400 === 0 || ['treasure'].includes(R.kind) && guard % 20 === 0) await breathe();
  }
  const lvl = R.level; if (!R.done) root.querySelector('#hr-leave')?.click(); for (let i = 0; !out && i < 1e5; i++) await breathe(); frames.length = 0; if (!out) return { rooms: R.room - 1, cleared: false, level: lvl, bossT, bossHurt, secs: 0, picks: [] }; return { rooms: out.rooms, cleared: out.floorCleared, level: lvl, bossT, bossHurt, secs: out.seconds, picks: out.picks };
}
window.pilot = async ({ runs = 6, ...o }) => { const a = []; for (let i = 0; i < runs; i++) a.push(await once(o)); const m = f => +(a.reduce((s, x) => s + f(x), 0) / runs).toFixed(2); return { rooms: m(x => x.rooms), cleared: m(x => +x.cleared), level: m(x => x.level), secs: m(x => x.secs), met: a.filter(x => x.bossT).length, bossSecs: m(x => x.bossT), hurt: m(x => x.bossHurt), all: a.map(x => x.rooms).join(' '), picks: a.map(x => x.picks) }; };
window.ready = true;
