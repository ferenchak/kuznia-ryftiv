// v77: heroes with a battle model of their own, made from their card picture (README, v77). Everyone else still shares
// the seven class bodies (herolook.ts dresses those). The body is /models/heroes/<id>.glb with its own idle, walk, run,
// hit and victory clips; the weapon is /models/weapons/<weapon>.glb in its own colours, not the tier's.
import type { Fist } from './grip80';

export interface OwnModel {
  /** the hero's own weapon file; its points are in weapons.json */
  weapon: string;
  /** how much bigger the weapon is held in a run, seen from above (the class weapons have RUN_SIZE for that) */
  run: number;
  /** the strike's time in seconds, that of the hero's own class, when HERO_WEAPON (data.ts) lends them another motion */
  strike?: number;
  /** the class whose way of carrying suits this weapon between fights, when the motion is borrowed */
  carry?: 'hammer';
  /** held in both hands in a fight, though its motion is a one-handed one */
  two?: true;
  /** a handle too thick for the hand is made this much thinner, and a small hand this much larger, so the fingers close */
  thin?: number; hand?: number;
  /** v117: a short weapon for one hand: it hangs at the side, is raised beside the shoulder on guard, and the other arm stays free */
  one?: true;
  /** v121: a short heavy gun: one hand on the grip, the other under the barrel (`sup` in weapons.json) */
  prop?: true;
  /** v121: carried with the edge ahead, not the broad side: the horns of a pick would cross the face, and tipped this far forward; how much of the bow after a blow the body takes (1 = all: Harrok's back is bare under the plate); and carried this much higher, in arm lengths */
  edge?: number; /** the left thumb laid further round the handle when a blow lands, in radians */ tuck?: number; bend?: number; high?: number;
  /** v118: how much further out and forward the weapon hand is held, in arm lengths: a wide body would swallow it */
  out?: number;
  /** v137: an archer with a broad chest: how much further to the right the bow is held, and how far the string is drawn (arm lengths) */
  draw?: [number, number];
  /** v119: how far the free arm is held off the body between fights, in radians: a belt full of bags would touch the fist */
  clear?: number;
  /** v117: hands modelled as closed fists (grip80.ts): the way a handle runs through each at rest, toward the thumb, in the model's space */
  fist?: { r: Fist; /** v121: left out, an open hand is closed on the handle finger by finger */ l?: Fist };
  /** how far the weapon is lowered while it aims, in arm lengths: a big bow would cover the face */
  low?: number;
  /** more light in a run, for the darkest armour (1 is the usual) */
  lift?: number;
  /** how much the colours are deepened in a run (1.5 is the usual): less for warm leather and brass, which would turn orange */
  sat?: number;
  /** two lights under the hood, from the head bone: height, forward, half the distance between them, size, colour */
  eyes?: { y: number; z: number; x: number; r: number; color: number };
  /** v142: what the other hand holds up while one hand works the gun: the file of a small plate with a bar for the fist */
  off?: string;
  /** v145: where that hand holds it: forward, across (minus: to the hero's left), up from the shoulders, in arm lengths */
  offAt?: [number, number, number];
  /** where the hand with a pistol rests while standing (forward, to the side, up; in arm lengths) */
  hip?: [number, number, number];
  /** something carried on the back: its file, height (the body is 2 high) and where its middle hangs from the upper spine */
  back?: { file: string; height: number; y: number; z: number; tilt: number };
}
export const OWN: Record<string, OwnModel> = {
  eos: { weapon: 'eos-staff', run: 1.2, lift: 1.5, eyes: { y: 0.07, z: 0.13, x: 0.035, r: 0.014, color: 0x7ff6ff } },
  bor: { weapon: 'bor-hammer', run: 1.05 },
  wren: { weapon: 'wren-crossbow', run: 1.05, low: 0.3, lift: 1.25 },
  vixen: { weapon: 'vixen-harpoon', run: 1.0 },
  kael: { weapon: 'kael-hammer', run: 1.1, strike: 0.17, back: { file: 'kael-gate', height: 1.05, y: 0, z: -0.34, tilt: 0.12 } },
  lira: { weapon: 'lira-hammer', run: 1.15, low: 0.25, strike: 0.12, carry: 'hammer', lift: 1.35 },
  tor: { weapon: 'tor-hammer', run: 1.1, strike: 0.17 },
  olena: { weapon: 'olena-rod', run: 1.3, thin: 0.85, hand: 1.25, low: 0.12 },
  pylyp: { weapon: 'pylyp-hook', run: 1.15, strike: 0.1, carry: 'hammer', two: true, thin: 0.8, hand: 1.12 },
  hnat: { weapon: 'hnat-hammer', run: 1.2, thin: 0.85, fist: { r: [0, 0, 1, 0.3], l: [0, 0, 1, 0.3] }, lift: 0.75, sat: 0.9 },
  sava: { weapon: 'sava-axe', run: 1.1, out: 0.12, high: 0.2, low: 0.07, strike: 0.1, fist: { r: [0.32, 0.06, 0.94, 0.5] }, lift: 0.8, sat: 0.9 },
  kit: { weapon: 'kit-blaster', run: 1.1, out: 0.3, low: 0.12, fist: { r: [0.41, -0.37, 0.83, 0.6], l: [0.8, 0.55, 0.22, 0.6] }, sat: 1.05 },
  lada: { weapon: 'lada-syringe', run: 1.5, one: true, low: 0.22, fist: { r: [-0.11, 0.98, -0.13, 0.6], l: [0, 0, 1] }, lift: 1.15, sat: 1 },
  zina: { weapon: 'zina-staff', run: 1.2, low: 0.14, fist: { r: [-0.18, 0.96, 0.19, 0.6], l: [-0.15, 0.04, 0.99] } },
  ostap: { weapon: 'ostap-hammer', run: 1.15, thin: 0.9, fist: { r: [-0.21, -0.15, 0.97, 0.6, 0, -0.35] }, lift: 0.8, sat: 1.05 },
  zoryana: { weapon: 'zoryana-hammer', run: 1.12, tuck: 0.9, fist: { r: [-0.13, 0.96, 0.24, 0.6] }, lift: 0.9 },
  fedir: { weapon: 'fedir-staff', run: 1.1, strike: 0.15, thin: 0.62, clear: 0.5, fist: { r: [0.37, 0.89, 0.27, 0.6], l: [-0.38, 0.93, 0.02] }, sat: 1 },
  oles: { weapon: 'oles-pistol', run: 1.3, one: true, fist: { r: [0.43, 0.83, -0.35, 0.6], l: [-0.6, 0.14, 0.79] } },
  mykyta: { weapon: 'mykyta-pick', run: 1.12, edge: 0.55, out: 0.17, low: 0.16, strike: 0.1, fist: { r: [0.61, 0.71, -0.35, 0.6, 0.12, -0.75, 0.6] }, sat: 0.95 },
  iryna: { weapon: 'iryna-mace', run: 1.2, one: true, out: 0.25, fist: { r: [0.95, 0.25, 0.21, 0.6], l: [0.74, -0.09, -0.67] } },
  ruzha: { weapon: 'ruzha-staff', run: 1.1, low: 0.16, strike: 0.15, fist: { r: [0.46, 0.86, 0.22, 0.6], l: [-0.13, 0.92, 0.38] } },
  yevka: { weapon: 'yevka-hammer', run: 1.12, fist: { r: [0.09, 0.98, 0.16, 0.6, 0, -1.1, 0.5] } },
  taras: { weapon: 'taras-hammer', run: 1.08, out: 0.18, fist: { r: [0.84, 0.31, -0.45, 0.6, 0, -0.35] } },
  bohdan: { weapon: 'bohdan-mace', run: 1.3, one: true, out: 0.22, fist: { r: [0, 0.1, 1, 0.6], l: [0, 0.1, 1, 0.6] } }, // v139: Gorhak's body with the helm, the paint and the finials of Belthar's card (art-src/heroes139/bohdan.py)
  halyna: { weapon: 'halyna-mace', run: 1.25, one: true, out: 0.22, fist: { r: [0.09, 0.98, 0.16, 0.6] } }, // v144: Brunna's rig with the face, the hair and the paint of Halanor's card (art-src/heroes139/kit.py)
  stepan: { weapon: 'stepan-mace', run: 1.25, one: true, out: 0.26, fist: { r: [0, 0.1, 1, 0.6], l: [0, 0.1, 1, 0.6] } }, // v144: Gorhak's body, broad, with the beard, the collar and the gear of Gromdin's card (art-src/heroes139/kit.py)
  myron: { weapon: 'myron-blaster', run: 1.25, one: true, off: 'myron-tablet', fist: { r: [0, 0.1, 1, 0.6], l: [0, 0.1, 1, 0.6] } },
  mia: { weapon: 'mia-crystal', run: 1.3, one: true, off: 'mia-tablet', offAt: [0.6, -0.86, -0.6], fist: { r: [0.09, 0.98, 0.16, 0.6] } }, // v145: Brunna's rig, slimmer, with the face, the leather and the spire of Miael's card; the crystal is levelled like a gun
  vira: { weapon: 'vira-sceptre', run: 1.3, one: true, off: 'vira-page', offAt: [0.62, -0.94, -0.58], fist: { r: [0.09, 0.98, 0.16, 0.6] } }, // v145: the same rig with the face, the bob, the flask and the cables of Viriel's card
  yarko: { weapon: 'yarko-harpoon', run: 1.15, fist: { r: [0, 0.1, 1, 0.6], l: [0, 0.1, 1, 0.6] } }, // v142: the same body, Skarn's helm, leather and harpoon gun (art-src/heroes139/kit.py)
  vovk: { weapon: 'vovk-bow', run: 1.25, clear: 0.55, low: 0.12, draw: [0.2, 0.84], fist: { r: [0, 0.1, 1, 0.6], l: [0, 0.1, 1, 0.6] } }, // v137: Gorhak's own body from Tripo, the rig made here
  bila: { weapon: 'bila-bow', run: 1.3, clear: 0.5, fist: { r: [0, 0.1, 1, 0.6], l: [0, 0.1, 1, 0.6] } }, // v137: Strixa's own body from Tripo, the rig made here (heroes130/rig.py)
  orysia: { weapon: 'orysia-pistol', run: 1.3, one: true, off: 'orysia-lantern', offAt: [0.3, -0.52, -0.84], hip: [0.2, 0.74, -0.68], fist: { r: [0.7, 0.64, -0.32, 0.6], l: [0.7, 0.64, -0.32, 0.6] } }, // v149: Danael's slim body with a head, a tabard and gloves of her own (art-src/heroes139/orysia.py)
  marta: { weapon: 'marta-syringe', run: 1.2, strike: 0.1, carry: 'hammer', two: true, fist: { r: [0.7, 0.64, -0.32, 0.6], l: [-0.11, 0.61, 0.78, 0.6] } }, // v157: Danael's slim body, a diver's helmet with a lit window, a flask on the hip (art-src/heroes139/marta.py)
  svit: { weapon: 'svit-staff', run: 1.2, carry: 'hammer', low: 0.14, out: 0.2, fist: { r: [-0.18, 0.96, 0.19, 0.6], l: [-0.15, 0.04, 0.99] } }, // v157: Zinael's body, the hood empty, a closed robe, stoles (art-src/heroes139/svit.py)
  alder: { weapon: 'alder-staff', run: 1.15, carry: 'hammer', low: 0.14, out: 0.2, fist: { r: [-0.18, 0.96, 0.19, 0.6], l: [-0.15, 0.04, 0.99] } }, // v157: the same body, a bearded face, a green coat (art-src/heroes139/alder.py)
  lesya: { weapon: 'lesya-pen', run: 1.3, one: true, off: 'lesya-tablet', offAt: [0.62, -0.94, -0.58], fist: { r: [0.09, 0.98, 0.16, 0.6] } }, // v153: Brunna's plate, Zinael's hooded head, a cape and the paint of Lethiel's card (art-src/heroes139/lesya.py)
  danka: { weapon: 'danka-harpoon', run: 1.2, one: true, prop: true, strike: 0.14, fist: { r: [0.7, 0.64, -0.32, 0.6], l: [-0.88, 0, 0.48] } },
  ivo: { weapon: 'ivo-axe', run: 1.12, bend: 0.35, strike: 0.1, fist: { r: [0.61, -0.07, 0.79, 0.6], l: [-0.95, -0.12, 0.28, 0.6] } },
  nyx: { weapon: 'nyx-staff', run: 1.2, eyes: { y: 0.07, z: 0.13, x: 0.035, r: 0.014, color: 0x7ff6ff } },
};
/** v128: heroes who still fight in the class body, with the weapon (and the shield) of their own card in its hands (art-src/heroes127/gear.py). */
export interface Gear { weapon: string; shield?: string; /** their sizes in a run */ run: number; runShield?: number; /** v129: carried across the body and struck from the hip, both hands on it (see OwnModel) */ two?: boolean }
export const GEAR: Record<string, Gear> = {
  bohdan: { weapon: 'bohdan-mace', shield: 'bohdan-shield', run: 1.3, runShield: 1 },
  halyna: { weapon: 'halyna-mace', shield: 'halyna-shield', run: 1.25, runShield: 1 },
  stepan: { weapon: 'stepan-mace', shield: 'stepan-shield', run: 1.25, runShield: 1 },
}; // the maces, shields and the syringe of the others wait in git, commit 0dddc6a, until those heroes have bodies of their own
/** Raise it when a file in public/models changes: the browsers keep them for long. */
export const OWN_V = 19;
/** v78: the hero stands a little larger than the room's scale, so the eye finds him; what can hit him has not grown. */
export const HERO_K = 1.15;
