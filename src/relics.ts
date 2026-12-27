// v20 Relic Hall: a hundred relics in twenty sets, found in the Rift (guardians every 10 rooms, floor clears), on raids
// and in Guild chests. Each relic adds power to whoever you take into the Rift; copies raise its level; a full set adds
// its set bonus; three spare copies of one rarity fuse into one relic of the next. Saved as S.relics[id] = [copies, level].
import { climb } from './answer69';
import { G } from './ctx';
import { TIER, TIER_COLOR } from './data';
import { sfx } from './sound';
import { track } from './analytics';
import { closeBtn, esc, sheet } from './grid';

type Bonus = { k: 'power' | 'gold' | 'dust'; v: number };
export interface RelicSet { id: number; name: string; line: string; bonus: Bonus }
export interface Relic { id: number; set: number; name: string; icon: number; r: number; tint: number; fresh?: boolean }

// [set name, one line of lore, bonus, five relics as [name, icon], rarest last]. Sets 0-13 run Common to Mythic,
// sets 14-19 Uncommon to Legendary.
const RAW: [string, string, Bonus, [string, number][]][] = [
  ['The Fallen Capital', 'What the capital carried out of the fire.', { k: 'gold', v: 5 }, [['Gatehouse Bell', 10], ['Herald\'s Quill', 6], ['Capital Seal', 12], ['Last Order Scroll', 21], ['Regent\'s Crown', 3]]],
  ['Smith\'s Oath', 'Sworn at the anvil, kept in the fire.', { k: 'power', v: 4 }, [['Spent Ember', 11], ['Bellows Beetle', 22], ['Forge Gauntlet', 17], ['Anvil Heart', 5], ['Oathblade Hilt', 23]]],
  ['The Long Watch', 'Kept by the ones who never slept.', { k: 'dust', v: 5 }, [['Watch Lantern', 18], ['Night Compass', 16], ['Sentry Mask', 7], ['Dawn Bell', 10], ['Eye That Never Closed', 9]]],
  ['Rift Tides', 'The Rift breathes in, and leaves these behind.', { k: 'gold', v: 5 }, [['Tide Glass', 4], ['Drowned Ring', 19], ['Deep Seed', 14], ['Wave Scale', 15], ['Undertow Orb', 1]]],
  ['Bone Saints', 'They gave their bones to hold the gate.', { k: 'power', v: 4 }, [['Saint\'s Totem', 20], ['Hollow Skull', 0], ['Bone Quill', 6], ['Reliquary Mask', 7], ['The Ossuary Psalter', 8]]],
  ['The Cartographers', 'Maps of floors no one has walked yet.', { k: 'dust', v: 5 }, [['Pocket Compass', 16], ['Torn Starmap', 21], ['Survey Orb', 1], ['Ink of Distance', 6], ['Eye of the Lost Surveyor', 9]]],
  ['The Hush', 'Bells that rang once, then never again.', { k: 'power', v: 4 }, [['Silenced Bell', 10], ['Mute Mask', 7], ['Hush Grimoire', 8], ['Quiet Skull', 0], ['Glass of Held Breath', 4]]],
  ['Clockwork Choir', 'They still sing, if you wind them.', { k: 'gold', v: 5 }, [['Choir Beetle', 22], ['Tuning Gear', 12], ['Wound Heart', 5], ['Brass Orrery', 1], ['Unwinding Hourglass', 4]]],
  ['Serpent Court', 'A court that ruled by whisper.', { k: 'power', v: 4 }, [['Viper Ring', 19], ['Court Dagger', 13], ['Shed Scale', 15], ['Venom Vial', 14], ['Coiled Diadem', 3]]],
  ['The Last Pyre', 'The pyre went out. Its embers did not.', { k: 'dust', v: 5 }, [['Cinder Shard', 11], ['Ash Lantern', 18], ['Pyre Totem', 20], ['Ember Tablet', 2], ['Pyrebrand Hilt', 23]]],
  ['The Breach Deck', 'Torn from the deck the day the gate held.', { k: 'power', v: 4 }, [['Deck Gauntlet', 17], ['Breach Dagger', 13], ['Hull Rune', 2], ['Breachguard Mask', 7], ['Gateholder\'s Heart', 5]]],
  ['Stars in the Deep', 'Stars fell into the Rift and kept burning.', { k: 'gold', v: 5 }, [['Star Splinter', 11], ['Comet Scroll', 21], ['Sky Orb', 1], ['Skyfall Lens', 4], ['Seed of the Last Star', 14]]],
  ['The Founders', 'The first guild, and what it signed.', { k: 'dust', v: 5 }, [['Guildhall Cog', 12], ['Charter Quill', 6], ['Guild Compass', 16], ['Roll of Dues', 8], ['Founders\' Circlet', 3]]],
  ['Grave Wardens', 'The Rift wants the dead. They said no.', { k: 'power', v: 4 }, [['Warden Lantern', 18], ['Passing Bell', 10], ['Warden Gauntlet', 17], ['Crypt Skull', 0], ['The Unbroken Ward', 2]]],
  ['The Mint\'s Debt', 'Gold the capital promised and never paid.', { k: 'gold', v: 8 }, [['Debt Ledger', 8], ['Mint Seal', 12], ['Promise Ring', 19], ['Gilded Heart', 5], ['The Unpaid Crown', 3]]],
  ['Wyrms Below', 'The Rift has teeth, and these are some.', { k: 'power', v: 8 }, [['Wyrm Scale', 15], ['Drake Eye', 9], ['Hatchling Seed', 14], ['Wyrm Totem', 20], ['The First Fang', 23]]],
  ['Riftwatch Prophets', 'They saw the Rift open, years before.', { k: 'dust', v: 8 }, [['Prophet\'s Quill', 6], ['Omen Glass', 4], ['Second Sight', 9], ['Prophecy Tablet', 2], ['Skull of the Blind Seer', 0]]],
  ['Kings Under Glass', 'Kings who asked to be kept forever.', { k: 'power', v: 8 }, [['Signet of the Sleeping King', 19], ['Royal Starmap', 21], ['Mirror Orb', 1], ['Embalmer\'s Gauntlet', 17], ['Crown Under Glass', 3]]],
  ['The First Forge', 'Before your Forge, there was this.', { k: 'power', v: 10 }, [['First Spark', 11], ['Tinker\'s Scarab', 22], ['Lantern of the Cold Hearth', 18], ['Maker\'s Heart', 5], ['Hilt of the Unnamed Blade', 23]]],
  ['The Opening', 'Shards of the night it opened. They still hum.', { k: 'gold', v: 10 }, [['Humming Seed', 14], ['Downward Needle', 16], ['Seam Knife', 13], ['Seamwalker\'s Mask', 7], ['Book of the Opening', 8]]],
];
export const SETS: RelicSet[] = RAW.map(([name, line, bonus], id) => ({ id, name, line, bonus }));
const seenIcon = new Map<number, number>();
export const RELICS: Relic[] = RAW.flatMap(([, , , list], set) => list.map(([name, icon], j) => {
  const tint = seenIcon.get(icon) ?? 0; seenIcon.set(icon, tint + 1);
  return { id: set * 5 + j, set, name, icon, r: (set < 14 ? [0, 0, 1, 2, 3] : [1, 1, 2, 3, 4])[j], tint };
}));
// The same picture in another set is told apart by a shift in its light: brass, then verdigris, then ember, then frost.
const TINTS = ['', 'hue-rotate(38deg) saturate(1.15)', 'hue-rotate(-42deg) saturate(1.2)', 'hue-rotate(160deg) saturate(.9)', 'grayscale(.5) brightness(1.15)'];
export const relicImg = (x: Relic, cls = '') => `<img class="rl-img ${cls}" src="/img/v20/relic/r${x.icon}.webp" alt="" decoding="async" loading="lazy"${x.tint ? ` style="filter:${TINTS[x.tint % TINTS.length]}"` : ''}>`;

