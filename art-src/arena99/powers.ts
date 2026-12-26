// v99: a still of any power in the ring, for looking at all forty side by side. window.shot(hid, seconds) draws one moment.
// Run: npx vite --port 4199, then node art-src/arena99/sheet.cjs <out> [hid,hid]
import '../../src/style.css';
import '../../src/arena59.css';
import '../../src/depth97.css';
import { HEROES } from '../../src/data';
import { fx99, warm99 } from '../../src/fx99';
import { steps5, type Who } from '../../src/powers5';
const SPOT = [[35, 57, .92], [32, 86, 1], [13, 43, .84], [10, 70, .93], [13, 97.5, 1.04]], FOES = ['tor', 'bor', 'nyx', 'wren', 'danka'];
const box = document.createElement('div'); box.className = 'b5'; document.body.append(box);
const WHO: Record<Who, [number, number[]]> = { near: [1, [0]], low: [1, [3]], back: [1, [3]], row: [1, [0, 1]], most: [1, [0, 1, 2]], all: [1, [0, 1, 2, 3, 4]], ready: [1, [2]], me: [0, [-1]], us: [0, [0, 1, 2, 3, 4]], front: [0, [0, 1]], weak: [0, [1]] };
async function shot(hid: string, t: number) {
  const h = HEROES.find(x => x.id === hid)!, tank = ['warden', 'smith'].includes(h.cls), at = tank ? 0 : 3, mine = ['kael', 'ostap', 'eos', 'vixen', 'mia'].map((x, i) => i === at ? hid : x);
  const fig = (id: string, i: number, s: number) => { const [x, y, k] = SPOT[i]; return `<div class="b5-u ${s ? 'foe' : 'me'}" style="--x:${s ? 100 - x : x}%;--y:${y}%;--k:${k};z-index:${Math.round(y)}"><i class="b5-sh"><img src="/img/v47/h/${id}-sm.webp"></i><div class="b5-fig"><img class="b5-cut" src="/img/v47/h/${id}-sm.webp"></div></div>`; };
  box.innerHTML = `<div class="b5-pic"><img src="/img/v59/field.webp"></div><header></header><div class="b5-field">${mine.map((x, i) => fig(x, i, 0)).join('')}${FOES.map((x, i) => fig(x, i, 1)).join('')}<div class="b5-fx"></div></div><footer style="height:206px"></footer>`;
  const f = box.querySelector<HTMLElement>('.b5-field')!, host = box.querySelector<HTMLElement>('.b5-fx')!, figs = [...box.querySelectorAll<HTMLElement>('.b5-fig')]; warm99([{ cls: h.cls, hid }]);
  await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {}))); await new Promise(r => setTimeout(r, 120));
  const foot = (i: number) => { const s = i > 4 ? 1 : 0, [x, y] = SPOT[i % 5]; return { x: (s ? 100 - x : x) / 100 * f.clientWidth, y: y / 100 * f.clientHeight, h: figs[i].offsetHeight, side: s }; };
  const me = foot(at), ids = new Set<number>(); for (const s of steps5(h.cls, hid)) { const [side, l] = WHO[s.who]; for (const i of l) ids.add(side * 5 + (i < 0 ? at : i)); }
  const to = [...ids].map(i => i === at ? me : foot(i)), fx = fx99(host, false); fx.cast(h.cls, hid, me, to.filter(p => p.side), to.filter(p => !p.side)); for (let q = 0; q < t; q += 0.016) fx.tick(0.016);
}
Object.assign(window, { shot, ALL: HEROES.map(h => h.id) });
