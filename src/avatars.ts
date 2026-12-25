import { COMMON_HERO, type HeroClass } from './data';

// Avatars are the heroes themselves: each has its own head-and-shoulders picture, cut from the full figure at full
// sharpness by art-src/heroes47/faces.py.
/** A hero's face for any small picture. The box around it is square, `position: relative`, and hides what sticks out. */
export const faceImg = (h: { cls: string; hid?: string }) => `<img class="face47" src="/img/v60/h/f-${h.hid ?? COMMON_HERO[h.cls as HeroClass]}.webp?v=3" alt="" width="240" height="240" decoding="async" draggable="false">`;