const POWER = [1, 1, 2, 3, 5];
const MAX_LV = 5;
type Own = [number, number];
const own = (): Record<number, Own> => ((G.S as unknown as { relics?: Record<number, Own> }).relics ??= {});
const got = (id: number): Own => own()[id] ?? [0, 0];
/** Copies spent on levels: level L used 1 + 2 + ... + (L - 1). */
const spentFor = (lv: number) => (lv * (lv - 1)) / 2;
export const spare = (id: number) => { const [n, lv] = got(id); return n ? Math.max(0, n - 1 - spentFor(lv)) : 0; };
const upCost = (lv: number) => lv;
export const relicCount = () => RELICS.filter(x => got(x.id)[0] > 0).length;
export const relicPowerOf = (x: Relic) => { const lv = got(x.id)[1]; return lv ? Math.round(POWER[x.r] * (1 + 0.5 * (lv - 1))) : 0; };
export const setDone = (s: number) => RELICS.filter(x => x.set === s).every(x => got(x.id)[0] > 0);
const bonusSum = (k: Bonus['k']) => SETS.filter(s => s.bonus.k === k && setDone(s.id)).reduce((a, s) => a + s.bonus.v, 0);
/** Power every hero gets from the hall: each found relic, plus the bonus of every full power set. */
/** The relic that gains most from a level it can take now. */
export function relicReady() {
  return RELICS.filter(x => { const [c, lv] = got(x.id); return c > 0 && lv < MAX_LV && spare(x.id) >= upCost(lv); }).map(x => ({ x, gain: Math.round(POWER[x.r] * (1 + 0.5 * got(x.id)[1])) - relicPowerOf(x) })).filter(q => q.gain > 0).sort((a, b) => b.gain - a.gain)[0];
}
export const relicPower = () => RELICS.reduce((a, x) => a + relicPowerOf(x), 0) + bonusSum('power');
export const relicGoldPct = () => bonusSum('gold');
export const relicDustPct = () => bonusSum('dust');
export const relicNew = () => +((G.S.flags.relicNew as number) || 0);

