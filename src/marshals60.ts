// v60: where each of the forty comes from and why they serve. The frame of the story (chapter "The charge", data.ts): the
// Crack cut the Marches into pieces, you are charged with clearing the rifts between them and joining them again, and every
// hero you lead speaks for one piece. Shown on the hero's card, under the superpower. Nothing is stored.
import { esc } from './grid';

/** land: the piece of the Marches; tale: who they were there, and what they want from the road ahead. */
const L = (land: string, tale: string) => ({ land, tale });
export const LANDS: Record<string, { land: string; tale: string }> = {
  bor: L('Old Bridge', 'His forge stood by the bridge until the bridge fell. He will build it again, and he wants both banks to walk across it.'),
  lira: L('The Scrapyard', 'She grew up on what other towns threw away. A joined country, she says, throws away better things.'),
  wren: L('Greywood', 'He knew every wolf in that forest by its step. He serves until a child can cross it alone at night.'),
  eos: L('The Crystal Fault', 'She lost her sight there, and has heard the ore singing ever since. Now she hears which lands are still calling.'),
  tor: L('The East Gate', 'It opened that gate for ninety years. It is looking for a new city to stand in front of.'),
  olena: L('The White Tents', 'Her field hospital treated both sides of every quarrel. She joined so that there would be only one side.'),
  pylyp: L('The Deep Seams', 'The Rift ate the mine in one night, and his crew with it. He goes down first so that nobody else has to.'),
  hnat: L('Sootrow', 'He swept its chimneys for forty years. The street is gone, but he still carries the keys to every door on it.'),
  danka: L('The Ice Terraces', 'She left with one egg and came back with a wolf. Her people sent her to learn whether the lowlands keep their word.'),
  bohdan: L('The Drowned Chapel', 'He rang the bell there while the water rose. When the lands are one again, he means to ring it for all of them.'),
  ruzha: L('Lantern Meadows', 'Her hives stood on a hill the Rift went round. She brings honey to anyone who will plant flowers along the road.'),
  sava: L('The Under-roads', 'He drew the tunnels that join every valley to the next. Nobody believed they met. He wants to prove it on foot.'),
  mia: L('Spirewatch', 'She called every town from the old church spire until one answered. It was yours.'),
  nyx: L('Nowhere on the map', 'She came down with the first light out of the Crack. In one of her three futures the lands hold together, and she is working on that one.'),
  vixen: L('Foxmarsh', 'Her people hunted the marsh and paid no lord. She follows you because you asked and did not order.'),
  ostap: L('The Rivet Works', 'It built bridges until there was nothing left to join. Your charge is the first work order it has had in seven years.'),
  marta: L('Lantern Ward', 'It kept a ward of forty beds alight through the whole first winter. It counts a country as one more patient.'),
  kael: L('The Capital', 'He held the last gate while the capital went down behind him. He will not rest until something stands where it stood.'),
  vira: L('The Rune Archive', 'She was correcting a line about the end of the world when it answered. She wants to write a better ending.'),
  yevka: L('Choir Hill', 'The hall burned with the hymn half sung. She is looking for enough voices to finish it.'),
  taras: L('Frostford', 'He cooled his blades in a river that froze and never thawed. He serves whoever can bring the river back.'),
  zoryana: L('The Observatory', 'She was counting stars when one fell into her hand. She follows the rest of them, land by land.'),
  kit: L('Lower Town', 'Every lock in Lower Town was his, and so was every way round it. He was promised a town with more doors.'),
  myron: L('The Line Yards', 'It carried light between towns until the lines were cut. It remembers every pole and wants them all back up.'),
  lesya: L('Scribes Row', 'She copied the old laws by hand, and one copy was saved. When the lands agree on a law, she has it ready.'),
  yarko: L('Thornwood', 'He set traps to keep strangers out. Seven years alone taught him to set a table instead.'),
  bila: L('The High Rookery', 'From up there she watched the lights of the towns go out, one by one. She counts them again every night.'),
  vovk: L('The Grey Steppe', 'No clan would have him, so he made one. He has three wolves in it, and room for a country.'),
  zina: L('Kettle Rest', 'Her tea house stood where four roads met. The roads are gone. The kettle is still warm.'),
  iryna: L('The Glass Court', 'Every mirror there broke that night, and one of the pieces kept looking back. She wants to know which of them was left behind.'),
  svit: L('The Dark Valley', 'It has had no sunrise since the Crack. She walks out in front, and people come to their doors to see.'),
  stepan: L('Millbrook', 'His mill fed three valleys that no longer speak to each other. He says it is hard to quarrel over the same loaf.'),
  halyna: L('Palisade', 'She held the wall for a week and nobody came. She serves so that next time somebody does.'),
  fedir: L('Cartwright Cross', 'He mends what breaks on the road, and lately that is the road itself.'),
  lada: L('The Green Ruins', 'Everything grew back there except the people. She takes a little moss to each land and waits to see who follows.'),
  ivo: L('The Cliff Towns', 'They hang from the rock by ropes, and he tied most of them. He can tie a valley to a valley, given enough rope.'),
  orysia: L('The Quiet Border', 'She carried letters over it when letters were forbidden. If the lands are joined, she is out of work, and glad of it.'),
  mykyta: L('Molehill', 'His town moved under the ground the night the sky broke. He digs toward the others, a little every day.'),
  oles: L('The Edge of the Crack', 'He walked along it and will not say what he saw. He only says that there is not much time, and joins you.'),
  alder: L('The First Field', 'He was one oak among many until the shard fell through him. His roots still reach every land, and they ache.'),
};
/** The hero's land and tale, for the card. */
export const landHTML = (hid?: string, line = '') => { const l = LANDS[hid ?? '']; return l ? `<section class="land60"><h3>${esc(l.land)}</h3>${line ? `<p>${esc(line)}</p>` : ''}<p>${esc(l.tale)}</p></section>` : ''; };
