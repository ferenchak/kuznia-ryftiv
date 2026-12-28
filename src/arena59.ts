// v59: the fight of five against five, on the whole screen (the rules are clash5.ts, the way in is arena55.ts). Design plan.
// The same sand as the arena screen. Your five stand on the left, theirs on the right, the front pair nearest the middle, so who is
// struck next is plain to see. Under the sand your five again as large buttons: a face, health, and a power that fills. A full one is lit
// gold and says its name; that one lit button is all there is to look for. Palette: your side #3fe6ff, theirs #ff4f7d, a full power #ffd36b.
// Motion: whoever strikes steps in, whoever is struck flashes; the ground shakes for powers only. With reduced motion only numbers change.
import { muteBtn } from './soundset';
import { G, type CHero } from './ctx';
import { POWERS, shortName, type HeroClass } from './data';
import { TRADE_NAME } from './powers5';
import { roleMark, roleOf } from './roles60';
import { begin, byHand, release, step, type Entry, type Ev, type Unit } from './clash5';
import type { Squad } from './duels';
import { castHTML } from './cast';
import { faceImg } from './avatars';
import { esc } from './grid';
import { play } from './music';
import { air } from './air';
import { armourOf, powerCue, swingOf } from './fightsound';
import { fx99, lookOf5, LAND, warm99 } from './fx99';
import { loadFight, sfx } from './sound';
import './arena59.css';

/** The name of the power someone uses here: their own, or the plain one of a recruit's trade. What it does: powers5.ts. */
export const name5 = (e: { cls: HeroClass; hid?: string }) => (e.hid && POWERS[e.hid]?.name) || TRADE_NAME[e.cls];
const FAR = new Set<HeroClass>(['hunter', 'oracle', 'hacker', 'medic']), STEP = 0.1;
/** v60: a clan's boss stands alone on the right, and big. */
export interface BossFoe { name: string; pic: string; power: number; max: number; left: number; limit: number }
const BOSS_SPOT = [24, 88, 2.2];
/** Where the five places are on the sand, in percent, for the left side: x, y of the feet, and size. */
/** v81 (owner: they stood too close): a wide square; nobody's picture covers a neighbour, and the two front lines keep a strip of open ground between them. */
/** v88: the rows start a little higher on the sand, so everyone could grow. */
const SPOT = [[35, 57, .92], [32, 86, 1], [13, 43, .84], [10, 70, .93], [13, 97.5, 1.04]];