function add(id: number) {
  const o = own(), cur = o[id] ?? [0, 0];
  o[id] = [cur[0] + 1, Math.max(1, cur[1])];
}
/** One roll on the relic table. Deeper floors and guardians tip it toward the rare end. */
export function rollRelic(depth: number, luck = 0): Relic {
  const x = Math.random(), d = Math.max(1, depth);
  const leg = 0.004 + 0.0015 * d + luck * 0.01, myth = leg + 0.03 + 0.005 * d + luck * 0.03, rare = myth + 0.12 + 0.01 * d + luck * 0.06, unc = rare + 0.3;
  const r = x < leg ? 4 : x < myth ? 3 : x < rare ? 2 : x < unc ? 1 : 0;
  const pool = RELICS.filter(y => y.r === r);
  // a missing relic is twice as likely as a copy, so a collection moves even late
  const w = pool.map(y => (got(y.id)[0] ? 1 : 2)), t = w.reduce((a, b) => a + b, 0);
  let k = Math.random() * t, i = 0; while (i < pool.length - 1 && (k -= w[i]) > 0) i++;
  return pool[i];
}
/** Adds found relics to the hall and returns them (for the result screen). */
export function grantRelics(list: Relic[]) {
  const seen = new Set<number>(); list = list.map(x => { const fresh = !got(x.id)[0] && !seen.has(x.id); seen.add(x.id); return { ...x, fresh }; });
  for (const x of list) add(x.id);
  if (list.length) { G.S.flags.relicNew = relicNew() + list.length; track('relic_found', { n: list.length, best: Math.max(...list.map(x => x.r)) }); }
  return list;
}
/** A run pays one roll per guardian beaten (every 10 rooms) and one more for a floor clear; each roll finds a relic half the time. */
export function runRelics(depth: number, rooms: number, cleared: boolean) {
  const out: Relic[] = [], rolls = Math.floor(rooms / 10) + (cleared ? 1 : 0);
  for (let i = 0; i < rolls; i++) if (Math.random() < 0.5 || (cleared && i === rolls - 1)) out.push(rollRelic(depth, cleared && i === rolls - 1 ? 0.5 : 0));
  return grantRelics(out);
}

