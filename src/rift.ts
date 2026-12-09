// Hold the Rift: an endless defense on Canvas 2D. One hero, waves out of the crack, harder every second.
// The run always ends in defeat; everything picked up is kept. main.ts turns the result into gold, dust and ore.
import type { Power } from './data';
import { sfx } from './sound';
import './run13.css';

export interface RunHero {
  name: string; cls: string; art: string; tier: number; power: number; hpMul: number; spdMul: number; sp: Power; startHp: number;
}
export interface RunOpts { hero: RunHero; depth: number; practice: boolean; heartsLeft: number; keysLeft: number; tutorial: boolean; enemyArt: (i: number) => string; arenaArt: string;
  groundArt?: string; propArt?: (i: number) => string; iconArt?: (sheet: 1 | 2) => string;
  /** delve: closed rooms one after another, 10 to a floor, a guardian in the 10th. hold: the endless open field. */
  mode?: 'hold' | 'delve';
  /** A rigged GLB with run, idle and attack clips; when it loads, it replaces the painted hero in the run. */
  heroModel?: string;
  /** delve: the depth's gold multiplier, so the gold in the HUD is the gold that is paid. */
  goldMul?: number;
  /** delve: the floor's painting (fl-<depth>); the 3D room takes its tint and accent from it. */
  floorArt?: string;
  /** delve: the treasure cache as a GLB, shown in the 3D room. */
  chestModel?: string }
export interface RunResult { rooms: number; floorCleared: boolean; seconds: number; kills: number; ore: number; bosses: number; hearts: number; gkeys: number; level: number; picks: string[]; left: boolean;
  /** delve: gold banked from cleared rooms (room-clear piles and treasure chests). */
  bankGold?: number;
  /** delve: the room the hero fell in; undefined on a clear or when leaving. Loot from that room is lost. */
  lostRoom?: number;
  /** delve: guaranteed ore drops collected (rooms 5 and 8, the guardian). */
  oreRooms?: number }

