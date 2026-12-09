// v16 Neighbours: your island among other guilds' islands, floating over the same Rift. The other guilds are game
// guilds (in-world names, levels and buildings made from a seed of each name and your own level), so the map is the
// same every visit and grows with you. Tap an island for its summary; Visit shows its buildings, read-only.
import { G } from './ctx';
import { BUILDINGS, type BId } from './data';
import { sfx } from './sound';
import { track } from './analytics';
import { esc, limg } from './grid';

const NAMES = ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen', 'Kiln Sisters', 'Lamplit Order'];
// Where islands float, in % of the map. Yours is in the middle; the rest ring it at different heights.
// Two layouts: a wide map for the desktop stage and tablets, a tall one for phones.
const SPOTS: [number, number][] = [[22, 18], [74, 14], [88, 44], [80, 80], [46, 88], [16, 76], [10, 44], [48, 10]];
const SPOTS_TALL: [number, number][] = [[24, 9], [76, 11], [84, 31], [82, 69], [34, 91], [17, 69], [16, 30], [72, 90]];
const IDS: BId[] = ['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice', 'armory', 'shrine', 'workshop', 'beacon'];
const stage = (l: number) => (l >= 7 ? 3 : l >= 4 ? 2 : 1);

interface Base { name: string; you: boolean; level: number; power: number; bld: Record<BId, number>; hue: number; x: number; y: number; xt: number; yt: number; size: number }
function bases(): Base[] {
  const L = G.level();
  const mine: Base = { name: G.guildName(), you: true, level: L, power: G.squadPower(), x: 50, y: 50, xt: 50, yt: 50, size: 1.2, hue: 190,
    bld: Object.fromEntries(IDS.map(id => [id, G.bl(id)])) as Record<BId, number> };
  const out: Base[] = [mine, ...NAMES.map((name, i) => {
    const r = G.seeded('base-' + name);
    const level = Math.max(1, L + Math.round((r() - 0.4) * 8));
    const keep = Math.min(10, 1 + Math.floor(level / 2.2));
    const bld = Object.fromEntries(IDS.map(id => [id, id === 'keep' ? keep : Math.max(0, keep - Math.floor(r() * 3) - (keep < (BUILDINGS.find(d => d.id === id)?.opens ?? 0) ? 99 : 0))])) as Record<BId, number>;
    return { name, you: false, level, bld, power: Math.round(25 + 14 * level + r() * 30), hue: Math.floor(r() * 360), x: SPOTS[i][0], y: SPOTS[i][1], xt: SPOTS_TALL[i][0], yt: SPOTS_TALL[i][1], size: 0.74 + Math.min(0.32, level * 0.03) };
  })];
  // Island size follows the guild level; yours is always the largest on the map.
  out[0].size = Math.max(1.2, ...out.slice(1).map(b => b.size + 0.12));
  return out;
}
// Where the buildings around the keep stand on an island, in % of the rock: two behind it, then the front ring.
const CLUSTER: [number, number, number][] = [[24, 40, 0], [76, 40, 0], [10, 28, 1], [90, 28, 1], [30, 20, 1], [70, 20, 1]];
/** The keep at its stage in the middle, and up to six other buildings at their own stages around it, highest level first. */
function clusterHTML(b: Base) {
  const others = IDS.filter(id => id !== 'keep' && b.bld[id] > 0).sort((p, q) => b.bld[q] - b.bld[p]).slice(0, CLUSTER.length);
  const keepSt = stage(b.bld.keep || 1);
  return `<span class="nb16-keep st${keepSt}" aria-hidden="true">${limg(`b-keep-${keepSt}-sm`, '', '')}</span>${others.map((id, i) => { const [x, y, z] = CLUSTER[i];
    return `<span class="nb16-bl ${z ? 'front' : ''}" style="--bx:${x}%;--by:${y}%" aria-hidden="true">${limg(`b-${id}-${stage(b.bld[id])}-sm`, '', '')}</span>`; }).join('')}`;
}

