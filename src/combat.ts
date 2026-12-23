// Clash: the fight with a rift's guardian near the end of every raid.
// Rules, kept small on purpose:
//  - Each round the guardian shows its intent first (strike, guard, charge, heavy blow, drain).
//  - You pick one of your three heroes. All three always hit (the squad's attack), and the picked hero adds
//    their class skill on top. A hero who just acted rests for one round, so you rotate.
//  - Read the intent and answer it: guard before a heavy blow, jam a charge, pierce through a guard, heal when low.
import { CLASSES, COMMON_HERO, type HeroClass } from './data';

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

const INTENT_TEXT: Record<Intent, string> = {
  strike: 'Will strike',
  guard: 'Raises its guard: your hits do less',
  charge: 'Gathering strength: a heavy blow comes next',
  heavy: 'Heavy blow this round',
  drain: 'Will drain you and heal itself',
};

export const SKILLS: Record<HeroClass, { name: string; text: string }> = {
  smith: { name: 'Sunder', text: 'Hit and crack its armour: it takes more damage for the rest of the fight' },
  hacker: { name: 'Jam', text: 'Cancel what it is about to do this round' },
  hunter: { name: 'Pierce', text: 'Goes through its guard for double damage' },
  oracle: { name: 'Foresee', text: 'Sidestep its attack this round and hit back as hard' },
  warden: { name: 'Bulwark', text: 'Block most of the hit and throw part of it back' },
  medic: { name: 'Mend', text: 'Heal a quarter and soften its next hit' },
  scout: { name: 'Ambush', text: 'Triple damage while it is charging' },
};

export interface ClashResult { win: boolean; rounds: number; retreat?: boolean }

export interface ClashDeps {
  modal: (html: string) => HTMLElement;
  closeModal: (m: HTMLElement) => void;
  img: (name: string, cls?: string, alt?: string) => string;
  sfx: (n: 'tap' | 'hit' | 'hitGood' | 'bad' | 'good' | 'epic' | 'alert') => void;
  buzz: (p: number | number[]) => void;
  track: (e: string, p?: Record<string, string | number | boolean>) => void;
  rnd: () => number;
}

