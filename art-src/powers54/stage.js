// The living powers in a real hall, to look at. `npx vite --port 4286`, then /art-src/powers54/stage.html?debug3d&powers=ring,frost:3&cls=hunter
// &foes=8 how many (they are tough and stand near), &floor=3 the hall, &room=2, &flat=1 without WebGL, &duel, &trial, &endless=11, &perk=nova:1.2,orb:1 what a weapon adds. In the page: window.show(seconds) steps the fight and stops it.
import { runRift } from '../../src/rift.ts';
import { needPower } from '../../src/rooms.ts';
import { POWERS } from '../../src/data.ts';
import { ART } from '../../src/cards.ts';
import { hallAt } from '../../src/halls.ts';
import { heroUrl } from '../../src/herourl.ts';
const q = new URLSearchParams(location.search), cls = q.get('cls') ?? 'hunter', floor = +(q.get('floor') ?? 1), hid = { smith: 'bor', hacker: 'lira', hunter: 'wren', oracle: 'vira', warden: 'tor', medic: 'olena', scout: 'mia' }[cls];
if (q.has('flat')) HTMLCanvasElement.prototype.getContext = (g => function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); })(HTMLCanvasElement.prototype.getContext);
runRift({ hero: { hid, name: 'Wren', cls, art: ART(`h-${hid}`), tier: 1, power: needPower(floor), hpMul: 1, spdMul: 1, sp: POWERS[hid], startHp: 1, atkMul: 1, crit: 0, aspd: 1, mspd: 1, arts: [], perk: q.get('perk') ? { text: '', cards: Object.fromEntries(q.get('perk').split(',').map(x => x.split(':')).map(([a, n]) => [a, +n])) } : undefined }, depth: floor, endless: +(q.get('endless') ?? 0) || undefined, trial: q.has('trial') || undefined,
  duel: q.has('duel') ? { name: 'Tor', hid: 'tor', cls: 'warden', art: ART('h-tor'), tier: 1, hp: 900, atk: 8, spd: 220, sp: POWERS.tor, model: heroUrl({ cls: 'warden', hid: 'tor' }) } : undefined, practice: true, tutorial: false, heartsLeft: 0, keysLeft: 0,
  enemyArt: i => i < 30 ? ART(`enemy-${i}-sm`) : `/img/v38/foe-${i}.webp`, groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), heroModel: q.has('flat') ? undefined : heroUrl({ cls, hid }), hall: hallAt(floor) });
const R = () => globalThis.__run;
/** a ring of foes round the hero that lasts, the hero in the middle of the hall */
window.lay = (n = 8, hp = 60, ry = 175, still = true) => { const r = R(); r.props.length = 0; r.r3()?.setRoom(r.props, { chest: false, heroCap: 50, enter: false }); r.shots.length = 0; r.P.x = 380; r.P.y = 640; r.P.hp = r.P.max; r.tick(1 / 60); while (r.enemies.length > n) r.enemies.pop(); let i = 0; const base = r.enemies[0]; while (r.enemies.length < n && base) r.enemies.push({ ...base, w54: undefined, numFx: undefined });
  for (const e of r.enemies) { const a = i / r.enemies.length * 6.283 + 0.4, d = ry * (0.62 + 0.5 * ((i * 5) % 4) / 3); e.x = 380 + Math.cos(a) * d; e.y = 640 + Math.sin(a) * d; e.emerge = 0; e.hold = still ? 99 : 0; e.hp = e.max = e.max * hp; i++; } };
window.show = (s, dt = 1 / 60) => { const r = R(); r.freeze = true; for (let i = 0; i < s / dt; i++) { r.P.hp = Math.max(r.P.hp, 1); r.tick(dt); } };
const t = setInterval(() => { if (R()) { clearInterval(t); R().freeze = true; window.ready = true; } }, 100);
