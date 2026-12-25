// Clash: the fight with a rift's guardian when a party of three or five comes home from a raid.
// Rules, kept small on purpose:
//  - Each round the guardian shows its intent first (strike, guard, charge, heavy blow, drain).
//  - You pick one of your heroes. All of them always hit (the squad's attack), and the picked hero adds
//    their class skill on top. A hero who just acted rests for one round, so you rotate.
//  - Read the intent and answer it: guard before a heavy blow, jam a charge, pierce through a guard, heal when low.
// v57: the fight fills the screen. The guardian stands before the rift's gate in the photographed hall, says above its head what it
// will do, and the hero whose skill answers it best is lit. The rules above did not change.
import './clash57.css';
import { CLASSES, type HeroClass } from './data';
import { faceImg } from './avatars';
import { roomPicture } from './rooms47';
import { play } from './music';
import { air } from './air';
import { swingOf } from './fightsound';
import { loadFight, sfx } from './sound';

export interface Fighter { cls: HeroClass; hid?: string; name: string; power: number; rarity: number }
type Kind = 'beast' | 'golem' | 'wraith';
type Intent = 'strike' | 'guard' | 'charge' | 'heavy' | 'drain';

export const GUARDIANS: Record<string, { name: string; kind: Kind }> = {
  rust: { name: 'RX-3, the Scrap Hound', kind: 'beast' },
  prism: { name: 'Kharzul, the Prism Golem', kind: 'golem' },
  bell: { name: 'Ulmoor, the Drowned Toll', kind: 'wraith' },
  hollow: { name: 'JL-7, the Clockwork Jailer', kind: 'golem' },
  spire: { name: 'Ossuin, the Bone Choir', kind: 'wraith' },
  crack: { name: 'Azh-Nar, the First Wound', kind: 'beast' },
};

const PATTERN: Record<Kind, Intent[]> = {
  beast: ['strike', 'strike', 'charge', 'heavy'],
  golem: ['guard', 'strike', 'charge', 'heavy'],
  wraith: ['strike', 'drain', 'strike', 'charge', 'heavy'],
};

const INTENT_TEXT: Record<Intent, string> = { strike: 'Will strike', guard: 'Raises its guard', charge: 'Gathers strength', heavy: 'Heavy blow', drain: 'Will drain you' };
/** Which trade answers which move best, first the best, and what to say about it. */
const ANSWER: Record<Intent, { by: HeroClass[]; hint: string }> = {
  strike: { by: ['smith', 'hunter', 'scout'], hint: 'A plain strike, so hit hard.' },
  guard: { by: ['hunter', 'hacker', 'smith'], hint: 'Your hits do less while its guard is up.' },
  charge: { by: ['hacker', 'scout'], hint: 'A heavy blow comes next.' },
  heavy: { by: ['oracle', 'warden', 'hacker', 'medic'], hint: 'This will hurt.' },
  drain: { by: ['hacker', 'oracle', 'warden'], hint: 'It heals by what it takes.' },
};

export const SKILLS: Record<HeroClass, { name: string; text: string }> = {
  smith: { name: 'Sunder', text: 'Cracks its armour for the rest of the fight' },
  hacker: { name: 'Jam', text: 'Cancels its move' },
  hunter: { name: 'Pierce', text: 'Goes through a guard, double damage' },
  oracle: { name: 'Foresee', text: 'Dodges and hits back as hard' },
  warden: { name: 'Bulwark', text: 'Blocks most of it, throws some back' },
  medic: { name: 'Mend', text: 'Heals a quarter, softens the next hit' },
  scout: { name: 'Ambush', text: 'Triple damage while it gathers strength' },
};

export interface ClashResult { win: boolean; rounds: number; retreat?: boolean }