/** v96: what each of the player's five did in the fight, by their place. */
export interface Deed { dealt: number; took: number; /** v99: health they kept in the squad, healed or held off */ saved: number; /** the second they fell; 0 when they stand */ fell: number }
/** v61: a fight of a shared cup, shown again as the server counted it: nobody touches it. */
export interface Replay { rnd: () => number; /** who stands on the left */ name: string; won: boolean }
export function battle5(us: Entry[], them: Squad | BossFoe, o: { giveUp: string; replay?: Replay; /** called the moment the fight is decided, before the picture of it; dealt: all the damage done to the other side */ over(won: boolean, left: boolean, dealt: number): void }): Promise<{ won: boolean; seconds: number; left: boolean; deeds: Deed[] }> {
  const boss = 'pic' in them ? them : null, spot = (u: Unit) => u.boss ? BOSS_SPOT : SPOT[u.at];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, S = G.S, foes: Entry[] = 'pic' in them ? [{ cls: 'smith', name: them.name, power: them.power, guard: 0, boss: { max: them.max, left: them.left } }] : them.list.map(q => ({ cls: q.def.cls, hid: q.hid, name: q.def.name, power: q.power, guard: q.guard, mark: q.mark }));
  const R = o.replay, mine = us.map(e => R ? undefined : S.heroes.find(h => h.hid === e.hid && h.name === e.name && G.heroPower(h) === e.power)), f = begin(us, foes, R?.rnd ?? Math.random, !!R || !!S.flags.auto5, boss?.limit);
  let fast = !!S.flags.fast5, paused = false, over = false;
  const fig = (u: Unit, i: number) => { const [x, y, k] = spot(u), h = u.side ? { cls: u.cls, hid: u.hid } : mine[u.at] ?? u;
    return `<div class="b5-u ${u.side ? 'foe' : 'me'}${u.boss ? ' big' : u.hid ? '' : ' rec64'}" data-u="${i}" style="--x:${u.side ? 100 - x : x}%;--y:${y}%;--k:${k};z-index:${Math.round(y)}">${`<i class="b5-sh">${u.boss && boss ? `<img src="/img/v57/guard-${boss.pic}.webp?v=4" alt="">` : castHTML({ cls: h.cls, hid: h.hid } as CHero, 'small')}</i>`}<div class="b5-fig">${u.boss && boss ? `<img class="b5-cut boss" src="/img/v57/guard-${boss.pic}.webp?v=4" alt="">` : castHTML(h as CHero, 'small', 'b5-cut')}</div><div class="b5-hp">${u.boss ? '' : roleMark(u.cls)}<i><u></u></i>${u.boss ? '' : '<i class="pw"><u></u></i>'}</div><svg class="b5-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg></div>`; };
  const m = G.modal(`<div class="b5"><div class="b5-pic" aria-hidden="true"><picture><source media="(min-aspect-ratio: 1/1)" srcset="/img/v59/field-wide.webp"><img src="/img/v59/field.webp" alt="" decoding="async"></picture></div>
    <header><div class="b5-side me"><b>${R ? esc(R.name) : 'Your squad'}</b><i><u></u></i></div><span class="b5-time" role="timer" aria-label="Seconds left">${f.limit}</span><div class="b5-side foe"><b>${them.name}</b><i><u></u></i></div></header>
    <div class="b5-field" aria-hidden="true">${f.units.map(fig).join('')}<div class="b5-fx"></div><div class="b5-nums"></div></div>
    <footer><p class="b5-say" aria-live="polite">${R ? 'This fight is over. You are watching it again.' : 'Tap a fighter when their power is full.'}</p>
      <div class="b5-team">${us.map((e, i) => `<button data-p="${i}"${e.hid ? '' : ' class="rec64"'} disabled aria-label="${esc(shortName(e.name))}, ${roleOf(e.cls).name.toLowerCase()}, ${name5(e)}"><i>${faceImg((mine[i] ?? e) as CHero)}</i><span class="b5-h"><u></u></span><span class="b5-c"><u></u></span><b>${esc(shortName(e.name))}</b>${roleMark(e.cls)}</button>`).join('')}</div>
      <div class="b5-foot"><button class="btn ghost sm" data-auto aria-pressed="${f.auto}" ${R ? 'hidden style="display:none"' : ''}>Auto</button><button class="btn ghost sm" data-fast aria-pressed="${fast}">Faster</button>${muteBtn()}<button class="btn ghost sm" data-out>${R ? 'Stop watching' : 'Give up'}</button></div></footer>
    <div class="b5-ask" hidden role="alertdialog" aria-label="Give up the fight?"><div><h2>Give up the fight?</h2><p>${o.giveUp}</p><button class="btn primary big" data-on>Fight on</button><button class="btn" data-quit>Give up</button></div></div></div>`);
  m.classList.add('b5-m'); m.dataset.hold = '1';
  const $ = <T extends HTMLElement>(q: string) => m.querySelector<T>(q)!, root = $('.b5'), nums = $('.b5-nums'), say = $('.b5-say'), figs = [...m.querySelectorAll<HTMLElement>('.b5-u')], team = [...m.querySelectorAll<HTMLButtonElement>('.b5-team button')];
  const sums = [...m.querySelectorAll<HTMLElement>('.b5-side u')], full = [0, 1].map(s => f.units.filter(u => u.side === s).reduce((a, u) => a + u.max, 0));
  const move = (e: HTMLElement, name: string, ms: number) => { if (still) return; e.classList.remove(name); void e.offsetWidth; e.classList.add(name); setTimeout(() => e.classList.remove(name), ms); };
  /** One number over a fighter, the last one, on top of the health bar and never on a face (v89); blows close together add up in it. */
  const last1 = new Map<Unit, { s: HTMLElement; n: number; cls: string; at: number }>();
  const float = (u: Unit, txt: string, cls: string, n = 0) => { const now = performance.now(), was = last1.get(u), same = was?.s.isConnected && n && was.n && was.cls === cls && now - was.at < 260 ? was : undefined;
    if (same) { same.n += n; same.s.textContent = same.n.toLocaleString('en'); return; }
    was?.s.remove(); const [x, y, k] = spot(u), s = document.createElement('span'); s.className = cls; s.textContent = txt;
    s.style.cssText = `left:calc(${u.side ? 100 - x : x}%);top:calc(${y}% - var(--f5) * ${k} - 15px)`; nums.appendChild(s); last1.set(u, { s, n, cls, at: now }); setTimeout(() => s.remove(), cls === 'big' ? 750 : 550); };
  /** A shot flies from one to the other; a blow is a step towards them. */
  const reach = (a: Unit, b: Unit, big: boolean) => { const e = figs[f.units.indexOf(a)]; move(e, FAR.has(a.cls) ? 'shoot' : 'lunge', 360); if (still || !FAR.has(a.cls)) return;
    const [ax, ay] = spot(a), [bx, by] = spot(b), w = nums.clientWidth, h = nums.clientHeight, X = (u: Unit, x: number) => (u.side ? 100 - x : x) / 100 * w, x0 = X(a, ax), y0 = (ay - 11) / 100 * h, dx = X(b, bx) - x0, dy = (by - 11) / 100 * h - y0, s = document.createElement('i');
    s.className = `b5-shot ${a.cls}${big ? ' big' : ''}`; s.style.cssText = `left:${x0}px;top:${y0}px;rotate:${Math.atan2(dy, dx)}rad`; root.querySelector('.b5-field')!.appendChild(s); s.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], { duration: 170, easing: 'ease-in' }).finished.catch(() => {}).then(() => s.remove()); };
  let rang = 0, landed = 0, quit = false; const ring = (c: Parameters<typeof sfx>[0], pan: number, k = 1) => { const n = performance.now(); if (n - rang < 70) return; rang = n; sfx(c, { pan, k }); };
  const deeds: Deed[] = us.map(() => ({ dealt: 0, took: 0, saved: 0, fell: 0 }));
  /** v99: the power itself, drawn over the sand (fx99.ts). Its blows land a moment after the call, and so do their numbers. */
  const FX = fx99($('.b5-fx'), still), foot = (i: number) => { const u = f.units[i], [x, y] = spot(u), h = figs[i].querySelector<HTMLElement>('.b5-fig')!.offsetHeight; return { x: (u.side ? 100 - x : x) / 100 * nums.clientWidth, y: y / 100 * nums.clientHeight, h, side: u.side }; }; warm99(f.units.map(u => u.boss ? { cls: u.cls, hid: 'svit' } : u));
  let powerBy = -1;
  const count = (l: Ev[]) => { for (const e of l) { const me = 'to' in e && typeof e.to === 'number' ? deeds[e.to] : undefined;
    if (e.k === 'hit') { if (deeds[e.from]) deeds[e.from].dealt += e.n; if (me) me.took += e.n; } else if (e.k === 'down' && me) me.fell = f.t; } };
  /** The bar of whoever a power strikes waits for the blow. */
  const late = (i: number) => { if (still) return; const e = figs[i]; e.classList.add('late'); setTimeout(() => e.classList.remove('late'), 560); };
  const show = (l: Ev[]) => { count(l); powerBy = -1; for (const e of l) {
    if (e.k === 'hit') { const a = f.units[e.from], b = f.units[e.to], pan = b.side ? 0.4 : -0.4, cast = !!e.big && powerBy === e.from; if (!cast) reach(a, b, !!e.big); else late(e.to); if (!cast) ring(e.big ? 'crit' : swingOf(a.cls), -pan, e.big ? 1 : 0.6); setTimeout(() => { if (paused || quit) { /* the ring has gone quiet */ } else if (cast) sfx('crit', { pan }); else if (performance.now() - landed > 110) { landed = performance.now(); sfx(armourOf(b.boss ? 'boss' : b.cls), { pan, k: 0.7 }); } move(figs[e.to], 'hurt', 260); float(b, e.n.toLocaleString('en'), e.big ? 'big' : b.side ? 'dmg' : 'took', e.n); }, cast ? (still ? 90 : LAND * 1000) : still || !FAR.has(a.cls) ? 90 : 170); }
    else if (e.k === 'dodge') float(f.units[e.to], 'Missed', 'miss'); else if (e.k === 'heal') float(f.units[e.to], `+${e.n.toLocaleString('en')}`, 'heal');
    else if (e.k === 'down') { figs[e.to].classList.add('down'); sfx('fallen', { pan: f.units[e.to].side ? 0.4 : -0.4, k: 0.6, rate: 1.15 }); }
    else { const u = f.units[e.from], me = foot(e.from), to = e.to.map(t => t === e.from ? me : foot(t)); powerBy = e.from; sfx(powerCue(lookOf5(u.cls, u.boss ? 'svit' : u.hid)), { pan: u.side ? 0.35 : -0.35, k: u.side ? 0.7 : 0.9, rate: u.side ? 0.92 : 1 }); /* v104: the power is heard as it is called, its blow as it lands; a rival's is a shade lower and further off */ move(figs[e.from], 'cast', 620); FX.cast(u.cls, u.boss ? 'svit' : u.hid, me, to.filter(p => p.side !== u.side), to.filter(p => p.side === u.side)); move(root, 'dusk', 700); if (!still) setTimeout(() => move(root, 'quake', 300), LAND * 1000); say.innerHTML = `<b class="${u.side ? 'foe' : 'me'}">${esc(shortName(u.name))}: ${name5(u)}</b>`; }
  } };
  const draw = () => {
    f.units.forEach((u, i) => { figs[i].style.setProperty('--hp', String(u.hp / u.max)); figs[i].style.setProperty('--c', String(u.charge)); figs[i].classList.toggle('wall', u.wall > f.t); figs[i].classList.toggle('jam', u.jam > f.t); figs[i].classList.toggle('full', u.charge >= 1 && u.hp > 0); });
    team.forEach((b, i) => { const u = f.units[i], ready = !R && u.hp > 0 && u.charge >= 1 && u.jam <= f.t && !over && !paused; b.style.setProperty('--hp', String(u.hp / u.max)); b.style.setProperty('--c', String(u.hp > 0 ? u.charge : 0)); b.classList.toggle('ready', ready); b.classList.toggle('out', u.hp <= 0); if (b.disabled === ready) b.disabled = !ready; });
    sums.forEach((e, s) => { e.style.transform = `scaleX(${f.units.filter(u => u.side === s).reduce((a, u) => a + u.hp, 0) / full[s]})`; });
    const t = String(Math.max(0, Math.ceil(f.limit - f.t))), c = $('.b5-time'); if (c.textContent !== t) c.textContent = t;
    deeds.forEach((d, i) => { d.saved = Math.round(f.units[i].saved); });
  };
  return new Promise(done => {
    let raf = 0, last = 0, acc = 0;
    const end = (won: boolean, left = false) => { if (over) return; over = true; quit = left; removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', seen); o.over(won, left, f.units.reduce((a, u) => a + (u.side ? (u.boss?.left ?? u.max) - u.hp : 0), 0)); draw(); root.classList.add('done', won ? 'won' : 'lost'); if (!R) sfx(won ? 'win' : 'fallen'); if (!left) say.textContent = R ? `${R.won ? R.name : them.name} won this fight.` : boss ? won ? `${boss.name} falls.` : f.units.some(u => !u.side && u.hp > 0) ? 'Time. You draw back in good order.' : 'Your squad is carried out.' : won ? 'The ring is yours.' : 'The ring is theirs.';
      setTimeout(() => { cancelAnimationFrame(raf); G.closeModal(m); dispatchEvent(new Event('rf-place')); done({ won, seconds: Math.round(f.t), left, deeds }); }, left ? 0 : still ? 700 : 1300); };
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(0.25, (now - (last || now)) / 1000); last = now; if (!paused) FX.tick(dt); if (paused || over) return; acc += dt * (fast ? 2 : 1);
      while (acc >= STEP) { acc -= STEP; show(step(f, STEP)); if (f.won >= 0) break; } draw(); if (f.won >= 0) end(f.won === 0); };
    const fire = (i: number) => { if (R || over || paused) return; const out: Ev[] = []; if (release(f, i, out)) { byHand(f); show(out); draw(); if (f.won >= 0) end(f.won === 0); } };
    const ask = (on: boolean) => { if (R) return end(R.won, true); paused = on; $('.b5-ask').hidden = !on; draw(); $(on ? '[data-on]' : '[data-out]').focus({ preventScroll: true }); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); ask(!paused); } else if (/^[1-5]$/.test(e.key)) fire(+e.key - 1); };
    const seen = () => { if (document.hidden && !over && !R) ask(true); };
    addEventListener('keydown', key, true); document.addEventListener('visibilitychange', seen);
    team.forEach((b, i) => b.onclick = () => fire(i));
    const flip = (q: string, get: () => boolean, set: (v: boolean) => void) => { const b = $<HTMLButtonElement>(q); b.onclick = () => { set(!get()); b.setAttribute('aria-pressed', String(get())); sfx('tap'); G.save(); }; };
    flip('[data-auto]', () => f.auto, v => { f.auto = v; S.flags.auto5 = v; }); flip('[data-fast]', () => fast, v => { fast = v; S.flags.fast5 = v; });
    $('[data-out]').onclick = () => ask(true); $('[data-on]').onclick = () => ask(false); $('[data-quit]').onclick = () => end(false, true);
    loadFight(); play('duel'); air('arena'); sfx('alert'); draw(); raf = requestAnimationFrame(tick);
  });
}
