// v101 (block 5): what a hero's card shows besides levels. The stones: one for every fifth level, on the portrait and in the ring under the
// hero's feet in a run (weapons3d.ts tierRing). The story in parts, opened by the hero's own deeds. Two heroes side by side.
import { G, type CHero } from './ctx';
import { shortName, TIER, TIER_COLOR } from './data';
const SLOTS = ['weapon', 'armor', 'amulet', 'tool'] as const;
import { castHTML, lookCss, paintCasts } from './cast';
import { flamesOf } from './flames';
import { closeBtn, esc, refreshSheet, sheet } from './grid';
import { faceImg } from './avatars';
import { MARK_EVERY, MARK_MAX, MARK_STEP, markOf } from './marks70';
import { openSkills } from './skills';
import { superEvery } from './skillview';
import { itemPower } from './upgrades';
import { five, isMarshal, place } from './five59';
import { hall53 } from './ten';
import { roleOf } from './roles60';
import { sfx } from './sound';
import { track } from './analytics';
import './card101.css';

const num = (n: number) => n.toLocaleString('en');
/** The stones on the portrait: lit ones in the colour of the rarity, the rest empty settings. */
export function stonesHTML(h: CHero) {
  const n = markOf(h.lvl);
  return `<span class="gems101" role="img" aria-label="Stones: ${n} of ${MARK_MAX}. Every ${MARK_EVERY} levels bring one, and each makes the superpower ${Math.round(MARK_STEP * 100)}% stronger.">${Array.from({ length: MARK_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
}

// ---------- the story in parts ----------
/** What a part asks: the halls or guardians this hero has behind them. The first one asks nothing. */
export const PART_AT = { rooms: 40, guards: 3 } as const;
export function partHTML(h: CHero, title: string, by: keyof typeof PART_AT, body: string) {
  if (!body) return ''; const need = PART_AT[by], have = Math.min(need, h.deed?.[by] ?? 0); if (have >= need) return body;
  return `<section class="part101"><span class="p1-lock" aria-hidden="true">${G.svg(G.ICON.lock, 20)}</span><div><h3>${title}</h3><p>${by === 'rooms' ? `Clear ${need} halls with this hero` : `Beat ${need} guardians with this hero`}</p><span class="p1-bar" aria-hidden="true"><i style="width:${100 * have / need}%"></i></span></div><em>${have} / ${need}</em></section>`;
}

// ---------- two heroes side by side ----------
const gearOf = (h: CHero) => SLOTS.reduce((a, s) => { const i = G.S.items.find(x => x.id === G.kit(h)[s]); return a + (i ? itemPower(i as never) : 0); }, 0);
export function compareSheet(id: string, leave: () => void) {
  const pool = () => G.S.heroes.filter(h => !h.hire && h.id !== id).sort((a, b) => +isMarshal(b.id) - +isMarshal(a.id) || G.heroPower(b) - G.heroPower(a));
  const me = G.S.heroes.find(h => h.id === id); if (!me || !pool().length) return; let other = (pool().find(h => h.cls === me.cls) ?? pool()[0]).id; track('heroes_compared', {});
  sheet('cmp101', () => {
    const a = G.S.heroes.find(h => h.id === id), b = G.S.heroes.find(h => h.id === other); if (!a || !b) return closeBtn();
    /** [name, left, right, whether less is better, what to add to the figure] */
    const rows: [string, number, number, boolean, string][] = [['Power', G.heroPower(a), G.heroPower(b), false, ''], ['Level', a.lvl ?? 1, b.lvl ?? 1, false, ''], ['Gear', gearOf(a), gearOf(b), false, ''], ['Skills', openSkills(a.rarity), openSkills(b.rarity), false, ''], ['Superpower every', superEvery(a), superEvery(b), true, '\u00a0s'], ['Flames', flamesOf(a), flamesOf(b), false, '']];
    const side = (h: CHero) => `<div style="--tc:${TIER_COLOR[h.rarity]};--li:${lookCss(h).light}"><span class="c1-pic">${hall53(0, h.rarity)}${castHTML(h, 'small')}</span><b>${esc(shortName(h.name))}</b><small>${TIER[h.rarity]}</small><small>${roleOf(h.cls).name}</small></div>`;
    const inA = isMarshal(a.id), inB = isMarshal(b.id), up = inA === inB ? null : inA ? { out: a, come: b } : { out: b, come: a };
    return `${closeBtn()}<div class="sh16-body c101"><h2>Compare</h2><div class="c1-two">${side(a)}${side(b)}</div>
      <table><tbody>${rows.map(([t, x, y, less, unit]) => { const w = x === y ? 0 : (x > y) !== less ? 1 : 2; return `<tr><td class="${w === 1 ? 'win' : ''}">${num(x)}${unit}</td><th scope="row">${t}</th><td class="${w === 2 ? 'win' : ''}">${num(y)}${unit}</td></tr>`; }).join('')}</tbody></table>
      <div class="c1-row" role="group" aria-label="Compare with">${pool().slice(0, 40).map(h => `<button data-vs="${h.id}" aria-pressed="${h.id === other}" aria-label="${esc(shortName(h.name))}, power ${G.heroPower(h)}" style="--tc:${TIER_COLOR[h.rarity]}"><i>${faceImg(h)}</i><b>${num(G.heroPower(h))}</b></button>`).join('')}</div>
      ${up ? `<div class="sh16-act"><button class="btn ${G.heroPower(up.come) > G.heroPower(up.out) ? 'primary' : ''}" data-act="swap">Swap them in the squad</button></div>` : ''}</div>`;
  }, m => {
    paintCasts(m); if (!m.dataset.vs) { m.dataset.vs = '1'; const on = m.querySelector<HTMLElement>('.c1-row [aria-pressed="true"]'); if (on) on.parentElement!.scrollLeft = on.offsetLeft - on.parentElement!.offsetLeft - 16; }
    m.querySelectorAll<HTMLButtonElement>('[data-vs]').forEach(b => b.onclick = () => { other = b.dataset.vs!; sfx('tap'); const x = m.querySelector('.c1-row')?.scrollLeft ?? 0; refreshSheet(); const r = m.querySelector('.c1-row'); if (r) r.scrollLeft = x; m.querySelector<HTMLElement>(`[data-vs="${CSS.escape(other)}"]`)?.focus({ preventScroll: true }); });
    const s = m.querySelector<HTMLButtonElement>('[data-act="swap"]');
    if (s) s.onclick = () => { const come = isMarshal(id) ? other : id, out = isMarshal(id) ? id : other, at = five().findIndex(h => h.id === out); if (at < 0 || !place(come, at)) { sfx('bad'); return; } sfx('good'); track('marshal_placed', { place: at + 1 }); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); leave(); G.render(); };
  });
}
