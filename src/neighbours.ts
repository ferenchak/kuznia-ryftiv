// v16 Neighbours: your island among other guilds' islands, floating over the same Rift. The other guilds are game
// guilds (in-world names, levels and buildings made from a seed of each name and your own level), so the map is the
// same every visit and grows with you. Tap an island for its summary; Visit shows its buildings, read-only.
import { G } from './ctx';
import { BUILDINGS, type BId } from './data';
import { sfx } from './sound';
import { track } from './analytics';
import { esc, limg } from './grid';
import './v24.css';
import './v25.css';

const NAMES = ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen', 'Kiln Sisters', 'Lamplit Order'];
// v27 (owner: "more of them, and a passage between the rifts"): the broken universe is split into rift sectors, nine
// stations each. Your sector is the first; the arrows warp to the next one. Every sector is seeded, so it never changes.
const SECTORS: { name: string; guilds: string[] }[] = [
  { name: 'Shattered Reach', guilds: NAMES },
  { name: 'Ember Drift', guilds: ['Cinder Wardens', 'Brass Lantern Guild', 'The Quiet Anvil', 'Redfern Company', 'Sootborn', 'Hearthkeepers', 'Iron Psalm', 'The Long Fuse', 'Ashfall Watch'] },
  { name: 'The Hollow Verge', guilds: ['Voidwrights', 'Pale Orchard', 'Seventh Bell', 'Glasswing Order', 'The Drowned Choir', 'Moth Court', 'Lantern Thieves', 'Starless Hall', 'Hollow Crown'] },
  { name: 'Saltglass Belt', guilds: ['Tidewardens', 'Saltglass Union', 'Gull Keep', 'The Brine Lords', 'Coral Bastion', 'Wreckfinders', 'Driftmark', 'Pearl Fleet', 'Kelp Wardens'] },
  { name: 'Lantern Deep', guilds: ['Deepwatch', 'Eleventh Lamp', 'Gloam Riders', 'The Last Ferry', 'Wick and Wire', 'Old Meridian', 'Low Tide Guild', 'Candlemakers', 'Farshore'] },
];
// Where islands float, in % of the map. Yours is in the middle; the rest ring it at different heights.
// Two layouts: a wide map for the desktop stage and tablets, a tall one for phones.
const SPOTS: [number, number][] = [[18, 12], [72, 8], [92, 24], [80, 76], [64, 88], [14, 78], [4, 44], [36, 2]];
const SPOTS_TALL: [number, number][] = [[24, 8], [74, 9], [84, 33], [76, 66], [27, 92], [20, 66], [18, 34], [77, 92]];
const IDS: BId[] = ['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice', 'armory', 'shrine', 'workshop', 'beacon'];
const stage = (l: number) => (l >= 7 ? 3 : l >= 4 ? 2 : 1);

