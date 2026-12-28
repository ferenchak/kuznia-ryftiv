// v61: the page of a clan shared with other people. It is the page of clanhall60.ts with the server's numbers, plus three things of its own:
// the invitation, the hours of the cup, and its fights to watch again.
//
// Design plan. No new look: the same picture on top, the same quiet rows. The invitation is one row in the clan's wax with the code set
// large, because a code is read aloud and typed by hand; it goes to the end of the page once nine people are in.
//   Bring your friends            4 of 9 are people
//   [ K7QM 2XWD ]  [Copy the invitation]
import { G } from './ctx';
import { shortName } from './data';
import { faceImg } from './avatars';
import { closeBtn, esc, sheet } from './grid';
import { sfx } from './sound';
import { track } from './analytics';
import { nonce, refused } from './ledger';
import { ring, ringPower } from './five59';
import { battle5 } from './arena59';
import { FIRST61, LAST61 } from './names61';
import { bossFront, bossHTML, cupFront, bossPower, giftCost, goalHTML, goalSheet, headHTML, howRows, nineHTML, prizesHTML, seal, storesHTML, strikeResult, treeHTML, usualStrike, workSheet, type Board } from './clanhall60';
import { giftInf } from './centre67';
import { grow73 } from './halls73';
import { bossOf, CLANS, CLAN_IDS, CUP_DAY, giftWorth, roll, ROUND_AT, ROUNDS, STEPS60, STRIKES, STRIKE_DAYS, STRIKE_SECONDS, type ClanId, type Match, type Seat } from './clan60';
import { RULES } from './clash5';
import { bout, call, cleanCode, cupNews, cupRead, enter, inviteLink, lastView, leave, net, netDay, netGot, netReady, netTrouble, netWork, openBase, refresh, sendHit, takeStep, viewAge } from './clannet';
import type { View } from './clanhost';
import type { Front } from './place84state';
import { WORDS102, wordIcon } from './words102';
import { tr } from './lang/lang';

const pretty = (c: string) => `${c.slice(0, 4)} ${c.slice(4)}`, lang = () => document.documentElement.lang || 'en', clock = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleString(lang(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...o });
const when = (v: View, r: number) => clock(Date.parse(`${v.week}T00:00:00Z`) + ROUND_AT[r] * 864e5, { weekday: 'long' });
let busy = false;

