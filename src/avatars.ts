import { img } from './cards';
import { COMMON_HERO, type HeroClass } from './data';

// Avatars are the heroes themselves: a head-and-shoulders crop of each hero's cut-out art (c-<id>).
// [image width, left, top] in % of the square avatar, measured from the art so every face sits centred.
export const FACE: Record<string, [number, number, number]> = {"alder":[263.6,-79.2,-33.5],"bila":[181.2,-33.4,10.4],"bohdan":[341.2,-115.5,-61.1],"bor":[252.2,-55.9,1.4],"danka":[214.8,-48.8,-31.1],"eos":[341.2,-120.6,-23.5],"fedir":[276.2,-60.5,-24.7],"halyna":[241.7,-68.4,10.4],"hnat":[290.0,-115.3,-29.5],"iryna":[175.8,-44.9,12.2],"ivo":[241.7,-63.6,-5.3],"kael":[276.2,-86.7,-63.3],"kit":[200.0,-56.0,9.0],"lada":[223.1,-74.9,5.1],"lesya":[193.3,-37.0,10.1],"lira":[290.0,-115.3,-1.9],"marta":[207.1,-53.6,-15.0],"mia":[252.2,-71.0,-39.0],"mykyta":[232.0,-77.6,-37.0],"myron":[322.2,-120.8,14.0],"nyx":[200.0,-52.0,-26.0],"olena":[263.6,-66.0,-1.8],"oles":[290.0,-92.1,-44.0],"orysia":[223.1,-45.9,11.8],"ostap":[322.2,-114.3,-69.8],"pylyp":[305.3,-124.0,-4.3],"ruzha":[241.7,-70.8,-31.9],"sava":[214.8,-55.3,-46.1],"stepan":[322.2,-98.2,14.0],"svit":[223.1,-57.1,9.5],"taras":[263.6,-72.6,-49.3],"tor":[386.7,-104.7,-92.3],"vira":[241.7,-68.4,-27.1],"vixen":[241.7,-56.3,-12.6],"vovk":[322.2,-85.3,-63.3],"wren":[276.2,-52.2,-4.0],"yarko":[214.8,-49.9,9.7],"yevka":[214.8,-43.4,14.0],"zina":[193.3,-54.4,0.5],"zoryana":[290.0,-105.2,9.7]};

/** A hero's face for any small picture. The box around it is square, `position: relative`, and hides what sticks out. */
export function faceImg(h: { cls: HeroClass; hid?: string }) {
  const id = h.hid ?? COMMON_HERO[h.cls], [w, x, y] = FACE[id] ?? [180, -40, -8];
  return img(`c-${id}-sm`, '', '').replace('<img ', `<img style="position:absolute;max-width:none;height:auto;object-fit:fill;width:${w}%;left:${x}%;top:${y}%" `);
}