interface Base { name: string; you: boolean; level: number; st: number; power: number; bld: Record<BId, number>; hue: number; x: number; y: number; xt: number; yt: number; size: number }
function bases(sec = 0): Base[] {
  const L = G.level() + sec * 2; // farther sectors hold older guilds
  const centre = SECTORS[sec].guilds[8];
  const mine: Base = { name: G.guildName(), you: true, level: L, st: 1, power: G.squadPower(), x: 50, y: 50, xt: 50, yt: 50, size: 1.2, hue: 190,
    bld: Object.fromEntries(IDS.map(id => [id, G.bl(id)])) as Record<BId, number> };
  if (sec) Object.assign(mine, gen(centre, -1, L), { x: 50, y: 50, xt: 50, yt: 50, you: false });
  const out: Base[] = [mine, ...SECTORS[sec].guilds.slice(0, 8).map((name, i) => gen(name, i, L))];
  function gen(name: string, i: number, L: number): Base {
    const r = G.seeded('base-' + name);
    const level = Math.max(1, L + Math.round((r() - 0.4) * 8));
    const keep = Math.min(10, 1 + Math.floor(level / 2.2));
    const bld = Object.fromEntries(IDS.map(id => [id, id === 'keep' ? keep : Math.max(0, keep - Math.floor(r() * 3) - (keep < (BUILDINGS.find(d => d.id === id)?.opens ?? 0) ? 99 : 0))])) as Record<BId, number>;
    const j = Math.max(0, i);
    return { name, you: false, level, st: 1, bld, power: Math.round(25 + 14 * level + r() * 30), hue: Math.floor(r() * 360), x: SPOTS[j][0], y: SPOTS[j][1], xt: SPOTS_TALL[j][0], yt: SPOTS_TALL[j][1], size: 0.66 + Math.min(0.5, level * 0.055) };
  }
  // v25: every guild holds the same Meteor Station; its level (from the Keep) decides how much rock it has pulled in.
  for (const b of out) b.st = stationLv(b.bld.keep || 1);
  if (sec) out[0].st = Math.max(...out.map(b => b.st)); // a sector's centre is its strongest station
  // ?nbdemo shows every station level on the map (art checks only; nothing is saved)
  if (/[?&]nbdemo\b/.test(location.search)) out.forEach((b, i) => { b.st = [3, 1, 2, 4, 5, 2, 1, 3, 4][i]; });
  // Taller stations take the spots with the most open sky above them (phone layout order), so they never stack.
  const ROOMY = [0, 1, 5, 3, 2, 6, 4, 7], ROOMY_WIDE = [3, 2, 4, 0, 1, 5, 6, 7];
  out.slice(1).map((b, k) => ({ b, k })).sort((p, q) => q.b.st - p.b.st || p.k - q.k).forEach(({ b }, j) => {
    const i = ROOMY[j], w = ROOMY_WIDE[j]; b.x = SPOTS[w][0]; b.y = SPOTS[w][1]; b.xt = SPOTS_TALL[i][0]; b.yt = SPOTS_TALL[i][1]; });
  return out;
}
// v25: every guild lives on an asteroid held by the same Meteor Station. Each station level tethers more rock to it,
// so a higher station is a bigger asteroid; that is the only difference between guilds on the map.
export const stationLv = (keep: number) => Math.min(5, Math.max(1, Math.ceil(keep / 2)));
function islandHTML(b: Base, i: number) {
  return `<button class="nb16-isle nb25-isle st${b.st} ${b.you ? 'you' : ''}" data-isle="${i}" style="--d:${(i * 0.73) % 4}s;--hr:${b.you ? 0 : (b.hue % 70) - 35}deg;--sc:${b.you ? 1 : (0.88 + (b.hue % 23) / 100).toFixed(2)};--x:${b.x}%;--y:${b.y}%;--xt:${b.xt}%;--yt:${b.yt}%" aria-label="${esc(b.name)}${b.you ? ', your base' : ''}, station level ${b.st}, guild level ${b.level}">
    <span class="nb25-art"><img class="nb25-st" src="/img/v25/station-${b.st}.webp" alt="" decoding="async" draggable="false"><i class="nb25-ring" aria-hidden="true"></i></span>
</button>`;
}
// Name plates live in their own layer above every station, at the same spot, so a big station never hides a name.
function plateHTML(b: Base, i: number) {
  return `<span class="nb16-plate nb25-tag ${b.you ? 'you' : ''}" data-tag="${i}" style="--hw:${Math.round((b.you ? 3 : b.name.length) * 3.6 + 22)}px;--x:${b.x}%;--y:${b.y}%;--xt:${b.xt}%;--yt:${b.yt}%" aria-hidden="true"><b>${b.you ? 'You' : esc(b.name)}</b><i>${b.st}</i></span>`;
}
function cardHTML(b: Base) {
  return `<div class="nb16-card nb25-card" role="region" aria-label="${esc(b.name)}, station level ${b.st}">
    <div class="nb16-ct"><img class="nb25-thumb" src="/img/v25/station-${b.st}.webp" alt=""><b>${esc(b.name)}</b><span class="sh16-facts"><span>Station level ${b.st}</span><span>Squad power ${b.power}</span></span></div>
    <ul class="nb16-blds">${(() => { const ids = IDS.filter(id => b.bld[id]).sort((p, q) => b.bld[q] - b.bld[p]); return ids.slice(0, 6).map(id => `<li>${BUILDINGS.find(d => d.id === id)!.name}<i>${b.bld[id]}</i></li>`).join('') + (ids.length > 6 ? `<li class="more">${ids.length - 6} more</li>` : ''); })()}</ul>
    <div class="nb16-acts">${b.you ? '<button class="btn" data-nb="home">Go to your Town</button>' : '<button class="btn primary" data-nb="visit">Visit</button>'}</div></div>`;
}
const shared = () => G.S.flags.lantern === G.dayKey();
function visitHTML(b: Base) {
  return `<div class="nb16-visit"><div class="nb16-vhead"><button class="btn sm" data-nb="back">${G.svg('<path d="M15 5l-7 7 7 7"/>', 16)}Map</button><h2>${esc(b.name)}</h2><span class="sh16-facts"><span>Level ${b.level}</span></span></div>
    <div class="nb47-gift"><p>${shared() ? 'Your lantern burns here tonight. Come back tomorrow.' : 'Leave a lantern on their wall. Their guild thanks you with 15 dust, once a day.'}</p>${shared() ? '' : '<button class="btn primary" data-nb="lantern">Share a lantern<small>+15 dust</small></button>'}</div>
    <div class="nb16-vgrid">${IDS.filter(id => b.bld[id]).map(id => `<div class="nb16-b"><span>${limg(`b-${id}-${stage(b.bld[id])}-sm`, '', '')}</span><b>${BUILDINGS.find(d => d.id === id)!.name.replace('Riftwatch ', '')}</b><i>${b.bld[id]}</i></div>`).join('')}</div></div>`;
}