export function clash(rift: { id: string; name: string; minPower: number }, squad: Fighter[], d: ClashDeps): Promise<ClashResult> {
  const g = GUARDIANS[rift.id] ?? { name: 'Rift Guardian', kind: 'beast' as Kind };
  const power = squad.reduce((a, h) => a + h.power, 0);
  const st = {
    hp: 30 + power * 1.2, max: 30 + power * 1.2,
    ehp: 120 + rift.minPower * 3, emax: 120 + rift.minPower * 3,
    atk: 6 + power * 0.3, edmg: 12 + rift.minPower * 0.22, rage: 1, halve: false,
    sunder: 0, step: Math.floor(d.rnd() * 2), rest: -1, round: 1, over: false,
  };
  const intent = (): Intent => PATTERN[g.kind][st.step % PATTERN[g.kind].length];
  const enraged = () => st.ehp < st.emax * 0.4;

  const m = d.modal(`<div class="panel clash">
    <div class="arena" id="arena">${d.img(g.kind === 'beast' ? 'enc-beast' : 'enc-cavein', 'arena-fallback')}<div class="floats"></div></div>
    <div class="clash-body">
      <div class="foe"><div><small class="kicker">Guardian of the ${rift.name.replace(/^the\s+/i, '')}</small><h2>${g.name}</h2></div>
        <div class="intent" id="intent" aria-live="polite"></div></div>
      <div class="hpbar foe-bar"><i id="ehp"></i><span id="ehpt"></span></div>
      <div class="skills" id="skills">${squad.map((h, i) => `<button class="skill" data-i="${i}" style="--cc:${CLASSES[h.cls].color}">
        ${d.img(`h-${h.hid ?? COMMON_HERO[h.cls]}-sm`, 'skill-art', h.name)}<span><b>${SKILLS[h.cls].name}</b><small>${h.name}</small><em>${SKILLS[h.cls].text}</em></span></button>`).join('')}</div>
      <div class="hpbar squad-bar"><i id="hp"></i><span id="hpt"></span></div>
      <div class="clash-foot"><p class="clash-log" id="clog" aria-live="polite">Round 1. Read its intent, then pick who acts.</p><button class="btn ghost sm" id="retreat">Retreat</button></div>
    </div></div>`);

  const $ = <T extends HTMLElement>(id: string) => m.querySelector<T>('#' + id)!;
  const floats = m.querySelector<HTMLElement>('.floats')!;
  let arena: { hit(who: 'foe' | number, kind: 'hit' | 'heal' | 'block'): void; act(who: 'foe' | number): void; dispose(): void } | null = null;
  import('./arena').then(a => { if (!st.over) arena = a.mountArena($('arena'), squad.map(h => h.cls), g.kind); }).catch(() => { /* 2D fallback stays */ });

  const float = (txt: string, cls: string, x: number) => {
    const s = document.createElement('span'); s.className = `fnum ${cls}`; s.textContent = txt; s.style.left = `${x}%`;
    floats.appendChild(s); setTimeout(() => s.remove(), 1100);
  };

  const HEAVY = 3;
  const draw = () => {
    const it = intent();
    if (!st.over) st.rage = enraged() ? 1.3 : 1; // locked for the round, so the shown damage is what lands
    const dmg = Math.round(st.edmg * (it === 'heavy' ? HEAVY : it === 'strike' || it === 'drain' ? 1 : 0) * st.rage * (st.halve ? 0.5 : 1));
    $('intent').className = `intent i-${it}`;
    $('intent').innerHTML = `<b>${INTENT_TEXT[it]}</b>${dmg ? `<span>${dmg} damage</span>` : ''}${st.rage > 1 ? '<span class="rage">Enraged</span>' : ''}${st.halve && dmg ? '<span>Softened by Mend</span>' : ''}`;
    $('ehp').style.width = `${Math.max(0, st.ehp / st.emax) * 100}%`; $('ehpt').textContent = `${Math.max(0, Math.ceil(st.ehp))} / ${Math.round(st.emax)}`;
    $('hp').style.width = `${Math.max(0, st.hp / st.max) * 100}%`; $('hpt').textContent = `Squad ${Math.max(0, Math.ceil(st.hp))} / ${Math.round(st.max)}`;
    m.querySelectorAll<HTMLButtonElement>('.skill').forEach(b => {
      const resting = +b.dataset.i! === st.rest;
      b.disabled = resting || st.over; b.classList.toggle('resting', resting);
      b.title = resting ? 'Resting this round' : '';
    });
    if (!st.over && (!document.activeElement || document.activeElement === document.body || (document.activeElement as HTMLButtonElement).disabled))
      m.querySelector<HTMLButtonElement>('.skill:not(:disabled)')?.focus();
  };

  return new Promise(resolve => {
    let finished = false;
    const finish = (res: ClashResult) => {
      if (finished) return; finished = true;
      st.over = true; draw();
      d.track('combat_finished', { rift: rift.id, win: res.win, rounds: res.rounds, retreat: !!res.retreat });
      d.sfx(res.win ? 'epic' : 'bad'); d.buzz(res.win ? [30, 40, 90] : [80]);
      const body = m.querySelector('.clash-foot')!;
      body.innerHTML = `<p class="clash-log"><b>${res.win ? `${g.name} falls.` : res.retreat ? 'You pull the squad back.' : 'The squad is beaten back.'}</b> ${res.win ? 'Its hoard is yours: rare ore and gold.' : 'You keep what you carry, but lose part of the haul.'}</p>
        <button class="btn primary" id="cdone">Continue the raid</button>`;
      const btn = body.querySelector<HTMLButtonElement>('#cdone')!; btn.focus();
      btn.onclick = () => { arena?.dispose(); d.closeModal(m); resolve(res); };
    };

    const turn = (i: number) => {
      if (st.over) return;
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
      const dealt = Math.round(st.atk * (1 + mult) / 2 * 1.4 * v * (1 + st.sunder) * (guarded ? 0.4 : 1));
      st.ehp -= dealt;
      d.track('combat_turn', { rift: rift.id, skill: SKILLS[h.cls].name, intent: it });
      arena?.act(i); d.sfx(mult >= 1.4 ? 'hitGood' : 'hit'); d.buzz(20);
      setTimeout(() => { arena?.hit('foe', 'hit'); float(`-${dealt}`, mult >= 2 ? 'crit' : 'dmg', 72); }, 260);
      let log = `${h.name} uses ${SKILLS[h.cls].name}: ${dealt} damage${guarded ? ' (guarded)' : ''}.`;
      if (heal) { st.hp = Math.min(st.max, st.hp + heal); setTimeout(() => float(`+${Math.round(heal)}`, 'heal', 24), 300); log += ` The squad heals ${Math.round(heal)}.`; }

      if (st.ehp <= 0) { st.over = true; $('clog').textContent = log; draw(); setTimeout(() => finish({ win: true, rounds: st.round }), 700); return; }

      // Guardian's answer.
      setTimeout(() => {
        if (st.over) return;
        const rage = st.rage;
        let taken = 0;
        if (cancel) log += ' Its move is jammed.';
        else if (it === 'strike' || it === 'heavy' || it === 'drain') {
          const full = st.edmg * (it === 'heavy' ? HEAVY : 1) * rage * (0.9 + d.rnd() * 0.2);
          taken = Math.round(full * inc);
          if (counter) { const back = Math.round(full); st.ehp -= back; log += ` Foreseen: ${back} back.`; setTimeout(() => float(`-${back}`, 'crit', 72), 520); }
          if (it === 'drain') st.ehp = Math.min(st.emax, st.ehp + taken);
          if (reflect) { const back = Math.round(st.edmg * (it === 'heavy' ? HEAVY : 1) * rage * 0.75 * reflect); st.ehp -= back; log += ` ${back} thrown back.`; }
          st.hp -= taken;
          arena?.act('foe');
          setTimeout(() => { arena?.hit(1, inc < 1 ? 'block' : 'hit'); float(taken ? `-${taken}` : 'Dodged', taken ? 'hurt' : 'block', 26); }, 260);
          log += taken ? ` ${g.name} hits for ${taken}.` : ` ${g.name} misses.`;
          if (taken) d.buzz(it === 'heavy' ? [50, 30, 50] : 30);
        }
        st.step = cancel && it === 'charge' ? st.step + 2 : st.step + 1;
        st.rest = squad.length > 1 ? i : -1; st.round++;
        $('clog').textContent = log;
        if (st.ehp <= 0) { st.over = true; draw(); setTimeout(() => finish({ win: true, rounds: st.round - 1 }), 700); return; }
        if (st.hp <= 0) { st.over = true; draw(); setTimeout(() => finish({ win: false, rounds: st.round - 1 }), 700); return; }
        draw();
      }, 650);
      m.querySelectorAll<HTMLButtonElement>('.skill').forEach(b => { b.disabled = true; });
    };

    m.querySelectorAll<HTMLButtonElement>('.skill').forEach(b => b.onclick = () => turn(+b.dataset.i!));
    $('retreat').onclick = () => finish({ win: false, rounds: st.round, retreat: true });
    d.track('combat_started', { rift: rift.id, power });
    d.sfx('alert');
    draw();
  });
}