// ---------- the door: on the page of a clan led by the game, and before any clan ----------
export function friendsHTML(inClan: boolean) {
  const inv = String(G.S.flags.invite ?? '');
  return `<section class="cl-box cl-friends"><h3>${inv ? 'A friend calls you to their clan' : 'Play with your friends'}</h3>${inClan ? '<p>You would leave this clan, and your influence in it ends.</p>' : ''}
    ${inv ? '<button class="btn primary big" id="cl-call">Join your friend</button><button class="c2-code" id="cl-found">Invite a friend</button>' : `<button class="btn teal big" id="cl-found">${friendIcon}Invite a friend</button>`}<button class="c2-code" id="cl-code">I have a code</button></section>`;
}
const friendIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/></svg>';
const some = (n: number) => Math.floor(Math.random() * n);
/** A name put together from two lists: nobody writes their own, so nobody shows a real one. */
function nameRow(name: [number, number]) { return `<div class="cl-name"><span>Your name in the clan</span><b>${FIRST61[name[0]]} ${LAST61[name[1]]}</b><button class="btn ghost sm" data-name>Another name</button></div>`; }
/** `called`: a friend's link has been opened, so there is no code to type; a link that leads nowhere turns into the field again. */
function door(op: 'found' | 'join', called = false) {
  let name: [number, number] = [some(FIRST61.length), some(LAST61.length)], kind: ClanId = 'anvil', err = '', code = called ? pretty(String(G.S.flags.invite ?? '')) : '', wait = false; const S = G.S as typeof G.S & { clan?: { id: ClanId } }; if (S.clan) kind = S.clan.id;
  const body = () => `${closeBtn()}<div class="sh16-body cl-door"><h2>${op === 'found' ? 'Your own clan' : called ? 'A friend calls you' : 'Join by code'}</h2>${op === 'found' ? `<p class="sh16-line">It opens at once, and you send one link. The game leads the empty places until friends come.${S.clan ? ' You would leave this clan, and your influence in it ends.' : ''}</p>` : ''}
    ${op === 'found' ? `<div class="cl-kinds" role="group" aria-label="Kind of clan">${CLAN_IDS.map(id => `<button data-kind="${id}" aria-pressed="${id === kind}" style="--wx:${CLANS[id].tint}">${seal(id, 48)}<span><b>${CLANS[id].name}</b><small>${CLANS[id].trait}</small></span></button>`).join('')}</div>` : called ? '' : `<label class="cl-in"><span>The clan’s code</span><input id="cl-codein" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="400" placeholder="K7QM 2XWD" value="${esc(code.trim())}"></label>`}
    ${nameRow(name)}<p class="cl-err" role="alert">${esc(err)}</p><button class="btn primary big" data-go ${wait ? 'disabled' : ''}>${wait ? 'Asking the server' : op === 'found' ? 'Open the clan and send the link' : 'Join the clan'}</button>
    <p class="ar-note">Others in the clan see this name, your squad, what you do for the clan and your base as guests, and nothing else about you. You can close the base to guests later.</p></div>`;
  const { m, close } = sheet('cldoor', body, bind);
  function draw(focus = '') { m.querySelector('.panel')!.innerHTML = body(); m.querySelectorAll<HTMLElement>('[data-close]').forEach(b => b.onclick = close); bind(m); if (focus) m.querySelector<HTMLElement>(focus)?.focus(); }
  function bind(el: HTMLElement) {
    const inp = el.querySelector<HTMLInputElement>('#cl-codein'); if (inp) { inp.oninput = () => { code = inp.value; }; inp.onkeydown = e => { if (e.key === 'Enter') void go(); }; }
    el.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach(b => b.onclick = () => { kind = b.dataset.kind as ClanId; sfx('tap'); draw(`[data-kind="${kind}"]`); });
    el.querySelector<HTMLButtonElement>('[data-name]')!.onclick = () => { name = [some(FIRST61.length), some(LAST61.length)]; sfx('tap'); draw('[data-name]'); }; el.querySelector<HTMLButtonElement>('[data-go]')!.onclick = () => void go();
  }
  async function go() {
    if (wait) return; const c = cleanCode(code); if (op === 'join' && !c) { err = 'A code has eight letters and numbers.'; return draw('#cl-codein'); }
    wait = true; err = ''; draw(); err = await enter(op, op === 'found' ? { kind, name } : { code: c, name }); wait = false; if (err) { if (called && !G.S.flags.invite) { called = false; code = ''; G.render(); } if (m.isConnected) draw('[data-go]'); return; }
    sfx('good'); track(op === 'found' ? 'clan_founded' : 'clan_joined_shared', { clan: lastView()?.kind ?? '' }); close(); G.render(); scrollTo({ top: 0 }); if (op === 'found') void invite(lastView()!, true);
  }
}
export function bindFriends(root: HTMLElement) { for (const [id, op, called] of [['#cl-call', 'join', true], ['#cl-code', 'join', false], ['#cl-found', 'found', false]] as const) { const b = root.querySelector<HTMLButtonElement>(id); if (b) b.onclick = () => { sfx('tap'); door(op, called); }; } }

/** The one way to bring a friend, from any tower the game leads: the link of a clan with people, or a clan of one's own first. */
export function friendDoor() {
  if (!net()?.code) return door('found'); const v = lastView(); if (v) return void invite(v);
  void refresh().then(() => { const w = lastView(); if (w) void invite(w); else G.toast('Your clan cannot be reached', 'warn'); });
}
/** A friend's link has been opened: one press joins. */
export const calledDoor = () => { if (G.S.flags.invite && !net()?.code && !document.querySelector('.modal')) door('join', true); };