// The astral between the shards: threads of Rift light from your shard to each neighbour, small pieces of the broken
// world (empty shards and loose rocks) drifting between them. Positions are fixed, so the map is the same every visit.
const ROCKS: [number, number, number, number, number, number][] = [[34, 20, 46, 22, 0, 46], [62, 34, 58, 80, 3, 30], [44, 62, 50, 74, 1, 38], [60, 68, 92, 52, 5, 26],
  [8, 92, 6, 84, 2, 34], [92, 6, 94, 20, 4, 24], [72, 54, 40, 50, 1, 22]];
const wideX = (x: number) => 9 + x * .82, wideY = (y: number) => 17 + y * .66, tallY = (y: number) => 9 + y * .78;
function astralHTML(bs: Base[]) {
  const line = (x: number, y: number, k: number) => { const x0 = 50, y0 = k ? tallY(50) : wideY(50), a = .2, b = .82; return `<line x1="${x0 + (x - x0) * a}" y1="${y0 + (y - y0) * a}" x2="${x0 + (x - x0) * b}" y2="${y0 + (y - y0) * b}"/>`; };
  const others = bs.filter(b => !b.you);
  return `<svg class="nb24-threads wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${others.map(b => line(wideX(b.x), wideY(b.y), 0)).join('')}</svg>
    <svg class="nb24-threads tall" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${others.map(b => line(b.xt, tallY(b.yt), 1)).join('')}</svg>
    ${ROCKS.map(([x, y, xt, yt, k, px]) => `<img class="nb24-rock" src="/img/v24/rock-${k}.webp" alt="" style="--x:${x}%;--y:${y}%;--xt:${xt}%;--yt:${yt}%;--px:${px}px" aria-hidden="true">`).join('')}`;
}

