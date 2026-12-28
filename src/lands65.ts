// v65: the roads home and the map of the Marches. Design plan.
// One picture carries it: the land is a disc broken into forty pieces around the Centre. A piece that is not joined has slid outward and
// lies dark; a joined one stands in its place with its hero’s face and a gold seam. The more is joined, the more it is a land again.
// Palette: night #0b0d14, slate #2a3142, bone #f3e6c8, old gold #d9ae5b, focus #3fe6ff. Type: Almendra for
// names, Exo 2 for the rest. Left-aligned text beside or under the map.
// Motion: one moment, the piece that slides home when it is joined. Nothing else moves; with reduced motion it is simply in place.
//   Squad page (one row of it)              The map
//   Bor and Old Bridge         1 of 4         .-^-.      Old Bridge            40 lands, 3 joined
//   The bridge fell into the Rift...        <  (o)  >    [face] Bor Anvilson
//   Clear 20 halls   [=====   ] 12           `-v-'       what was done, what comes, [Join the land]
import { G, type CHero } from './ctx';
import { HEROES, shortName } from './data';
import { closeBtn, esc, sheet } from './grid';
import { faceImg } from './avatars';
import { LANDS } from './marshals60';
import { TALES, type Kind } from './talewords65';
import { five, isMarshal } from './five59';
import { callers, claim65, count65, deedOf, deedReady, doneOf, hasRoad, join65, joinCost, joined, joinLack, JOINED, landsJoined, LAND_POWER, landWaits, payAt, rewarded, roadAt, roadsOpen, type Pay65 } from './tales65';
import { cx, glassIcon, svg } from './econ';
import { toast, type Gain } from './notices';
import { sfx } from './sound';
import { track } from './analytics';
import './lands65.css';

/** Corners of each piece, the nearest to the Centre first (art-src/lands65/pieces.py). */
const PIECES = '15,8,16,7,18,6,31,18,25,32,8,33,4,20,6,16 -22,-34,-11,-39,4,-27,4,-21,-3,-17,-10,-14,-17,-12,-25,-23 -38,5,-20,0,-16,5,-14,10,-12,15,-23,28,-38,19 4,-21,4,-27,20,-36,34,-29,33,-14,20,-6,18,-7,7,-17 -12,15,-7,16,-4,17,4,20,8,33,0,42,-21,34,-23,28 20,-6,33,-14,41,-6,35,16,31,18,18,6 -43,-17,-25,-23,-17,-12,-18,-7,-20,0,-38,5,-47,-5 -8,-50,16,-55,20,-36,4,-27,-11,-39 41,-6,58,-4,53,20,35,16 -55,-36,-42,-50,-22,-34,-25,-23,-43,-17 1,46,0,42,8,33,25,32,37,50,30,66,22,66 31,18,35,16,53,20,60,28,51,46,37,50,25,32 -57,31,-38,19,-23,28,-21,34,-34,55,-55,46 34,-29,50,-38,65,-22,65,-8,58,-4,41,-6,33,-14 -21,34,0,42,1,46,-9,61,-31,62,-34,55 -66,-2,-47,-5,-38,5,-38,19,-57,31,-70,21 -42,-50,-41,-57,-18,-65,-8,-50,-11,-39,-22,-34 16,-55,17,-59,27,-63,43,-58,50,-41,50,-38,34,-29,20,-36 -63,-36,-55,-36,-43,-17,-47,-5,-66,-2,-79,-14 -18,-65,-16,-70,4,-76,17,-59,16,-55,-8,-50 -9,61,1,46,22,66,0,77 58,-4,65,-8,77,0,71,26,60,28,53,20 -31,62,-9,61,0,77,-2,83,-34,78 91,-35,65,-22,50,-38,50,-41,79,-58 -94,27,-70,21,-57,31,-55,46,-74,64 -59,-78,-57,-78,-41,-57,-42,-50,-55,-36,-63,-36,-81,-56 33,-92,27,-63,17,-59,4,-76,10,-97 60,28,71,26,91,36,74,65,51,46 65,-22,91,-35,98,-3,77,0,65,-8 30,66,37,50,51,46,74,65,44,87,40,87 -74,64,-55,46,-34,55,-31,62,-34,78,-41,88,-42,88 -26,-94,-16,-70,-18,-65,-41,-57,-57,-78,-55,-81 79,-58,50,-41,43,-58,59,-78 59,-78,43,-58,27,-63,33,-92 -97,-14,-96,-15,-79,-14,-66,-2,-70,21,-94,27 10,-97,4,-76,-16,-70,-26,-94 -2,83,0,77,22,66,30,66,40,87,37,90,37,91,1,98 77,0,98,-3,91,36,71,26 -81,-56,-63,-36,-79,-14,-96,-15,-97,-16 -41,89,-41,88,-34,78,-2,83,1,98';
const CORNERS = PIECES.split(' ').map(p => { const n = p.split(',').map(Number); return n.flatMap((x, i) => i % 2 ? [] : [[x, n[i + 1]] as [number, number]]); });
const MID = CORNERS.map((c): [number, number] => [c.reduce((a, p) => a + p[0], 0) / c.length, c.reduce((a, p) => a + p[1], 0) / c.length]);
const nameOf = (hid: string) => shortName(HEROES.find(h => h.id === hid)?.name ?? ''), num = (n: number) => n.toLocaleString('en');