// ---------- v102: a word to the clan (words102.ts) ----------
/** The phrases, once there is somebody to hear them. */
export function sayRow() { const v = lastView(); if (!net()?.code || !v || v.list.filter(x => x.who[0] === 'u').length < 2) return ''; return `<div class="c2-say" role="group" aria-label="Say to the clan">${WORDS102.map((w, i) => `<button data-say="${i}">${wordIcon(i)}<span>${w.text}</span></button>`).join('')}</div>`; }
export function bindSay(root: HTMLElement, then: () => void = () => {}) { root.querySelectorAll<HTMLButtonElement>('[data-say]').forEach(b => b.onclick = async () => { sfx('tap'); const row = [...b.parentElement!.querySelectorAll('button')]; row.forEach(x => { x.disabled = true; }); const r = await call('say', { n: +b.dataset.say! }); row.forEach(x => { x.disabled = false; }); if (!NEWS(r)) return; track('clan_said', { n: +b.dataset.say! }); G.toast('Your clan has heard you.', 'ok'); then(); G.render(); }); }
const heart = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 20C6 15.5 3.500 12.500 3.500 9A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 20.500 9c0 3.500-2.500 6.500-8.500 11z"/></svg>';
/** What was said lately and what can be said back. */
function talkHTML(v: View, b: Board) {
  const row = sayRow(); if (!row) return ''; const l = [...(v.words ?? [])].reverse().slice(0, 4);
  return `<section class="cl-box c2-talk"><h3>Words of the clan</h3>${l.length ? `<ol>${l.map(w => { const s = seatOf(v, w.who), x = WORDS102[w.n]; return x && s !== -9 ? `<li class="${s === -1 ? 'me' : ''}"><i>${b.face(s)}</i><div><b>${esc(b.name(s))}</b><p>${wordIcon(w.n)}<span>${x.text}</span></p></div>${s === -1 ? w.r ? `<span class="g111-h on" role="img" aria-label="Hearts: ${w.r}">${heart}${w.r}</span>` : '' : `<button class="g111-h ${w.my ? 'on' : ''}" data-heart="${w.who}" data-t="${w.t}" aria-pressed="${!!w.my}" aria-label="Answer with a heart${w.r ? `, hearts: ${w.r}` : ''}">${heart}${w.r ?? ''}</button>`}</li>` : ''; }).join('')}</ol>` : ''}${row}</section>`;
}