function islandHTML(b: Base, i: number) {
  return `<button class="nb16-isle ${b.you ? 'you' : ''}" data-isle="${i}" style="--x:${b.x}%;--y:${b.y}%;--xt:${b.xt}%;--yt:${b.yt}%;--s:${b.size};--h:${b.hue}" aria-label="${esc(b.name)}${b.you ? ', your base' : ''}, level ${b.level}, Keep ${b.bld.keep || 1}, ${IDS.filter(id => b.bld[id] > 0).length} buildings">
    <span class="nb16-rock" aria-hidden="true"><i class="top"></i><i class="under"></i></span>
    ${clusterHTML(b)}
    <span class="nb16-plate"><b>${b.you ? 'You' : esc(b.name)}</b><i>${b.level}</i></span></button>`;
}
function cardHTML(b: Base) {
  return `<div class="nb16-card" role="region" aria-label="${esc(b.name)}">
    <div class="nb16-ct"><b>${esc(b.name)}</b><span class="sh16-facts"><span>Level ${b.level}</span><span>Squad power ${b.power}</span></span></div>
    <ul class="nb16-blds">${IDS.filter(id => b.bld[id]).map(id => `<li>${BUILDINGS.find(d => d.id === id)!.name}<i>${b.bld[id]}</i></li>`).join('')}</ul>
    <div class="nb16-acts">${b.you ? '<button class="btn" data-nb="home">Go to your Town</button>' : '<button class="btn primary" data-nb="visit">Visit</button>'}</div></div>`;
}
function visitHTML(b: Base) {
  return `<div class="nb16-visit"><div class="nb16-vhead"><button class="btn sm" data-nb="back">${G.svg('<path d="M15 5l-7 7 7 7"/>', 16)}Map</button><h2>${esc(b.name)}</h2><span class="sh16-facts"><span>Level ${b.level}</span></span></div>
    <div class="nb16-vgrid">${IDS.map(id => b.bld[id] ? `<div class="nb16-b"><span>${limg(`b-${id}-${stage(b.bld[id])}-sm`, '', '')}</span><b>${BUILDINGS.find(d => d.id === id)!.name.replace('Riftwatch ', '')}</b><i>${b.bld[id]}</i></div>`
      : `<div class="nb16-b empty"><span>${limg('ui-plot-open-sm', '', '')}</span><b>Empty plot</b></div>`).join('')}</div>
    <p class="nb16-ro">You are visiting. Nothing here can be changed.</p></div>`;
}

export function openNeighbours() {
  const bs = bases();
  let sel = 0, visiting = -1;
  track('neighbours_opened', {});
  const m = G.modal(`<div class="nb16" role="document"><div class="nb16-bar"><h2>Neighbours</h2><button class="iconbtn x" data-nb="close" aria-label="Close">${G.svg(G.ICON.close, 18)}</button></div><div class="nb16-body"></div></div>`);
  m.classList.add('m16', 'm16-full');
  const body = m.querySelector<HTMLElement>('.nb16-body')!;
  const close = () => G.closeModal(m);
  const draw = (focusSel = false) => {
    body.innerHTML = visiting >= 0 ? visitHTML(bs[visiting])
      : `<div class="nb16-map"><span class="nb16-rift" aria-hidden="true"></span>${bs.map(islandHTML).join('')}</div>${cardHTML(bs[sel])}`;
    G.bindArt(body);
    body.querySelectorAll<HTMLButtonElement>('[data-isle]').forEach(b => { b.setAttribute('aria-pressed', String(+b.dataset.isle! === sel)); b.onclick = () => { sel = +b.dataset.isle!; sfx('tap'); draw(true); }; });
    body.querySelector<HTMLButtonElement>('[data-nb="visit"]')?.addEventListener('click', () => { visiting = sel; sfx('tap'); track('neighbour_visited', {}); draw(); body.querySelector<HTMLButtonElement>('[data-nb="back"]')?.focus(); });
    body.querySelector<HTMLButtonElement>('[data-nb="back"]')?.addEventListener('click', () => { visiting = -1; sfx('tap'); draw(true); });
    body.querySelector<HTMLButtonElement>('[data-nb="home"]')?.addEventListener('click', () => { close(); G.go('home'); });
    if (focusSel) body.querySelector<HTMLButtonElement>(`[data-isle="${sel}"]`)?.focus({ preventScroll: true });
  };
  m.querySelector<HTMLButtonElement>('[data-nb="close"]')!.onclick = close;
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') { if (visiting >= 0) { visiting = -1; draw(true); } else close(); } });
  draw();
}