const TASK: Record<Kind, (n: number) => string> = {
  halls: n => `Clear ${n} halls`, guards: n => `Beat ${n} guardians`, duels: n => `Win ${n} fights in the arena`, raids: n => `Come home from ${n} raids`,
  minutes: n => `Hold out ${n} minutes in Survival`, supers: n => `Use the superpower ${n} times in runs`, men: n => `Raise the barracks to level ${n}`, lvl: n => `Reach level ${n}`,
};
const DONE: Record<Kind, (n: number) => string> = {
  halls: n => `Cleared ${n} halls`, guards: n => `Beat ${n} guardians`, duels: n => `Won ${n} fights in the arena`, raids: n => `Came home from ${n} raids`,
  minutes: n => `Held out ${n} minutes in Survival`, supers: n => `Used the superpower ${n} times`, men: n => `Raised the barracks to level ${n}`, lvl: n => `Reached level ${n}`,
};
/** Where the thing is done; a level and the barracks are on this very page. */
const PLACE: Partial<Record<Kind, string>> = { halls: 'rift', guards: 'rift', supers: 'rift', minutes: 'rift', duels: 'arena', raids: 'map' };
const gainsOf = (p: Pay65): Gain[] => [...(p.gold ? [{ icon: '<i class="coin"></i>', n: p.gold, name: 'gold' }] : []), ...(p.dust ? [{ icon: '<i class="dust"></i>', n: p.dust, name: 'dust' }] : []), ...(p.chest ? [{ icon: CHEST, n: p.chest, name: 'Gear chest' }] : [])];
const CHEST = '<img src="/img/v44/chest-gear-s.webp?v=1" alt="" width="24" height="24">';
const payHTML = (p: Pay65) => `<span class="rh65-pay">${p.gold ? `<i class="coin"></i>${num(p.gold)}` : p.dust ? `<i class="dust"></i>${num(p.dust)}` : `${CHEST}<span>Gear chest</span>`}</span>`;
const costHTML = () => { const c = joinCost(); return `<small class="rh65-cost"><span><i class="coin"></i>${num(c.gold)}</span><span role="img" aria-label="${c.glass} Minisol">${glassIcon(17)}${c.glass}</span></small>`; };
const pips = (s: number) => `<span class="rh65-pips"><span>${s >= JOINED ? 'Joined' : `Step ${s + 1} of ${JOINED}`}</span>${Array.from({ length: JOINED }, (_, i) => `<i aria-hidden="true" class="${i < s ? 'on' : ''}${i === JOINED - 1 ? ' last' : ''}"></i>`).join('')}</span>`;