export function openNeighbours() {
  let sec = 0, bs = bases(0);
  let sel = 0, visiting = -1, busy = false;
  track('neighbours_opened', {});
  const m = G.modal(`<div class="nb16" role="document"><div class="nb16-bar"><h2>Neighbours</h2><div class="nb27-sec" role="group" aria-label="Rift sector"><button class="iconbtn" data-sec="-1" aria-label="Previous sector">${G.svg('<path d="M15 5l-7 7 7 7"/>', 18)}</button><span class="nb27-sn" aria-live="polite"></span><button class="iconbtn" data-sec="1" aria-label="Next sector">${G.svg('<path d="M9 5l7 7-7 7"/>', 18)}</button></div><button class="iconbtn x" data-nb="close" aria-label="Close">${G.svg(G.ICON.close, 18)}</button></div><div class="nb16-body"></div></div>`);
  m.classList.add('m16', 'm16-full');
  const body = m.querySelector<HTMLElement>('.nb16-body')!;
  const close = () => G.closeModal(m);
  const sn = m.querySelector<HTMLElement>('.nb27-sn')!;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const later = (ms: number) => new Promise(r => setTimeout(r, reduce() ? 0 : ms));
  // warp to another sector: the stations streak away, the sky slides, the next sector's stations arrive
  const warp = async (dir: number) => {
    if (busy) return; busy = true; sfx('go');
    const map = body.querySelector<HTMLElement>('.nb25-map');
    m.querySelector('.nb16')!.classList.add(dir > 0 ? 'warp-r' : 'warp-l');
    const next = (sec + dir + SECTORS.length) % SECTORS.length;
    sn.innerHTML = `<b>${SECTORS[next].name}</b><small>Sector ${next + 1} of ${SECTORS.length}</small>`;
    map?.classList.add('warp-out'); await later(300);
    sec = next; bs = bases(sec); sel = 0; visiting = -1; draw();
    const nm = body.querySelector<HTMLElement>('.nb25-map'); nm?.classList.add('warp-in'); await later(30); nm?.classList.remove('warp-in');
    await later(500); m.querySelector('.nb16')!.classList.remove('warp-r', 'warp-l'); busy = false;
    track('neighbours_sector', { sector: sec });
  };
  m.querySelectorAll<HTMLButtonElement>('[data-sec]').forEach(b => b.onclick = () => warp(+b.dataset.sec!));
  const draw = (focusSel = false) => {
    sn.innerHTML = `<b>${SECTORS[sec].name}</b><small>Sector ${sec + 1} of ${SECTORS.length}</small>`;
    body.innerHTML = visiting >= 0 ? visitHTML(bs[visiting])
      : `<div class="nb16-map nb24-map nb25-map">${astralHTML(bs)}${bs.map((b, i) => [b, i] as const).sort((p, q) => p[0].yt - q[0].yt).map(([b, i]) => islandHTML(b, i)).join('')}${bs.map(plateHTML).join('')}</div>${cardHTML(bs[sel])}`;
    G.bindArt(body);
    body.querySelectorAll<HTMLButtonElement>('[data-isle]').forEach(b => { b.setAttribute('aria-pressed', String(+b.dataset.isle! === sel)); b.onclick = () => { sel = +b.dataset.isle!; sfx('tap'); draw(true); }; });
    body.querySelectorAll<HTMLElement>('[data-tag]').forEach(t => { t.onclick = () => body.querySelector<HTMLButtonElement>(`[data-isle="${t.dataset.tag}"]`)?.click(); });
    body.querySelectorAll<HTMLElement>('[data-tag]').forEach(t => t.classList.toggle('sel', +t.dataset.tag! === sel));
    body.querySelector<HTMLButtonElement>('[data-nb="visit"]')?.addEventListener('click', async () => { if (busy) return; busy = true; sfx('go');
      const map = body.querySelector<HTMLElement>('.nb25-map'), isle = body.querySelector<HTMLElement>(`[data-isle="${sel}"]`);
      if (map && isle) { const r = map.getBoundingClientRect(), q = isle.getBoundingClientRect(); map.style.transformOrigin = `${q.left + q.width / 2 - r.left}px ${q.top + q.height / 2 - r.top}px`; map.classList.add('dive'); await later(520); }
      busy = false; visiting = sel; track('neighbour_visited', {}); draw(); body.querySelector<HTMLButtonElement>('[data-nb="back"]')?.focus(); });
    body.querySelector<HTMLButtonElement>('[data-nb="lantern"]')?.addEventListener('click', () => { if (shared()) return; G.S.flags.lantern = G.dayKey(); G.S.dust = (G.S.dust ?? 0) + 15; G.save(); sfx('good'); track('lantern_shared', {}); G.render(); draw(); body.querySelector<HTMLButtonElement>('[data-nb="back"]')?.focus(); });
    body.querySelector<HTMLButtonElement>('[data-nb="back"]')?.addEventListener('click', () => { visiting = -1; sfx('tap'); draw(true); });
    body.querySelector<HTMLButtonElement>('[data-nb="home"]')?.addEventListener('click', () => { close(); G.go('home'); });
    if (focusSel) body.querySelector<HTMLButtonElement>(`[data-isle="${sel}"]`)?.focus({ preventScroll: true });
  };
  m.querySelector<HTMLButtonElement>('[data-nb="close"]')!.onclick = close;
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') { if (visiting >= 0) { visiting = -1; draw(true); } else close(); } });
  draw();
}
