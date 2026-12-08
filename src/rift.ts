// Hold the Rift: an endless defense on Canvas 2D. One hero, waves out of the crack, harder every second.
// The run always ends in defeat; everything picked up is kept. main.ts turns the result into gold, dust and ore.
import type { Power } from './data';

export interface RunHero {
  name: string; cls: string; art: string; tier: number; power: number; hpMul: number; spdMul: number; sp: Power; startHp: number;
}
export interface RunOpts { hero: RunHero; depth: number; practice: boolean; heartsLeft: number; keysLeft: number; tutorial: boolean; enemyArt: (i: number) => string; arenaArt: string;
  groundArt?: string; propArt?: (i: number) => string; iconArt?: (sheet: 1 | 2) => string;
  /** delve: closed rooms one after another, 10 to a floor, a guardian in the 10th. hold: the endless open field. */
  mode?: 'hold' | 'delve';
  /** A rigged GLB with run, idle and attack clips; when it loads, it replaces the painted hero in the run. */
  heroModel?: string }
export interface RunResult { rooms: number; floorCleared: boolean; seconds: number; kills: number; ore: number; bosses: number; hearts: number; gkeys: number; level: number; picks: string[]; left: boolean }

let W = 720, H = 1280;
// The run is an open field much larger than the screen; the camera follows the hero.
let WW = 2600, WH = 2600;
let RIFT = { x: WW / 2, y: WH / 2 };
const RIFT_PATH = [[-180, 4], [-120, -12], [-70, 6], [-20, -9], [30, 7], [85, -5], [135, 9], [185, -2]];
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
let rmOn = rmq.matches; rmq.addEventListener?.('change', e => { rmOn = e.matches; });
const reduced = () => rmOn;

// ---------- power-ups ----------
type Fam = 'Blade' | 'Ward' | 'Rift' | 'Fortune';
interface Card { id: string; name: string; fam: Fam; text: (v: number) => string; base: number }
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
interface Enemy { k: string; d: EDef; x: number; y: number; hp: number; max: number; slow: number; stun: number; hitCd: number; t: number; poison: number; poisonT: number; intent?: string; intentT?: number; vx?: number; vy?: number; fuse?: number; dead?: boolean; hitFlash?: number; touch?: number; chargeT?: number; pop?: number; emerge?: number }
interface Shot { kind?: 'arrow' | 'bolt' | 'zap' | 'orb'; x: number; y: number; vx: number; vy: number; dmg: number; r: number; life: number; foe?: boolean; chain?: number; splash?: number; pierce?: number; hit?: Set<Enemy>; col: string }
interface Drop { x: number; y: number; k: 'xp' | 'ore' | 'heal' | 'heart' | 'key'; v: number; t: number }
interface Fx { x: number; y: number; r: number; t: number; life: number; col: string; ring?: boolean; text?: string; kind?: 'slash' | 'spark' | 'dust' | 'bolt' | 'poof'; a?: number; arc?: number; vx?: number; vy?: number }
interface Zone { x: number; y: number; r: number; dps: number; t: number; slow?: number; heal?: number; boom?: number; fire?: boolean; t0?: number }
interface Prop { x: number; y: number; r: number; art: number; s: number }
interface Ally { t: number; a: number; dmg: number; cd: number; kind: 'wolf' | 'bee' | 'drone' }