let W = 720, H = 1280;
/** A WebGL context can be made here (checked once, then released). */
function webglOk() {
  try { const c = document.createElement('canvas'), g = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null; if (!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}
// The run is an open field much larger than the screen; the camera follows the hero.
let WW = 2600, WH = 2600;
let RIFT = { x: WW / 2, y: WH / 2 };
const RIFT_PATH = [[-180, 4], [-120, -12], [-70, 6], [-20, -9], [30, 7], [85, -5], [135, 9], [185, -2]];
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
let rmOn = rmq.matches; rmq.addEventListener?.('change', e => { rmOn = e.matches; });
const reduced = () => rmOn;

// ---------- power-ups ----------
type Fam = 'Blade' | 'Ward' | 'Rift' | 'Fortune';
interface Card { id: string; name: string; fam: Fam; text: (v: number) => string; base: number; glyph?: string }
// How the hero attacks, so the attack-changing powers can say what they do for this hero.
let STYLE: 'melee' | 'shot' | 'orb' = 'shot';
const foes = (n: number) => `${n} more ${n === 1 ? 'foe' : 'foes'}`;
const CARDS: Card[] = [
  { id: 'whet', name: 'Whetstone', fam: 'Blade', base: 0.15, text: v => `+${pc(v)} damage` },
  { id: 'quick', name: 'Quick hands', fam: 'Blade', base: 0.12, text: v => `+${pc(v)} attack speed` },
  { id: 'split', name: 'Split shot', fam: 'Blade', base: 1, text: v => `+${Math.round(v)} projectile or swing` },
  { id: 'keen', name: 'Keen edge', fam: 'Blade', base: 0.08, text: v => `+${pc(v)} crit chance, crits deal double` },
  { id: 'reach', name: 'Long reach', fam: 'Blade', base: 0.15, text: v => `+${pc(v)} range and area` },
  { id: 'exec', name: 'Executioner', fam: 'Blade', base: 0.06, text: v => `Finish non-elites under ${pc(v)} health` },
  { id: 'fury', name: 'Bloodied fury', fam: 'Blade', base: 0.5, text: v => `+${pc(v / 100)} damage per 1% health missing` },
  { id: 'hide', name: 'Thick hide', fam: 'Ward', base: 0.15, text: v => `+${pc(v)} max health` },
  { id: 'regen', name: 'Regrowth', fam: 'Ward', base: 0.008, text: v => `Heal ${(v * 100).toFixed(1)}% a second` },
  { id: 'iron', name: 'Iron skin', fam: 'Ward', base: 0.08, text: v => `${pc(v)} less damage taken` },
  { id: 'thorns', name: 'Thorns', fam: 'Ward', base: 0.3, text: v => `Reflect ${pc(v)} of contact damage` },
  { id: 'wind', name: 'Second wind', fam: 'Ward', base: 1, text: () => 'Come back once at 30% health' },
  { id: 'fleet', name: 'Fleet foot', fam: 'Ward', base: 0.1, text: v => `+${pc(v)} move speed` },
  { id: 'orb', name: 'Guard orb', fam: 'Ward', base: 1, text: v => `Block one hit every ${Math.max(1.5, 4 - (v - 1) * 0.5).toFixed(1)} s` },
  { id: 'ember', name: 'Ember trail', fam: 'Rift', base: 0.25, text: v => `Your steps burn the ground for ${pc(v)} a second` },
  { id: 'spark', name: 'Chain spark', fam: 'Rift', base: 0.1, text: v => `${pc(v)} of hits jump to 3 more enemies` },
  { id: 'frost', name: 'Frost shard', fam: 'Rift', base: 0.15, text: v => `${pc(v)} chance to freeze for 1 s` },
  { id: 'shards', name: 'Orbit shards', fam: 'Rift', base: 2, text: v => `${Math.round(v)} shards circle you for 40%` },
  { id: 'nova', name: 'Rift nova', fam: 'Rift', base: 1.2, text: v => `Every 6 s, ${pc(v)} around you` },
  { id: 'thunder', name: 'Thunder call', fam: 'Rift', base: 2, text: v => `Every 3 s, ${pc(v)} on a random enemy` },
  { id: 'venom', name: 'Venom', fam: 'Rift', base: 0.1, text: v => `Hits poison for ${pc(v)} a second` },
  { id: 'magnet', name: 'Magnet', fam: 'Fortune', base: 0.35, text: v => `+${pc(v)} pickup radius` },
  { id: 'scholar', name: 'Scholar', fam: 'Fortune', base: 0.15, text: v => `+${pc(v)} experience` },
  { id: 'prosp', name: 'Prospector', fam: 'Fortune', base: 0.12, text: v => `+${pc(v)} ore drop chance` },
  { id: 'lucky', name: 'Lucky star', fam: 'Fortune', base: 0.25, text: v => `Rare drops x${(1 + v).toFixed(2)}` },
  { id: 'calm', name: 'Calm mind', fam: 'Fortune', base: 0.1, text: v => `Superpower ${pc(v)} faster` },
  { id: 'hearty', name: 'Hearty', fam: 'Fortune', base: 0.08, text: v => `Heal ${pc(v)} on each level-up` },
  { id: 'goldt', name: 'Gold tooth', fam: 'Fortune', base: 0.1, text: v => `+${pc(v)} gold` },
  // v13: five powers that change how the attack behaves. Each works for shooters, melee heroes and the oracle's motes.
  { id: 'glance', name: 'Glancing sigil', fam: 'Blade', base: 1, glyph: '<path d="M3 18l7-9 4 6 7-11"/><circle cx="10" cy="9" r="1.6"/><circle cx="14" cy="15" r="1.6"/>',
    text: v => STYLE === 'melee' ? `Each swing sends a shockwave into ${foes(Math.round(v))} beyond your reach` : STYLE === 'orb' ? `Mote hits arc on to ${foes(Math.round(v))}` : `Shots glance on to ${foes(Math.round(v))}` },
  { id: 'flank', name: 'Flanking brands', fam: 'Blade', base: 0.4, glyph: '<path d="M12 4v16M4 12h5M15 12h5M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
    text: v => STYLE === 'melee' ? `Your swing reaches ${pc(v)} wider to the sides` : STYLE === 'orb' ? `Two more motes circle you at ${pc(v)} damage` : `Two side shots at ${pc(v)} damage` },
  { id: 'rear', name: 'Backbiter rune', fam: 'Blade', base: 0.5, glyph: '<path d="M20 12H5M9 7l-5 5 5 5"/><path d="M15 6l5 6-5 6"/>',
    text: v => STYLE === 'melee' ? `A back-swing hits behind you for ${pc(v)}` : STYLE === 'orb' ? `A mote turns the other way for ${pc(v)}` : `A shot flies behind you for ${pc(v)}` },
  { id: 'cinder', name: 'Cinder hex', fam: 'Rift', base: 0.3, glyph: '<path d="M12 3c3 4 6 6 6 11a6 6 0 01-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/>',
    text: v => `Hits set foes burning for ${pc(v)} of your attack a second` },
  { id: 'rime', name: 'Rimebound edge', fam: 'Rift', base: 0.12, glyph: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
    text: v => `Hits chill foes; chilled foes take +${pc(v)} damage` },
];
export const CARD_COUNT = CARDS.length;
const pc = (v: number) => `${Math.round(v * 100)}%`;
const RAR = [{ n: 'Common', m: 1, w: 60 }, { n: 'Rare', m: 1.5, w: 28 }, { n: 'Epic', m: 2, w: 10 }, { n: 'Rift-touched', m: 3, w: 2 }];
const FAM_COL: Record<Fam, string> = { Blade: '#e2562a', Ward: '#3f8fd9', Rift: '#14a596', Fortune: '#c4901f' };

// ---------- enemies ----------
interface EDef { hp: number; dmg: number; spd: number; r: number; art: number; w?: number; elite?: boolean; boss?: boolean; at: number; fly?: boolean }
const ENEMIES: Record<string, EDef> = {
  shard: { w: 10, hp: 10, dmg: 5, spd: 95, r: 22, art: 0, at: 0 },
  hound: { w: 5, hp: 8, dmg: 6, spd: 175, r: 24, art: 1, at: 20 },
  husk: { w: 2, hp: 60, dmg: 12, spd: 55, r: 34, art: 2, elite: true, at: 45 },
  sling: { w: 3, hp: 18, dmg: 8, spd: 80, r: 24, art: 3, at: 75 },
  geode: { w: 2, hp: 30, dmg: 7, spd: 70, r: 26, art: 4, elite: true, at: 105 },
  wisp: { w: 3, hp: 12, dmg: 15, spd: 125, r: 22, art: 5, at: 135 },
  shield: { w: 2, hp: 45, dmg: 10, spd: 60, r: 30, art: 6, elite: true, at: 165 },
  imp: { w: 4, hp: 9, dmg: 7, spd: 185, r: 22, art: 9, at: 30, fly: true },
  spider: { w: 4, hp: 14, dmg: 8, spd: 140, r: 28, art: 10, at: 50 },
  beetle: { w: 2, hp: 70, dmg: 12, spd: 50, r: 38, art: 8, elite: true, at: 60 },
  jelly: { w: 2, hp: 20, dmg: 14, spd: 60, r: 26, art: 13, at: 90, fly: true },
  serpent: { w: 2, hp: 28, dmg: 10, spd: 70, r: 32, art: 12, at: 120 },
  brute: { w: 1, hp: 170, dmg: 20, spd: 45, r: 48, art: 11, elite: true, at: 150 },
  boss: { hp: 400, dmg: 25, spd: 60, r: 52, art: 7, elite: true, boss: true, at: 9999 },
};
// v13: foes arrive a few at a time. Depth 1 knows three kinds; each floor adds one new foe and one elite.
// Room 2 of a floor shows the new foe alone. Past the table the floors cycle and the depth scaling carries on.
const FLOOR_FOES: { foe: string; elite: string }[] = [
  { foe: 'hound', elite: 'husk' }, { foe: 'sling', elite: 'geode' }, { foe: 'spider', elite: 'beetle' }, { foe: 'imp', elite: 'shield' },
  { foe: 'serpent', elite: 'brute' }, { foe: 'wisp', elite: 'husk' }, { foe: 'jelly', elite: 'brute' },
];
const RANGED = new Set(['sling', 'serpent']);
// Four guardians, one per floor in turn. Each has a fixed attack order with a one-second tell, and one more attack below half health.
type BossAtk = 'slam' | 'summon' | 'charge' | 'volley' | 'ring';
interface Guardian { name: string; art: number; r: number; filter: string; seq: BossAtk[]; extra: BossAtk }
const BOSSES: Guardian[] = [
  // v14: each guardian has its own painted figure (enemy-14..17), drawn in the same style as the heroes.
  { name: 'The Breach Warden', art: 14, r: 52, filter: 'none', seq: ['slam', 'summon', 'charge'], extra: 'ring' },
  { name: 'Mother Geode', art: 15, r: 58, filter: 'none', seq: ['volley', 'slam', 'summon'], extra: 'charge' },
  { name: 'The Carapace Tyrant', art: 16, r: 60, filter: 'none', seq: ['charge', 'charge', 'slam'], extra: 'volley' },
  { name: 'The Hollow Colossus', art: 17, r: 64, filter: 'none', seq: ['slam', 'volley', 'charge'], extra: 'summon' },
];
// Hand-made room layouts in room units (0..1 across, 0..1 down the floor). p = rock pillar, c = crystal, b = low stone block.
type LayoutItem = [kind: 'p' | 'c' | 'b', x: number, y: number];
const row = (y: number, x0: number, x1: number, n: number): LayoutItem[] => Array.from({ length: n }, (_, i) => ['b', x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0), y] as LayoutItem);
const col = (x: number, y0: number, y1: number, n: number): LayoutItem[] => Array.from({ length: n }, (_, i) => ['b', x, y0 + (y1 - y0) * (n > 1 ? i / (n - 1) : 0)] as LayoutItem);
const LAYOUTS: LayoutItem[][] = [
  [['p', 0.27, 0.3], ['p', 0.73, 0.3], ['p', 0.27, 0.66], ['p', 0.73, 0.66]], // four pillars
  [...col(0.32, 0.3, 0.58, 4), ...col(0.68, 0.3, 0.58, 4)], // two lanes
  [...row(0.62, 0.2, 0.36, 2), ...row(0.62, 0.64, 0.8, 2), ['c', 0.5, 0.3]], // cover line with a gap
  [['p', 0.24, 0.28], ['p', 0.5, 0.47], ['p', 0.76, 0.66]], // diagonal
  [...row(0.4, 0.14, 0.42, 3), ...row(0.62, 0.58, 0.86, 3)], // chicane
  [['c', 0.18, 0.28], ['c', 0.82, 0.28], ['c', 0.18, 0.72], ['c', 0.82, 0.72], ['p', 0.5, 0.5]], // corners and a centre rock
  [...row(0.56, 0.38, 0.62, 3), ['b', 0.3, 0.46], ['b', 0.7, 0.46]], // bastion, open to the far wall so it never traps the way in
  [['c', 0.5, 0.3], ['c', 0.3, 0.42], ['c', 0.7, 0.42], ['c', 0.3, 0.62], ['c', 0.7, 0.62]], // crystal ring
  [['p', 0.3, 0.5], ['p', 0.7, 0.5], ...row(0.3, 0.44, 0.56, 2), ...row(0.7, 0.44, 0.56, 2)], // cross
];
interface Enemy { k: string; d: EDef; x: number; y: number; hp: number; max: number; slow: number; stun: number; hitCd: number; t: number; poison: number; poisonT: number; intent?: string; intentT?: number; vx?: number; vy?: number; fuse?: number; dead?: boolean; hitFlash?: number; touch?: number; chargeT?: number; pop?: number; emerge?: number; hold?: number; g?: Guardian; seqI?: number; enr?: boolean; numFx?: Fx; numAt?: number; burn?: number; burnT?: number; chill?: number; stk?: number; detour?: number; dvx?: number; dvy?: number }
interface Shot { kind?: 'arrow' | 'bolt' | 'zap' | 'orb'; x: number; y: number; vx: number; vy: number; dmg: number; r: number; life: number; foe?: boolean; chain?: number; splash?: number; pierce?: number; hit?: Set<Enemy>; col: string }
interface Drop { x: number; y: number; k: 'xp' | 'ore' | 'heal' | 'heart' | 'key' | 'gold'; v: number; t: number; g?: boolean; fl?: number; fx0?: number; fy0?: number }
interface Fx { x: number; y: number; r: number; t: number; life: number; col: string; ring?: boolean; text?: string; kind?: 'slash' | 'spark' | 'dust' | 'bolt' | 'poof' | 'num'; a?: number; arc?: number; vx?: number; vy?: number; num?: number; crit?: boolean; t1?: number }
interface Zone { x: number; y: number; r: number; dps: number; t: number; slow?: number; heal?: number; boom?: number; fire?: boolean; t0?: number }
interface Prop { x: number; y: number; r: number; art: number; s: number; block?: boolean }
interface Ally { t: number; a: number; dmg: number; cd: number; kind: 'wolf' | 'bee' | 'drone' }

export function runRift(o: RunOpts): Promise<RunResult> {
  return new Promise(resolve => {
    const delve = o.mode === 'delve';
    STYLE = o.hero.cls === 'smith' || o.hero.cls === 'warden' ? 'melee' : o.hero.cls === 'oracle' ? 'orb' : 'shot';
    // v13 floor plan: elites in rooms 5 and 8, the treasure cache in room 6, the forge spirit in room 9, the guardian in 10.
    const kindOf = (r: number) => r === 10 ? 'boss' : r === 9 && !o.tutorial ? 'rest' : r === 6 && !o.tutorial ? 'treasure' : r === 5 || r === 8 ? 'elite' : '';
    const labelOf = (r: number) => ({ boss: 'Guardian', rest: 'Forge spirit', treasure: 'Treasure cache', elite: r === 5 && !o.tutorial ? 'Elite, then the broker' : 'Elite', '': `Room ${r}` })[kindOf(r)];
    // Titles and card names use the display face: wait for it (at most 1.5 s) before the first offer, so cards never reflow.
    let fontsOk = !document.fonts;
    const fontsReady = fontsOk ? Promise.resolve() : Promise.race([Promise.all(['700 21px "Grenze Gotisch"', '700 40px "Grenze Gotisch"', '500 13px Sora', '600 11px Sora'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { fontsOk = true; });
    if (delve) { WW = 760; WH = 1150; } else { WW = 2600; WH = 2600; } RIFT = { x: WW / 2, y: WH / 2 };
    // The arena is 720 wide; on tall phones it grows taller so it fills the screen instead of leaving bars.
    // Phones see a closer camera (600 wide) so the hero and foes read at thumb size; wide screens see more of the field.
    const portrait = innerWidth < innerHeight;
    // v15: the delve room is drawn in real 3D under this canvas when WebGL works (room3d.ts); the 2D room stays as the fallback.
    const want3d = delve && webglOk();
    // In a portrait delve the camera zooms so the room's far wall starts just under the slim HUD (about 58 px).
    W = portrait && want3d ? WW : portrait ? (delve ? Math.round(Math.max(520, Math.min(600, WH * innerWidth / Math.max(1, innerHeight - 58)))) : 600) : o.mode === 'delve' && innerWidth >= 1100 ? 960 : Math.round(Math.min(1500, Math.max(1000, 820 * innerWidth / innerHeight))); H = portrait ? Math.round(Math.min(want3d ? 2400 : 1400, Math.max(980, W * innerHeight / innerWidth))) : 820;
    // In 3D the phone sees the whole width of the room, as in the genre; the far wall rises into the space under the HUD.
    const root = document.createElement('div');
    root.className = 'holdrun';
    root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'Hold the Rift');
    root.innerHTML = `<div class="hr-stage" style="aspect-ratio:${W} / ${H}"><canvas width="${W}" height="${H}"></canvas>
      <div class="hr-top r13${o.mode === 'delve' ? ' delve' : ''}"><div class="hr-hp"><i></i><span></span></div>
        <button class="hr-pause" aria-label="Pause">II</button>
        <div class="hr-xpw"><b class="hr-lv">Lv 1</b><span class="hr-hpn" role="img" aria-label="Health"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14S2 10 2 5.5A3 3 0 018 4a3 3 0 016 1.5C14 10 8 14 8 14z"/></svg><b aria-hidden="true"></b></span><div class="hr-xp"><i></i></div></div>
        <div class="hr-stats">${o.mode === 'delve' ? '' : '<b class="hr-time">0:00</b>'}${o.mode === 'delve' ? '<span class="hr-gold" role="img" aria-label="0 gold banked"><i class="hr-coin" aria-hidden="true"></i><b aria-hidden="true">0</b></span>' : ''}<span class="hr-ore" role="img" aria-label="0 ore"><svg class="hr-gem" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l6 5-6 9-6-9z"/><path d="M2 6h12M8 1L5.5 6 8 15l2.5-9z" fill="none"/></svg><b aria-hidden="true">0</b></span></div>${o.mode === 'delve' ? `<div class="hr-roomw"><ol class="hr-rooms" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<li data-r="${i + 1}" class="${kindOf(i + 1)}"></li>`).join('')}</ol><b class="hr-rn">1/10</b></div>` : ''}
        <div class="hr-boss" hidden><b></b><div><i></i></div></div></div>
      <div class="hr-bossintro" hidden aria-live="polite"><small>Guardian of depth ${o.depth}</small><b></b></div>
      <button class="hr-super" aria-label="${o.hero.sp.name}"><svg viewBox="0 0 40 40"><circle class="cd" cx="20" cy="20" r="18"/></svg><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg><span>${o.hero.sp.name}</span></button>
      <div class="hr-joy" hidden><i></i></div><div class="hr-over" hidden></div>
      <p class="hr-hint">${o.tutorial ? (o.mode === 'delve' ? 'Drag to run. Stand still and your hero attacks. Clear the room, then take the door at the top.' : 'Drag anywhere to run. Your hero attacks on their own. Foes come from every side.') : matchMedia('(pointer: coarse)').matches ? 'Drag to move. Tap the round button for your superpower.' : 'Move with WASD or arrows. Space for your superpower.'}</p></div>${o.mode === 'delve' && !portrait ? `
      <aside class="hr-side l" aria-label="Powers this run"><h3>${o.hero.name.split(',')[0]}</h3><p class="hs-sp"><b>${o.hero.sp.name}</b>${o.hero.sp.text}</p><h4>Powers</h4><ul class="hs-pw"><li class="none">Level up to pick one.</li></ul></aside>
      <aside class="hr-side r" aria-label="Floor"><h3>Depth ${o.depth}</h3><ol class="hs-floor">${Array.from({ length: 10 }, (_, i) => `<li data-r="${i + 1}" class="${kindOf(i + 1)}"><i></i><span>${labelOf(i + 1)}</span></li>`).join('')}</ol></aside>` : ''}`;
    document.body.appendChild(root);
    document.documentElement.classList.add('in-run');
    const cv = root.querySelector('canvas')!, ctx = cv.getContext('2d')!;
    const hpBar = root.querySelector<HTMLElement>('.hr-hp i')!, hpTxt = root.querySelector<HTMLElement>('.hr-hp span')!, hpNum = root.querySelector<HTMLElement>('.hr-hpn b')!, hpNumW = root.querySelector<HTMLElement>('.hr-hpn')!, xpBar = root.querySelector<HTMLElement>('.hr-xp i')!;
    const lvEl = root.querySelector<HTMLElement>('.hr-lv')!;
    const tEl = root.querySelector<HTMLElement>('.hr-time'), oEl = root.querySelector<HTMLElement>('.hr-ore')!, gEl = root.querySelector<HTMLElement>('.hr-gold'), rnEl = root.querySelector<HTMLElement>('.hr-rn');
    const bossEl = root.querySelector<HTMLElement>('.hr-boss')!, bossBar = bossEl.querySelector<HTMLElement>('i')!, roomW = root.querySelector<HTMLElement>('.hr-roomw'), introEl = root.querySelector<HTMLElement>('.hr-bossintro')!;
    const hud = { ore: -1, gold: -1, lv: -1, room: -1, boss: '' };
    const supBtn = root.querySelector<HTMLButtonElement>('.hr-super')!, supRing = root.querySelector<SVGCircleElement>('.cd')!;
    const over = root.querySelector<HTMLElement>('.hr-over')!, joy = root.querySelector<HTMLElement>('.hr-joy')!, hint = root.querySelector<HTMLElement>('.hr-hint')!;

    // art
    const load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
    const heroImg = load(o.hero.art), bg = load(o.arenaArt);
    const eImg = Array.from({ length: 18 }, (_, i) => load(o.enemyArt(i)));
    const pImg = Array.from({ length: 6 }, (_, i) => load(o.propArt ? o.propArt(i) : ''));
    // The animated 3D hero, when there is one.
    let rig: import('./hero3d').HeroRig | null = null, atkFlag = false, frameDt = 0;
    let r3: import('./room3d').Room3D | null = null, r3Done = !want3d;
    // The GPU context went away mid-run: the rest of the run is drawn by the 2D renderer (room, foes and hero).
    const drop3d = () => {
      const r = r3; r3Done = true; if (!r) return;
      r3 = null; VW = W; VH = H; camSnap = true; r.dispose();
      if ((globalThis as { __r3?: unknown }).__r3 === r) delete (globalThis as { __r3?: unknown }).__r3;
    };
    const loadRig = () => { if (o.heroModel) import('./hero3d').then(m => m.heroRig(o.heroModel!)).then(r => { if (ended) r?.dispose(); else rig = r; }).catch(() => {}); };
    if (want3d) import('./room3d').then(m => m.createRoom3D({ stage: root.querySelector<HTMLElement>('.hr-stage')!, W, H, WW, WH, top: ROOM_TOP, door: DOOR, spot: SPOT, ground: o.groundArt ?? '', floorArt: o.floorArt,
      props: pImg, foes: eImg, heroArt: heroImg, heroModel: o.heroModel, chestModel: o.chestModel, phone: matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600, reduced, onLost: drop3d }))
      .then(r => { r3Done = true; if (!r) { loadRig(); return; } if (ended) { r.dispose(); return; } r3 = r; if (location.search.includes('debug3d')) (globalThis as { __r3?: unknown }).__r3 = r; cv.before(r.canvas); r.setRoom(props, { chest: treasure, heroCap: heroH() * 0.8 }); })
      .catch(() => { r3Done = true; loadRig(); });
    else loadRig();
    // White silhouettes of each foe, made once, for the hit flash (works the same on every browser).
    const sil: (HTMLCanvasElement | null)[] = [];
    const silOf = (i: number) => { if (sil[i] !== undefined) return sil[i]; const im = eImg[i]; if (!im.complete || !im.naturalWidth) return null;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d')!; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return (sil[i] = c); };
    // v13: a solid 3 px rim in the foe's role colour (rushers orange, shooters teal, elites gold) with a thin dark edge outside it.
    // Made once per art, size and colour: the silhouette stamped around itself.
    const rims: Record<string, { c: HTMLCanvasElement; pad: number }> = {};
    const rimOf = (i: number, s: number, col: string) => { const key = i + ':' + Math.round(s) + col; if (rims[key]) return rims[key]; const im = eImg[i]; if (!im.complete || !im.naturalWidth) return null;
      const k = im.naturalWidth / s, pad = Math.max(2, Math.round(4 * k)), inner = Math.max(1, Math.round(3 * k)), c = document.createElement('canvas'); c.width = im.naturalWidth + pad * 2; c.height = im.naturalHeight + pad * 2; const x = c.getContext('2d')!;
      const ring = (r: number, fill: string) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d')!;
        for (let a = 0; a < 16; a++) y.drawImage(im, pad + Math.round(Math.cos(a * Math.PI / 8) * r), pad + Math.round(Math.sin(a * Math.PI / 8) * r));
        y.globalCompositeOperation = 'source-in'; y.fillStyle = fill; y.fillRect(0, 0, t.width, t.height); x.drawImage(t, 0, 0); };
      ring(pad, '#0b0d14'); ring(inner, col); return (rims[key] = { c, pad }); };
    const roleCol = (e: Enemy) => e.d.elite ? '#e0b866' : RANGED.has(e.k) ? '#3fe6ff' : '#ffb35a'; // world palette: brass, rift cyan, ember
    // v13: the hero gets a light 2 px outline. A scratch canvas makes the silhouette each frame (the 3D rig changes every frame).
    const scratch = document.createElement('canvas'), sx = scratch.getContext('2d')!;
    function outlined(src: CanvasImageSource, x: number, y: number, w: number, hh: number) {
      const pw = Math.ceil(w) + 8, ph = Math.ceil(hh) + 8; if (scratch.width < pw || scratch.height < ph) { scratch.width = Math.max(scratch.width, pw); scratch.height = Math.max(scratch.height, ph); }
      sx.clearRect(0, 0, scratch.width, scratch.height); sx.globalCompositeOperation = 'source-over'; sx.drawImage(src, 4, 4, w, hh);
      sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#eaf6ff'; sx.fillRect(0, 0, pw, ph); sx.globalCompositeOperation = 'source-over';
      const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.9;
      for (let a = 0; a < 8; a++) ctx.drawImage(scratch, 0, 0, pw, ph, x - 4 + Math.cos(a * Math.PI / 4) * 2, y - 4 + Math.sin(a * Math.PI / 4) * 2, pw, ph);
      ctx.globalAlpha = a0; ctx.drawImage(src, x, y, w, hh);
    }
    // Soft glows drawn once and stamped, instead of building gradients for every object every frame.
    const glow = (col: string) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
    const G = { warp: glow('rgba(155,92,255,.85)'), fire: glow('rgba(255,150,50,.9)'), teal: glow('rgba(63,230,208,.9)'), gold: glow('rgba(255,210,122,.9)'), red: glow('rgba(255,107,91,.9)'), green: glow('rgba(126,224,168,.9)'), pink: glow('rgba(255,107,138,.9)'), violet: glow('rgba(191,166,255,.9)'),
      rush: glow('rgba(255,122,61,.9)'), range: glow('rgba(63,230,255,.9)'), elite: glow('rgba(255,194,71,.9)'), shot: glow('rgba(255,77,109,.9)') };
    const stamp = (c: HTMLCanvasElement, x: number, y: number, r: number, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
    // Ground: the painted tile is mirrored into a 2x2 block so its edges always meet.
    let groundPat: CanvasPattern | null = null;
    if (o.groundArt) { const g = load(o.groundArt); g.onload = () => {
      // v12: the deck tile is truly seamless (a plate grid), so it repeats as is, darkened to sit under the fight.
      const s = 512, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d')!;
      x.filter = 'saturate(.85) contrast(.9) brightness(.7)'; x.drawImage(g, 0, 0, s, s); x.filter = 'none';
      x.fillStyle = 'rgba(17,20,28,.15)'; x.fillRect(0, 0, s, s);
      groundPat = ctx.createPattern(c, 'repeat'); }; }

    // hero
    const h = o.hero, tier = h.tier;
    const P = {
      x: RIFT.x, y: delve ? WH - 140 : RIFT.y + 520, r: 28, max: (100 + 4 * h.power) * h.hpMul * o.hero.startHp, hp: 0, atk: 10 + 0.6 * h.power, face: 0, inv: 0,
      vx: 0, vy: 0, mx: 0, my: -1, pace: 0, ph: 0, moving: false, lunge: 0, flip: 1, atkT: 0, spT: 3, buffT: 0, buffK: '', shieldHits: 0, shieldT: 0, orbT: 0, novaT: 0, thunderT: 0, emberT: 0, revived: false, dashT: 0,
    };
    P.hp = P.max;
    const lv: Record<string, number> = {}, val: Record<string, number> = {};
    const v = (id: string) => val[id] ?? 0;
    const st = {
      dmg: () => (1 + v('whet')) * (1 + v('fury') * Math.max(0, (1 - P.hp / P.max) * 100) / 100) * (P.buffK === 'dmg' && P.buffT > 0 ? 1.5 : 1),
      aspd: () => 1 + v('quick'), proj: () => Math.round(v('split')), crit: () => 0.05 + v('keen') + PAS.crit, area: () => 1 + v('reach'),
      armor: () => Math.min(0.6, v('iron')), speed: () => 260 * h.spdMul * (1 + v('fleet') + PAS.speed) * (P.buffK === 'speed' && P.buffT > 0 ? 1.3 : 1),
      magnet: () => 150 * (1 + v('magnet') + PAS.pickup), xp: () => 1 + v('scholar'), cd: () => Math.max(3, (h.sp.cd - tier) * (1 - Math.min(0.5, v('calm')))),
      spMul: () => 1 + 0.15 * tier,
    };
    // Passives that matter in a run, read from the hero's passive line.
    const pv = (re: RegExp) => { const m = h.sp.passive.match(re); return m ? +m[1] / 100 : 0; };
    const PAS = { crit: pv(/^\+(\d+)% crit/), speed: pv(/^Speed \+(\d+)%/), pickup: pv(/^Pickup radius \+(\d+)%/), heal: pv(/^Heal pickups \+(\d+)%/), dodge: pv(/^(\d+)% chance to dodge/),
      reflect: pv(/^Reflect (\d+)% of damage/), elite: pv(/^\+(\d+)% damage to elites/), ore: pv(/^Ore drops \+(\d+)%/), rare: pv(/^Rare drop chance \+(\d+)%/), revive: /^Revive once/.test(h.sp.passive) };
    const depthHp = 1 + 0.35 * Math.max(0, o.depth - 1), depthDmg = 1 + 0.2 * Math.max(0, o.depth - 1);

    let pendingOffer = 0;
    let packT = 0, packA = 0, hurtT = 0;
    let t = 0, kills = 0, ore = 0, bosses = 0, hearts = 0, gkeys = 0, level = 1, xp = 0, need = 9, paused = false, ended = false, spawnAcc = 0, nextBoss = 60, surgeT = 0, shake = 0, stopT = 0;
    const picks: string[] = [];
    const enemies: Enemy[] = [], shots: Shot[] = [], drops: Drop[] = [], fxs: Fx[] = [], zones: Zone[] = [], allies: Ally[] = [];
    let rerolls = 0;
    const MAXE = 140;
    const cam = { x: WW <= W ? (WW - W) / 2 : P.x - W / 2, y: WH <= H ? WH - H : Math.max(0, Math.min(WH - H, P.y - H / 2)) };
    // The ground in view, in game px. In 2D it is the canvas; in 3D the perspective camera reports it each step.
    let VW = W, VH = H, camSnap = true;
    const vbox = { x: 0, y: 0, w: 0, h: 0 };
    // Scattered rocks, crystals and ruins: they block feet (not wings) and give the field landmarks.
    const props: Prop[] = [];
    for (let i = 0; !delve && props.length < 46 && i < 400; i++) {
      const x = 120 + rnd0() * (WW - 240), y = 120 + rnd0() * (WH - 240), art = Math.floor(rnd0() * 6), s = 0.8 + rnd0() * 0.5;
      if (Math.hypot(x - RIFT.x, y - RIFT.y) < 420) continue;
      if (props.some(q => Math.hypot(q.x - x, q.y - y) < 260)) continue;
      props.push({ x, y, art, s, r: (art === 0 ? 62 : art === 5 ? 34 : 40) * s });
    }
    const pushOutDecl = 0; void pushOutDecl;
    const pushOut = (o2: { x: number; y: number }, r: number) => { for (const q of props) { const dx = o2.x - q.x, dy = o2.y - q.y, d = Math.hypot(dx, dy), m = q.r + r; if (d < m && d > 0.01) { o2.x = q.x + dx / d * m; o2.y = q.y + dy / d * m; } } };

    function rnd0() { return Math.random(); }
    // Line of sight past the delve's cover: false when a pillar or block sits on the segment.
    function los(ax: number, ay: number, bx: number, by: number) {
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      for (const q of props) { if (!q.block) continue; const k = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y - ay) * dy) / L2)), px = ax + dx * k - q.x, py = ay + dy * k - q.y; if (px * px + py * py < (q.r * 0.85) ** 2) return false; }
      return true;
    }
    // ---------- delve: rooms ----------
    let maxMul = 1, restOffer = false, brokerOffer = false, broker = false, brokerUsed = false;
    let room = 1, roomOpen = false, waves: string[][] = [], floorDone = false, fade = 0, rest = false, restUsed = false;
    // v13: loot at risk. Gold piles drop on each clear and are banked; dying loses what the current room gave.
    let bankGold = 0, oreRooms = 0, clearT = 9, treasure = false, chestOpen = false, tickAt = 0, bossN = 0, introT = 0, landed = true;
    let snap = { ore: 0, hearts: 0, gkeys: 0, oreRooms: 0 };
    const lastKill = { x: 0, y: 0 };
    const heroH = () => rig || r3?.hasModel ? 148 : 118;
    const DOOR = { x: WW / 2, y: 40, w: 150 };
    const ROOM_TOP = 150; // the foot of the far wall: the deck starts here
    const SPOT = { x: WW / 2, y: WH * 0.45 }; // where the forge spirit, the broker and the treasure chest stand
    function vt() { return delve ? (room - 1) * 14 + (o.depth - 1) * 40 : t; }
    // Nine hand-made layouts, shuffled once per floor, so no two rooms of a floor share one; each may be mirrored.
    const bag = LAYOUTS.map((_, i) => i).sort(() => rnd0() - 0.5);
    function layoutRoom() {
      props.length = 0;
      if (room === 10) return; // the guardian's hall is bare
      if (rest) { props.push({ x: SPOT.x, y: SPOT.y, r: 42, art: 4, s: 1.1 }); return; }
      if (treasure) return;
      const L = LAYOUTS[bag[(room - 1) % bag.length]], mirror = rnd0() < 0.5, FH = WH - 30 - ROOM_TOP;
      for (const [k, fx, fy] of L) {
        const x = 34 + (mirror ? 1 - fx : fx) * (WW - 68), y = ROOM_TOP + fy * FH;
        if (room === 5 && Math.hypot(x - SPOT.x, y - SPOT.y) < 130) continue; // keep the broker's spot clear
        props.push(k === 'b' ? { x, y, r: 30, art: -1, s: 1, block: true } : k === 'p' ? { x, y, r: 44, art: 0, s: 1, block: true } : { x, y, r: 30, art: [1, 3, 5][Math.floor(rnd0() * 3)], s: 1, block: true });
      }
    }
    function roomWaves(): string[][] {
      if (room === 10) return [['boss', 'shard', 'shard', 'shard']];
      const F = FLOOR_FOES[(o.depth - 1) % FLOOR_FOES.length];
      const kinds = ['shard', ...FLOOR_FOES.slice(0, Math.min(o.depth, FLOOR_FOES.length)).map(f => f.foe)];
      if (room === 2) return [[F.foe, F.foe, F.foe]];
      const pickK = () => { const ws = kinds.reduce((a, k) => a + (ENEMIES[k].w ?? 1), 0); let x = rnd0() * ws; for (const k of kinds) { x -= ENEMIES[k].w ?? 1; if (x < 0) return k; } return kinds[0]; };
      const count = o.tutorial && room === 1 ? 3 : 4 + Math.floor(room * 1.2 + (o.depth - 1));
      // Rooms 5 and 8 are elite rooms: the floor's elite with an escort.
      if (room === 5 || room === 8) {
        const w = [[F.elite, ...Array.from({ length: Math.max(2, Math.round(count * 0.45)) }, pickK)]];
        if (room === 8) w.push(Array.from({ length: Math.ceil(count * 0.4) }, pickK));
        return w;
      }
      const w: string[][] = [Array.from({ length: count }, pickK)];
      if (room >= 4) w.push(Array.from({ length: Math.ceil(count * 0.6) }, pickK));
      return w;
    }
    function spawnWave(list: string[]) {
      for (const k of list) {
        let x = 0, y = 0;
        for (let i = 0; i < 30; i++) { x = 90 + rnd0() * (WW - 180); y = ROOM_TOP + 50 + rnd0() * (WH * 0.5); if (Math.hypot(x - P.x, y - P.y) > 320 && !props.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 40)) break; }
        // The guardian stands well down the hall (30% of its depth), clear of the HUD and the gate.
        const bx = k === 'boss' ? WW / 2 : x, by = k === 'boss' ? WH * 0.3 : y;
        const n0 = enemies.length; spawn(k, bx, by);
        const e = enemies.length > n0 ? enemies[enemies.length - 1] : null; if (e) { e.hold = room === 10 ? 1.3 : 0.9; e.emerge = 0.9; } // a spawn hold, not a stun: no stun mark
        addFx(bx, by, 44, '#3fe6d0', 0.9, true);
      }
    }
    // Desktop side panels: the powers picked so far, and the floor's ten rooms with the current one lit.
    function sidePowers() {
      const ul = root.querySelector('.hs-pw'); if (!ul) return;
      ul.innerHTML = Object.keys(lv).map(id => { const c = CARDS.find(x => x.id === id)!;
        return `<li>${iconOf(c)}<b>${c.name}</b><small>Level ${lv[id]} of 5</small></li>`; }).join('');
    }
    function sideFloor() { root.querySelectorAll<HTMLElement>('.hs-floor li, .hr-rooms li').forEach(li => { const r = +li.dataset.r!; li.classList.toggle('done', r < room); li.classList.toggle('now', r === room); if (r === room && treasure) li.classList.add('treasure'); if (r === room) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); }
    function enterRoom() {
      rest = kindOf(room) === 'rest'; restUsed = false; broker = false; brokerUsed = false;
      // Room 6 always holds a treasure cache instead of foes.
      treasure = kindOf(room) === 'treasure'; chestOpen = false;
      sideFloor();
      snap = { ore, hearts, gkeys, oreRooms }; landed = true; lastKill.x = lastKill.y = 0;
      layoutRoom(); r3?.setRoom(props, { chest: treasure, heroCap: heroH() * 0.8 }); roomOpen = rest; clearT = rest ? 9 : -1; shots.length = 0; zones.length = 0;
      P.x = WW / 2; P.y = WH - 140; cam.y = WH - H; camSnap = true;
      supBtn.classList.toggle('nolabel', room > 1);
      waves = rest || treasure ? [] : roomWaves();
      if (waves.length) spawnWave(waves.shift()!);
      if (rest) addFx(SPOT.x, SPOT.y - 90, 0, '#ffd27a', 2.4, false, 'A forge spirit rests here');
      if (treasure) addFx(SPOT.x, SPOT.y - 80, 0, '#ffc247', 2.4, false, 'A treasure cache');
      if (room === 10) {
        // The guardian's entrance, 1.2 s: the gate slams shut, its name card shows, the camera nudges toward it.
        // With reduced motion only the name card shows. Foes stand still until it is over.
        introT = 1.2; surgeT = 2; introEl.querySelector('b')!.textContent = BOSSES[(o.depth - 1) % BOSSES.length].name; introEl.hidden = false;
        if (!reduced()) { shakeIt(7); sfx('chest'); }
      }
    }
    // The room-clear moment, the one big motion of the screen: the gate bars lift, every drop and the room's gold pile
    // fly to the hero along arcs with a coin tick each, then the gate lights up.
    function roomClear(label: string, gx: number, gy: number) {
      roomOpen = true; clearT = 0; rig?.cheer(); r3?.cheer(); addFx(P.x, P.y - 90, 0, '#7cf3d4', 1.2, false, label);
      // Room gold grows with the room; the depth multiplier comes from main.ts, so the HUD shows what is paid.
      const gv = Math.round((2 + room) * (treasure ? 2 : 1) * (1 + v('goldt')) * (o.goldMul ?? 1));
      if (gx === 0 && gy === 0) { gx = WW / 2; gy = (ROOM_TOP + WH) / 2; } // a room cleared without a kill: the pile sits mid-room
      drops.push({ x: gx, y: gy, k: 'gold', v: gv, t: 0 });
      // Foe shots still in the air fade out: a cleared room is safe.
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].foe) shots.splice(i, 1);
      // A rest of 8% max health on every clear.
      if (!treasure) { P.hp = Math.min(P.max, P.hp + P.max * 0.08); }
      landed = false;
      if ((room === 5 || room === 8) && !o.practice) drops.push({ x: gx + 22, y: gy + 6, k: 'ore', v: 1, t: 0, g: true });
      let i = 0;
      for (const d of drops) { d.fx0 = d.x; d.fy0 = d.y; d.fl = reduced() ? 0.5 : -Math.min(0.45, i++ * 0.035); }
    }
    function delveTick(dt: number) {
      if (fade > 0) { fade -= dt; if (fade <= 0.2 && fade + dt > 0.2) { room++; enterRoom(); } return; }
      if (broker && !brokerUsed && Math.hypot(P.x - SPOT.x, P.y - SPOT.y) < 90) { brokerUsed = true; brokerOffer = true; addFx(SPOT.x, SPOT.y, 120, '#b48cff', 0.6, true); pendingOffer++; }
      if (rest && !restUsed && Math.hypot(P.x - SPOT.x, P.y - SPOT.y) < 90) { restUsed = true; restOffer = true; addFx(SPOT.x, SPOT.y, 120, "#ffd27a", 0.6, true); pendingOffer++; }
      if (treasure && !chestOpen && Math.hypot(P.x - SPOT.x, P.y - SPOT.y) < 90) { chestOpen = true; sfx('chest'); roomClear('Cache opened', SPOT.x, SPOT.y - 10); }
      if (roomOpen) clearT += dt;
      if (introT > 0) { introT -= dt; if (introT <= 0) introEl.hidden = true; }
      // Once every clear drop has landed, the room's loot is safe: the snapshot moves past it.
      if (!landed && !drops.some(d => d.fl !== undefined)) { landed = true; snap = { ore, hearts, gkeys, oreRooms }; }
      // The floor ends from here once the guardian's drops have all landed and no level-up offer is waiting.
      if (floorDone) { if (landed && clearT > 0.9 && !pendingOffer && xp < need && over.hidden) finish(true); return; }
      const alive = enemies.some(e => !e.dead);
      if (!roomOpen && !alive && !floorDone && !treasure) {
        if (waves.length) spawnWave(waves.shift()!);
        else if (room === 10) { floorDone = true; roomClear('Floor cleared', lastKill.x, lastKill.y); return; }
        else {
          roomClear('Room clear', lastKill.x, lastKill.y);
          // After the elite of room 5 a warp broker appears: a power for part of your health, or walk past.
          if (room === 5 && !o.tutorial) { broker = true; addFx(SPOT.x, SPOT.y - 90, 0, '#b48cff', 2.4, false, 'A warp broker waits'); }
        }
      }
      root.dataset.room = String(room); root.dataset.open = roomOpen ? '1' : ''; root.dataset.hx = String(Math.round(P.x - DOOR.x)); root.dataset.hy = String(Math.round(P.y));
      if (roomOpen && room < 10 && P.y < DOOR.y + 70 && Math.abs(P.x - DOOR.x) < DOOR.w / 2 + 40) fade = 0.4;
    }
    // ---------- input ----------
    const keys = new Set<string>();
    const onKey = (e: KeyboardEvent) => {
      if (ended) return;
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') {
        if (k === 'escape' || k === 'p') { e.preventDefault(); togglePause(); return; }
        if (k === ' ' && !paused) { e.preventDefault(); useSuper(); return; }
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); keys.add(k); }
      } else keys.delete(k);
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    let jId = -1, jx = 0, jy = 0, jdx = 0, jdy = 0;
    const stage = root.querySelector<HTMLElement>('.hr-stage')!;
    stage.addEventListener('pointerdown', e => {
      if ((e.target as HTMLElement).closest('button, .hr-over')) return;
      jId = e.pointerId; jx = e.clientX; jy = e.clientY; jdx = jdy = 0;
      joy.hidden = false; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; hint.classList.add('gone');
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', e => {
      if (e.pointerId !== jId) return;
      const dx = e.clientX - jx, dy = e.clientY - jy, d = Math.hypot(dx, dy), m = Math.min(1, d / 50);
      jdx = d ? dx / d * m : 0; jdy = d ? dy / d * m : 0;
      (joy.firstElementChild as HTMLElement).style.transform = `translate(${jdx * 34}px, ${jdy * 34}px)`;
    });
    const endJoy = (e: PointerEvent) => { if (e.pointerId !== jId) return; jId = -1; jdx = jdy = 0; joy.hidden = true; };
    stage.addEventListener('pointerup', endJoy); stage.addEventListener('pointercancel', endJoy);
    supBtn.addEventListener('click', () => useSuper());
    root.querySelector('.hr-pause')!.addEventListener('click', () => togglePause());
    const onVis = () => { if (document.hidden && !paused && !ended) togglePause(); };
    document.addEventListener('visibilitychange', onVis);

    // ---------- helpers ----------
    const rnd = Math.random;
    const dist2 = (a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    const nearest = (x: number, y: number, max = 1e9, skip?: Set<Enemy>) => {
      let best: Enemy | null = null, bd = max * max;
      for (const e of enemies) { if (e.dead || skip?.has(e)) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
      return best;
    };
    const addFx = (x: number, y: number, r: number, col: string, life = 0.35, ring = false, text?: string) => { if (fxs.length < 160) fxs.push({ x, y, r, t: 0, life, col, ring, text }); };

    function hit(e: Enemy, dmg: number, opts: { kb?: number; fromX?: number; fromY?: number; noProc?: boolean } = {}) {
      if (e.dead) return;
      let d = dmg;
      if (e.k === 'shield' && opts.fromX !== undefined) {
        // The slab shield blocks most of what comes from the front.
        const fx = Math.sign(P.x - e.x), fy = Math.sign(P.y - e.y), ax = opts.fromX - e.x, ay = opts.fromY! - e.y;
        if (fx * ax + fy * ay > 0) d *= 0.2;
      }
      if (e.d.elite) d *= 1 + PAS.elite;
      if ((e.chill ?? 0) > 0 && v('rime')) d *= 1 + v('rime');
      const crit = rnd() < st.crit(); if (crit) d *= 2; const crit0 = crit;
      e.hp -= d; e.hitFlash = 0.1;
      if (fxs.length < 140) for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, sp = 120 + rnd() * 220; fxs.push({ kind: 'spark', x: e.x, y: e.y - e.d.r * 0.4, r: 3, t: 0, life: 0.3, col: crit0 ? '#fff4c2' : '#ffd27a', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
      dmgNum(e, d, crit);
      if (opts.kb) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.x += Math.cos(a) * opts.kb; e.y += Math.sin(a) * opts.kb; }
      if (!opts.noProc) {
        if (v('frost') && rnd() < v('frost')) e.stun = Math.max(e.stun, 1);
        if (v('venom')) { e.poison = Math.max(e.poison, v('venom') * P.atk); e.poisonT = 3; }
        if (v('cinder')) { e.burn = Math.max(e.burn ?? 0, v('cinder') * P.atk); e.burnT = 3; }
        if (v('rime')) { e.chill = 1.5; e.slow = Math.max(e.slow, 1.5); }
        if (v('spark') && rnd() < v('spark')) {
          const seen = new Set([e]); let from: Enemy = e;
          for (let i = 0; i < 3; i++) { const n = nearest(from.x, from.y, 200, seen); if (!n) break; seen.add(n); addFx((from.x + n.x) / 2, (from.y + n.y) / 2, 6, '#3fd6f0', 0.2); hit(n, dmg * 0.6, { noProc: true }); from = n; }
        }
        if (h.cls === 'medic') P.hp = Math.min(P.max, P.hp + 1);
      }
      if (v('exec') && !e.d.elite && e.hp > 0 && e.hp < e.max * v('exec')) e.hp = 0;
      if (e.hp <= 0) kill(e);
    }
    // v13: a number on every hit. Hits on one foe within 0.15 s add up into one number; crits are gold and larger.
    function dmgNum(e: Enemy, d: number, crit: boolean) {
      const f = e.numFx;
      if (f && t - (e.numAt ?? -9) < 0.15 && f.t < f.life) { f.num = (f.num ?? 0) + d; if (crit && !f.crit) { f.crit = true; f.t = 0; f.life = 0.8; } e.numAt = t; return; }
      if (fxs.length >= 160) return;
      const nf: Fx = { kind: 'num', x: e.x + (rnd() - 0.5) * 18, y: e.y - e.d.r * 1.5 * (r3 ? r3.foeK : 1) - (e.d.fly ? 26 : 0), r: 0, t: 0, life: crit ? 0.8 : 0.6, col: '#fff', num: d, crit };
      fxs.push(nf); e.numFx = nf; e.numAt = t;
    }
    function kill(e: Enemy) {
      e.dead = true; kills++; lastKill.x = e.x; lastKill.y = e.y;
      if (!reduced()) stopT = Math.max(stopT, e.d.boss ? 0.12 : e.d.elite ? 0.035 : 0);
      const luck = (1 + v('lucky')) * (1 + PAS.rare);
      drops.push({ x: e.x, y: e.y, k: 'xp', v: e.d.boss ? 25 : e.d.elite ? 4 : 1, t: 0 });
      const oreCh = (e.d.boss ? 1 : e.d.elite ? 0.05 : 0.003) * (1 + v('prosp') + PAS.ore) * (o.tutorial && e.d.boss ? 3 : 1);
      if (e.d.boss && delve && !o.practice) drops.push({ x: e.x + 14, y: e.y, k: 'ore', v: 1, t: 0, g: true }); // the guardian always drops ore
      else if (!o.practice && ore + drops.filter(d => d.k === 'ore').length < 15 && rnd() < oreCh) drops.push({ x: e.x + 14, y: e.y, k: 'ore', v: 1, t: 0 });
      if (rnd() < 0.015) drops.push({ x: e.x - 12, y: e.y, k: 'heal', v: 0.15, t: 0 });
      if (e.d.boss) {
        bosses++; shakeIt(10);
        if (!o.practice && hearts + drops.filter(x => x.k === 'heart').length < o.heartsLeft && rnd() < 0.01 * luck) drops.push({ x: e.x, y: e.y + 20, k: 'heart', v: 1, t: 0 });
        if (!o.practice && gkeys + drops.filter(x => x.k === 'key').length < o.keysLeft && rnd() < 0.005 * luck) drops.push({ x: e.x - 20, y: e.y + 20, k: 'key', v: 1, t: 0 });
      }
      if (e.k === 'geode') for (let i = 0; i < 3; i++) spawn('shard', e.x + (rnd() - 0.5) * 40, e.y + (rnd() - 0.5) * 40);
      addFx(e.x, e.y, e.d.r * 1.2, e.d.boss ? '#3fd6f0' : '#9fe9df', 0.3, true);
      if (fxs.length < 140) for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, sp = 40 + rnd() * 90; fxs.push({ kind: 'poof', x: e.x, y: e.y, r: e.d.r * 0.35, t: 0, life: 0.5, col: i % 2 ? '#b98cff' : '#cfc4dd', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30 }); }
    }
    function spawn(k: string, x?: number, y?: number) {
      if (enemies.length >= MAXE && !ENEMIES[k].boss) return;
      // A guardian is the boss body re-dressed: its own art, size and tint, and a fixed attack order.
      const g = k === 'boss' ? BOSSES[(o.depth - 1 + (delve ? 0 : bossN++)) % BOSSES.length] : undefined;
      // Guardians are 1.6 times a foe's size on screen (hitbox 1.25 times), and hit 15% softer on depth 1.
      const d = g ? { ...ENEMIES.boss, art: g.art, r: g.r * 1.25, dmg: ENEMIES.boss.dmg * (o.depth <= 1 ? 0.85 : 1) } : ENEMIES[k];
      if (x === undefined) {
        // The Rift at the top; side cracks from 1:30, a bottom crack from 3:00.
        // Foes come out of the ground just beyond the screen, from every side; now and then a pack from one side.
        const cx = cam.x + VW / 2, cy = cam.y + VH / 2, rr = Math.hypot(VW, VH) / 2 + 40 + rnd() * 60;
        for (let tries = 0; tries < 8; tries++) {
          const a = packT > 0 && tries < 3 ? packA + (rnd() - 0.5) * 0.5 : rnd() * Math.PI * 2;
          x = clamp(cx + Math.cos(a) * rr, 30, WW - 30); y = clamp(cy + Math.sin(a) * rr, 30, WH - 30);
          if (!(x > cam.x - 30 && x < cam.x + VW + 30 && y > cam.y - 30 && y < cam.y + VH + 30)) break;
        }
      }
      const hp = d.hp * Math.pow(1 + vt() / 40, 1.5) * depthHp * (o.tutorial ? 0.5 : 1);
      enemies.push({ k, d, x: x!, y: y!, hp, max: hp, slow: 0, stun: 0, hitCd: 0, t: rnd() * 6, poison: 0, poisonT: 0, fuse: 0, g, seqI: 0, intentT: g ? 2 : undefined });
    }
    // Foe shots: one look (a red core with a white edge), never faster than 260 px/s, at most 6 alive on depth 1.
    function foeShot(x: number, y: number, a: number, sp: number, dmg: number, r = 10) {
      if (o.depth <= 1) { let n = 0; for (const s of shots) if (s.foe) n++; if (n >= 6) return; }
      sp = Math.min(260, sp * (h.sp.passive.startsWith('Enemy shots') ? 0.85 : 1));
      shots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, life: 4, foe: true, dmg, col: '#ff4d6d' });
    }
    function shakeIt(n: number) { if (!reduced()) shake = Math.max(shake, n); }
    function hurt(dmg: number, src?: Enemy) {
      if (P.inv > 0 || ended) return;
      if (P.shieldHits > 0 || P.shieldT > 0) {
        if (P.shieldHits > 0) { P.shieldHits--; if (h.sp.kind === 'shield' && src) hit(src, P.atk * 1.5 * st.spMul()); }
        addFx(P.x, P.y, 44, '#3fd6f0', 0.25, true); P.inv = 0.2; return;
      }
      if (v('orb') && P.orbT <= 0) { P.orbT = Math.max(1.5, 4 - (v('orb') - 1) * 0.5); addFx(P.x, P.y, 40, '#3f8fd9', 0.3, true); P.inv = 0.2; return; }
      if (PAS.dodge && rnd() < PAS.dodge) { addFx(P.x, P.y - 50, 0, '#bfa6ff', 0.6, false, 'Dodge'); P.inv = 0.2; return; }
      let d = dmg * (1 - st.armor());
      if (src && PAS.reflect) hit(src, dmg * PAS.reflect, { noProc: true });
      if (P.buffK === 'guard' && P.buffT > 0) { d *= h.sp.v; if (src) hit(src, dmg * 0.5); }
      P.hp -= d; P.inv = 0.35; hurtT = 0.18; shakeIt(3); rig?.hit(); r3?.hit();
      if (fxs.length < 150) fxs.push({ x: P.x, y: P.y - 70, r: 0, t: 0, life: 0.6, col: '#ff6b6b', text: `-${Math.round(d)}` });
      if (src) { const a = Math.atan2(P.y - src.y, P.x - src.x); P.x = clamp(P.x + Math.cos(a) * 14, 40, WW - 40); P.y = clamp(P.y + Math.sin(a) * 14, 40, WH - 40); }
      if (src && v('thorns')) hit(src, dmg * v('thorns'), { noProc: true });
      if (P.hp <= 0) {
        if ((v('wind') || PAS.revive) && !P.revived) { P.revived = true; P.hp = P.max * (PAS.revive && !v('wind') ? 0.4 : 0.3); P.inv = 2; addFx(P.x, P.y, 120, '#3fd6f0', 0.6, true); return; }
        finish(false);
      }
    }

    // ---------- superpower ----------
    function useSuper() {
      if (paused || ended || P.spT > 0) return;
      const sp = h.sp, m = st.spMul(), A = P.atk * m, r = (sp.r ?? 200) * st.area();
      P.spT = st.cd();
      const ang = Math.atan2(P.my, P.mx);
      switch (sp.kind) {
        case 'burst': {
          let n = 0;
          for (const e of [...enemies].sort((a, b) => dist2(a, P) - dist2(b, P))) {
            if (e.dead || dist2(e, P) > r * r) continue; if (sp.n && n++ >= sp.n) break;
            if (sp.t) e.stun = Math.max(e.stun, sp.t); hit(e, A * sp.v, { kb: 30 });
          }
          addFx(P.x, P.y, r, '#ff9a3c', 0.45, true); shakeIt(8); break;
        }
        case 'fan': {
          const n = sp.n ?? 8, tgt = nearest(P.x, P.y), a0 = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : ang;
          for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * (n > 6 ? 0.16 : 0.35); shots.push({ x: P.x, y: P.y, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, dmg: A * sp.v, r: 12, life: 1.2, pierce: 2, hit: new Set(), col: '#ffd27a' }); }
          break;
        }
        case 'cone': {
          const tgt = nearest(P.x, P.y), a = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : ang;
          shots.push({ x: P.x, y: P.y, vx: Math.cos(a) * 1100, vy: Math.sin(a) * 1100, dmg: A * sp.v, r: 26, life: 0.6, pierce: 99, hit: new Set(), col: '#ffe0b0' });
          break;
        }
        case 'zone': zones.push({ t0: sp.t ?? 6, x: P.x, y: P.y, r, dps: A * sp.v, t: sp.t ?? 6, slow: sp.r && sp.r < 100 ? 0 : 0.3 }); if (sp.r && sp.r < 100) P.buffK = 'trail', P.buffT = sp.t ?? 6; break;
        case 'control': for (const e of enemies) if (dist2(e, P) < r * r) { if (sp.v >= 1) e.stun = Math.max(e.stun, sp.t ?? 2); else e.slow = Math.max(e.slow, sp.t ?? 3); }
          if (sp.r && sp.r > 5000) P.hp = Math.min(P.max, P.hp + P.max * 0.25);
          addFx(P.x, P.y, Math.min(r, 700), '#3fd6f0', 0.6, true); break;
        case 'summon': for (let i = 0; i < (sp.n ?? 1); i++) allies.push({ t: (sp.t ?? 10) * (h.sp.passive.includes('Summons') ? 1.3 : 1), a: i * 2.1, dmg: A * sp.v, cd: 0, kind: h.cls === 'medic' ? 'bee' : h.cls === 'scout' ? 'drone' : 'wolf' }); break;
        case 'shield': if (sp.t) P.shieldT = sp.t; else P.shieldHits = sp.v; break;
        case 'heal': P.hp = Math.min(P.max, P.hp + P.max * sp.v * m); addFx(P.x, P.y, 80, '#7ee0a8', 0.6, true); break;
        case 'buff': P.buffT = sp.t ?? 8; P.buffK = sp.v < 1 ? 'guard' : sp.v > 1.2 && sp.v < 1.3 ? 'pull' : 'dmg';
          if (P.buffK === 'pull') for (const d of drops) d.t = -1; break;
        case 'dash': {
          const len = r; const x0 = P.x, y0 = P.y;
          P.x = clamp(P.x + Math.cos(ang) * len, 40, WW - 40); P.y = clamp(P.y + Math.sin(ang) * len, 40, WH - 40); P.inv = 0.4;
          for (let i = 1; i <= 3; i++) { const x = x0 + (P.x - x0) * i / 3, y = y0 + (P.y - y0) * i / 3; zones.push({ x, y, r: 80, dps: 0, t: 0.6, boom: A * sp.v }); }
          break;
        }
      }
      supBtn.classList.add('used');
    }
    const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

    // ---------- level-up ----------
    function levelUp() {
      level++; xp -= need; need = Math.round(5 + 4 * Math.pow(level, 1.3));
      if (v('hearty')) P.hp = Math.min(P.max, P.hp + P.max * v('hearty'));
      stopT = reduced() ? 0 : 0.3;
      pendingOffer++;
      addFx(P.x, P.y - 30, 150, '#ffd27a', 0.5, true); addFx(P.x, P.y - 30, 90, '#fff4c2', 0.35, true);
      // Every level-up pulls in all the loot on screen, so the player never has to fight their way to it.
      for (const d of drops) if (d.x > cam.x - 40 && d.x < cam.x + VW + 40 && d.y > cam.y - 40 && d.y < cam.y + VH + 40) d.t = -1;
    }
    // v13 fair draws: the first offer holds a damage card and one that suits the hero; owned cards come up twice as often;
    // after three offers with nothing Rare or better the next one has one; one free reroll a floor.
    const CLASS_CARD: Record<string, string> = { smith: 'reach', warden: 'thorns', hunter: 'keen', scout: 'quick', medic: 'regen', hacker: 'spark', oracle: 'shards' };
    let picksN = 0, dry = 0, freeReroll = 1;
    const rollR = (min = 0) => { const tot = RAR.slice(min).reduce((a, b) => a + b.w, 0); let x = rnd() * tot, r = min; for (; r < 3; r++) { if (x < RAR[r].w) break; x -= RAR[r].w; } return r; };
    const canTake = (c: Card) => (lv[c.id] ?? 0) < 5 && !(c.id === 'wind' && lv.wind);
    const wpick = (skip: Card[]) => { const pool = CARDS.filter(c => canTake(c) && !skip.includes(c)); if (!pool.length) return null;
      const tot = pool.reduce((a, c) => a + (lv[c.id] ? 2 : 1), 0); let x = rnd() * tot; for (const c of pool) { x -= lv[c.id] ? 2 : 1; if (x < 0) return c; } return pool[0]; };
    const iconOf = (c: Card) => { if (c.glyph) return `<span class="hr-ic glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${c.glyph}</svg></span>`;
      const ix = CARDS.indexOf(c), cell = ix % 16, sheet = o.iconArt ? o.iconArt(ix < 16 ? 1 : 2) : '';
      return sheet ? `<span class="hr-ic" aria-hidden="true" style="background-image:url(${sheet});background-position:${(cell % 4) * 100 / 3}% ${Math.floor(cell / 4) * 100 / 3}%"></span>` : ''; };
    // An owned power shows what changes: "15% → 30%".
    const cardText = (c: Card, add: number) => { const now = v(c.id), nu = c.text(now + add); if (!lv[c.id]) return nu;
      const re = /\d+(?:\.\d+)?%?/, a = c.text(now).match(re), b = nu.match(re); return a && b && a[0] !== b[0] ? nu.replace(b[0], `${a[0]} → ${b[0]}`) : nu; };
    const dots = (now: number) => `${'●'.repeat(Math.min(5, now + 1))}${'○'.repeat(Math.max(0, 4 - now))}`;
    function applyCard(c: Card, add: number) {
      lv[c.id] = (lv[c.id] ?? 0) + 1; val[c.id] = v(c.id) + add; picks.push(c.id); sidePowers();
      if (c.id === 'hide') { const k = P.hp / P.max; P.max = (100 + 4 * h.power) * h.hpMul * o.hero.startHp * (1 + v('hide')) * maxMul; P.hp = P.max * k; }
    }
    function offer() {
      if (ended) return;
      paused = true;
      if (!fontsOk) { fontsReady.then(() => { if (!ended) offer(); }); return; }
      jId = -1; jdx = jdy = 0; joy.hidden = true; const openedAt = performance.now();
      const close = () => { over.hidden = true; over.innerHTML = ''; paused = false; restOffer = false; brokerOffer = false; last = performance.now(); };
      const early = () => performance.now() - openedAt < 300;
      over.hidden = false;
      if (restOffer) {
        // The forge spirit: rest, or temper a power you already carry by one level.
        const owned = CARDS.filter(c => lv[c.id] && canTake(c)), up = owned.length ? owned[Math.floor(rnd() * owned.length)] : wpick([]);
        const add = up ? up.base * RAR[1].m : 0, now = up ? lv[up.id] ?? 0 : 0;
        // Below 80% health the spirit offers a rest; at or above it, more max health instead.
        const hurtNow = P.hp < P.max * 0.8;
        over.innerHTML = `<div class="hr-cards"><h2>The forge spirit</h2><p>${hurtNow ? 'Rest here, or temper a power you carry.' : 'Harden your body, or temper a power you carry.'}</p><div class="hr-row">
          <button class="hr-card r0 hr-heal" style="--fc:${FAM_COL.Ward}"><small>${hurtNow ? 'Rest' : 'Harden'}</small><b>${hurtNow ? 'Heal 40%' : '+10% max health'}</b><span>${hurtNow ? 'Get back 40% of your max health.' : 'Your max health rises by 10% for this run.'}</span></button>
          ${up ? `<button class="hr-card r1 hr-up" style="--fc:${FAM_COL[up.fam]}">${iconOf(up)}<small>${up.fam}</small><b>${up.name}</b><span>${cardText(up, add)}</span><em>${now ? `Level ${now + 1}` : 'New power'}</em><i>${dots(now)}</i></button>` : ''}</div></div>`;
        over.querySelector('.hr-heal')!.addEventListener('click', () => { if (early()) return;
          if (hurtNow) P.hp = Math.min(P.max, P.hp + P.max * 0.4); else { maxMul *= 1.1; const add2 = P.max * 0.1; P.max += add2; P.hp += add2; }
          addFx(P.x, P.y - 40, 90, '#7ee0a8', 0.6, true); close(); });
        over.querySelector('.hr-up')?.addEventListener('click', () => { if (early() || !up) return; applyCard(up, add); close(); });
        requestAnimationFrame(() => over.querySelector<HTMLElement>('.hr-card')?.focus());
        return;
      }
      let rolled: { c: Card; r: number }[] = [];
      if (brokerOffer) {
        // The broker deals only Epic or rift-touched powers, two of them.
        const chosen: Card[] = []; while (chosen.length < 2) { const c = wpick(chosen); if (!c) break; chosen.push(c); }
        rolled = chosen.map(c => ({ c, r: rollR(2) }));
      } else {
        const chosen: Card[] = [];
        if (picksN === 0) for (const id of ['whet', CLASS_CARD[h.cls] ?? 'quick']) { const c = CARDS.find(x => x.id === id)!; if (canTake(c) && !chosen.includes(c)) chosen.push(c); }
        while (chosen.length < 3) { const c = wpick(chosen); if (!c) break; chosen.push(c); }
        chosen.sort(() => rnd() - 0.5);
        rolled = chosen.map(c => ({ c, r: rollR() }));
        if (dry >= 3 && rolled.length && !rolled.some(x => x.r >= 1)) rolled[Math.floor(rnd() * rolled.length)].r = rollR(1);
      }
      const canRe = !brokerOffer && (freeReroll > 0 || rerolls > 0);
      over.innerHTML = `<div class="hr-cards"><h2>${brokerOffer ? 'The warp broker' : `Level ${level}`}</h2><p>${brokerOffer ? 'A strong power for 15% of your max health.' : 'Pick one. It lasts this run.'}</p><div class="hr-row">${rolled.map(({ c, r }, i) => {
        const now = lv[c.id] ?? 0, add = c.base * RAR[r].m;
        return `<button class="hr-card r${r}" data-i="${i}" style="--fc:${FAM_COL[c.fam]}">${iconOf(c)}<small>${c.fam}</small><b>${c.name}</b><span>${cardText(c, add)}</span><em>${RAR[r].n}</em><i>${dots(now)}</i></button>`;
      }).join('')}</div>${brokerOffer ? '<button class="btn ghost hr-walk">Walk past</button>' : ''}${canRe ? `<button class="btn ghost sm hr-reroll">${freeReroll > 0 ? 'Reroll for free' : `Reroll (${rerolls} left)`}</button>` : ''}</div>`;
      over.querySelectorAll<HTMLButtonElement>('.hr-card').forEach(b => b.onclick = () => {
        if (early()) return;
        const { c, r } = rolled[+b.dataset.i!];
        applyCard(c, c.base * RAR[r].m);
        if (brokerOffer) { maxMul *= 0.85; P.max *= 0.85; P.hp = Math.min(P.hp, P.max); addFx(P.x, P.y - 40, 0, '#b48cff', 1.2, false, '-15% health'); }
        else { picksN++; dry = rolled.some(x => x.r >= 1) ? 0 : dry + 1; }
        close();
      });
      over.querySelector('.hr-walk')?.addEventListener('click', () => { if (early()) return; close(); });
      over.querySelector('.hr-reroll')?.addEventListener('click', () => { if (freeReroll > 0) freeReroll--; else rerolls--; offer(); });
      requestAnimationFrame(() => over.querySelector<HTMLElement>('.hr-card')?.focus());
    }
    if (h.sp.passive.startsWith('One free card reroll')) rerolls++;

    function togglePause() {
      if (ended || (!over.hidden && !over.querySelector('.hr-pausebox'))) return;
      paused = !paused;
      if (paused) {
        over.hidden = false;
        over.innerHTML = `<div class="hr-pausebox"><h2>Paused</h2><p>${delve ? `Room ${Math.min(10, room)} of 10. ${Math.round(bankGold)} gold banked, ${ore} ore carried.` : `${fmt(t)} held. ${kills} enemies down. ${ore} ore picked up.`}</p>
          <button class="btn primary big" id="hr-resume">Keep holding</button><button class="btn ghost" id="hr-leave">Leave with what you carry</button></div>`;
        over.querySelector('#hr-resume')!.addEventListener('click', () => togglePause());
        over.querySelector('#hr-leave')!.addEventListener('click', () => finish(true));
        requestAnimationFrame(() => over.querySelector<HTMLElement>('#hr-resume')?.focus());
      } else { over.hidden = true; over.innerHTML = ''; last = performance.now(); }
    }
    const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    function collect(d: Drop) {
      if (d.k === 'xp') { xp += d.v * st.xp() * (P.buffK === 'pull' ? 1.25 : 1); }
      else if (d.k === 'ore') { ore++; if (d.g) oreRooms++; addFx(P.x, P.y - 40, 0, '#ffd27a', 0.8, false, '+1 ore'); }
      else if (d.k === 'gold') { bankGold += d.v; addFx(P.x, P.y - 64, 0, '#ffc247', 1, false, `+${d.v} gold`); }
      else if (d.k === 'heal') P.hp = Math.min(P.max, P.hp + P.max * d.v * (1 + PAS.heal));
      else if (d.k === 'heart') { hearts++; addFx(P.x, P.y - 40, 0, '#ff8fa3', 1.2, false, 'Rift Heart'); }
      else if (d.k === 'key') { gkeys++; addFx(P.x, P.y - 40, 0, '#ffd27a', 1.2, false, 'Guild key'); }
    }
    function finish(left: boolean) {
      if (ended) return; ended = true; introEl.hidden = true;
      // Drops still flying to the hero (or frozen by hit-stop or an offer) are the hero's: collect them first.
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].fl !== undefined) { collect(drops[i]); drops.splice(i, 1); }
      // A fall loses what the unfinished room gave; everything from cleared rooms is kept.
      // A room that is cleared but not yet left counts as cleared.
      const clearedHere = delve && roomOpen && !floorDone;
      const lost = delve && !left && !floorDone && !clearedHere ? room : undefined;
      if (lost !== undefined) { ore = snap.ore; hearts = snap.hearts; gkeys = snap.gkeys; oreRooms = snap.oreRooms; }
      const roomsDone = floorDone ? room : clearedHere ? room : room - 1;
      removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onVis);
      setTimeout(() => { rig?.dispose(); r3?.dispose(); }, 1200);
      setTimeout(() => {
        root.remove(); document.documentElement.classList.remove('in-run');
        resolve({ rooms: delve ? roomsDone : room - 1, floorCleared: floorDone, seconds: Math.floor(t), kills, ore, bosses, hearts, gkeys, level, picks, left: left && !floorDone, ...(delve ? { bankGold: Math.round(bankGold), oreRooms, lostRoom: lost } : {}) });
      }, left ? 0 : reduced() ? 300 : 900);
      if (!left) { over.hidden = false; over.innerHTML = `<div class="hr-fall"><h2>The Rift pushes you back</h2><p>${lost !== undefined ? `What room ${lost} gave is lost. ${Math.round(bankGold)} gold from cleared rooms is yours.` : delve ? `${Math.round(bankGold)} gold from cleared rooms is yours.` : `${fmt(t)} held`}</p></div>`; }
    }

    // ---------- loop ----------
    let last = performance.now(); const bootAt = last;
    const step = (now: number) => {
      if (!root.isConnected) return;
      let dt = Math.min(0.05, (now - last) / 1000); last = now;
      // While the 3D room builds (at most 4 s) the run waits behind a dark veil, so the picture never swaps mid-fight.
      if (!r3Done && now - bootAt < 4000) { draw(); ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, W, H); last = now; requestAnimationFrame(step); return; }
      if (stopT > 0) { stopT -= dt; dt = 0; }
      else if (pendingOffer > 0 && !ended && !paused) { pendingOffer--; offer(); }
      frameDt = ended || paused ? 0 : dt;
      if (!paused && !ended && dt > 0) update(dt);
      draw();
      requestAnimationFrame(step);
    };

    function update(dt: number) {
      t += dt;
      // movement
      let mx = jdx, my = jdy;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1; if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) my -= 1; if (keys.has('s') || keys.has('arrowdown')) my += 1;
      const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
      if (ml > 0.1) { P.mx = mx; P.my = my; }
      const sp = st.speed();
      P.x = clamp(P.x + mx * sp * dt, delve ? 60 : 40, delve ? WW - 60 : WW - 40); P.y = clamp(P.y + my * sp * dt, delve && !(roomOpen && Math.abs(P.x - WW / 2) < 75) ? ROOM_TOP + 14 : 40, delve ? WH - 60 : WH - 40);
      pushOut(P, P.r); P.x = clamp(P.x, 40, WW - 40); P.y = clamp(P.y, 40, WH - 40);
      const wasPh = P.ph; P.moving = ml > 0.1; P.pace = Math.min(1, ml);
      if (P.moving) { P.ph += dt * sp / 34; if (mx < -0.1) P.flip = -1; else if (mx > 0.1) P.flip = 1;
        if (Math.floor(wasPh / Math.PI) !== Math.floor(P.ph / Math.PI) && fxs.length < 150) fxs.push({ kind: 'dust', x: P.x - mx * 14, y: P.y + 24, r: 10, t: 0, life: 0.45, col: '#d8c7a0', vx: -mx * 30, vy: -10 }); }
      P.lunge = Math.max(0, P.lunge - dt);
      const lead = P.moving ? 70 : 0; // A room smaller than the screen sits centred across and bottom-aligned, leaving the top for the HUD.
      const camT = (p0: number, view: number, world: number, bottom = false) => world <= view ? (bottom ? world - view : (world - view) / 2) : clamp(p0 - view / 2, bottom ? -150 : 0, world - view);
      // During the guardian's entrance a room taller than the view pans up to frame it, then follows the hero again.
      const intro = delve && introT > 0 && (WH > H || r3 !== null) && !reduced() ? enemies.find(e => e.d.boss && !e.dead) : undefined;
      if (r3) { r3.frame(intro ? intro.y + 120 : P.y + P.my * lead, dt, camSnap, vbox); camSnap = false; cam.x = vbox.x; cam.y = vbox.y; VW = vbox.w; VH = vbox.h; }
      else { cam.x += (camT(P.x + P.mx * lead, W, WW) - cam.x) * Math.min(1, dt * 6); cam.y += (camT(intro ? intro.y + H * 0.1 : P.y + P.my * lead, H, WH, delve) - cam.y) * Math.min(1, dt * (intro ? 4 : 6)); }
      P.inv -= dt; P.spT -= dt; P.buffT -= dt; P.shieldT -= dt; P.orbT -= dt;
      if (P.buffT <= 0) P.buffK = '';
      if (v('regen')) P.hp = Math.min(P.max, P.hp + P.max * v('regen') * dt);
      if (h.sp.passive.startsWith('+1 health')) P.hp = Math.min(P.max, P.hp + dt);

      // spawning
      if (delve) delveTick(dt);
      const surge = !delve && t >= 180 && (t - 180) % 60 < 6;
      if (!delve) spawnAcc += (0.8 + 0.06 * t) * (surge ? 3 : 1) * dt;
      const kinds = Object.keys(ENEMIES).filter(k => ENEMIES[k].at * (o.tutorial ? 1.5 : 1) <= t), wsum = kinds.reduce((a, k) => a + (ENEMIES[k].w ?? 1), 0);
      while (spawnAcc >= 1) { spawnAcc--; let x = rnd() * wsum, k = kinds[0]; for (const c of kinds) { x -= ENEMIES[c].w ?? 1; if (x < 0) { k = c; break; } } spawn(k); }
      if (!delve && t >= nextBoss) { nextBoss += 60; const a = rnd() * Math.PI * 2; const br = Math.hypot(W, H) / 2 + 140; spawn('boss', clamp(cam.x + W / 2 + Math.cos(a) * br, 60, WW - 60), clamp(cam.y + H / 2 + Math.sin(a) * br, 60, WH - 60)); surgeT = 2; }
      packT -= dt; if (t > 20 && packT < -12 - rnd() * 10) { packT = 3; packA = rnd() * Math.PI * 2; }
      surgeT -= dt;
      const eDmg = (1 + vt() / 90) * depthDmg * (!delve && t > 360 ? Math.pow(1.1, Math.floor((t - 360) / 10)) : 1) * (o.tutorial ? 0.4 : 1);

      // auto-attack by trade
      P.atkT -= dt * st.aspd();
      const A = P.atk * st.dmg();
      // In the delve, shooters aim at the nearest foe they can see past the cover; melee takes the nearest.
      let tgt = nearest(P.x, P.y, delve ? 2000 : 560 * st.area());
      if (delve && tgt && h.cls !== 'smith' && h.cls !== 'warden' && !los(P.x, P.y - 34, tgt.x, tgt.y)) {
        let bd = 1e12; for (const e of enemies) { if (e.dead) continue; const dd = dist2(e, P); if (dd < bd && los(P.x, P.y - 34, e.x, e.y)) { bd = dd; tgt = e; } } }
      if (P.atkT <= 0 && (tgt || h.cls === 'oracle') && !(delve && P.moving)) {
        const extra = st.proj(), hits = P.buffK === 'dmg' && h.sp.v === 2 ? 2 : 1;
        for (let rep = 0; rep < hits; rep++) {
          const a0 = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : 0;
          if (h.cls === 'smith' || h.cls === 'warden') {
            // Flanking brands widen the arc; Backbiter adds a back-swing; Glancing sigil sends a shockwave past the reach.
            const rr = (h.cls === 'smith' ? 125 : 145) * st.area(), arc = Math.min(Math.PI, ((h.cls === 'smith' ? 1.3 : 1.0) + extra * 0.3) * (1 + v('flank'))), struck = new Set<Enemy>();
            const sweep = (ang: number, half: number, mul: number) => { for (const e of enemies) {
              if (e.dead || struck.has(e)) continue; const d2 = dist2(e, P); if (d2 > (rr + e.d.r) ** 2) continue;
              let da = Math.atan2(e.y - P.y, e.x - P.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
              if (Math.abs(da) < half) { struck.add(e); hit(e, A * (h.cls === 'warden' ? 0.9 : 1.1) * mul, { kb: h.cls === 'warden' ? 26 : 8, fromX: P.x, fromY: P.y }); }
            } };
            sweep(a0, arc, 1);
            const slashCol = h.cls === 'smith' ? '#ffb35c' : '#e6eefa';
            if (v('rear')) { sweep(a0 + Math.PI, 0.9, v('rear')); if (fxs.length < 150) fxs.push({ kind: 'slash', x: P.x, y: P.y - 10, r: rr * 0.85, a: a0 + Math.PI, arc: 0.9, t: 0, life: 0.24, col: slashCol }); }
            if (v('glance')) { let n = Math.round(v('glance'));
              for (const e of [...enemies].sort((a, b) => dist2(a, P) - dist2(b, P))) { if (n <= 0) break; if (e.dead || struck.has(e) || dist2(e, P) > (rr + 170) ** 2) continue;
                n--; struck.add(e); hit(e, A * 0.6, { fromX: P.x, fromY: P.y }); addFx(e.x, e.y, 48, '#ffd27a', 0.3, true); } }
            if (fxs.length < 150) fxs.push({ kind: 'slash', x: P.x, y: P.y - 10, r: rr, a: a0, arc, t: 0, life: 0.24, col: slashCol }); P.lunge = 0.14;
            P.face = a0; atkFlag = true; P.atkT = h.cls === 'smith' ? 0.85 : 0.95;
          } else if (h.cls !== 'oracle') {
            const n = (h.cls === 'scout' ? 2 : 1) + extra, spread = 0.18;
            // Glancing sigil adds bounces; Flanking brands add two side shots; Backbiter adds one behind.
            const fire = (a: number, mul: number) => { const sp2 = h.cls === 'hunter' ? 780 : h.cls === 'scout' ? 820 : h.cls === 'medic' ? 520 : 640;
              shots.push({ kind: h.cls === 'hunter' || h.cls === 'scout' ? 'arrow' : h.cls === 'hacker' ? 'zap' : 'bolt', x: P.x + Math.cos(a) * 26, y: P.y - 34 + Math.sin(a) * 26, vx: Math.cos(a) * sp2, vy: Math.sin(a) * sp2, r: h.cls === 'medic' ? 12 : 9, life: 0.9,
                dmg: A * mul * (h.cls === 'hunter' ? 1.1 : h.cls === 'scout' ? 0.5 : h.cls === 'medic' ? 0.8 : 0.9), chain: (h.cls === 'hacker' ? 1 + (h.sp.passive.startsWith('+1 chain') ? 1 : 0) : 0) + Math.round(v('glance')),
                splash: h.cls === 'medic' ? 70 : 0, pierce: 0, hit: new Set(), col: { hunter: '#f3e2bf', scout: '#e8eef5', medic: '#7ee0a8', hacker: '#3fd6f0' }[h.cls] ?? '#fff' }); };
            for (let i = 0; i < n; i++) fire(a0 + (i - (n - 1) / 2) * spread, 1);
            if (v('flank')) { fire(a0 - Math.PI / 2, v('flank')); fire(a0 + Math.PI / 2, v('flank')); }
            if (v('rear')) fire(a0 + Math.PI, v('rear'));
            P.face = a0; P.lunge = 0.1; atkFlag = true; P.atkT = h.cls === 'scout' ? 0.45 : h.cls === 'hunter' ? 0.7 : 0.8;
          }
        }
      }
      // orbiting motes (oracle) and orbit shards
      const motes: { x: number; y: number; dmg: number }[] = [];
      const nm = (h.cls === 'oracle' ? 2 + st.proj() : 0), ns = Math.round(v('shards'));
      for (let i = 0; i < nm; i++) { const a = t * 3 + i * Math.PI * 2 / nm; motes.push({ x: P.x + Math.cos(a) * 95 * st.area(), y: P.y + Math.sin(a) * 95 * st.area(), dmg: A * 0.7 }); }
      if (h.cls === 'oracle') {
        // The oracle's motes take the attack powers: two flanking motes, one turning the other way, hits that arc on.
        if (v('flank')) for (let i = 0; i < 2; i++) { const a = t * 3 + Math.PI / 2 + i * Math.PI; motes.push({ x: P.x + Math.cos(a) * 125 * st.area(), y: P.y + Math.sin(a) * 125 * st.area(), dmg: A * 0.7 * v('flank') }); }
        if (v('rear')) { const a = -t * 3.4; motes.push({ x: P.x + Math.cos(a) * 70 * st.area(), y: P.y + Math.sin(a) * 70 * st.area(), dmg: A * 0.7 * v('rear') }); }
      }
      for (let i = 0; i < ns; i++) { const a = -t * 2.4 + i * Math.PI * 2 / ns; motes.push({ x: P.x + Math.cos(a) * 140, y: P.y + Math.sin(a) * 140, dmg: P.atk * 0.4 * st.dmg() }); }
      for (const m of motes) for (const e of enemies) if (!e.dead && e.hitCd <= 0 && dist2(e, m) < (e.d.r + 16) ** 2) { e.hitCd = 0.45; hit(e, m.dmg);
        if (h.cls === 'oracle' && v('glance')) { const seen = new Set([e]); let from = e; for (let i = 0; i < Math.round(v('glance')); i++) { const nx = nearest(from.x, from.y, 220, seen); if (!nx) break; seen.add(nx); addFx((from.x + nx.x) / 2, (from.y + nx.y) / 2, 6, '#bfa6ff', 0.2); hit(nx, m.dmg * 0.6, { noProc: true }); from = nx; } } }
      (P as unknown as { motes: typeof motes }).motes = motes;
      // timed powers
      if (v('nova')) { P.novaT -= dt; if (P.novaT <= 0) { P.novaT = 6; for (const e of enemies) if (dist2(e, P) < 170 * 170 * st.area()) hit(e, P.atk * v('nova') * st.dmg()); addFx(P.x, P.y, 170 * Math.sqrt(st.area()), '#14a596', 0.4, true); } }
      if (v('thunder')) { P.thunderT -= dt; if (P.thunderT <= 0 && enemies.length) { P.thunderT = 3; const e = enemies[Math.floor(rnd() * enemies.length)]; if (!e.dead) { hit(e, P.atk * v('thunder') * st.dmg()); addFx(e.x, e.y, 46, '#bfe9ff', 0.3, true); fxs.push({ kind: 'bolt', x: e.x, y: e.y, r: 0, t: 0, life: 0.22, col: '#dff4ff' }); } } }
      if (v('ember') || P.buffK === 'trail') { P.emberT -= dt; if (P.emberT <= 0) { P.emberT = 0.3; zones.push({ x: P.x + (rnd() - 0.5) * 10, y: P.y + 18, r: 40, dps: P.atk * (v('ember') + (P.buffK === 'trail' ? h.sp.v * st.spMul() : 0)), t: 2.5, t0: 2.5, fire: true }); } }

      // allies from superpowers
      for (const al of allies) {
        al.t -= dt; al.a += dt * 2; al.cd -= dt;
        const ax = P.x + Math.cos(al.a) * 70, ay = P.y + Math.sin(al.a) * 70;
        if (al.cd <= 0) { const e = nearest(ax, ay, 320); if (e) { al.cd = al.kind === 'wolf' ? 0.5 : 1; hit(e, al.dmg); addFx(e.x, e.y, 18, al.kind === 'bee' ? '#ffd36b' : '#cfd8e6', 0.2); } }
        if (al.kind === 'drone') for (const d of drops) if (dist2(d, P) < 600 * 600) d.t = -1;
      }
      for (let i = allies.length - 1; i >= 0; i--) if (allies[i].t <= 0) allies.splice(i, 1);
      // zones
      for (const z of zones) { z.t -= dt; if (z.dps) for (const e of enemies) if (!e.dead && dist2(e, z) < (z.r + e.d.r) ** 2) { e.hp -= z.dps * dt * (h.sp.passive.startsWith('Burn') ? 1.2 : 1); if (z.slow) e.slow = Math.max(e.slow, 0.2); if (e.hp <= 0) kill(e); } }
      for (let i = zones.length - 1; i >= 0; i--) if (zones[i].t <= 0) {
        const z = zones[i]; zones.splice(i, 1);
        if (z.boom) { for (const e of enemies) if (!e.dead && (e.x - z.x) ** 2 + (e.y - z.y) ** 2 < 100 * 100) hit(e, z.boom); addFx(z.x, z.y, 100, '#ff9a3c', 0.35, true); }
      }

      // shots
      for (const s of shots) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        // In the delve, pillars and cover blocks stop shots from both sides.
        if (delve && props.length) { let blocked = false; for (const q of props) if (q.block && dist2(s, q) < (q.r * 0.85) ** 2) { blocked = true; break; }
          if (blocked) { s.life = 0; if (fxs.length < 140) fxs.push({ kind: 'dust', x: s.x, y: s.y, r: 8, t: 0, life: 0.3, col: '#8c93a3', vx: -s.vx * 0.1, vy: -s.vy * 0.1 }); continue; } }
        if (s.foe) { if (dist2(s, P) < (P.r + s.r) ** 2) { hurt(s.dmg); s.life = 0; } continue; }
        for (const e of enemies) {
          if (e.dead || s.hit!.has(e) || dist2(s, e) > (s.r + e.d.r) ** 2) continue;
          s.hit!.add(e); hit(e, s.dmg, { fromX: s.x - s.vx * 0.05, fromY: s.y - s.vy * 0.05 });
          if (s.splash) { for (const o2 of enemies) if (o2 !== e && dist2(o2, s) < s.splash ** 2) hit(o2, s.dmg * 0.6, { noProc: true }); addFx(s.x, s.y, s.splash, '#7ee0a8', 0.25, true); }
          if (s.chain && s.chain > 0) { const n = nearest(e.x, e.y, 220, s.hit); if (n) { const a = Math.atan2(n.y - e.y, n.x - e.x); s.x = e.x; s.y = e.y; s.vx = Math.cos(a) * 640; s.vy = Math.sin(a) * 640; s.chain--; s.life = 0.5; break; } }
          if ((s.pierce ?? 0) > 0) { s.pierce!--; continue; }
          s.life = 0; break;
        }
      }
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; if (s.life <= 0 || s.x < cam.x - 80 || s.x > cam.x + VW + 80 || s.y < cam.y - 80 || s.y > cam.y + VH + 80) shots.splice(i, 1); }

      // enemies
      for (const e of enemies) {
        if (e.dead) continue;
        e.t += dt; e.hitCd -= dt; if (e.emerge) e.emerge = Math.max(0, e.emerge - dt); e.hitFlash = Math.max(0, (e.hitFlash ?? 0) - dt);
        if (e.poisonT > 0) { e.poisonT -= dt; e.hp -= e.poison * dt; if (e.hp <= 0) { kill(e); continue; } }
        if ((e.burnT ?? 0) > 0) { e.burnT! -= dt; e.hp -= (e.burn ?? 0) * dt; if (e.hp <= 0) { kill(e); continue; } }
        if ((e.chill ?? 0) > 0) e.chill! -= dt;
        if ((e.hold ?? 0) > 0) { e.hold! -= dt; continue; }
        if (e.stun > 0) { e.stun -= dt; continue; }
        const slowK = e.slow > 0 ? 0.4 : 1; e.slow -= dt;
        const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
        let spd = e.d.spd * slowK * (1 + Math.min(0.6, vt() / 600));
        let ux = dx / d, uy = dy / d;
        if (e.k === 'hound') { const z = Math.sin(e.t * 6) * 0.7; ux += -uy * z; uy += ux * z; if (d < 140) spd *= 1.8; }
        const see = !delve || !(e.k === 'sling' || e.k === 'serpent') || los(e.x, e.y, P.x, P.y - 20);
        if (e.k === 'sling') { if (!see) { /* no clear shot: close in around the cover */ } else if (d < 260) { ux = -ux; uy = -uy; } else if (d < 320) spd = 0; if (see && e.t > 2.5) { e.t = 0; foeShot(e.x, e.y, Math.atan2(dy, dx), 230, e.d.dmg * eDmg); } }
        if (e.k === 'imp') { const z = Math.sin(e.t * 4 + e.max) * 1.1; const px = -uy, py = ux; ux += px * z; uy += py * z; }
        if (e.k === 'spider') { e.fuse = (e.fuse ?? 0) - dt; if (d < 320 && d > 90 && (e.fuse ?? 0) <= -1.6) { e.fuse = 0.28; e.vx = ux; e.vy = uy; } if ((e.fuse ?? 0) > 0) { ux = e.vx!; uy = e.vy!; spd = 560; } }
        if (e.k === 'beetle') {
          e.intentT = (e.intentT ?? 2.5) - dt;
          if (e.chargeT && e.chargeT > 0) { e.chargeT -= dt; ux = e.vx!; uy = e.vy!; spd = 430; }
          else if (!e.intent && e.intentT <= 0 && d < 520) { e.intent = 'charge'; e.intentT = 0.7; e.vx = ux; e.vy = uy; }
          else if (e.intent && e.intentT <= 0) { e.chargeT = 0.55; e.intent = undefined; e.intentT = 3.2; }
          if (e.intent) spd = 0;
        }
        if (e.k === 'brute') {
          e.intentT = (e.intentT ?? 2) - dt;
          if (!e.intent && d < 150 && e.intentT <= 0) { e.intent = 'slam'; e.intentT = 0.8; }
          else if (e.intent && e.intentT <= 0) { if (d < 140) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 140, '#ff9a3c', 0.4, true); if (d < 600) shakeIt(5); e.intent = undefined; e.intentT = 2.6; }
          if (e.intent) spd = 0;
        }
        if (e.k === 'serpent') { if (!see) { /* close in */ } else if (d < 280) { ux = -ux; uy = -uy; } else if (d < 360) spd = 0; if (see && e.t > 3) { e.t = 0; const a = Math.atan2(dy, dx); for (const da of [-0.25, 0, 0.25]) foeShot(e.x, e.y, a + da, 210, e.d.dmg * eDmg, 9); } }
        if (e.k === 'jelly') { if (d < 70 && !e.fuse) e.fuse = 0.9; if (e.fuse) { e.fuse -= dt; spd *= 0.1; if (e.fuse <= 0) { if (d < 100) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 100, '#5fe8ff', 0.45, true); e.dead = true; continue; } } }
        if (e.k === 'wisp') { if (d < 70 && !e.fuse) e.fuse = 0.8; if (e.fuse) { e.fuse -= dt; spd *= 0.2; if (e.fuse <= 0) { if (d < 90) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 90, '#3fd6f0', 0.4, true); e.dead = true; continue; } } }
        if (e.d.boss && e.g) {
          // A guardian walks its fixed attack order. Each attack shows a one-second tell first.
          // Below half health it adds its extra attack: once at once, then as part of the order.
          const g = e.g;
          if (!e.enr && e.hp < e.max * 0.5) { e.enr = true; e.seqI = -1; if (!e.intent && !(e.chargeT && e.chargeT > 0)) e.intentT = Math.min(e.intentT ?? 0, 0.4); }
          e.intentT = (e.intentT ?? 2) - dt;
          if (e.chargeT && e.chargeT > 0) { e.chargeT -= dt; ux = e.vx!; uy = e.vy!; spd = 520; }
          else if (!e.intent && e.intentT <= 0) {
            const list = e.enr ? [...g.seq, g.extra] : g.seq;
            if (e.seqI === -1) { e.intent = g.extra; e.seqI = 0; } else { e.intent = list[(e.seqI ?? 0) % list.length]; e.seqI = (e.seqI ?? 0) + 1; }
            e.intentT = 1; e.vx = ux; e.vy = uy;
          }
          else if (e.intent && e.intentT <= 0) {
            const a0 = Math.atan2(e.vy!, e.vx!), dmg = e.d.dmg * eDmg * 0.6;
            if (e.intent === 'slam') { if (d < 190) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 190, '#ff6b5b', 0.4, true); if (d < 700) shakeIt(6); }
            if (e.intent === 'summon') for (let i = 0; i < 4; i++) spawn('shard', e.x + (rnd() - 0.5) * 140, e.y + (rnd() - 0.5) * 140);
            if (e.intent === 'charge') e.chargeT = 0.6;
            if (e.intent === 'volley') for (let i = 0; i < 5; i++) foeShot(e.x, e.y, a0 + (i - 2) * 0.22, 240, dmg, 12);
            if (e.intent === 'ring') for (let i = 0; i < 10; i++) foeShot(e.x, e.y, i * Math.PI / 5 + e.t, 200, dmg, 12);
            e.intent = undefined; e.intentT = e.enr ? 1.6 : 2.2;
          }
          if (e.intent) spd = 0;
        }
        // Early floors stay readable: nothing walks faster than 140 px/s before depth 3 (telegraphed charges excepted).
        if (o.depth < 3 && !(e.chargeT && e.chargeT > 0) && !(e.k === 'spider' && (e.fuse ?? 0) > 0)) spd = Math.min(spd, 140);
        // A foe wedged against cover walks sideways along it for a moment instead of pressing into it for ever.
        if ((e.detour ?? 0) > 0) { e.detour! -= dt; ux = e.dvx!; uy = e.dvy!; }
        const x0 = e.x, y0 = e.y;
        e.x += ux * spd * dt; e.y += uy * spd * dt;
        e.x = clamp(e.x, delve ? 56 : 20, delve ? WW - 56 : WW - 20); e.y = clamp(e.y, delve ? ROOM_TOP + 10 : 20, delve ? WH - 50 : WH - 20); if (!e.d.fly) { const ox = e.x, oy = e.y; pushOut(e, e.d.r * 0.7); if (ox !== e.x || oy !== e.y) { e.x += -uy * spd * dt * 0.8; e.y += ux * spd * dt * 0.8; } }
        if (delve && !e.d.fly && spd > 20 && dt > 0) {
          e.stk = Math.hypot(e.x - x0, e.y - y0) < spd * dt * 0.3 ? (e.stk ?? 0) + dt : Math.max(0, (e.stk ?? 0) - dt);
          if (e.stk > 0.45 && !(e.detour! > 0)) { const side = (e.x < WW / 2 ? 1 : -1) * ((e.t * 7 | 0) % 3 === 0 ? -1 : 1); e.dvx = side; e.dvy = 0.25; e.detour = 0.9; e.stk = 0; }
        }
        if (d < P.r + e.d.r && e.k !== 'wisp' && e.k !== 'jelly') { if ((e.touch ?? 0) <= t) { hurt(e.d.dmg * eDmg, e); e.touch = t + 0.8; } const push = (P.r + e.d.r - d); e.x -= dx / d * push; e.y -= dy / d * push; }
      }
      // light separation so swarms do not stack into one dot
      for (let i = 0; i < enemies.length; i += 2) { const a = enemies[i], b = enemies[(i + 7) % enemies.length]; if (!b || a === b) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.d.r + b.d.r; if (d < m) { const k = (m - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } }
      // Foes left far behind come back around just off screen, so the field never fills with stragglers.
      if (!delve) for (const e of enemies) if (!e.d.boss && !e.dead && (Math.abs(e.x - P.x) > W * 1.4 + 200 || Math.abs(e.y - P.y) > H * 1.4 + 200)) {
        const a = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI + (rnd() - 0.5), rr = Math.hypot(W, H) / 2 + 60;
        e.x = clamp(cam.x + W / 2 - Math.cos(a) * rr, 30, WW - 30); e.y = clamp(cam.y + H / 2 - Math.sin(a) * rr, 30, WH - 30);
      }
      for (const e of enemies) if (e.dead && (e.pop ?? 0) <= 0) e.pop = 0.14;
      for (const e of enemies) if (e.dead) e.pop! -= dt;
      for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead && enemies[i].pop! <= 0) enemies.splice(i, 1);

      // drops
      const mag = st.magnet();
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        if (d.fl !== undefined) {
          // Room clear: an eased arc from where it lay to the hero's chest, 0.5 s, a coin tick as each lands.
          d.fl += dt; const k = Math.max(0, Math.min(1, d.fl / 0.5)), e2 = 1 - (1 - k) * (1 - k);
          d.x = d.fx0! + (P.x - d.fx0!) * e2; d.y = d.fy0! + (P.y - 30 - d.fy0!) * e2 - Math.sin(Math.PI * k) * 110;
          if (k >= 1) { collect(d); drops.splice(i, 1); if (t - tickAt > 0.045) { tickAt = t; sfx('coin'); } }
          continue;
        }
        const dd = Math.sqrt(dist2(d, P));
        if (d.t >= 0) d.t += dt;
        if (dd < mag || d.t < 0) { const k = Math.min(1, dt * 12); d.x += (P.x - d.x) * k; d.y += (P.y - d.y) * k; }
        if (dd < P.r + 10) { collect(d); drops.splice(i, 1); }
      }
      if (drops.length > 260) { const i = drops.findIndex(x => x.k === 'xp'); if (i >= 0) drops.splice(i, 1); }
      if (xp >= need && !paused && !pendingOffer) levelUp();
      const damp = Math.pow(0.002, dt);
      for (const f of fxs) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy! * dt; f.vx *= damp; f.vy! *= damp; } }
      for (let i = fxs.length - 1; i >= 0; i--) if (fxs[i].t >= fxs[i].life) fxs.splice(i, 1);
      shake *= Math.pow(0.02, dt); hurtT -= dt;
      // HUD
      hpBar.style.width = `${Math.max(0, P.hp / P.max) * 100}%`; hpTxt.textContent = `${Math.max(0, Math.ceil(P.hp))}`;
      const hpI = Math.max(0, Math.ceil(P.hp)); if (hpNum.textContent !== String(hpI)) { hpNum.textContent = String(hpI); hpNumW.setAttribute('aria-label', `Health ${hpI} of ${Math.round(P.max)}`); hpNumW.classList.toggle('low', P.hp < P.max * 0.3); }
      xpBar.style.width = `${Math.min(1, xp / need) * 100}%`;
      if (tEl) tEl.textContent = fmt(t);
      if (ore !== hud.ore) { hud.ore = ore; oEl.querySelector('b')!.textContent = String(ore); oEl.setAttribute('aria-label', `${ore} ore`); }
      if (gEl && Math.round(bankGold) !== hud.gold) { hud.gold = Math.round(bankGold); gEl.querySelector('b')!.textContent = String(hud.gold); gEl.setAttribute('aria-label', `${hud.gold} gold banked`); }
      if (level !== hud.lv) { hud.lv = level; lvEl.textContent = `Lv ${level}`; }
      if (rnEl && room !== hud.room) { hud.room = room; rnEl.textContent = `${Math.min(10, room)}/10`; }
      if (!delve && t > 60) supBtn.classList.add('nolabel');
      // The guardian's name and health across the top while one is alive.
      const boss = enemies.find(e => e.d.boss && !e.dead);
      // In the guardian's room its bar takes the room strip's place, so nothing new covers the arena.
      if (boss?.g) { if (hud.boss !== boss.g.name) { hud.boss = boss.g.name; bossEl.querySelector('b')!.textContent = boss.g.name; } bossEl.hidden = false; if (roomW) roomW.hidden = true; bossBar.style.width = `${Math.max(0, boss.hp / boss.max) * 100}%`; }
      else if (!bossEl.hidden) { bossEl.hidden = true; hud.boss = ''; if (roomW) roomW.hidden = false; }
      const k = Math.max(0, P.spT) / st.cd();
      supRing.style.strokeDashoffset = String(113 * k); supBtn.classList.toggle('ready', P.spT <= 0);
      if (t > 6) hint.classList.add('gone');
    }

    // Canvas pixels per screen pixel, so damage numbers stay 16 px (22 for crits) on the phone where the canvas is scaled down.
    let pxK = 1, pxAt = -1;
    // v15b: in 3D the 2D layer follows the perspective camera object by object: at(x, y) sets the canvas transform so the
    // game point (x, y) lands on its projected screen point, at the local scale there. In 2D it does nothing.
    const pj = { x: 0, y: 0, k: 1 };
    let d3now = false;
    // With h, the point h game px above the ground at (x, y) is the anchor: draw it at (x, y - h).
    const at = (x: number, y: number, h = 0) => { if (!d3now) return; r3!.proj(x, y, pj, h); ctx.setTransform(pj.k, 0, 0, pj.k, pj.x - pj.k * x, pj.y - pj.k * (y - h)); };
    // A soft vignette at the edges only, made once per canvas size (3D only; the 2D room draws its own walls).
    let vig: CanvasGradient | null = null;
    function draw() {
      if (t - pxAt > 1 || pxAt < 0) { pxAt = t; const cw = cv.getBoundingClientRect().width; pxK = cw > 0 ? Math.max(1, Math.min(2, W / cw)) : 1; }
      const vis = (x: number, y: number, m = 120) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m;
      ctx.save();
      // One camera offset for both layers: shake, the guardian's entrance nudge (a little toward it and back), the follow.
      let shx = 0, shy = 0;
      if (shake > 0.5) { shx = (Math.random() - 0.5) * shake; shy = (Math.random() - 0.5) * shake; }
      if (introT > 0 && !reduced() && WH <= H) shy += Math.sin((1.2 - introT) / 1.2 * Math.PI) * 22;
      const d3 = r3 !== null; d3now = d3;
      // In 3D nothing shares one transform: each object is placed through the camera with at(x, y) below.
      if (d3) { r3!.begin(shx, shy); ctx.clearRect(0, 0, W, H); }
      else ctx.translate(shx - Math.round(cam.x), shy - Math.round(cam.y));
      // ground
      if (d3) { /* the 3D layer draws the floor, walls, props, foes and hero */ }
      else if (groundPat) { ctx.fillStyle = groundPat; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
      // calm the deck under the fight so violet foes read against it
      if (groundPat && delve) { ctx.fillStyle = 'rgba(11,13,20,.18)'; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
      else { ctx.fillStyle = '#5a4a3a'; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
      // the Rift at the centre of the field: a glowing crack that breathes
      if (!delve && vis(RIFT.x, RIFT.y, 320)) {
        const pulse = reduced() ? 0.7 : 0.6 + 0.25 * Math.sin(t * 2);
        stamp(G.teal, RIFT.x, RIFT.y, 170, 0.22 * pulse);
        const lens = (k: number) => { ctx.beginPath(); RIFT_PATH.forEach(([x, y], i) => { const w = Math.sin(i / (RIFT_PATH.length - 1) * Math.PI) * 26 * k; i ? ctx.lineTo(RIFT.x + x, RIFT.y + y - w) : ctx.moveTo(RIFT.x + x, RIFT.y + y); });
          for (let i = RIFT_PATH.length - 1; i >= 0; i--) { const [x, y] = RIFT_PATH[i], w = Math.sin(i / (RIFT_PATH.length - 1) * Math.PI) * 22 * k; ctx.lineTo(RIFT.x + x, RIFT.y + y + w); } ctx.closePath(); };
        ctx.fillStyle = '#1a1030'; lens(1.25); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = '#3fe6d0'; ctx.shadowBlur = 14; ctx.fillStyle = `rgba(60,200,190,${0.15 + 0.12 * pulse})`; lens(0.75); ctx.fill(); ctx.shadowBlur = 0; ctx.restore();
      }
      // edges of the field: dark cliffs fade in so the border reads as a wall
      const edge = (x: number, y: number, w: number, hh: number, x2: number, y2: number) => { const g = ctx.createLinearGradient(x, y, x2, y2); g.addColorStop(0, 'rgba(17,20,28,.95)'); g.addColorStop(1, 'rgba(17,20,28,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, hh); };
      if (delve && !d3) {
        // a soft pool of light in the middle of the floor, so the fight sits on the brightest ground
        const cy = (ROOM_TOP + WH) / 2, lg = ctx.createRadialGradient(WW / 2, cy, 0, WW / 2, cy, 470); lg.addColorStop(0, 'rgba(255,244,226,.12)'); lg.addColorStop(0.6, 'rgba(255,244,226,.05)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, ROOM_TOP, WW, WH - ROOM_TOP);
        drawRoom();
      }
      if (delve && d3) drawGateGlow();
      if (delve && treasure && !(d3 && r3!.hasChest)) drawChest();
      if (d3) r3!.chestOpen(chestOpen);
      if (delve && broker && !brokerUsed) { const bx = WW / 2, by = WH * 0.45, pu = reduced() ? 0.8 : 0.7 + 0.2 * Math.sin(t * 3); at(bx, by);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.warp, bx, by, 90, 0.7 * pu); stamp(G.warp, bx, by - 40, 46, 0.9); ctx.restore();
        ctx.fillStyle = '#1c1530'; ctx.beginPath(); ctx.moveTo(bx, by - 90); ctx.quadraticCurveTo(bx + 34, by - 30, bx + 26, by + 10); ctx.lineTo(bx - 26, by + 10); ctx.quadraticCurveTo(bx - 34, by - 30, bx, by - 90); ctx.fill();
        ctx.strokeStyle = '#b48cff'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#e6d6ff'; ctx.fillRect(bx - 12, by - 56, 6, 4); ctx.fillRect(bx + 6, by - 56, 6, 4); }
      else if (!d3) {
        if (cam.x < 80) edge(0, cam.y, 80, H, 80, cam.y); if (cam.y < 80) edge(cam.x, 0, W, 80, cam.x, 80);
        if (cam.x + W > WW - 80) edge(WW - 80, cam.y, 80, H, WW - 80, cam.y); if (cam.y + H > WH - 80) edge(cam.x, WH - 80, W, 80, cam.x, WH - 80);
      }
      // ground effects: fire trail, power zones
      for (const z of zones) {
        if (!vis(z.x, z.y)) continue;
        at(z.x, z.y);
        const life = z.t0 ? Math.max(0, z.t / z.t0) : 1;
        if (z.fire) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          stamp(G.fire, z.x, z.y, z.r * 1.1, 0.5 * life);
          for (let i = 0; i < 3; i++) {
            const fl = reduced() ? 0.8 : 0.75 + 0.25 * Math.sin(t * 14 + i * 2 + z.x), hgt = (16 + i * 6) * life * fl, fx = z.x + (i - 1) * 12, wv = reduced() ? 0 : Math.sin(t * 9 + i) * 3;
            const tongue = (k: number) => { ctx.beginPath(); ctx.moveTo(fx - 7 * life * k, z.y); ctx.quadraticCurveTo(fx - 6 * life * k, z.y - hgt * 0.5 * k, fx + wv, z.y - hgt * k); ctx.quadraticCurveTo(fx + 6 * life * k, z.y - hgt * 0.5 * k, fx + 7 * life * k, z.y); ctx.fill(); };
            ctx.fillStyle = `rgba(255,110,30,${0.8 * life})`; tongue(1); ctx.fillStyle = `rgba(255,215,110,${0.8 * life})`; tongue(0.55);
          }
          ctx.restore(); continue;
        }
        if (!z.dps && !z.boom) continue;
        ctx.save(); ctx.globalAlpha = Math.min(1, life * 2);
        const g = ctx.createRadialGradient(z.x, z.y, z.r * 0.2, z.x, z.y, z.r); g.addColorStop(0, z.slow ? 'rgba(63,230,208,.32)' : 'rgba(255,122,47,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
        ctx.strokeStyle = z.slow ? '#6ff5e0' : '#ffb35c'; ctx.lineWidth = 4; ctx.setLineDash([22, 16]); ctx.lineDashOffset = -t * 60;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.92, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      }
      // loot: glowing gems lying still
      for (const d of drops) {
        if (!vis(d.x, d.y)) continue;
        at(d.x, d.y);
        if (d.k === 'gold') { // a little stack of coins
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.elite, d.x, d.y, 34, 0.5); ctx.restore();
          for (const [ox, oy] of [[-8, 4], [8, 4], [0, -4]]) { ctx.fillStyle = '#ffc247'; ctx.strokeStyle = '#0b0d14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(d.x + ox, d.y + oy, 9, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); }
          continue;
        }
        const col = d.k === 'xp' ? '#3fe6d0' : d.k === 'ore' ? '#ffb347' : d.k === 'heal' ? '#7ee0a8' : d.k === 'heart' ? '#ff6b8a' : '#ffd27a';
        const r = d.k === 'xp' ? (d.v > 3 ? 12 : 8) : 13, by = 0;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(d.k === 'xp' ? G.teal : d.k === 'ore' ? G.fire : d.k === 'heal' ? G.green : d.k === 'heart' ? G.pink : G.gold, d.x, d.y + by, r * 2.6, 0.55); ctx.restore();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(d.x, d.y + by - r); ctx.lineTo(d.x + r * 0.8, d.y + by); ctx.lineTo(d.x, d.y + by + r); ctx.lineTo(d.x - r * 0.8, d.y + by); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke();
      }
      // attack tells, drawn on the floor under everything that stands: the area fills up over the tell time
      for (const e of enemies) if (!e.dead && e.intent && vis(e.x, e.y, 320)) drawTell(e);
      // everything that stands on the ground, drawn back to front
      const list: [number, () => void][] = [];
      for (const q of props) if (!d3 && vis(q.x, q.y, 280)) list.push([q.y, () => {
        // v13: props step back: muted and darker, no glow, and in the delve never taller than 0.8 of the hero.
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 4, q.r * 1.05, q.r * 0.38, 0, 0, 7); ctx.fill();
        if (q.art < 0) { // a low cover block: a riveted iron-bound stone plate, top face lit, front face in shade
          const x0 = q.x - 30, yT = q.y - 40, yF = q.y - 16, yB = q.y + 8;
          ctx.fillStyle = '#0b0d14'; ctx.fillRect(x0 - 1, yT - 1, 62, yB - yT + 2);
          const gF = ctx.createLinearGradient(0, yF, 0, yB); gF.addColorStop(0, '#2a303c'); gF.addColorStop(1, '#171b23'); ctx.fillStyle = gF; ctx.fillRect(x0, yF, 60, yB - yF);
          const gT = ctx.createLinearGradient(0, yT, 0, yF); gT.addColorStop(0, '#59606d'); gT.addColorStop(1, '#424957'); ctx.fillStyle = gT; ctx.fillRect(x0, yT, 60, yF - yT);
          ctx.fillStyle = '#7b8291'; ctx.fillRect(x0 + 2, yT + 1, 56, 2); ctx.fillRect(x0 + 1, yT + 1, 2, yF - yT - 2); // bevel light
          ctx.fillStyle = '#2b303a'; ctx.fillRect(x0 + 57, yT + 2, 2, yF - yT - 2); ctx.fillRect(x0 + 2, yF - 3, 56, 2); // bevel shade
          ctx.strokeStyle = '#353b47'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 22, yT + 4); ctx.lineTo(x0 + 18, yF - 4); ctx.moveTo(x0 + 40, yT + 6); ctx.lineTo(x0 + 44, yF - 5); ctx.stroke(); // seams
          ctx.fillStyle = '#9c7e3c'; ctx.fillRect(x0, yF, 60, 3); // brass band
          for (const rx of [x0 + 7, x0 + 30, x0 + 53]) { ctx.fillStyle = '#0b0d14'; ctx.beginPath(); ctx.arc(rx, yF + 13, 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#a3a9b5'; ctx.beginPath(); ctx.arc(rx - 0.6, yF + 12.4, 2.2, 0, 7); ctx.fill(); }
          return;
        }
        const im = pImg[q.art]; if (!im.complete || !im.naturalWidth) return;
        let w = q.r * 2.6, hh = w * im.naturalHeight / im.naturalWidth;
        if (delve && hh > heroH() * 0.8) { w *= heroH() * 0.8 / hh; hh = heroH() * 0.8; }
        ctx.filter = 'saturate(.35) brightness(.7)'; ctx.drawImage(im, q.x - w / 2, q.y + q.r * 0.35 - hh, w, hh); ctx.filter = 'none';
      }]);
      for (const e of enemies) if (vis(e.x, e.y, e.intent ? 280 : 130)) list.push([e.y, () => drawFoe(e)]);
      list.push([P.y, drawHero]);
      list.sort((a, b) => a[0] - b[0]);
      for (const [, f] of list) f();
      // allies
      for (const al of allies) { const ax = P.x + Math.cos(al.a) * 70, ay = P.y + Math.sin(al.a) * 70; at(ax, ay); ctx.fillStyle = al.kind === 'bee' ? '#ffd36b' : al.kind === 'drone' ? '#cfd8e6' : '#9aa7b8'; ctx.beginPath(); ctx.arc(ax, ay, al.kind === 'bee' ? 7 : 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke(); }
      for (const m of ((P as unknown as { motes?: { x: number; y: number }[] }).motes ?? [])) {
        at(m.x, m.y);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.violet, m.x, m.y, 24, 0.8); ctx.fillStyle = '#e3d8ff'; ctx.beginPath(); ctx.arc(m.x, m.y, 8, 0, 7); ctx.fill(); ctx.restore();
      }
      // shots
      for (const s of shots) {
        if (!vis(s.x, s.y, 60)) continue;
        at(s.x, s.y);
        const a = Math.atan2(s.vy, s.vx);
        if (s.foe) {
          // every foe shot looks the same: a red core with a white edge
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.shot, s.x, s.y, s.r * 2.4, 0.6); ctx.restore();
          ctx.fillStyle = '#ff4d6d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.stroke(); continue;
        }
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
        if (s.kind === 'arrow') {
          ctx.strokeStyle = 'rgba(255,244,214,.3)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-14, 0); ctx.stroke();
          ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(10, 0); ctx.stroke();
          ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(8, -5); ctx.lineTo(8, 5); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ff7a2f'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-24, -5); ctx.lineTo(-12, 0); ctx.lineTo(-24, 5); ctx.closePath(); ctx.fill();
        } else if (s.kind === 'zap') {
          ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = s.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, 0);
          for (let i = 1; i <= 5; i++) ctx.lineTo(-34 + i * 9, (Math.random() - 0.5) * 12); ctx.stroke();
          ctx.fillStyle = '#e6fffb'; ctx.beginPath(); ctx.arc(10, 0, 6, 0, 7); ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = s.col; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(0, -s.r * 0.8); ctx.lineTo(0, s.r * 0.8); ctx.closePath(); ctx.fill();
          stamp(s.col === '#7ee0a8' ? G.green : G.teal, 0, 0, s.r * 2.2, 0.7);
          ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.6, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
      // effects
      for (const f of fxs) {
        if (!vis(f.x, f.y, 200)) continue;
        at(f.x, f.y);
        const k = f.t / f.life;
        if (f.kind === 'num') {
          const rm = reduced(), pop = f.crit && !rm ? 1 + 0.3 * Math.max(0, 1 - f.t / 0.08) : 1, txt = String(Math.max(1, Math.round(f.num ?? 0)));
          ctx.save(); ctx.globalAlpha = k < 0.55 ? 1 : Math.max(0, 1 - (k - 0.55) / 0.45); ctx.translate(f.x, f.y - (rm ? 0 : k * 30)); ctx.scale(pop, pop);
          ctx.font = `700 ${Math.round((f.crit ? 22 : 16) * pxK)}px Sora, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b0d14'; ctx.lineWidth = f.crit ? 5 : 4;
          ctx.strokeText(txt, 0, 0); ctx.fillStyle = f.crit ? '#ffc247' : '#fff'; ctx.fillText(txt, 0, 0); ctx.restore(); continue;
        }
        if (f.text) { ctx.globalAlpha = 1 - k; ctx.fillStyle = f.col; ctx.font = '700 26px Sora, sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y - k * 40); ctx.fillText(f.text, f.x, f.y - k * 40); ctx.globalAlpha = 1; continue; }
        if (f.kind === 'slash') {
          // A crescent sweeps across the arc: thick at the leading edge, fading behind it.
          const sweep = Math.min(1, k * 1.6), a1 = f.a! - f.arc!, a2 = a1 + f.arc! * 2 * sweep;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 4; i++) {
            const b = a2 - i * 0.22; if (b < a1) break;
            ctx.globalAlpha = (1 - k) * (0.85 - i * 0.2); ctx.strokeStyle = i ? f.col : '#ffffff'; ctx.lineWidth = (24 - i * 5) * (1 - k * 0.6);
            ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.8 - i * 0.04), Math.max(a1, b - 0.5), b); ctx.stroke();
          }
          ctx.restore(); continue;
        }
        if (f.kind === 'spark') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx! * 0.04, f.y - f.vy! * 0.04); ctx.stroke(); ctx.restore(); continue; }
        if (f.kind === 'dust' || f.kind === 'poof') { ctx.globalAlpha = (1 - k) * 0.5; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.6 + k), 0, 7); ctx.fill(); ctx.globalAlpha = 1; continue; }
        if (f.kind === 'bolt') {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(f.x + 30, f.y - 420);
          for (let i = 1; i <= 7; i++) ctx.lineTo(f.x + (Math.random() - 0.5) * 40 * (1 - i / 7), f.y - 420 + i * 60); ctx.stroke(); ctx.restore(); continue;
        }
        ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = f.col; ctx.fillStyle = f.col; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (f.ring ? 0.4 + k * 0.6 : 1), 0, 7); if (f.ring) ctx.stroke(); else { ctx.globalAlpha = (1 - k) * 0.25; ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      if (d3) {
        if (!vig) { vig = ctx.createRadialGradient(W / 2, H * 0.56, Math.min(W, H) * 0.5, W / 2, H * 0.56, Math.hypot(W, H) * 0.56); vig.addColorStop(0, 'rgba(8,10,16,0)'); vig.addColorStop(1, 'rgba(8,10,16,.42)'); }
        ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
      }
      // screen space: arrows to big foes off screen, a red edge when hurt
      for (const e of enemies) {
        if (!e.d.boss && !(e.d.elite && e.k === 'brute') || vis(e.x, e.y, -20)) continue;
        const cx = cam.x + VW / 2, cy = cam.y + VH / 2, a = Math.atan2(e.y - cy, e.x - cx);
        const ex = clamp(W / 2 + Math.cos(a) * W, 30, W - 30), ey = clamp(H / 2 + Math.sin(a) * H, 150, H - 30);
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = e.d.boss ? '#ff6b5b' : '#ffb35c'; ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (hurtT > 0) { ctx.fillStyle = `rgba(220,30,40,${Math.min(0.35, hurtT * 2)})`; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H); }
      if (P.hp < P.max * 0.3) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(200,20,30,${0.35 + (reduced() ? 0 : 0.1 * Math.sin(t * 6))})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      if (surgeT > 0) { ctx.fillStyle = `rgba(255,107,91,${Math.min(0.25, surgeT / 8)})`; ctx.fillRect(0, 0, W, 8); }
      if (fade > 0) { ctx.fillStyle = `rgba(11,13,20,${Math.min(1, (0.4 - Math.abs(fade - 0.2)) / 0.2)})`; ctx.fillRect(0, 0, W, H); }
      if (d3) {
        // The gate: bars down while the room is shut (and slammed by the guardian's entrance), lit once it opens.
        const lift = !roomOpen ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT) / 0.3), lit = !roomOpen || room === 10 ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT - 0.5) / 0.25);
        const slam = room === 10 && introT > 0 && !reduced() ? Math.min(1, (1.2 - introT) / 0.25) ** 2 : 1;
        r3!.gate((1 - lift) * slam, lit, roomOpen && room < 10);
        r3!.render();
      }
    }
    // 3D mode: the lit gate's glow and the arrow over it stay in the 2D layer (the bars are geometry).
    function drawGateGlow() {
      const lit = !roomOpen || room === 10 ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT - 0.5) / 0.25);
      if (lit <= 0) return;
      at(DOOR.x, ROOM_TOP);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, DOOR.x, 80, 120, 0.5 * lit); stamp(G.teal, DOOR.x, 60, 70, 0.9 * lit); ctx.restore();
      ctx.globalAlpha = lit; ctx.fillStyle = '#7cf3d4'; ctx.beginPath(); const ay = ROOM_TOP + 40; ctx.moveTo(DOOR.x, ay - 22); ctx.lineTo(DOOR.x + 18, ay); ctx.lineTo(DOOR.x - 18, ay); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
    // The room: dark stone walls around a floor, a gate in the top wall that opens when the room is clear.
    function drawRoom() {
      ctx.fillStyle = '#0b0d14';
      if (cam.x < 0) ctx.fillRect(cam.x - 2, cam.y - 2, -cam.x + 2, H + 4);
      if (cam.x + W > WW) ctx.fillRect(WW, cam.y - 2, cam.x + W - WW + 2, H + 4);
      if (cam.y < 0) ctx.fillRect(cam.x - 2, cam.y - 2, W + 4, -cam.y + 2);
      if (cam.y + H > WH) ctx.fillRect(cam.x - 2, WH, W + 4, cam.y + H - WH + 2);
      // v12: the room has volume. The camera looks down from the south, so the far wall shows a tall face,
      // the side walls show their tops and a sliver of inner face, and the near wall is a low ledge.
      const CAP = 28, FB = ROOM_TOP, SW = 34, gx = DOOR.x - DOOR.w / 2, gr = DOOR.x + DOOR.w / 2;
      const plates = (x: number, y: number, w: number, hh: number, a: string, b: string) => { ctx.fillStyle = a; ctx.fillRect(x, y, w, hh);
        for (let yy = y; yy < y + hh; yy += 40) for (let xx = x + ((Math.round(yy / 40)) % 2 ? 30 : 0); xx < x + w; xx += 60) {
          const pw = Math.min(56, x + w - xx - 2), ph = Math.min(36, y + hh - yy - 2); if (pw < 4 || ph < 4) continue;
          ctx.fillStyle = b; ctx.fillRect(xx + 2, yy + 2, pw, ph); ctx.fillStyle = '#ffffff10'; ctx.fillRect(xx + 2, yy + 2, pw, 2); } };
      // floor shading: ambient occlusion where the deck meets the walls
      const ao = (x: number, y: number, w: number, hh: number, x2: number, y2: number, a: number) => { const g = ctx.createLinearGradient(x, y, x2, y2); g.addColorStop(0, `rgba(5,7,12,${a})`); g.addColorStop(1, 'rgba(5,7,12,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, hh); };
      ao(SW, FB, WW - 2 * SW, 90, SW, FB + 90, 0.75); ao(SW, FB, 70, WH - FB, SW + 70, FB, 0.6); ao(WW - SW - 70, FB, 70, WH - FB, WW - SW, FB, 0.6); ao(SW, WH - 30 - 50, WW - 2 * SW, 50, SW, WH - 30, 0.55);
      // the far wall: a tall gothic face with recessed arches lit by rune light
      const face = (x0: number, x1: number) => {
        if (x1 - x0 < 4) return;
        const g = ctx.createLinearGradient(0, CAP, 0, FB); g.addColorStop(0, '#2b3240'); g.addColorStop(1, '#161a23'); ctx.fillStyle = g; ctx.fillRect(x0, CAP, x1 - x0, FB - CAP);
        for (let ax = x0 + 26; ax + 60 < x1; ax += 96) {
          ctx.fillStyle = '#0d1017'; ctx.beginPath(); ctx.moveTo(ax, FB - 14); ctx.lineTo(ax, CAP + 46); ctx.quadraticCurveTo(ax + 30, CAP + 4, ax + 60, CAP + 46); ctx.lineTo(ax + 60, FB - 14); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#9c7e3c'; ctx.lineWidth = 2; ctx.stroke();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, ax + 30, CAP + 64, 34, 0.35); ctx.restore();
          ctx.fillStyle = '#3fe6ff'; ctx.fillRect(ax + 28, CAP + 40, 4, 34);
          ctx.fillStyle = '#3a4252'; ctx.fillRect(ax + 66, CAP + 6, 22, FB - CAP - 10); ctx.fillStyle = '#ffffff12'; ctx.fillRect(ax + 66, CAP + 6, 4, FB - CAP - 10);
        }
        ctx.fillStyle = '#9c7e3c'; ctx.fillRect(x0, FB - 8, x1 - x0, 4); ctx.fillStyle = '#0b0d14'; ctx.fillRect(x0, FB - 4, x1 - x0, 4);
      };
      face(SW, gx); face(gr, WW - SW);
      plates(0, 0, gx, CAP, '#1a1f29', '#323a49'); plates(gr, 0, WW - gr, CAP, '#1a1f29', '#323a49');
      // side walls: tops plus a thin inner face that leans toward the camera
      for (const [x, dir] of [[0, 1], [WW - SW, -1]] as [number, number][]) {
        plates(x, CAP, SW, WH - CAP, '#1a1f29', '#2c3341');
        const fx = dir > 0 ? SW : WW - SW - 12, g = ctx.createLinearGradient(fx, 0, fx + 12, 0);
        g.addColorStop(0, dir > 0 ? '#202632' : '#0e1118'); g.addColorStop(1, dir > 0 ? '#0e1118' : '#202632'); ctx.fillStyle = g; ctx.fillRect(fx, FB, 12, WH - FB - 30);
        for (let y = FB + 120; y < WH - 80; y += 220) { ctx.fillStyle = '#9c7e3c'; ctx.fillRect(x + 8, y, SW - 16, 6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, x + SW / 2, y + 3, 18, 0.5); ctx.restore(); }
      }
      // the near wall: a low ledge with a brass lip
      plates(0, WH - 30, WW, 30, '#1a1f29', '#2c3341'); ctx.fillStyle = '#9c7e3c'; ctx.fillRect(SW, WH - 32, WW - 2 * SW, 3);
      ctx.fillStyle = 'rgba(63,230,255,.3)'; ctx.fillRect(SW, FB, WW - 2 * SW, 2);
      // the gate: an arch cut through the far wall
      ctx.fillStyle = roomOpen ? '#0b2a2a' : '#0b0d14'; ctx.beginPath(); ctx.moveTo(gx, FB); ctx.lineTo(gx, CAP + 30); ctx.quadraticCurveTo(DOOR.x, -24, gr, CAP + 30); ctx.lineTo(gr, FB); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 5; ctx.stroke();
      // Clear: the bars lift over 0.3 s, then (once the loot has landed) the gate lights teal. No idle motion after that.
      const lift = !roomOpen ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT) / 0.3), lit = !roomOpen || room === 10 ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT - 0.5) / 0.25);
      if (lit > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, DOOR.x, 80, 120, 0.5 * lit); stamp(G.teal, DOOR.x, 60, 70, 0.9 * lit); ctx.restore();
        ctx.globalAlpha = lit; ctx.fillStyle = '#7cf3d4'; ctx.beginPath(); const ay = FB + 40; ctx.moveTo(DOOR.x, ay - 22); ctx.lineTo(DOOR.x + 18, ay); ctx.lineTo(DOOR.x - 18, ay); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      }
      // The guardian's gate slams down in its first 0.25 s.
      const slam = room === 10 && introT > 0 && !reduced() ? Math.min(1, (1.2 - introT) / 0.25) ** 2 : 1;
      if (lift < 1) { const bot = 14 + (FB - lift * (FB - 14) - 14) * slam; ctx.strokeStyle = '#8a7440'; ctx.lineWidth = 6; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(gx + i * DOOR.w / 5, 14); ctx.lineTo(gx + i * DOOR.w / 5, bot); ctx.stroke(); } }
    }
    // v14 shadows with volume: each figure casts its own silhouette onto the floor, skewed away from the forge light
    // (upper left), so the shadow moves with every step, swing and hop. A soft contact shadow grounds the feet.
    const shCan = document.createElement('canvas'), shCtx = shCan.getContext('2d')!, shCache = new Map<CanvasImageSource, HTMLCanvasElement>();
    function silhouette(src: CanvasImageSource, w: number, h: number, live: boolean) {
      const nat = src as HTMLImageElement, W = Math.max(1, Math.ceil(live ? w : nat.naturalWidth || w)), H = Math.max(1, Math.ceil(live ? h : nat.naturalHeight || h));
      let c = live ? shCan : shCache.get(src);
      if (c && !live) return c;
      if (!c) { c = document.createElement('canvas'); shCache.set(src, c); }
      c.width = W; c.height = H; const x = c === shCan ? shCtx : c.getContext('2d')!;
      x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.drawImage(src, 0, 0, W, H);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05060a'; x.fillRect(0, 0, W, H); return c;
    }
    // The contact shadow is one soft disc rendered once and stretched, not a new gradient per figure per frame.
    const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
    function contact(x: number, y: number, rx: number, ry: number, a: number) { ctx.globalAlpha = a; ctx.drawImage(blob, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1; }
    /** src drawn w x h with its feet at footY (fraction of h from the top); gx, gy is the ground point under the feet. */
    function castShadow(src: CanvasImageSource, gx: number, gy: number, w: number, h: number, foot: number, lift: number, flip: number, live = false) {
      const sil = silhouette(src, w, h, live), fade = Math.max(0.25, 1 - lift / 60);
      ctx.save(); ctx.translate(gx + lift * 0.35, gy + lift * 0.2);
      ctx.transform(1, 0, -0.5, -0.4, 0, 0); ctx.scale(flip, 1);
      ctx.globalAlpha = 0.36 * fade; ctx.drawImage(sil, -w / 2, -h * foot, w, h);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function drawFoe(e: Enemy) {
      const im = eImg[e.d.art], s = e.d.r * 3.1 * (e.d.boss ? 1.28 : 1), fly = e.d.fly;
      const hover = fly ? 26 + (reduced() ? 0 : Math.sin(e.t * 5 + e.max) * 6) : 0;
      if (r3) { drawFoe3D(e, im, s, hover); return; }
      contact(e.x, e.y + e.d.r * 0.8, e.d.r * (fly ? 0.75 : 1.1) * (fly ? 0.8 : 1), e.d.r * 0.36, fly ? 0.3 : 0.55);
      // Role reads from the solid rim colour on the sprite; elites also stand in a gold ring.
      if (!e.dead && e.d.elite) { ctx.strokeStyle = '#ffc247'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.d.r * 0.8, e.d.r * 1.1, e.d.r * 0.4, 0, 0, 7); ctx.stroke(); }
      if (e.fuse && (e.k === 'wisp' || e.k === 'jelly')) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 90 * Math.max(0, 1 - e.fuse / 0.8), 0, 7); ctx.stroke(); }
      if (im.complete && im.naturalWidth) {
        // v12 gait: the step follows the distance walked, not the clock, so a foe that stops stands still,
        // and it faces the way it moves (turning smoothly), not always the hero.
        const g = e as Enemy & { gx?: number; gy?: number; gp?: number; gs?: number; fx?: number };
        const moved = g.gx === undefined ? 0 : Math.hypot(e.x - g.gx, e.y - g.gy!), dirx = g.gx === undefined ? 0 : e.x - g.gx;
        g.gx = e.x; g.gy = e.y; g.gp = (g.gp ?? e.max) + moved * (fly ? 0.05 : 0.11); g.gs = (g.gs ?? 0) * 0.85 + Math.min(1, moved / 3) * 0.15;
        g.fx = (g.fx ?? (P.x < e.x ? -1 : 1)); if (Math.abs(dirx) > 0.4) g.fx += (Math.sign(dirx) - g.fx) * 0.25; else if (!moved) g.fx += ((P.x < e.x ? -1 : 1) - g.fx) * 0.05;
        const flip = g.fx >= 0 ? Math.max(0.15, g.fx) : Math.min(-0.15, g.fx), ar = im.naturalHeight / im.naturalWidth;
        const still = reduced() || e.stun > 0 || (e.hold ?? 0) > 0, step = still ? 0 : Math.sin(g.gp) * g.gs, breathe = still ? 0 : Math.sin(e.t * 2.4 + e.max) * (1 - g.gs);
        const hop = fly ? 0 : Math.abs(step) * 7;
        if (!e.emerge && !e.dead) { const sh = s * ar; castShadow(im, e.x, e.y + e.d.r * 0.8, s, sh, Math.min(1, (sh / 2 + e.d.r * 1.1) / sh), hover + hop, flip); }
        ctx.save(); ctx.translate(e.x, e.y - hover - hop); ctx.scale(flip, 1); ctx.rotate((fly ? step * 0.05 : step * 0.07) + g.gs * 0.08);
        // landing squash at the bottom of each step, a slow breath when standing
        const land = fly ? 0 : Math.max(0, 1 - Math.abs(step) * 3) * g.gs;
        ctx.scale(1 + land * 0.06 + breathe * 0.015, 1 - land * 0.07 + breathe * 0.02);
        // Tells and reactions: a wind-up crouches and trembles, a leap or charge stretches along the move, a hit squashes back.
        if (!still && e.intent) { const k = Math.min(1, 1 - (e.intentT ?? 0) / 0.8); ctx.translate(Math.sin(e.t * 60) * 2 * k, 0); ctx.scale(1 + 0.12 * k, 1 - 0.12 * k); }
        if (!still && ((e.k === 'spider' && (e.fuse ?? 0) > 0) || (e.chargeT ?? 0) > 0)) ctx.scale(1.18, 0.86);
        if (!still && (e.hitFlash ?? 0) > 0) { const k = (e.hitFlash ?? 0) / 0.12; ctx.scale(1 - 0.1 * k, 1 + 0.06 * k); }
        if (e.emerge) { const k = 1 - e.emerge / 0.9; ctx.globalAlpha = k; ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); } else if (e.stun > 0) ctx.globalAlpha = 0.7;
        if (e.dead) { const k = Math.max(0, (e.pop ?? 0) / 0.14); ctx.scale(0.3 + k * 0.9, 0.3 + k * 0.9); }
        const rim = rimOf(e.d.art, s, roleCol(e)); if (rim) { const k = s / im.naturalWidth; ctx.drawImage(rim.c, -s / 2 - rim.pad * k, -s * ar / 2 - e.d.r * 0.3 - rim.pad * k, rim.c.width * k, rim.c.height * k); }
        if (e.g && e.g.filter !== 'none') ctx.filter = e.g.filter;
        ctx.drawImage(im, -s / 2, -s * ar / 2 - e.d.r * 0.3, s, s * ar); ctx.filter = 'none';
        const fl = e.dead ? 0.9 : Math.min(1, (e.hitFlash ?? 0) / 0.1) * 0.75;
        if (fl > 0) { const sc = silOf(e.d.art); if (sc) { ctx.globalAlpha = fl; ctx.drawImage(sc, -s / 2, -s * ar / 2 - e.d.r * 0.3, s, s * ar); } }
        ctx.restore();
      } else { ctx.fillStyle = '#2f8f86'; ctx.beginPath(); ctx.arc(e.x, e.y, e.d.r, 0, 7); ctx.fill(); }
      if (e.d.elite && !e.d.boss && e.hp < e.max && !e.dead) { ctx.fillStyle = '#1b2330'; ctx.fillRect(e.x - e.d.r, e.y - hover - e.d.r * 1.6, e.d.r * 2, 6); ctx.fillStyle = e.d.boss ? '#ff6b5b' : '#f3e2bf'; ctx.fillRect(e.x - e.d.r, e.y - hover - e.d.r * 1.6, e.d.r * 2 * Math.max(0, e.hp / e.max), 6); }
      if (e.stun > 0) { ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y - hover - e.d.r * 1.3, 8, 0, 7); ctx.stroke(); }
      // Cinder hex burns show as a low flame, Rimebound chill as a pale frost ring.
      if (!e.dead && (e.burnT ?? 0) > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.fire, e.x, e.y - hover, e.d.r * 1.1, 0.45); ctx.restore(); }
      if (!e.dead && (e.chill ?? 0) > 0) { ctx.strokeStyle = 'rgba(191,233,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.d.r * 0.8, e.d.r * 0.95, e.d.r * 0.34, 0, 0, 7); ctx.stroke(); }
    }
    // v15b: the foe as an upright figure in the 3D room, FOE_K times its 2D size, standing on the same feet. It walks in
    // the vertex shader (room3d.ts): rift.ts hands over the gait phase (from distance walked, a stride that scales with the
    // body), how hard it is moving, the wind-up of a tell, the recoil of a hit and a breath when still. With reduced motion,
    // or while stunned, it only slides. The marks over it (health, stun, fuse, burn) stay in the 2D layer.
    const pose: import('./room3d').FoePose = { art: 0, col: '', x: 0, top: 0, w: 0, h: 0, lift: 0, flip: 1, rot: 0, sx: 1, sy: 1, alpha: 1, flash: 0, ring: '', ringRx: 0, ringRy: 0, ringY: 0,
      phase: 0, stride: 0, crouch: 0, recoil: 0, breathe: 0, time: 0 };
    function drawFoe3D(e: Enemy, im: HTMLImageElement, s: number, hover: number) {
      const fly = e.d.fly, K = r3!.foeK * (e.d.boss ? 0.82 : 1); // guardians are already large
      at(e.x, e.y);
      if (e.fuse && (e.k === 'wisp' || e.k === 'jelly')) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 90 * Math.max(0, 1 - e.fuse / 0.8), 0, 7); ctx.stroke(); }
      let top = e.y - hover - e.d.r * 1.6 * K, bottom = e.y;
      if (im.complete && im.naturalWidth) {
        const g = e as Enemy & { gx?: number; gy?: number; gp?: number; gs?: number; fx?: number };
        const moved = g.gx === undefined ? 0 : Math.hypot(e.x - g.gx, e.y - g.gy!), dirx = g.gx === undefined ? 0 : e.x - g.gx;
        // A stride about as long as the body is tall; how hard it moves is measured against its own top speed.
        const rate = (fly ? 0.05 : 0.15) * Math.sqrt(24 / e.d.r) / K, full = Math.max(0.4, e.d.spd * frameDt * 0.6);
        g.gx = e.x; g.gy = e.y; g.gp = (g.gp ?? e.max) + moved * rate; if (frameDt > 0) g.gs = (g.gs ?? 0) * 0.82 + Math.min(1, moved / full) * 0.18;
        // A quick turn (a few frames, never edge-on) so a figure that changes direction doesn't read as a card flipping.
        g.fx = (g.fx ?? (P.x < e.x ? -1 : 1)); if (Math.abs(dirx) > 0.4) g.fx += (Math.sign(dirx) - g.fx) * 0.4; else if (!moved) g.fx += ((P.x < e.x ? -1 : 1) - g.fx) * 0.08;
        const ar = im.naturalHeight / im.naturalWidth, still = reduced() || e.stun > 0 || (e.hold ?? 0) > 0, gs = still ? 0 : g.gs ?? 0;
        let sx = 1, sy = 1, jx = 0, alpha = 1, crouch = 0;
        if (!still && e.intent) { const k = Math.min(1, 1 - (e.intentT ?? 0) / 0.8); jx = Math.sin(e.t * 60) * 1.5 * k; crouch = k; }
        if (!still && ((e.k === 'spider' && (e.fuse ?? 0) > 0) || (e.chargeT ?? 0) > 0)) { sx *= 1.14; sy *= 0.9; crouch = Math.max(crouch, 0.5); }
        if (e.emerge) { const k = 1 - e.emerge / 0.9; alpha = k; sx *= 0.4 + 0.6 * k; sy *= 0.4 + 0.6 * k; } else if (e.stun > 0) alpha = 0.7;
        if (e.dead) { const k = Math.max(0, (e.pop ?? 0) / 0.14); sx *= 0.3 + k * 0.9; sy *= 0.3 + k * 0.9; }
        const h0 = s * ar, h = h0 * K; bottom = e.y - h0 / 2 - e.d.r * 0.3 + h0;
        pose.art = e.d.art; pose.col = roleCol(e); pose.x = e.x + jx; pose.top = bottom - h; pose.w = s * K; pose.h = h;
        pose.lift = hover; pose.flip = g.fx >= 0 ? Math.max(0.55, g.fx) : Math.min(-0.55, g.fx);
        pose.rot = fly && !still ? Math.sin(g.gp) * 0.04 : 0; pose.sx = sx; pose.sy = sy; pose.alpha = alpha;
        pose.phase = g.gp; pose.stride = gs; pose.crouch = crouch; pose.recoil = still ? 0 : Math.min(1, (e.hitFlash ?? 0) / 0.12);
        pose.breathe = still ? 0 : Math.sin(e.t * 2.4 + e.max) * (1 - gs); pose.time = still ? 0 : e.t;
        pose.flash = e.dead ? 0.9 : Math.min(1, (e.hitFlash ?? 0) / 0.1) * 0.75;
        // Every foe stands in a floor ring in its role colour (the figure itself has only a thin ink edge);
        // chilled foes in a frost ring instead.
        const chill = !e.dead && (e.chill ?? 0) > 0;
        pose.ring = e.dead || e.emerge ? '' : chill ? '#bfe9ff' : roleCol(e); pose.ringRx = e.d.r * K * (chill ? 0.95 : 1.1); pose.ringRy = e.d.r * K * (chill ? 0.34 : 0.4); pose.ringY = e.y + e.d.r * 0.8;
        pose.stun = e.stun > 0 && !e.dead ? (reduced() ? 0.001 : 0.001 + e.t * 4) : 0;
        r3!.foe(e, pose);
        top = pose.top + h * 0.06 - hover; at(e.x, bottom, bottom - top);
      }
      if (e.d.elite && !e.d.boss && e.hp < e.max && !e.dead) { const bw = e.d.r * 2 * K * 0.8; ctx.fillStyle = '#1b2330'; ctx.fillRect(e.x - bw / 2, top - 10, bw, 7); ctx.fillStyle = '#f3e2bf'; ctx.fillRect(e.x - bw / 2 + 1, top - 9, (bw - 2) * Math.max(0, e.hp / e.max), 5); }
      if (!e.dead && (e.burnT ?? 0) > 0) { at(e.x, bottom, (bottom - top) * 0.4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.fire, e.x, bottom - (bottom - top) * 0.4, e.d.r * 1.3 * K, 0.45); ctx.restore(); }
    }
    // A tell on the floor: the danger area shows faintly at once and fills from the centre as the strike nears.
    function drawTell(e: Enemy) {
      const dur = e.d.boss ? 1 : e.k === 'brute' ? 0.8 : e.k === 'beetle' ? 0.7 : 1, k = Math.max(0, Math.min(1, 1 - (e.intentT ?? 0) / dur));
      if (r3) {
        // In 3D the tell is a decal on the plates, under every figure.
        const vio = e.intent === 'summon';
        if (e.intent === 'slam') r3.tell(0, e.x, e.y, 0, e.d.boss ? 190 : 140, (e.d.boss ? 190 : 140) * 0.9, k, vio);
        else if (e.intent === 'summon') r3.tell(0, e.x, e.y, 0, e.d.r + 70, (e.d.r + 70) * 0.9, k, vio);
        else if (e.intent === 'charge' && e.vx !== undefined) r3.tell(1, e.x, e.y, Math.atan2(e.vy!, e.vx), e.d.boss ? 312 : 236, e.d.r * 1.6, k, vio);
        else if (e.intent === 'volley' && e.vx !== undefined) { const a0 = Math.atan2(e.vy!, e.vx); for (let i = 0; i < 5; i++) r3.tell(1, e.x, e.y, a0 + (i - 2) * 0.22, 300, 18, k, vio); }
        else if (e.intent === 'ring') for (let i = 0; i < 10; i++) r3.tell(1, e.x, e.y, i * Math.PI / 5 + e.t, 260, 18, k, vio);
        return;
      }
      const red = 'rgba(255,77,109,', col = e.intent === 'summon' ? 'rgba(180,140,255,' : red;
      ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = col + '.9)';
      const disc = (x: number, y: number, R: number) => { ctx.fillStyle = col + '.14)'; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.9, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col + '.32)'; ctx.beginPath(); ctx.ellipse(x, y, R * k, R * 0.9 * k, 0, 0, 7); ctx.fill(); };
      const lane = (a: number, len: number, w: number) => { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
        ctx.fillStyle = col + '.14)'; ctx.fillRect(0, -w / 2, len, w); ctx.strokeRect(0, -w / 2, len, w); ctx.fillStyle = col + '.34)'; ctx.fillRect(0, -w / 2, len * k, w); ctx.restore(); };
      if (e.intent === 'slam') disc(e.x, e.y, e.d.boss ? 190 : 140);
      else if (e.intent === 'summon') disc(e.x, e.y, e.d.r + 70);
      else if (e.intent === 'charge' && e.vx !== undefined) lane(Math.atan2(e.vy!, e.vx), e.d.boss ? 312 : 236, e.d.r * 1.6);
      else if (e.intent === 'volley' && e.vx !== undefined) { const a0 = Math.atan2(e.vy!, e.vx); for (let i = 0; i < 5; i++) lane(a0 + (i - 2) * 0.22, 300, 18); }
      else if (e.intent === 'ring') for (let i = 0; i < 10; i++) lane(i * Math.PI / 5 + e.t, 260, 18);
      ctx.restore();
    }
    function drawHero() {
      // A painted figure brought to life: a running bounce with lean and squash, breathing when still, a lunge on each attack.
      const still = reduced();
      const run = P.moving && !still, ph = P.ph;
      const bob = run ? Math.abs(Math.sin(ph)) * 11 : still ? 0 : Math.sin(t * 2.6) * 1.5;
      const lean = run ? Math.sin(ph) * 0.07 + (P.flip * 0.1) : 0;
      const sq = run ? 1 - Math.abs(Math.cos(ph)) * 0.07 : 1 + (still ? 0 : Math.sin(t * 2.6) * 0.012);
      const lx = P.lunge > 0 ? Math.cos(P.face) * 10 * (P.lunge / 0.14) : 0, ly = P.lunge > 0 ? Math.sin(P.face) * 6 * (P.lunge / 0.14) : 0;
      if (r3) {
        // v15: the hero stands in the 3D room and casts a real shadow; no ring or painted shadow. A slim health bar stays over the head.
        const fx = P.moving ? P.mx : Math.cos(P.face), fy = P.moving ? P.my : Math.sin(P.face);
        r3.hero(P.x + lx, P.y + 28 + ly, fx, fy, P.moving, atkFlag, P.pace, frameDt, P.inv > 0 && (reduced() || Math.floor(t * 20) % 2 === 1)); atkFlag = false;
        at(P.x, P.y + 28, r3.heroPx * 0.5);
        if (P.shieldT > 0 || P.shieldHits > 0 || (P.buffK === 'guard' && P.buffT > 0)) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y + 28 - r3.heroPx * 0.48, r3.heroPx * 0.46, 0, 7); ctx.stroke(); }
        const top = P.y + 28 - r3.heroPx - 12, k = Math.max(0, Math.min(1, P.hp / P.max)); at(P.x, P.y + 28, r3.heroPx + 12);
        ctx.fillStyle = '#0b0d14'; ctx.fillRect(P.x - 33, top - 1, 66, 10); ctx.fillStyle = '#c8323f'; ctx.fillRect(P.x - 32, top, 64 * k, 8);
        return;
      }
      contact(P.x, P.y + 26, 34 - bob * 0.8, 12 - bob * 0.25, 0.4);
      if (!rig && heroImg.complete && heroImg.naturalWidth) { const hh = 118, ww = hh * heroImg.naturalWidth / heroImg.naturalHeight; castShadow(heroImg, P.x + lx, P.y + 26 + ly, ww, hh, 1, bob, P.moving ? P.flip : (Math.cos(P.face) < 0 ? -1 : 1)); }
      // v13: the hero stands in a teal ring, so they are found at a glance in a crowd.
      ctx.strokeStyle = 'rgba(63,230,208,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x, P.y + 26, 34, 13, 0, 0, 7); ctx.stroke();
      if (P.shieldT > 0 || P.shieldHits > 0 || (P.buffK === 'guard' && P.buffT > 0)) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y - 30, 56, 0, 7); ctx.stroke(); }
      if (rig) {
        // Sized so the hero stands about as tall as a common foe, as in the genre.
        const S2 = 172, yaw = P.moving ? Math.atan2(P.mx, P.my) : Math.atan2(Math.cos(P.face), Math.sin(P.face));
        rig.step(frameDt, P.moving, yaw, atkFlag, P.pace); atkFlag = false;
        castShadow(rig.canvas, P.x + lx, P.y + 26 + ly, S2, S2, 0.86, 0, 1, true);
        if (P.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
        outlined(rig.canvas, P.x + lx - S2 / 2, P.y + 30 + ly - S2 * 0.86, S2, S2); ctx.globalAlpha = 1;
      } else if (heroImg.complete && heroImg.naturalWidth) {
        const hh = 118, ww = hh * heroImg.naturalWidth / heroImg.naturalHeight;
        const face = P.moving ? P.flip : (Math.cos(P.face) < 0 ? -1 : 1);
        ctx.save(); ctx.translate(P.x + lx, P.y + 28 - bob + ly); ctx.rotate(lean); ctx.scale(face / sq, sq);
        if (P.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
        outlined(heroImg, -ww / 2, -hh, ww, hh); ctx.restore();
      } else { ctx.fillStyle = '#f26a1b'; ctx.beginPath(); ctx.arc(P.x, P.y, P.r, 0, 7); ctx.fill(); }
      // a small health bar over the head
      const top = (rig ? P.y + 30 - 172 * 0.86 + 8 : P.y + 28 - 118) - 16, k = Math.max(0, Math.min(1, P.hp / P.max));
      ctx.fillStyle = '#0b0d14'; ctx.fillRect(P.x - 31, top - 1, 62, 10); ctx.fillStyle = '#c8323f'; ctx.fillRect(P.x - 30, top, 60 * k, 8);
    }
    // The treasure cache: a brass-bound chest on the floor, its lid thrown back once opened.
    function drawChest() {
      const x = SPOT.x, y = SPOT.y; at(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x, y + 22, 46, 14, 0, 0, 7); ctx.fill();
      if (!chestOpen) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.elite, x, y, 70, 0.35); ctx.restore(); }
      ctx.fillStyle = '#5a3b22'; ctx.fillRect(x - 40, y - 18, 80, 40); ctx.fillStyle = '#ffc247'; ctx.fillRect(x - 40, y - 4, 80, 4); ctx.fillRect(x - 4, y - 18, 8, 40);
      ctx.fillStyle = '#6b4a2b'; if (chestOpen) ctx.fillRect(x - 40, y - 46, 80, 18); else { ctx.beginPath(); ctx.moveTo(x - 40, y - 18); ctx.quadraticCurveTo(x, y - 50, x + 40, y - 18); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = '#0b0d14'; ctx.lineWidth = 2.5; ctx.strokeRect(x - 40, y - 18, 80, 40);
    }
    (P as unknown as { motes: unknown[] }).motes = [];
    if (delve) enterRoom();
    requestAnimationFrame(step);
    requestAnimationFrame(() => supBtn.focus({ preventScroll: true }));
  });
}