/** v141: whose reward was taken just now: the road stays where it was and shows its new step, until another hero is looked at. */
let taken = '', lit = '';
export const roadUp = (h: CHero) => { if (taken && taken !== h.hid) taken = ''; return !!h.hid && (taken === h.hid || callers().some(x => x.id === h.id)); };
/** A reward to take or a land to join: that button is the orange one on the page. */
export const roadDue = (h: CHero) => callers().some(x => x.id === h.id);
const WAY: Record<string, string> = { rift: 'Go to the Rift', arena: 'Go to the arena', map: 'Go to the raids' };
/** What a hero wants now, and how far it has come. */
export function roadBox(h: CHero): string {
  if (!hasRoad(h) || !roadsOpen()) return ''; const hid = h.hid!, s = roadAt(hid).s, d = deedOf(hid), t = TALES[hid], done = doneOf(h), mine = isMarshal(h.id), ready = mine && deedReady(h), to = d && mine && PLACE[d[0]];
  const body = d ? `<p>${esc(d[2])}</p><div class="rh65-task"><b>${TASK[d[0]](d[1])}</b><span class="rh65-n">${done} of ${d[1]}</span><span class="rh65-bar" aria-hidden="true"><i style="width:${done / d[1] * 100}%"></i></span></div>
      ${ready ? `<button class="btn primary" id="rh65-claim" data-rh="claim">Take the reward ${payHTML(payAt(s))}</button>` : `<div class="rh65-foot"><span class="rh65-for">Brings ${payHTML(payAt(s))}</span>${to ? `<button class="btn sm ghost" data-rh="go">${WAY[to]}</button>` : ''}</div>`}${mine ? '' : `<p class="rh65-off">It counts while ${esc(nameOf(hid))} is one of your five Marshals.</p>`}`
    : landWaits(hid) ? `<p>The way home is clear. The land can be joined to the Marches again.</p><button class="btn primary" data-rh="map">Join the land</button>`
      : `<p>${esc(t.end)}</p><p class="rh65-won">+${LAND_POWER} power for ${esc(nameOf(hid))}, and 1% more gold from every run.</p>`;
  return `<section class="road65 ${ready || landWaits(hid) ? 'due' : taken === hid ? `due ${lit ? 'took' : ''}` : ''}" data-hid="${hid}"><div class="rh65-top"><h3>${s >= JOINED ? 'A land joined again' : 'The road home'}</h3>${pips(s)}</div><p class="rh65-land">${esc(LANDS[hid].land)}</p>${body}<button class="rh65-map" data-rh="map0">See the map of the Marches</button></section>`;
}
export function bindRoad(root: ParentNode, h: CHero | undefined, done: () => void, /** a sheet that has to go before the map opens */ leave?: () => void) {
  root.querySelectorAll<HTMLButtonElement>('.road65 [data-rh]').forEach(b => b.onclick = () => {
    if (!h) return; if (b.dataset.rh === 'go') { const to = PLACE[deedOf(h.hid)?.[0] ?? 'lvl']; sfx('tap'); leave?.(); if (to) setTimeout(() => cx().go(to), leave ? 240 : 0); return; }
    if (b.dataset.rh !== 'claim') { sfx('tap'); leave?.(); setTimeout(() => landsSheet(h.hid), leave ? 240 : 0); return; }
    const p = claim65(h); if (!p) return; taken = lit = h.hid!; setTimeout(() => { lit = ''; }, 800); sfx('good'); track('road_step', { hero: h.hid!, step: roadAt(h.hid).s }); toast(`${nameOf(h.hid!)} is one step closer to home.`, 'epic', { gains: gainsOf(p) }); done(); [...document.querySelectorAll<HTMLElement>(`.road65[data-hid="${h.hid}"] .rh65-map`)].pop()?.focus({ preventScroll: true }); // a sheet stands after the page it covers
  });
}
/** A small mark on a Marshal who has something to say. */
export const callMark = (h: CHero) => callers().some(x => x.id === h.id) ? '<span class="rh65-call" aria-hidden="true"></span>' : '';
export const calling65 = () => rewarded()[0];
/** Something was done that may count on this hero's road; says it when the last bit was there. */
export function roadStep(hs: CHero[], got: Partial<Record<Kind, number>>) {
  const seen = new Set<string>(); // two of one name walk one road: what they do together counts once
  for (const h of [...hs].sort((a, b) => +isMarshal(b.id) - +isMarshal(a.id))) { if (seen.has(h.hid ?? '')) continue; seen.add(h.hid ?? ''); if (count65(h, got)) setTimeout(() => toast(`${nameOf(h.hid!)} did what was asked on the road home. The reward waits in Heroes.`, 'epic'), 1600); }
}

