// v59: the fight of five against five, on the whole screen (the rules are clash5.ts, the way in is arena55.ts). Design plan.
// The same sand as the arena screen. Your five stand on the left, theirs on the right, the front pair nearest the middle, so who is
// struck next is plain to see. Under the sand your five again as large buttons: a face, health, and a power that fills. A full one is lit
// gold and says its name; that one lit button is all there is to look for. Palette: your side #3fe6ff, theirs #ff4f7d, a full power #ffd36b.
// Motion: whoever strikes steps in, whoever is struck flashes; the ground shakes for powers only. With reduced motion only numbers change.
import { G, type CHero } from './ctx';
import { shortName, type HeroClass } from './data';
import { begin, release, step, type Entry, type Ev, type Unit } from './clash5';
import type { Squad } from './duels';
import { castHTML } from './cast';
import { faceImg } from './avatars';
import { esc } from './grid';
import { play } from './music';
import { air } from './air';
import { swingOf } from './fightsound';
import { loadFight, sfx } from './sound';
import './arena59.css';

/** What a full power does here, by trade. The names are those of the fight with a rift's guardian. */
export const POWER5: Record<HeroClass, { name: string; text: string }> = {
  smith: { name: 'Sunder', text: 'One heavy blow on the foe in front, who then takes a quarter more damage for six seconds.' },
  hacker: { name: 'Jam', text: 'Strikes the foe whose power is nearest to full, empties it and holds them for four seconds.' },
  hunter: { name: 'Pierce', text: 'One shot at the weakest foe, wherever they stand.' },
  oracle: { name: 'Foresee', text: 'The next blow on everyone in the squad misses.' },
  warden: { name: 'Bulwark', text: 'The whole squad takes half damage for four seconds.' },
  medic: { name: 'Mend', text: 'Heals everyone who still stands by an eighth.' },
  scout: { name: 'Ambush', text: 'Slips past the front and strikes the most dangerous foe behind it.' },
};
const FAR = new Set<HeroClass>(['hunter', 'oracle', 'hacker', 'medic']), STEP = 0.1;
/** v60: a clan's boss stands alone on the right, and big. */
export interface BossFoe { name: string; pic: string; power: number; max: number; left: number; limit: number }
const BOSS_SPOT = [24, 88, 1.75];
/** Where the five places are on the sand, in percent, for the left side: x, y of the feet, and size. */
const SPOT = [[37, 59, .9], [34, 86, 1], [16, 46, .82], [13, 71, .92], [16, 99, 1.02]];