export interface ClashDeps {
  modal: (html: string) => HTMLElement;
  closeModal: (m: HTMLElement) => void;
  sfx: (n: 'tap' | 'hit' | 'hitGood' | 'bad' | 'good' | 'epic' | 'alert') => void;
  buzz: (p: number | number[]) => void;
  track: (e: string, p?: Record<string, string | number | boolean>) => void;
  rnd: () => number;
  /** The moment the fight is decided, before the last screen: the caller saves it, so a reload there loses nothing. */
  settled: (r: ClashResult) => void;
}
const HEAVY = 3;

export function clash(rift: { id: string; name: string; minPower: number }, squad: Fighter[], d: ClashDeps): Promise<ClashResult> {
  const g = GUARDIANS[rift.id] ?? { name: 'Rift Guardian', kind: 'beast' as Kind }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const power = squad.reduce((a, h) => a + h.power, 0);
  const st = {
    hp: 30 + power * 1.2, max: 30 + power * 1.2,
    ehp: 120 + rift.minPower * 3, emax: 120 + rift.minPower * 3,
    atk: 6 + power * 0.3, edmg: 12 + rift.minPower * 0.22, rage: 1, halve: false,
    sunder: 0, step: Math.floor(d.rnd() * 2), rest: -1, round: 1, over: false,
  };
  const intent = (): Intent => PATTERN[g.kind][st.step % PATTERN[g.kind].length];
  const enraged = () => st.ehp < st.emax * 0.4;

  const m = d.modal(`<div class="f57 g-${rift.id}"><div class="rm47-scene"><div class="rm47-pic">${roomPicture('rift')}
      <div class="f57-foe"><img src="/img/v57/guard-${rift.id}.webp?v=1" alt="" draggable="false"></div></div><span class="f57-dusk" aria-hidden="true"></span></div>
    <span class="f57-hurt" aria-hidden="true"></span><div class="f57-nums" aria-hidden="true"></div>
    <header><h2>${g.name}</h2><div class="f57-bar foe"><i></i><span></span></div><p class="f57-say" aria-live="polite"></p></header>
    <footer><p class="f57-log" aria-live="polite"></p>
      <div class="f57-team n${squad.length}">${squad.map((h, i) => `<button data-i="${i}" style="--cc:${CLASSES[h.cls].color}"><i>${faceImg(h)}</i><b>${SKILLS[h.cls].name}</b><small>${h.name}</small></button>`).join('')}</div>
      <div class="f57-bar us"><i></i><span></span></div><button class="f57-out" data-out>Retreat with a third of the haul</button></footer></div>`);
  m.classList.add('f57-m');
  const $ = <T extends HTMLElement>(q: string) => m.querySelector<T>(q)!, root = $('.f57'), foe = $('.f57-foe'), nums = $('.f57-nums'), log = $('.f57-log'), team = [...m.querySelectorAll<HTMLButtonElement>('.f57-team button')];
  const float = (txt: string, cls: string, at: 'foe' | 'us') => { const s = document.createElement('span'); s.className = `${cls} at-${at}`; s.textContent = txt; s.style.setProperty('--dx', `${Math.round((Math.random() - .5) * 60)}px`); nums.appendChild(s); setTimeout(() => s.remove(), 1200); };
  /** One named motion on one thing; a new one replaces the last. */
  const move = (e: HTMLElement, name: string, ms: number) => { if (still) return; e.classList.remove(name); void e.offsetWidth; e.classList.add(name); setTimeout(() => e.classList.remove(name), ms); };
  const bar = (q: string, v: number, of: number) => { if (!m.querySelector(q)) return; $(`${q} i`).style.transform = `scaleX(${Math.max(0, v / of)})`; $(`${q} span`).textContent = `${Math.max(0, Math.ceil(v)).toLocaleString('en')} / ${Math.ceil(of).toLocaleString('en')}`; };
  const best = () => { const by = ANSWER[intent()].by; for (const c of by) { const i = squad.findIndex((h, k) => h.cls === c && k !== st.rest); if (i >= 0) return i; } return -1; };
  const draw = () => {
    const it = intent(); if (!st.over) st.rage = enraged() ? 1.3 : 1; // locked for the round, so the shown damage is what lands
    const dmg = Math.round(st.edmg * (it === 'heavy' ? HEAVY : it === 'strike' || it === 'drain' ? 1 : 0) * st.rage * (st.halve ? 0.5 : 1)), b = st.over ? -1 : best();
    root.dataset.it = it; root.classList.toggle('rage', st.rage > 1);
    $('.f57-say').innerHTML = `<b>${INTENT_TEXT[it]}</b>${dmg ? `<em>${dmg.toLocaleString('en')}</em>` : ''}`;
    bar('.f57-bar.foe', st.ehp, st.emax); bar('.f57-bar.us', st.hp, st.max);
    team.forEach((e, i) => { const rest = i === st.rest; e.disabled = rest || st.over; e.classList.toggle('best', i === b); e.toggleAttribute('data-focus', i === b); e.querySelector('small')!.textContent = rest ? 'Rests' : squad[i].name; e.setAttribute('aria-label', `${squad[i].name}, ${SKILLS[squad[i].cls].name}. ${SKILLS[squad[i].cls].text}${rest ? '. Rests this round' : i === b ? '. A good answer now' : ''}`); });
    if (!st.over && (!document.activeElement || document.activeElement === document.body || (document.activeElement as HTMLButtonElement).disabled)) (team[b] ?? team.find(e => !e.disabled))?.focus({ preventScroll: true });
  };
  const hint = () => { const b = best(); log.textContent = b >= 0 ? `${ANSWER[intent()].hint} ${SKILLS[squad[b].cls].name}: ${SKILLS[squad[b].cls].text.replace(/^./, c => c.toLowerCase())}.` : ANSWER[intent()].hint; };

  return new Promise(resolve => {
    let finished = false;
    const finish = (res: ClashResult) => {
      if (finished) return; finished = true; st.over = true; d.settled(res); draw();
      d.track('combat_finished', { rift: rift.id, win: res.win, rounds: res.rounds, retreat: !!res.retreat });
      play('raids'); sfx(res.win ? 'win' : 'fallen'); if (res.win) sfx('dieBig'); d.buzz(res.win ? [30, 40, 90] : [80]); root.classList.add('done', res.win ? 'won' : 'lost');
      setTimeout(() => {
        $('footer').innerHTML = `<h3>${res.win ? `${g.name} falls` : res.retreat ? 'You lead them home' : 'They are beaten back'}</h3><p class="f57-log">${res.win ? 'The whole haul is yours, and its hoard with it.' : 'You keep a third of the haul. More power or a better answer to its blows will win next time.'}</p><button class="btn primary big" data-done>See the haul</button>`;
        const b = $<HTMLButtonElement>('[data-done]'); b.focus({ preventScroll: true }); b.onclick = () => { play('raids'); d.closeModal(m); resolve(res); };
      }, res.win && !still ? 900 : 200);
    };
    const out = $<HTMLButtonElement>('[data-out]');
    const turn = (i: number) => {
      if (st.over || team[i].disabled) return;
      out.disabled = true; // no way out while a blow lands
      const h = squad[i], it = intent();
      const v = 0.88 + d.rnd() * 0.24;
      let mult = 1, inc = 1, reflect = 0, heal = 0, cancel = false, counter = false;
      switch (h.cls) {
        case 'smith': mult = 1.1; st.sunder = Math.min(0.5, st.sunder + 0.25); break;
        case 'hacker': mult = 0.6; cancel = true; break;
        case 'hunter': mult = it === 'guard' ? 2 : 1.2; break;
        case 'oracle': mult = 0.7; inc = 0; counter = true; break;
        case 'warden': mult = 0.5; inc = 0.25; reflect = 0.5; break;
        case 'medic': mult = 0.5; heal = st.max / 4; break;
        case 'scout': mult = it === 'charge' ? 3 : 1; break;
      }
      if (st.halve) inc *= 0.5;
      st.halve = h.cls === 'medic';
      const guarded = it === 'guard' && h.cls !== 'hunter' && !cancel;
      const dealt = Math.round(st.atk * (1 + mult) / 2 * 1.4 * v * (1 + st.sunder) * (guarded ? 0.4 : 1)), strong = mult >= 1.4;
      st.ehp -= dealt; team.forEach(b => { b.disabled = true; b.classList.remove('best'); }); move(team[i], 'act', 420);
      d.track('combat_turn', { rift: rift.id, skill: SKILLS[h.cls].name, intent: it });
      root.style.setProperty('--hc', CLASSES[h.cls].color); sfx(swingOf(h.cls)); setTimeout(() => sfx(strong ? 'crit' : 'hitStone', { pan: 0.2 }), 160); d.buzz(20);
      setTimeout(() => { move(foe, 'hit', 420); float(dealt.toLocaleString('en'), strong ? 'crit' : 'dmg', 'foe'); bar('.f57-bar.foe', st.ehp, st.emax); }, still ? 0 : 180);
      let say = `${SKILLS[h.cls].name}: ${dealt} damage${guarded ? ', softened by its guard' : ''}.`;
      if (heal) { st.hp = Math.min(st.max, st.hp + heal); setTimeout(() => { float(`+${Math.round(heal)}`, 'heal', 'us'); bar('.f57-bar.us', st.hp, st.max); }, 240); }
      if (st.ehp <= 0) { st.over = true; log.textContent = say; setTimeout(() => finish({ win: true, rounds: st.round }), 520); return; }
      // The guardian's answer.
      setTimeout(() => {
        if (st.over) return;
        const rage = st.rage; let taken = 0;
        if (cancel) { say += ' Its move is jammed.'; float('Jammed', 'block', 'foe'); }
        else if (it === 'strike' || it === 'heavy' || it === 'drain') {
          const full = st.edmg * (it === 'heavy' ? HEAVY : 1) * rage * (0.9 + d.rnd() * 0.2);
          taken = Math.round(full * inc); move(foe, it === 'heavy' ? 'slam' : 'lunge', 520);
          let back = counter ? Math.round(full) : 0; if (reflect) back += Math.round(st.edmg * (it === 'heavy' ? HEAVY : 1) * rage * 0.75 * reflect);
          if (back) { st.ehp -= back; say += ` ${back} thrown back.`; setTimeout(() => { float(back.toLocaleString('en'), 'crit', 'foe'); bar('.f57-bar.foe', st.ehp, st.emax); }, 420); }
          if (it === 'drain') st.ehp = Math.min(st.emax, st.ehp + taken);
          st.hp -= taken; say += taken ? ` It hits you for ${taken}.` : ' It misses you.';
          setTimeout(() => { float(taken ? `-${taken.toLocaleString('en')}` : 'Dodged', taken ? 'hurt' : 'block', 'us'); bar('.f57-bar.us', st.hp, st.max); if (taken) { move(root, it === 'heavy' ? 'quake' : 'jolt', 420); d.sfx('hit'); d.buzz(it === 'heavy' ? [50, 30, 50] : 30); } }, still ? 0 : 230);
        }
        log.textContent = say;
        setTimeout(() => {
          st.step = cancel && it === 'charge' ? st.step + 2 : st.step + 1; st.rest = squad.length > 1 ? i : -1; st.round++;
          if (st.ehp <= 0) { finish({ win: true, rounds: st.round - 1 }); return; }
          if (st.hp <= 0) { finish({ win: false, rounds: st.round - 1 }); return; }
          out.disabled = false; draw(); hint();
        }, still ? 200 : 620);
      }, still ? 200 : 620);
    };
    team.forEach((b, i) => b.onclick = () => turn(i));
    out.onclick = () => finish({ win: false, rounds: st.round, retreat: true });
    d.track('combat_started', { rift: rift.id, power }); loadFight(); d.sfx('alert'); play('guardian'); air('cave'); draw(); hint();
  });
}
