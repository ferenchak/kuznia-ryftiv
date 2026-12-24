// Where the Forge's room picture (1536 x 1024) lies in its box: shared by the living scene (forge3d.ts) and by the still that
// stands in until the scene is ready (forge35.ts), so nothing moves when one takes over from the other.
export const FORGE_W = 1536, FORGE_H = 1024, FORGE_STILL = '/img/v44/forge/still.webp?v=1';
/** The part of the picture that a box of w x h shows: the crucible, the smith and the fires always fit (1350 wide, 760 tall),
 * with the floor cut before the smith's head is. */
export function forgeView(w: number, h: number) { const u = Math.max(1350 / w, 760 / h), vw = w * u, vh = h * u; return { x: 806 - vw / 2, y: Math.max(582 - vh / 2, 190 - Math.max(0, vh - 800) * 0.5), w: vw, h: vh, u }; }
export function placeStill(host: HTMLElement) { const i = host.querySelector<HTMLElement>('.fg-still img'), r = host.getBoundingClientRect(); if (!i || r.width < 4 || r.height < 4) return; const v = forgeView(r.width, r.height);
  i.style.width = `${FORGE_W / v.u}px`; i.style.left = `${-v.x / v.u}px`; i.style.top = `${-v.y / v.u}px`; }
