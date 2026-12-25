// v60: the three roles in words and pictures: a shield, a cross, a blade. Which trade has which, and what its row is worth: clash5.ts.
import type { HeroClass } from './data';
import { inRow, ROLE, ROW, type Role } from './clash5';
import './roles60.css';

export const ROLES: Record<Role, { name: string; glyph: string; /** what the role is for, in a few words */ job: string; /** in the right row */ on: string; /** in the wrong one */ off: string; lack: string }> = {
  tank: { name: 'Tank', glyph: '<path d="M12 2.500l8 3v6c0 5-3.400 8.300-8 10-4.600-1.700-8-5-8-10v-6z"/>', job: 'stands in front and takes the blows', on: `In front, a tank takes ${Math.round(ROW.tank * 100)}% less damage.`, off: `Put this tank in front to take ${Math.round(ROW.tank * 100)}% less damage.`, lack: 'Your squad has no tank, so the front falls sooner.' },
  support: { name: 'Support', glyph: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', job: 'heals, protects or holds foes back', on: `Behind, a support fills their power ${Math.round(ROW.support * 100)}% sooner.`, off: `Put this support behind to fill their power ${Math.round(ROW.support * 100)}% sooner.`, lack: 'Your squad has no support, so nobody heals or shields the others.' },
  damage: { name: 'Damage', glyph: '<path d="M12 1l3 4.500V14h4.500v3H14v6h-4v-6H4.500v-3H9V5.500z"/>', job: 'brings the other side down', on: `Behind, a damage dealer strikes ${Math.round(ROW.damage * 100)}% harder.`, off: `Put this damage dealer behind to strike ${Math.round(ROW.damage * 100)}% harder.`, lack: 'Your squad has no damage dealer, so fights run long.' },
};
export const roleOf = (cls: HeroClass) => ROLES[ROLE[cls]];
/** The small mark of a role. Its word stands beside it or in the label of what holds it. */
export const roleMark = (cls: HeroClass) => `<svg class="rl60 ${ROLE[cls]}" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">${roleOf(cls).glyph}</svg>`;
/** On the hero card: the role and what it does in its row. */
export const roleLine = (cls: HeroClass) => `<p class="sq-row">${roleMark(cls)}<span><b>${roleOf(cls).name}.</b> ${roleOf(cls).on}</span></p>`;
export const rowText = (cls: HeroClass, at: number) => inRow(cls, at) ? roleOf(cls).on : roleOf(cls).off;
/** What a full squad is missing, if anything. */
export const lackText = (l: { cls: HeroClass }[]) => (['tank', 'support', 'damage'] as Role[]).filter(r => !l.some(h => ROLE[h.cls] === r)).map(r => ROLES[r].lack)[0] ?? '';