// ---------- the hall ----------
/** Folded sets the player opened, and whether only relics that can level up are shown. */
const shown = new Set<number>(); let upOnly = false;
export function relicsView() {
  const S = G.S; S.flags.relicNew = 0;
  const n = relicCount(), sp = [0, 1, 2, 3].map(r => RELICS.filter(x => x.r === r).reduce((a, x) => a + spare(x.id), 0));
  const fuseR = sp.findIndex(v => v >= 3);
  // The sets you are closest to finishing come first; the deep sets stay together at the end.
  const near = (id: number) => { const k = RELICS.filter(x => x.set === id && got(x.id)[0] > 0).length; return k > 0 && k < 5 ? k : k ? -1 : 0; };
  const order = [...SETS.filter(s => s.id < 14).sort((a, b) => near(b.id) - near(a.id) || a.id - b.id), ...SETS.filter(s => s.id >= 14)];
  const up = RELICS.filter(x => { const [c, lv] = got(x.id); return c > 0 && lv < MAX_LV && spare(x.id) >= upCost(lv); }), only = upOnly && up.length > 0, inUp = new Set(up.map(x => x.set));
  const sets = order.filter(s => !only || inUp.has(s.id)).map(s => {
    const deep = s.id === 14 ? '<p class="rl-deep">Deep sets. Each one ends in a Legendary.</p>' : '';
    const rs = RELICS.filter(x => x.set === s.id), have = rs.filter(x => got(x.id)[0] > 0).length, done = have === rs.length;
    // v51: a set with nothing found yet is one line, open on a tap
    if (!have && !shown.has(s.id)) return `${deep}<button class="rl-fold" data-set="${s.id}" aria-expanded="false"><b>${esc(s.name)}</b><span>0 of 5</span><small>${bonusText(s.bonus)}</small></button>`;
    return `${deep}<section class="rl-set ${s.id >= 14 ? 'deep' : ''} ${done ? 'done' : ''}" aria-labelledby="rls-${s.id}">
      <header><h2 id="rls-${s.id}">${esc(s.name)}</h2><span class="rl-prog">${have === 4 ? 'One to go' : `${have} of 5`}</span><i class="rl-bar" aria-hidden="true" style="--p:${have / 5 * 100}%"></i></header>
      <p class="rl-line">${esc(s.line)}</p>
      <div class="rl-row">${rs.map(x => { const [c, lv] = got(x.id), has = c > 0;
        return `<button class="rl-t ${has ? '' : 'lk'} ${has && lv < MAX_LV && spare(x.id) >= upCost(lv) ? 'ready' : ''} t${x.r}" data-relic="${x.id}" style="--tc:${TIER_COLOR[x.r]}" aria-label="${has ? `${esc(x.name)}, ${TIER[x.r]}, level ${lv}${spare(x.id) ? `, ${spare(x.id)} spare` : ''}` : `${esc(x.name)}, ${TIER[x.r]}, not found yet`}">${relicImg(x)}${has ? `<span class="rl-lv" aria-hidden="true">Lv ${lv}</span>${spare(x.id) ? `<span class="rl-sp ${spare(x.id) >= lv ? 'up' : ''}" aria-hidden="true">${Math.min(spare(x.id), lv)}/${lv}</span>` : ''}` : ''}</button>`; }).join('')}</div>
      <p class="rl-bonus ${done ? 'on' : ''}">${done ? 'Set bonus' : 'All five'}: ${bonusText(s.bonus)}</p></section>`;
  }).join('');
  return `<section class="rl" aria-labelledby="rl-t">
    <div class="rl-head"><img class="rl-hall" src="/img/v45/thumb-relics.webp?v=2" alt="" decoding="async">
      <div><h1 id="rl-t">Relic Hall</h1><p class="rl-count"><b>${n}</b> of ${RELICS.length} found</p><p class="rl-pow">Power <b>+${relicPower()}</b> to every hero</p></div></div>
    <div class="rl-altar ${fuseR < 0 && n ? 'plain' : ''}"><p>${fuseR >= 0 ? `Three spare ${TIER[fuseR]} relics can fuse into one ${TIER[fuseR + 1]}.` : n ? 'Three spares of one rarity fuse into one of the next. An ember ring means a relic can level up.' : 'A guardian waits every 10 rooms. Beat it for a chance at a relic.'}</p>
      ${fuseR >= 0 ? `<button class="btn primary" id="rl-fuse" data-r="${fuseR}">Fuse 3 ${TIER[fuseR]}</button>` : n ? '' : '<button class="btn primary" id="rl-go">Enter the Rift</button>'}</div>
    ${n && fuseR >= 0 ? '<p class="rl-key">A glowing ember ring means a relic can level up. Tap it.</p>' : ''}
    ${up.length ? `<button class="rl-up" id="rl-up" aria-pressed="${only}">Can level up <b>${up.length}</b></button>` : ''}
    ${sets}</section>`;
}
const bonusText = (b: Bonus) => b.k === 'power' ? `+${b.v} power to every hero` : b.k === 'gold' ? `+${b.v}% gold from runs` : `+${b.v}% dust from runs`;