/** v61: a fight of a shared cup, shown again as the server counted it: nobody touches it. */
export interface Replay { rnd: () => number; /** who stands on the left */ name: string; won: boolean }
export function battle5(us: Entry[], them: Squad | BossFoe, o: { giveUp: string; replay?: Replay; /** called the moment the fight is decided, before the picture of it; dealt: all the damage done to the other side */ over(won: boolean, left: boolean, dealt: number): void }): Promise<{ won: boolean; seconds: number; left: boolean }> {
  const boss = 'pic' in them ? them : null, spot = (u: Unit) => u.boss ? BOSS_SPOT : SPOT[u.at];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, S = G.S, foes: Entry[] = 'pic' in them ? [{ cls: 'smith', name: them.name, power: them.power, guard: 0, boss: { max: them.max, left: them.left } }] : them.list.map(q => ({ cls: q.def.cls, hid: q.hid, name: q.def.name, power: q.power, guard: q.guard }));
  const R = o.replay, mine = us.map(e => R ? undefined : S.heroes.find(h => h.hid === e.hid && h.name === e.name && G.heroPower(h) === e.power)), f = begin(us, foes, R?.rnd ?? Math.random, !!R || !!S.flags.auto5, boss?.limit);
  let fast = !!S.flags.fast5, paused = false, over = false;
  const fig = (u: Unit, i: number) => { const [x, y, k] = spot(u), h = u.side ? { cls: u.cls, hid: u.hid } : mine[u.at] ?? u;
    return `<div class="b5-u ${u.side ? 'foe' : 'me'}" data-u="${i}" style="--x:${u.side ? 100 - x : x}%;--y:${y}%;--k:${k};z-index:${Math.round(y)}"><div class="b5-fig">${u.boss && boss ? `<img class="b5-cut boss" src="/img/v57/guard-${boss.pic}.webp?v=1" alt="">` : castHTML(h as CHero, 'small', 'b5-cut')}</div><div class="b5-hp"><i></i></div><svg class="b5-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg></div>`; };
  const m = G.modal(`<div class="b5"><div class="b5-pic" aria-hidden="true"><picture><source media="(min-aspect-ratio: 1/1)" srcset="/img/v59/field-wide.webp"><img src="/img/v59/field.webp" alt="" decoding="async"></picture></div>
    <header><div class="b5-side me"><b>${R ? esc(R.name) : 'Your squad'}</b><i><u></u></i></div><span class="b5-time" role="timer" aria-label="Seconds left">${f.limit}</span><div class="b5-side foe"><b>${them.name}</b><i><u></u></i></div></header>
    <div class="b5-field" aria-hidden="true">${f.units.map(fig).join('')}<div class="b5-nums"></div></div>
    <footer><p class="b5-say" aria-live="polite">${R ? 'This fight is over. You are watching it again.' : 'Tap a Marshal when their power is full.'}</p>
      <div class="b5-team">${us.map((e, i) => `<button data-p="${i}" disabled aria-label="${esc(shortName(e.name))}, ${POWER5[e.cls].name}"><i>${faceImg((mine[i] ?? e) as CHero)}</i><span class="b5-h"><u></u></span><span class="b5-c"><u></u></span><b>${esc(shortName(e.name))}</b></button>`).join('')}</div>
      <div class="b5-foot"><button class="btn ghost sm" data-auto aria-pressed="${f.auto}" ${R ? 'hidden style="display:none"' : ''}>Auto</button><button class="btn ghost sm" data-fast aria-pressed="${fast}">Faster</button><button class="btn ghost sm" data-out>${R ? 'Stop watching' : 'Give up'}</button></div></footer>
    <div class="b5-ask" hidden role="alertdialog" aria-label="Give up the fight?"><div><h2>Give up the fight?</h2><p>${o.giveUp}</p><button class="btn primary big" data-on>Fight on</button><button class="btn" data-quit>Give up</button></div></div></div>`);
  m.classList.add('b5-m'); m.dataset.hold = '1';
  const $ = <T extends HTMLElement>(q: string) => m.querySelector<T>(q)!, root = $('.b5'), nums = $('.b5-nums'), say = $('.b5-say'), figs = [...m.querySelectorAll<HTMLElement>('.b5-u')], team = [...m.querySelectorAll<HTMLButtonElement>('.b5-team button')];
  const sums = [...m.querySelectorAll<HTMLElement>('.b5-side u')], full = [0, 1].map(s => f.units.filter(u => u.side === s).reduce((a, u) => a + u.max, 0));
  const move = (e: HTMLElement, name: string, ms: number) => { if (still) return; e.classList.remove(name); void e.offsetWidth; e.classList.add(name); setTimeout(() => e.classList.remove(name), ms); };
  /** Numbers over a fighter: never more than two, side by side and one higher than the other; blows close together add up in one. */
  const over2 = new Map<Unit, { s: HTMLElement; n: number; cls: string; at: number; slot: number }[]>();
  const float = (u: Unit, txt: string, cls: string, n = 0) => { const now = performance.now(), l = (over2.get(u) ?? []).filter(q => q.s.isConnected), same = l.find(q => n && q.n && q.cls === cls && now - q.at < 260);
    if (same) { same.n += n; same.s.textContent = same.n.toLocaleString('en'); return; }
    if (l.length > 1) l.shift()!.s.remove(); const slot = l[0]?.slot === 0 ? 1 : 0, [x, y] = spot(u), s = document.createElement('span'); s.className = cls; s.textContent = txt;
    s.style.cssText = `left:calc(${u.side ? 100 - x : x}% + ${slot ? 18 : -18}px);top:calc(${y - 17}% - ${slot * 24}px)`; nums.appendChild(s); l.push({ s, n, cls, at: now, slot }); over2.set(u, l); setTimeout(() => s.remove(), 1000); };
  /** A shot flies from one to the other; a blow is a step towards them. */
  const reach = (a: Unit, b: Unit, big: boolean) => { const e = figs[f.units.indexOf(a)]; move(e, FAR.has(a.cls) ? 'shoot' : 'lunge', 360); if (still || !FAR.has(a.cls)) return;
    const [ax, ay] = spot(a), [bx, by] = spot(b), w = nums.clientWidth, h = nums.clientHeight, X = (u: Unit, x: number) => (u.side ? 100 - x : x) / 100 * w, x0 = X(a, ax), y0 = (ay - 11) / 100 * h, dx = X(b, bx) - x0, dy = (by - 11) / 100 * h - y0, s = document.createElement('i');
    s.className = `b5-shot ${a.cls}${big ? ' big' : ''}`; s.style.cssText = `left:${x0}px;top:${y0}px;rotate:${Math.atan2(dy, dx)}rad`; root.querySelector('.b5-field')!.appendChild(s); s.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], { duration: 170, easing: 'ease-in' }).finished.catch(() => {}).then(() => s.remove()); };
  let rang = 0; const ring = (c: Parameters<typeof sfx>[0], pan: number, k = 1) => { const n = performance.now(); if (n - rang < 70) return; rang = n; sfx(c, { pan, k }); };
  const show = (l: Ev[]) => { for (const e of l) {
    if (e.k === 'hit') { const a = f.units[e.from], b = f.units[e.to], pan = b.side ? 0.4 : -0.4; reach(a, b, !!e.big); ring(e.big ? 'crit' : swingOf(a.cls), pan, e.big ? 1 : 0.5); setTimeout(() => { move(figs[e.to], 'hurt', 260); float(b, e.n.toLocaleString('en'), e.big ? 'big' : b.side ? 'dmg' : 'took', e.n); }, still || !FAR.has(a.cls) ? 90 : 170); }
    else if (e.k === 'dodge') float(f.units[e.to], 'Missed', 'miss'); else if (e.k === 'heal') float(f.units[e.to], `+${e.n.toLocaleString('en')}`, 'heal');
    else if (e.k === 'down') { figs[e.to].classList.add('down'); sfx('fallen', { pan: f.units[e.to].side ? 0.4 : -0.4, k: 0.6, rate: 1.15 }); }
    else { const u = f.units[e.from], p = POWER5[u.cls]; move(figs[e.from], 'cast', 620); for (const t of e.to) move(figs[t], f.units[t].side === u.side ? 'bless' : 'curse', 620); if (!still) move(root, 'quake', 300); say.innerHTML = `<b class="${u.side ? 'foe' : 'me'}">${esc(shortName(u.name))}: ${p.name}</b>`; }
  } };
  const draw = () => {
    f.units.forEach((u, i) => { figs[i].style.setProperty('--hp', String(u.hp / u.max)); figs[i].classList.toggle('wall', u.wall > f.t); figs[i].classList.toggle('jam', u.jam > f.t); figs[i].classList.toggle('full', u.charge >= 1 && u.hp > 0); });
    team.forEach((b, i) => { const u = f.units[i], ready = !R && u.hp > 0 && u.charge >= 1 && u.jam <= f.t && !over && !paused; b.style.setProperty('--hp', String(u.hp / u.max)); b.style.setProperty('--c', String(u.hp > 0 ? u.charge : 0)); b.classList.toggle('ready', ready); b.classList.toggle('out', u.hp <= 0); if (b.disabled === ready) b.disabled = !ready; });
    sums.forEach((e, s) => { e.style.transform = `scaleX(${f.units.filter(u => u.side === s).reduce((a, u) => a + u.hp, 0) / full[s]})`; });
    const t = String(Math.max(0, Math.ceil(f.limit - f.t))), c = $('.b5-time'); if (c.textContent !== t) c.textContent = t;
  };
  return new Promise(done => {
    let raf = 0, last = 0, acc = 0;
    const end = (won: boolean, left = false) => { if (over) return; over = true; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', seen); o.over(won, left, f.units.reduce((a, u) => a + (u.side ? (u.boss?.left ?? u.max) - u.hp : 0), 0)); draw(); root.classList.add('done', won ? 'won' : 'lost'); if (!R) sfx(won ? 'win' : 'fallen'); if (!left) say.textContent = R ? `${R.won ? R.name : them.name} won this fight.` : boss ? won ? `${boss.name} falls.` : f.units.some(u => !u.side && u.hp > 0) ? 'Time. You draw back in good order.' : 'Your squad is carried out.' : won ? 'The ring is yours.' : 'The ring is theirs.';
      setTimeout(() => { G.closeModal(m); play('raids'); done({ won, seconds: Math.round(f.t), left }); }, left ? 0 : still ? 700 : 1300); };
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.25, (now - (last || now)) / 1000); last = now; if (paused || over) return; acc += dt * (fast ? 2 : 1);
      while (acc >= STEP) { acc -= STEP; show(step(f, STEP)); if (f.won >= 0) break; } draw(); if (f.won >= 0) end(f.won === 0); };
    const fire = (i: number) => { if (R || over || paused) return; const out: Ev[] = []; if (release(f, i, out)) { show(out); draw(); if (f.won >= 0) end(f.won === 0); } };
    const ask = (on: boolean) => { if (R) return end(R.won, true); paused = on; $('.b5-ask').hidden = !on; draw(); $(on ? '[data-on]' : '[data-out]').focus({ preventScroll: true }); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ask(!paused); } else if (/^[1-5]$/.test(e.key)) fire(+e.key - 1); };
    const seen = () => { if (document.hidden && !over && !R) ask(true); };
    addEventListener('keydown', key, true); document.addEventListener('visibilitychange', seen);
    team.forEach((b, i) => b.onclick = () => fire(i));
    const flip = (q: string, get: () => boolean, set: (v: boolean) => void) => { const b = $<HTMLButtonElement>(q); b.onclick = () => { set(!get()); b.setAttribute('aria-pressed', String(get())); sfx('tap'); G.save(); }; };
    flip('[data-auto]', () => f.auto, v => { f.auto = v; S.flags.auto5 = v; }); flip('[data-fast]', () => fast, v => { fast = v; S.flags.fast5 = v; });
    $('[data-out]').onclick = () => ask(true); $('[data-on]').onclick = () => ask(false); $('[data-quit]').onclick = () => end(false, true);
    loadFight(); play('guardian'); air('cave'); sfx('alert'); draw(); raf = requestAnimationFrame(tick);
  });
}