// ---------- the map ----------
/** Where a piece lies while it is not joined: pushed outward, a little turned, always the same way. */
const drift = (i: number) => { const far = Math.hypot(...MID[i]); return (5 + far * 0.13 + i * 7 % 7) / far; };
const adrift = (i: number) => { const [x, y] = MID[i], k = drift(i); return `translate(${(x * k).toFixed(1)}px,${(y * k).toFixed(1)}px) rotate(${i * 37 % 17 - 8}deg)`; };
function mapSVG(sel: string): string {
  const mine = new Set(five().map(h => h.hid)), here = new Set(G.S.heroes.map(h => h.hid)), face = (id: string) => joined(id) || id === sel || here.has(id);
  return `<svg class="ld65-map" viewBox="-122 -122 244 244" role="group" aria-label="Map of the Marches"><defs>${HEROES.map((h, i) => face(h.id) ? `<clipPath id="ld${i}"><polygon points="${CORNERS[i].join(' ')}"/></clipPath>` : '').join('')}</defs>
    <circle class="ld65-core" r="13"/><circle class="ld65-core in" r="6"/>
    ${HEROES.map((h, i) => { const on = joined(h.id), [x, y] = MID[i]; return `<g ${h.id === sel ? 'id="ld65-sel"' : ''} class="ld65-p ${on ? 'on' : ''} ${mine.has(h.id) ? 'mine' : ''} ${h.id === sel ? 'sel' : ''}" data-land="${h.id}" role="button" tabindex="${h.id === sel ? 0 : -1}" aria-label="${esc(LANDS[h.id].land)}" aria-pressed="${h.id === sel}" style="--to:${adrift(i)};transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px"><polygon points="${CORNERS[i].join(' ')}"/>${face(h.id) ? `<image href="/img/v47/h/f-${h.id}.webp?v=4" x="${(x - 19).toFixed(1)}" y="${(y - 19).toFixed(1)}" width="38" height="38" preserveAspectRatio="xMidYMid slice" clip-path="url(#ld${i})"/>` : ''}<polygon class="seam" points="${CORNERS[i].join(' ')}"/></g>`; }).join('')}</svg>`;
}
export function landsSheet(first?: string) {
  let sel = first && TALES[first] ? first : five().find(h => hasRoad(h))?.hid ?? 'bor', close = () => {};
  const side = () => { const l = LANDS[sel], t = TALES[sel], r = roadAt(sel), h = G.S.heroes.find(x => x.hid === sel && isMarshal(x.id)) ?? G.S.heroes.find(x => x.hid === sel), lack = joinLack(), told = t.deeds.slice(0, r.s), ends = r.s >= JOINED;
    const now = r.s >= JOINED ? `<p class="ld65-end">${esc(t.end)}</p><p class="rh65-won">+${LAND_POWER} power for ${esc(nameOf(sel))}, and 1% more gold from every run.</p>`
      : landWaits(sel) ? `<p class="rh65-won">When the land is joined, ${esc(nameOf(sel))} gets ${LAND_POWER} power, and every run brings 1% more gold.</p><button class="btn primary big" data-join ${lack.gold || lack.glass ? 'aria-disabled="true"' : ''}>Join the land${costHTML()}</button>${lack.gold ? `<p class="ld65-lack">${num(lack.gold)} more gold needed.</p>` : ''}${lack.glass ? `<p class="ld65-lack">${lack.glass} more Minisol needed.</p>` : ''}`
        : h ? `<p class="ld65-next">${esc(t.deeds[r.s][2])}</p><p class="ld65-task">${TASK[t.deeds[r.s][0]](t.deeds[r.s][1])}. <span>${doneOf(h)} of ${t.deeds[r.s][1]}</span></p>${isMarshal(h.id) ? '' : `<p class="rh65-off">It counts while ${esc(nameOf(sel))} is one of your five Marshals.</p>`}` : `<p class="rh65-off">${esc(nameOf(sel))} is not at your base. The road begins when they answer a Hero chest.</p>`;
    const done = told.length ? `<ul class="ld65-told">${told.map(d => `<li>${DONE[d[0]](d[1])}</li>`).join('')}</ul>` : '', tale = `<p>${esc(l.tale)}</p>`;
    return `<div class="ld65-who"><span class="ld65-face">${faceImg({ hid: sel, cls: HEROES.find(x => x.id === sel)!.cls })}</span><div><h3>${esc(l.land)}</h3><p>${esc(nameOf(sel))}</p></div><div class="ld65-turn"><button class="iconbtn" id="ld65-prev" data-turn="-1" aria-label="The land before">${svg('<path d="M15 5l-7 7 7 7"/>', 20)}</button><button class="iconbtn" id="ld65-next" data-turn="1" aria-label="The next land">${svg('<path d="M9 5l7 7-7 7"/>', 20)}</button></div></div>${pips(r.s)}${ends ? now + done : landWaits(sel) ? now + done : now + tale + done}`; };
  const s = sheet('lands65', () => { const n = landsJoined(); return `${closeBtn()}<div class="sh16-body ld65"><div class="ld65-head"><h2>The Marches</h2><p>${n} of 40 lands joined.${n ? ` Runs bring ${n}% more gold.` : ''}</p></div>${mapSVG(sel)}<div class="ld65-side" aria-live="polite">${side()}</div></div>`; }, m => {
    const draw = (keep = false) => { m.querySelector('.ld65-map')!.outerHTML = mapSVG(sel); m.querySelector('.ld65-side')!.innerHTML = side(); wire(); if (keep) m.querySelector<SVGGElement>('.ld65-p.sel')?.focus({ preventScroll: true }); };
    const wire = () => {
      const turn = (by: number) => { sel = HEROES[(HEROES.findIndex(h => h.id === sel) + by + HEROES.length) % HEROES.length].id; };
      m.querySelectorAll<HTMLButtonElement>('[data-turn]').forEach(b => b.onclick = () => { turn(+b.dataset.turn!); sfx('tap'); draw(); m.querySelector<HTMLElement>(`#${b.id}`)?.focus({ preventScroll: true }); });
      // a tap anywhere on the map picks the nearest piece, so small ones are as easy to hit as big ones
      const map = m.querySelector<SVGSVGElement>('.ld65-map')!; map.onclick = e => { const at = map.getScreenCTM(); if (!at || !(e.clientX || e.clientY)) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(at.inverse());
        const far = MID.map((c, i) => { const k = joined(HEROES[i].id) ? 0 : drift(i); return Math.hypot(c[0] * (1 + k) - q.x, c[1] * (1 + k) - q.y); }), id = HEROES[far.indexOf(Math.min(...far))].id; if (id === sel || Math.min(...far) > 34) return; sel = id; sfx('tap'); draw(true); };
      m.querySelectorAll<SVGGElement>('.ld65-p').forEach(g => {
        g.onkeydown = e => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); turn(step); draw(true); }; });
      const b = m.querySelector<HTMLButtonElement>('[data-join]'); if (b) b.onclick = () => { if (!join65(sel)) { sfx('bad'); return; }
        track('land_joined', { hero: sel, nth: landsJoined() }); sfx('epic'); G.render(); draw(true); m.querySelector('.ld65-p.sel')?.classList.add('home'); m.querySelector('.ld65-head p')!.textContent = `${landsJoined()} of 40 lands joined. Runs bring ${landsJoined()}% more gold.`; m.querySelector<HTMLElement>('.ld65-side')?.scrollIntoView({ block: 'nearest' }); };
    };
    wire(); m.querySelectorAll<HTMLElement>('[data-close]').forEach(b => b.onclick = () => close());
  });
  close = s.close; track('lands_opened', { joined: landsJoined() });
}