export function runRift(o: RunOpts): Promise<RunResult> {
  return new Promise(resolve => {
    const delve = o.mode === 'delve';
    if (delve) { WW = 760; WH = 1150; } else { WW = 2600; WH = 2600; } RIFT = { x: WW / 2, y: WH / 2 };
    // The arena is 720 wide; on tall phones it grows taller so it fills the screen instead of leaving bars.
    // Phones see a closer camera (600 wide) so the hero and foes read at thumb size; wide screens see more of the field.
    const portrait = innerWidth < innerHeight;
    W = portrait ? 600 : o.mode === 'delve' && innerWidth >= 1100 ? 960 : Math.round(Math.min(1500, Math.max(1000, 820 * innerWidth / innerHeight))); H = portrait ? Math.round(Math.min(1400, Math.max(980, 600 * innerHeight / innerWidth))) : 820;
    const root = document.createElement('div');
    root.className = 'holdrun';
    root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'Hold the Rift');
    root.innerHTML = `<div class="hr-stage" style="aspect-ratio:${W} / ${H}"><canvas width="${W}" height="${H}"></canvas>
      <div class="hr-top"><div class="hr-hp"><i></i><span></span></div><div class="hr-xp"><i></i></div>
        <div class="hr-stats"><b class="hr-time">0:00</b><span class="hr-kills">0 kills</span><span class="hr-ore">0 ore</span><span class="hr-lv">Level 1</span></div>${o.mode === 'delve' ? `<ol class="hr-rooms" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<li data-r="${i + 1}" class="${i === 9 ? 'boss' : (i === 2 || i === 6) && !o.tutorial ? 'rest' : i === 4 && !o.tutorial ? 'warden' : ''}"></li>`).join('')}</ol>` : ''}
        <button class="hr-pause" aria-label="Pause">II</button></div>
      <button class="hr-super" aria-label="${o.hero.sp.name}"><svg viewBox="0 0 40 40"><circle class="cd" cx="20" cy="20" r="18"/></svg><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg><span>${o.hero.sp.name}</span></button>
      <div class="hr-joy" hidden><i></i></div><div class="hr-over" hidden></div>
      <p class="hr-hint">${o.tutorial ? (o.mode === 'delve' ? 'Drag to run. Stand still and your hero attacks. Clear the room, then take the door at the top.' : 'Drag anywhere to run. Your hero attacks on their own. Foes come from every side.') : matchMedia('(pointer: coarse)').matches ? 'Drag to move. Tap the round button for your superpower.' : 'Move with WASD or arrows. Space for your superpower.'}</p></div>${o.mode === 'delve' && !portrait ? `
      <aside class="hr-side l" aria-label="Powers this run"><h3>${o.hero.name.split(',')[0]}</h3><p class="hs-sp"><b>${o.hero.sp.name}</b>${o.hero.sp.text}</p><h4>Powers</h4><ul class="hs-pw"><li class="none">Level up to pick one.</li></ul></aside>
      <aside class="hr-side r" aria-label="Floor"><h3>Depth ${o.depth}</h3><ol class="hs-floor">${Array.from({ length: 10 }, (_, i) => `<li data-r="${i + 1}" class="${i === 9 ? 'boss' : (i === 2 || i === 6) && !o.tutorial ? 'rest' : ''}"><i></i><span>${i === 9 ? 'Guardian' : (i === 2 || i === 6) && !o.tutorial ? 'Forge spirit' : i === 4 && !o.tutorial ? 'Warden, then the broker' : `Room ${i + 1}`}</span></li>`).join('')}</ol></aside>` : ''}`;
    document.body.appendChild(root);
    document.documentElement.classList.add('in-run');
    const cv = root.querySelector('canvas')!, ctx = cv.getContext('2d')!;
    const hpBar = root.querySelector<HTMLElement>('.hr-hp i')!, hpTxt = root.querySelector<HTMLElement>('.hr-hp span')!, xpBar = root.querySelector<HTMLElement>('.hr-xp i')!;
    const lvEl = root.querySelector<HTMLElement>('.hr-lv')!;
    const tEl = root.querySelector<HTMLElement>('.hr-time')!, kEl = root.querySelector<HTMLElement>('.hr-kills')!, oEl = root.querySelector<HTMLElement>('.hr-ore')!;
    const supBtn = root.querySelector<HTMLButtonElement>('.hr-super')!, supRing = root.querySelector<SVGCircleElement>('.cd')!;
    const over = root.querySelector<HTMLElement>('.hr-over')!, joy = root.querySelector<HTMLElement>('.hr-joy')!, hint = root.querySelector<HTMLElement>('.hr-hint')!;

    // art
    const load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
    const heroImg = load(o.hero.art), bg = load(o.arenaArt);
    const eImg = Array.from({ length: 14 }, (_, i) => load(o.enemyArt(i)));
    const pImg = Array.from({ length: 6 }, (_, i) => load(o.propArt ? o.propArt(i) : ''));
    // The animated 3D hero, when there is one.
    let rig: import('./hero3d').HeroRig | null = null, atkFlag = false, frameDt = 0;
    if (o.heroModel) import('./hero3d').then(m => m.heroRig(o.heroModel!)).then(r => { if (ended) r?.dispose(); else rig = r; }).catch(() => {});
    // White silhouettes of each foe, made once, for the hit flash (works the same on every browser).
    const sil: (HTMLCanvasElement | null)[] = [];
    const silOf = (i: number) => { if (sil[i] !== undefined) return sil[i]; const im = eImg[i]; if (!im.complete || !im.naturalWidth) return null;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d')!; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return (sil[i] = c); };
    // Soft glows drawn once and stamped, instead of building gradients for every object every frame.
    const glow = (col: string) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
    const G = { warp: glow('rgba(155,92,255,.85)'), fire: glow('rgba(255,150,50,.9)'), teal: glow('rgba(63,230,208,.9)'), gold: glow('rgba(255,210,122,.9)'), red: glow('rgba(255,107,91,.9)'), green: glow('rgba(126,224,168,.9)'), pink: glow('rgba(255,107,138,.9)'), violet: glow('rgba(191,166,255,.9)') };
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
    // ---------- delve: rooms ----------
    let maxMul = 1, restOffer = false, brokerOffer = false, broker = false, brokerUsed = false;
    let room = 1, roomOpen = false, waves: string[][] = [], floorDone = false, fade = 0, rest = false, restUsed = false;
    const DOOR = { x: WW / 2, y: 40, w: 150 };
    const ROOM_TOP = 150; // the foot of the far wall: the deck starts here
    function vt() { return delve ? (room - 1) * 14 + (o.depth - 1) * 40 : t; }
    function layoutRoom() {
      props.length = 0;
      const n = rest ? 1 : 2 + Math.floor(rnd0() * 3);
      if (rest) props.push({ x: WW / 2, y: WH * 0.45, r: 42, art: 4, s: 1.1 });
      for (let i = 0; props.length < n && i < 60; i++) {
        const x = 140 + rnd0() * (WW - 280), y = 260 + rnd0() * (WH - 560), art = [0, 1, 3, 5][Math.floor(rnd0() * 4)], s = 0.8 + rnd0() * 0.3;
        if (props.some(q => Math.hypot(q.x - x, q.y - y) < 220)) continue;
        props.push({ x, y, art, s, r: (art === 0 ? 58 : 36) * s });
      }
    }
    function roomWaves(): string[][] {
      if (room === 10) return [['boss', 'shard', 'shard', 'shard']];
      const vt0 = vt(), kinds = Object.keys(ENEMIES).filter(k => !ENEMIES[k].boss && ENEMIES[k].at <= vt0 + 20);
      const pickK = () => { const ws = kinds.reduce((a, k) => a + (ENEMIES[k].w ?? 1), 0); let x = rnd0() * ws; for (const k of kinds) { x -= ENEMIES[k].w ?? 1; if (x < 0) return k; } return kinds[0]; };
      const count = o.tutorial && room === 1 ? 3 : 4 + Math.floor(room * 1.2 + (o.depth - 1));
      const w: string[][] = [Array.from({ length: count }, pickK)];
      if (room >= 4) w.push(Array.from({ length: Math.ceil(count * 0.6) }, pickK));
      if (room === 5 || room === 8) w[w.length - 1].push(kinds.includes('brute') ? 'brute' : 'husk');
      return w;
    }
    function spawnWave(list: string[]) {
      for (const k of list) {
        let x = 0, y = 0;
        for (let i = 0; i < 20; i++) { x = 90 + rnd0() * (WW - 180); y = ROOM_TOP + 50 + rnd0() * (WH * 0.5); if (Math.hypot(x - P.x, y - P.y) > 320 && !props.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 40)) break; }
        const n0 = enemies.length; spawn(k, k === 'boss' ? WW / 2 : x, k === 'boss' ? 220 : y);
        const e = enemies.length > n0 ? enemies[enemies.length - 1] : null; if (e) { e.stun = 0.9; e.emerge = 0.9; }
        addFx(k === 'boss' ? WW / 2 : x, k === 'boss' ? 220 : y, 44, '#3fe6d0', 0.9, true);
      }
    }
    // Desktop side panels: the powers picked so far, and the floor's ten rooms with the current one lit.
    function sidePowers() {
      const ul = root.querySelector('.hs-pw'); if (!ul) return;
      ul.innerHTML = Object.keys(lv).map(id => { const c = CARDS.find(x => x.id === id)!, ix = CARDS.indexOf(c), cell = ix % 16, sheet = o.iconArt ? o.iconArt(ix < 16 ? 1 : 2) : '';
        return `<li>${sheet ? `<span class="hr-ic" style="background-image:url(${sheet});background-position:${(cell % 4) * 100 / 3}% ${Math.floor(cell / 4) * 100 / 3}%"></span>` : ''}<b>${c.name}</b><small>Level ${lv[id]} of 5</small></li>`; }).join('');
    }
    function sideFloor() { root.querySelectorAll<HTMLElement>('.hs-floor li, .hr-rooms li').forEach(li => { const r = +li.dataset.r!; li.classList.toggle('done', r < room); li.classList.toggle('now', r === room); if (r === room) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); }
    function enterRoom() {
      sideFloor();
      rest = (room === 3 || room === 7) && !o.tutorial; restUsed = false; broker = false; brokerUsed = false;
      layoutRoom(); roomOpen = rest; shots.length = 0; zones.length = 0;
      P.x = WW / 2; P.y = WH - 140; cam.y = WH - H;
      waves = rest ? [] : roomWaves();
      if (waves.length) spawnWave(waves.shift()!);
      if (rest) addFx(WW / 2, WH * 0.45 - 90, 0, '#ffd27a', 2.4, false, 'A forge spirit rests here');
      if (room === 10) { addFx(WW / 2, 160, 0, '#ff6b5b', 2.4, false, 'The guardian wakes'); surgeT = 2; }
    }
    function delveTick(dt: number) {
      if (fade > 0) { fade -= dt; if (fade <= 0.2 && fade + dt > 0.2) { room++; enterRoom(); } return; }
      if (broker && !brokerUsed && Math.hypot(P.x - WW / 2, P.y - WH * 0.45) < 90) { brokerUsed = true; brokerOffer = true; addFx(WW / 2, WH * 0.45, 120, '#b48cff', 0.6, true); pendingOffer++; }
      if (rest && !restUsed && Math.hypot(P.x - WW / 2, P.y - WH * 0.45) < 90) { restUsed = true; restOffer = true; addFx(WW / 2, WH * 0.45, 120, "#ffd27a", 0.6, true); pendingOffer++; }
      const alive = enemies.some(e => !e.dead);
      if (!roomOpen && !alive && !floorDone) {
        if (waves.length) spawnWave(waves.shift()!);
        else {
          for (const d of drops) d.t = -1;
          if (room === 10) { floorDone = true; rig?.cheer(); addFx(P.x, P.y - 90, 0, '#ffd27a', 1.6, false, 'Floor cleared'); setTimeout(() => finish(true), 1400); return; }
          roomOpen = true; rig?.cheer(); addFx(P.x, P.y - 90, 0, '#7cf3d4', 1.2, false, 'Room clear');
          // After the warden of room 5 a warp broker appears: a power for part of your health, or walk past.
          if (room === 5 && !o.tutorial) { broker = true; addFx(WW / 2, WH * 0.45 - 90, 0, '#b48cff', 2.4, false, 'A warp broker waits'); }
        }
      }
      root.dataset.room = String(room); root.dataset.open = roomOpen ? '1' : ''; root.dataset.hx = String(Math.round(P.x - DOOR.x));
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
      const crit = rnd() < st.crit(); if (crit) d *= 2; const crit0 = crit;
      e.hp -= d; e.hitFlash = 0.1;
      if (fxs.length < 140) for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, sp = 120 + rnd() * 220; fxs.push({ kind: 'spark', x: e.x, y: e.y - e.d.r * 0.4, r: 3, t: 0, life: 0.3, col: crit0 ? '#fff4c2' : '#ffd27a', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
      if (crit && fxs.length < 120) addFx(e.x, e.y - e.d.r, 0, '#fff', 0.4, false, String(Math.round(d)));
      if (opts.kb) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.x += Math.cos(a) * opts.kb; e.y += Math.sin(a) * opts.kb; }
      if (!opts.noProc) {
        if (v('frost') && rnd() < v('frost')) e.stun = Math.max(e.stun, 1);
        if (v('venom')) { e.poison = Math.max(e.poison, v('venom') * P.atk); e.poisonT = 3; }
        if (v('spark') && rnd() < v('spark')) {
          const seen = new Set([e]); let from: Enemy = e;
          for (let i = 0; i < 3; i++) { const n = nearest(from.x, from.y, 200, seen); if (!n) break; seen.add(n); addFx((from.x + n.x) / 2, (from.y + n.y) / 2, 6, '#3fd6f0', 0.2); hit(n, dmg * 0.6, { noProc: true }); from = n; }
        }
        if (h.cls === 'medic') P.hp = Math.min(P.max, P.hp + 1);
      }
      if (v('exec') && !e.d.elite && e.hp > 0 && e.hp < e.max * v('exec')) e.hp = 0;
      if (e.hp <= 0) kill(e);
    }
    function kill(e: Enemy) {
      e.dead = true; kills++;
      if (!reduced()) stopT = Math.max(stopT, e.d.boss ? 0.12 : e.d.elite ? 0.035 : 0);
      const luck = (1 + v('lucky')) * (1 + PAS.rare);
      drops.push({ x: e.x, y: e.y, k: 'xp', v: e.d.boss ? 25 : e.d.elite ? 4 : 1, t: 0 });
      const oreCh = (e.d.boss ? 1 : e.d.elite ? 0.05 : 0.003) * (1 + v('prosp') + PAS.ore) * (o.tutorial && e.d.boss ? 3 : 1);
      if (!o.practice && ore + drops.filter(d => d.k === 'ore').length < 15 && rnd() < oreCh) drops.push({ x: e.x + 14, y: e.y, k: 'ore', v: 1, t: 0 });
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
      const d = ENEMIES[k];
      if (x === undefined) {
        // The Rift at the top; side cracks from 1:30, a bottom crack from 3:00.
        // Foes come out of the ground just beyond the screen, from every side; now and then a pack from one side.
        const cx = cam.x + W / 2, cy = cam.y + H / 2, rr = Math.hypot(W, H) / 2 + 40 + rnd() * 60;
        for (let tries = 0; tries < 8; tries++) {
          const a = packT > 0 && tries < 3 ? packA + (rnd() - 0.5) * 0.5 : rnd() * Math.PI * 2;
          x = clamp(cx + Math.cos(a) * rr, 30, WW - 30); y = clamp(cy + Math.sin(a) * rr, 30, WH - 30);
          if (!(x > cam.x - 30 && x < cam.x + W + 30 && y > cam.y - 30 && y < cam.y + H + 30)) break;
        }
      }
      const hp = d.hp * Math.pow(1 + vt() / 40, 1.5) * depthHp * (o.tutorial ? 0.5 : 1);
      enemies.push({ k, d, x: x!, y: y!, hp, max: hp, slow: 0, stun: 0, hitCd: 0, t: rnd() * 6, poison: 0, poisonT: 0, fuse: 0 });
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
      P.hp -= d; P.inv = 0.35; hurtT = 0.18; shakeIt(3); rig?.hit();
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
      for (const d of drops) if (d.x > cam.x - 40 && d.x < cam.x + W + 40 && d.y > cam.y - 40 && d.y < cam.y + H + 40) d.t = -1;
    }
    function offer() {
      if (ended) return;
      paused = true;
      const pool = CARDS.filter(c => (lv[c.id] ?? 0) < 5 && !(c.id === 'wind' && lv.wind));
      const chosen: Card[] = [];
      while (chosen.length < 3 && pool.length) chosen.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      const rolled = chosen.map(c => { let x = rnd() * 100, r = 0; for (; r < 3; r++) { if (x < RAR[r].w) break; x -= RAR[r].w; } return { c, r }; });
      jId = -1; jdx = jdy = 0; joy.hidden = true; const openedAt = performance.now();
      over.hidden = false;
      over.innerHTML = `<div class="hr-cards"><h2>${brokerOffer ? 'The warp broker' : restOffer ? 'The forge spirit' : `Level ${level}`}</h2><p>${brokerOffer ? 'A power for 15% of your max health.' : restOffer ? 'Pick a power, or heal.' : 'Pick one. It lasts this run.'}</p><div class="hr-row">${rolled.map(({ c, r }, i) => {
        const now = lv[c.id] ?? 0, add = c.base * RAR[r].m;
        const ix = CARDS.indexOf(c), cell = ix % 16, sheet = o.iconArt ? o.iconArt(ix < 16 ? 1 : 2) : '';
        const icon = sheet ? `<span class="hr-ic" aria-hidden="true" style="background-image:url(${sheet});background-position:${(cell % 4) * 100 / 3}% ${Math.floor(cell / 4) * 100 / 3}%"></span>` : '';
        return `<button class="hr-card r${r}" data-i="${i}" style="--fc:${FAM_COL[c.fam]}">${icon}<small>${c.fam}</small><b>${c.name}</b><span>${c.text(v(c.id) + add)}</span><em>${RAR[r].n}</em><i>${'●'.repeat(now + 1)}${'○'.repeat(4 - now)}</i></button>`;
      }).join('')}</div>${restOffer ? '<button class="btn ghost hr-heal">Heal 40% instead</button>' : ''}${brokerOffer ? '<button class="btn ghost hr-walk">Walk past</button>' : ''}${rerolls > 0 && !brokerOffer ? `<button class="btn ghost sm hr-reroll">Reroll (${rerolls})</button>` : ''}</div>`;
      over.querySelectorAll<HTMLButtonElement>('.hr-card').forEach(b => b.onclick = () => {
        if (performance.now() - openedAt < 300) return;
        const { c, r } = rolled[+b.dataset.i!];
        lv[c.id] = (lv[c.id] ?? 0) + 1; val[c.id] = v(c.id) + c.base * RAR[r].m; picks.push(c.id); sidePowers();
        if (brokerOffer) { maxMul *= 0.85; P.max *= 0.85; P.hp = Math.min(P.hp, P.max); addFx(P.x, P.y - 40, 0, '#b48cff', 1.2, false, '-15% health'); }
        if (c.id === 'hide') { const k = P.hp / P.max; P.max = (100 + 4 * h.power) * h.hpMul * o.hero.startHp * (1 + v('hide')) * maxMul; P.hp = P.max * k; }
        over.hidden = true; over.innerHTML = ''; paused = false; restOffer = false; brokerOffer = false; last = performance.now();
      });
      const close = () => { over.hidden = true; over.innerHTML = ''; paused = false; restOffer = false; brokerOffer = false; last = performance.now(); };
      over.querySelector('.hr-heal')?.addEventListener('click', () => { if (performance.now() - openedAt < 300) return; P.hp = Math.min(P.max, P.hp + P.max * 0.4); addFx(P.x, P.y - 40, 90, '#7ee0a8', 0.6, true); close(); });
      over.querySelector('.hr-walk')?.addEventListener('click', () => { if (performance.now() - openedAt < 300) return; close(); });
      over.querySelector('.hr-reroll')?.addEventListener('click', () => { rerolls--; offer(); });
      requestAnimationFrame(() => over.querySelector<HTMLElement>('.hr-card')?.focus());
    }
    if (h.sp.passive.startsWith('One free card reroll')) rerolls++;

    function togglePause() {
      if (ended || (!over.hidden && !over.querySelector('.hr-pausebox'))) return;
      paused = !paused;
      if (paused) {
        over.hidden = false;
        over.innerHTML = `<div class="hr-pausebox"><h2>Paused</h2><p>${fmt(t)} held. ${kills} enemies down. ${ore} ore picked up.</p>
          <button class="btn primary big" id="hr-resume">Keep holding</button><button class="btn ghost" id="hr-leave">Leave with what you carry</button></div>`;
        over.querySelector('#hr-resume')!.addEventListener('click', () => togglePause());
        over.querySelector('#hr-leave')!.addEventListener('click', () => finish(true));
        requestAnimationFrame(() => over.querySelector<HTMLElement>('#hr-resume')?.focus());
      } else { over.hidden = true; over.innerHTML = ''; last = performance.now(); }
    }
    const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    function finish(left: boolean) {
      if (ended) return; ended = true;
      removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onVis);
      setTimeout(() => rig?.dispose(), 1200);
      setTimeout(() => {
        root.remove(); document.documentElement.classList.remove('in-run');
        resolve({ rooms: room - (floorDone ? 0 : 1), floorCleared: floorDone, seconds: Math.floor(t), kills, ore, bosses, hearts, gkeys, level, picks, left });
      }, left ? 0 : reduced() ? 300 : 900);
      if (!left) { over.hidden = false; over.innerHTML = `<div class="hr-fall"><h2>The Rift pushes you back</h2><p>${fmt(t)} held</p></div>`; }
    }

    // ---------- loop ----------
    let last = performance.now();
    const step = (now: number) => {
      if (!root.isConnected) return;
      let dt = Math.min(0.05, (now - last) / 1000); last = now;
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
      cam.x += (camT(P.x + P.mx * lead, W, WW) - cam.x) * Math.min(1, dt * 6); cam.y += (camT(P.y + P.my * lead, H, WH, delve) - cam.y) * Math.min(1, dt * 6);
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
      const tgt = nearest(P.x, P.y, delve ? 2000 : 560 * st.area());
      if (P.atkT <= 0 && (tgt || h.cls === 'oracle') && !(delve && P.moving)) {
        const extra = st.proj(), hits = P.buffK === 'dmg' && h.sp.v === 2 ? 2 : 1;
        for (let rep = 0; rep < hits; rep++) {
          const a0 = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : 0;
          if (h.cls === 'smith' || h.cls === 'warden') {
            const rr = (h.cls === 'smith' ? 125 : 145) * st.area(), arc = (h.cls === 'smith' ? 1.3 : 1.0) + extra * 0.3;
            for (const e of enemies) {
              if (e.dead) continue; const d2 = dist2(e, P); if (d2 > (rr + e.d.r) ** 2) continue;
              let da = Math.atan2(e.y - P.y, e.x - P.x) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
              if (Math.abs(da) < arc) hit(e, A * (h.cls === 'warden' ? 0.9 : 1.1), { kb: h.cls === 'warden' ? 26 : 8, fromX: P.x, fromY: P.y });
            }
            if (fxs.length < 150) fxs.push({ kind: 'slash', x: P.x, y: P.y - 10, r: rr, a: a0, arc, t: 0, life: 0.24, col: h.cls === 'smith' ? '#ffb35c' : '#e6eefa' }); P.lunge = 0.14;
            P.face = a0; atkFlag = true; P.atkT = h.cls === 'smith' ? 0.85 : 0.95;
          } else if (h.cls !== 'oracle') {
            const n = (h.cls === 'scout' ? 2 : 1) + extra, spread = 0.18;
            for (let i = 0; i < n; i++) {
              const a = a0 + (i - (n - 1) / 2) * spread, sp2 = h.cls === 'hunter' ? 780 : h.cls === 'scout' ? 820 : h.cls === 'medic' ? 520 : 640;
              shots.push({ kind: h.cls === 'hunter' || h.cls === 'scout' ? 'arrow' : h.cls === 'hacker' ? 'zap' : 'bolt', x: P.x + Math.cos(a) * 26, y: P.y - 34 + Math.sin(a) * 26, vx: Math.cos(a) * sp2, vy: Math.sin(a) * sp2, r: h.cls === 'medic' ? 12 : 9, life: 0.9,
                dmg: A * (h.cls === 'hunter' ? 1.1 : h.cls === 'scout' ? 0.5 : h.cls === 'medic' ? 0.8 : 0.9), chain: h.cls === 'hacker' ? 1 + (h.sp.passive.startsWith('+1 chain') ? 1 : 0) : 0,
                splash: h.cls === 'medic' ? 70 : 0, pierce: 0, hit: new Set(), col: { hunter: '#f3e2bf', scout: '#e8eef5', medic: '#7ee0a8', hacker: '#3fd6f0' }[h.cls] ?? '#fff' });
            }
            P.face = a0; P.lunge = 0.1; atkFlag = true; P.atkT = h.cls === 'scout' ? 0.45 : h.cls === 'hunter' ? 0.7 : 0.8;
          }
        }
      }
      // orbiting motes (oracle) and orbit shards
      const motes: { x: number; y: number; dmg: number }[] = [];
      const nm = (h.cls === 'oracle' ? 2 + st.proj() : 0), ns = Math.round(v('shards'));
      for (let i = 0; i < nm; i++) { const a = t * 3 + i * Math.PI * 2 / nm; motes.push({ x: P.x + Math.cos(a) * 95 * st.area(), y: P.y + Math.sin(a) * 95 * st.area(), dmg: A * 0.7 }); }
      for (let i = 0; i < ns; i++) { const a = -t * 2.4 + i * Math.PI * 2 / ns; motes.push({ x: P.x + Math.cos(a) * 140, y: P.y + Math.sin(a) * 140, dmg: P.atk * 0.4 * st.dmg() }); }
      for (const m of motes) for (const e of enemies) if (!e.dead && e.hitCd <= 0 && dist2(e, m) < (e.d.r + 16) ** 2) { e.hitCd = 0.45; hit(e, m.dmg); }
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
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; if (s.life <= 0 || s.x < cam.x - 80 || s.x > cam.x + W + 80 || s.y < cam.y - 80 || s.y > cam.y + H + 80) shots.splice(i, 1); }

      // enemies
      for (const e of enemies) {
        if (e.dead) continue;
        e.t += dt; e.hitCd -= dt; if (e.emerge) e.emerge = Math.max(0, e.emerge - dt); e.hitFlash = Math.max(0, (e.hitFlash ?? 0) - dt);
        if (e.poisonT > 0) { e.poisonT -= dt; e.hp -= e.poison * dt; if (e.hp <= 0) { kill(e); continue; } }
        if (e.stun > 0) { e.stun -= dt; continue; }
        const slowK = e.slow > 0 ? 0.4 : 1; e.slow -= dt;
        const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
        let spd = e.d.spd * slowK * (1 + Math.min(0.6, vt() / 600));
        let ux = dx / d, uy = dy / d;
        if (e.k === 'hound') { const z = Math.sin(e.t * 6) * 0.7; ux += -uy * z; uy += ux * z; if (d < 140) spd *= 1.8; }
        if (e.k === 'sling') { if (d < 260) { ux = -ux; uy = -uy; } else if (d < 320) spd = 0; if (e.t > 2.5) { e.t = 0; const a = Math.atan2(dy, dx); const ss = 230 * (h.sp.passive.startsWith('Enemy shots') ? 0.85 : 1); shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * ss, vy: Math.sin(a) * ss, r: 10, life: 4, foe: true, dmg: e.d.dmg * eDmg, col: '#ff6b5b' }); } }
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
        if (e.k === 'serpent') { if (d < 280) { ux = -ux; uy = -uy; } else if (d < 360) spd = 0; if (e.t > 3) { e.t = 0; const a = Math.atan2(dy, dx); for (const da of [-0.25, 0, 0.25]) shots.push({ x: e.x, y: e.y, vx: Math.cos(a + da) * 210, vy: Math.sin(a + da) * 210, r: 9, life: 4, foe: true, dmg: e.d.dmg * eDmg, col: '#7ef0c8' }); } }
        if (e.k === 'jelly') { if (d < 70 && !e.fuse) e.fuse = 0.9; if (e.fuse) { e.fuse -= dt; spd *= 0.1; if (e.fuse <= 0) { if (d < 100) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 100, '#5fe8ff', 0.45, true); e.dead = true; continue; } } }
        if (e.k === 'wisp') { if (d < 70 && !e.fuse) e.fuse = 0.8; if (e.fuse) { e.fuse -= dt; spd *= 0.2; if (e.fuse <= 0) { if (d < 90) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 90, '#3fd6f0', 0.4, true); e.dead = true; continue; } } }
        if (e.d.boss) {
          // Bosses show their intent for a second (ring), then act: slam, summon or charge.
          e.intentT = (e.intentT ?? 3) - dt;
          if (e.chargeT && e.chargeT > 0) { e.chargeT -= dt; ux = e.vx!; uy = e.vy!; spd = 520; }
          else if (!e.intent && e.intentT <= 0) { e.intent = ['charge', 'slam', 'summon'][Math.floor(rnd() * 3)]; e.intentT = 1; e.vx = ux; e.vy = uy; }
          else if (e.intent && e.intentT <= 0) {
            if (e.intent === 'slam') { if (d < 190) hurt(e.d.dmg * eDmg, e); addFx(e.x, e.y, 190, '#ff6b5b', 0.4, true); if (d < 700) shakeIt(6); }
            if (e.intent === 'summon') for (let i = 0; i < 5; i++) spawn('shard', e.x + (rnd() - 0.5) * 120, e.y + (rnd() - 0.5) * 120);
            if (e.intent === 'charge') e.chargeT = 0.6;
            e.intent = undefined; e.intentT = 3.5;
          }
          if (e.intent) spd = 0;
        }
        e.x += ux * spd * dt; e.y += uy * spd * dt;
        e.x = clamp(e.x, delve ? 56 : 20, delve ? WW - 56 : WW - 20); e.y = clamp(e.y, delve ? ROOM_TOP + 10 : 20, delve ? WH - 50 : WH - 20); if (!e.d.fly) { const ox = e.x, oy = e.y; pushOut(e, e.d.r * 0.7); if (ox !== e.x || oy !== e.y) { e.x += -uy * spd * dt * 0.8; e.y += ux * spd * dt * 0.8; } }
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
        const d = drops[i], dd = Math.sqrt(dist2(d, P));
        if (d.t >= 0) d.t += dt;
        if (dd < mag || d.t < 0) { const k = Math.min(1, dt * 12); d.x += (P.x - d.x) * k; d.y += (P.y - d.y) * k; }
        if (dd < P.r + 10) {
          if (d.k === 'xp') { xp += d.v * st.xp() * (P.buffK === 'pull' ? 1.25 : 1); }
          else if (d.k === 'ore') { ore++; addFx(P.x, P.y - 40, 0, '#ffd27a', 0.8, false, '+1 ore'); }
          else if (d.k === 'heal') P.hp = Math.min(P.max, P.hp + P.max * d.v * (1 + PAS.heal));
          else if (d.k === 'heart') { hearts++; addFx(P.x, P.y - 40, 0, '#ff8fa3', 1.2, false, 'Rift Heart'); }
          else if (d.k === 'key') { gkeys++; addFx(P.x, P.y - 40, 0, '#ffd27a', 1.2, false, 'Guild key'); }
          drops.splice(i, 1);
        }
      }
      if (drops.length > 260) { const i = drops.findIndex(x => x.k === 'xp'); if (i >= 0) drops.splice(i, 1); }
      if (xp >= need && !paused && !pendingOffer) levelUp();
      const damp = Math.pow(0.002, dt);
      for (const f of fxs) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy! * dt; f.vx *= damp; f.vy! *= damp; } }
      for (let i = fxs.length - 1; i >= 0; i--) if (fxs[i].t >= fxs[i].life) fxs.splice(i, 1);
      shake *= Math.pow(0.02, dt); hurtT -= dt;
      // HUD
      hpBar.style.width = `${Math.max(0, P.hp / P.max) * 100}%`; hpTxt.textContent = `${Math.max(0, Math.ceil(P.hp))}`;
      xpBar.style.width = `${Math.min(1, xp / need) * 100}%`;
      tEl.textContent = delve ? `Room ${Math.min(10, room)} of 10` : fmt(t); kEl.textContent = `${kills} kills`; oEl.textContent = `${ore} ore`; lvEl.textContent = `Level ${level}`;
      const k = Math.max(0, P.spT) / st.cd();
      supRing.style.strokeDashoffset = String(113 * k); supBtn.classList.toggle('ready', P.spT <= 0);
      if (t > 6) hint.classList.add('gone');
    }

    function draw() {
      const vis = (x: number, y: number, m = 120) => x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m;
      ctx.save();
      if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
      // ground
      if (groundPat) { ctx.fillStyle = groundPat; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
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
      if (delve) drawRoom();
      if (delve && broker && !brokerUsed) { const bx = WW / 2, by = WH * 0.45, pu = reduced() ? 0.8 : 0.7 + 0.2 * Math.sin(t * 3);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.warp, bx, by, 90, 0.7 * pu); stamp(G.warp, bx, by - 40, 46, 0.9); ctx.restore();
        ctx.fillStyle = '#1c1530'; ctx.beginPath(); ctx.moveTo(bx, by - 90); ctx.quadraticCurveTo(bx + 34, by - 30, bx + 26, by + 10); ctx.lineTo(bx - 26, by + 10); ctx.quadraticCurveTo(bx - 34, by - 30, bx, by - 90); ctx.fill();
        ctx.strokeStyle = '#b48cff'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#e6d6ff'; ctx.fillRect(bx - 12, by - 56, 6, 4); ctx.fillRect(bx + 6, by - 56, 6, 4); }
      else {
        if (cam.x < 80) edge(0, cam.y, 80, H, 80, cam.y); if (cam.y < 80) edge(cam.x, 0, W, 80, cam.x, 80);
        if (cam.x + W > WW - 80) edge(WW - 80, cam.y, 80, H, WW - 80, cam.y); if (cam.y + H > WH - 80) edge(cam.x, WH - 80, W, 80, cam.x, WH - 80);
      }
      // ground effects: fire trail, power zones
      for (const z of zones) {
        if (!vis(z.x, z.y)) continue;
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
      // loot: glowing gems that bob
      for (const d of drops) {
        if (!vis(d.x, d.y)) continue;
        const col = d.k === 'xp' ? '#3fe6d0' : d.k === 'ore' ? '#ffb347' : d.k === 'heal' ? '#7ee0a8' : d.k === 'heart' ? '#ff6b8a' : '#ffd27a';
        const r = d.k === 'xp' ? (d.v > 3 ? 12 : 8) : 13, by = reduced() ? 0 : Math.sin(t * 5 + d.x) * 3;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(d.k === 'xp' ? G.teal : d.k === 'ore' ? G.fire : d.k === 'heal' ? G.green : d.k === 'heart' ? G.pink : G.gold, d.x, d.y + by, r * 2.6, 0.55); ctx.restore();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(d.x, d.y + by - r); ctx.lineTo(d.x + r * 0.8, d.y + by); ctx.lineTo(d.x, d.y + by + r); ctx.lineTo(d.x - r * 0.8, d.y + by); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke();
      }
      // everything that stands on the ground, drawn back to front
      const list: [number, () => void][] = [];
      for (const q of props) if (vis(q.x, q.y, 280)) list.push([q.y, () => {
        const im = pImg[q.art]; if (!im.complete || !im.naturalWidth) return;
        const w = q.r * 2.6, hh = w * im.naturalHeight / im.naturalWidth;
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 4, q.r * 1.05, q.r * 0.38, 0, 0, 7); ctx.fill();
        ctx.drawImage(im, q.x - w / 2, q.y + q.r * 0.35 - hh, w, hh);
      }]);
      for (const e of enemies) if (vis(e.x, e.y, e.intent ? 280 : 130)) list.push([e.y, () => drawFoe(e)]);
      list.push([P.y, drawHero]);
      list.sort((a, b) => a[0] - b[0]);
      for (const [, f] of list) f();
      // allies
      for (const al of allies) { const ax = P.x + Math.cos(al.a) * 70, ay = P.y + Math.sin(al.a) * 70; ctx.fillStyle = al.kind === 'bee' ? '#ffd36b' : al.kind === 'drone' ? '#cfd8e6' : '#9aa7b8'; ctx.beginPath(); ctx.arc(ax, ay, al.kind === 'bee' ? 7 : 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke(); }
      for (const m of ((P as unknown as { motes?: { x: number; y: number }[] }).motes ?? [])) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.violet, m.x, m.y, 24, 0.8); ctx.fillStyle = '#e3d8ff'; ctx.beginPath(); ctx.arc(m.x, m.y, 8, 0, 7); ctx.fill(); ctx.restore();
      }
      // shots
      for (const s of shots) {
        if (!vis(s.x, s.y, 60)) continue;
        const a = Math.atan2(s.vy, s.vx);
        if (s.foe) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(s.col === '#7ef0c8' ? G.teal : G.red, s.x, s.y, s.r * 2.6, 0.8); ctx.restore();
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(t * 6); ctx.fillStyle = s.col; ctx.beginPath();
          for (let i = 0; i < 12; i++) { const rr = i % 2 ? s.r * 0.75 : s.r * 1.35, aa = i * Math.PI / 6; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#2a0d12'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.4, 0, 7); ctx.fill(); ctx.restore(); continue;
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
        const k = f.t / f.life;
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
      // screen space: arrows to big foes off screen, a red edge when hurt
      for (const e of enemies) {
        if (!e.d.boss && !(e.d.elite && e.k === 'brute') || vis(e.x, e.y, -20)) continue;
        const cx = cam.x + W / 2, cy = cam.y + H / 2, a = Math.atan2(e.y - cy, e.x - cx);
        const ex = clamp(W / 2 + Math.cos(a) * W, 30, W - 30), ey = clamp(H / 2 + Math.sin(a) * H, 150, H - 30);
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = e.d.boss ? '#ff6b5b' : '#ffb35c'; ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (hurtT > 0) { ctx.fillStyle = `rgba(220,30,40,${Math.min(0.35, hurtT * 2)})`; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H); }
      if (P.hp < P.max * 0.3) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(200,20,30,${0.35 + (reduced() ? 0 : 0.1 * Math.sin(t * 6))})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      if (surgeT > 0) { ctx.fillStyle = `rgba(255,107,91,${Math.min(0.25, surgeT / 8)})`; ctx.fillRect(0, 0, W, 8); }
      if (fade > 0) { ctx.fillStyle = `rgba(11,13,20,${Math.min(1, (0.4 - Math.abs(fade - 0.2)) / 0.2)})`; ctx.fillRect(0, 0, W, H); }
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
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, ax + 30, CAP + 64, 34, 0.35 + (reduced() ? 0 : 0.1 * Math.sin(t * 1.7 + ax))); ctx.restore();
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
      if (roomOpen) {
        const pulse = reduced() ? 0.8 : 0.65 + 0.25 * Math.sin(t * 4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, DOOR.x, 80, 120, 0.6 * pulse); stamp(G.teal, DOOR.x, 60, 70, 0.9); ctx.restore();
        ctx.fillStyle = '#7cf3d4'; ctx.beginPath(); const ay = FB + 40 + (reduced() ? 0 : Math.sin(t * 5) * 6); ctx.moveTo(DOOR.x, ay - 22); ctx.lineTo(DOOR.x + 18, ay); ctx.lineTo(DOOR.x - 18, ay); ctx.closePath(); ctx.fill();
      } else { ctx.strokeStyle = '#8a7440'; ctx.lineWidth = 6; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(gx + i * DOOR.w / 5, 14); ctx.lineTo(gx + i * DOOR.w / 5, FB); ctx.stroke(); } }
    }
    function drawFoe(e: Enemy) {
      const im = eImg[e.d.art], s = e.d.r * 3.1, fly = e.d.fly;
      const hover = fly ? 26 + (reduced() ? 0 : Math.sin(e.t * 5 + e.max) * 6) : 0;
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.d.r * 0.8, e.d.r * (fly ? 0.7 : 1), e.d.r * 0.32, 0, 0, 7); ctx.fill();
      if (e.intent) { ctx.strokeStyle = e.intent === 'slam' ? '#ff6b5b' : '#ffd27a'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.beginPath();
        if (e.intent === 'charge' && e.vx !== undefined) { ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + e.vx * 240, e.y + e.vy! * 240); } else ctx.arc(e.x, e.y, e.intent === 'slam' ? (e.d.boss ? 190 : 140) : e.d.r + 16, 0, 7);
        ctx.stroke(); ctx.setLineDash([]); }
      if (e.fuse && (e.k === 'wisp' || e.k === 'jelly')) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 90 * Math.max(0, 1 - e.fuse / 0.8), 0, 7); ctx.stroke(); }
      if (im.complete && im.naturalWidth) {
        // v12 gait: the step follows the distance walked, not the clock, so a foe that stops stands still,
        // and it faces the way it moves (turning smoothly), not always the hero.
        const g = e as Enemy & { gx?: number; gy?: number; gp?: number; gs?: number; fx?: number };
        const moved = g.gx === undefined ? 0 : Math.hypot(e.x - g.gx, e.y - g.gy!), dirx = g.gx === undefined ? 0 : e.x - g.gx;
        g.gx = e.x; g.gy = e.y; g.gp = (g.gp ?? e.max) + moved * (fly ? 0.05 : 0.11); g.gs = (g.gs ?? 0) * 0.85 + Math.min(1, moved / 3) * 0.15;
        g.fx = (g.fx ?? (P.x < e.x ? -1 : 1)); if (Math.abs(dirx) > 0.4) g.fx += (Math.sign(dirx) - g.fx) * 0.25; else if (!moved) g.fx += ((P.x < e.x ? -1 : 1) - g.fx) * 0.05;
        const flip = g.fx >= 0 ? Math.max(0.15, g.fx) : Math.min(-0.15, g.fx), ar = im.naturalHeight / im.naturalWidth;
        const still = reduced() || e.stun > 0, step = still ? 0 : Math.sin(g.gp) * g.gs, breathe = still ? 0 : Math.sin(e.t * 2.4 + e.max) * (1 - g.gs);
        const hop = fly ? 0 : Math.abs(step) * 7;
        // Warp underglow: every foe carries the enemy violet, breathing slowly; elites glow wider.
        if (!e.dead) { ctx.globalCompositeOperation = 'lighter'; stamp(G.warp, e.x, e.y + e.d.r * 0.5 - hover * 0.3, e.d.r * (e.d.elite ? 1.5 : 1.15), 0.32 + (still ? 0 : Math.sin(e.t * 2.2 + e.max) * 0.1)); ctx.globalCompositeOperation = 'source-over'; }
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
        ctx.drawImage(im, -s / 2, -s * ar / 2 - e.d.r * 0.3, s, s * ar);
        const fl = e.dead ? 0.9 : Math.min(1, (e.hitFlash ?? 0) / 0.1) * 0.75;
        if (fl > 0) { const sc = silOf(e.d.art); if (sc) { ctx.globalAlpha = fl; ctx.drawImage(sc, -s / 2, -s * ar / 2 - e.d.r * 0.3, s, s * ar); } }
        ctx.restore();
      } else { ctx.fillStyle = '#2f8f86'; ctx.beginPath(); ctx.arc(e.x, e.y, e.d.r, 0, 7); ctx.fill(); }
      if (e.d.elite && e.hp < e.max && !e.dead) { ctx.fillStyle = '#1b2330'; ctx.fillRect(e.x - e.d.r, e.y - hover - e.d.r * 1.6, e.d.r * 2, 6); ctx.fillStyle = e.d.boss ? '#ff6b5b' : '#f3e2bf'; ctx.fillRect(e.x - e.d.r, e.y - hover - e.d.r * 1.6, e.d.r * 2 * Math.max(0, e.hp / e.max), 6); }
      if (e.stun > 0) { ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y - hover - e.d.r * 1.3, 8, 0, 7); ctx.stroke(); }
    }
    function drawHero() {
      // A painted figure brought to life: a running bounce with lean and squash, breathing when still, a lunge on each attack.
      const still = reduced();
      const run = P.moving && !still, ph = P.ph;
      const bob = run ? Math.abs(Math.sin(ph)) * 11 : still ? 0 : Math.sin(t * 2.6) * 1.5;
      const lean = run ? Math.sin(ph) * 0.07 + (P.flip * 0.1) : 0;
      const sq = run ? 1 - Math.abs(Math.cos(ph)) * 0.07 : 1 + (still ? 0 : Math.sin(t * 2.6) * 0.012);
      const lx = P.lunge > 0 ? Math.cos(P.face) * 10 * (P.lunge / 0.14) : 0, ly = P.lunge > 0 ? Math.sin(P.face) * 6 * (P.lunge / 0.14) : 0;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(P.x, P.y + 26, 30 - bob * 0.8, 10 - bob * 0.25, 0, 0, 7); ctx.fill();
      if (P.shieldT > 0 || P.shieldHits > 0 || (P.buffK === 'guard' && P.buffT > 0)) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y - 30, 56, 0, 7); ctx.stroke(); }
      if (rig) {
        // Sized so the hero stands about as tall as a common foe, as in the genre.
        const S2 = 172, yaw = P.moving ? Math.atan2(P.mx, P.my) : Math.atan2(Math.cos(P.face), Math.sin(P.face));
        rig.step(frameDt, P.moving, yaw, atkFlag, P.pace); atkFlag = false;
        if (P.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
        ctx.drawImage(rig.canvas, P.x + lx - S2 / 2, P.y + 30 + ly - S2 * 0.86, S2, S2); ctx.globalAlpha = 1;
      } else if (heroImg.complete && heroImg.naturalWidth) {
        const hh = 118, ww = hh * heroImg.naturalWidth / heroImg.naturalHeight;
        const face = P.moving ? P.flip : (Math.cos(P.face) < 0 ? -1 : 1);
        ctx.save(); ctx.translate(P.x + lx, P.y + 28 - bob + ly); ctx.rotate(lean); ctx.scale(face / sq, sq);
        if (P.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
        ctx.drawImage(heroImg, -ww / 2, -hh, ww, hh); ctx.restore();
      } else { ctx.fillStyle = '#f26a1b'; ctx.beginPath(); ctx.arc(P.x, P.y, P.r, 0, 7); ctx.fill(); }
    }
    (P as unknown as { motes: unknown[] }).motes = [];
    if (delve) enterRoom();
    requestAnimationFrame(step);
    requestAnimationFrame(() => supBtn.focus({ preventScroll: true }));
  });
}