export function bindRelics(app: HTMLElement) {
  if (!app.querySelector('.rl')) return;
  app.querySelectorAll<HTMLButtonElement>('[data-relic]').forEach(b => b.onclick = () => { sfx('tap'); openRelic(+b.dataset.relic!); });
  app.querySelectorAll<HTMLButtonElement>('[data-set]').forEach(b => b.onclick = () => { const id = +b.dataset.set!; sfx('tap'); shown.add(id); G.render(); const h = document.getElementById(`rls-${id}`); h?.closest('section')?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); });
  app.querySelector<HTMLButtonElement>('#rl-up')?.addEventListener('click', () => { sfx('tap'); upOnly = !upOnly; G.render(); app.querySelector<HTMLElement>('#rl-up')?.focus({ preventScroll: true }); });
  app.querySelector<HTMLButtonElement>('#rl-fuse')?.addEventListener('click', e => fuse(+(e.currentTarget as HTMLElement).dataset.r!));
  app.querySelector<HTMLButtonElement>('#rl-go')?.addEventListener('click', () => G.go('rift'));
}
function fuse(r: number) {
  const pool = RELICS.filter(x => x.r === r && spare(x.id) > 0).sort((a, b) => spare(b.id) - spare(a.id));
  let need = 3; const o = own();
  for (const x of pool) { while (need && spare(x.id) > 0) { o[x.id][0]--; need--; } if (!need) break; }
  if (need) return;
  const pick = RELICS.filter(x => x.r === r + 1), miss = pick.filter(x => !got(x.id)[0]), y = (miss.length ? miss : pick)[Math.floor(Math.random() * (miss.length ? miss : pick).length)];
  add(y.id); G.save(); sfx('good'); track('relic_fused', { r });
  G.render(); G.toast(`Fused into ${y.name}, ${TIER[y.r]}.`, r + 1 >= 3 ? 'epic' : 'ok');
}
function openRelic(id: number) {
  const x = RELICS[id], s = SETS[x.set];
  sheet('relic', () => {
    const [c, lv] = got(id), has = c > 0, sp = spare(id), cost = upCost(lv), can = has && lv < MAX_LV && sp >= cost;
    return `${closeBtn()}<div class="sh16-art small rl-art ${has ? '' : 'lk'}" style="--tc:${TIER_COLOR[x.r]}">${relicImg(x)}</div>
      <div class="sh16-body"><h2>${esc(x.name)}</h2>
      <p class="sh16-facts"><span class="r" style="--tc:${TIER_COLOR[x.r]}">${TIER[x.r]} relic</span>${has ? '' : '<span>Not found yet</span>'}<span>${esc(s.name)}</span>${has ? `<span>Level <b>${lv}</b> of ${MAX_LV}</span><span>Power <b>+${relicPowerOf(x)}</b></span>` : ''}</p>
      <p class="sh16-line">${has ? `${esc(s.line)} ${sp ? `You hold ${sp} spare ${sp === 1 ? 'copy' : 'copies'}.` : ''}` : `${x.r >= 3 ? `${TIER[x.r]}. Clear floors deep in the Rift for the best chance.` : 'A guardian waits every 10 rooms. Beat one for a chance at it.'} Raids and chests can bring it too.`}</p></div>
      ${has && lv < MAX_LV ? `<div class="sh16-act"><button class="btn primary big" data-act="up" ${can ? '' : `disabled data-why="${cost - sp === 1 ? 'One more copy is needed.' : `${cost - sp} more copies are needed.`}"`}>Level up to ${lv + 1}<small>${cost} spare ${cost === 1 ? 'copy' : 'copies'}</small></button></div>` : ''}`;
  }, m => m.querySelector<HTMLButtonElement>('[data-act="up"]')?.addEventListener('click', () => {
    const [, lv] = got(id); if (lv >= MAX_LV || spare(id) < upCost(lv)) return;
    own()[id][1] = lv + 1; G.save(); climb(); track('relic_levelled', { lv: lv + 1 }); G.render();
  }));
}
