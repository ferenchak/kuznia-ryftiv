// v47: every screen stands in a photographed room of the same castle. A room picture exists twice, tall for phones and
// wide for desktops. Things that must stand on something in the picture are placed in the picture's own percentages
// inside `.rm47-pic`, which covers its box the way object-fit does, so they stay on their spot at every screen size.
export type Room = 'temple' | 'altar' | 'heroes' | 'market' | 'guild' | 'forge' | 'rift';
const V = '?v=1';
export const roomSrc = (r: Room, wide: boolean) => `/img/v47/${r}-${wide ? 'wide' : 'tall'}.webp${V}`;
export const roomPicture = (r: Room, cls = '') => `<picture><source media="(min-aspect-ratio: 1/1)" srcset="${roomSrc(r, true)}"><img ${cls ? `class="${cls}"` : ''} src="${roomSrc(r, false)}" alt="" decoding="async"></picture>`;
/** The room behind a whole screen: sharp at the top, falling into its own dark floor under the content. */
export const roomBg = (r: Room) => `<div class="rm47-bg r-${r}" aria-hidden="true">${roomPicture(r)}</div>`;