// ---------- the page ----------
/** Seats as the page knows them: -1 the player, then places in the server's list. */
const seatOf = (v: View, who: string): Seat => { if (who === v.me.who) return -1; const i = v.list.findIndex(x => x.who === who); return i < 0 ? -9 : i; };
function board(v: View): Board {
  const day = netDay(), man = (s: Seat) => s === -1 ? v.list.find(x => x.who === v.me.who)! : v.list[s];
  return { id: v.kind, week: v.week, day, worn: v.worn, hit: v.me.hit, strikes: v.me.strikes, got: netGot, ready: netReady, chief: seatOf(v, v.chief), work: v.work, goal: v.goal, stores: v.stores, gift: v.me.gift, list: v.list.filter(x => x.inf >= 0).map(x => ({ i: seatOf(v, x.who), inf: x.inf })), name: s => s === -1 ? 'You' : man(s)?.name ?? '', face: s => { const x = man(s); return x ? faceImg({ hid: x.hid, cls: x.cls }) : ''; }, visit: s => s !== -1 && man(s)?.open ? man(s).who : undefined, power: s => s === -1 ? ringPower() : man(s)?.power ?? 0, human: s => !!man(s) && man(s).who[0] === 'u', bot: s => man(s)?.who[0] === 'b' ? +man(s).who.slice(1) : undefined, did: s => { const x = man(s); return { hits: x?.hits ?? 0, gave: !!x?.gave, dmg: x?.dmg ?? 0 }; }, word: s => { const x = man(s); return x && v.words?.filter(w => w.who === x.who).pop()?.n; }, fresh: `New strikes at ${clock(Date.UTC(2026, 0, 5), {})}` };
}
/** The tree with the rounds not fought yet left open. */
function matches(v: View): Match[] {
  const s = v.cup!.seats.map(w => seatOf(v, w)), B = v.cup!.bouts, out: Match[] = [], won = (r: number, i: number): Seat => { const x = B.filter(b => b.r === r)[i]; return x ? seatOf(v, x.won) : -9; };
  const add = (round: Match['round'], i: number, a: Seat, b: Seat) => { const w = won(round, i); out.push({ round, a, b, won: w === -9 ? null : w }); };
  add(0, 0, s[7], s[8]); [[s[0], won(0, 0)], [s[3], s[4]], [s[1], s[6]], [s[2], s[5]]].forEach(([a, b], i) => add(1, i, a, b)); add(2, 0, won(1, 0), won(1, 1)); add(2, 1, won(1, 2), won(1, 3)); add(3, 0, won(2, 0), won(2, 1)); return out;
}
function cupHTML(v: View, b: Board) {
  const m = matches(v), B = v.cup!.bouts, r = B.length ? B[B.length - 1].r + 1 : 0, mine = m.find(x => x.won === null && (x.a === -1 || x.b === -1)), foe = mine ? (mine.a === -1 ? mine.b : mine.a) : -9, lost = B.find(x => (x.a === v.me.who || x.b === v.me.who) && x.won !== v.me.who), won = m[m.length - 1].won, power = v.list.find((_, i) => i === foe)?.power ?? 0;
  const text = won === -1 ? 'You lead the clan from Monday, and you choose what the stores pay for.' : won !== null ? `${esc(b.name(won))} leads the clan from Monday.` : lost ? `${esc(b.name(seatOf(v, lost.won)))} beat your squad. Your influence counts again on Monday.` : mine ? `Your next fight is on ${when(v, mine.round)}${foe >= 0 ? `, against ${esc(b.name(foe))}. Power ${power.toLocaleString('en')}, yours ${ringPower().toLocaleString('en')}` : ''}.` : '';
  return `<section class="cl-main" aria-label="The clan’s cup"><div class="cl-cup"><h2>The clan’s cup</h2><p class="cl-low1">${text}</p>${won === null ? `<p class="cl-low1">${mine ? 'You do not need to be here then: your squad fights by itself. Raise its power before that hour.' : `${ROUNDS[r]}: ${when(v, r)}.`}</p>` : ''}${won !== null ? `<button class="btn primary big" data-toguild>See the guild’s fight<small>${won === -1 ? 'You carry the clan’s banner there' : `${esc(b.name(won))} carries the clan’s banner there`}</small></button>` : ''}${cupNews ? `<p class="cl-low1 cl-news">Your squad won: +${cupNews} Laurels.</p>` : ''}${treeHTML(b, m)}
    ${B.length ? `<h3 class="cl-bh">Watch a fight</h3><ol class="cl-bouts">${B.map((x, i) => [x, i] as const).reverse().map(([x, i]) => { const n = (w: string) => { const s = seatOf(v, w); return `<b class="${x.won === w ? 'up' : ''} ${s === -1 ? 'me' : ''}">${esc(shortName(b.name(s)))}</b>`; }; return `<li><button data-bout="${i}"><small>${ROUNDS[x.r]}</small><span>${n(x.a)} <i>against</i> ${n(x.b)}</span><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button></li>`; }).join('')}</ol>` : ''}</div></section>`;
}
function inviteHTML(v: View) { const folk = v.list.filter(x => x.who[0] === 'u').length; return `<section class="cl-box cl-inv"><h3>${folk >= 9 ? 'Your clan is full' : 'Bring your friends'}</h3><p>${folk === 1 ? 'You are the only person here so far. The game leads the other eight.' : folk >= 9 ? 'All nine places belong to people.' : `People lead ${folk} of 9 places, the game leads the rest.`}</p>${folk >= 9 ? '' : `<button class="btn teal big" id="cl-copy">${friendIcon}Invite a friend</button><p class="c2-aloud">Or say the code: <output aria-label="The clan’s code" translate="no">${pretty(v.code)}</output></p>`}</section>`; }
/** A clan founded after Friday began: its first week is the next one. */
const soonHTML = (v: View) => { const k = bossOf(new Date(Date.parse(`${v.week}T00:00:00Z`) + 7 * 864e5).toISOString().slice(0, 10)); return `<section class="cl-main" aria-label="The clan’s boss"><div class="cl-boss"><img class="bg" src="/img/v59/field-wide.webp" alt=""><img class="b" src="/img/v57/guard-${k.pic}.webp?v=3" alt=""><h2>${k.name}</h2><b class="pc"><small>comes on Monday</small></b></div><p class="cl-line">Your clan’s first full week starts on Monday, with this boss and a cup on Friday. Until then bring your friends.</p></section>`; };
export function sharedFront(): Front | null {
  const v = lastView(); if (viewAge() > 60e3 && !busy) void refresh(); if (!v) return null; const b = board(v); if (b.day < STRIKE_DAYS) return bossFront(b);
  if (!v.cup) return { ...bossFront({ ...b, worn: 0 }), mid: `<p><b>${bossOf(new Date(Date.parse(`${v.week}T00:00:00Z`) + 7 * 864e5).toISOString().slice(0, 10)).name}</b><span>comes on Monday</span></p>`, say: 'Until then bring your friends.', act: `<button class="btn primary big" id="cl-copy">Invite a friend</button>` };
  const m = matches(v), mine = m.find(x => x.won === null && (x.a === -1 || x.b === -1)); return cupFront(b, m, mine ? { foe: mine.a === -1 ? mine.b : mine.a, say: `Your squad fights by itself on ${when(v, mine.round)}.` } : null);
}
export function sharedHTML(): string {
  const v = lastView(); if (viewAge() > 60e3 && !busy) void refresh();
  if (!v) return `<div class="cl60"><section class="cl-box cl-wait" aria-live="polite"><h2>${netTrouble() ? 'Your clan cannot be reached' : 'Asking how your clan stands'}</h2><p>${netTrouble() ? 'Nothing was lost. The clan is counted on the server, so it needs a connection.' : 'One moment.'}</p>${netTrouble() ? '<button class="btn primary" id="cl-again">Try again</button>' : ''}</section></div>`;
  const b = board(v), n = v.list.filter(x => x.who[0] === 'u').length, full = n >= 9, inv = inviteHTML(v);
  return `<div class="cl60" style="--wx:${CLANS[v.kind].tint}">${headHTML(b)}${n === 1 ? inv.replace('cl-inv', 'cl-inv first') : ''}${b.day < STRIKE_DAYS ? bossHTML(b) : v.cup ? cupHTML(v, b) : soonHTML(v)}
    <div class="cl-low">${b.day >= STRIKE_DAYS ? prizesHTML(b) : ''}${goalHTML(b)}${talkHTML(v, b)}${full || n === 1 ? '' : inv}${storesHTML(b)}${nineHTML(b)}${full ? inv : ''}</div>${netTrouble() ? `<p class="ar-note">The server did not answer just now. You see the clan as it was at ${clock(v.now, {})}.</p>` : ''}</div>`;
}
addEventListener('hashchange', cupRead);
addEventListener('rf-clan', () => { if (!busy && document.querySelector('.v-clan') && !document.querySelector('.modal')) G.render(); });

