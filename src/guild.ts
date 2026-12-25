// The guild: its level, name, crest and portrait, and the Profile page. Reads the save; main.ts binds the page's buttons.
import { asIs } from './lang/match';
import { oathLine } from './notebook';
import { lang, ready } from './lang/lang';
import { faceImg } from './avatars';
import { esc } from './cards';
import { HEROES, TIER, type HeroClass, type Tier } from './data';
import { ICON, svg } from './icons';
import { head } from './pages';
import { isMuted } from './sound';
import { soundSet } from './soundset';
import { S, sameDay, type Hero } from './state';
import { shortAddr } from './wallet';

export const level = () => Math.floor(Math.sqrt((S.xp ?? 0) / 40)) + 1;
export const levelProgress = () => { const l = level(), a = (l - 1) ** 2 * 40, b = l ** 2 * 40; return ((S.xp ?? 0) - a) / (b - a); };
export const guildName = () => esc(asIs(S.guild ?? '') || (S.wallet ? `Guild ${S.wallet.slice(0, 4)}` : 'Your guild'));
export const playerName = () => (S.wallet ? shortAddr(S.wallet) : 'You');
// Worth of a hero card in guild gold, by tier. Shown as collection value, used later by the market.
export const TIER_VALUE = [20, 60, 180, 600, 2500];

const CRESTS = [
  '<path d="M7 5h10l-2 5H9zM11 10h2v9h-2z"/>', '<path d="M12 3l5 7-5 11-5-11z"/>', '<path d="M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="3"/>',
  '<path d="M5 19l2-9-3-5 5 2 3-3 3 3 5-2-3 5 2 9-7-4z"/>', '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v4M21 12v3"/>', '<path d="M4 9h12l4 3H8l-4 5zM9 17h6v3H9z"/>',
];
export const CREST_COL = ['#3fe6ff', '#ff7a2f', '#f3ead8', '#b48cff'];
export const crest = () => S.crest ?? [0, 0];
export const frameTier = () => { const l = level(); return l >= 20 ? 3 : l >= 10 ? 2 : l >= 5 ? 1 : 0; };
const FRAME_NAME = ['Iron', 'Copper', 'Rift crystal', 'Gold'];
const FRAME_AT = [1, 5, 10, 20];
const heroFace = (h?: { cls: HeroClass; hid?: string }) => `<span class="ava-face">${faceImg(h ?? { cls: 'smith', hid: 'bor' })}</span>`;
// The guild master's portrait is a hero: the one picked in the profile, else the strongest hero.
export function avatarImg(lead?: Hero) {
  const a = S.avatar;
  const h = a?.startsWith('h:') ? S.heroes.find(x => x.id === a.slice(2)) : undefined;
  return heroFace(h ?? lead ?? S.heroes[0]);
}

