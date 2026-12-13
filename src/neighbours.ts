// v16 Neighbours: your island among other guilds' islands, floating over the same Rift. The other guilds are game
// guilds (in-world names, levels and buildings made from a seed of each name and your own level), so the map is the
// same every visit and grows with you. Tap an island for its summary; Visit shows its buildings, read-only.
import { G } from './ctx';
import { BUILDINGS, type BId } from './data';
import { sfx } from './sound';
import { track } from './analytics';
import { esc, limg } from './grid';
import './v24.css';

const NAMES = ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen', 'Kiln Sisters', 'Lamplit Order'];
// Where islands float, in % of the map. Yours is in the middle; the rest ring it at different heights.
// Two layouts: a wide map for the desktop stage and tablets, a tall one for phones.
const SPOTS: [number, number][] = [[18, 12], [72, 8], [92, 24], [84, 80], [64, 88], [14, 78], [4, 44], [36, 2]];
const SPOTS_TALL: [number, number][] = [[24, 8], [74, 9], [80, 35], [76, 66], [32, 92], [20, 66], [18, 34], [72, 92]];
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
    return { name, you: false, level, bld, power: Math.round(25 + 14 * level + r() * 30), hue: Math.floor(r() * 360), x: SPOTS[i][0], y: SPOTS[i][1], xt: SPOTS_TALL[i][0], yt: SPOTS_TALL[i][1], size: 0.66 + Math.min(0.5, level * 0.055) };
  })];
  // Island size follows the guild level; yours is always the largest on the map.
  out[0].size = Math.max(1.25, ...out.slice(1).map(b => b.size + 0.15));
  return out;
}
// v24: every guild lives on a broken-off shard of the old world, drifting in the astral. The shard art follows the
// guild's level (a hamlet, a town, a full shard); other guilds' shards are tinted and mirrored so no two look alike.
// one district per guild (in NAMES order), chosen so the same district never floats next to itself on the ring
const DISTRICT = ['temple', 'market', 'armoury', 'beacon', 'armoury', 'market', 'relic', 'relic'];
const shardOf = (b: Base, i: number) => `/img/v24/shard-${b.you ? 'keep' : DISTRICT[i - 1]}.webp`;
function islandHTML(b: Base, i: number) {
  return `<button class="nb16-isle nb24-isle ${b.you ? 'you' : ''} ${!b.you && b.size < 1 ? 'small' : ''}" data-isle="${i}" style="--x:${b.x}%;--y:${b.y}%;--xt:${b.xt}%;--yt:${b.yt}%;--s:${b.size};--hr:${b.you ? 0 : (b.hue % 40) - 20}deg;--tilt:${b.you ? 0 : ((b.hue % 9) - 4)}deg" aria-label="${esc(b.name)}${b.you ? ', your base' : ''}, level ${b.level}, Keep ${b.bld.keep || 1}, ${IDS.filter(id => b.bld[id] > 0).length} buildings">
    <img class="nb24-shard ${!b.you && i > 4 ? 'flip' : ''}" src="${shardOf(b, i)}" alt="" decoding="async" draggable="false">
    <span class="nb16-plate"><b>${b.you ? 'You' : esc(b.name)}</b><i>${b.level}</i></span></button>`;
}
function cardHTML(b: Base) {
  return `<div class="nb16-card" role="region" aria-label="${esc(b.name)}">
    <div class="nb16-ct"><b>${esc(b.name)}</b><span class="sh16-facts"><span>Level ${b.level}</span><span>Squad power ${b.power}</span></span></div>
    <ul class="nb16-blds">${(() => { const ids = IDS.filter(id => b.bld[id]).sort((p, q) => b.bld[q] - b.bld[p]); return ids.slice(0, 6).map(id => `<li>${BUILDINGS.find(d => d.id === id)!.name}<i>${b.bld[id]}</i></li>`).join('') + (ids.length > 6 ? `<li class="more">${ids.length - 6} more</li>` : ''); })()}</ul>
    <div class="nb16-acts">${b.you ? '<button class="btn" data-nb="home">Go to your Town</button>' : '<button class="btn primary" data-nb="visit">Visit</button>'}</div></div>`;
}
function visitHTML(b: Base) {
  return `<div class="nb16-visit"><div class="nb16-vhead"><button class="btn sm" data-nb="back">${G.svg('<path d="M15 5l-7 7 7 7"/>', 16)}Map</button><h2>${esc(b.name)}</h2><span class="sh16-facts"><span>Level ${b.level}</span></span></div>
    <div class="nb16-vgrid">${IDS.map(id => b.bld[id] ? `<div class="nb16-b"><span>${limg(`b-${id}-${stage(b.bld[id])}-sm`, '', '')}</span><b>${BUILDINGS.find(d => d.id === id)!.name.replace('Riftwatch ', '')}</b><i>${b.bld[id]}</i></div>`
      : `<div class="nb16-b empty"><span>${limg('ui-plot-open-sm', '', '')}</span><b>Empty plot</b></div>`).join('')}</div>
    <p class="nb16-ro">You are visiting. Nothing here can be changed.</p></div>`;
}

// The astral between the shards: threads of Rift light from your shard to each neighbour, small pieces of the broken
// world (empty shards and loose rocks) drifting between them. Positions are fixed, so the map is the same every visit.
const RUINS: [number, number, number, number, number][] = [[50, 26, 30, 50, 1], [30, 64, 66, 44, .9], [66, 92, 52, 96, .8], [4, 8, 4, 4, 1.1]];
const ROCKS: [number, number, number, number, number, number][] = [[34, 20, 46, 22, 0, 46], [62, 34, 58, 80, 3, 30], [44, 62, 50, 74, 1, 38], [60, 68, 92, 52, 5, 26],
  [8, 92, 6, 84, 2, 34], [92, 6, 94, 20, 4, 24], [72, 54, 40, 50, 1, 22]];
const wideX = (x: number) => 9 + x * .82, wideY = (y: number) => 10 + y * .78, tallY = (y: number) => 6 + y * .86;
function astralHTML(bs: Base[]) {
  const line = (x: number, y: number, k: number) => { const x0 = 50, y0 = k ? tallY(50) : wideY(50), a = .2, b = .82; return `<line x1="${x0 + (x - x0) * a}" y1="${y0 + (y - y0) * a}" x2="${x0 + (x - x0) * b}" y2="${y0 + (y - y0) * b}"/>`; };
  const others = bs.filter(b => !b.you);
  return `<svg class="nb24-threads wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${others.map(b => line(wideX(b.x), wideY(b.y), 0)).join('')}</svg>
    <svg class="nb24-threads tall" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${others.map(b => line(b.xt, tallY(b.yt), 1)).join('')}</svg>
    ${RUINS.map(([x, y, xt, yt, s], k) => `<img class="nb24-ruin" src="/img/v24/rock-${(k * 2 + 1) % 6}.webp" alt="" style="--x:${x}%;--y:${y}%;--xt:${xt}%;--yt:${yt}%;--s:${s}" aria-hidden="true">`).join('')}
    ${ROCKS.map(([x, y, xt, yt, k, px]) => `<img class="nb24-rock" src="/img/v24/rock-${k}.webp" alt="" style="--x:${x}%;--y:${y}%;--xt:${xt}%;--yt:${yt}%;--px:${px}px" aria-hidden="true">`).join('')}`;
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
      : `<div class="nb16-map nb24-map">${astralHTML(bs)}${bs.map(islandHTML).join('')}</div>${cardHTML(bs[sel])}`;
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