// ---------- hands ----------
const NEWS = (r: object) => { if (refused(r)) { G.toast(r.error, 'warn'); return false; } return true; };
export function bindShared(root: HTMLElement) {
  const on = (s: string, f: () => void) => { const b = root.querySelector<HTMLButtonElement>(s); if (b) b.onclick = f; }, v = lastView();
  on('#cl-again', () => { sfx('tap'); void refresh(); }); if (!v) return;
  /** One question at a time; the page waits with it. */
  const once = async (f: () => Promise<void>) => { if (busy) return; busy = true; root.setAttribute('aria-busy', 'true'); try { await f(); } finally { busy = false; G.render(); } };
  on('#cl-how', () => { sfx('tap'); howSheet(v); });
  on('#cl-work', () => { sfx('tap'); workSheet(v.work, w => void once(async () => { if (NEWS(await call('work', { work: w }))) sfx('good'); })); });
  on('#cl-goal', () => { sfx('tap'); if (v.goal) goalSheet(v.goal.id, g => void once(async () => { if (NEWS(await call('goal', { goal: g }))) sfx('good'); })); });
  on('#cl-gift', () => void once(async () => { const g = giftCost(); if (G.S.gold < g || lastView()!.me.gift) return; const r = await call('gift'); if (!NEWS(r)) return; if (!(r as { gave?: boolean }).gave) return; G.S.gold -= g; giftInf(); G.save(); sfx('coin'); track('clan_gift', { gold: g }); G.toast(`The stores thank you: +${giftWorth(v.kind)} influence.`, 'ok'); }));
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b => b.onclick = () => { if (takeStep(+b.dataset.step!)) { sfx('good'); track('clan_prize', { at: +b.dataset.step! }); } G.render(); });
  root.querySelectorAll<HTMLButtonElement>('[data-bout]').forEach(b => b.onclick = () => void once(() => watch(+b.dataset.bout!)));
  root.querySelectorAll<HTMLButtonElement>('[data-heart]').forEach(b => b.onclick = () => { b.classList.toggle('on'); sfx('tap'); void once(async () => { if (NEWS(await call('heart', { who: b.dataset.heart!, t: +b.dataset.t! }))) track('clan_heart', {}); }); });
  bindSay(root); on('#cl-copy', () => void invite(v)); on('#cl-strike', () => void strike());
}
/** `late`: the server was asked first, so a browser may no longer let the page share by itself. */
async function invite(v: View, late = false) {
  const url = inviteLink(v.code), text = tr('Join my clan in Riftforge.'); track('clan_invited', { way: typeof navigator.share === 'function' ? 'share' : 'link' });
  if (typeof navigator.share === 'function') { try { await navigator.share({ text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); G.toast('The invitation is copied. Send it to a friend.', 'ok'); } catch { G.toast(late ? 'Your clan is open. Press “Invite a friend” to send the link.' : url, 'warn'); }
}
async function strike() {
  if (busy) return; busy = true; const n0 = net()!, id = n0.start && Date.now() - n0.start.t < 8 * 60e3 ? n0.start.id : nonce(), before = lastView()!.me.inf;
  try {
    n0.start ??= { id, t: Date.now() }; if (n0.start.id !== id) n0.start = { id, t: Date.now() }; G.save();
    const first = await call('begin', { id }); if (!refused(first) || first.code !== 'offline') delete n0.start; if (!NEWS(first)) return; grow73('strikes'); G.save(); // a lost answer: the next tap asks for the same strike
    const us = ring(), v = lastView()!, b = bossOf(v.week), pow = ringPower(), usual = usualStrike(us, pow), max = Math.round(v.size * usual), left = Math.max(1, Math.round(max * (1 - v.worn))), k = netWork('drums') ? 1.1 : 1; let share = 0, dealt = 0, sent: Promise<void> = Promise.resolve();
    await battle5(us, { name: b.name, pic: b.pic, power: bossPower(pow, us.length), max, left, limit: STRIKE_SECONDS }, { giveUp: 'The strike is spent, and what your squad has done so far counts.', over: (won, _l, d) => { dealt = Math.round(d * k); share = Math.min(2, dealt / usual); sent = sendHit(id, share, won); } });
    await sent; const now = lastView()!; track('clan_strike', { share: +share.toFixed(2), day: Math.floor(netDay()), shared: true });
    if (net()?.todo.some(q => q.b.id === id)) return G.toast('The server has not answered yet. Your strike will be sent again in a moment.', 'warn');
    setTimeout(() => strikeResult(b.name, { dealt, inf: now.me.inf - before, drums: k > 1, before: v.worn, after: now.worn, left: STRIKES - now.me.strikes, prize: STEPS60.some(s => netReady(s.at)) }, () => void strike()));
  } finally { busy = false; G.render(); }
}
/** A fight of the cup, step for step as the server counted it. */
async function watch(i: number) {
  const r = await bout(i), v = lastView()!; if (!NEWS(r) || refused(r)) return; if (r.v !== RULES) return G.toast('The rules have changed since this fight, so it cannot be shown again. The cup keeps its result.', 'warn'); const b = board(v), name = (w: string) => { const s = seatOf(v, w); return s === -1 ? 'You' : b.name(s); };
  await battle5(r.A, { name: esc(name(r.b)), guild: '', m: 1, stake: 0, power: 0, list: r.B.map(e => ({ hid: e.hid!, def: { cls: e.cls, name: e.name }, power: e.power, guard: e.guard, mark: e.mark })) } as never, { giveUp: '', replay: { rnd: roll(r.seed), name: name(r.a), won: r.won === r.a }, over() {} });
}
function howSheet(v: View) {
  sheet('clhow', () => `${closeBtn()}<div class="sh16-body cl-how"><h2>A week in the clan</h2><dl>${howRows(v.kind, 'The cup of nine, fought at set hours by the squads as they are then. One loss and you are out. The winner is chief for a week.', `<ul class="cl-hours">${[0, 1, 2, 3].map(r => `<li><span>${ROUNDS[r]}</span><b>${when(v, r)}</b></li>`).join('')}</ul>`)}<dt>Empty places</dt><dd>The game leads them until friends come. A newcomer can join on any day.</dd></dl>
    <label class="g111-open"><input type="checkbox" data-openbase ${G.S.flags.openBase ? 'checked' : ''}><span><b>Guests may see my base</b><small>People of the clan can look at your buildings, and change nothing.</small></span></label>
    ${netDay() >= CUP_DAY && !v.quiet ? '<p class="ar-note">Nobody leaves a clan during its cup. You can go from Monday.</p>' : '<button class="btn ghost" data-leave>Leave this clan</button>'}</div>`, m => {
    const o = m.querySelector<HTMLInputElement>('[data-openbase]')!; o.onchange = () => { sfx('tap'); o.disabled = true; void openBase(o.checked).then(() => { o.disabled = false; o.checked = !!G.S.flags.openBase; }); };
    const b = m.querySelector<HTMLButtonElement>('[data-leave]'); if (b) b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Leave, and lose this week’s influence'; return; } b.disabled = true; const e = await leave(); if (e) { G.toast(e, 'warn'); b.disabled = false; return; } sfx('tap'); m.querySelector<HTMLButtonElement>('[data-close]')?.click(); G.render(); }; });
}