/** `lead` is the strongest hero: the portrait, unless the player picked another. */
export function profileView(lead?: Hero) {
  const value = S.heroes.reduce((a, h) => a + (h.hire ? 0 : TIER_VALUE[h.rarity]), 0) + S.items.reduce((a, i) => a + Math.round(i.power * (1 + i.rarity)), 0);
  const firsts = Object.values(S.found).filter(f => f.by === playerName()).length;
  const best = S.heroes.reduce<number>((a, h) => Math.max(a, h.rarity), 0) as Tier;
  const owned = new Set(S.heroes.map(h => h.hid)).size;
  const stat = (n: string | number, l: string) => `<div class="stat"><b>${n}</b><small>${l}</small></div>`;
  return `${head('Your guild', guildName())}
  <section class="profile">
    <div class="set-row" role="group" aria-label="Settings">
      <button class="btn ghost" id="mute2">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}${isMuted() ? 'Sound is off' : 'Sound is on'}</button>
      <button class="btn ghost" data-tab="book">Recipes</button><button class="btn ghost" data-tab="faq">Help</button>
      <label class="lang-row"><span>Language</span><select id="lang" translate="no">${ready().map(([c, n]) => `<option value="${c}" lang="${c}" ${c === lang() ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    ${soundSet()}
    <div class="box ident">
      <div class="id-top"><span class="pc-ava big fr-${frameTier()}" style="--p:${levelProgress() * 100}">${avatarImg(lead)}<b>${level()}</b></span>
        <div class="id-name"><label class="rename"><span class="sr">Guild name</span><input id="gname" maxlength="24" value="${esc(S.guild ?? '')}" placeholder="${guildName()}"></label>
          <p class="id-lv">Guild level ${level()}<span>${(S.xp ?? 0).toLocaleString('en')} XP</span></p><div class="xpbar"><i style="width:${levelProgress() * 100}%"></i></div></div>
        <span class="crest-big" style="--cc:${CREST_COL[crest()[1]]}">${svg(CRESTS[crest()[0]], 30)}</span></div>
      <p class="muted">Each guild level brings a gift and a Guild key. Squad power, the sum of your three strongest heroes, opens farther rifts.</p>
      <h3>Portrait</h3>
      <div class="ava-grid heroes">${[...new Map([...S.heroes].sort((a, b) => +(S.avatar === 'h:' + a.id) - +(S.avatar === 'h:' + b.id)).map(h => [h.hid ?? h.cls, h])).values()].map(h => `<button class="ava-pick t${h.rarity} ${S.avatar === 'h:' + h.id ? 'on' : ''}" data-ava="h:${h.id}" aria-label="${h.name}" aria-pressed="${S.avatar === 'h:' + h.id}">${heroFace(h)}</button>`).join('')}</div>
      <h3>Frame</h3>
      <div class="frames">${FRAME_NAME.map((n, i) => `<span class="frame-chip fr-${i} ${i === frameTier() ? 'on' : i > frameTier() ? 'next' : ''}"><i></i>${n}<small>${i > frameTier() ? `at level ${FRAME_AT[i]}` : i === frameTier() ? 'yours' : ''}</small></span>`).join('')}</div>
      <h3>Crest</h3>
      <p class="muted">Your crest colour flies on every building in your town.</p>
      <div class="crest-row">${CRESTS.map((c, i) => `<button class="crest-pick ${crest()[0] === i ? 'on' : ''}" data-crest="e:${i}" aria-label="Crest ${i + 1}" aria-pressed="${crest()[0] === i}" style="--cc:${CREST_COL[crest()[1]]}">${svg(c, 24)}</button>`).join('')}</div>
      <div class="crest-row">${CREST_COL.map((c, i) => `<button class="col-pick ${crest()[1] === i ? 'on' : ''}" data-crest="c:${i}" aria-label="${['Teal', 'Ember', 'Bone', 'Violet'][i]}" aria-pressed="${crest()[1] === i}" style="--cc:${c}"></button>`).join('')}</div>
    </div>
    <div class="stats">
      ${stat(value.toLocaleString('en'), 'Collection value, gold')}
      ${stat(`${owned}/${HEROES.length}`, 'Heroes found')}
      ${stat(TIER[best], 'Best tier')}
      ${stat(S.items.length, 'Items forged')}
      ${stat(firsts, 'Recipes in your name')}
      ${stat(+(S.flags.raids ?? 0), 'Raids finished')}
    </div>
    <div class="box why"><h3>What you play for</h3>
      <ul>
        <li><b>Your name in the Book.</b> The first player to forge a recipe is written into it for good.</li>
        <li><b>Ten thousand, and not one more.</b> Every numbered hero is one moment of the night the capital fell. That night happened once.</li>
        ${oathLine() ? `<li><b>${oathLine()}</b> It stands in ink on the last page of Orindel's notebook.</li>` : ''}
        <li><b>Heroes that remember.</b> Their deeds and days stay with them. In the Pyre one gives their fire to another: a number goes quiet for good, and the ten thousand are fewer.</li>
        <li><b>Keys and trading.</b> Keys and heroes can be traded in the market. Chests stay bound to you.</li>
      </ul>
      <p class="muted">This is a devnet prototype. Your progress lives in this browser and no real SOL is ever charged.</p><button class="btn" id="roll52">See the roll of your heroes</button></div>
    <div class="box ledger"><h3>Gold today</h3>
      <div class="lg-row"><span>Came in<b class="in">+${(S.ledger && sameDay(S.ledger, 'day') ? S.ledger.in : 0).toLocaleString('en')}</b></span><span>Went out<b class="out">−${(S.ledger && sameDay(S.ledger, 'day') ? S.ledger.out : 0).toLocaleString('en')}</b></span><span>You hold<b>${S.gold.toLocaleString('en')}</b></span></div>
      <p class="muted">Gold buys buildings, levels and blades for hire. It is never paid out in SOL.</p></div>
    <div class="box wallet-box"><h3>Wallet</h3>
      ${S.wallet ? `<p>Connected: <b>${shortAddr(S.wallet)}</b> on devnet.</p>` : '<p class="muted">Connect Phantom to trade on devnet.</p>'}
      <button class="btn ${S.wallet ? 'ghost' : 'primary'}" id="wallet2">${S.wallet ? 'Disconnect' : 'Connect wallet'}</button></div>
    <div class="box save51"><h3>Your save</h3><p class="muted">Progress lives in this browser. Copy it as text to keep it safe or to move to another device. The wallet stays out of it.</p>
      <div class="save51-a"><button class="btn" id="save-copy">Copy my save</button><button class="btn ghost" id="save-put">Restore a save</button><button class="btn ghost" id="install2" hidden>Install</button></div></div>
  </section>`;
}
