import { hallAt, warmHall } from './halls';
import { coatAt, HEART_WORLD, keepFor, LAST_WORLD, payMul, systemOf, WORLDS, worldArt } from './worlds';
import './fonts.css';
import { heroUrl } from './herourl';
import './style.css';
import { crisp } from './crisp';
import { dayLeft } from './shop94';
import { goalsSheet, type Bar, type Day } from './goals114';
import { LENT_PAY, lentLeft, monthNow, rhythmDue, rhythmOpen, takeStep, useLent, weekNow, type StepNow } from './rhythm116';
import { landSheet, planSheet, plotSheet, opensHTML, stripHTML, type Goal, type Need, type Opens, type Plan, type Wells } from './grow';
import {
  CHAPTERS, CHEST_ODDS, CLASSES, ELEMENTS, type HeroDef, COMMON_HERO, HERO_POOL, KEY_LIMIT_PER_WALLET, ORE_ODDS,
  RARITY, RARITY_COLOR, kindName, oreName, TIER, TIER_COLOR, slotName, SlotName, RECIPES, RIFTS, BUILDINGS, B_MAX, bGold, bDust, bOre, bTime, POWERS, type BId, type El, type HeroClass, type Rarity,
  LAND,
  shortName, HEROES,
} from './data';
import { avatarImg, bindLooks, crest, CREST_COL, frameTier, guildName, level, levelProgress, playerName, profileView, TIER_VALUE } from './guild';
import { connectWallet, devnetBalance, disconnectWallet, shortAddr } from './wallet';
import { buyKeyOnDevnet, DEVNET_KEY_PRICE } from './chain';
import { duckMusic, hushCue, sfx, setMuted, isMuted } from './sound';
import { play, type Tune } from './music';
import { air, type Air } from './air';
import { bindSoundSet, muteBtn } from './soundset';
import { track } from './analytics';
// v16 economy: energy, Minisol, upgrades, gifts and sent raids live in their own modules (see econ.ts).
import { ART, foeArt, heroArt, heroCut, img, itemImg, matImg } from './cards';
import { photoSrc } from './photos';
import { climb, initAnswers, rise } from './answer69';
import { hallStep, levelHero, showPower } from './levelup69';
import { ICON, TABS, TAB_NAME, svg, type Tab } from './icons';
import { faceImg } from './avatars';
import { toast, type Gain } from './notices';
import { runSetup, type HallPick, type RunDeps, type RunMode } from './runsetup';
import { anchorGold, farFoes, farMarks, farOpen, farWin, farWorld, type FarWon } from './far81';
import { askOf, face73, foesOf73, grow73, halls73Open, halls73, hallsOf, ready73, winSeal } from './halls73';
import { keepPicture, roomBg, roomPicture, roomSrc, type Room } from './rooms47';
import { boltIcon, glassIcon, resIcon } from './econ';
import { bookView, faqView, storyView } from './pages';
import { strikeCol, strikeOn } from './strike109';
import { bagBest, wishWaits } from './shop94';
import { chance, drawPiece, hammer, PINCH, SET, SET_AT, type Strike } from './recipes100';
import { checkPages } from './notebook';
import { nightNote } from './night';
import { S, dayKey, localDay, newDay, sameDay, WEEK_AHEAD, pick, rnd, save, saveText, putSave, peekSave, tabAsleep, type Daily, type Hero, type Item, uidGen } from './state';
import { type Reward, setCtx, costN, fmtN, fmtLeft, effectLine, BUILD_WHAT, chips, talent } from './econ';
import { giveShards, KEY_SHARDS, keysHeld, room, sayMoved, SHARD_DUST, SHARD_PIC, shards, shardsText } from './keys62';
import { countRun, freshest, payOf, restLine } from './rest62';
import { emberCost, LEGEND_GLASS, burnOre, oreFor, oreWorth, stoke, STOKE, stokesLeft, dustMul as slowDust } from './econ55';
import { bindPurse, openPurse, purseHTML, purseInit } from './purse55';
import { energyPill, tickEnergy, refreshEnergy, energy, energyCap, canRun, spendEnergy, addEnergy, msUntil, energySheet, costOf, RUN_COST, SHORT_COST } from './energy';
import { premiumSheet, glassBalance, spendGlass, grantGlass } from './premium';
import { artsOf, TIER_POW } from './skills';
import { raiseReady } from './skillview';
import { rollSheet } from './holder';
import { flameReady, openPyre } from './pyre';
import { chestWeight, isLegend, LEGENDS, REST } from './legends';
import { skillLine } from './skillview';
import { clanRun, workOn } from './clanhall60';
import { weekWaits } from './week102';
import { calledDoor } from './clanhall61';
import { readInvite, refresh as askClan, shared as inShared } from './clannet';
import { clanDeep } from './deep108';
import { deepHeld, held as heldFor, ladderHTML } from './endless';
import { depthAt } from './survival60';
import { melt, meltBtn, meltFor, meltHTML, meltText } from './refine';
import { perkOf } from './perks';
import { prizeInit } from './prizes';
import { musterMark, musterOpen, musterRun, musterSheet } from './muster';
import { landGold, landPower } from './tales65';
import { bastionGold } from './bastion111';
import { calling65, roadStep } from './lands65';
import { addDeed, flamePower, flamesOf, titleOf } from './flames';
import { inBand, madePower } from './gearpower';
import { lack } from './lack100';
import { HEAT_MAX } from './temper100';
import { gearCheck, heroStats, itemPower, upgradesSheet } from './upgrades';
import { spinReel } from './reel';
import './chest27.css';
import './v27.css';
import './v28.css';
import { giftSheet, giftsReady, grant, saysOf } from './gifts';
import { MARK_EVERY, MARK_MAX, markOf } from './marks70';
import { bindRaids, mapView, meetRaid, onRaid, pickRift, raidInit, raidOpen, raidsOut, raidsPlain, raidsReady, tickRaids } from './raids57';
import { toFifty } from './move158';
import { floorRooms, HALF_WAY, needPower, REACH_OPEN, REACH_TIMES, roomKind } from './rooms';
import { ARM_BASE, ARM_BONUS, ARMS_CLS, ARSENAL, armIcon, armKey, armTier, canWear, foundArms } from './arsenal';
import './v26.css';
import './p10.css';
import './forge35.css';
import './chest35.css';
import { forgeHtml, bindForge, strikeGame, forgedHtml, playForged, fire, mix, type ForgeCtx } from './forge35';
import './dock31.css';
import './pair36.css';
import './story36.css';
import './up37.css';
import './v40.css';
import './v42.css';
import './v44.css';
import './v46.css';
import './v47.css';
import './v51.css';
import './v52.css';
import './v53-crypto.css';
import { leaving, openRecord } from './ledger';
import { bindSaveBox, codeDue, codeSheet, haveSheet, openCloud } from './save71';
import { askDue, askHTML, bindAsk, wordSheet, tellLine } from './word72';
import { five, guardPower, squadPower } from './five59';
import { bindSettings } from './settings59';
import { openScene } from './scene103';
import { watchBack, type Got } from './back103';
import { walletSheet } from './wallet103';
import { offerFirstAge } from './recordsheet';
import './v53-gamedev.css';
import './v53-story-heroes.css';
import './v53-story-lead.css';
import './v53art.css';
import './v53-story-events.css';
import { isLent, letterIcon, letterWaits, openLetters, postOpen } from './letters';
import { note } from './chronicle';
import './v53-blogger.css';
import './bar56.css';
import './tidy84.css';
import './light85.css';
import './calm89.css'; // v89: simpler hero cards, a calmer fight
import { points, startHands } from './hand91';
import './super92.css'; // v92: the superpower's forged button
import './sign91.css'; // v91: a hero's rarity at a glance
import './rounds93.css'; // v93: rounds 8 on
import './depth97.css'; // v97: one light, one lift, one press
import './fit105.css'; // v105: words that did not fit on a small phone
import './tidy123.css'; // v123: sheets that squeezed their words
import './rooms158.css'; // v158: six chests on the rail, the pages of a floor's tale
import './share';
import { watchLine } from './line105';
import { bindTitle, titleHTML } from './title53';
import { storyPlayer, isRead, storyPoster } from './storyplayer';
import { riftScreen, bindRift, type RsModel, type RsFloor, type RsChest, type RsSide, type RsDeps } from './riftscreen';
// v16 screens: Market, Heroes and Inventory grids, the Vault hall and Neighbours (see ctx.ts).
import { G, type Ctx as Ctx16 } from './ctx';
import { marketView as marketView16, bindMarket } from './market';
import { wayBack } from './squad59';
import { heroesView, bindHeroes, openGear, showInventory, showSquad, openHero } from './heroes-grid';
import { bindVault, chestCounts, enterTemple, lookAt, nextOnAltar, templeInit, vaultView } from './vaulthall';
import { askHero, takeIn, tooMany, waiting } from './calling';
import { strikeSeal } from './reveal53';
import { dayOver, hires } from './hire';
import { openPost, postRow, postsInit, works } from './posts';
import { relicReady, relicsView, bindRelics, relicCount, relicNew, relicPower, relicGoldPct, relicDustPct, runRelics, grantRelics, rollRelic, relicImg, relicPowerOf, RELICS } from './relics';
import { tideOf, twistOf } from './twists';
import { arenaView, bindArena, lookOn, sealPower, type ArenaDeps } from './arena55';
import { bindPlaces, placesHTML, placesView, toClan } from './places84';
import { addLight, myRank, nextPlace, seasonOpen, seasonStar, winGlass, tributeReady } from './season';
import { refreshSheet } from './grid';

// ---------- progression ----------
const XP_FOR = { forge: 20, recipe: 60, raid: 40, chest: 30, win: 25 } as const;
/** Every way to earn guild XP goes through here, so no guild level is ever reached without its key. */
function addXp(n: number) {
  const before = level(); S.xp = (S.xp ?? 0) + n; const up = level() - before;
  if (up > 0) { const got = giveShards(up).shards; setTimeout(() => toast(got > 1 ? `Base level ${level()}. You get ${got} key shards.` : got ? `Base level ${level()}. You get a key shard.` : `Base level ${level()}.`, 'epic'), 600); }
}
function gainXp(kind: keyof typeof XP_FOR, pay = 1) {
  addXp(Math.round(XP_FOR[kind] * pay));
  const d = rollDay(), k = kind === 'recipe' ? 'forge' : kind; d.done[k] = (d.done[k] ?? 0) + 1;
}
// Keys you hold: bought keys (tradeable at launch) plus Guild keys earned in play (bound to you).
const keyCount = () => S.keys + (S.bkeys ?? 0);
// v13: all three can be done inside runs (rooms and offers) plus one strike at the Furnace.
// v51: a pool of nine. Each day has one task of the Rift, one of a fight elsewhere and one of the workshop, and only from places that are open.
interface Task { k: string; n: number; /** v114: one word under its picture */ w: string; t: string; kind: 0 | 1 | 2; /** where it is done */ to: Tab | 'endless' | 'raid'; open?: () => boolean }
const TASKS: Task[] = [
  { k: 'rooms', n: 30, w: 'Rooms', t: 'Clear 30 rooms', kind: 0, to: 'rift' }, { k: 'elite', n: 4, w: 'Elite', t: 'Clear 4 elite rooms', kind: 0, to: 'rift' }, { k: 'mini', n: 2, w: 'Guardians', t: 'Beat 2 guardians of any rank', kind: 0, to: 'rift' },
  { k: 'duel', n: 1, w: 'Arena win', t: 'Win a fight in the arena', kind: 1, to: 'arena' }, { k: 'waves', n: 4, w: 'Survival', t: 'Hold out 4 minutes in Survival', kind: 1, to: 'endless', open: () => endlessOpen() }, { k: 'raid', n: 1, w: 'Raid', t: 'Bring a raid home', kind: 1, to: 'raid', open: () => bl('gate') > 0 },
  { k: 'forge', n: 1, w: 'Forge', t: 'Forge 1 item', kind: 2, to: 'forge' }, { k: 'lvl', n: 1, w: 'Hero level', t: 'Raise a hero by a level', kind: 2, to: 'squad', open: () => isOpen('squad') && S.heroes.some(h => (h.lvl ?? 1) < lvlCap()) }, { k: 'chest', n: 1, w: 'Chest', t: 'Open a chest', kind: 2, to: 'chests', open: () => canOpenKind('hero') || S.chests > 0 },
];
/** Today's three, picked once a day. */
function dayTasks(): Task[] {
  const d = rollDay();
  if (!d.tasks) { const r = seeded(`tasks-${d.day}`), old = Object.keys(d.done).length > 0; d.tasks = old ? ['rooms', 'duel', 'forge'] : ([0, 1, 2] as const).map(k => { const p = TASKS.filter(t => t.kind === k && (!t.open || t.open())); return p[Math.floor(r() * p.length)].k; }); save(); }
  return d.tasks.map(k => TASKS.find(t => t.k === k)!).filter(Boolean);
}
/** What the three pay: it grows with the guild, so it is still worth a look at level 20. */
const taskGift = () => ({ key: 1, gold: 60 + 20 * level(), dust: 10 + 2 * level() });
// v69: a finished task pays a fifth of the gold and dust at once; the rest and the key shard still ask for all three. The day pays what it paid before.
const taskPart = () => { const g = taskGift(); return { gold: Math.round(g.gold / 5), dust: Math.round(g.dust / 5) }; }, partReady = (t: Task) => { const d = rollDay(); return !d.paid && (d.done[t.k] ?? 0) >= t.n && !d.got?.includes(t.k); };
const taskRest = () => { const g = taskGift(), p = rollDay().part; return { key: g.key, gold: Math.max(0, g.gold - (p?.gold ?? 0)), dust: Math.max(0, g.dust - (p?.dust ?? 0)) }; }; // what was really paid is taken off, so a base level gained between two parts loses nothing
/** v100: the Legendary piece to temper next: worn ones first, and of those the least tempered. */
const hotItem = () => S.items.filter(i => i.rarity === 3 && (i.heat ?? 0) < HEAT_MAX && !listed(i.id)).sort((a, b) => +worn(b.id) - +worn(a.id) || (a.heat ?? 0) - (b.heat ?? 0))[0];
const taskLack = () => lack({ level: level(), keepEl: bDef('keep').el, have: oreHave });
/** v70: once a day a task the player does not like is changed for another of its kind. */
const swapFor = (t: Task) => { const d = rollDay(); return d.swap || d.paid || (d.done[t.k] ?? 0) >= t.n ? undefined : TASKS.find(x => x.kind === t.kind && x.k !== t.k && !d.tasks?.includes(x.k) && (d.done[x.k] ?? 0) < x.n && (!x.open || x.open())); };
const doTask = (k: string, n = 1) => { if (n > 0) { const d = rollDay(); d.done[k] = (d.done[k] ?? 0) + n; } };
// v16: the daily gift ladder moved to gifts.ts (DAILY).
function rollDay(): Daily {
  const today = dayKey(), d = S.daily;
  if (d && sameDay(d, 'day')) return d; sameDay(S, 'graceAt');
  // v51: one missed day in seven is forgiven, so an evening away does not cost the whole road
  const y = localDay(Date.now() - 864e5), y2 = localDay(Date.now() - 2 * 864e5), kept = d?.day === y2 && (S.graceAt ?? '') < localDay(Date.now() - 7 * 864e5); if (kept) S.graceAt = today;
  S.daily = { day: today, streak: d && (d.day === y || kept) ? d.streak % 7 + 1 : 1, gift: false, done: {}, paid: false, ...(kept ? { kept } : {}) };
  save(); return S.daily;
}
const dailyAllDone = () => dayTasks().every(t => (rollDay().done[t.k] ?? 0) >= t.n);
// v36 (owner): gear belongs to each hero. Four slots (weapon, armour, amulet, tool); a piece is worn by one hero at a time,
// and a trade weapon only by its trade. Saves from v20-v35 had one set for the whole guild: it goes to the hero who leads.
const SLOTS = ['weapon', 'armor', 'amulet', 'tool'] as const;
// v100: a piece from before the bands keeps every point of its power: a strong one moves up a rarity, a weak one is raised to its rarity's floor
for (const i of S.items) if (inBand(i) && i.cls) { i.name = ARSENAL[i.cls][i.rarity]; i.icon = armIcon(i.cls, i.rarity); }
const wearerOf = (id: string) => S.heroes.find(h => h.gear && Object.values(h.gear).includes(id));
const worn = (id: string) => !!wearerOf(id);
const takeOff = (id: string) => { for (const h of S.heroes) for (const k in h.gear) if (h.gear[k] === id) delete h.gear[k]; };
function equip(h: Hero, i: Item) { if (!canWear(i, h) || listed(i.id)) return false; takeOff(i.id); (h.gear ??= {})[i.slot] = i.id; return true; }
/** Heroes free to go into the Rift, strongest first, and the one picked to go. */
const runPool = () => S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a));
const leadHero = () => { const p = runPool(); return p.find(h => h.id === S.hold?.last) ?? p[0]; };
/** How short a hero is of a floor's power, 1 = enough (rooms.ts NEED). The run makes foes that much tougher. */
const teamShort = (d: number, team: number) => Math.max(1, needPower(d) / Math.max(1, team));
/** The hero whose gear is on the Gear screen: the last one picked there, else the one who leads. */
const gearHero = () => S.heroes.find(h => h.id === S.flags.gearHero) ?? leadHero() ?? S.heroes[0];
const kit = (h: Hero | undefined = gearHero()) => (h ? (h.gear ??= {}) : {});
/** Power a level adds, by tier: rare heroes grow several times faster, which is what the deep floors ask for. */
const GROW = [2, 3, 4, 6, 8];
const growOf = (h: { rarity: number }) => GROW[h.rarity] ?? 2;
const foundArm = (i: { cls?: HeroClass; rarity: Rarity }) => { if (!i.cls) return false; const k = armKey(i.cls, i.rarity); if ((S.arms ??= []).includes(k)) return false; S.arms.push(k); return true; };
// v16: stat steps add +1 power each, gear levels add to the item's power (upgrades.ts).
const heroPower = (h: Hero) => h.base + (TIER_POW[h.rarity] ?? 0) + growOf(h) * ((h.lvl ?? 1) - 1) + heroStats(h).power + relicPower() + ARM_BONUS * foundArms(S.arms, h.cls) + (S.ember ?? 0) + sealPower(h.id) + flamePower(h) + guardPower(h) + (h.hire ? 0 : landPower(h.hid)) + Math.round(Object.values(h.gear ?? {}).reduce((a, id) => { const it = S.items.find(i => i.id === id); return a + (it ? itemPower(it) : 0); }, 0) * (h.hid === 'bor' ? 1.1 : h.hid === 'zoryana' ? 1.2 : 1));
// Away: on a raid (raids57.ts) or lent out. Away heroes skip runs, the raid squad and the market.
const onExped = (id: string) => onRaid(id) || isLent(id) || leaving(S.heroes.find(h => h.id === id));
/** What opens the two chapters of the Prism and the Spire: the three strongest, as when the numbers were set. */
const topPower = () => top3().reduce((a, h) => a + heroPower(h), 0);
const top3 = () => S.heroes.filter(h => !(S.listings ?? []).some(l => l.ref === h.id) && !onExped(h.id)).sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 3);

const addMat = (el: El, r: Rarity, n = 1) => { const k = `${el}:${r}`; S.mats[k] = (S.mats[k] ?? 0) + n; };
const oreRarity = (boost: number): Rarity => { const x = rnd(); return x < ORE_ODDS[0] - boost * 4 ? 0 : x < ORE_ODDS[1] - boost ? 1 : x < ORE_ODDS[2] - boost / 10 ? 2 : 3; };

// ---------- shell ----------
let tab: Tab = TABS.includes(location.hash.slice(1) as Tab) ? (location.hash.slice(1) as Tab) : 'home';
let installEvt: (Event & { prompt: () => void }) | null = null;
let lastGold = S.gold;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e as typeof installEvt; render(); });
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no vibration */ } };

const app = document.querySelector<HTMLDivElement>('#app')!;

// v18: toasts queue and show one at a time (several at once stacked over the screen title).

const chapterOpen = (id: string) => ({
  night: true, charge: holdState().runs > 0, firstcraft: S.items.length > 0, firstraid: !!S.flags.raid, lanterns: !!S.flags.squad,
  heart: !!S.flags.chest, prism: topPower() >= 30, spire: topPower() >= 110, well: (S.bld?.keep ?? 0) >= 6,
  edge: (holdState().rooms?.[1] ?? 0) >= 10 || holdState().depth > 1, ground: (S.bld?.keep ?? 0) >= 3, bottom: holdState().depth >= 10,
  breach: (holdState().rooms?.[1] ?? 0) >= floorRooms(false) || holdState().depth > 1, foundry: holdState().depth >= 5,
  minisol: (S.glass ?? 0) > 0 || !!S.flags.glassSeen, skip: (holdState().rooms?.[10] ?? 0) >= floorRooms(false),
} as Record<string, boolean>)[id];
/** The first run is behind and its free Hero chest is still shut. */
const firstCall = () => !!S.flags.tnPass && !S.called && (S.hchest ?? 0) > 0 && !S.call;
/** v63: ore in hand and nothing forged yet. The first gear comes before a new chapter or the arena calls, up to the sixth run. */
const gearFirst = () => !!S.flags.staged && !S.items.length && holdState().runs < 6 && canForge();
function checkChapters() {
  if ((S.glass ?? 0) > 0 && !S.flags.glassSeen) S.flags.glassSeen = true;
  if (S.flags.gate && !holdState().runs) return; // v43: nothing calls a new player away before their first run; the chapter is told after it
  if (tab === 'home' && halls73Open() && S.flags.season !== halls73().no) { // v96: a new season says so once, with the way in; the first one a base sees starts quietly
    const no = halls73().no, first = !S.flags.season; S.flags.season = no; save();
    if (!first) { setTimeout(() => toast(`Season ${no} has begun. Its halls are set to your power.`, 'epic', { wide: true, act: { label: 'Halls', run: () => openSeason() } }), 900); return; }
  }
  checkPages(); // v53: Orindel's notebook
  const nu = CHAPTERS.filter(c => chapterOpen(c.id) && !S.seenCh.includes(c.id));
  if (tab !== 'home') return; // v60: elsewhere the call would lie over the tabs and buttons of the page; it waits
  if (!nu.length || (firstCall() && holdState().runs < 3) || gearFirst()) return; // the first hero of the ten thousand comes before the next chapter
  S.seenCh.push(...nu.map(c => c.id)); save();
  if (holdingToasts && nu.length === 1 && nu[0].id === 'skip') return; // the floor 10 result offers it with its own Read button
  setTimeout(() => toast(nu.length > 1 ? `${nu.length} new chapters. First: ${nu[0].title}` : `New chapter: ${nu[0].title}`, 'epic', { pic: storyPoster(nu[0].id), wide: true, act: { label: isRead(nu[0].id) ? 'Read' : 'Listen', run: () => openStory(nu[0].id) } }), 900);
}

// In the desktop stage the game runs in a same-origin frame (boot.ts); keep the address bar's #tab in step.
function syncTopHash() { try { if (self !== top) top!.history.replaceState(null, '', location.hash); } catch { /* not same origin */ } }
function go(t: Tab) {
  if (t === tab) return; wayBack(false);
  if (!isOpen(t)) { toast(`${UNLOCK_WHY[t as Gated] ?? 'Reach room 10 on floor 1'} to open this.`, 'ok', { now: true, pic: LOCK_PIC[t] ?? '/img/v44/dock-rift.webp?v=1' }); return; }
  if (tab === 'home' && coachVisit) { coachVisit = false; try { sessionStorage.setItem('rf-coach', '1'); } catch { /* storage */ } }
  if (t === 'profile') document.documentElement.dataset.from = tab; tab = t; pickRift(null); if (t === 'chests') enterTemple(); history.replaceState(null, '', '#' + t); syncTopHash();
  if (t === 'story') { S.flags.readCh = S.seenCh.length; save(); } sfx('tap'); track('tab_viewed', { tab: t });
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<unknown>; finished: Promise<unknown>; skipTransition(): void } };
  if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const vt = doc.startViewTransition(() => render());
    // while the pages cross over, the browser gives every touch to the page itself: a quick second tap still finds its button
    vt.ready.catch(() => 0);
    const late = (e: MouseEvent) => { if (e.target !== document.documentElement) return; vt.skipTransition(); vt.finished.catch(() => 0).then(() => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.dock button'); b?.focus({ preventScroll: true }); b?.click(); }); };
    document.addEventListener('click', late); vt.finished.catch(() => 0).then(() => document.removeEventListener('click', late));
  }
  else render();
  window.scrollTo({ top: 0 });
}

let renderDue = 0;
/** v105: a new player goes from the title straight into the first fight, so no page is drawn under the two and its pictures do not stand in the fight's way. */
let bare = !S.intro && !S.hold?.runs;
function render() {
  if (bare) return;
  // a strike is under way: the page stays as it is until the piece is made
  if (document.querySelector('.fg-duel')) { clearTimeout(renderDue); renderDue = window.setTimeout(render, 600); return; }
  milestones();
  const ae = document.activeElement as HTMLElement | null;
  const key = ae && app.contains(ae) ? (ae.id ? `#${ae.id}` : ['data-buy', 'data-side', 'data-lv69', 'data-unlist', 'data-tab', 'data-ore', 'data-make', 'data-rift', 'data-b'].map(a => ae.getAttribute(a) ? `[${a}="${ae.getAttribute(a)}"]` : '').find(Boolean)) : '';
  if (!isOpen(tab)) { tab = 'home'; history.replaceState(null, '', '#home'); }
  renderInner(); placeTune();
  if (newlyOpen.length && !holdingToasts && !(newlyOpen[0] === 'arena' && gearFirst())) { const t = newlyOpen.splice(0); 
    // one notice for each: the card in the Town says it for the Forge and the Temple when the player is there, the line on top everywhere else
    if (t.length > 1) setTimeout(() => toast(`New in the menu: ${t.map(x => TAB_NAME[x]).join(' and ')}.`, 'epic'), 700);
    else { const x = t[0] as Gated, p = x === 'forge' ? 'furnace' : x === 'chests' ? 'vault' : ''; if (!(p && tab === 'home' && S.flags.staged)) { if (x === 'forge' || x === 'arena') { S.flags.due103 = x; save(); } else { if (p && S.flags.staged && !placed().includes(p)) { S.flags.placed = [...placed(), p].join(','); save(); } setTimeout(() => toast(x === 'chests' && !canOpenKind('hero') ? 'The Temple is open. Chests are opened there.' : OPENED[x], 'epic', { act: { label: 'Go', run: () => go(x), still: () => tab !== x && lastStep === x } }), 700); } } } }
  if (S.flags.due103 && !holdingToasts) screenSeen();
  if (S.flags.legendGift && !holdingToasts && tab === 'home') { delete S.flags.legendGift; save(); setTimeout(() => toast('Your Legends reached their full Legendary rarity, free. They are a caste of their own now.', 'epic'), 1500); } // v44: once, for saves made before the Legends
  if (tab === 'home') { startAmbient(); mountTown(); }
  if (key) { try { app.querySelector<HTMLElement>(key)?.focus({ preventScroll: true }); } catch { /* selector */ } }
}
function renderInner() {
  refreshEnergy(); dropStages(app);
  // p10 r2: at most one red dot in the dock, on the most useful tab (a hero chest, then the Town, then Heroes).
  const dotRaw = (t: Tab) => ((t === 'home' && tab !== 'home' && isOpen('home')) && (raidsReady() > 0 || giftsReady() > 0)) || (t === 'chests' && (canOpenKind('hero') || S.chests > 0)) || (t === 'squad' && tab !== 'squad' && betterGear()) || (t === 'market' && isOpen('market') && wishWaits());
  const dotOn = (['chests', 'home', 'squad', 'market'] as Tab[]).find(t => tab !== t && dotRaw(t));
  const dot = (t: Tab) => t === dotOn ? '<b class="dot" aria-hidden="true"></b>' : '';
  const dotWhy = (t: Tab) => t === 'chests' ? 'A chest is ready' : t === 'squad' ? 'Better gear waits' : t === 'market' ? 'A piece from your wish list is here' : giftsReady() > 0 && !raidsReady() ? 'A gift is ready' : 'A raid is home';
  // Only the active tab shows its label; every tab carries an aria-label. Locked tabs (new saves) stay in place as dim locks.
  const arrived = dockTab !== tab; dockTab = tab; // the arch rises only when the player changes place, not on every redraw
  const dockBtn = (t: Tab, label = TAB_NAME[t]) => { const on = t === tab || (t === 'home' && tab === 'clan'), open = isOpen(t), way = open ? null : lockWay(t); // the clan, the guild and the district are reached from the base
    return `<button ${t === 'home' ? 'id="hold"' : `data-tab="${t}"`} class="dt${on ? ' on' : ''}${on && arrived ? ' in' : ''}${open ? '' : ' shut'}" ${on ? 'aria-current="page"' : ''} ${open ? `aria-label="${t === 'home' ? 'Town, your base' : label}${t === dotOn ? `. ${dotWhy(t)}` : ''}"` : `aria-disabled="true" aria-label="${label}, locked${way ? ` (${Math.min(way[0], way[1])} of ${way[1]})` : ''}. ${UNLOCK_WHY[t as Gated]} to open it"`}>${on ? DOCK_ARCH : ''}<i class="dt-ic"><img src="/img/${t === 'arena' ? 'v55' : 'v44'}/dock-${DOCK_IC[t]}.webp?v=1" alt="" width="60" height="60" draggable="false">${open ? dot(t) : `<b class="dt-lock">${svg(ICON.lock, 13)}${way ? `<em>${Math.min(way[0], way[1] - 1)}/${way[1]}</em>` : ''}</b>`}</i><span aria-hidden="true">${label}</span></button>`; };
  const lead = top3()[0];
  const backTo: Tab = 'home';
  app.innerHTML = `
  <header class="hud">
    <button class="profile-chip" data-tab="profile" aria-label="${guildName()}, base level ${level()}. Open profile">
      <span class="pc-ava fr-${frameTier()}" style="--p:${levelProgress() * 100}">${avatarImg(lead)}<b>${level()}</b></span>
      <span class="pc-txt"><b>${guildName()}</b><small>Base level ${level()}</small></span></button>
    <div class="res">
      ${purseHTML(lastGold)}
    </div>
    <div class="hud-r">
      ${muteBtn('', 'mute')}
      ${installEvt ? `<button class="btn ghost sm" id="install">Install</button>` : ''}
      ${S.wallet ? `<button class="btn ghost sm" id="wallet" aria-label="Wallet ${shortAddr(S.wallet)}. Disconnect">${svg(ICON.wallet, 18)}<span>${shortAddr(S.wallet)} <em id="bal"></em></span></button>` : `<button class="btn sm teal" id="wallet" aria-label="Connect wallet">${svg(ICON.wallet, 18)}<span>Connect wallet</span></button>`}
    </div>
  </header>
  ${VIEW_ROOM[tab] ? roomBg(VIEW_ROOM[tab]!) : ''}
  <main class="view v-${tab}">${DOCK_TABS.includes(tab) || tab === 'clan' ? '' : `<button class="back" data-tab="${backTo}">${svg('<path d="M15 5l-7 7 7 7"/>', 18)}${TAB_NAME[backTo]}</button>`}${{ rift: riftView, market: marketView, home: homeView, profile: () => profileView(top3()[0]), map: mapView, forge: forgeView, squad: squadView, chests: chestsView, book: bookView, story: () => storyView(chapterOpen), faq: faqView, relics: relicsView, arena: () => arenaView(), clan: placesView }[tab]()}${['home', 'rift', 'forge', 'chests', 'profile'].includes(tab) ? '' : tellLine()}</main>
  <nav class="dock d31" aria-label="Main"><div class="d31-in">${inDock().map(t => t === 'rift' ? dockBtn(t, 'Rift') : t === 'home' ? dockBtn(t, 'Town') : t === 'chests' ? dockBtn(t, 'Temple') : dockBtn(t)).join('')}</div></nav>`;
  bind();
  const goldEl = document.getElementById('gold'); if (goldEl && S.gold !== lastGold) countUp(goldEl, lastGold, S.gold);
  lastGold = S.gold;
  if (S.wallet) devnetBalance(S.wallet).then(b => { const e = document.getElementById('bal'); if (e && b !== null) e.textContent = `${b.toFixed(2)} SOL`; });
  checkChapters();
}

function countUp(el: HTMLElement, from: number, to: number) {
  const t0 = performance.now();
  el.parentElement?.classList.add('bump');
  const step = (t: number) => { const k = Math.min(1, (t - t0) / 600); el.textContent = fmtN(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); else el.parentElement?.classList.remove('bump'); };
  requestAnimationFrame(step);
}


// ---------- v13: unlock over time ----------
// New saves (flags.gate) open the screens one by one as the player meets them; saves from before v13 see everything.
type Gated = 'squad' | 'forge' | 'chests' | 'arena';
const UNLOCK_WHY: Partial<Record<Tab, string>> = { arena: 'Finish three runs in the Rift', clan: 'Finish three runs in the Rift', squad: 'Call a new hero from the Hero chest', forge: 'Bring back ore and finish two runs', chests: 'Win your first chest', home: 'Drive back the first guardian in room 10', map: 'Drive back the first guardian in room 10', market: 'Drive back the first guardian in room 10' };
const newlyOpen: Tab[] = []; let lastStep: Tab | '' = ''; // the newest one: an older notice steps back for it
let holdingToasts = false; // true while a run's result is on screen
/** v55: one new screen at a time: the Temple with its free chest, Heroes with the first new hero, the Forge after a second run, the arena after a third. */
const STEPS: Gated[] = ['chests', 'squad', 'forge', 'arena'];
const newHero = () => S.heroes.some(h => h.born) || ((S.called ?? 0) > 0 && !S.call);
function unlockNow(t: Gated) {
  const hs = holdState();
  // Heroes also open after two falls or three runs, so a stuck player always has a way to more power.
  return t === 'squad' ? newHero() || (hs.fails ?? 0) >= 2 || hs.runs >= 3
    : t === 'forge' ? S.items.length > 0 || (!!S.flags.oreRun && hs.runs >= 2) : t === 'arena' ? hs.runs >= 3
    : S.chests > 0 || (S.hchest ?? 0) > 0 || !!S.call || !!S.flags.chest || keyCount() > 0;
}
/** Opens the next one, at most one for a run; a new hero opens Heroes at once. A guild from before v55 gets all it had at once. */
function openStep() {
  const runs = S.hold?.runs ?? 0, old = S.flags.step55 === undefined && runs > 0; // a base from before
  if (old) for (const k of ['gift', 'grow', 'post', 'patrol', 'quick', 'tasks', 'today']) S.flags[`s-${k}`] = true;
  if (S.flags.step55 === undefined && !old) S.flags.step55 = 0;
  for (const t of STEPS) if (!S.flags[`u-${t}`] && unlockNow(t) && (old || S.flags.step55 !== runs || (t === 'squad' && newHero()))) { S.flags[`u-${t}`] = true; newlyOpen.push(t); lastStep = t; if (!old) { S.flags.step55 = runs; save(); return; } }
  if (old) { S.flags.step55 = runs; save(); }
}
function isOpen(t: Tab): boolean {
  if (!S.flags.gate) return true;
  if (t === 'market') return placeOpen('market'); // v27: the shop sits in the dock from the start; v50: a new base meets it in the Town first
  if (t === 'map') return isOpen('home') && placeOpen('gate');
  if (t === 'clan') return isOpen('home') && isOpen('arena');
  if (!STEPS.includes(t as Gated) || S.flags[`u-${t}`]) return true;
  openStep(); return !!S.flags[`u-${t}`];
}
/** v63: the dock of a new base holds what is open and one lock, the place that opens next. All seven stand there by the third run or so. */
function inDock(): Tab[] { const open = new Set(DOCK_TABS.filter(isOpen)), next = (['chests', 'squad', 'forge', 'arena', 'market'] as Tab[]).find(t => !open.has(t)); return DOCK_TABS.filter(t => open.has(t) || t === next || t === tab); }
/** v103: how far the way to a shut screen is, where it can be counted. */
const lockWay = (t: Tab): [number, number] | null => t === 'forge' ? S.flags.oreRun ? [holdState().runs, 2] : null : t === 'arena' ? [holdState().runs, 3] : t === 'market' ? [roomsOn1(), 10] : null;
const LOCK_PIC: Partial<Record<Tab, string>> = { squad: '/img/v44/chest-hero-s.webp?v=1' };
/** What the one notice says about a screen that has just opened. */
const OPENED: Record<Gated, string> = { chests: 'The Temple is open. A free Hero chest waits there.', squad: 'Heroes is open.', forge: 'The Forge is open.', arena: 'The arena is open.' };
/** v55: a shortcut comes once there is something behind it, and then it stays. */
function met(key: string, now: boolean) {
  if (S.flags.step55 === undefined) openStep();
  if (!S.flags.staged || S.flags[`s-${key}`]) return true; if (!now && (S.hold?.runs ?? 0) < 6) return false;
  S.flags[`s-${key}`] = true; save(); return true;
}
const endlessOpen = () => !S.flags.gate || holdState().depth >= 3;
// v26: the Deep run, one very hard 50-room run, opens once floor 1 is cleared. It is fought two floors below the
// deepest open floor (foes that much tougher) and pays like that floor; a full clear gives two guild chests.
const deepOpen = () => holdState().depth >= 2;
const deepDepth = () => openWorlds() + 2;
// The coach bubble in Town shows on the first visit of a session only.
let coachVisit = false;
const coachSeen = () => { try { return sessionStorage.getItem('rf-coach') === '1'; } catch { return false; } };

// ---------- home ----------
let showIdx = 0;
interface Step { text: string; sub: string; tab: Tab | 'hold'; ring?: string; inv?: boolean }
function nextStep(): Step {
  const matCount = Object.values(S.mats).reduce((a, b) => a + b, 0);
  if (!S.hold?.runs) return { text: 'Start your first run', sub: 'Something climbs out of the Rift.', tab: 'hold' };
  const ready = S.builds?.find(b => Date.now() >= b.ends);
  if (ready) return { text: `${bDef(ready.id).name} is ready`, sub: 'Tap it to finish the upgrade.', tab: 'home', ring: ready.id };
  if (!S.items.length && canForge()) return { text: 'Forge your first gear', sub: 'Ore is for the Forge. Gear makes your hero stronger in every run.', tab: 'forge' };
  if (canOpenKind('hero')) return { text: 'Open your Hero chest', sub: waiting() ? 'The hero inside has been waiting for you.' : 'One hero of the ten thousand comes out, and stays.', tab: 'chests' };
  if (S.chests > 0) return { text: gearCh() ? 'Open your Gear chest' : 'Open your Resource chest', sub: 'You won it. It needs no key.', tab: 'chests' };
  if (rollDay().paid === false && dailyAllDone()) return { text: 'Claim today\'s reward', sub: `All three tasks are done: a key shard, ${taskGift().gold} gold and ${taskGift().dust} dust.`, tab: 'home', ring: 'tasks' };
  { const h = calling65(); if (h) return { text: 'A Marshal waits for you', sub: 'Something on the road home is done.', tab: 'squad' }; }
  if (raidsReady()) return { text: 'A raid is home', sub: 'See what they brought, or who followed them.', tab: 'map' };
  if (energy() >= energyCap()) return { text: 'Start a run', sub: `Energy is full at ${energyCap()}. Start a run before it goes to waste.`, tab: 'hold' };
  const up = (['keep', 'hall', 'furnace', 'tower', 'gate', 'sluice', ...landIds()] as BId[]).find(id => upgradeGate(id).ok);
  if (up) return { text: `${bl(up) ? 'Upgrade' : 'Build'} the ${bDef(up).name.replace('Riftwatch ', '')}`, sub: bDef(up).effect(bl(up) + 1), tab: 'home', ring: up };
  if (!S.flags.raid && placeOpen('gate')) return { text: 'Send a hero on a raid', sub: 'One hero is enough for the first rifts. The day\'s first raid brings a prize.', tab: 'map' };
  if (canForge()) return { text: 'Forge with your ore', sub: `${matCount} pieces wait in the storehouse.`, tab: 'forge' };
  if (canRun()) return { text: 'Start a run', sub: 'Dust for buildings, ore for the Forge.', tab: 'hold' };
  if (!placeOpen('gate')) return { text: 'Rest, or raise the Keep', sub: `Your next run is ready in ${fmtLeft(msUntil())}.`, tab: 'home', ring: 'keep' };
  return { text: raidOpen() ? 'Send out a raid' : 'Raid a farther rift', sub: 'Bigger parties bring better prizes.', tab: 'map' };
}

// ---------- the Riftside ----------
// Buildings stand on eight plots around the Rift. Positions are percent of the painted scene: t = phone portrait, w = wide.
// v8 town: the Keep stands on the raised plaza in the centre; eight plots ring it. Percent of the painted scene: t = phone portrait, w = wide.
const PLOTS: Record<BId | 'market' | 'plot', { t: [number, number]; w: [number, number] }> = {
  keep: { t: [50, 49], w: [50, 47] }, furnace: { t: [50, 30], w: [40, 18] }, hall: { t: [78, 35], w: [58, 18] },
  tower: { t: [82, 49], w: [77, 41] }, gate: { t: [21, 35], w: [26, 34] }, sluice: { t: [79, 61], w: [76, 62] },
  market: { t: [50, 71], w: [61, 79] }, plot: { t: [20, 61], w: [42, 79] },
  // v16 land: the painted (flat) hub has no room for it, so these sit along the lower edge
  armory: { t: [22, 84], w: [12, 80] }, shrine: { t: [78, 84], w: [88, 80] }, workshop: { t: [36, 92], w: [24, 90] }, beacon: { t: [64, 92], w: [76, 90] },
};
// The vault is a side bonus on its own small plot, not the centre of the town.
const VAULT_POS = { t: [13, 49], w: [25, 57] };
const bl = (id: BId) => S.bld![id] ?? 0;
const bDef = (id: BId) => BUILDINGS.find(b => b.id === id)!;
const builders = () => (bl('keep') >= 5 ? 2 : 1);
const building = (id: BId) => S.builds!.find(b => b.id === id);
// v16: Rift charges became energy (energy.ts): cap 20 plus the Wardtower, 5 a delve, 1 back every 12 minutes.
/** v94: seconds are left out from ten minutes up */
const fmtTime = (ms: number) => { const s = Math.ceil(ms / 1000); return s > 3540 ? `${Math.floor(Math.ceil(s / 60) / 60)}\u00a0h ${Math.ceil(s / 60) % 60}\u00a0min` : s >= 600 ? `${Math.ceil(s / 60)}\u00a0min` : s >= 60 ? `${Math.floor(s / 60)}\u00a0min${s % 60 ? ` ${s % 60}\u00a0s` : ''}` : `${s}\u00a0s`; };
// Ore a level needs: n pieces of the building's element at that rarity or better.
function oreHave(el: El, r: Rarity) { let n = 0; for (let x = r; x <= 3; x++) n += S.mats[`${el}:${x}`] ?? 0; return n; }
function takeOre(el: El, r: Rarity, n: number) { for (let x = r; x <= 3 && n > 0; x++) { const k = `${el}:${x}`, t = Math.min(n, S.mats[k] ?? 0); S.mats[k] = (S.mats[k] ?? 0) - t; if (!S.mats[k]) delete S.mats[k]; n -= t; } }
interface Gate { ok: boolean; why: string }
// ---------- v6: identity, building stages ----------
/** side shortcuts drawn with the dock icons (art-src/plaza/icons_side.py) */
const SIDE_IC: Record<string, string> = { Gifts: 'gift', Upgrades: 's-upgrades', Goals: 'r-hammer', Story: 'r-book', Galaxy: '1', Market: 'dock-shop' };
const DOCK_IC: Partial<Record<Tab, string>> = { rift: 'rift', home: 'town', squad: 'heroes', forge: 'forge', chests: 'temple', arena: 'arena', market: 'shop' };
/** the lit tab stands in a pointed arch, like the ones round the Keep, with the Rift behind it */
const DOCK_ARCH = '<svg class="dt-arch" viewBox="0 0 84 112" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dt-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a9db0"/><stop offset=".55" stop-color="#1d5a6b"/><stop offset="1" stop-color="#112f3b"/></linearGradient></defs><path class="a0" d="M5 114V50C5 27 25 13 42 3c17 10 37 24 37 47v64z"/><path class="a1" d="M5 114V50C5 27 25 13 42 3c17 10 37 24 37 47v64"/><path class="a2" d="M12 114V52c0-20 16-32 30-41 14 9 30 21 30 41v62"/></svg>';
let dockTab: Tab | null = null;
const DOCK_TABS: Tab[] = ['arena', 'squad', 'rift', 'home', 'forge', 'chests', 'market'];
const VIEW_ROOM: Partial<Record<Tab, Room>> = { squad: 'heroes', market: 'market', arena: 'arena', profile: 'guild', book: 'guild', story: 'guild', faq: 'guild', relics: 'guild', map: 'guild', forge: 'forge' };
const stageOf = (l: number) => l >= 7 ? 3 : l >= 4 ? 2 : 1;
const STAGE_NAME: Record<BId, string[]> = {
  keep: ['a watch keep', 'a walled keep', 'a crystal citadel'], furnace: ['an open hearth', 'a smithy', 'a foundry'],
  hall: ['a longhouse', 'a banner hall', 'a hall of statues'], tower: ['a lookout', 'a bell tower', 'a beacon spire'],
  gate: ['a timber arch', 'a stone gate', 'a gatehouse'], sluice: ['a single channel', 'a water-wheel sluice', 'a wash-house'],
  armory: ['a weapon store', 'an arsenal', 'a fortified arsenal'], shrine: ['a spirit altar', 'a spirit chapel', 'a spirit cathedral'],
  workshop: ['a rune bench', 'a rune workshop', 'a rune manufactory'], beacon: ['a lamp post', 'a lighthouse', 'a beacon spire'],
};
const marketStage = () => { const l = level(); return l >= 15 ? 3 : l >= 6 ? 2 : 1; };
// Every level shows: the stage art swaps at 4 and 7, the building grows a little inside a stage, and pennants in your crest colour fill the plot curb.
function bldArt(id: BId, l: number) {
  const s = stageOf(l), k = l - [0, 1, 4, 7][s], scale = [0.9, 0.95, 1, 1.03][Math.min(3, k)];
  const flags = [[13, 80], [87, 80], [27, 93], [73, 93]].slice(0, Math.min(4, k + 1))
    .map(([x, y]) => `<svg class="pennant" viewBox="0 0 14 26" style="left:${x}%;top:${y}%"><path d="M1.5 26V1" stroke="#3a2a1a" stroke-width="2"/><path d="M2.5 2h10l-3 4 3 4h-10z" fill="${CREST_COL[crest()[1]]}" stroke="#11141c" stroke-width="1"/></svg>`).join('');
  return `<span class="b-wrap ${l >= B_MAX ? 'max' : ''}" style="--bs:${scale}">${img(`b-${id}-${s}-sm`, 'b-art', '')}</span>${flags}`;
}
const SCAFFOLD = `<svg class="scaffold" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#7a5230" stroke-width="2.6" stroke-linecap="round"><path d="M22 86V30M78 86V30M38 92V24M62 92V24"/><path d="M18 46h64M18 64h64M30 30h44"/></g><g stroke="#d9b98a" stroke-width="1" opacity=".8"><path d="M22 46l16 18M62 46l16 18M38 30l24 16"/></g><path d="M62 24V10h14" stroke="#4a3220" stroke-width="2.4" fill="none"/><path d="M76 10v12" stroke="#d9b98a" stroke-width="1"/><rect x="73" y="22" width="6" height="5" fill="#8a6a40"/></svg><span class="spark s1"></span><span class="spark s2"></span>`;
// Under construction: a builder's hammer keeps striking, dust puffs rise, and a progress bar with the time left floats above.
const BUILDER = `<span class="builder" aria-hidden="true"><svg class="hammer" viewBox="0 0 40 40"><path d="M20 22l12 12" stroke="#6b4a2b" stroke-width="4" stroke-linecap="round"/><path d="M9 8l9-3 8 8-3 9z" fill="#9aa3b5" stroke="#11141c" stroke-width="2" stroke-linejoin="round"/></svg><i class="puff p1"></i><i class="puff p2"></i><i class="puff p3"></i></span>`;
function buildBar(b: { ends: number; starts?: number; id: BId }) {
  const total = Math.max(1, b.starts ? b.ends - b.starts : bTime(b.id, bl(b.id) + 1)), pct = Math.max(2, Math.min(100, 100 * (1 - (b.ends - Date.now()) / total)));
  return `<span class="btag timer cbar" aria-hidden="true" data-ends="${b.ends}" data-total="${total}"><i style="width:${pct}%"></i><b>${fmtTime(b.ends - Date.now())}</b></span>`;
}
const HORDIY_LINES = () => {
  const k = bl('keep');
  if (k >= 6) return ['The well is yours now. Mind the hum.', 'Listen on quiet nights, and read "The Listening Well" in Story.'];
  const best = (Object.keys(S.bld ?? {}) as BId[]).filter(i => bl(i) >= 7)[0] ?? (Object.keys(S.bld ?? {}) as BId[]).filter(i => bl(i) >= 4)[0];
  if (k < 4 && !(Object.keys(S.bld ?? {}) as BId[]).some(i => stageOf(bl(i)) >= 2)) return ['I am Orindel, the Surveyor. I measure what the Rift gives back. Raise the Keep and it gives back more.', 'Raise the Keep and the Rift gives back land. The well under this stone wakes at Keep level 6: a story, not a building.'];
  if (best) return [`Your ${bDef(best).name} is ${STAGE_NAME[best][stageOf(bl(best)) - 1]} now. It shows.`, `The well under this stone wakes at Keep level 6. I measure it every morning.`];
  return ['The Rift listens to your hammers. Build, and it answers.', 'Raise the Keep and the Rift gives back land. The well under this stone wakes at Keep level 6: a story, not a building.'];
};
function hordiy() {
  const [a, b] = HORDIY_LINES();
  const m = modal(`<div class="panel npc-card"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>${img('npc-hordiy-sm', 'npc-art', '')}<div><h2>Orindel the Surveyor</h2><p>${a}</p><p class="muted">${b}</p>${bl('keep') >= 6 ? '<button class="btn teal" data-tab="story" id="h-story">Read the chapter</button>' : ''}</div></div>`);
  const close = () => closeModal(m);
  m.querySelector('#hx')!.addEventListener('click', close);
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  m.querySelector('#h-story')?.addEventListener('click', () => { close(); go('story'); });
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// The hub's one main moment: a building finishes, the scaffold falls, the new art settles, a ribbon names the level.
function levelUpMoment(id: BId, oldSrc: string, stageUp: boolean) {
  const l = bl(id);
  const t3l = app.querySelector<HTMLElement>(`.t3l[data-pick="${id}"]`);
  if (town3d && t3l) {
    const rb = document.createElement('div'); rb.className = 'lv-ribbon'; rb.innerHTML = `<b>${bDef(id).name}</b><span>Level ${l}</span>`;
    t3l.appendChild(rb); town3d.levelUp(id, stageUp);
    setTimeout(() => { rb.remove(); if (stageUp) toast(`The ${bDef(id).name} is ${STAGE_NAME[id][stageOf(l) - 1]} now.`, 'epic'); }, 2400);
    return;
  }
  const el = app.querySelector<HTMLElement>(`.bld[data-b="${id}"]`); if (!el) return;
  const ribbon = document.createElement('div'); ribbon.className = 'lv-ribbon'; ribbon.innerHTML = `<b>${bDef(id).name}</b><span>Level ${l}</span>`;
  if (reduced()) { el.appendChild(ribbon); setTimeout(() => ribbon.remove(), 2200); return; }
  const scene = el.closest('.scene') as HTMLElement | null;
  scene?.classList.add('dim'); el.classList.add('lvlup', ...(stageUp ? ['stage-up'] : []));
  const old = document.createElement('img'); old.src = oldSrc; old.className = 'b-old'; el.querySelector('.b-wrap')?.appendChild(old);
  const fx = document.createElement('div'); fx.className = 'lv-fx';
  fx.innerHTML = `<i class="wave"></i>${stageUp ? '<i class="wave w2"></i>' : ''}${Array.from({ length: 16 }, (_, i) => `<i class="dust-p" style="--a:${i * 22.5}deg;--d:${30 + (i % 4) * 9}px"></i>`).join('')}${Array.from({ length: 22 }, (_, i) => `<i class="ember-p ${i % 2 ? 't' : ''}" style="--x:${8 + (i * 41) % 84}%;--dl:${(i % 6) * 70}ms;--h:${60 + (i * 17) % 70}px"></i>`).join('')}`;
  el.appendChild(fx); el.appendChild(ribbon);
  setTimeout(() => { scene?.classList.remove('dim'); }, 1700);
  setTimeout(() => { el.classList.remove('lvlup', 'stage-up'); fx.remove(); old.remove(); ribbon.remove(); if (stageUp) toast(`The ${bDef(id).name} is ${STAGE_NAME[id][stageOf(l) - 1]} now.`, 'epic'); }, 2700);
}
function finishWithMoment(id: BId) {
  const before = bl(id), oldSrc = ART(`b-${id}-${stageOf(Math.max(1, before))}-sm`);
  finishBuild(id, tab === 'home' && !reduced()); render();
  if (bl(id) > before) levelUpMoment(id, before ? oldSrc : ART('ui-plot-open-sm'), stageOf(bl(id)) !== stageOf(Math.max(1, before)) || !before);
}

// v50 (owner): a new guild starts with one building and an easy fight, and the rest of the Town comes back piece by piece, each when
// there is a use for it. Saves from before keep everything they had.
type Place = BId | 'market' | 'vault' | 'relics' | 'pad' | 'plot';
interface PlaceDef { name: string; art: string; line: string; go: string; run(): void; open(): boolean }
const depthNow = () => holdState().depth, roomsOn1 = () => depthNow() > 1 ? floorRooms(false) : (holdState().rooms ?? {})[1] ?? 0;
const PLACES: Partial<Record<Place, PlaceDef>> = {
  furnace: { name: 'The Forge', art: 'furnace', line: 'You brought ore back, and the old furnace woke by itself. Gear from this fire makes your hero stronger in every run.', go: 'Forge your first gear', run: () => go('forge'), open: () => isOpen('forge') },
  vault: { name: 'The Temple of Keys', art: 'vault', line: 'A chest, and nobody left who remembers how to open it, except here. New heroes wait inside the Hero chest.', go: 'See the Temple', run: () => go('chests'), open: () => isOpen('chests') },
  market: { name: 'The Market', art: 'market', line: 'Traders saw your light and came down on ropes. Sell what you do not need, buy what you lack.', go: 'Look at the stalls', run: () => go('market'), open: () => roomsOn1() >= 10 },
  gate: { name: 'The Raid Gate', art: 'gate', line: 'Floor 2 is open, so this gate is too. One hero is enough for the first rifts, five are needed for the last ones.', go: 'See the raids', run: () => go('map'), open: () => depthNow() >= 2 },
  hall: { name: 'The Hall of Oaths', art: 'hall', line: 'The Keep grew, and there is a plot for the Hall. Each level of it lets heroes grow three levels higher.', go: 'Build it', run: () => buildingSheet('hall'), open: () => bl('keep') >= 2 },
  tower: { name: 'The Wardtower', art: 'tower', line: 'It listens to the Rift and holds more energy, so you can go down more often.', go: 'Build it', run: () => buildingSheet('tower'), open: () => bl('keep') >= 2 && (bl('hall') > 0 || !!building('hall')) },
  relics: { name: 'The Relic Hall', art: 'relics', line: 'The first relic of the old world came home. It needs a roof, and more company.', go: 'See the relic', run: () => go('relics'), open: () => relicCount() > 0 },
  pad: { name: '', art: '', line: '', go: '', run: () => {}, open: () => depthNow() >= 2 && (S.land?.bits ?? 0) + (S.land?.pieces ?? 0) > 0 },
  sluice: { name: '', art: '', line: '', go: '', run: () => {}, open: () => bl('keep') >= 3 },
  plot: { name: '', art: '', line: '', go: '', run: () => {}, open: () => bl('keep') >= 2 },
};
/** A new guild before its first run: only the Keep, the Story and the way down. */
const early = () => !!S.flags.staged && !S.hold?.runs;
const placeOpen = (id: Place) => !S.flags.staged || (PLACES[id]?.open() ?? true);
/** Its card was read: from then on it stands in the Town. */
const placeShown = (id: Place) => placeOpen(id) && (!S.flags.staged || !PLACES[id]?.name || placed().includes(id));
let justPlaced: Place | '' = '';
const townIds = () => (['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice', ...landIds()] as BId[]).filter(placeShown);
const placed = () => String(S.flags.placed ?? '').split(',');
/** Something else has the screen: a sheet, the title, a story, a run, a building being moved. */
const screenBusy = () => !!document.querySelector('.modal, .title, .story-play, .holdrun, .t3-movebar');
/** The next place that has come back and was not shown yet. */
const placeNew = () => (S.flags.staged ? (Object.keys(PLACES) as Place[]).find(k => PLACES[k]!.name && placeOpen(k) && !placed().includes(k)) : undefined);
/** The end of a season week is said once, on Town, when nothing else is open. */
let weekSaid = false;
function weekSeen() {
  if (weekSaid || !weekWaits()) return; weekSaid = true;
  const show = (n: number) => { if (tab !== 'home' || !weekWaits()) weekSaid = false; else if (screenBusy() || placePending) setTimeout(() => n < 60 ? show(n + 1) : (weekSaid = false), 1500); else resultSheet(); };
  setTimeout(() => show(0), 2600);
}
let placePending = false;
const ROOM_OF: Partial<Record<Place, Room>> = { furnace: 'forge', vault: 'temple', market: 'market' };
/** v103: the Forge and the arena open with the same scene when the player is not in the Town. It waits, also over a reload, until the screen is free. */
let sceneTimer = 0;
function screenSeen() {
  clearTimeout(sceneTimer); sceneTimer = window.setTimeout(() => {
    const x = S.flags.due103 as 'forge' | 'arena' | undefined, d = PLACES.furnace!; if (!x) return;
    const there = tab === x, told = x === 'forge' && placed().includes('furnace'); if (!there && !told && (screenBusy() || holdingToasts || holdRunning)) { screenSeen(); return; }
    delete S.flags.due103; if (x === 'forge' && !told) S.flags.placed = [...placed(), 'furnace'].join(','); save(); if (there || told) return;
    sfx('land'); track('place_opened', { place: x });
    openScene(x === 'forge' ? { name: d.name, pic: roomSrc('forge', true), room: true, line: d.line, go: d.go, run: d.run } : { name: 'The arena', pic: roomSrc('arena', true), room: true, line: 'Other squads fight here, up to five against five. Every win brings Laurels for the arena shop.', go: 'See your first rival', run: () => go('arena') });
  }, reduced() ? 300 : 900);
}
/** One card for one new place, on Town, when nothing else is on the screen. */
function placeSeen() {
  const k = placeNew(); if (!k || placePending) return; placePending = true; const d = PLACES[k]!;
  const show = (n: number) => {
    if (tab !== 'home') { placePending = false; return; }
    if (screenBusy()) { if (n < 40) setTimeout(() => show(n + 1), 1200); else placePending = false; return; }
    placePending = false; /* v163: one scene a visit; what came back with it just stands there */ S.flags.placed = [...new Set([...placed(), k, ...(Object.keys(PLACES) as Place[]).filter(x => PLACES[x]!.name && placeOpen(x))])].join(','); justPlaced = k; save(); render(); sfx('land'); track('place_opened', { place: k });
    openScene({ name: d.name, pic: ROOM_OF[k] ? roomSrc(ROOM_OF[k]!, true) : `/img/v45/thumb-${d.art}.webp?v=2`, room: !!ROOM_OF[k], line: d.line, go: d.go, run: d.run });
  };
  setTimeout(() => show(0), reduced() ? 300 : 1800);
}
function upgradeGate(id: BId): Gate {
  if (!placeOpen(id)) return { ok: false, why: 'Not found yet.' };
  const l = bl(id), d = bDef(id), next = l + 1, ore = bOre(next, id);
  if (l >= B_MAX) return { ok: false, why: 'Highest level reached.' };
  if (building(id)) return { ok: false, why: 'Building now.' };
  if (bl('keep') < d.opens) return { ok: false, why: `Opens when the Keep reaches level ${d.opens}.` };
  if (id !== 'keep' && next > bl('keep')) return { ok: false, why: `Upgrade the Keep to level ${next} first.` };
  if (S.builds!.length >= builders()) return { ok: false, why: builders() > 1 ? 'Both builders are busy.' : 'Your builder is busy. A second one comes with Keep level 5.' };
  if (S.gold < bGold(id, next)) return { ok: false, why: `You need ${bGold(id, next) - S.gold} more gold.` };
  if ((S.dust ?? 0) < bDust(id, next)) return { ok: false, why: `You need ${bDust(id, next) - (S.dust ?? 0)} more Rift Dust. Runs in the Rift bring it.` };
  if (ore && oreHave(d.el, ore[0]) < ore[1]) return { ok: false, why: `You need ${ore[1]} ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()} or better.` };
  return { ok: true, why: '' };
}
/** v55: Quick hands, 4% off a level. A build under way keeps the end it was given. */
const buildMs = (id: BId, l: number) => Math.round(bTime(id, l) * (1 - 0.04 * talent('build')));
function upgrade(id: BId) {
  if (!upgradeGate(id).ok) return;
  const next = bl(id) + 1, ore = bOre(next, id), d = bDef(id);
  S.gold -= bGold(id, next); S.dust = (S.dust ?? 0) - bDust(id, next);
  if (ore) takeOre(d.el, ore[0], ore[1]);
  if (id === 'sluice' && sluiceStore().ore) takeSluice();
  S.builds!.push({ id, starts: Date.now(), ends: Date.now() + buildMs(id, next) });
  save(); sfx('build'); track('building_started', { building: id, level: next });
}
/** The photograph of a building at its present look. */
const bPic = (id: BId) => photoSrc(id === 'keep' ? `keep${stageOf(Math.max(1, bl(id)))}` : id);
function finishBuild(id: BId, quiet = false) {
  const b = building(id); if (!b || Date.now() < b.ends) return;
  S.builds = S.builds!.filter(x => x !== b); S.bld![id] = bl(id) + 1;
  if (id === 'sluice' && bl(id) === 1) S.sluiceAt = Date.now();
  save(); sfx('done'); track('building_upgraded', { building: id, level: bl(id) });
  if (!quiet) toast(`${bDef(id).name} reached level ${bl(id)}`, 'epic', { pic: bPic(id) });
}
// The Ore Sluice fills while you are away, up to 8 hours.
function sluiceStore() {
  const l = works('sluice'); if (!l || !S.sluiceAt) return { ore: 0, gold: 0 }; if (S.sluiceAt > Date.now()) S.sluiceAt = Date.now();
  const h = Math.min(8, (Date.now() - S.sluiceAt) / 3600_000), per = l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4;
  return { ore: Math.floor(h * per), gold: Math.floor(h * 5 * l) };
}
// Collecting moves the clock forward only by the whole ore taken, so partial progress is kept.
function settleSluice(ore: number) {
  const l = works('sluice'), per = l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4;
  const start = Math.max(S.sluiceAt!, Date.now() - 8 * 3600_000);
  S.sluiceAt = Math.min(Date.now(), start + ore / per * 3600_000);
}
function takeSluice(quiet = false) {
  const st = sluiceStore(), out: Partial<Record<El, number>> = {}; if (!st.ore) return { gold: 0, ore: out };
  for (let i = 0; i < st.ore; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); addMat(el, rnd() < 0.05 + 0.02 * works('sluice') ? 1 : 0); out[el] = (out[el] ?? 0) + 1; }
  S.gold += st.gold; settleSluice(st.ore); save(); sfx('coin');
  if (!quiet) toast(`The Sluice gave ${st.ore} ore and ${st.gold} gold.`);
  return { gold: st.gold, ore: out };
}
// v16: a running upgrade can finish now for Minisol; v55: 1 for every 10 minutes left (at least 2), as the works take hours now.
const finishNowCost = (b: { ends: number }) => Math.max(2, Math.ceil((b.ends - Date.now()) / 600_000));
/** The Keep's own element goes into a fire last. */
const keepEl = () => bl('keep') < B_MAX ? bDef('keep').el : '';
/** "36 Common ore and 1 Rare ore": what a fire takes, by rarity. */
const oreWords = (list: [string, number][]) => RARITY.map((n, r) => { const c = list.reduce((a, [k, x]) => +k.split(':')[1] === r ? a + x : a, 0); return c ? `${c} ${n} ore` : ''; }).filter(Boolean).join(' and ');
// The short reason a building can't be upgraded yet, for the button itself.
function upgradeShort(id: BId) {
  if (!placeOpen(id)) return 'Build the Hall of Oaths first';
  const l = bl(id), d = bDef(id), next = l + 1, ore = bOre(next, id);
  if (bl('keep') < d.opens) return `Needs Keep ${d.opens}`;
  if (id !== 'keep' && next > bl('keep')) return `Needs Keep ${next}`;
  if (S.builds!.length >= builders()) return builders() > 1 ? 'Both builders busy' : 'Builder busy';
  // everything that is missing, in one line, so nothing is a surprise after the next run
  const lack = [S.gold < bGold(id, next) && `${bGold(id, next) - S.gold} gold`, (S.dust ?? 0) < bDust(id, next) && `${bDust(id, next) - (S.dust ?? 0)} dust`,
    ore && oreHave(d.el, ore[0]) < ore[1] && `${ore[1] - oreHave(d.el, ore[0])} ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()}`].filter(Boolean);
  if (lack.length) return `Need ${lack.join(', ')}`;
  return '';
}
// v16 compact sheet: one line of what it does, the effect as "now → next", costs as one row, one main button.
function buildingSheet(id: BId) {
  const d = bDef(id), l = bl(id), next = l + 1, ore = bOre(next, id), b = building(id), max = l >= B_MAX;
  const st = id === 'sluice' && l ? sluiceStore() : null;
  const ready = !!b && Date.now() >= b.ends, fin = b && !ready ? finishNowCost(b) : 0, short = !b && !max ? upgradeShort(id) : '';
  const offer = id === 'keep' && l >= B_MAX ? emberCost() : null, fuel = offer && oreFor(offer.ore, keepEl()), canOffer = !!offer && !!fuel && S.gold >= offer.gold && (S.dust ?? 0) >= offer.dust;
  const logs = b && !ready && b.ends - Date.now() > 300_000 ? oreFor(STOKE.ore, keepEl()) : undefined; // v55: ore burned under the works takes half an hour off
  const GO: Record<string, string> = { forge: 'Open the Forge', squad: 'Train heroes', map: 'Send on a raid', hold: 'Start a run' };
  const goLabel = id === 'gate' ? 'Send on a raid' : d.go ? GO[d.go] : '';
  const shut = !l && bl('keep') < d.opens, toKeep = short.startsWith('Needs Keep'), lack = short.startsWith('Need ');
  const costRow = !b && !max && !shut ? `<div class="bs-costs">${chips({ gold: bGold(id, next), dust: bDust(id, next) }, { gold: S.gold, dust: S.dust ?? 0 })}
      ${ore ? `<span class="ec-chip ${oreHave(d.el, ore[0]) >= ore[1] ? '' : 'short'}" aria-label="${ore[1]} ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()} ore${oreHave(d.el, ore[0]) >= ore[1] ? '' : `, you have ${oreHave(d.el, ore[0])}`}">${matImg(d.el)}<b>${oreHave(d.el, ore[0]) >= ore[1] ? '' : `${oreHave(d.el, ore[0])}/`}${ore[1]}</b><small data-of="ore">${RARITY[ore[0]]}</small></span>` : ''}
      <span class="ec-chip time" aria-label="Takes ${fmtTime(buildMs(id, next))}">${svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 15)}<b>${fmtTime(buildMs(id, next)).replace(/ 0 s$/, '')}</b></span></div>` : '';
  const mix = costRow && ore && bl('keep') >= d.opens ? meltFor(d.el, ore[0], ore[1]) : null; // spare lower ore can pay for what is missing
  const wantDust = short ? bDust(id, next) - (S.dust ?? 0) : 0, wells = lack && wantDust > 0 && tapsStored() >= wantDust; // v47: the wells already hold what is missing
  const main = ready ? '<button class="btn primary big" id="b-collect">Finish the upgrade</button>'
    : b ? `<div class="bs-run"><span class="bs-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, 100 * (1 - (b.ends - Date.now()) / Math.max(1, b.starts ? b.ends - b.starts : bTime(id, next)))))}%"></i></span><span class="bs-left">${fmtTime(b.ends - Date.now())} left</span></div>
      <button class="btn ${glassBalance() >= fin ? 'teal' : ''} big" id="b-now" aria-label="Finish now for ${fin} Minisol${glassBalance() < fin ? '. Not enough Minisol, get more' : ''}">Finish now${chips({ glass: fin }, { glass: glassBalance() })}</button>${logs === undefined ? '' : `<button class="btn big stoke55" id="b-stoke" ${logs && stokesLeft() ? '' : 'disabled'}><img src="/img/v52/flame.webp?v=1" alt="" width="18" height="28">${!stokesLeft() ? 'No more stoking today' : logs ? 'Stoke, 30 min faster' : 'Not enough ore to stoke'}</button>${logs && stokesLeft() ? `<p class="ec-fine">Burns ${oreWords(logs)}.</p><p class="ec-fine">${stokesLeft() === 1 ? 'You can stoke 1 more time today.' : `You can stoke ${stokesLeft()} more times today.`}</p>` : ''}`}`
    : offer ? `<p class="bs-max">Feed the ember, and every hero gains 1 power for good.</p><ul class="em55">${([['gold', offer.gold, S.gold, 'Gold'], ['dust', offer.dust, S.dust ?? 0, 'Rift Dust'], ['ore', offer.ore, oreWorth(), 'Ore']] as [string, number, number, string][]).map(([k, n, h, w]) => `<li class="${h < n ? 'short' : ''}">${resIcon(k, 30)}<b>${h < n ? `${fmtN(h)}/` : ''}${n.toLocaleString('en')}</b><small>${w}</small></li>`).join('')}</ul>${canOffer ? '<button class="btn primary big" id="b-ember">Feed the ember</button>' : '<button class="btn primary big" id="b-run">Start a run for it</button>'}`
    : max ? '<p class="bs-max">Highest level</p>'
    : toKeep ? `<p class="bs-max">${shut ? `Opens at Keep level ${d.opens}` : `Level ${next} needs Keep level ${next}`}. Yours is ${bl('keep')}.</p><button class="btn primary big" id="b-keep">Go to the Keep</button>`
    : mix ? meltBtn(mix)
    : wells ? `<button class="btn primary big" id="b-tap"><i class="dust"></i>Collect ${tapsStored()} dust</button>`
    : lack ? `<button class="btn primary big" id="b-run">Start a run for it</button>` // v94: what is missing is brought by a run, so the run is the orange button; v123: the red chip above already shows what
    : `<button class="btn primary big" id="b-up" ${short ? 'disabled' : ''}>${short || (l ? `Upgrade to level ${next}` : 'Build')}</button>`;
  const m = modal(`<div class="panel bsheet v16"><button class="iconbtn x" id="bx" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="bs-stage${l ? '' : ' plan'}"><img src="${bPic(id)}" alt="" decoding="async">
      ${id === 'keep' && !max && stageOf(next) > stageOf(l) ? `<figure class="bs-then"><img src="/img/v45/thumb-keep${stageOf(next)}.webp?v=2" alt=""><figcaption>Level ${next}</figcaption></figure>` : ''}</div>
    <div class="bs-top"><div><h2>${d.name}</h2><p class="bs-lvl">${l ? `Level ${l}` : 'Not built yet'}</p>
      ${l ? '' : `<p class="bs-what">${BUILD_WHAT[id] ?? d.what.split('. ')[0].replace(/\.?$/, '.')}</p>`}</div></div>
    <p class="bs-fx">${effectLine(id, l, max ? null : next)}</p>
    ${id === 'keep' && !max ? `<div class="g38 g38-in"><p class="g38-cap">Level ${next} also opens</p>${opensHTML(keepOpens(next))}</div>` : ''}
    ${st && (st.ore || st.gold) ? `<div class="bs-store"><span>Stored <b>${st.ore}</b> ore, <b>${st.gold}</b> gold</span><button class="btn teal sm" id="sluice-take" ${st.ore ? '' : 'disabled'}>Collect</button></div>` : ''}
    ${postRow(id)}
    ${costRow}${mix ? meltHTML(mix) : ''}
    <div class="bs-act">${main}${goLabel && l && !(lack && d.go === 'hold') ? `<button class="ec-link" id="b-go">${goLabel}</button>` : ''}</div>
    ${!shut && placeOpen(id) && town3d && use3d() && !town3d.fixed?.(id) ? `<button class="ec-link bs-move" id="b-move">${svg('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>', 16)}Move it</button>` : ''}</div>`);
  const close = () => closeModal(m);
  m.querySelector('[data-post]')?.addEventListener('click', () => { sfx('tap'); close(); setTimeout(() => openPost(id, () => buildingSheet(id)), 260); });
  m.querySelector('#b-move')?.addEventListener('click', () => { close(); setTimeout(() => startMove(id), 260); });
  m.querySelector('#b-keep')?.addEventListener('click', () => { close(); setTimeout(() => buildingSheet('keep'), 260); });
  m.querySelector('#b-ember')?.addEventListener('click', () => { const c = emberCost(), ore = oreFor(c.ore, keepEl()); if (!ore || S.gold < c.gold || (S.dust ?? 0) < c.dust) return; burnOre(ore); S.gold -= c.gold; S.dust = (S.dust ?? 0) - c.dust; S.ember = (S.ember ?? 0) + 1; save(); sfx('epic'); track('ember_fed', { n: S.ember }); toast(`Every hero is 1 power stronger. ${S.ember} from the ember in all.`, 'epic'); render(); close(); setTimeout(() => buildingSheet('keep'), 260); }, { once: true });
  m.querySelector('#b-stoke')?.addEventListener('click', () => { const job = building(id); if (!job || !stoke(job, keepEl())) return; save(); sfx('hit'); track('works_stoked', { building: id, left: stokesLeft() }); toast(job.ends <= Date.now() ? `${d.name} is ready.` : `${d.name}: 30 minutes faster.`, 'ok'); render(); close(); setTimeout(() => buildingSheet(id), 260); }, { once: true });
  m.querySelector('#b-run')?.addEventListener('click', () => { close(); go('rift'); });
  m.querySelector('#bx')!.addEventListener('click', close);
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  m.querySelector('[data-melt]')?.addEventListener('click', () => { if (!melt(mix!)) return; sfx('hit'); toast(`${meltText(mix!)} melted into ${mix!.n} ${oreName(mix!.r, mix!.el)}.`, 'ok'); track('ore_melted', { rarity: mix!.r }); close(); setTimeout(() => buildingSheet(id), 260); }, { once: true });
  m.querySelector('#b-tap')?.addEventListener('click', () => { collectTaps(); close(); render(); setTimeout(() => buildingSheet(id), 260); }, { once: true });
  m.querySelector('#b-up')?.addEventListener('click', () => { upgrade(id); close(); render(); });
  m.querySelector('#b-collect')?.addEventListener('click', () => { close(); finishWithMoment(id); });
  m.querySelector('#b-now')?.addEventListener('click', () => {
    const job = building(id); if (!job) return;
    const cost = finishNowCost(job);
    if (!spendGlass(cost, 'finish_building')) { close(); premiumSheet(); return; }
    job.ends = Date.now(); save(); close(); finishWithMoment(id);
  });
  m.querySelector('#sluice-take')?.addEventListener('click', () => { takeSluice(); close(); render(); });
  m.querySelector('#b-go')?.addEventListener('click', () => { close(); if (d.go === 'hold') go('rift'); else go(d.go as Tab); });
}
// Where the next-step ring sits in the scene.
const STEP_TARGET: Partial<Record<Tab | 'hold', string>> = { forge: 'furnace', map: 'gate', chests: 'vault', squad: 'hall', hold: 'hold' };
function homeView() {
  const st = nextStep(), ring = st.ring ?? STEP_TARGET[st.tab];
  const pos = (p: { t: number[]; w: number[] }) => `--xt:${p.t[0]}%;--yt:${p.t[1]}%;--xw:${p.w[0]}%;--yw:${p.w[1]}%`;
  const bBtn = (id: BId) => {
    const d = bDef(id), l = bl(id), b = building(id), g = upgradeGate(id);
    const locked = !l && bl('keep') < d.opens;
    const tag = id === 'gate' && raidsReady() ? '<span class="btag ready">Raid is home</span>'
      : b ? (Date.now() >= b.ends ? '<span class="btag ready done-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>Tap</span>' : buildBar(b))
      : id === 'gate' && raidsOut() ? '<span class="btag timer-static">On a raid</span>'
      : id === 'sluice' && l && sluiceStore().ore ? '<span class="btag ready">Collect</span>' : g.ok ? '<span class="btag up" aria-hidden="true">↑</span>' : '';
    return `<button class="bld ${id === 'keep' ? 'centre' : ''} ${l ? '' : 'empty'} ${locked ? 'locked' : ''} ${b ? 'building' : ''} ${ring === id ? 'ring' : ''}" data-b="${id}" style="${pos(PLOTS[id])}" aria-label="${d.name}, ${l ? `level ${l}` : locked ? `opens at Keep ${d.opens}` : 'ready to build'}${b ? (Date.now() >= b.ends ? ', upgrade ready to finish' : `, upgrading, ${fmtTime(b.ends - Date.now())} left`) : ''}${id === 'gate' && l ? '. Opens the raid map' : ''}">
      ${b && Date.now() >= b.ends ? `<span class="b-ghost">${bldArt(id, l + 1)}</span>` : l ? bldArt(id, l) : img(locked ? 'ui-plot-locked-sm' : 'ui-plot-open-sm', 'b-art plot', '')}${b && Date.now() < b.ends ? SCAFFOLD + BUILDER : ''}
      ${locked ? '' : `<span class="plaque ${l >= B_MAX ? 'max' : ''}"><b>${d.name.replace('Riftwatch ', '')}</b>${l ? `<i>${l}</i>` : '<small>Build</small>'}</span>`}${tag}</button>`;
  };
  const lead = top3()[0] ?? S.heroes[0];
  const canOpen = canOpenKind('hero');
  const giftBadge = giftsReady(), raidBadge = raidsReady();
  // v13: shortcuts; the red badge appears only when something can be claimed. v16 adds Raids and Upgrades.
  const quick = (id: string, label: string, art: string, badge = 0, tabT?: Tab) =>
    `<button class="qb ${badge ? 'has' : ''}" ${tabT ? `data-tab="${tabT}"` : `id="${id}"`} aria-label="${label}${badge ? ', ready to claim' : ''}"><span class="qb-sock">${SIDE_IC[label] ? `<img class="qb-ic" src="${label === 'Galaxy' ? '/img/v51/first-4-s.webp?v=1' : `/img/v44/${SIDE_IC[label]}.webp?v=1`}" alt="" draggable="false">` : img(`${art}-sm`, 'qb-ic', '')}</span><span class="qb-l">${label}</span>${badge ? '<b class="badge claim" aria-hidden="true"></b>' : ''}</button>`;
  if (!coachVisit && !coachSeen()) coachVisit = true;
  const en = energy(), post = letterWaits() || weekWaits();
  const overlays = `${isOpen('clan') && !coachVisit ? placesHTML('home') : ''}<button class="hub-rift" data-tab="rift" aria-label="Enter the Rift, ${en} of ${energyCap()} energy"><img class="hr-ic" src="/img/v44/dock-rift.webp?v=1" alt=""><span><b>Enter the Rift</b><small>${en >= RUN_COST ? `${en}/${energyCap()} energy` : `Next run in ${fmtLeft(msUntil())}`}</small></span></button>
    <div class="hubq left">${early() || !met('gift', giftBadge > 0 && holdState().runs >= 2) ? '' : quick('q-gift', 'Gifts', 'ic-gift', giftBadge)}${use3d() ? '' : bl('gate') && placeOpen('gate') ? quick('q-raid', 'Raids', 'ic-raids', raidBadge) : ''}${S.flags.staged && !isOpen('squad') ? '' : quick('q-up', 'Upgrades', '')}${use3d() && !early() && met('grow', holdState().runs >= 3 && townIds().some(id => upgradeGate(id).ok)) ? quick('q-build', 'Goals', '', rhythmDue() + dayTasks().filter(partReady).length + (!rollDay().paid && dailyAllDone() ? 1 : 0)) : ''}${quick('', 'Story', '', 0, 'story')}${postOpen() && !early() && met('post', post && holdState().runs >= 4) ? `<button class="qb ${post ? 'has' : ''}" id="q-post" aria-label="Letters${post ? ', one is waiting' : ''}"><span class="qb-sock">${letterIcon(post)}</span><span class="qb-l">Letters</span>${post ? '<b class="badge claim" aria-hidden="true"></b>' : ''}</button>` : ''}${mapOpen() ? quick('q-nb', 'Galaxy', '', +tributeReady()) : ''}</div>
    ${use3d() && !coachVisit ? stripHTML(chestCalls() ? { ...goalNow(), strip: 'Open your Hero chest', ready: true, share: 1 } : goalNow()) : ''}${coachVisit ? `<button class="guide" id="guide">
      ${lead ? img(heroCut(lead), 'g-hero', '') : ''}<span class="bubble"><b>${st.text}</b><small>${st.sub}</small></span></button>` : ''}`;
  // v15: the Town in 3D (town2d.ts). Plaques are real buttons the 3D layer moves onto their plots; a tap on the
  // island clicks the same button, so every handler below stays the one the painted hub used.
  if (use3d()) {
    const upIds = townIds().filter(id => upgradeGate(id).ok);
    const bestUp = upIds.includes(ring as BId) ? ring as BId : upIds.sort((a, b) => bGold(a, bl(a) + 1) - bGold(b, bl(b) + 1))[0];
    const tBtn = (id: BId) => {
      const d = bDef(id), l = bl(id), b = building(id), g = upgradeGate(id), locked = !l && bl('keep') < d.opens;
      // Something to take (a finished upgrade, ore, a haul) is a suffix on the plaque itself, not a chip above it.
      const take = id === 'gate' && raidsReady() ? 'Raid is home' : b && Date.now() >= b.ends ? 'Finish' : !b && id === 'sluice' && l && sluiceStore().ore ? 'Collect' : '';
      const tag = take ? '' : b ? buildBar(b)
        : id === 'gate' && raidsOut() ? '<span class="btag timer-static">On a raid</span>'
        : '';
      // v18: the best upgrade's arrow sits inside its plaque (a brass glyph), not as a chip over the next building.
      const dot = !take && !tag && g.ok && l ? (id === bestUp ? `<i class="upg" aria-hidden="true">${svg('<path d="M12 19V6M6 11l6-6 6 6"/>', 14)}</i>` : '<i class="updot" aria-hidden="true"></i>') : '';
      const sfx = take ? `<em class="take" aria-hidden="true">${take}</em>` : '';
      return `<div class="t3l" data-pick="${id}"><button class="tb ${locked ? 'locked' : ''}" data-b="${id}" aria-label="${d.name}, ${l ? `level ${l}` : locked ? `opens at Keep level ${d.opens}` : 'ready to build'}${b ? (Date.now() >= b.ends ? ', upgrade ready to finish' : `, upgrading, ${fmtTime(b.ends - Date.now())} left`) : ''}${!b && g.ok ? ', can upgrade now' : ''}${id === 'gate' && l ? '. Send heroes on raids' : ''}">${tag}
        ${locked ? `<span class="lockpin">${svg(ICON.lock, 12)}<small>Keep ${d.opens}</small></span>` : `<span class="plaque ${l >= B_MAX ? 'max' : ''} ${take ? 'has-take' : ''}"><b>${d.name.replace('Riftwatch ', '')}</b>${l ? `<i>${l}</i>` : '<small>Build</small>'}${dot}${sfx}</span>`}</button></div>`;
    };
    return `<section class="riftside t3on">
    <div class="t3" id="t3"><div class="t3-labels">
      ${townIds().map(tBtn).join('')}
      ${LAND[landStage()] && (!S.flags.staged || bl('keep') >= 2) ? `<div class="t3l" data-pick="land"><button class="tb" id="land-next" aria-label="New land, ${LAND[landStage()].name}: docks at Keep level ${LAND[landStage()].keep}, yours is ${bl('keep')}"><span class="plaque landq"><b>New land</b><small>at Keep ${LAND[landStage()].keep}</small></span></button></div>` : ''}
      ${islePlots() < ISLE_PLOTS && (S.hold?.runs ?? 0) > 0 && placeOpen('pad') ? `<div class="t3l" data-pick="pad"><button class="tb" id="pad-next" aria-label="Next plot: ${S.land?.bits ?? 0} of ${landNeed(S.land?.pieces ?? 0)} Driftstone"><span class="plaque landq"><i class="g38-ds" aria-hidden="true"></i><b>${S.land?.bits ?? 0}/${landNeed(S.land?.pieces ?? 0)}</b></span></button></div>` : ''}
      ${placeShown('market') ? `<div class="t3l" data-pick="market"><button class="tb" data-tab="market" aria-label="Market"><span class="plaque"><b>Market</b></span></button></div>` : ''}
      ${placeOpen('plot') ? `<div class="t3l" data-pick="plot"><button class="tb" id="hordiy" aria-label="Orindel the Surveyor, on the last plot">${bl('keep') >= 6 ? '<span class="plaque"><b>Listening Well</b></span>' : '<span class="npcpin">!</span>'}</button></div>` : ''}
      <div class="t3l t3-vault" ${placeShown('vault') ? '' : 'hidden'} data-pick="vault"><div id="chestart" class="chest-stage hub-chest" aria-hidden="true"><div class="plinth"></div>${img('chest-sm', 'chest-img', '')}<div class="burst"></div></div>
        ${canOpen ? `<button class="tb" id="hub-open" aria-label="Open the Hero chest. Temple of Keys: ${heroCh()} ${heroCh() === 1 ? 'Hero chest' : 'Hero chests'}"><span class="plaque has-take"><b>Temple of Keys</b><em class="take" aria-hidden="true">Open${heroCh() > 1 ? ` ×${heroCh()}` : ''}</em></span></button>`
          : `<button class="tb vault-obj" data-tab="chests" aria-label="Temple of Keys: the Hero chest"><span class="plaque"><b>Temple of Keys</b></span></button>`}</div>
      ${placeShown('relics') ? `<div class="t3l" data-pick="relics"><button class="tb" data-tab="relics" aria-label="Relic Hall: ${relicCount()} of ${RELICS.length} relics found"><span class="plaque"><b>Relic Hall</b>${relicNew() ? '<i class="updot" aria-hidden="true"></i>' : ''}</span></button></div>` : ''}
      ${(() => { // v23: one bubble for all ready taps, on the front-most one, with the total they hold
        const rdy = (t: { lv: number; t: number }) => tapStored(t) >= TAP_RATE[t.lv] * TAP_HOURS / 4, lead = (S.taps ?? []).filter(rdy).sort((a, b) => (S.town?.pos?.[a.id]?.[1] ?? 0) - (S.town?.pos?.[b.id]?.[1] ?? 0))[0]?.id;
        return (S.taps ?? []).map(t => { const ready = t.id === lead, st = ready ? tapsStored() : tapStored(t); return `<div class="t3l" data-pick="${t.id}"><button class="tb" data-tap="${t.id}" aria-label="${ready ? `Rift Tap, level ${t.lv}: collect ${tapsStored()} Rift Dust` : `Rift Tap, level ${t.lv}, ${st} Rift Dust stored`}"><span class="plaque tapq tl${t.lv} ${ready ? 'has-take' : ''}"><b>Rift Tap</b><i>${t.lv}</i>${ready ? `<em class="take" aria-hidden="true"><img src="${ART('ic-dust-sm')}" alt="">+${st}</em>` : ''}</span></button></div>`; }).join(''); })()}
    </div></div>
    ${overlays}
  </section>`;
  }
  return `<section class="riftside">
    ${img('hub-tall', 'scene-fill tall', '')}${img('hub-wide', 'scene-fill wide', '')}
    <div class="scene">
      ${img('hub-tall', 'scene-bg tall', '')}${img('hub-wide', 'scene-bg wide', '')}<span class="rift-breath" aria-hidden="true"></span>
      ${(['keep', 'hall', 'tower', 'sluice', ...landIds()] as BId[]).map(bBtn).join('')}
      <button class="bld" data-tab="market" style="${pos(PLOTS.market)}" aria-label="Market">${img(`b-market-${marketStage()}-sm`, 'b-art', '')}<span class="plaque"><b>Market</b></span></button>
      ${(['gate', 'furnace'] as BId[]).map(bBtn).join('')}
      <button class="bld empty ${bl('keep') >= 6 ? '' : 'locked'} npc-plot" id="hordiy" style="${pos(PLOTS.plot)}" aria-label="Orindel the Surveyor, on the last plot">${img(bl('keep') >= 6 ? 'ui-plot-open-sm' : 'ui-plot-locked-sm', 'b-art plot', '')}${img('npc-hordiy-sm', 'npc', '')}${bl('keep') >= 6 ? '<span class="plaque"><b>Listening Well</b></span>' : ''}</button>
      <div class="vault-spot ${ring === 'vault' ? 'ring' : ''}" style="${pos(VAULT_POS)}">
        <button class="vault-obj" data-tab="chests" aria-label="Temple of Keys: ${S.chests} ${S.chests === 1 ? 'chest' : 'chests'}, ${keysHeld()} ${keysHeld() === 1 ? 'key' : 'keys'}, ${shardsText()}"><div id="chestart" class="chest-stage hub-chest"><div class="plinth"></div>${img('chest-sm', 'chest-img', '')}<div class="burst"></div></div>${S.chests ? `<b class="badge">${S.chests}</b>` : ''}</button>
        ${canOpen ? `<button class="btn primary sm" id="hub-open">Open chest</button>` : ''}
      </div>
    </div>
    ${overlays}
  </section>`;
}
// ---------- v15: the Town in 3D ----------
// town2d.ts loads on the first visit to Town and stays alive across re-renders (the canvas moves into each new host).
// If WebGL is missing or the context is lost, Town falls back to the painted hub above.
let town3d: import('./towntypes').Town | null = null, town3dFailed = false, town3dLoading = false;
const webgl = (() => { let ok: boolean | null = null; return () => { if (ok === null) { try { const c = document.createElement('canvas'), g = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null; ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { ok = false; } } return ok; }; })();
/** A run needs the GPU to itself: the Town renderer goes, and loads again lazily on the next Town visit. */
function dropTown() { if (!town3d) return; town3d.dispose(); town3d = null; }
function use3d() { return !town3dFailed && !new URLSearchParams(location.search).has('flat') && webgl(); }
const stageScale = (l: number) => { const s = stageOf(l), k = l - [0, 1, 4, 7][s]; return [1, 1.12, 1.24][s - 1] * [0.92, 0.96, 1, 1.03][Math.min(3, k)]; };
function townPlots(): import('./towntypes').TownPlot[] {
  const st = nextStep(), ring = st.ring ?? STEP_TARGET[st.tab];
  const seen = +(S.flags.land ?? 0), fresh = new Set(LAND.slice(seen, landStage()).flatMap(x => x.ids));
  const out: import('./towntypes').TownPlot[] = townIds().map(id => {
    const l = bl(id), b = building(id), ready = !!b && Date.now() >= b.ends, lv = ready ? l + 1 : l, locked = !l && !b && bl('keep') < bDef(id).opens;
    return { key: id, kind: id === 'keep' ? 'big' : 'bld', art: lv ? ART(`b-${id}-${stageOf(lv)}-sm`) : !locked ? ART(`b-${id}-1-sm`) : undefined, scale: lv ? stageScale(lv) : 1, lv: Math.max(1, l),
      state: locked ? 'locked' : b ? (ready ? 'ready' : 'building') : l ? 'built' : 'empty', ring: ring === id, fresh: fresh.has(id) || justPlaced === id };
  });
  if (placeShown('market')) out.push({ key: 'market', kind: 'bld', art: ART(`b-market-${marketStage()}-sm`), scale: [1, 1.12, 1.24][marketStage() - 1], state: 'built' });
  if (placeOpen('plot')) out.push({ key: 'plot', kind: 'npc', art: ART('npc-hordiy-sm'), state: bl('keep') >= 6 ? 'empty' : 'locked' });
  if (placeShown('vault')) out.push({ key: 'vault', kind: 'bld', art: ART(`b-vault-${stageOf(Math.max(1, bl('keep')))}-sm`), scale: 1.12, state: 'built', ring: ring === 'vault' }); // v20: the chest waits inside the Temple of Keys
  if (placeShown('relics')) out.push({ key: 'relics', kind: 'bld', art: ART('b-relics-1-sm'), state: 'built' });
  if (townPos()) for (const t of S.taps ?? []) if (BASE3 || S.town?.pos?.[t.id]) out.push({ key: t.id, kind: 'tap', art: '/img/v45/thumb-tap.webp?v=2', state: 'built' });
  return out;
}
// v16: the island grows. Keep 3 and Keep 5 each raise new land with two buildings; the first Town visit after
// that eases the camera out over the new ground, then Orindel says what the land is for.
const landStage = () => LAND.filter(x => bl('keep') >= x.keep).length;
function landIds(): BId[] { return LAND.slice(0, landStage()).flatMap(x => x.ids); }
// v17: the card waits its turn: it opens only when no other window is up (the coach bar hides while it is open, see
// v16fix.css), and the land counts as seen only once the card has really been shown.
let landPending = false;
function landSeen() {
  const seen = +(S.flags.land ?? 0), now = landStage(); if (now <= seen || landPending) return;
  landPending = true;
  const x = LAND[now - 1]; sfx('land');
  const show = (n: number) => {
    if (tab !== 'home') { landPending = false; return; }
    if (document.querySelector('.modal')) { if (n < 40) setTimeout(() => show(n + 1), 1500); else landPending = false; return; }
    landPending = false; S.flags.land = now; save();
    const m = modal(`<div class="panel npc-card land-card"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>${img('npc-hordiy-sm', 'npc-art', '')}<div><h2>${x.name}</h2><small class="muted">Orindel the Surveyor</small><p>${x.line}</p><button class="btn heat" id="land-ok">${x.ids.length ? `Build the ${bDef(x.ids[0]).name}` : 'See the new plots'}</button></div></div>`);
    const close = () => closeModal(m);
    m.querySelector('#hx')?.addEventListener('click', close);
    m.querySelector('#land-ok')?.addEventListener('click', () => { close(); setTimeout(() => x.ids.length ? app.querySelector<HTMLElement>(`[data-b="${x.ids[0]}"]`)?.click() : growNow(), 260); });
  };
  setTimeout(() => show(0), reduced() ? 300 : 2600);
}
// v21 build anywhere: the player's spots and the shard's size go to the 3D island; a long press or the sheet's Move lifts a building.
// v23 (owner rule): the shard grows a row of cells at a time. Keep milestones give rows for sure; land pieces from the
// Rift add one row each, up to LAND_MAX, and each piece needs more Driftstone than the one before.
const LAND_MAX = 8;
const landNeed = (pieces: number) => 2 + pieces * 2;
// v38: one full set of Driftstone always clears one plot; the first two rocks from the Keep bring 1 and 2 more. Eight
// plots lie on the island, two on the rock that docks at Keep 7.
const ISLE_PLOTS = 8, PLOTS_FROM_LAND = [0, 1, 3, 3];
const shardStage = () => PLOTS_FROM_LAND[landStage()] + Math.min(LAND_MAX, S.land?.pieces ?? 0);
const islePlots = () => Math.min(ISLE_PLOTS, 2 + shardStage());
const openPlots = () => islePlots() + (landStage() >= 3 ? 2 : 0);
/** Driftstone is certain at the latest on every third run that reaches room 5 (the very first one brings it too). */
const STONE_SURE = 2, stoneSure = () => S.land ? Math.max(1, STONE_SURE - (S.land.dry ?? 0)) : 1;
const TAP_RATE = [0, 4, 8, 14], TAP_HOURS = 8, TAP_MAX = 3;
const tapCost = (n: number) => Math.round(150 * Math.pow(1.6, n));
const tapUp = (lv: number) => ({ gold: 300 * lv * lv, dust: 30 * lv });
const tapStored = (t: { lv: number; t: number }, now = Date.now()) => { if (t.t > now) t.t = now; /* a clock that ran ahead does not stop the tap */ return Math.floor(Math.min(TAP_RATE[t.lv] * TAP_HOURS, TAP_RATE[t.lv] * (now - t.t) / 3600000)); };
const tapsStored = () => (S.taps ?? []).reduce((a, t) => a + tapStored(t), 0);
function collectTaps() {
  const n = tapsStored(); if (!n) return 0;
  const now = Date.now();
  for (const t of S.taps ?? []) { const got = tapStored(t, now); if (got) t.t = TAP_RATE[t.lv] * TAP_HOURS <= got ? now : t.t + got / TAP_RATE[t.lv] * 3600000; }
  S.dust = (S.dust ?? 0) + n; save(); sfx('coin'); track('taps_collected', { dust: n, taps: S.taps?.length ?? 0 }); return n;
}
/** the custom (build anywhere) plan is on once anything was moved, a Tap was built, or land came back */
const BASE3 = new URLSearchParams(location.search).get('base') === '3d'; // the base as one 3D scene (town3d.ts), on trial: it keeps its own yards, the painted Town's plots stay as they were
const POS = BASE3 ? 'pos3' : 'pos';
const townPos = () => S.town?.[POS] ?? (BASE3 || S.taps?.length || S.land?.pieces ? {} : null);
function buildTap() {
  if (!town3d || tab !== 'home') return;
  const n = S.taps?.length ?? 0, cost = tapCost(n);
  if (S.gold < cost) { toast(`You need ${cost} gold for a Rift Tap.`); return; }
  if (!S.town?.[POS]) { S.town = { ...(S.town ?? {}), [POS]: {} }; town3d.setLayout({}, shardStage()); }
  const id = `tap${Date.now().toString(36)}`, spot = town3d.freeSpot(id);
  if (!spot) { toast(islePlots() < ISLE_PLOTS ? 'Every open plot is taken. Driftstone from the Rift clears another.' : 'Every plot is taken.'); return; }
  S.gold -= cost; (S.taps ??= []).push({ id, lv: 1, t: Date.now() }); (S.town ??= {})[POS] = { ...S.town[POS], [id]: spot }; save(); render();
  track('tap_built', { n: n + 1 });
  setTimeout(() => startMove(id, { title: 'New Rift Tap', done: () => { const lv = document.getElementById('tap-live') ?? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'tap-live', className: 'sr-live' }); lv.setAttribute('role', 'status'); lv.textContent = `Rift Tap built. It fills with Rift Dust over ${TAP_HOURS} hours.`; }, cancel: () => {
    S.taps = (S.taps ?? []).filter(t => t.id !== id); delete S.town?.[POS]?.[id]; S.gold += cost; save(); render(); } }), 500);
}
function tapSheet(id: string) {
  const t = (S.taps ?? []).find(x => x.id === id); if (!t) return;
  const st = tapStored(t), up = t.lv < TAP_MAX ? tapUp(t.lv) : null, can = !!up && S.gold >= up.gold && (S.dust ?? 0) >= up.dust;
  const m = modal(`<div class="panel bsheet v16"><button class="iconbtn x" id="bx" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="bs-top"><img class="bs-thumb" src="/img/v45/thumb-tap.webp?v=2" alt="" decoding="async">
      <div><h2>Rift Tap</h2><p class="bs-lvl">Level ${t.lv}</p><p class="bs-what">Draws Rift Dust from the seam under the shard.</p></div></div>
    <p class="bs-fx">${TAP_RATE[t.lv]} dust an hour, holds ${TAP_RATE[t.lv] * TAP_HOURS}${up ? `.<br>Level ${t.lv + 1}: ${TAP_RATE[t.lv + 1]} an hour, holds ${TAP_RATE[t.lv + 1] * TAP_HOURS}.` : '.'}</p>
    <div class="bs-store">${st || tapsStored() ? `<span>Stored <b>${st}</b> Rift Dust</span><button class="btn teal sm" id="tap-take">${(S.taps ?? []).length > 1 ? 'Collect all' : 'Collect'}</button>` : `<span>Empty. It refills over ${TAP_HOURS} hours.</span>`}</div>
    <div class="bs-act">${up ? `<button class="btn primary big" id="tap-up" ${can ? '' : 'disabled'}>${can ? `Level ${t.lv + 1} for ${costN(up.gold)} gold, ${costN(up.dust)} dust` : (S.gold < up.gold && (S.dust ?? 0) < up.dust ? 'Need more gold and dust' : S.gold < up.gold ? 'Need more gold' : 'Need more dust')}</button>` : '<p class="bs-max">Highest level</p>'}</div>
    <button class="ec-link bs-move" id="tap-move">Move the Rift Tap</button></div>`);
  const close = () => closeModal(m);
  m.querySelector<HTMLButtonElement>('#bx')!.onclick = close;
  { const tb = m.querySelector<HTMLButtonElement>('#tap-take'); if (tb) tb.onclick = () => { const n = collectTaps(); close(); render(); if (n) toast(`+${n} Rift Dust`); }; }
  m.querySelector<HTMLButtonElement>('#tap-up')?.addEventListener('click', () => { if (!up) return; collectTaps(); S.gold -= up.gold; S.dust = (S.dust ?? 0) - up.dust; t.lv++; save(); sfx('equip'); track('tap_upgraded', { lv: t.lv }); close(); render(); toast(`Rift Tap reached level ${t.lv}.`); });
  m.querySelector<HTMLButtonElement>('#tap-move')!.onclick = () => { close(); startMove(id, { title: 'Move the Rift\u00a0Tap' }); };
}
function landGrew() {
  const ld = S.land; if (!ld || (ld.seen ?? 0) >= ld.pieces) return;
  ld.seen = ld.pieces; save(); sfx('land'); town3d?.showPad?.(); toast('New plot open. Build a Rift Tap there from Goals.', 'epic');
}
// ---------- v38: what opens next ----------
const THUMB = (id: BId) => id === 'keep' ? `/img/v45/thumb-keep${stageOf(Math.max(1, bl('keep')))}.webp?v=2` : `/img/v45/thumb-${id}.webp?v=2`;
/** What a Keep level brings besides the higher cap: the same list on the Keep's sheet, in Grow and on the land card. */
function keepOpens(k: number): Opens[] {
  const land = LAND.find(l => l.keep === k), out: Opens[] = [];
  if (land) out.push({ name: 'New land', what: land.ids.length ? 'A rock with room for two buildings' : 'A rock with two more plots for Rift Taps', art: LAND_ART[LAND.indexOf(land)] });
  for (const d of BUILDINGS) if (d.opens === k) out.push({ name: d.name, what: BUILD_WHAT[d.id] ?? d.what, art: THUMB(d.id) });
  if (k === 5) out.push({ name: 'A second builder', what: 'Two buildings go up at once', art: '/img/v45/scaffold.webp?v=2' });
  if (!out.length) out.push({ name: `Level ${k} for every building`, what: 'No building rises above the Keep', art: THUMB('keep') });
  return out;
}
const warmed = new Set<Tab>();
let floorT = 0;
/** The floor the player stopped on: its hall comes while they read about it. */
function warmFloor(d: number) { clearTimeout(floorT); if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; floorT = window.setTimeout(() => warmHall(hallAt(d)), 500); }
/** The next scene's files, ahead of the tap: a tap must open the finished scene, not a bare or an older stand-in for it. */
function warmNext() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const fresh = !holdState().runs; // v68: nobody has fought here yet, so the battle comes first of all, while the title and the story are read
  if ((tab === 'rift' || tab === 'chests' || tab === 'forge') && !warmed.has(tab)) { warmed.add(tab); const t = tab; setTimeout(() => {
    if (t === 'rift') void warmBattle();
    else if (t === 'forge') void import('./forge3d').then(m => m.warmForge()).catch(() => {});
    else { void import('./chest35').then(m => m.warmChest()).catch(() => {}); void keepPicture(roomSrc('altar', innerWidth >= innerHeight)); for (const k of ['hero', 'gear', 'res']) for (const s of ['', '-open']) void keepPicture(`/img/v47/chest-${k}${s}.webp?v=1`); }
  }, 700); }
  // once the first screen stands, the halls of the places that are open, and of the one that opens next, one by one
  if (warmingHalls) return; const next = ROOM_TABS.filter(([t]) => !roomsWarm.has(t) && inDock().includes(t)); if (!next.length) return; warmingHalls = true;
  setTimeout(async () => {
    const wide = innerWidth >= innerHeight; if (fresh && !warmed.has('rift')) warmed.add('rift');
    if (fresh) await Promise.race([warmBattle(), new Promise(r => setTimeout(r, 15000))]); // a stuck file must not hold the rest for ever
    for (const [t, r] of next) { roomsWarm.add(t); await keepPicture(roomSrc(r, wide)); if (t === 'forge') { void import('./forge3d').catch(() => {}); await keepPicture('/img/v44/forge/still.webp?v=1'); } }
    if (!fresh && !roomsWarm.has('profile')) { roomsWarm.add('profile'); await keepPicture(roomSrc('guild', wide)); } warmingHalls = false;
  }, fresh ? 1200 : 3500);
}
const ROOM_TABS: [Tab, Room][] = [['rift', 'rift'], ['chests', 'temple'], ['squad', 'heroes'], ['forge', 'forge'], ['arena', 'arena'], ['market', 'market']], roomsWarm = new Set<Tab>();
let warmingHalls = false, battleWarm: { key: string; done: Promise<unknown> } | null = null;
/** Everything the next battle needs: its foes, its hall and the hero who leads. */
function warmBattle(): Promise<unknown> {
  const h = leadHero(), model = h && heroModel(h), d = viewDepth || holdState().depth, key = `${d}:${model}`; if (battleWarm?.key === key) return battleWarm.done;
  const done = Promise.all([Promise.all([import('./foes3d'), import('./rift')]).then(([m, r]) => m.warmFoes(r.floorArts(d))), import('./room3d').then(r => r.warmRoom(hallAt(d), model))]).catch(() => { battleWarm = null; });
  battleWarm = { key, done }; return done;
}
const LAND_ART = ['/img/v45/land-south.webp?v=2', '/img/v45/land-far.webp?v=2', '/img/v45/land-far.webp?v=2'];
const runGo = (label = 'Start a run') => ({ label, run: () => go('rift') });
/** Where to look for one kind of ore: raids bring only their own three, a run brings any of the eight. */
const oreFrom = (el: El, r: Rarity) => `${['Often', 'Sometimes', 'Rarely', 'Very rarely'][r]} from a raid to ${RIFTS.filter(x => x.els.includes(el)).map(x => x.name).join(' or ')}${r > 1 ? ', best in Resource chests' : ''}${r ? `. Four ${RARITY[r - 1]} melt into one` : ''}`;
/** v106: a Hero chest that can be opened comes before every plan, on each return to the Town and not only on the first look of a visit. */
const chestCalls = () => isOpen('chests') && canOpenKind('hero');
/** The one goal the Town works towards: the next Keep level, and past the last one the next floor's power. */
function goalNow(): Goal {
  const l = bl('keep'), next = l + 1, job = building('keep');
  if (l >= B_MAX) {
    const h = leadHero(), d = openWorlds(), need = needPower(d), have = h ? heroPower(h) : 0;
    return { title: `Clear floor ${d}`, opens: [{ name: d < LAST_WORLD ? `Floor ${d + 1}` : 'The last guardian', what: 'Better ore and more gold in every room', art: THUMB('gate') }], needs: [{ icon: svg(ICON.bolt, 18), name: 'Hero power', have, need }], ready: have >= need, share: Math.min(1, have / need), strip: `Floor ${d} asks for ${need} power`,
      go: have >= need ? runGo() : { label: 'Get stronger', run: () => strongerSheet(d) } };
  }
  const opens = keepOpens(next), ore = bOre(next, 'keep'), first = opens[0].name, el = bDef('keep').el;
  const needs: Need[] = [{ icon: '<i class="coin"></i>', name: 'Gold', have: S.gold, need: bGold('keep', next), from: 'Runs, gifts and selling in the Market' }, { icon: '<i class="dust"></i>', name: 'Rift Dust', have: S.dust ?? 0, need: bDust('keep', next), from: 'Rift Taps, runs and gifts' }];
  if (ore) needs.push({ icon: matImg(el), name: `${RARITY[ore[0]]} ${ELEMENTS[el].name.toLowerCase()} ore`, have: oreHave(el, ore[0]), need: ore[1], from: oreFrom(el, ore[0]) });
  const ready = needs.every(x => x.have >= x.need), share = needs.reduce((a, x) => a + Math.min(1, x.have / x.need), 0) / needs.length;
  const toKeep = (label: string) => ({ label, run: () => buildingSheet('keep') });
  if (job) { const done = Date.now() >= job.ends; return { title: `Keep ${next}`, line: done ? 'The work is done.' : `${fmtTime(job.ends - Date.now())} left.`, opens, needs: [], ready: done, share: done ? 1 : Math.max(0, 1 - (job.ends - Date.now()) / Math.max(1, job.starts ? job.ends - job.starts : bTime('keep', next))), strip: done ? `Keep ${next} is ready: ${first}` : `Keep ${next} is going up`, go: toKeep(done ? 'Finish the Keep' : 'See the Keep') }; }
  const lack = needs.find(x => x.have < x.need);
  return { title: `Keep ${next}`, opens, needs, ready, share: ready ? 1 : Math.min(0.99, share), strip: ready ? `Raise the Keep to level ${next}` : `Keep ${next} needs ${needs.filter(x => x.have < x.need).map(x => `${costN(x.need - x.have)} ${x === needs[0] ? 'gold' : x === needs[1] ? 'dust' : 'ore'}`).join(', ')}`,
    go: ready ? toKeep('Raise the Keep') : lack === needs[2] && meltFor(el, ore![0], ore![1]) ? toKeep('Melt spare ore') : lack === needs[2] && bl('gate') && placeOpen('gate') ? { label: 'Send a raid for ore', run: () => go('map') } : runGo() };
}
function wells(): Wells {
  const used = S.taps?.length ?? 0, open = openPlots(), cost = tapCost(used), more = islePlots() < ISLE_PLOTS, room = used < open;
  return { used, open, max: ISLE_PLOTS + 2, bits: S.land?.bits ?? 0, need: more ? landNeed(S.land?.pieces ?? 0) : 0, sure: stoneSure(), cost, run: runGo(),
    build: room && S.gold >= cost ? { label: `Build a Rift Tap for ${costN(cost)} gold`, run: buildTap } : undefined,
    warn: (() => { const k = bl('keep') + 1, g = k <= B_MAX ? bGold('keep', k) : 0, short = g - (S.gold - cost); return g && !building('keep') && short > 0 ? `That leaves you ${costN(short)} gold short of Keep&nbsp;level&nbsp;${k}.` : undefined; })(),
    why: !room ? (more ? 'Every open plot is taken. Clear the next one with Driftstone.' : landStage() < 3 ? 'Every open plot is taken. Two more come with Keep level 7.' : 'Every plot is taken.') : `A new Tap costs ${costN(cost)} gold. You need ${costN(cost - S.gold)} more.` };
}
function dayNow(): Day {
  const d = rollDay(), g = taskRest(), part = taskPart(), x = d.paid ? null : taskLack(), list = dayTasks(), free = list.filter(t => swapFor(t)).sort((a, b) => (d.done[a.k] ?? 0) / a.n - (d.done[b.k] ?? 0) / b.n)[0];
  return { paid: !!d.paid, ready: !d.paid && dailyAllDone(), part: `+${part.gold}<i class="coin"></i>`, next: fmtLeft(dayLeft()), swap: free?.k,
    prize: `<span class="go-chips"><span><img src="${SHARD_PIC}" alt="">1</span><span><i class="coin"></i>${costN(g.gold + (x?.kind === 'gold' ? x.n : 0))}</span><span><i class="dust"></i>${costN(g.dust + (x?.kind === 'dust' ? x.n : 0))}</span>${x?.kind === 'ore' ? `<span>${matImg(x.el)}${x.n}</span>` : ''}</span>`,
    prizeSay: `All three bring a key shard, ${g.gold} gold and ${g.dust} dust.`,
    list: list.map(t => ({ k: t.k, say: t.t, word: t.w, art: TASK_PIC[t.to] ?? TASK_PIC.rift, have: Math.min(t.n, d.done[t.k] ?? 0), need: t.n, due: partReady(t) })) };
}
const TWICE_PIC: Record<string, string> = { rooms: '/img/v44/dock-rift.webp?v=1', guards: '/img/v57/guard-crack.webp?v=1', minutes: '/img/v44/ri-deep.webp?v=1', arena: '/img/v55/dock-arena.webp?v=1', raids: '/img/v44/r-map.webp?v=1', forged: '/img/v44/dock-forge.webp?v=1' };
const STEP_PIC: Partial<Record<keyof Reward, string>> = { dust: '/img/v44/r-dust.webp?v=1', glass: '/img/v44/r-minisol.webp?v=1', key: SHARD_PIC, rchest: '/img/v44/chest-res-s.webp?v=1', gchest: '/img/v44/chest-gear-s.webp?v=1', hchest: '/img/v44/chest-hero-s.webp?v=1' };
/** v116: the week's bar and the month's stars, ready to be drawn. */
function barsNow(): Bar[] {
  if (!rhythmOpen()) return [];
  const w = weekNow(), m = monthNow(), prizes = (l: StepNow[]) => l.map(s => { const k = Object.keys(s.r)[0] as keyof Reward; return { at: s.at, pic: STEP_PIC[k]!, what: saysOf(s.r), n: s.r[k], got: s.got, due: s.due }; }), days = (ms: number) => { const n = Math.ceil(ms / 864e5); return n > 1 ? `${n} days left` : 'Last day'; };
  const t = w.theme, open = t.to === 'map' ? !!bl('gate') && placeOpen('gate') : isOpen(t.to as Tab), out: Bar[] = [{ k: 'w', title: 'This week', left: days(w.left), art: t.art, twice: t.id === 'last' ? [] : t.twice.map(k => TWICE_PIC[k]), name: t.name, say: t.say, have: w.pts, unit: 'points', prizes: prizes(w.steps), ...(w.steps.every(s => s.got) ? { done: 'All taken' } : { go: open ? 'Go' : undefined }), goSay: `${t.name}: go there` }];
  if (m) { const d = HEROES.find(x => x.id === m.hero)!, who = shortName(d.name); out.push({ k: 'm', title: 'This month', left: days(m.left), art: ART(heroCut({ cls: d.cls, hid: d.id })), face: true, name: who, say: `Once a day ${who} makes a run for you, as strong as your best hero. It needs no energy and brings half the gold, dust and ore.`, have: m.stars, unit: 'stars', prizes: prizes(m.steps), done: m.lent ? 'Tomorrow' : undefined, go: m.lent || !S.heroes.length ? undefined : 'Try', goSay: `One free run with ${who}` }); }
  return out;
}
const LENT = 'lent116';
/** The hero of the month for one run: as strong as the best hero here, whoever that is, and never among the heroes of the base. */
function lentHero(hid = monthNow()?.hero): Hero | undefined {
  const d = HEROES.find(x => x.id === hid), best = S.heroes.filter(h => !h.hire).sort((a, b) => heroPower(b) - heroPower(a))[0]; if (!d || !best) return undefined;
  const h = { id: LENT, src: 'market', hid: d.id, cls: d.cls, name: d.name, rarity: d.rarity, base: 0, lvl: best.lvl ?? 1, lvl0: best.lvl ?? 1, hire: Date.now() + 864e5 } as unknown as Hero; h.base = heroPower(best) - heroPower(h); return h;
}
function lentRun() { const h = lentLeft() ? lentHero() : undefined; if (h) void holdRun(h, openWorlds(), false, false, 'delve'); }
function openGoals(only: boolean) {
  goalsSheet({
    data: () => ({ day: dayNow(), goal: only ? undefined : goalNow(), bars: only ? [] : barsNow() }), bar: k => k === 'm' ? lentRun() : go(weekNow().theme.to as Tab),
    prize: (k, i, at) => { // v153: one press takes all that the bar has ready
      const r: Reward = {}; for (const j of [i, ...((k === 'w' ? weekNow() : monthNow())?.steps ?? []).map((_, n) => n)]) { const x = takeStep(k, j); if (x) { grant(x, k === 'w' ? 'week' : 'month'); for (const [q, v] of Object.entries(x) as [keyof Reward, number][]) r[q] = (r[q] ?? 0) + v; } } if (!Object.keys(r).length) return; save(); climb('coin'); render(); rise(at, saysOf(r)); }, toTask: taskGo, claim: () => { claimTasks(); render(); },
    take: (k, at) => { const t = dayTasks().find(x => x.k === k); if (!t || !partReady(t)) return; const p = taskPart(), d = rollDay(); (d.got ??= []).push(k); d.part = { gold: (d.part?.gold ?? 0) + p.gold, dust: (d.part?.dust ?? 0) + p.dust }; S.gold += p.gold; S.dust = (S.dust ?? 0) + p.dust; save(); track('task_part_taken', { task: k }); climb('coin'); render(); rise(at, `+${p.gold} gold, +${p.dust} dust`); },
    swap: k => { const t = dayTasks().find(x => x.k === k), to = t && swapFor(t), d = rollDay(); if (!t || !to) return; d.tasks = d.tasks!.map(q => q === k ? to.k : q); d.swap = true; save(); track('task_swapped', { from: k, to: to.k }); sfx('good'); },
  }, only);
}
const growNow = () => openGoals(false);
/** The three tasks of the day alone, from the Rift screen. */
const tasksSheet = () => openGoals(true);
function landNext() {
  const i = landStage(), l = LAND[i]; if (!l) return;
  landSheet({ name: l.name, art: LAND_ART[i], opens: keepOpens(l.keep).slice(1).concat(l.ids.length ? [] : [{ name: 'Two plots for Rift Taps', what: 'More Rift Dust while you are away', art: '/img/v45/thumb-tap.webp?v=2' }]), keep: l.keep, at: bl('keep'), go: { label: 'Go to the Keep', run: () => buildingSheet('keep') } });
}
/** "Get stronger": every step the player can take now, the most power for the least first. Depth 0: no floor is asked for. */
function strongerSheet(depth: number) {
  const h = leadHero(); if (!h) { go('squad'); return; }
  const name = h.name.split(',')[0], steps: (Plan['steps'][number] & { w: number })[] = [], locked: string[] = [];
  const spare = S.items.filter(i => !worn(i.id) && !listed(i.id) && canWear(i, h));
  const best = new Map<string, number>(); for (const i of spare) { const on = S.items.find(x => x.id === kit(h)[i.slot]), up = itemPower(i) - (on ? itemPower(on) : 0); if (up > (best.get(i.slot) ?? 0)) best.set(i.slot, up); }
  const wear = [...best.values()].reduce((a, b) => a + b, 0), mats = Object.values(S.mats).reduce((a, b) => a + b, 0), l = h.lvl ?? 1, c = lvlCost(h);
  if (isOpen('squad')) {
    if (wear > 0) steps.push({ w: 1000, icon: svg('<path d="M12 19V6M6 11l6-6 6 6"/>', 20), what: `Wear better gear on ${name}`, gain: `+${wear}`, cost: 'Free', go: { label: 'Equip', run: () => { const was = heroPower(h); autoEquip([h], true); save(); render(); strongerSheet(depth); showPower(h as never, was, document.querySelector('.g38 h2')); } } });
    if (l < lvlCap()) steps.push({ w: S.gold >= c.gold && (S.dust ?? 0) >= c.dust ? 500 : 60, icon: '<i class="dust"></i>', what: `Level ${name} up to ${l + 1}`, gain: `+${growOf(h)}`, cost: `${costN(c.gold)} gold, ${c.dust} dust`, go: S.gold >= c.gold && (S.dust ?? 0) >= c.dust ? { label: 'Level up', run: () => { const was = heroPower(h); if (!levelHero(h as never)) return; sfx('equip'); render(); strongerSheet(depth); const b = document.querySelector('.g38 h2'); showPower(h as never, was, b); } } : { label: 'Open hero', run: () => openHero(h.id) } });
    else if (bl('hall') < B_MAX) steps.push({ w: 300, icon: svg(ICON.lock, 18), what: `${name} is at level ${l} of ${lvlCap()}`, gain: `Up to level ${lvlCap() + 3}`, cost: hallStep() === 'keep' ? `The Hall of Oaths needs Keep level ${Math.max(2, bl('hall') + 1)}` : `Hall of Oaths level ${bl('hall') + 1} raises the limit`, go: { label: 'Go', run: () => { const id = hallStep(); go('home'); setTimeout(() => buildingSheet(id), 350); } } });
    steps.push({ w: 200, icon: '<i class="coin"></i>', what: 'Train attack, health and more', gain: '+1 to +5', cost: 'Gold and dust, a lucky strike counts more', go: { label: 'Upgrade', run: () => upgradesSheet('heroes', h.id) } });
  } else locked.push('Heroes open at room 5 of floor 1.');
  if (isOpen('forge')) { if (canForge()) steps.push({ w: 700, icon: svg('<path d="M4 9h11a4 4 0 004-3h1v4a5 5 0 01-5 5v2h2v3H7v-3h2v-2a6 6 0 01-5-6z"/>', 20), what: 'Forge gear', gain: '+10 to +30', cost: `You have ${mats} ore, no gold needed`, go: { label: 'Forge', run: () => go('forge') } }); else locked.push('Bring ore back to forge gear.'); }
  else locked.push('The Forge opens with your first ore.');
  if (isOpen('chests')) steps.push({ w: canOpenKind('hero') ? 650 : 40, icon: svg(ICON.key, 20), what: 'Find a rarer hero', gain: `+${GROW[2]} to +${GROW[4]} a level`, cost: canOpenKind('hero') ? 'A key is ready' : shardsText(), go: { label: canOpenKind('hero') ? 'Open a chest' : 'Temple', run: () => { lookAt('hero'); go('chests'); } } });
  if (isOpen('squad')) { // v51: gear levels, the next rarity and relics count too, each only when it can be paid now
    const worn1 = SLOTS.map(k => wornIn(h, k)).filter((i): i is Item => !!i).map(i => ({ i, c: gearCheck(i) })).filter(x => x.c.ok && !x.c.glass).map(x => ({ ...x, up: itemPower({ ...x.i, plus: (x.i.plus ?? 0) + 1 }) - itemPower(x.i) })).sort((a, b) => b.up - a.up)[0];
    if (worn1 && worn1.up > 0) steps.push({ w: 450, icon: svg('<path d="M12 19V6M6 11l6-6 6 6"/>', 20), what: `Level up ${worn1.i.name}`, gain: `+${worn1.up}`, cost: `${worn1.c.dust} dust and ${worn1.c.ore} ore`, go: { label: 'Upgrade', run: () => upgradesSheet('gear', h.id) } });
    const fl = flameReady(h); if (fl) steps.push({ w: 850, icon: '<img src="/img/v52/flame.webp?v=1" alt="" width="16" height="25">', what: `Light the ${fl.nth} flame on ${name}`, gain: `+${fl.gain}`, cost: 'Burns spare heroes', go: { label: 'To the Pyre', run: () => openPyre(h.id) } });
    const up = raiseReady(h); if (up) steps.push({ w: 900, icon: svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', 20), what: `Raise ${name} to ${TIER[h.rarity + 1]}`, gain: `+${up.gain}`, cost: 'The road is walked, only gold and dust', go: { label: 'Raise', run: () => openHero(h.id) } });
    const rel = relicReady(); if (rel) steps.push({ w: 600, icon: '<img class="mimg" src="/img/v45/thumb-relics.webp?v=2" alt="" width="26" height="26">', what: `Level up ${rel.x.name}`, gain: `+${rel.gain}`, cost: 'Spare copies, no gold', go: { label: 'Relics', run: () => go('relics') } });
  }
  // v50 (owner: "my Legendary has 187 of 250"): a rare hero starts near the others and pulls away level by level, so say how far it goes
  const full = 3 + 3 * B_MAX, far = heroPower(h) + growOf(h) * Math.max(0, full - l), floor = WORLDS.reduce((a, _, i) => (needPower(i + 1) <= far ? i + 1 : a), 1);
  const road = l < full ? `${name} is ${/^[AEIOU]/.test(TIER[h.rarity]) ? 'an' : 'a'} ${TIER[h.rarity]} hero: +${growOf(h)} power with each level. At level ${full}, with the Hall full, that is <b>${fmtN(far)}</b>, enough for ${theFloor(floor)}, floor ${floor}.` : '';
  planSheet({ road, hero: name, have: heroPower(h), need: depth ? needPower(depth) : 0, steps: steps.sort((a, b) => b.w - a.w).slice(0, 5), locked });
}
const MOVE_NAME: Record<string, string> = { market: 'Market', vault: 'Temple of Keys', relics: 'Relic Hall', plot: 'Listening Well' };
function startMove(key: string, o: { title?: string; say?: string; done?: () => void; noCancel?: boolean; cancel?: () => void } = {}) {
  if (!town3d || tab !== 'home') return;
  document.querySelector('.t3-movebar')?.remove();
  const name = key.startsWith('tap') ? 'Rift Tap' : MOVE_NAME[key] ?? bDef(key as BId)?.name ?? 'Building';
  const bar = document.createElement('div'); bar.className = 't3-movebar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', o.title ?? `Move ${name}`);
  const sayOk = o.say ?? town3d.moveSay ?? 'Pick open ground, or drag it.';
  bar.innerHTML = `<p><b>${o.title ?? `Move ${name}`}</b><span id="mv-say">${sayOk}</span></p><div>${o.noCancel ? '' : '<button class="btn" id="mv-no">Cancel</button>'}<button class="btn primary" id="mv-ok">Place here</button></div>`;
  app.appendChild(bar);
  const ok = bar.querySelector<HTMLButtonElement>('#mv-ok')!, say = bar.querySelector<HTMLElement>('#mv-say')!;
  ok.disabled = true;
  // the first move opens the whole shard: the island switches to the build-anywhere plan before the building lifts
  const fresh = !S.town?.[POS]; if (fresh) town3d.setLayout({}, shardStage());
  const lift = () => {
    if (!town3d || !bar.isConnected) return;
    const started = town3d.beginMove(key, free => { ok.disabled = !free; say.textContent = free ? sayOk : town3d?.moveSay ?? 'No room there. Try open ground.'; });
    if (!started) bar.remove();
  };
  if (fresh) setTimeout(lift, 450); else lift();
  const done = (commit: boolean) => {
    const spot = town3d?.endMove(commit) ?? null; bar.remove();
    if (!spot && fresh) town3d?.setLayout(townPos(), shardStage());
    if (!spot && o.cancel) o.cancel();
    if (spot) { S.town = S.town ?? {}; S.town[POS] = { ...(S.town[POS] ?? {}), ...(town3d?.layoutNow?.() ?? {}), [key]: spot }; save(); sfx('equip'); track('building_moved', { key }); render(); if (o.done) o.done(); else toast(`${name} moved.`); }
  };
  ok.onclick = () => done(true); const no = bar.querySelector<HTMLButtonElement>('#mv-no'); if (no) no.onclick = () => done(false);
  ok.focus();
}
/** a Rift Tap built while the 3D base was tried has no plot in the painted Town: it takes a free one */
function tapsHome() { const lost = (S.taps ?? []).filter(t => S.town?.pos && !S.town.pos[t.id] && S.town.pos3); if (!lost.length || !town3d) return; for (const t of lost) { const q = town3d.freeSpot(t.id); if (!q) break; S.town!.pos![t.id] = q; town3d.setLayout(townPos(), shardStage()); town3d.update(townPlots()); } save(); }
function mountTown() {
  const host = app.querySelector<HTMLElement>('#t3'); if (!host) return;
  if (town3d) { town3d.setLayout(townPos(), shardStage()); town3d.attach(host); town3d.update(townPlots()); if (!BASE3) tapsHome(); landSeen(); landGrew(); placeSeen(); weekSeen(); return; }
  if (town3dLoading) return;
  town3dLoading = true;
  const fail = () => { town3dFailed = true; town3d?.dispose(); town3d = null; if (tab === 'home') render(); };
  // v29: the painted Town from the owner's key art
  (BASE3 ? import('./town3d') : import('./town2d')).then(m => {
    town3d = m.createTown({
      reduced,
      onFail: fail,
      onPick: key => app.querySelector<HTMLElement>(`.t3l[data-pick="${key}"] button`)?.click(),
      onHold: key => startMove(key),
      wild: { get: i => S.town?.wild?.[i], set: (i, done) => { const t = S.town ??= {}; (t.wild ??= {})[i] = done; save(); } },
    });
    if (!town3d) { fail(); return; }
    if (holdRunning) { dropTown(); return; } // a run started while the Town was loading
    if (tab === 'home') mountTown();
  }).catch(fail).finally(() => { town3dLoading = false; });
}

// ---------- the Rift: the battle screen, next to Town in the dock ----------
// Each depth is a floor of fifty rooms (floorRooms(), rooms.ts), like a chapter: its own name and painting, a best room, six chests on the way.
// Names without an article; a sentence adds "the" (theFloor), so it never reads "Clear The Breach Deck".
// v50: thirty of them, in six star systems: names, lines, guardians, halls and pictures live in worlds.ts.
const FLOORS = WORLDS.map(x => x.name);
const theFloor = (d: number) => (/^The |'s /.test(FLOORS[d - 1]) ? FLOORS[d - 1].replace(/^The /, 'the ') : 'the ' + FLOORS[d - 1]);
/** The deepest world this guild may enter. */
const openWorlds = () => Math.min(LAST_WORLD, holdState().depth);
/** The way down from a world is won: its guardian fell, or runs came close often enough (REACH_OPEN, rooms.ts). */
const wayWon = (d: number) => { const hs = holdState(); return ((hs.rooms ?? {})[d] ?? 0) >= floorRooms(false) || (hs.r8?.[d] ?? 0) >= REACH_TIMES; };
/** v50: a new star also needs a Keep strong enough to throw a chain that far, so the Town and the tunnels grow together. */
const chainShort = (d: number) => d <= LAST_WORLD && bl('keep') < keepFor(d);
/** Opens the next world when it is due; returns its number, or 0. */
function openNext() { const hs = holdState(), d = hs.depth + 1; if (d > LAST_WORLD || !wayWon(hs.depth) || chainShort(d)) return 0; hs.depth = d; return d; }
// v158 chest track for the fifty-room floor: six chests, worth together what the four of the twenty-room floor were worth, so the
// economy of v96 stands. Rare ore of the floor's element lies at 20 (one) and 50 (two). holdState() knows which old chest is which new one.
interface Ms { at: number; gold: number; dust: number; ore?: El; oreN?: number; glass?: number }
const FLOOR_EL = (d: number) => (Object.keys(ELEMENTS) as El[])[(d - 1) % Object.keys(ELEMENTS).length];
const MS = (d: number): Ms[] => [
  { at: 5, gold: 30 + 10 * d, dust: 5 + d }, { at: 10, gold: 30 + 10 * d, dust: 5 + 2 * d }, { at: 20, gold: 0, dust: 30 + 8 * d, ore: FLOOR_EL(d), oreN: 1, glass: 5 },
  { at: 30, gold: 160 + 50 * d, dust: 40 + 10 * d }, { at: 40, gold: 100 + 30 * d, dust: 20 + 5 * d }, { at: 50, gold: 200 + 70 * d, dust: 40 + 10 * d, ore: FLOOR_EL(d), oreN: 2, glass: 15 },
];
const msWhat = (m: Ms) => [m.ore && `${m.oreN === 2 ? 'two' : 'a'} Rare ${ELEMENTS[m.ore].name.toLowerCase()} ore`, m.gold && `${m.gold} gold`, m.dust && `${m.dust} dust`, m.glass && `${m.glass} Minisol`].filter(Boolean).join(', ');
// Room gold: the rift pays piles that grow over the first decade; a 50-room floor would pay about 8 times a 10-room one.
// This brings a full floor to about 2.5 times the old pay. The tutorial floor (10 rooms) keeps full pay.
const ROOM_GOLD_K = 0.42; // v158: a run is two and a half times as long and costs twice the energy, so a day brings about as much gold as with twenty rooms
// Delve gold comes from the gold banked in cleared rooms; this rate keeps a floor 1 clear near its v12 pay.
const BANK_RATE = 1; // the rift's room piles are already in real gold, Gold tooth and depth included
// v16: the Long watch talent adds an hour of patrol per level.
const patrolMax = () => (12 + talent('patrol')) * 3600_000;
const QUICK_PATROL = 3 * 3600_000; // three hours of patrol for a run's worth of energy (v47: one hour never paid for it)
// Patrol pays by how far the player has reached: a floor's worth per floor below the open one plus the best room on it,
// counted in tenths of a 50-room floor so the rate stays where it was with 10-room floors.
const reach = () => { const hs = holdState(), F = floorRooms(false); return ((openWorlds() - 1) * F + ((hs.rooms ?? {})[openWorlds()] ?? 0)) * 10 / F; };
const patrolRate = () => { const p = Math.max(1, reach()); return { gold: Math.round(10 + 1.5 * p), dust: Math.round(2 + 0.2 * p) }; }; // per hour
function patrolHaul() {
  const hs = holdState(); if (hs.patrol === undefined) return { gold: 0, dust: 0, ms: 0 };
  if (hs.patrol > Date.now()) hs.patrol = Date.now();
  const ms = Math.max(0, Math.min(patrolMax(), Date.now() - hs.patrol)), r = patrolRate();
  return { gold: Math.floor(r.gold * ms / 3600_000), dust: Math.floor(r.dust * ms / 3600_000), ms };
}
function readyMs() {
  const hs = holdState(), got = hs.ms ?? [], out: string[] = [];
  for (let d = 1; d <= openWorlds(); d++) { const best = (hs.rooms ?? {})[d] ?? 0; for (const m of MS(d)) if (best >= m.at && !got.includes(`${d}:${m.at}`)) out.push(`${d}:${m.at}`); }
  return out;
}
function collectables() {
  const ph = patrolHaul(), ms = readyMs(), builds = S.builds!.filter(b => Date.now() >= b.ends);
  const qr = raidsReady();
  const sluice = sluiceStore(), taps = tapsStored();
  return { ph, ms, builds, qr, sluice, taps, any: ph.gold > 0 || sluice.ore > 0 || ms.length > 0 || builds.length > 0 || qr > 0 };
}
/** Why a world is shut, in one sentence. */
function lockOf(d: number) {
  const open = openWorlds(), r8 = holdState().r8?.[open] ?? 0;
  return d === open + 1 && wayWon(open) && chainShort(d) ? `The way to ${systemOf(d).name} is found. The chain reaches it at Keep level ${keepFor(d)}, yours is ${bl('keep')}.` : d === open + 1 ? `Clear ${theFloor(open)}, or reach room ${REACH_OPEN} there twice (${r8} of 2).` : `Opens after ${theFloor(d - 1)}.`;
}
/** v50: the star map is shown once a second world is open. */
const mapOpen = () => openWorlds() > 1;
let viewDepth = 0;
const RV_YAW = 0.9; // three-quarter view, facing the player
let warm = false;
function riftView() {
  if (!warm) { warm = true; setTimeout(() => { import('./rift').catch(() => { warm = false; }); void galaxy().catch(() => {}); }, 1500); } // v47: the battle is loaded before Start is pressed
  const hs = holdState(), afford = canRun(), open = openWorlds(), F = floorRooms(false), got = hs.ms ?? [];
  const first = !hs.runs;
  // v17: every floor is on the row; floors past the open one show locked, with what opens them
  if (!viewDepth || viewDepth > LAST_WORLD) viewDepth = Math.min(open, Math.max(1, +(S.flags.lastDepth ?? open)));
  if (first) viewDepth = 1;
  const hero = leadHero();
  const col = collectables(), ph = col.ph;
  const floors: RsFloor[] = Array.from({ length: first ? 1 : LAST_WORLD }, (_, i) => {
    const d = i + 1, best = (hs.rooms ?? {})[d] ?? 0, ms = MS(d), locked = d > open;
    // v16: chests sit evenly along the rail (rooms 5 and 10 would touch at a true scale); the fill follows the same steps
    const railAt = (r: number) => { let a = 0, pa = 0; for (let k = 0; k < ms.length; k++) { const b = ms[k].at, pb = (k + 1) / ms.length * 100; if (r <= b) return pa + (pb - pa) * (r - a) / Math.max(1, b - a); a = b; pa = pb; } return 100; };
    return { d, name: FLOORS[i], line: WORLDS[i].line, star: mapOpen() ? systemOf(d) : undefined, art: worldArt(d), best, rooms: F, rec: needPower(d), fill: Math.min(100, railAt(best)), locked, again: dayChest(d), tale: Math.min(5, Math.max(hs.tale?.[d] ?? 0, Math.floor((best + 4) / 10))), // pagesFound() of tales158.ts, without its words
      lock: lockOf(d),
      chests: ms.map(m => { const id = `${d}:${m.at}`, done = got.includes(id); return { id, at: m.at, what: msWhat(m), brings: chips({ gold: m.gold, dust: m.dust, ore: m.ore ? m.oreN ?? 1 : 0, glass: m.glass }), state: done ? 'done' : best >= m.at ? 'ready' : '', pos: railAt(m.at) } as RsChest; }) };
  });
  const extra = [col.ms.length && `${col.ms.length} ${col.ms.length === 1 ? 'chest' : 'chests'}`, col.builds.length && `${col.builds.length} ${col.builds.length === 1 ? 'build' : 'builds'}`, col.sluice.ore && `${col.sluice.ore} ore`, col.taps && !col.sluice.ore && 'dust from the wells', col.qr && 'raid haul'].filter(Boolean) as string[];
  const gather = extra.length > 0; // patrol alone is collected by the Patrol button itself
  const d0 = rollDay(), taskBadge = !d0.paid && (dailyAllDone() || dayTasks().some(partReady));
  const haul = [ph.gold && `${ph.gold} gold`, ph.dust && `${ph.dust} dust`].filter(Boolean).join(' and ');
  const runs = hs.runs ?? 0;
  const left: RsSide[] = first ? [] : [
    ...(gather || met('patrol', runs >= 2 && ph.gold > 0) ? [gather ? { key: 'collect', label: 'Collect', icon: img('chest-sm', '', ''), badge: true, ember: true, aria: `Collect all: ${[haul, ...extra].filter(Boolean).join(', ')}` }
      : { key: 'patrol', label: 'Patrol', icon: img('chest-sm', '', ''), ring: Math.min(1, ph.ms / patrolMax()), aria: `Patrol: ${haul || 'nothing yet'} gathered. Fills for up to ${Math.round(patrolMax() / 3600_000)} hours. Tap to collect` }] : []),
    ...(met('tasks', taskBadge || runs >= 3) ? [{ key: 'tasks', label: 'Tasks', icon: rsPic('tasks'), badge: taskBadge, aria: `Daily tasks${taskBadge ? ', reward ready' : ''}` }] : []),
  ];
  const tw = twistOf(dayKey());
  const quick: RsSide[] = first ? [] : [
    ...(met('quick', runs >= 5) ? [{ key: 'quick', label: 'Patrol +3 h', say: `${SHORT_COST} energy, the haul at once`, pay: ['r-gold', 'r-dust'], icon: rsPic('quick'), aria: `Quick patrol: ${SHORT_COST} energy for ${QUICK_PATROL / 3600_000} hours of patrol at once` }] : []),
  ];
  const modes: RsSide[] = first ? [] : [
    ...(halls73Open() ? [(n => ({ key: 'season', label: 'Halls', say: 'Thirteen halls of the season', pay: ['laurel', 'r-gold'], badge: !!n, icon: `<img class="rs-pic" src="/img/v55/seal.webp?v=1" alt="" width="44" height="44" decoding="async">`, aria: `Halls of the season${n ? ', a goal can be taken' : ''}` }))(ready73())] : []),
    ...(farOpen() ? [{ key: 'far', label: 'Far side', say: 'Thirty worlds once more', pay: ['r-dust', 'laurel'], icon: '<img class="rs-pic" src="/img/v50/verge-star.webp?v=1" alt="" width="44" height="44" decoding="async">', aria: `The far side: thirty worlds once more, ${farMarks()} of 60 marks` }] : []),
    ...(deepOpen() ? [{ key: 'deep', label: 'Deep run', say: `${floorRooms(false, true)} rooms, far tougher`, pay: ['shard', 'r-gold'], icon: rsPic('deep'), aria: `Deep run: ${floorRooms(false, true)} rooms, far tougher${(holdState().deep ?? 0) ? `, your best is room ${holdState().deep}` : ''}` }] : []),
    ...(endlessOpen() ? [{ key: 'endless', label: 'Survival', say: 'Foes stronger every minute', pay: ['shard', 'r-dust'], icon: rsPic('endless'), aria: 'Survival: foes stronger every minute, with prizes every week' }] : []),
    ...(met('today', runs >= 4) ? [{ key: 'twist', label: 'Daily twist', say: tw.name, icon: rsPic('today'), aria: `Today in the Rift: ${tw.name}. ${tw.text}` }] : []),
    ...(musterOpen() ? [(mk => ({ key: 'muster', label: 'Muster', say: `${mk.n} of 5 seats filled`, pay: ['shard'], icon: '<img class="rs-pic" src="/img/v44/s-guild.webp?v=1" alt="" width="44" height="44" decoding="async">', badge: mk.ready, aria: `The Muster: ${mk.n} of 5 seats filled${mk.ready ? ', the fire waits' : ''}` }))(musterMark())] : []),
    ...quick,
  ];
  const right: RsSide[] = first ? [] : [
    ...(bl('gate') && placeOpen('gate') ? [{ key: 'raids', label: 'Raids', icon: '<img class="rs-pic" src="/img/v44/r-map.webp?v=1" alt="" width="44" height="44" decoding="async">', badge: raidsReady() > 0, aria: `Raids${raidsReady() ? ', a haul is ready' : ''}` }] : []),
  ];
  rsModel = { floors, cur: viewDepth - 1, first, hero: hero && { name: hero.name.split(',')[0], power: heroPower(hero), cut: faceImg(hero) },
    canRaise: isOpen('squad'), pay: !first && hero && payOf(hero) < 1 ? restLine(hero) : undefined, start: { afford, cost: RUN_COST, wait: fmtLeft(msUntil()) }, left, right, modes };
  return riftScreen(rsModel, RS_DEPS);
}
let rsModel: RsModel | null = null;
/** Photographed props on the Rift buttons (art-src/icons44). */
function rsPic(k: 'quick' | 'tasks' | 'today' | 'deep' | 'endless') { return `<img class="rs-pic" src="/img/v44/${k === 'endless' ? 'r-glass' : `ri-${k}`}.webp?v=1" alt="" width="44" height="44" decoding="async">`; }
// v50: the star map asks main.ts what is open and hands back where to go.
const galaxyDeps: import('./galaxy').GalaxyDeps = { open: openWorlds, level: () => bl('keep'), best: d => (holdState().rooms ?? {})[d] ?? 0, rooms: floorRooms(false), power: () => { const h = leadHero(); return h ? heroPower(h) : 0; }, lock: lockOf,
  enter: d => { viewDepth = d; S.flags.lastDepth = d; save(); if (tab === 'rift') render(); else go('rift'); }, keep: () => { go('home'); setTimeout(() => buildingSheet('keep'), 300); } };
/** v51: the map and its styles come with the first look at the Rift, not with the first screen. */
const galaxy = () => import('./galaxy').then(m => { m.setGalaxy(galaxyDeps); return m; });
const openGalaxy = (d?: number) => { const from = tab; void galaxy().then(m => { if (tab === from && !document.querySelector('.gx, .holdrun, .title, .story-play')) m.openGalaxy(d); }).catch(() => toast('The map did not load. Check your connection and try again.', 'warn')); };
const resultSheet = () => void galaxy().then(m => { if (tab === 'home' && !screenBusy()) m.resultSheet(); }).catch(() => {});
const RS_DEPS: RsDeps = { svg, lock: ICON.lock, bolt: svg(ICON.bolt, 18) };
/** v37: how the Rift behaves today, and what comes next. */
function twistSheet() {
  const t = twistOf(dayKey());
  const m = modal(`<div class="panel ec-sheet twsheet"><div class="ec-head"><h2>Today: ${t.name}</h2><button class="iconbtn x" id="tx" aria-label="Close">${svg(ICON.close, 18)}</button></div>
    <p class="tw-main">${t.text}</p><p class="tw-tip">${t.tip}</p>
    <ul class="tw-next">${[1, 2].map(n => { const q = twistOf(dayKey(), n); return `<li><b>${n === 1 ? 'Tomorrow' : 'The day after'}</b><span>${q.name}. ${q.text}</span></li>`; }).join('')}</ul>
    <p class="hu-note">The Rift changes at midnight, the same way for every guild. Duels stay as they are.</p></div>`);
  m.querySelector('#tx')!.addEventListener('click', () => closeModal(m)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
}
function patrolCollect() {
  const p = patrolHaul(); if (!p.gold && !p.dust) { toast(`Orindel's chain-men are still out on the edge. They gather gold and dust for up to ${Math.round(patrolMax() / 3600_000)} hours.`); return; }
  const pg = p.gold; S.gold += pg; S.dust = (S.dust ?? 0) + p.dust; holdState().patrol = Date.now(); save(); sfx('coin'); render(); toast(`Patrol back: +${pg} gold, +${p.dust} dust`);
}
function bindRiftScreen() {
  if (!rsModel) return;
  const hero = leadHero();
  bindRift(app, rsModel, RS_DEPS, {
    art: bindArt,
    tale: d => void import('./tales158').then(t => t.openTale(d)).catch(() => toast('The page did not load. Check your connection and try again.', 'warn')),
    map: d => openGalaxy(d), floor: d => { viewDepth = d; if (d <= openWorlds()) { S.flags.lastDepth = d; save(); warmFloor(d); } sfx('tap'); },
    start: riftStart, claim: claimMilestone, raise: () => strongerSheet(viewDepth), gear: () => { openGear(); go('squad'); },
    hero: () => { holdState().mode = 'delve'; holdStart(); },
    locked: msg => toast(msg),
    side: k => ({ muster: musterSheet, collect: collectAll, patrol: patrolCollect, quick: quickPatrol, gifts: giftSheet, tasks: tasksSheet, raids: () => go('map'), twist: twistSheet,
      far: () => openFar(), season: () => openSeason(ready73() ? { tab: 'goals' } : {}), endless: () => { holdState().mode = 'hold'; holdStart(); }, deep: () => { holdState().mode = 'deep'; holdStart(); } } as Record<string, () => void>)[k]?.(),
    mountHero: host => { const mu = hero && heroModel(hero); if (mu) stage3d(host, mu, { clip: 'idle', spin: 0, drag: false, tilt: 0.12, zoom: 2.1 }).then(st => { if (st) st.pivot.rotation.y = RV_YAW; }); },
  });
}
/** v63: the card or the line in Town has said it all, so a new base's first run begins at once; later the same tap opens the Rift. */
function firstRun() { go('rift'); const h = leadHero(); if (h && !holdState().runs) void holdRun(h, 1, false, true, 'delve'); else if (bare) { bare = false; render(); } }
function riftStart() {
  const hs = holdState(), hero = leadHero();
  if (!hero) { toast('All your heroes are away on raids.', 'warn'); return; }
  const first = !hs.runs;
  if (!first && viewDepth > openWorlds()) return; // a locked tunnel: its Start says why
  // v16: not enough energy opens the energy sheet (gifts, a Minisol refill, or a practice run) instead of starting.
  if (!first && !canRun()) { energySheet({ practise: () => holdRun(hero, viewDepth || 1, true, false, 'delve') }); return; }
  hs.mode = 'delve';
  const go2 = () => holdRun(hero, first ? 1 : viewDepth || 1, false, first, 'delve');
  const card = document.querySelector<HTMLElement>('.rs');
  // The one moment of this screen: the hero walks into the tunnel as its depths rush up.
  // While it plays, the other buttons on the screen are off so a second tap cannot start anything else.
  if (card && !reduced()) {
    if (card.classList.contains('descend')) return;
    card.classList.add('descend'); sfx('tap');
    document.querySelectorAll<HTMLButtonElement>('.rs button').forEach(b => b.disabled = true);
    setTimeout(go2, 620);
  } else go2();
}
// Pays one floor chest. Returns what it gave, or null when it was claimed already or not reached.
function payMs(id: string): Ms | null {
  const hs = holdState(), [d, at] = id.split(':').map(Number);
  if ((hs.ms ??= []).includes(id) || ((hs.rooms ?? {})[d] ?? 0) < at) return null;
  const m = MS(d).find(x => x.at === at); if (!m) return null;
  hs.ms.push(id); S.gold += m.gold; S.dust = (S.dust ?? 0) + m.dust; if (m.ore) { addMat(m.ore, 1, m.oreN ?? 1); S.flags.oreRun = true; }
  if (m.glass) winGlass(m.glass);
  track('chest_opened', { kind: 'floor', depth: d, at });
  return m;
}
function claimMilestone(id: string) {
  const m = payMs(id); if (!m) return;
  save(); sfx('coin'); buzz(30);
  const b = document.querySelector<HTMLElement>(`[data-ms="${id}"]`);
  if (b && !reduced()) { b.classList.add('pop'); setTimeout(render, 650); } else render();
  toast('Room chest', 'ok', { gains: gainsOf(m.gold, m.dust, m.glass, m.ore ? m.oreN ?? 1 : 0, m.ore) });
}
/** Coins, dust, Minisol and ore as notice pictures; zeros are left out. */
const gainsOf = (gold = 0, dust = 0, glass = 0, ore = 0, el: El = 'iron'): Gain[] => [
  { icon: '<i class="coin"></i>', n: gold, name: 'gold' }, { icon: '<i class="dust"></i>', n: dust, name: 'dust' },
  { icon: glassIcon(20), n: glass, name: 'Minisol' }, { icon: matImg(el), n: ore, name: `Rare ${ELEMENTS[el].name}` },
].filter(g => g.n > 0);
// Collect all: patrol, ready floor chests and finished builds in one tap; a raid that is home opens after.
function collectAll() {
  const c = collectables(), hs = holdState(); let gold = 0, dust = 0;
  if (c.ph.gold || c.ph.dust) { const pg = c.ph.gold; S.gold += pg; S.dust = (S.dust ?? 0) + c.ph.dust; hs.patrol = Date.now(); gold += pg; dust += c.ph.dust; }
  let glass = 0; const ores: Partial<Record<El, number>> = {};
  for (const id of c.ms) { const m = payMs(id); if (m) { gold += m.gold; dust += m.dust; glass += m.glass ?? 0; if (m.ore) { ores[m.ore] = (ores[m.ore] ?? 0) + (m.oreN ?? 1); } } }
  if (c.sluice.ore) { const got = takeSluice(true); gold += got.gold; for (const [el, k] of Object.entries(got.ore) as [El, number][]) ores[el] = (ores[el] ?? 0) + k; }
  if (c.taps) dust += collectTaps();
  for (const b of c.builds) finishBuild(b.id, true);
  const raids = raidsPlain();
  save(); sfx('coin'); buzz(30); track('collect_all', { chests: c.ms.length, builds: c.builds.length, raids });
  const parts = [c.builds.length && `${c.builds.length} ${c.builds.length === 1 ? 'upgrade' : 'upgrades'} done`].filter(Boolean);
  const kinds = Object.entries(ores) as [El, number][], oreN = kinds.reduce((a, [, k]) => a + k, 0); // v129: more than two kinds of ore are one number
  const gains = [...gainsOf(gold, dust, glass), ...(kinds.length > 2 ? [{ icon: resIcon('ore', 22), n: oreN, name: 'ore' }] : kinds.flatMap(([el, k]) => gainsOf(0, 0, 0, k, el)))];
  const more = parts.length + gains.length > 0;
  render(); if (more) toast(parts.length ? parts.join(', ') : 'Collected', 'ok', { gains });
  if (raids || !more) meetRaid(undefined, more); // hauls on their sheet; a question from the road waits for its own press
}
/** v47: what it costs and exactly what it brings, before the energy goes. */
function quickPatrol() {
  const r = patrolRate(), h = QUICK_PATROL / 3600_000, who = freshest(), pay = who ? payOf(who) : 1, g = Math.round(r.gold * h * pay), du = Math.round(r.dust * h * pay), can = canRun(SHORT_COST); // v55: it counts as a run, v62: of the least tired Marshal
  const m = modal(`<div class="panel ec-sheet qp47"><div class="ec-head"><h2>Quick patrol</h2><button class="iconbtn x" data-x aria-label="Close">${svg(ICON.close, 18)}</button></div><div class="ec-body">
    <p class="ec-line">${who ? `${shortName(who.name)} brings ${h} hours of patrol at once.` : `Your squad brings ${h} hours of patrol at once.`}</p>
    <div class="haul-grid"><span class="htile gold"><i class="coin big"></i><small>+${g} gold</small></span><span class="htile tdust"><i class="dust big"></i><small>+${du} dust</small></span></div>
    ${who ? `<p class="ec-fine">It counts as a run. ${restLine(who)}</p>` : ''}
    <button class="btn primary big" data-ok>${can ? 'Send the patrol' : 'Get energy'}<small>${boltIcon(14)}${SHORT_COST} of your ${energy()}/${energyCap()}</small></button></div></div>`);
  m.querySelector('[data-x]')!.addEventListener('click', () => closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  m.querySelector('[data-ok]')!.addEventListener('click', () => {
    closeModal(m); if (!spendEnergy(SHORT_COST)) { energySheet(); return; }
    if (who) countRun(who); S.gold += g; S.dust = (S.dust ?? 0) + du; save(); sfx('coin'); track('quick_patrol', { gold: g });
    render(); toast('The patrol is back', 'ok', { gains: gainsOf(g, du) });
  }, { once: true });
  requestAnimationFrame(() => m.querySelector<HTMLElement>('[data-ok]')?.focus({ preventScroll: true }));
}
// ---------- Hold the Rift ----------
// One hero against the Rift. Energy limits rewarded runs; without enough you can still practise.
const KIT: Record<HeroClass, { hp: number; spd: number; atk: string }> = {
  smith: { hp: 1.15, spd: 0.95, atk: 'Hammer arc around you' }, hacker: { hp: 0.9, spd: 1, atk: 'Rune bolt that jumps to a second enemy' },
  hunter: { hp: 1, spd: 1.1, atk: 'Long-range crossbow bolts' }, oracle: { hp: 1, spd: 1, atk: 'Crystal motes circle you' },
  warden: { hp: 1.3, spd: 0.9, atk: 'Shield bash that pushes back' }, medic: { hp: 1.1, spd: 1, atk: 'Salve flask that splashes and heals you' },
  scout: { hp: 0.9, spd: 1.15, atk: 'Twin daggers, very fast' },
};
// v55: the day's gold limit is gone; runs and raids pay less past the first ones of a day instead (econ55.ts).
const weekKey = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDay(d.getTime()); };
function holdState() {
  const h = (S.hold ??= { depth: 1, best: {}, day: '', gold: 0, week: '', hearts: 0, keys: 0, runs: 0, r50: true });
  if (newDay(h, 'day')) h.gold = 0;
  if (newDay(h, 'week', weekKey(), WEEK_AHEAD)) { h.hearts = 0; h.keys = 0; }
  // Saves from before floors had a best room: every floor below the open one counts as cleared.
  if (!h.rooms) { h.rooms = {}; for (let d = 1; d < h.depth; d++) h.rooms[d] = floorRooms(false); }
  // v13 moved the floor chests from rooms 5 and 10 to rooms 3, 6 and 10. A claimed room 5 chest counts as rooms 3 and 6 claimed; room 10 keeps its id.
  if (!h.ms13) { h.ms13 = true; const ms = (h.ms ??= []); for (const id of [...ms]) { const [d, at] = id.split(':').map(Number); if (at === 5) for (const a of [3, 6]) if (!ms.includes(`${d}:${a}`)) ms.push(`${d}:${a}`); } }
  // v16: floors grew from 10 rooms to 50. Once: a cleared floor stays cleared, any other best room scales by five,
  // and every new floor chest at or below the scaled best counts as taken (the old chests paid for that ground).
  if (!h.r50) {
    h.r50 = true; const F = 50, ms = (h.ms ??= []);
    // only ground whose old chest was actually claimed counts as paid: unclaimed old chests stay claimable as new ones
    for (const k of Object.keys(h.rooms)) { const d = +k, v = h.rooms[d] ?? 0; h.rooms[d] = v >= 10 ? F : v * 5;
      const paid = 5 * Math.max(0, ...ms.filter(id => id.startsWith(`${d}:`)).map(id => +id.split(':')[1]).filter(a => a <= 10));
      for (const at of [5, 10, 20, 30, 40, 50]) if (at <= Math.min(paid, h.rooms[d]) && !ms.includes(`${d}:${at}`)) ms.push(`${d}:${at}`); }
  }
  // v26: floors went from 50 rooms to 20. Once: best rooms scale by 2/5 (a cleared floor stays cleared), and a new
  // chest counts as taken when an old chest at least as far along the floor (2.5 times its room) was claimed.
  if (!h.r20) {
    h.r20 = true; const ms = (h.ms ??= []);
    for (const k of Object.keys(h.rooms ?? {})) { const d = +k, v = h.rooms![d] ?? 0; h.rooms![d] = v >= 50 ? 20 : Math.floor(v * 2 / 5);
      const old = ms.filter(id => id.startsWith(`${d}:`)).map(id => +id.split(':')[1]), top = Math.max(0, ...old);
      for (let i = ms.length - 1; i >= 0; i--) if (ms[i].startsWith(`${d}:`)) ms.splice(i, 1);
      for (const at of [5, 10, 15, 20]) if (top >= at * 2.5) ms.push(`${d}:${at}`); }
    for (const k of Object.keys(h.r8 ?? {})) h.r8![+k] = 0;
  }
  toFifty(h);
  return h;
}
const powerOf = (h: Hero) => POWERS[h.hid ?? COMMON_HERO[h.cls]] ?? POWERS[COMMON_HERO[h.cls]];
const runDeps = (): RunDeps => ({ modal, closeModal, bindArt, hold: holdState, heroes: runPool, lead: leadHero, heroPower, superHTML: h => skillLine(h), endless: endlessOpen, deep: deepOpen, clanDeep, deepDepth, reachOpen: REACH_OPEN,
    floorImg: d => worldArt(d), fmtLeft, start: (h, d, practice, first, mode, hall) => { void holdRun(h, d, practice, first, mode, hall); } });
/** v73: the season's halls and goals. The sheet comes with the first tap. */
function openSeason(at: { tab?: 'halls' | 'goals'; week?: number } = {}) {
  if (holdRunning) return;
  void import('./hallpage73').then(p => p.seasonSheet({ ...runDeps(), clan: toClan }, at)).catch(() => toast('The halls did not load. Check your connection and try again.', 'warn'));
}
/** v81: the far side of the thirty worlds. */
function openFar(at: { n?: number } = {}) {
  if (holdRunning) return;
  void import('./farpage81').then(p => p.farSheet(runDeps(), at)).catch(() => toast('The far side did not load. Check your connection and try again.', 'warn'));
}
function holdStart() {
  if (holdRunning) return;
  if (!runPool().length) { toast('All your heroes are away. Wait for them to come back.', 'warn'); return; }
  const hs = holdState(), h = leadHero(); // v103: while there is one floor and nothing to choose, the button is the run
  if (h && hs.runs > 0 && hs.runs < 4 && hs.depth < 2 && hs.mode !== 'deep' && hs.mode !== 'hold' && canRun()) { void holdRun(h, 1, false, false, 'delve'); return; }
  runSetup(runDeps());
}
// Classes that have a rigged 3D model in public/models/heroes (Meshy, with idle, run and attack clips).
const HERO3D: HeroClass[] = ['smith', 'hacker', 'hunter', 'oracle', 'warden', 'medic', 'scout'];
// v17: every hero of a class stands as the class's model, told apart by tier: `t=` (the hero's rarity) gives the body a
// rim of tier colour and the weapon its tier's metal and runes (weapons3d.ts). Common heroes leave it out.
const heroModel = (h: { cls: HeroClass; hid?: string; rarity?: number; lvl?: number; gear?: Record<string, string> }) => HERO3D.includes(h.cls) ? heroUrl(h) + armOf(h) + (markOf(h.lvl) ? `&mk=${markOf(h.lvl)}` : '') : undefined; // v101: mk, the stones of every fifth level
/** The equipped trade weapon, seen in the hero's hands. */
const armOf = (h: { gear?: Record<string, string> }) => { const i = h.gear?.weapon && S.items.find(x => x.id === h.gear!.weapon); return (i && i.cls ? `&wt=${armTier(i.rarity)}` : '') + ('id' in h && lookOn() ? '&wl=1' : '') + (strikeOn(h) ? `&wg=${strikeOn(h)}` : ''); };
// Mounts a turning 3D model into host; closeModal disposes it. Resolves null if WebGL or the file fails (the painting stays).
async function stage3d(host: HTMLElement, url: string, opt: import('./model3d').StageOptions) {
  if (!host) return null;
  const { mountModel } = await import('./model3d');
  const st = await mountModel(host, url, opt);
  if (!st) return null;
  if (!host.isConnected || host.closest('.closing')) { st.dispose(); return null; }
  (host as HTMLElement & { _stage?: typeof st })._stage = st; host.classList.add('ready');
  return st;
}
const dropStages = (root: ParentNode) => root.querySelectorAll<HTMLElement & { _stage?: { dispose(): void } }>('.m3d').forEach(e => { e._stage?.dispose(); e._stage = undefined; });
// The hero showcase: the 3D hero turns on a forge plinth; the buttons play its moves.
function heroShowcase(h: Hero) {
  const url = heroModel(h); if (!url) return;
  const MOVES: [string, string][] = [['idle', 'Stand'], ['run', 'Run'], ['attack', KIT[h.cls].atk.split(/[ ,.]/)[0] || 'Strike'], ['victory', 'Cheer']];
  const m = modal(`<div class="panel hero-stage t${h.rarity}" style="--tc:${TIER_COLOR[h.rarity]};--cc:${CLASSES[h.cls].color}"><button class="iconbtn x" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="hst-stage m3d">${img(heroCut(h), 'hst-art', '')}<span class="hst-plinth" aria-hidden="true"></span></div>
    <h3>${h.name.split(',')[0]}</h3><p class="hst-sub"><span class="hst-tier">${TIER[h.rarity]}</span> ${CLASSES[h.cls].name}, power ${heroPower(h)}. <b>${powerOf(h).name}</b></p>
    <div class="hst-moves" role="group" aria-label="Moves">${MOVES.map(([k, l], i) => `<button class="${i ? '' : 'on'}" data-mv="${k}" aria-pressed="${!i}" disabled>${l}</button>`).join('')}</div><p class="hst-hint">Drag the hero to turn.</p></div>`);
  m.querySelector('.x')!.addEventListener('click', () => closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  const host = m.querySelector<HTMLElement>('.hst-stage')!;
  stage3d(host, url, { clip: 'idle', spin: 0.35, tilt: 0.06, zoom: 1.85 }).then(st => {
    if (!st) { m.querySelector('.hst-moves')?.remove(); m.querySelector('.hst-hint')?.remove(); return; }
    m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(b => b.disabled = false);
    m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(b => b.onclick = () => {
      st.play(b.dataset.mv!);
      m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', String(o === b)); });
    });
  });
}
let holdRunning = false;
/** v58: the tune of each place. A run and a raid's fight ask for their own. */
const TUNE_OF: Partial<Record<Tab, Tune>> = { chests: 'temple', story: 'temple', squad: 'temple', relics: 'temple', rift: 'raids', map: 'raids', arena: 'arena' };
const AIR_OF: Partial<Record<Tab, Air>> = { forge: 'forge', chests: 'temple', story: 'temple', relics: 'temple', squad: 'barracks', market: 'market', rift: 'cave', map: 'stars', arena: 'arena', clan: 'clan' };
const placeTune = () => { if (holdRunning || document.querySelector('.f57, .b5')) return; play(TUNE_OF[tab] ?? 'town'); air(AIR_OF[tab] ?? 'town'); };
addEventListener('rf-place', () => setTimeout(placeTune, 320)); // a fight of five is over and its window has gone
/** v47: the page closed in the middle of a run. v105: the rooms cleared by then pay as if the hero had left; without any, once a day the energy comes back. */
let payCut: (() => boolean) | null = null;
function cutRun() {
  const hs = holdState(), c = hs.cut, h = c && (c.h === LENT ? lentHero(c.hid) : S.heroes.find(x => x.id === c.h) ?? leadHero());
  if (c && h && c.r.rooms > 0) {
    payCut = () => { payCut = null; if (hs.cut !== c) return false; holdResult(h, c.depth, false, false, c.r, c.mode, c.dust, c.pay, c.hall); return true; };
    const wait = () => { if (!payCut) return; if (holdRunning || document.querySelector('.title, .story-play, .modal, dialog[open]')) setTimeout(wait, 800); else if (c.r.at && !c.back && c.mode !== 'hold') goOnSheet(h, c); else payCut(); };
    setTimeout(wait, 900); return;
  }
  const back = costOf(c?.mode ?? 'delve'); delete hs.cut; if (!hs.openRun) return; delete hs.openRun;
  if (!sameDay(hs, 'cutBack')) { hs.cutBack = dayKey(); addEnergy(back);
    const tell = () => { if (document.querySelector('.title, .story-play, .modal')) setTimeout(tell, 1000); else toast(`Your last run was cut off. Its ${back} energy is back.`, 'ok'); }; setTimeout(tell, 1500); }
  save();
}
/** v158: a run of fifty rooms is long, so one that was cut off can go on once from the door it had reached. Closing the sheet ends the run and pays it. */
function goOnSheet(h: Hero, c: NonNullable<NonNullable<typeof S.hold>['cut']>) {
  const n = c.r.rooms + 1, name = h.name.split(',')[0]; let on = false;
  const m = modal(`<div class="panel ec-sheet goon158"><div class="ec-head"><h2>Your run was cut off</h2><button class="iconbtn x" id="gx" aria-label="Close">${svg(ICON.close, 18)}</button></div>
    <p>${name} is still standing at the door of room ${n}, with every power and all the loot of this run. You can go on once.</p>
    <button class="btn primary big" id="gon" data-focus>Go on from room ${n}</button><button class="btn ghost" id="gend">End the run and take the loot</button></div>`);
  const end = () => { if (on) return; on = true; closeModal(m); payCut?.(); };
  m.querySelector('#gx')!.addEventListener('click', end); m.querySelector('#gend')!.addEventListener('click', end); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') end(); });
  m.querySelector('#gon')!.addEventListener('click', () => { if (on) return; on = true; closeModal(m); if (!payCut || holdState().cut !== c) return; const pay = payCut; payCut = null; track('run_resumed', { room: n, mode: c.mode }); void holdRun(h, c.d0 ?? c.depth, false, false, c.mode, c.hall, c).then(() => { if (!c.back && holdState().cut === c) { payCut = pay; pay(); } }); }); // the Rift did not load: the run is paid as it stands
}
/** the picture of a foe by its number: the later eight are kept with the site */
async function holdRun(h: Hero, depth: number, practice: boolean, tutorial: boolean, mode: RunMode = 'delve', hall?: HallPick, from?: NonNullable<typeof S.hold>['cut']) {
  if (holdRunning) return;
  if (payCut?.()) return; // the last run was cut off and has not been paid yet: its result comes first
  holdRunning = true;
  dropTown();
  try { await holdRunInner(h, depth, practice, tutorial, mode, hall, from); } finally { holdRunning = false; if (bare) { bare = false; app.inert = false; render(); } placeTune(); }
}
const ARENA: ArenaDeps = { stronger: () => strongerSheet(0), // v163: an arena fight asks no floor's power
  won: paid => { if (paid) { grow73('arena'); for (const h of five()) addDeed(h.id, { duels: 1 }); roadStep(five(), { duels: 1 }); save(); addLight({ duels: 1 }); } const q = rollDay().done; q.duel = (q.duel ?? 0) + 1; } };
const runHero = (h: Hero) => ({ strike: strikeOn(h) ? strikeCol(h) : undefined, hid: h.hid, name: h.name, cls: h.cls, art: ART(heroCut(h)), tier: h.rarity, mark: markOf(h.lvl), power: heroPower(h), hpMul: KIT[h.cls].hp * (powerOf(h).passive.startsWith('Health +') ? 1 + parseInt(powerOf(h).passive.slice(8)) / 100 : 1), spdMul: KIT[h.cls].spd, sp: powerOf(h), startHp: (1 + works('tower') / 100) * heroStats(h).hpMul, atkMul: heroStats(h).atkMul * (1 + 0.03 * works('armory')), crit: heroStats(h).crit, aspd: heroStats(h).aspdMul, mspd: heroStats(h).mspdMul, arts: artsOf(h), legend: isLegend(h.hid) ? h.hid : undefined, flames: flamesOf(h), perk: perkOf(S.items.find(i => i.id === (h.gear ?? {}).weapon)) ?? undefined });
/** v37: a hero's superpower, tried out on foes that keep coming. Costs nothing, pays nothing. */
async function trialRun(id: string) {
  const h = S.heroes.find(x => x.id === id); if (!h || holdRunning) return; holdRunning = true; dropTown(); app.inert = true; track('power_tried', { hero: h.hid ?? h.cls });
  try {
    const mod = await import('./rift').catch(() => null); if (!mod) { toast('The practice hall did not load. Check your connection and try again.', 'warn'); render(); return; }
    await new Promise(f => setTimeout(f, 240)); app.inert = true;
    await mod.runRift({ hero: runHero(h), trial: true, depth: 1, practice: true, tutorial: false, heartsLeft: 0, keysLeft: 0, floorName: 'Practice hall',
      enemyArt: foeArt, groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), heroModel: heroModel(h), floorArt: worldArt(1), hall: hallAt(1) });
    render(); openHero(id);
  } finally { holdRunning = false; app.inert = !!document.querySelector('.modal'); placeTune(); }
}
async function holdRunInner(h: Hero, depth: number, practice: boolean, tutorial: boolean, mode: RunMode, hall?: HallPick, from?: NonNullable<typeof S.hold>['cut']) {
  const hs = holdState(), hl = hall && (hall.far ? farWorld(hall.far) : hallsOf(hall.no)[hall.week - 1]), foes = hall && (hall.far ? farFoes(hall.far) : foesOf73(askOf(hall.week, hall.k))); // v73: a hall has foes of its own strength, and pays like the deepest open floor at most
  if (foes) depth = Math.min(foes.depth, openWorlds());
  // ?debug3d room jumps are test runs: they cost nothing and pay nothing
  if (/[?&]debug3d/.test(location.search)) practice = true;
  const stay = () => { bare = false; app.inert = false; document.querySelector('.rs.descend')?.classList.remove('descend'); render(); };
  app.inert = true;
  const mod = await import('./rift').catch(() => null); // v47: the hall loads first, only then the energy goes
  if (!mod) { stay(); toast('The Rift did not load, and your energy is untouched. Check your connection and try again.', 'warn'); return; }
  const lent = h.id === LENT, began = from?.day ?? dayKey(), d0 = depth; if (!from && !practice && !tutorial && !lent && !spendEnergy(costOf(mode))) { stay(); return; }
  if (!practice && !tutorial && !lent) { hs.openRun = dayKey(); if (!from) delete hs.cut; } if (from) from.back = true; // cleared by the result; a run cut off by a closed page gives its energy back (cutRun)
  const surv = mode === 'hold'; if (surv) depth = 1 + new Date().getDate() % openWorlds(); // v60: Survival has its own ladder of depths; only its hall is one of the open worlds, a new one each day
  const runDepth = mode === 'deep' ? from?.depth ?? deepDepth() : foes ? foes.depth : depth;
  if (!lent) hs.last = h.id; if (!surv && !hall && !lent) S.flags.lastDepth = depth; save();
  track('hold_started', { depth, hero: h.hid ?? h.cls, practice, mode });
  sfx('tap');
  const { runRift } = mod, tales = await import('./tales158').catch(() => null);
  app.inert = true;
  const pay = practice || tutorial ? 1 : from ? from.pay : lent ? LENT_PAY : payOf(h); // v55: decided as the run begins, and the gold and ore shown in it are what it really pays
  const twist = tutorial ? undefined : surv ? tideOf(hs.week) : hl ?? twistOf(began); // the day it began decides, also past midnight
  const r = await runRift({ onRoom: practice || tutorial ? undefined : won => { if (lent && !from) useLent(began); hs.cut = { day: began, d0, back: !!from, r: won, h: h.id, hid: lent ? h.hid : undefined, depth: runDepth, mode, dust: twist?.dust, pay, hall }; save(); }, known: holdState().runs >= 5,
    hero: runHero(h), from: from?.r, page: practice || tutorial || lent || mode !== 'delve' || hall ? undefined : k => tales?.turnPage(depth, k),
    twist,
    short: tutorial || surv ? 1 : teamShort(runDepth, heroPower(h)) * (foes?.tougher ?? 1),
    endless: surv, goldMul: (surv ? 1 : payMul(depth)) * (tutorial ? 1 : ROOM_GOLD_K) * (1 + 0.05 * talent('gold')) * (1 + 0.04 * works('beacon')) * (workOn('road') ? 1.1 : 1) * landGold() * bastionGold() * anchorGold() * pay, oreMul: pay, depth: runDepth, floorName: hl ? hl.name : surv ? 'Survival' : mode === 'deep' ? 'The Deep Run' : FLOORS[depth - 1],
    town: { spiritHeal: 0.04 * works('shrine'), revive: works('shrine') >= 3 ? 0.2 + 0.02 * works('shrine') : 0, rerolls: bl('workshop') ? 1 + Math.floor((bl('workshop') - 1) / 3) : 0 }, practice, tutorial, heartsLeft: 0, keysLeft: 1 - hs.keys, enemyArt: foeArt, groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), deep: mode === 'deep', heroModel: heroModel(h),
    floorArt: worldArt(hl?.world ?? depth), hall: hallAt(hl?.world ?? depth), coat: coatAt(hl?.world ?? depth), chestModel: '/models/chest/rift-chest.glb',
  });
  app.inert = bare = false;
  if (r.pace) track('battle_pace', { ...r.pace, touch: matchMedia('(pointer: coarse)').matches, cores: navigator.hardwareConcurrency ?? 0 });
  if (mode !== 'hold') track('delve_finished', { depth, far: hall?.far ?? 0, rooms: r.rooms, cleared: r.floorCleared, seconds: r.seconds, kills: r.kills });
  if (lent && !from) useLent(began);
  holdResult(h, mode === 'deep' ? runDepth : depth, practice, tutorial, r, mode, twist?.dust, pay, hall);
}
// The cheapest way to more power, named after three failed runs in a row.
function cheapestUpgrade(h: Hero): { text: string; tab: Tab; btn: string; /** done on the spot */ here?: boolean } | null {
  const name = h.name.split(',')[0];
  // v51: the best swap in any slot, also over a weaker piece that is worn already
  const swap = SLOTS.map(k => { const b = bestFor(h, k), c = wornIn(h, k); return { b, up: b ? itemPower(b) - (c ? itemPower(c) : 0) : 0 }; }).sort((a, b) => b.up - a.up)[0];
  if (swap.b && swap.up > 0 && isOpen('squad')) return { text: `Equip ${swap.b.name} on ${name}: +${swap.up} power, free.`, tab: 'squad', btn: 'Equip it', here: true };
  const mats = Object.values(S.mats).reduce((a, b) => a + b, 0);
  if (canForge()) return { text: `Forge gear from your ${mats} ore. It costs no gold.`, tab: 'forge', btn: 'Open the Forge' };
  if ((h.lvl ?? 1) < lvlCap() && isOpen('squad')) { const c = lvlCost(h); return { text: `Level up ${name} for ${c.gold} gold and ${c.dust} dust: +${growOf(h)} power.`, tab: 'squad', btn: 'Level up' }; }
  if (isOpen('home') && upgradeGate('hall').ok) return { text: 'Upgrade the Hall of Oaths to raise hero levels.', tab: 'home', btn: 'Go to Town' };
  if (isOpen('squad')) return { text: `Compare your heroes: a stronger one may suit this floor better than ${name}.`, tab: 'squad', btn: 'See heroes' };
  return null;
}
// Gold and dust icons fly from the result tiles to the top-bar pills as the player leaves.
function flyLoot(root: HTMLElement) {
  if (reduced()) return;
  for (const k of ['gold', 'dust'] as const) {
    const src = root.querySelector(`.htile.${k === 'dust' ? 'tdust' : k}`), dst = document.querySelector(`.hud .rz[data-info="${k}"]`);
    if (!src || !dst) continue;
    const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
    const x0 = a.left + a.width / 2 - 14, y0 = a.top + 22, dx = b.left + 16 - (x0 + 14), dy = b.top + b.height / 2 - (y0 + 14);
    for (let i = 0; i < 5; i++) {
      const e = document.createElement('img'); e.src = ART(`ic-${k}-sm`); e.className = 'fly-loot'; e.alt = '';
      e.style.left = `${x0 + (i - 2) * 6}px`; e.style.top = `${y0}px`; document.body.appendChild(e);
      const an = e.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(1.1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(.55)`, opacity: 0.2 }],
        { duration: 620, delay: i * 55, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
      an.onfinish = () => e.remove(); setTimeout(() => e.remove(), 1400);
    }
  }
}
function flyDust(from: DOMRect[], n: number) {
  const dst = document.querySelector<HTMLElement>('.hud .rz[data-info="dust"]'), live = document.getElementById('tap-live') ?? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'tap-live', className: 'sr-live' });
  live.setAttribute('role', 'status'); live.textContent = `+${n} Rift Dust`;
  const num = dst?.querySelector('b'); if (num && !reduced()) num.textContent = fmtN((S.dust ?? 0) - n); // the number lands with the dust
  const pulse = () => { if (num) num.textContent = fmtN(S.dust ?? 0); return dst?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', filter: 'brightness(1.5)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' }); };
  if (!dst) { toast(`+${n} Rift Dust`); return; }
  if (reduced()) { pulse(); return; }
  const b = dst.getBoundingClientRect();
  from.forEach((a, j) => { for (let i = 0; i < 4; i++) {
    const e = document.createElement('img'); e.src = ART('ic-dust-sm'); e.className = 'fly-loot'; e.alt = '';
    const x0 = a.left + 4 + i * 5, y0 = a.top - 4, dx = b.left + 16 - (x0 + 14), dy = b.top + b.height / 2 - (y0 + 14);
    e.style.left = `${x0}px`; e.style.top = `${y0}px`; document.body.appendChild(e);
    const an = e.animate([{ transform: 'translate(0,0) scale(.8)', opacity: 1 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.5 - 30}px) scale(1.05)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.3 }],
      { duration: 640, delay: j * 90 + i * 50, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
    an.onfinish = () => e.remove(); setTimeout(() => e.remove(), 1600);
  } });
  setTimeout(pulse, 600 + from.length * 90);
}
/** v51: a floor cleared before pays a supply chest once more each day, on the three deepest ones. */
const dayChest = (d: number) => { const hs = holdState(); return !sameDay(hs, 'again') && d >= openWorlds() - 2 && !!hs.c5?.includes(d); };
/** What a run did to the week: the place now, and what the next one asks. */
function seasonNote(before: number) {
  const now = myRank(), nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`, up = nextPlace();
  return `The fight for ${seasonStar().name}: you are ${nth(now)} of 9${before > now ? `, up ${before - now}` : ''}.${up ? ` ${up.light.toLocaleString('en')} light to ${nth(up.place)}.` : ''}`;
}
/** v51: every floor brings better ore. Uncommon from the start; past floor 5 Mythic grows by 0.4 points a floor and Legendary by 0.05. */
function runOre(depth: number): Rarity {
  const x = rnd(), deep = Math.max(0, depth - 5), leg = 0.003 + 0.0005 * deep, myth = 0.037 + 0.004 * deep;
  return x < leg ? 3 : x < leg + myth ? 2 : x < leg + myth + 0.22 + 0.01 * (Math.min(depth, 24) - 1) ? 1 : 0;
}
function holdResult(h: Hero, depth: number, practice: boolean, tutorial: boolean, r: import('./rift').RunResult, mode: RunMode = 'hold', dustMul = 1, pay = 1, hall?: HallPick) {
  const hs = holdState(); delete hs.openRun; if (!practice) delete hs.cut;
  const deep = mode === 'deep', mult = payMul(depth), delve = mode !== 'hold', lent = h.id === LENT, side = deep || !!hall || lent, far = hall?.far ?? 0, hl = hall && (far ? farWorld(far) : hallsOf(hall.no)[hall.week - 1]), farWas = farOpen(); // `side`: not a floor of the map
  const prevRooms = hall || lent ? 0 : deep ? hs.deep ?? 0 : (hs.rooms ?? {})[depth] ?? 0, reached = r.floorCleared ? floorRooms(tutorial, deep) : r.rooms, held = !delve ? r.rooms : 0, waves = practice ? { record: false, won: [] } : !delve ? heldFor(r.seconds) : deep ? deepHeld(reached) : { record: false, won: [] }; // v60: Survival counts time; `held` is whole minutes
  if (!delve) depth = Math.min(LAST_WORLD, depthAt(held + 1));
  const record = !practice && !hall && !lent && (delve ? reached > prevRooms : waves.record);
  // Legacy scoring for a rift build without banked gold: a cleared floor counts like 5:00 held, each of the 50 rooms like 6 s.
  const sec = delve ? (r.floorCleared ? 300 : r.rooms * 300 / floorRooms(false)) : r.seconds;
  const died = delve && !r.floorCleared && !r.left, lost = r.lostRoom ?? (died ? r.rooms + 1 : undefined);
  let seasonLine = '', gold = 0, dust = 0, /** what key shards nobody had room for became */ keyDust = 0, light = 0, chest = false, opened = 0, refund = false, halfBack = false, landGot = 0, relicsGot: import('./relics').Relic[] = [];
  const ore: [El, Rarity][] = [], msGot: Ms[] = []; let farGot: FarWon | null = null, seal: ReturnType<typeof winSeal> = null, heard = false, seat: ReturnType<typeof musterRun> = null;
  if (!practice) {
    hs.runs++; if (!lent && !tutorial && r.rooms > 0) countRun(h, delve && reached >= HALF_WAY);
    if (lent) { /* v116: it writes no record of a floor */ } else if (deep) hs.deep = Math.max(prevRooms, reached);
    else if (delve && !hall) { (hs.rooms ??= {})[depth] = Math.max(prevRooms, reached); if (hs.patrol === undefined) hs.patrol = Date.now(); }
    const goldt = 1 + 0.1 * r.picks.filter(p => p === 'goldt').length;
    // A delve pays exactly the gold banked in the HUD (the rift already applied the depth multiplier and Gold tooth).
    const raw = Math.round(r.bankGold !== undefined ? BANK_RATE * r.bankGold : (0.05 * r.kills + 0.25 * sec) * mult * goldt);
    gold = Math.round(raw * (1 + relicGoldPct() / 100));
    // 2.5 dust a room, whatever the way down; v158: the Deep run too, its tenth rooms hold whole guardians now
    dust = Math.round((delve ? r.kills / 25 + 2.5 * reached : r.kills / 80 + 5 * held) * slowDust(delve ? mult : payMul(depth)) * pay * (1 + 0.06 * talent('dust') + relicDustPct() / 100) * (workOn('forge') ? 1.1 : 1) * dustMul);
    if (tutorial) { gold = Math.max(gold, 250); dust = Math.max(dust, 40); }
    const n = tutorial ? Math.max(r.ore, 4) : r.ore;
    for (let i = 0; i < n; i++) {
      const el = tutorial && i < 3 ? 'iron' : rnd() < 0.5 ? (RIFTS[new Date().getDate() % RIFTS.length].els[i % 3]) : pick(Object.keys(ELEMENTS) as El[]);
      const rr = runOre(depth);
      addMat(el, rr); ore.push([el, rr]);
    }
    if (ore.length) S.flags.oreRun = true;
    if (delve && !tutorial && !lent) relicsGot = runRelics(depth, reached, r.floorCleared);
    // v23: a run that reached room 5 may bring back Driftstone; enough of it clears one more plot for a Rift Tap
    if (delve && !tutorial && reached >= 5 && islePlots() < ISLE_PLOTS && !(rnd() < (reached >= HALF_WAY ? 0.7 : 0.35) || stoneSure() <= 1)) (S.land ??= { pieces: 0, bits: 0 }).dry = (S.land?.dry ?? 0) + 1;
    else if (delve && !tutorial && reached >= 5 && islePlots() < ISLE_PLOTS) {
      const ld = (S.land ??= { pieces: 0, bits: 0 }); ld.bits++; ld.dry = 0; landGot = 1;
      if (ld.bits >= landNeed(ld.pieces)) { ld.bits -= landNeed(ld.pieces); ld.pieces++; landGot = 2; track('land_grown', { pieces: ld.pieces }); }
    }
    S.gold += gold; S.dust = (S.dust ?? 0) + dust; r.hearts = Math.max(0, Math.min(r.hearts, 2 - hs.hearts)); r.gkeys = Math.max(0, Math.min(r.gkeys, 1 - hs.keys));
    S.hearts += r.hearts; hs.hearts += r.hearts; hs.keys += r.gkeys; if (r.gkeys) { const g = giveShards(r.gkeys); r.gkeys = g.shards; keyDust = g.dust; }
    if (!lent) addXp(10 + (delve ? (tutorial ? 5 : 4) * reached : 10 * held));
    // The next depth opens on a floor clear (or 4:00 held), or after two delves that reach room 40 (REACH_OPEN).
    if (!side && depth === hs.depth) {
      if (delve && reached >= REACH_OPEN && !r.floorCleared) (hs.r8 ??= {})[depth] = (hs.r8[depth] ?? 0) + 1;
      // the 10-room tutorial is not the 50-room floor: it never opens the next depth
      if (delve && !(tutorial && r.floorCleared)) opened = openNext();
      if (opened) note('floor', h, { floor: depth, guardian: WORLDS[depth - 1]?.boss ?? '' });
    }
    if (tutorial && r.floorCleared && !S.flags.tutChest) { S.flags.tutChest = true; addChests(1); chest = true; }
    else if (deep && r.floorCleared) { if (prevRooms < reached) { addChests(2); chest = true; } }
    else if (!side && !tutorial && delve && r.floorCleared && !(hs.c5 ??= []).includes(depth)) { hs.c5.push(depth); addChests(1); chest = true; }
    // v51: a floor cleared before pays once more each day, on the three deepest ones, so the front line is worth a second run
    else if (dayChest(depth) && r.floorCleared && delve && !tutorial && !side) { hs.again = dayKey(); addChests(1); chest = true; }
    // v53: the one free Hero chest comes after the first run, whatever its end (before: from the guardian of floor 3).
    if (!S.flags.tnPass) { S.flags.tnPass = true; S.hchest = (S.hchest ?? 0) + 1; heard = true; }
    // Floor chests reached in this run open here; the track on the Rift screen keeps any left over.
    if (delve && !side) for (const m of MS(depth)) if (reached >= m.at) { const p = payMs(`${depth}:${m.at}`); if (p) msGot.push(p); }
    if (delve && !hall && !lent) hs.fails = died ? (hs.fails ?? 0) + 1 : r.floorCleared ? 0 : hs.fails ?? 0;
    // Softer failure: once a day, a fall before room 2 is cleared gives the energy back.
    if (died && !tutorial && !lent && lost !== undefined && lost <= 1 && !sameDay(hs, 'refund')) { hs.refund = dayKey(); addEnergy(RUN_COST); refund = true; }
    // v158: a long run costs twice the energy, so one that ends before the guardian of room 20 gives half of it back
    else if (delve && !tutorial && !lent && reached < HALF_WAY) { addEnergy(RUN_COST - SHORT_COST); halfBack = true; }
    if (far) farGot = farWin(far, reached, r.floorCleared); else if (hall && r.floorCleared) seal = winSeal(hall.no, hall.week, hall.k);
    if (!tutorial) { grow73('rooms', delve ? reached : 0); grow73('minutes', held); if (delve && r.floorCleared) { grow73('guards'); if (!lent) face73(h.hid ?? h.id); } }
    const title0 = titleOf(h);
    addDeed(h.id, { runs: 1, rooms: delve ? reached : held, guards: delve && r.floorCleared ? 1 : 0, deep: delve ? depth : 0 });
    if (!tutorial && !lent) roadStep([h], { halls: delve ? reached : 0, guards: delve && r.floorCleared ? 1 : 0, minutes: held, supers: r.supers });
    if (!tutorial && !lent) seat = musterRun(h, { halls: delve ? reached : 0, cleared: delve && r.floorCleared, left: r.left, supers: r.supers, depth });
    if (titleOf(h) !== title0) setTimeout(() => toast(`${h.name.split(',')[0]} earned a title: ${titleOf(h)}.`, 'epic'), 1200);
    const place0 = seasonOpen() ? myRank() : 0;
    light = addLight(delve ? { rooms: reached, guardians: r.floorCleared ? 1 : 0 } : { waves: held });
    if (light) seasonLine = seasonNote(place0);
    { const n = tutorial ? 0 : clanRun(delve ? { rooms: reached, guardian: r.floorCleared } : { minutes: held }); if (n) seasonLine = `${seasonLine ? `${seasonLine} ` : ''}Your clan gets ${n} influence from this run.`; }
    const d = rollDay(); d.done.hold = (d.done.hold ?? 0) + 1;
    if (delve) { d.done.rooms = (d.done.rooms ?? 0) + reached; const kinds = Array.from({ length: reached }, (_, i) => roomKind(i + 1, tutorial, deep)); doTask('elite', kinds.filter(k => k === 'elite').length); doTask('mini', kinds.filter(k => k === 'mini' || k === 'boss').length); }
    else doTask('waves', held);
    d.done.offers = (d.done.offers ?? 0) + r.picks.length;
  }
  save();
  track('hold_finished', { depth, hero: h.hid ?? h.cls, seconds: r.seconds, kills: r.kills, ore: ore.length, practice, level: r.level });
  const forgeable = canForge();
  holdingToasts = true;
  // v70: what is nearest to being finished, so a run always ends with the next small aim in sight
  const near = practice || tutorial ? null : (([
    ...(rollDay().paid ? [] : dayTasks().map(t => ({ what: t.t, have: Math.min(t.n, rollDay().done[t.k] ?? 0), need: t.n, go: () => { leave('rift'); setTimeout(tasksSheet, 380); } }))),
    ...(isOpen('chests') && room() > 0 ? [{ what: 'A key for the Hero chest', have: shards(), need: KEY_SHARDS }] : []),
    ...(openPlots() < ISLE_PLOTS + 2 && islePlots() < ISLE_PLOTS ? [{ what: 'Driftstone for a new plot', have: S.land?.bits ?? 0, need: landNeed(S.land?.pieces ?? 0) }] : []),
    ...(delve && !deep && !lent && !r.floorCleared ? [{ what: far ? `The guardian of ${theFloor(far)}` : hl ? 'The guardian of the hall' : `The guardian of floor ${depth}`, have: Math.min(reached, floorRooms(false)), need: floorRooms(false) }] : []),
    ...(h.hire || markOf(h.lvl) >= MARK_MAX || (h.lvl ?? 1) >= lvlCap() ? [] : [{ what: `Level ${(markOf(h.lvl) + 1) * MARK_EVERY}: a stronger superpower for ${h.name.split(',')[0]}`, have: (h.lvl ?? 1) - markOf(h.lvl) * MARK_EVERY, need: MARK_EVERY, go: five().some(x => x.id === h.id) ? () => { showSquad(h.id); leave('squad'); } : undefined }]),
  ] as { what: string; have: number; need: number; go?: () => void }[]).filter(x => x.have < x.need && x.have / x.need >= 0.6).sort((a, b) => b.have / b.need - a.have / a.need)[0] ?? null);
  const tip = !practice && delve && !hall && !lent && (hs.fails ?? 0) >= 3 ? cheapestUpgrade(h) : null;
  // v96: a fall on a floor that asks for more than the hero has shows the gap and opens the way to close it
  const powNow = heroPower(h), powAsk = needPower(depth), short = died && delve && !hall && !lent && !tutorial && !deep && !heard && powNow < powAsk, fell1 = died && !practice && delve && !hall && !lent && !tutorial && !deep && !heard && !S.flags.fell103 && hs.runs < 12 && depth < 4 && !!cheapestUpgrade(h), weak = fell1 && !tip || short && !tip && powNow < powAsk * 0.8; // well below: getting stronger is the orange button, not another try
  if (fell1) { S.flags.fell103 = true; save(); } // v103: the very first defeat leads to a way to more power, once
  // One tile per element; each piece shows as a pip in its rarity colour, best first. The tile's top border takes the best rarity.
  const byEl = new Map<El, Rarity[]>(); for (const [el, rr] of [...ore, ...msGot.flatMap(m => m.ore ? Array.from({ length: m.oreN === 2 ? 2 : 1 }, () => [m.ore!, 1] as [El, Rarity]) : []), ...waves.won.flatMap(p => p.ore ?? [])]) byEl.set(el, [...(byEl.get(el) ?? []), rr]); // v143: ore of the rooms' chests lies with the rest
  // v143: what is rare stands first, then the ore, and what every run brings comes last
  const row: { w: number; t: (i: number) => string }[] = [];
  const tile = (cls: string, inner: string, rc = '', label = '', w = 0) => row.push({ w, t: i => `<span class="htile ${cls}" style="--i:${i};${rc ? `--rc:${rc}` : ''}" ${label ? `role="img" aria-label="${label}"` : ''}>${inner}</span>` });
  if (!practice) {
    // Only what was actually won shows: no "+0" tiles, on a clear or a fall.
    if (heard) tile('', '<img class="mimg" src="/img/v44/chest-hero-s.webp?v=1" alt=""><small>Hero chest</small><em>Yours, no key</em>', '#ffc247', 'A Hero chest, yours without a key');
    if (seal) tile('gkey', `<img class="mimg" src="/img/v55/laurel.webp?v=1" alt=""><small>+${seal.laurels} Laurels</small><em>+${seal.inf} influence</em>`, '#ffc247', `A seal of the season: ${seal.laurels} Laurels and ${seal.inf} influence`);
    if (farGot) { const f = farGot, what = f.glass ? `+${f.glass} Minisol` : ''; tile('gkey', `<img class="mimg" src="/img/v55/laurel.webp?v=1" alt=""><small>+${f.laurels} Laurels</small>${what ? `<em>${what}</em>` : ''}`, '#ffc247', `A mark of the far side: ${f.laurels} Laurels${what ? `, ${what}` : ''}`); }
    if (farGot?.star) tile('', `<img class="mimg" src="/img/v44/chest-gear-s.webp?v=1" alt=""><small>Gear chest</small><em>All ten marks</em>`, '#ffc247', 'A Gear chest for all ten marks of the star');
    if (light > 0) tile('light', `<img class="mimg" src="/img/v50/${seasonStar().id}-star.webp?v=1" alt=""><small>+${light} light</small>`, '#ffc247', `${light} light for your guild over ${seasonStar().name}`, 2);
    // v88: gold and dust stand here once each, whatever they came from: the run, the rooms' chests, the far side, the Muster, the prizes of Survival
    const allGold = gold + msGot.reduce((a, m) => a + m.gold, 0), allDust = dust + msGot.reduce((a, m) => a + m.dust, 0) + (farGot ? farGot.dust + farGot.shardDust : 0) + (seat && !seat.got ? SHARD_DUST : 0) + keyDust + waves.won.reduce((a, p) => a + (p.dust ?? 0), 0);
    if (allGold > 0) tile('gold', `<i class="coin big"></i><small class="n143">+${fmtN(allGold)}</small>`, '', `${fmtN(allGold)} gold`, 2);
    if (allDust > 0) tile('tdust', `<i class="dust big"></i><small class="n143">+${fmtN(allDust)}</small>`, '', `${fmtN(allDust)} dust`, 2);
    for (const [el, rs] of byEl) { rs.sort((a, b) => b - a); const best = rs[0];
      const said = RARITY.map((n, i) => { const c = rs.filter(x => x === i).length; return c ? `${c} ${n}` : ''; }).filter(Boolean).join(', ');
      tile(`r${best} ore`, `${matImg(el)}<small>${ELEMENTS[el].name}${rs.length > 1 ? ` ×${rs.length}` : ''}</small><span class="pips" aria-hidden="true">${rs.map(x => `<i style="--pc:${RARITY_COLOR[x]}"></i>`).join('')}</span>`, RARITY_COLOR[best], `${ELEMENTS[el].name} ore: ${said}`, 1); }
    const msGlass = msGot.reduce((a, m) => a + (m.glass ?? 0), 0); if (msGlass) tile('msc', `<img class="mimg" src="/img/v44/r-minisol.webp?v=1" alt=""><small>+${msGlass} Minisol</small>`, '#ff5fa8');
    if (r.hearts) tile('', `${img('heart-sm', 'mimg')}<small>Rift Heart${r.hearts > 1 ? ` ×${r.hearts}` : ''}</small>`);
    if (seat) tile('gkey', `<img class="mimg" src="${SHARD_PIC}" alt=""><small>${seat.got ? 'Key shard' : 'Muster'}</small><em>${seat.got ? 'Muster' : `${seat.n} of 5`}</em>`, '#ffc247', `A seat at the Muster, ${seat.n} of 5 filled${seat.got ? ': a key shard' : ''}`);
    if (r.gkeys) tile('gkey', `<img class="mimg" src="${SHARD_PIC}" alt=""><small>Key shard</small>`);
    if (chest) tile('', `${img('chest-sm', 'mimg')}<small>Supply chest${deep ? ' ×2' : ''}</small>`);
    for (const p of waves.won) if (!p.gone) tile('', `<img class="mimg" src="${p.pic}" alt=""><small>${p.name}</small><em>${deep ? `Room ${p.at}` : `${p.at}:00`}</em>`, '#ffc247');
    if (landGot) tile('land', `<img class="mimg" src="/img/v20/town/crystals.webp?v=1" alt=""><small>${landGot === 2 ? 'New plot' : 'Driftstone'}</small><em>${landGot === 2 ? 'Room for a Rift Tap' : `${S.land?.bits ?? 0} of ${landNeed(S.land?.pieces ?? 0)}`}</em>`, '#3fe6ff', landGot === 2 ? 'A row of land: the shard grows' : `Driftstone, ${S.land?.bits ?? 0} of ${landNeed(S.land?.pieces ?? 0)} for new land`);
    for (const x of [...relicsGot, ...waves.won.flatMap(p => p.relics ?? [])]) tile(`relic t${x.r}`, `${relicImg(x, 'mimg')}<small>${x.name}</small><em>${x.fresh ? 'New relic' : 'Relic'}</em>`, TIER_COLOR[x.r]);
  }
  const tiles = row.sort((a, b) => a.w - b.w).map((x, i) => x.t(i));
  const wonHall = far ? (farGot?.marks === 2 ? `${hl!.name}: both marks` : `${hl!.name}: the first mark`) : hl ? [`${hl.name}: the first seal`, `${hl.name}: the second seal`, `${hl.name}: the third seal`][hall!.k] : '';
  const title = hl ? (farGot ? wonHall : r.floorCleared ? seal ? wonHall : `${hl.name} cleared` : r.left ? `Left in room ${r.rooms + 1}` : `Lost in room ${lost ?? r.rooms + 1}`) : deep ? (r.floorCleared ? 'The Deep run, all 50 rooms' : record ? `New best: room ${reached}` : r.left ? `Left the Deep run in room ${r.rooms + 1}` : `Lost in room ${lost ?? r.rooms + 1} of 50`) : delve ? (r.floorCleared ? (tutorial ? 'You drove the Breachguard back' : `${FLOORS[depth - 1]} cleared`) : record ? `New best: room ${reached}` : r.left ? `Left in room ${r.rooms + 1}` : `Lost in room ${lost ?? r.rooms + 1}`) : record ? `New best: ${fmtSec(r.seconds)}` : `You held for ${fmtSec(r.seconds)}`;
  const lastRead = !practice && delve && !side && r.floorCleared && depth === HEART_WORLD && chapterOpen('skip'), again = !practice && !tutorial && !hall && !lent && canRun(costOf(mode)); // v143: Survival too, v146: and the Deep run
  // v97: a loss far below the ask shows one foe, one bar and two buttons; the way back is the cross. The question about the game waits for a better moment.
  const cross = weak && again, asked = !practice && !weak && !(died && (lost ?? 1) <= 1) && tiles.length <= 6 && !deep; // v143: nor does it push a rich haul's buttons away
  // v86: two lines at the most. What was won and what opened comes first, the story and the reminders after it.
  const notes = [
    practice ? 'Practice run, no rewards.' : '',
    r.cut ? 'The page closed during this run. What the cleared rooms gave is yours.' : '',
    refund && !cross ? 'Your energy is back. One early fall a day is free.' : halfBack ? `${RUN_COST - SHORT_COST} energy is back: the run ended before room ${HALF_WAY}.` : '',
    farGot?.star ? (farGot.shards === 2 ? 'Ten marks under one star: a Gear chest and 2 key shards.' : farGot.shards ? 'Ten marks under one star: a Gear chest and a key shard. Your keys are full now, so the rest became dust.' : 'Ten marks under one star: a Gear chest. Your keys are full, so the shards became dust.') : '', farGot?.all ? 'Sixty marks. The Rift is out of both sides of thirty worlds. A Hero chest is yours.' : '',
    lent ? `${shortName(h.name)} comes again tomorrow.` : '',
    !practice && delve && !side && r.floorCleared && depth === HEART_WORLD ? 'The Heartmother falls. There is one more chapter to read, and stars beyond this one.' : '',
    !practice && !farWas && farOpen() ? 'The Rift grew back on the far side of the worlds. The way there is on the Rift screen.' : '',
    opened ? `Floor ${opened} is open: ${theFloor(opened)}${systemOf(opened) !== systemOf(depth) ? `, under a new star, ${systemOf(opened).name}` : ''}.` : '',
    opened === 3 ? 'The Muster is open on the Rift screen: five seats a week, five different heroes.' : '',
    !practice && delve && !side && !opened && depth === hs.depth && wayWon(depth) && chainShort(depth + 1) ? `The way to ${systemOf(depth + 1).name} is found. Raise the Keep to level ${keepFor(depth + 1)} and its chain will reach it.` : '',
    !practice && delve && !side && !heard ? () => nightNote(h, depth, reached, tutorial) : '', // v53: the night this floor fell. It is told once, so it is asked for only when a line is free
    !practice && delve && !side && r.floorCleared && !tutorial && !S.gifts?.got?.includes(`fc:${depth}`) ? 'A floor gift waits in Gifts.' : '',
    lent ? '' : pay === 0.5 ? 'This run paid half: the first six of a day pay in full.' : pay < 0.5 ? 'This run paid a tenth: the first twelve of a day pay more.' : '',
    seasonLine,
  ].reduce<string[]>((out, x) => { const t = out.length < 2 && x ? typeof x === 'function' ? x() : x : ''; return t ? [...out, t] : out; }, []).map(t => `<p class="hr-note ${t.startsWith('Floor') ? 'epic' : ''}">${t}</p>`).join('');
  // v47: the next run starts from here. A clear that opened a floor offers that floor.
  const sums = tiles.length > 8 ? [] : ([['Foes', died && delve ? 0 : r.kills], ['Time', delve && r.seconds >= 60 ? fmtSec(r.seconds) : 0]] as [string, string | number][]).filter(x => x[1]);
  const m = modal(`<div class="panel holdres"><div class="hres-stage ${r.still ? 'still ' : ''}${r.floorCleared ? 'won' : died ? 'fell' : ''}" style="--fl:url('${r.still ?? worldArt(hl?.world ?? Math.min(LAST_WORLD, depth))}')">${r.still ? '' : img(heroCut(h, false), 'hres-hero', '')}<h2 class="hres-t ${record || r.floorCleared ? 'best' : ''}">${title}</h2>${heard ? '<p class="hres-heard">Somebody down there heard you. A new hero waits in your Hero chest.</p>' : ''}
      ${delve ? `<span class="hres-way" role="img" aria-label="${reached} of ${floorRooms(tutorial, deep)} rooms"><i style="width:${Math.min(100, reached / floorRooms(tutorial, deep) * 100)}%"></i></span>` : ''}</div>
    ${tiles.length ? `<div class="haul-grid ${tiles.length > 6 ? 'many' : ''}">${tiles.join('')}</div>` : ''}
    ${(!delve || deep) && !practice ? ladderHTML(deep) + (deep ? clanDeep() : '') : ''}
    ${sums.length ? `<dl class="hr-sum" style="grid-template-columns:repeat(${sums.length},1fr)">${sums.map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>` : ''}
    ${died && r.fell ? `<p class="fell96">${r.fellBy !== undefined && !hl?.tip ? `<img src="${foeArt(r.fellBy)}" alt="" onerror="this.remove()">` : ''}<span>${hl?.tip || r.fell}</span></p>` : ''}
    ${notes}
    ${asked ? askHTML() : ''}
    ${short && !tip ? `<${weak ? 'p' : 'button'} class="near70 up96" ${weak ? '' : 'data-up'}><span>Your power</span>${weak ? '' : '<b>Get stronger</b>'}<i aria-hidden="true"><u style="width:${powNow / powAsk * 100}%"></u></i><em>${powNow} of ${powAsk}</em>${weak ? '' : svg('<path d="M9 6l6 6-6 6"/>', 18)}</${weak ? 'p' : 'button'}>` : ''}
    ${near && !tip && !short && !weak && delve && !deep && !(askDue() && asked) ? `<${near.go ? 'button' : 'p'} class="near70"${near.go ? ' id="hr-near"' : ''}><span>Almost there</span><b>${near.what}</b><i aria-hidden="true"><u style="width:${near.have / near.need * 100}%"></u></i><em>${near.have} of ${near.need}</em>${near.go ? svg('<path d="M9 6l6 6-6 6"/>', 18) : ''}</${near.go ? 'button' : 'p'}>` : ''}
    ${tip ? `<div class="hr-tip"><p>${tip.text}</p>${tip.tab === 'forge' && ore.length && forgeable ? '' : `<button class="btn teal sm" id="hr-tip">${tip.btn}</button>`}</div>` : ''}
    <div class="bs-act">${heard ? '<button class="btn primary big" id="hr-heard">Open the chest</button>' : ''}${lastRead ? '<button class="btn primary big" id="hr-read">Read "The skipped beat"</button>' : ''}${hl ? `<button class="btn ${heard ? 'ghost' : 'primary big'}" id="hr-halls">${far ? 'Back to the far side' : 'Back to the halls'}</button>` : ''}${weak ? '<button class="btn primary big" data-up>Get stronger</button>' : ''}${again ? `<button class="btn ${lastRead || heard || weak ? 'ghost' : 'primary big'}" id="hr-again">${opened ? `Go to floor ${opened}` : deep ? 'Deep run again' : delve ? 'Run again' : 'Survival again'}<small>${boltIcon(14)}<span>${costOf(mode)} energy</span></small></button>` : ''}${cross ? '' : `<div class="hr-two">${ore.length && forgeable ? `<button class="btn ${again || weak || hl || lastRead || heard ? 'ghost' : 'primary big'}" id="hr-forge">Forge with it</button>` : ''}<button class="btn ${again || weak || hl || lastRead || heard || (ore.length && forgeable) ? 'ghost' : 'primary big'}" id="hr-home">Back to the Rift</button></div>`}</div>${cross ? `<button class="iconbtn x" id="hr-home" aria-label="Back to the Rift">${svg(ICON.close, 18)}</button>` : ''}</div>`);
  bindAsk(m); m.querySelector('#hr-halls')?.addEventListener('click', () => { leave('rift'); setTimeout(() => far ? openFar({ n: far }) : openSeason({ week: hall!.week }), 380); }); m.querySelector('#hr-again')?.addEventListener('click', () => { leave('rift'); const hero = S.heroes.find(x => x.id === h.id) ?? h; if (opened) viewDepth = opened; void holdRun(hero, deep ? Number(S.flags.lastDepth) || 1 : opened || depth, false, false, mode); });
  // The unlock toast waits until the result closes, and shows once.
  const leave = (t: Tab) => { flyLoot(m); closeModal(m); holdingToasts = false; if (t === 'rift') { tab = 'rift'; render(); } else go(t); if (newlyOpen.length) render(); if (cross && refund) toast('Your energy is back. One early fall a day is free.'); };
  m.querySelector('[data-up]')?.addEventListener('click', () => { leave('rift'); setTimeout(() => strongerSheet(depth), 380); });
  m.querySelector('#hr-near')?.addEventListener('click', () => near!.go!());
  m.querySelector('#hr-heard')?.addEventListener('click', () => { if (S.flags.taleDue) tale(true, () => leave('chests')); else leave('chests'); });
  m.querySelector('#hr-forge')?.addEventListener('click', () => leave('forge'));
  m.querySelector('#hr-read')?.addEventListener('click', () => { leave('rift'); setTimeout(() => openStory('skip', true), 380); });
  m.querySelector('#hr-tip')?.addEventListener('click', e => {
    if (!tip!.here) { leave(tip!.tab); return; }
    const p0 = heroPower(h); autoEquip([h], true); (e.currentTarget as HTMLElement).closest('.hr-tip')!.innerHTML = `<p role="status">${h.name.split(',')[0]} wears it. Power ${p0} to <b>${heroPower(h)}</b>.</p>`; m.querySelector<HTMLElement>('#hr-again, #hr-home')?.focus({ preventScroll: true });
  });
  m.querySelector('#hr-home')!.addEventListener('click', () => { if (opened) viewDepth = opened; leave('rift'); }); // v143: the page shows the floor that has just opened
  render();
}
const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** v53: another tab plays on. This one stands still until the player takes the game back; it can not be closed, as nothing here is saved. */
const otherTab = () => {
  if (document.querySelector('.tab53')) return; const d = document.createElement('dialog'); d.className = 'tab53'; d.setAttribute('aria-labelledby', 'tab53-h');
  d.innerHTML = '<h2 id="tab53-h">The game is open in another tab.</h2><button class="btn big primary">Continue here</button>';
  d.addEventListener('close', () => d.showModal()); d.querySelector('button')!.onclick = () => location.reload(); document.body.append(d); d.showModal();
};
addEventListener('rf-other-tab', otherTab); if (tabAsleep()) otherTab();
addEventListener('rf-save-failed', () => toast('This browser is not saving your progress. Free some space or leave private mode, and copy your save on the Base page.', 'warn'));
/** v51: the save as text. With a text it is there to be copied by hand; without one it takes a text in. */
function saveSheet(out = '') {
  const m = modal(`<div class="panel ec-sheet save51-s"><div class="ec-head"><h2>${out ? 'Your save' : 'Restore a save'}</h2><button class="iconbtn x" data-x aria-label="Close">${svg(ICON.close, 18)}</button></div><div class="ec-body">
    <label for="sv-t" class="ec-line" id="sv-l">${out ? 'Copy all of it, from RF1 to the end. Whoever has this text has your base and its heroes.' : 'Paste the text you copied. It takes the place of the base in this browser, which is then gone.'}</label><textarea id="sv-t" rows="6" spellcheck="false" autocomplete="off" ${out ? 'readonly' : ''}>${out}</textarea>
    <p class="ec-line sv-why" role="alert"></p>${out ? '' : '<button class="btn primary big" data-ok>Restore</button>'}</div></div>`);
  const t = m.querySelector('textarea')!, why = m.querySelector('.sv-why')!; m.querySelector('[data-x]')!.addEventListener('click', () => closeModal(m)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  if (out) t.select(); requestAnimationFrame(() => t.focus({ preventScroll: true }));
  t.addEventListener('input', () => { const b = m.querySelector<HTMLButtonElement>('[data-ok]'); why.textContent = ''; const p = out ? undefined : peekSave(t.value); if (p) m.querySelector('#sv-l')!.textContent = `This save has ${p.heroes} heroes, Keep level ${p.keep} and ${p.gold.toLocaleString('en')} gold. It replaces the base in this browser.`; if (b) { delete b.dataset.sure; b.textContent = 'Restore'; } });
  m.querySelector<HTMLButtonElement>('[data-ok]')?.addEventListener('click', e => { const b = e.currentTarget as HTMLButtonElement; if (!t.value.trim()) { why.textContent = 'Paste a save first.'; t.focus(); return; }
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to replace this base'; return; } const bad = putSave(t.value); if (bad) { why.textContent = bad; delete b.dataset.sure; b.textContent = 'Restore'; return; } location.reload(); });
}
/** Every task takes the player to where it is done. */
function taskGo(k: string) {
  const to = TASKS.find(t => t.k === k)?.to ?? 'rift'; sfx('tap'); if (k === 'chest') lookAt(canOpenKind('hero') ? 'hero' : resCh() ? 'res' : 'gear'); go(to === 'endless' ? 'rift' : to === 'raid' ? 'map' : to);
  if (to === 'endless') setTimeout(() => { holdState().mode = 'hold'; holdStart(); }, 260);
}
function claimTasks() {
  const d = rollDay(); if (d.paid || !dailyAllDone()) return; d.paid = true; grow73('days');
  const g = taskRest(), x = taskLack(), sh = giveShards(1).shards; if (x.kind === 'ore') addMat(x.el, x.r, x.n); else g[x.kind] += x.n; S.gold += g.gold; S.dust = (S.dust ?? 0) + g.dust; track('daily_tasks_paid'); save(); sfx('good'); toast('All three tasks done', 'epic', { gains: [...(sh ? [{ icon: `<img src="${SHARD_PIC}" alt="" width="20" height="20">`, n: sh, name: 'Key shard' }] : []), ...gainsOf(g.gold, g.dust), ...(x.kind === 'ore' ? gainsOf(0, 0, 0, x.n, x.el) : [])] });
}

/** A task shows the picture of the place where it is done, the same one as in the dock. */
const TASK_PIC: Record<string, string> = { rift: '/img/v44/dock-rift.webp?v=1', endless: '/img/v44/ri-today.webp?v=1', arena: '/img/v55/dock-arena.webp?v=1', forge: '/img/v44/dock-forge.webp?v=1', squad: '/img/v44/dock-heroes.webp?v=1', chests: '/img/v44/dock-temple.webp?v=1', raid: '/img/v44/r-map.webp?v=1' };
// Hero levels: +2 power each, paid in gold and Rift Dust. The Hall of Oaths sets how high they go.
const lvlCap = () => 3 + 3 * (S.bld?.hall ?? 0);
const lvlCost = (h: Hero) => { const n = (h.lvl ?? 1) + 1; return { gold: 20 * n, dust: 5 * n + Math.round(1.5 * Math.max(0, n - 10) ** 2) }; }; // v43: dust piled up unused past level 10 (art-src/balance)

// ---------- market ----------
// Guild gold economy: offers from other guilds refresh daily; your listings sell when the price is fair.
// A 5% market fee leaves the economy for good, so gold keeps its worth.
const MARKET_FEE = 0.05;
const heroValue = (h: { rarity: number; base: number; lvl?: number }) => { let lv = 0; for (let n = 2; n <= (h.lvl ?? 1); n++) lv += 10 * n; return TIER_VALUE[h.rarity] + h.base * 2 + lv; }; // v51: half of the gold spent on levels
const itemValue = (i: Item) => Math.round(i.power * (1 + i.rarity) * 2) + 100 * (i.heat ?? 0) * ((i.heat ?? 0) + 1); // v100: with half of the gold spent on tempering
function seeded(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 2 ** 32; }; }
// When a fair listing finds a buyer: a fair price sells in about half a minute, a greedy one takes longer or never sells.
// 0 means nobody will buy at this price (kept as 0, not Infinity, so it survives JSON).
// The Exchange pays at most 1.1 times fair value, below the cheapest guild offer (1.05), so buying to resell never pays.
const EXCH_CAP = 1.1;
const exchBudget = () => 200 + 100 * level();
const exchLeft = () => exchBudget() - (S.exch && sameDay(S.exch, 'day') ? S.exch.spent : 0);
function saleDelay(price: number, value: number) { const k = price / value; return k > EXCH_CAP ? 0 : Math.max(1, 20_000 * k ** 3 * (0.7 + rnd() * 0.6)); }
/** The Exchange takes one piece: the gold without the fee, today's budget, the line in the trades. */
function exchange(ref: string, price: number, sig?: string) {
  const net = Math.floor(price * (1 - MARKET_FEE));
  track('exchange_sale', { kind: 'item', gold: price });
  S.exch ??= { day: '', spent: 0 }; if (newDay(S.exch, 'day')) S.exch.spent = 0;
  S.exch.spent += price; S.items = S.items.filter(i => i.id !== ref); takeOff(ref); S.gold += net;
  (S.trades ??= []).unshift({ at: Date.now(), text: `Sold for ${price} gold (you got ${net} after the 5% fee).`, sig });
  return net;
}
/** What the Exchange would give for these pieces today: fair worth, and whether its budget still holds it (the first sale of a day always goes through). */
function exchQuote(refs: string[]) {
  const l = refs.map(r => S.items.find(i => i.id === r)).filter((i): i is Item => !!i && !listed(i.id) && !wearerOf(i.id)), sum = l.reduce((a, i) => a + itemValue(i), 0), fresh = !(S.exch && sameDay(S.exch, 'day') && S.exch.spent > 0);
  return { net: l.reduce((a, i) => a + Math.floor(itemValue(i) * (1 - MARKET_FEE)), 0), ok: l.length > 0 && (sum <= exchLeft() || (l.length === 1 && fresh)), n: l.length };
}
/** v94: sells several pieces at once, at fair worth. */
function exchSell(refs: string[]) {
  const q = exchQuote(refs); if (!q.ok) return 0;
  const l = refs.map(r => S.items.find(i => i.id === r)).filter((i): i is Item => !!i && !listed(i.id) && !wearerOf(i.id)); let got = 0;
  for (const i of l) got += exchange(i.id, itemValue(i));
  save(); return got;
}
function settleSales() {
  let sold = 0;
  for (const l of S.listings ?? []) {
    if (!l.sellAt || Date.now() < l.sellAt) continue;
    const it = S.items.find(x => x.id === l.ref), value = it ? itemValue(it) : 0;
    if (!value || l.price > EXCH_CAP * value) { l.sellAt = 0; continue; } // listed under older, looser rules
    // Over today's budget: wait for tomorrow. The first sale of a day always goes through, so a Legendary can still sell.
    if (l.price > exchLeft() && S.exch && sameDay(S.exch, 'day') && S.exch.spent > 0) continue;
    l.sellAt = -1; sold++; const net = exchange(l.ref, l.price, l.sig);
    toast(`Sold on the market: +${net} gold`, 'epic');
  }
  if (sold) { S.listings = (S.listings ?? []).filter(l => l.sellAt !== -1); save(); }
  return sold;
}
// v21: a stronger piece than the one worn in some slot (the Heroes dock button gets a dot)
const bestFor = (h: Hero, slot: string) => S.items.filter(i => i.slot === slot && !listed(i.id) && canWear(i, h) && (wearerOf(i.id) ?? h) === h).sort((a, b) => itemPower(b) - itemPower(a))[0];
const wornIn = (h: Hero, slot: string) => S.items.find(i => i.id === h.gear?.[slot]);
const betterFor = (h: Hero) => SLOTS.some(k => { const b = bestFor(h, k), c = wornIn(h, k); return !!b && itemPower(b) > (c ? itemPower(c) : 0); });
const betterGear = () => [leadHero()].some(h => !!h && betterFor(h));
const listed = (id: string) => (S.listings ?? []).some(l => l.ref === id);
// v16: the Market is a marketplace grid (market.ts).
function marketView() { return marketView16(); }


// ---------- clock ----------
function tick() {
  // v47: a new point of energy redraws the purse alone; only the two screens that spend it are drawn again
  if (tickEnergy() && !document.querySelector('.modal, .holdrun')) { save(); if (tab === 'rift' || tab === 'home') render(); else { const p = document.querySelector('.en-chip'); if (p) { const held = document.activeElement === p; p.outerHTML = energyPill(); const q = document.querySelector<HTMLElement>('.en-chip')!; q.onclick = () => openPurse('energy'); if (held) q.focus({ preventScroll: true }); } } }
  document.querySelectorAll<HTMLElement>('.btag.timer').forEach(e => { const left = +e.dataset.ends! - Date.now(); if (left <= 0 && !document.querySelector('.modal')) render(); else if (e.classList.contains('cbar')) { e.querySelector('b')!.textContent = fmtTime(Math.max(0, left)); e.querySelector('i')!.style.width = `${Math.max(2, Math.min(100, 100 * (1 - left / +e.dataset.total!)))}%`; } else e.textContent = fmtTime(Math.max(0, left)); });
  // v46: whoever comes home says so with a button that does the thing; a notice never asks for a tap somewhere else
  if (!document.querySelector('.title, .story-play, .holdrun')) {
    const home = (S.qraids ?? []).filter(q => !q.told && Date.now() >= q.ends);
    if (home.length) { home.forEach(q => { q.told = true; }); save(); if (!document.querySelector('.modal')) render(); toast('A raid is home.', 'epic', { act: { label: 'Meet them', run: () => meetRaid(), still: () => !!raidsReady() } }); }
  }
  if (tab === 'map' && tickRaids() && !document.querySelector('.modal')) render();
}

// ---------- forge ----------
const forgeCtx = (): ForgeCtx => ({ mats: S.mats, hearts: S.hearts, glass: glassBalance(), glassCost: LEGEND_GLASS, dust: S.dust ?? 0, level: bl('furnace'), matImg, itemImg, art: bindArt, img, sfx, buzz, toRift: () => go('rift'), purse: () => openPurse('minisol'), smelt,
  forged: S.items.length ? `<details class="fg-made"><summary>Forged so far <b>${S.items.length}</b></summary><div class="items">${S.items.slice().reverse().slice(0, 30).map(itemTile).join('')}</div></details>` : '' });
/** v113: the first piece of a new base never waits for a run: the storehouse gets what the first set of four lacks, once. */
function firstOre() {
  if (S.items.length || S.flags.ore113 || Object.keys(S.found).length) return; S.flags.ore113 = true;
  const els: El[] = ['iron', 'ash', 'bone', 'crystal']; for (let i = 0; Object.entries(S.mats).reduce((a, [k, n]) => a + (k.endsWith(':0') ? n : 0), 0) < SET; i++) addMat(els[i % 4], 0); save();
}
/** Ore of one open rarity makes a set. */
const canForge = () => isOpen('forge') && ((!S.items.length && !S.flags.ore113 && !Object.keys(S.found).length) || [0, 1, 2].some(r => (bl('furnace') >= SET_AT[r] || (r === 2 && S.hearts > 0)) && Object.entries(S.mats).reduce((a, [k, n]) => a + (Math.min(2, +k.split(':')[1]) === r ? n : 0), 0) >= SET));
const forgeView = () => { firstOre(); if (S.strike && !busy) setTimeout(() => { const j = S.strike; if (j && !busy && tab === 'forge') forged113(j, 40); }, 300); return forgeHtml(forgeCtx()); };

function itemTile(i: Item) {
  return `<div class="itile r${i.rarity}" style="--rc:${RARITY_COLOR[i.rarity]}">${itemImg(i.icon)}
    <div><b>${i.name}${i.serial ? ` <em>#${i.serial}</em>` : ''}</b><small class="meta"><span>${kindName(i.rarity, i.slot)}</span><span>Quality ${i.quality}</span><span>+${i.power} power</span></small></div></div>`;
}

let busy = false;
async function smelt() {
  if (busy || mix.length < SET) return;
  busy = true;
  try { await smeltInner(); } finally { busy = false; }
}
async function smeltInner() {
  const used = [...mix], sure = fire.grade === 3, ore = Math.min(2, fire.grade) as 0 | 1 | 2, pinch = !sure && fire.dust && (S.dust ?? 0) >= PINCH[ore];
  if (sure && !(S.hearts > 0 || glassBalance() >= LEGEND_GLASS)) return;
  // paid before the first blow, with the dice already thrown and saved: closing the page takes nothing back, and the piece waits in the Forge
  used.forEach(k => { S.mats[k]--; if (S.mats[k] <= 0) delete S.mats[k]; }); if (pinch) S.dust = (S.dust ?? 0) - PINCH[ore];
  if (sure) { if (S.hearts > 0) S.hearts--; else spendGlass(LEGEND_GLASS, 'legendary_forge'); }
  const j: Strike = S.strike = { els: used.map(k => k.split(':')[0] as El), sure, ore, pinch, dice: [rnd(), rnd(), rnd()] }; save();
  grow73('forged'); track('forge_started', { materials: used.length, heart: sure, rarity: fire.grade, dust: pinch });
  const quality = await strikeGame((18 + rnd() * 12) * (1 + 0.03 * (works('furnace') || 1)) * (S.heroes.some(h => h.hid === 'yevka') ? 1.05 : 1), n => track('forge_strike', { result: n >= 80 ? 'good' : n >= 50 ? 'mid' : 'bad' }),
    q => sure ? null : { add: hammer(ore, q), all: chance(ore, q, pinch), roll: j.dice[0], from: ore });
  mix.length = 0; forged113(j, quality);
}
/** The piece itself, from what was paid and thrown at the first blow. */
function forged113({ els, sure, ore, pinch, dice }: Strike, quality: number) {
  delete S.strike; const lucky = !sure && dice[0] < chance(ore, quality, pinch), rarity = (sure ? 3 : ore + (lucky ? 1 : 0)) as Rarity, serial = rarity === 3 ? ++S.legendSerial : undefined, rec = drawPiece(els, dice[1], dice[2], S.scrolls.filter(k => !S.found[k]));
  const power = madePower(rec.base, rarity, quality);
  const uniq = [...new Set(els)];
  const props = uniq.map(e => `${ELEMENTS[e].prop} +${Math.round(power / uniq.length / 2) + rarity}`);
  const first = !S.found[rec.key];
  gainXp(first ? 'recipe' : 'forge');
  if (first) { S.found[rec.key] = { by: playerName(), at: Date.now() }; track('recipe_discovered', { recipe: rec.name, rarity }); }
  const best = Math.max(-1, ...S.items.filter(i => i.slot === rec.slot).map(itemPower)), made = uidGen();
  S.items.push({ id: made, name: rec.name, slot: rec.slot, rarity, quality, power, props, by: playerName(), serial, icon: rec.icon });
  save(); render();
  // v47: the button puts the piece on the hero right here when it makes them stronger; else it only shows the way
  const it = S.items.find(i => i.id === made)!, who = gearHero(), cur = who && wornIn(who, rec.slot), up = who && canWear(it, who) ? itemPower(it) - (cur ? itemPower(cur) : 0) : 0;
  const more = canForge(); // v157: a piece that is no better leads on, to the next one or to the ore for it
  const m = modal(forgedHtml({ more, equip: up > 0 ? { label: `Equip on ${shortName(who.name)}`, gain: up, /* v152: a stronger free one lies in the bag */ weak: itemPower(bagBest(who, rec.slot) ?? it) > itemPower(it) } : undefined, icon: rec.icon, name: rec.name, rarity, slot: slotName(rec.slot), quality, power: it.power, best, head: serial ? `Legendary number ${serial}` : lucky ? 'One rarity better' : first ? 'New in your Book' : 'Forged' }, itemImg)); m.classList.add('fgr-m');
  playForged(m, () => { sfx(serial || first ? 'epic' : 'good'); buzz(serial || first ? [30, 40, 60] : 25); if (serial || first) fx.then(f => f.burst(m.querySelector('.fgr-art') as HTMLElement, serial ? 0xffd166 : 0x4fd6c8)).catch(() => {}); });
  m.querySelector('#ok')!.addEventListener('click', () => {
    closeModal(m); if (up <= 0) { go(more ? 'squad' : 'rift'); return; }
    const p0 = heroPower(who); equip(who, it); save(); sfx('equip'); render(); setTimeout(() => toast(`${who.name.split(',')[0]} wears ${it.name}. Power ${p0} to ${heroPower(who)}.`, 'ok'), 320); /* once the sheet is gone: under it the words had no room */
  });
  m.querySelector('#stay')!.addEventListener('click', () => closeModal(m));
}

// ---------- chests ----------
// v16: the Vault is a treasure hall (vaulthall.ts); openChest below still runs the opening on its #chestart.
function chestsView() { return vaultView(); }

// How many of each hero, at each tier, the 10,000 chests hold on average: tier pool times the hero's share of the roster weights.
function oddsTable() {
  const sum = REST.reduce((a, d) => a + chestWeight(d), 0), share = (d: HeroDef, t: number) => t === 4 ? (isLegend(d.id) ? 1 / LEGENDS.length : 0) : isLegend(d.id) ? 0 : chestWeight(d) / sum;
  const f = (n: number) => { const p = n / 100; return !p ? '–' : p >= 1 ? p.toFixed(1) + '%' : p >= 0.01 ? p.toFixed(2) + '%' : p.toFixed(3) + '%'; };
  return `<p class="muted">Chance per Hero chest of each hero at each tier.</p><div class="otable" role="table"><div class="orow oh" role="row"><span role="columnheader">Hero</span>${TIER.map((t, i) => `<span role="columnheader" style="color:${TIER_COLOR[i]}">${t}</span>`).join('')}</div>
    ${[...LEGENDS, ...REST].map(d => `<div class="orow" role="row"><span role="cell">${d.name.split(',')[0]}</span>${HERO_POOL.map((n, t) => `<span role="cell">${f(n * share(d, t))}</span>`).join('')}</div>`).join('')}</div>`;
}

// v27b (owner, 2026-12-15): three chests instead of one.
//  - Hero chest: heroes only, the rarest. The first run brings one free; after that Guild keys (calling.ts)
//    open it. v57: one chest, one hero, and a seat for each (calling.ts).
//  - Gear chest: weapons and armour (two pieces). Resource chest: ore, dust, gold, sometimes a recipe scroll.
//    v57: the ones won in play open without a key, any other opens for one Guild key.
// Guild chests won in play are S.chests in total; S.gearCh of them are gear chests, the rest resource chests.
type ChestKind = 'hero' | 'gear' | 'res';
const gearCh = () => Math.min(S.chests, S.gearCh ?? 0), resCh = () => S.chests - gearCh();
const heroCh = () => chestCounts().hero;
/** Adds n guild chests, each a gear or a resource chest at even odds. */
function addChests(n: number) { for (let i = 0; i < n; i++) { S.chests++; if (rnd() < 0.5) S.gearCh = (S.gearCh ?? 0) + 1; } }
/** Gear and Resource chests are won in play and need no key. */
const won = (k: ChestKind) => k === 'gear' ? gearCh() : k === 'res' ? resCh() : 0;
const canOpenKind = (k: ChestKind) => k === 'hero' ? heroCh() > 0 : won(k) > 0;
const CHEST_NAME: Record<ChestKind, string> = { hero: 'Hero chest', gear: 'Gear chest', res: 'Resource chest' };
// The Inventory's sheets show a supply chest in the Temple through this event.
document.addEventListener('rf-open', e => { if ((e as CustomEvent<string>).detail === 'duel') go('arena'); else tasksSheet(); });
document.addEventListener('rf-supply', e => { const d = (e as CustomEvent<string>).detail, k = (d === 'any' ? resCh() ? 'res' : 'gear' : d) as ChestKind | undefined;
  if (k) lookAt(k); go('chests'); });
async function openChest(kind: ChestKind | boolean = 'res') {
  if (busy) return;
  busy = true;
  try { await openChestInner(kind === true ? 'hero' : kind === false ? (resCh() ? 'res' : 'gear') : kind); } finally { busy = false; }
}
async function openChestInner(kind: ChestKind) {
  if (!canOpenKind(kind)) return;
  if (kind === 'hero') return openHeroChest();
  gainXp('chest'); S.flags.chest = true;
  S.chests--; if (kind === 'gear') S.gearCh = Math.max(0, (S.gearCh ?? 0) - 1); nextOnAltar();
  track('chest_opened', { kind, key_type: 'won' });
  return kind === 'gear' ? openGearChest() : openResChest();
}
const againBtn = (k: ChestKind) => { const n = won(k); return n > 0 ? `<button class="btn primary big" id="again">Next chest<small>${n} left</small></button>` : ''; };
async function openHeroChest() {
  // v57: one chest, one hero. The rule, the price and the late answers are in calling.ts, the pictures in reveal53.ts.
  const a = await askHero(); if (!a) return; if (a.paid) { gainXp('chest'); S.flags.chest = true; if (a.paid === 'bridge') S.flags.paidChest = true; save(); }
  const t = a.call.t, coming = takeIn(a.call), o = await chestCeremony(TIER.map((n, i) => ({ name: n, color: TIER_COLOR[i], w: S.pool[i] + (i === t ? 1 : 0) })), t, 'hero'), hero = await coming;
  if (!hero) { o.end(); render(); if (!document.querySelector('.modal')) app.inert = false; if (waiting()) toast('The hero waits in the chest. Open it again in a moment, no key needed.'); return; }
  track('chest_opened', { kind: 'hero', rarity: hero.rarity, key_type: a.paid || 'waiting' }); milestones(); save();
  await strikeSeal(hero, () => o.end()); if (!document.querySelector('.modal')) app.inert = false;
  // The first of them leads the next run when they are the stronger one: the new face goes straight down.
  if (S.called === 1 && heroPower(hero) >= heroPower(leadHero() ?? hero)) { holdState().last = hero.id; save(); }
  go('squad'); render(); setTimeout(() => openHero(hero.id), 200);
  if (tooMany()) toast('One more came than the squad has places. Choose who leaves.', 'epic');
}
const ITEM_W = [60, 30, 9, 1]; // gear chest: Common, Rare, Mythic, Legendary pieces
/** Two weapons in three are made for a trade, and most of those for a trade you have a hero of. */
function rollArm(r: Rarity, trade?: HeroClass): Item {
  const own = [...new Set(S.heroes.map(h => h.cls))], cls: HeroClass = trade ?? (own.length && rnd() < 0.8 ? pick(own) : pick(ARMS_CLS)), quality = 50 + Math.floor(rnd() * 46);
  const power = madePower(ARM_BASE, r, quality);
  return { id: uidGen(), name: ARSENAL[cls][r], slot: 'weapon', rarity: r, quality, power, props: [], by: 'Temple of Keys', icon: armIcon(cls, r), cls };
}
function rollItem(r: Rarity): Item {
  if (rnd() < 0.5) return rollArm(r);
  const rec = pick(RECIPES.filter(x => x.slot === 'weapon' || x.slot === 'armor')), quality = 50 + Math.floor(rnd() * 46);
  const power = madePower(rec.base, r, quality), els = [...new Set(rec.key.split('+'))] as El[];
  const props = els.map(e => `${ELEMENTS[e].prop} +${Math.round(power / els.length / 2) + r}`);
  return { id: uidGen(), name: rec.name, slot: rec.slot, rarity: r, quality, power, props, by: 'Temple of Keys', serial: r === 3 ? ++S.legendSerial : undefined, icon: rec.icon };
}
async function openGearChest() {
  const roll = () => { let x = rnd() * 100; for (let i = 0; i < 4; i++) { if (x < ITEM_W[i]) return i as Rarity; x -= ITEM_W[i]; } return 0 as Rarity; };
  const rs = [roll(), roll()].sort((a, b) => b - a) as Rarity[], first = !S.flags.gear107, lead = leadHero(); // v107: a player's first Gear chest always holds a Rare weapon or better for the hero who leads
  if (first && lead) { S.flags.gear107 = true; rs[0] = Math.max(1, rs[0]) as Rarity; }
  const had = (slot: string) => Math.max(-1, ...S.items.filter(i => i.slot === slot).map(itemPower));
  const got = rs.map((r, i) => first && !i && lead ? rollArm(r, lead.cls) : rollItem(r)).sort((a, b) => b.rarity - a.rarity || b.power - a.power), best = got.map((it, i) => Math.max(had(it.slot), ...got.filter((o, j) => j !== i && o.slot === it.slot).map(o => o.power))); S.items.push(...got); const newArm = got.map(foundArm); const relic = grantRelics([rollRelic(3, 0.2)])[0]; save();
  const o = await chestCeremony(RARITY.map((n, i) => ({ name: n, color: RARITY_COLOR[i], w: ITEM_W[i] })), rs[0], 'gear');
  lootSheet('gear', o, `<h2>Gear for the squad</h2><div class="lt-gear">
    ${got.map((it, i) => ({ it, b: best[i] })).map(({ it, b }, i) => `<div class="lt lt-g${i ? '' : ' top'}" style="--rc:${RARITY_COLOR[it.rarity]}">${itemImg(it.icon, 'mimg')}<span><b>${it.name}</b><small>${RARITY[it.rarity]} ${it.cls ? `weapon for a ${CLASSES[it.cls].name.toLowerCase()}` : slotName(it.slot)}${newArm[got.indexOf(it)] ? ', new in the arsenal' : ''}</small></span><em class="pw">+${it.power} power${it.power > b ? `<i>${b < 0 ? 'New best' : `Better by ${it.power - b}`}</i>` : ''}</em></div>`).join('')}
    <div class="lt lt-g" style="--rc:${TIER_COLOR[relic.r]}">${relicImg(relic, 'mimg')}<span><b>${relic.name}</b><small>${TIER[relic.r]} relic</small></span>${relic.fresh ? `<em class="up">New, +${relicPowerOf(relic)} power</em>` : ''}</div></div>
    <div class="lt-go">${againBtn('gear')}<button class="btn ${againBtn('gear') ? 'ghost' : 'primary'} big" id="ok">${isOpen('squad') && betterGear() ? 'Equip best' : 'Done'}</button></div>`, undefined, () => { if (!isOpen('squad') || !betterGear()) return; const h = leadHero()!, p0 = heroPower(h); autoEquip([h], true); toast(`${h.name.split(',')[0]} wears the best gear. Power ${p0} to ${heroPower(h)}.`, 'ok'); });
}
async function openResChest() {
  // the reel picks how rich the chest is: Normal, Rich, Hoard, Treasury
  const RES = [{ name: 'Normal', color: '#5fcf5a', w: 66 }, { name: 'Rich', color: '#3fa8ff', w: 24 }, { name: 'Hoard', color: '#a066ff', w: 8 }, { name: 'Treasury', color: '#ffc247', w: 2 }];
  let x = rnd() * 100, q = 0; for (let i = 0; i < 4; i++) { if (x < RES[i].w) { q = i; break; } x -= RES[i].w; }
  const k = [1, 2, 3, 5][q], mats: [El, Rarity][] = [];
  for (let i = 0; i < 3 + 2 * k; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); const r: Rarity = rnd() < 0.06 * k ? 2 : 1; addMat(el, r); mats.push([el, r]); }
  const gold = Math.round((120 + rnd() * 80) * k), dust = Math.round((30 + rnd() * 20) * k);
  S.gold += gold; S.dust = (S.dust ?? 0) + dust;
  let scroll = ''; if (rnd() * 100 < CHEST_ODDS.recipeScroll * k) { const hidden = RECIPES.filter(r => !S.found[r.key] && !S.scrolls.includes(r.key)); if (hidden.length) { const r = pick(hidden); S.scrolls.push(r.key); scroll = r.name; } }
  save(); const o = await chestCeremony(RES, q, 'res');
  const sum = new Map<string, number>(); for (const [el, r] of mats) sum.set(`${el}:${r}`, (sum.get(`${el}:${r}`) ?? 0) + 1);
  const it = (pic: string, n: string, what: string, c = '#4a546c') => `<span class="lt lt-i" style="--rc:${c}">${pic}<b>${n}</b><small>${what}</small></span>`;
  lootSheet('res', o, `<h2>Into the storehouse</h2><div class="lt-row">${it('<i class="coin big"></i>', `+${gold}`, 'Gold')}${it(img('ic-dust-sm', 'mimg'), `+${dust}`, 'Rift Dust')}
    ${[...sum].sort((a, b) => +a[0].split(':')[1] - +b[0].split(':')[1]).map(([key, n]) => { const [el, r] = key.split(':') as [El, string]; return it(matImg(el), `+${n}`, `${ELEMENTS[el].name}<em data-of="ore">${RARITY[+r]}</em>`, RARITY_COLOR[+r]); }).join('')}</div>
    ${scroll ? `<p class="lt-line">From a scroll, next in the Forge: <b>${scroll}</b></p>` : ''}
    <div class="lt-go">${againBtn('res')}<button class="btn ${againBtn('res') ? 'ghost' : 'primary'} big" id="ok">To the Forge</button></div>`, 'forge');
}

// The chest ceremony: a full-screen moment inside the dimmed Temple (chest35.ts draws it, still pictures of the same
// chest stand in where that cannot load). The chest drops onto its step, three knocks draw the three bolts, a rarity
// reel spins under it and settles on the result already drawn, then the lid is thrown open in that colour. Tap skips
// ahead. The open chest stays at the foot of the screen for the loot: end() takes it away when the loot is closed.
interface Opened { mouth: { x: number; y: number } | null; end(): void }
async function chestCeremony(tiers: { name: string; color: string; w: number }[], rar: number, kind: ChestKind): Promise<Opened> {
  const ov = document.createElement('div'); ov.className = `co-ov co-${kind}`; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', `Opening the ${CHEST_NAME[kind].toLowerCase()}`);
  ov.innerHTML = `<div class="co-view" aria-hidden="true"><div class="co-bg rm47-pic">${roomPicture('altar')}<div class="co-stage"><span class="co-rays"></span><span class="co-glow"></span>
    <img class="co-chest co-shut" src="/img/v47/chest-${kind}.webp?v=1" alt=""><img class="co-chest co-open" src="/img/v47/chest-${kind}-open.webp?v=1" alt=""><span class="co-beam"></span></div></div><span class="co-dim"></span><div class="co-3d35"></div></div><p class="co-kind">${CHEST_NAME[kind]}</p>
    <div class="co-foot"><div class="co-reel"></div><p class="co-tier" aria-live="polite"></p></div>`;
  // From the Temple the view starts exactly on the hall as it was and steps closer; the chest never leaves its altar.
  const altar = document.querySelector<HTMLElement>('.t57 .rm47-pic')?.getBoundingClientRect(), fromAltar = !!altar; if (fromAltar) ov.classList.add('at');
  document.body.appendChild(ov); app.inert = true;
  // the Temple stays in view until the pictures of the opening are ready to paint
  ov.style.visibility = 'hidden'; await Promise.race([Promise.all([...ov.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 1500))]); ov.style.visibility = '';
  if (altar && !reduced()) { const to = ov.querySelector<HTMLElement>('.co-bg')!.getBoundingClientRect(), k = altar.width / to.width; ov.querySelector<HTMLElement>('.co-view')!.animate([{ transformOrigin: '0 0', transform: `translate(${altar.x - k * to.x}px, ${altar.y - k * to.y}px) scale(${k})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)' }); }
  const st = ov.querySelector<HTMLElement>('.co-stage')!, col = tiers[rar].color;
  ov.style.setProperty('--tc', col);
  const skipFns: (() => void)[] = []; let skipping = false;
  const wait = (ms: number) => new Promise<void>(r => { const t = setTimeout(r, ms); skipFns.push(() => { clearTimeout(t); r(); }); });
  ov.addEventListener('click', () => { skipping = true; skipFns.splice(0).forEach(f => f()); });
  let gone = false;
  const c3p = import('./chest35').then(m => m.chestStage(ov.querySelector<HTMLElement>('.co-3d35')!, col, kind, reduced(), ov.querySelector<HTMLElement>('.co-bg'), !fromAltar)).then(c => { if (gone) { c?.dispose(); return null; } if (c) ov.classList.add('has35'); return c; }).catch(() => null);
  const end = () => { gone = true; ov.classList.add('closing'); setTimeout(() => { ov.remove(); c3p.then(c => c?.dispose()); }, 240); };
  // v27e: the rolled rarity sets the size of the moment (0 Common .. 4 Legendary); ?colv=N previews one, look only.
  const lvl = +(new URLSearchParams(location.search).get('colv') ?? Math.max(0, TIER_COLOR.indexOf(col)));
  // v104: the hall holds its breath. The music steps back while the bolts give way, a drawn breath ends on the lid, and it all comes back with the light.
  const hush = duckMusic(0.3), breath = (ms: number) => { const t = setTimeout(() => sfx('swell'), Math.max(0, ms - 1000)); skipFns.push(() => { clearTimeout(t); hushCue('swell'); }); };
  return (async () => {
    ov.classList.add('in');
    const c3 = await Promise.race([c3p, new Promise<null>(r => setTimeout(() => r(null), 2500))]), tier = ov.querySelector<HTMLElement>('.co-tier')!;
    if (!c3) { gone = true; ov.classList.add('flat'); }
    if (reduced()) { sfx('lid'); sfx(lvl >= 3 ? 'legend' : 'reveal'); ov.classList.add('open'); tier.textContent = tiers[rar].name; c3?.open(lvl); c3?.settle(); await new Promise(r => setTimeout(r, 700)); }
    else {
      if (!fromAltar) sfx('drop'); await wait(fromAltar ? 350 : 620);
      for (let i = 0; i < 3 && !skipping; i++) { st.classList.remove('knock'); void st.offsetWidth; st.classList.add('knock'); st.style.setProperty('--leak', String(0.25 + i * 0.3)); c3?.knock(i); sfx('bolt', { rate: 0.92 + i * 0.1, k: 0.8 + i * 0.15 }); buzz(30 + i * 20); await wait(380 - i * 50); }
      const ms = skipping ? 200 : 1900, reel = spinReel(ov.querySelector<HTMLElement>('.co-reel')!, tiers, rar, ms); c3?.build(ms); if (!skipping) { sfx('dial'); breath(ms); }
      ov.addEventListener('click', () => ov.querySelector<HTMLElement>('.rl')?.click(), { once: true });
      await reel;
      tier.textContent = tiers[rar].name; ov.classList.add(`lv${lvl}`);
      if (lvl >= 3 && !skipping) { ov.classList.add('charge'); buzz(lvl === 4 ? [30, 40, 30, 40, 60] : [30, 50, 40]); }
      const o = c3?.open(lvl); if (lvl >= 3 && !skipping) sfx('swell', { rate: lvl === 4 ? 1.1 : 1.7, k: 1.25 }); if (lvl >= 3) await new Promise(r => setTimeout(r, lvl === 4 ? 900 : 520));
      ov.classList.add('lift'); sfx('lid', { after: c3 ? 0.1 : 0 }); sfx(lvl >= 3 ? 'legend' : 'reveal', { after: c3 ? 0.1 : 0 }); /* the lid itself leaves a tenth later */ buzz([40, 30, 80]); if (o) await new Promise(r => setTimeout(r, 200)); else await wait(340);
      ov.classList.add('open'); buzz(120);
      if (!c3) fx.then(m => m.burst(st, parseInt(col.slice(1), 16))).catch(() => {});
      await wait([650, 750, 900, 1250, 1700][lvl]); c3?.settle();
    }
    ov.classList.add('loot'); return { mouth: c3 ? c3.mouth() : null, end };
  })().finally(hush);
}

/** The loot sheet over the open chest: no box, every piece flies out of the chest to its own place, the best one last. */
function lootSheet(k: ChestKind, o: Opened, html: string, goTo?: Tab, then?: () => void) {
  const m = modal(`<div class="loot35 l-${k}">${html}</div>`); m.classList.add('loot-m'); let closed = false; const close = (then: () => void) => { if (closed) return; closed = true; closeModal(m); o.end(); then(); };
  m.querySelector('#ok')!.addEventListener('click', () => close(() => { if (goTo && goTo !== tab) go(goTo); else render(); then?.(); }));
  m.querySelector('#again')?.addEventListener('click', () => close(() => { render(); setTimeout(() => openChest(k), 300); }));
  requestAnimationFrame(() => requestAnimationFrame(() => m.querySelector<HTMLElement>('.lt-go .primary')?.focus({ preventScroll: true })));
  const tiles = [...m.querySelectorAll<HTMLElement>('.lt')];
  if (reduced()) return m;
  const from = o.mouth ?? { x: innerWidth / 2, y: innerHeight * 0.8 };
  if (k === 'gear') tiles.reverse(); // the best piece stands on top and lands last
  tiles.forEach((t, i) => { const r = t.getBoundingClientRect(), dx = from.x - r.x - r.width / 2, dy = from.y - r.y - r.height / 2, last = i === tiles.length - 1, delay = 90 + i * Math.min(110, 700 / tiles.length);
    const up = Math.min(-40, -dy * 0.12), F: Keyframe[] = [0, 0.25, 0.5, 0.75, 1].map(p => { const e = 1 - (1 - p) ** 2.2; return { transform: `translate(${dx * (1 - e)}px, ${dy * (1 - e) + up * 4 * e * (1 - e)}px) scale(${0.12 + 0.88 * e + (p === 0.75 ? 0.12 : 0)}) rotate(${(dx > 0 ? 1 : -1) * 50 * (1 - e)}deg)`, opacity: p ? 1 : 0, filter: `brightness(${3 - 2 * e})` }; });
    t.animate(F, { duration: k === 'hero' ? 620 : 460, delay, easing: 'linear', fill: 'backwards' }).onfinish = () => { if (!m.isConnected) return; t.classList.add('in'); sfx(last ? 'good' : 'item'); if (last) buzz(20); }; });
  return m;
}

// ---------- squad ----------
// Milestones: different heroes taken in pay out once each. v53: with ten thousand in the world nobody gathers forty faces, so the
// marks stand where a guild gets to; the keys of the flags are the old marks, so whatever was paid stays paid.
const MILESTONES: [number, string, () => void, number][] = [
  [5, 'a key shard', () => { giveShards(1, true); }, 5],
  [7, 'two key shards and 200 gold', () => { giveShards(2, true); S.gold += 200; }, 10],
  [9, 'three key shards', () => { giveShards(3, true); }, 15],
  [12, '500 gold and the title Keeper of the Twelve', () => { S.gold += 500; S.flags.keeper = true; }, 20],
  [16, 'five key shards and 800 gold', () => { giveShards(5, true); S.gold += 800; }, 30],
  [20, '1,500 gold and the title Keeper of the Twenty', () => { S.gold += 1500; S.flags.keeper40 = true; }, 40],
];
// v62: a squad holds five, so everyone who ever answered a chest counts, also those the Pyre has taken; bought heroes do not
const found = () => Math.max(new Set(S.heroes.filter(h => h.src !== 'market').map(h => h.hid)).size, 1 + (S.called ?? 0));
function milestones() {
  // a Keep that has just grown reaches the star whose way was already won
  const o = holdRunning || holdingToasts ? 0 : openNext(); if (o) { save(); setTimeout(() => toast(`The Keep's chain reaches ${systemOf(o).name}. Floor ${o} is open: ${theFloor(o)}.`, 'epic'), 1800); }
  for (const [n, what, pay, key] of MILESTONES) {
    if (found() < n || S.flags[`ms-${key}`]) continue;
    S.flags[`ms-${key}`] = true; pay(); track('collection_milestone', { heroes: n });
    setTimeout(() => toast(`${n} heroes have joined you so far: ${what}.`, 'epic', { news: true }), 2400); save();
  }
}

/** The Raid Gate and every sign that points to it: whatever is waiting there, on the first tap. */
const gateTap = () => { if (!meetRaid()) go('map'); };

// Gear (v36): Equip best fills one hero's slots with the strongest pieces that fit them and that no one else wears.
function autoEquip(hs: Hero[] = [gearHero()].filter(Boolean), quiet = false) {
  for (const h of hs) for (const slot of SLOTS) { const b = bestFor(h, slot), c = wornIn(h, slot); if (b && (!c || itemPower(b) > itemPower(c))) equip(h, b); }
  save(); sfx('equip'); render(); if (!quiet) toast(hs.length === 1 ? `${hs[0].name.split(',')[0]} has the best free gear on.` : 'Best gear equipped.');
}
function gearPicker(hid: string, slot: string) {
  const who = S.heroes.find(h => h.id === hid) ?? gearHero(); if (!who) return;
  const cur = kit(who)[slot];
  const free = S.items.filter(x => x.slot === slot && !listed(x.id) && canWear(x, who)).sort((a, b) => itemPower(b) - itemPower(a));
  const worn = free.find(x => x.id === cur), base = worn ? itemPower(worn) : 0;
  // Every piece says what it would change for this hero; the strongest one nobody wears leads.
  const best = free.find(x => !wearerOf(x.id) && itemPower(x) > base)?.id;
  const row = (x: Item) => {
    const d = itemPower(x) - base, by = wearerOf(x.id), other = by && by !== who ? by.name.split(',')[0] : '';
    return `<button class="pick ${x.id === best ? 'best' : ''}" data-pick="${x.id}" style="--rc:${RARITY_COLOR[x.rarity]}">${itemImg(x.icon, 'eq-ic')}<span><b>${x.name}${x.serial ? ' #' + x.serial : ''}</b><small>${kindName(x.rarity, x.slot)}${other ? `, ${other} wears it` : x.id === best ? '<span class="pk-best">Strongest free</span>' : ''}</small>${perkOf(x) ? `<small class="pk-perk">${perkOf(x)!.text}</small>` : ''}</span><em class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}<small>power</small></em></button>`;
  };
  const rest = free.filter(x => x !== worn);
  const m = modal(`<div class="panel picker"><button class="iconbtn x" id="ok" aria-label="Close">${svg(ICON.close, 18)}</button><h2>${SlotName(slot)} for ${who.name.split(',')[0]}</h2>
    ${worn ? `<div class="pk-now" style="--rc:${RARITY_COLOR[worn.rarity]}"><button class="pk-open" data-open147 aria-label="Open ${worn.name}">${itemImg(worn.icon, 'eq-ic')}<span><small>Worn now</small><b>${worn.name}${worn.serial ? ' #' + worn.serial : ''}</b><small>+${itemPower(worn)} power, ${kindName(worn.rarity, worn.slot)}</small>${perkOf(worn) ? `<small class="pk-perk">${perkOf(worn)!.text}</small>` : ''}</span>${svg('<path d="M9 5l7 7-7 7"/>', 20)}</button></div>` : ''}
    ${rest.length ? `<div class="pick-list">${rest.map(row).join('')}</div>` : `<p class="muted">${worn ? `No other ${slotName(slot)} fits ${who.name.split(',')[0]} yet.` : `No ${slotName(slot)} yet.`} Forge one: the Book shows which mixes make ${slot === 'armor' ? 'armour' : 'a ' + slot}.</p>`}</div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => {
    const it = S.items.find(x => x.id === b.dataset.pick); if (it) equip(who, it);
    closeModal(m); save(); sfx('equip'); render();
  });
  m.querySelector('[data-open147]')?.addEventListener('click', () => { closeModal(m); sfx('tap'); void import('./inventory').then(x => setTimeout(() => x.openItem(worn!.id), 240)); });
  m.querySelector('#ok')!.addEventListener('click', () => closeModal(m));
}
// v16: Heroes and Inventory grids with the hero card (heroes-grid.ts, inventory.ts).
function squadView() { return heroesView(); }

// ---------- story ----------
/** The story player over the whole screen: the open chapters in order, starting with this one. */
function openStory(id: string, only = false) {
  const list = CHAPTERS.filter(c => only ? c.id === id : chapterOpen(c.id)); if (!list.some(c => c.id === id)) return;
  const prev = document.activeElement as HTMLElement | null, el = shell('story-play', '', 'Story');
  storyPlayer(el, list, { first: list.findIndex(c => c.id === id), svg, onPart: c => { if (!S.seenCh.includes(c)) { S.seenCh.push(c); save(); } }, onHeard: c => { if (!S.flags[`heard-${c}`]) { S.flags[`heard-${c}`] = true; grantGlass(5, 'story'); save(); toast('Chapter finished', 'ok', { gains: gainsOf(0, 0, 5) }); if (tab === 'story') render(); } }, after: CHAPTERS.filter(c => !chapterOpen(c.id)).slice(0, 1).map(c => `The next one opens when you ${c.unlock}.`)[0], onClose: () => { leave(el); if (!document.querySelector('.modal, .title, .story-play, .holdrun')) { app.inert = false; if (prev?.isConnected) setTimeout(() => prev.focus({ preventScroll: true }), 420); } } });
}

// ---------- modal / intro ----------
// Modals are real dialogs: the page behind is inert, focus moves inside and comes back on close.
// This also stops a second Enter on the button behind from starting the same action twice.
function modal(html: string) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html;
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.querySelectorAll('.rise69').forEach(e => e.remove()); // words that rose on the page do not hang over the sheet
  const prev = document.activeElement as HTMLElement | null;
  (m as HTMLElement & { _prev?: HTMLElement | null })._prev = prev;
  app.inert = true; document.body.appendChild(m); bindArt(m);
  requestAnimationFrame(() => (m.querySelector<HTMLElement>('[data-focus]') ?? m.querySelector<HTMLElement>('.holdres .bs-act button:not(:disabled)') ?? m.querySelector<HTMLElement>('button:not(:disabled)') ?? m).focus({ preventScroll: true })); // a sheet opens at its top
  return m;
}
function closeModal(m: HTMLElement) {
  dropStages(m);
  m.classList.add('closing');
  setTimeout(() => {
    m.remove();
    const under = [...document.querySelectorAll<HTMLElement>('.modal:not(.closing)')].pop(), back = (m as HTMLElement & { _prev?: HTMLElement | null })._prev;
    if (under) { if (!under.contains(document.activeElement)) (back?.isConnected && under.contains(back) ? back : under.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true }); }
    if (!holdRunning && !document.querySelector('.modal, .title, .story-play, .holdrun')) { app.inert = false; const pv = (m as HTMLElement & { _prev?: HTMLElement | null })._prev; (pv?.isConnected ? pv : pv?.dataset.b ? app.querySelector<HTMLElement>(`[data-b="${pv.dataset.b}"]`) : null)?.focus?.(); }
  }, 220);
}

// The title screen opens every new session: full-bleed key art, the wordmark, one button, then the seven trades.
// First-time players then see the three-picture story before the map.
const TALE: { id: string; text: string }[] = [
  { id: 'tale1', text: 'Seven years ago the sky split like river ice, and the old capital fell into the Rift.' },
  { id: 'tale2', text: 'Rift ore fell with it. It never rusts and remembers who forged it. Guardians came too.' },
  { id: 'tale3', text: 'Your forge burns on the Rift\'s edge. Go down, bring ore back, forge, go deeper.' },
];
function shell(cls: string, html: string, label: string) {
  const el = document.createElement('div'); el.className = cls; el.innerHTML = html;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  app.inert = true; document.body.appendChild(el); bindArt(el);
  return el;
}
function leave(el: HTMLElement) {
  el.classList.add('closing');
  setTimeout(() => {
    el.remove();
    if (document.querySelector('.modal, .title, .story-play')) return;
    app.inert = false; app.querySelector<HTMLElement>('.rail .on, .bottombar .on')?.focus({ preventScroll: true });
  }, 400);
}
function intro() {
  const back = S.intro && (S.hold?.runs || S.xp);
  try { if (back && sessionStorage.getItem('rf-title')) { if (S.flags.taleDue) tale(); return; } sessionStorage.setItem('rf-title', '1'); } catch { /* no session storage */ }
  // v106: the painting that stands in for the hall while it loads comes before everything the hall is made of
  if (!back) setTimeout(() => { if (leadHero()) void keepPicture(worldArt(1)).finally(() => { void warmBattle(); }); }, 300); // v103: the first hall is loaded while the title is read
  const cls = Object.keys(CLASSES) as HeroClass[];
  const t = shell('title', `
    ${titleHTML(!!back)}
    <section class="t-guild" id="t-guild" aria-labelledby="t-gh">
      <h2 id="t-gh">Seven trades, five places</h2>
      <p class="t-sub">One hero goes down the Rift. Up to five go on raids. Some roads open only for the right trade.</p>
      <ul class="t-line">${cls.map(c => `<li style="--cc:${CLASSES[c].color}"><span class="t-arch">${img(heroCut({ cls: c }, false), '', '').replace(' src=', ' data-late=')}</span><b>${CLASSES[c].name}</b><small>${CLASSES[c].skill}</small></li>`).join('')}</ul>
      <button class="btn primary big" id="t-go2">${back ? 'Continue' : 'Play free'}</button>
    </section>`, 'Riftforge');
  requestAnimationFrame(() => t.querySelector<HTMLElement>('#t-go')?.focus({ preventScroll: true }));
  let started = false; 
  /** v103: Play leads straight into the first fight; the story is told on the way back from it, before the first chest. */
  const go = () => { if (started) return; started = true; sfx('go'); document.querySelectorAll<HTMLElement>('.modal').forEach(m => closeModal(m)); leave(t); if (back) { if (S.flags.taleDue) tale(true, canOpenKind('hero') && isOpen('chests') ? () => { tab = 'chests'; render(); } : undefined); return; } S.intro = S.flags.howto = S.flags.taleDue = true; save(); track('first_play', {}); firstRun(); };
  t.querySelector('#t-go')!.addEventListener('click', go);
  t.querySelector('#t-go2')!.addEventListener('click', go);
  t.querySelector('#t-go3')?.addEventListener('click', go); if (location.hash === '#t-test') requestAnimationFrame(() => t.querySelector('#t-test')?.scrollIntoView());
  t.querySelector('#t-have')?.addEventListener('click', haveSheet);
  t.querySelector('#t-tale')?.addEventListener('click', () => { if (started) return; started = true; leave(t); tale(); });
  bindTitle(t);
  { const seen = new IntersectionObserver(l => { if (!l.some(e => e.isIntersecting)) return; seen.disconnect(); t.querySelectorAll<HTMLImageElement>('[data-late]').forEach(i => { i.src = i.dataset.late!; }); }, { rootMargin: '300px' }); seen.observe(t.querySelector('#t-guild')!); } // v105: seven portraits far below the button wait until somebody scrolls to them
  t.querySelector<HTMLAnchorElement>('.t-more')!.onclick = e => { e.preventDefault(); t.querySelector('#t-all')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
}
function tale(begin = false, then?: () => void) {
  const el = shell('story-play', '', 'The story');
  storyPlayer(el, TALE.map(p => ({ id: p.id, title: '', text: [p.text] })), { tale: true, begin, endLabel: then ? 'Open the chest' : 'To the base', svg, onClose: () => { delete S.flags.taleDue; save(); leave(el); sfx('go'); then?.(); } });
}

// ---------- effects ----------
function bindArt(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLImageElement>('img[data-art]').forEach(i => {
    const fail = () => { i.classList.add('fail'); };
    if (i.complete && i.naturalWidth === 0) fail(); else { i.onerror = fail; i.onload = () => i.classList.add('ok'); if (i.complete) i.classList.add('ok'); }
  });
  scope.querySelectorAll<HTMLElement>('.hcard:not(.mini)').forEach(c => {
    c.onpointermove = e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--rx', `${-y * 10}deg`); c.style.setProperty('--ry', `${x * 12}deg`); c.style.setProperty('--gx', `${(x + .5) * 100}%`); c.style.setProperty('--gy', `${(y + .5) * 100}%`); };
    c.onpointerleave = () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); };
  });
}

// ---------- events ----------
function bind() {
  bindArt(app);
  app.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.onclick = e => { e.preventDefault(); go(b.dataset.tab as Tab); });
  document.getElementById('wallet')!.onclick = async () => {
    if (S.wallet) { await disconnectWallet(); S.wallet = null; save(); render(); return; }
    walletSheet(async () => { const a = await connectWallet(); if (!a) return false; S.wallet = a; save(); render(); track('wallet_connected'); toast(`Wallet connected: ${shortAddr(a)}`); return true; });
  };
  bindSaveBox(render); document.getElementById('w72')?.addEventListener('click', () => wordSheet()); app.querySelector('.tell106')?.addEventListener('click', () => wordSheet());
  document.getElementById('board106')?.addEventListener('click', () => void import('./board106').then(m => m.boardSheet()));
  document.getElementById('save-copy')?.addEventListener('click', async () => { const t = saveText(); try { await navigator.clipboard.writeText(t); toast('Your save is copied. Whoever has this text has your base and its heroes, so show it to nobody.'); } catch { saveSheet(t); } });
  document.getElementById('roll52')?.addEventListener('click', () => rollSheet());
  document.getElementById('save-put')?.addEventListener('click', () => saveSheet());
  document.querySelectorAll<HTMLAnchorElement>('[data-faq]').forEach(a => a.onclick = e => { e.preventDefault(); const s = document.getElementById(`faq-${a.dataset.faq}`); s?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }); s?.focus({ preventScroll: true }); });
  document.getElementById('wallet2')?.addEventListener('click', () => document.getElementById('wallet')!.click());
  document.getElementById('buykey-chain')?.addEventListener('click', async e => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (!S.wallet) { document.getElementById('wallet')?.click(); return; }
    if (S.keysBought >= KEY_LIMIT_PER_WALLET) return;
    btn.disabled = true; btn.textContent = 'Waiting for your wallet…';
    try {
      const sig = await buyKeyOnDevnet(S.wallet);
      S.keysBought++; S.hchest = (S.hchest ?? 0) + 1; (S.trades ??= []).unshift({ at: Date.now(), text: `Bought a Hero chest for ${DEVNET_KEY_PRICE} devnet SOL.`, sig });
      save(); sfx('coin'); track('key_bought', { chain: 'devnet' }); render(); toast('A Hero chest, bought on devnet, waits in the Temple.', 'epic', { news: false });
    } catch (err) { btn.disabled = false; render(); toast((err as Error).message?.slice(0, 140) || 'The payment was not signed.', 'warn'); }
  });
  app.querySelectorAll<HTMLButtonElement>('[data-run]').forEach(b => b.onclick = () => { holdState().last = b.dataset.run; save(); holdStart(); });
  document.getElementById('dpay')?.addEventListener('click', () => { claimTasks(); render(); });
  bindPurse(app);
  document.getElementById('hold')?.addEventListener('click', () => go('home'));
  app.querySelectorAll<HTMLButtonElement>('[data-b]').forEach(b => b.onclick = () => {
    const id = b.dataset.b as BId, job = building(id); sfx('tap');
    const onPlot = b.matches('.bld, .tb');
    if (onPlot && job && Date.now() >= job.ends) { finishWithMoment(id); return; }
    // v16: the Raid Gate opens the raid sheet (send, timers, collect); a guardian raid that needs you still opens the map.
    if (onPlot && id === 'gate' && (raidsReady() || (bl('gate') && !job))) { gateTap(); return; }
    buildingSheet(id);
  });
  document.getElementById('hordiy')?.addEventListener('click', () => { sfx('tap'); hordiy(); });
warmNext();
  if (tab === 'rift') bindRiftScreen(); // v17: the tunnel row binds its own taps (riftscreen.ts)
  document.getElementById('gate-up')?.addEventListener('click', () => buildingSheet('gate'));
  app.querySelectorAll<HTMLButtonElement>('[data-ava]').forEach(b => b.onclick = () => { S.avatar = b.dataset.ava; save(); sfx('equip'); render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-crest]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.crest!.split(':'); const c = crest(); S.crest = k === 'e' ? [+v, c[1]] : [c[0], +v]; save(); sfx('tap'); render(); });
  document.getElementById('hub-open')?.addEventListener('click', () => { if (canOpenKind('hero')) openChest('hero'); else go('chests'); });
  document.getElementById('q-tasks')?.addEventListener('click', tasksSheet);
  document.getElementById('q-gift')?.addEventListener('click', giftSheet);
  document.getElementById('q-post')?.addEventListener('click', () => { sfx('tap'); if (weekWaits()) resultSheet(); else openLetters(); });
  document.getElementById('q-raid')?.addEventListener('click', () => go('map'));
  document.getElementById('q-up')?.addEventListener('click', () => upgradesSheet());
  document.getElementById('q-build')?.addEventListener('click', () => { sfx('tap'); growNow(); });
  document.getElementById('goal38')?.addEventListener('click', () => { if (chestCalls()) { go('chests'); return; } sfx('tap'); if (building('keep') || upgradeGate('keep').ok) { buildingSheet('keep'); return; } /* v157: what can be done now is one press away */ growNow(); });
  document.getElementById('land-next')?.addEventListener('click', () => { sfx('tap'); landNext(); });
  document.getElementById('pad-next')?.addEventListener('click', () => { sfx('tap'); plotSheet(wells()); });
  // v23: a ready Rift Tap (its dust bubble shows) collects every tap's dust, which flies up to the dust pill; any other tap opens its sheet
  app.querySelectorAll<HTMLButtonElement>('[data-tap]').forEach(b => b.onclick = () => {
    sfx('tap'); if (!b.querySelector('.has-take')) { tapSheet(b.dataset.tap!); return; }
    const from = [...app.querySelectorAll<HTMLElement>('.plaque.tapq.has-take .take')].map(e => e.getBoundingClientRect());
    const n = collectTaps(); render(); flyDust(from, n);
  });
  document.getElementById('guide')?.addEventListener('click', () => { const st = nextStep(); if (st.tab === 'hold') firstRun(); else if (st.ring === 'tasks') tasksSheet(); else if (st.ring === 'gate' && raidsReady()) gateTap(); else if (st.ring) buildingSheet(st.ring as BId); else if (st.text.startsWith('Collect the')) gateTap(); else { if (st.inv) showInventory(); if (st.tab === 'squad') showSquad(calling65()?.id); go(st.tab as Tab); if (st.inv) render(); } });
  document.getElementById('mute2')?.addEventListener('click', () => { setMuted(!isMuted()); render(); }); bindSoundSet(app, () => { // only the two buttons change: a redraw would take the slider from under the finger
    const b = document.getElementById('mute2'), m = document.getElementById('mute'); if (b) b.innerHTML = `${svg(ICON.sound, 18)}Sound is on`; if (m) { m.innerHTML = svg(ICON.sound, 18); m.setAttribute('aria-label', 'Sound on'); } });
  bindSettings(app, t => toast(t, 'warn'), render); bindLooks();
  document.getElementById('sc-prev')?.addEventListener('click', () => { showIdx--; sfx('tap'); render(); });
  document.getElementById('sc-next')?.addEventListener('click', () => { showIdx++; sfx('tap'); render(); });
  const gname = document.getElementById('gname') as HTMLInputElement | null;
  if (gname) gname.onchange = () => { S.guild = gname.value.trim().slice(0, 24) || undefined; save(); render(); };
  const inst = document.getElementById('install2'); if (inst && installEvt) { inst.hidden = false; inst.onclick = () => document.getElementById('install')!.click(); }
  document.getElementById('install')?.addEventListener('click', () => { installEvt?.prompt(); installEvt = null; render(); });
  if (tab === 'forge') bindForge(app);
  bindRaids(app);
  app.querySelectorAll<HTMLButtonElement>('[data-gear]').forEach(b => b.onclick = () => { const [hid, slot] = b.dataset.gear!.split(':'); gearPicker(hid, slot); });
  app.querySelectorAll<HTMLButtonElement>('[data-h3d]').forEach(b => b.onclick = () => { const h = S.heroes.find(x => x.id === b.dataset.h3d); if (h) heroShowcase(h); });
  document.getElementById('autoeq')?.addEventListener('click', () => autoEquip());
  document.getElementById('mergeall')?.addEventListener('click', async () => { const { mergeAll } = await import('./inventory'); const n = mergeAll(); if (n) { const h = leadHero(); if (h) autoEquip([h]); toast(`${n} ${n === 1 ? 'merge' : 'merges'} done. Best gear equipped.`, 'epic'); } render(); });
  bindV16();
}
// v16 screens hook: wire the Market, Heroes/Inventory and Vault views, the Neighbours button, and refresh an open sheet.
function bindV16() {
  bindMarket(app); bindHeroes(app); bindVault(app); bindRelics(app); if (tab === 'arena') bindArena(app, ARENA); bindPlaces(app); refreshSheet();
  // p10 r11: the Story chapter list jumps to a chapter
  app.querySelectorAll<HTMLButtonElement>('[data-story]').forEach(b => { b.onclick = () => openStory(b.dataset.story!); });
  document.getElementById('q-nb')?.addEventListener('click', () => { sfx('tap'); openGalaxy(); });
}
Object.assign(G, {
  S, save, render, toast, ART, img, svg, ICON, modal, closeModal, bindArt, heroCut, heroPower, top3, onExped, listed, worn,
  offers: hires, heroValue, itemValue, exchLeft, exchBudget, saleDelay, exchQuote, exchSell, uidGen, go: (t: string) => go(t as Tab), heroModel, stage3d, gearPicker, kit: h => kit(h ? S.heroes.find(x => x.id === h.id) : undefined), autoEquip, riftHero: leadHero, gearHero, wearerOf, equip: (h, i) => equip(h as Hero, i as Item), takeOff, growOf, bestFor: (h, s) => bestFor(h as Hero, s), foundArm: i => foundArm(i as Item), lvlCap, lvlCost,
  level, guildName, bl, found, squadPower, buildingSheet, canBuild: (id: BId) => upgradeGate(id).ok, oddsTable, seeded, dayKey,
  season73: at => openSeason(at),
  tryPower: (id: string) => void trialRun(id),
  runHero: (id: string) => { holdState().last = id; save(); holdStart(); },
} satisfies Ctx16);
// v16 economy bridge (econ.ts): energy, Minisol, upgrades, gifts and sent raids read the game through this.
prizeInit({ weapon: (r, cls) => rollArm(r, cls as HeroClass), addItem: i => { S.items.push(i as Item); foundArm(i as Item); }, gearChest: () => { S.chests++; S.gearCh = (S.gearCh ?? 0) + 1; } });
templeInit({ open: k => { void openChest(k); }, keep: () => buildingSheet('keep'), raids: gateTap, gifts: () => giftSheet(), clan: toClan,
  pack: () => { if (S.flags.test55) return; S.flags.test55 = true; addChests(10); S.hchest = (S.hchest ?? 0) + 2; save(); track('tester_pack'); sfx('good'); render(); toast('Ten supply chests and two Hero chests are yours. They need no key.', 'epic'); },
  free: () => { if (S.flags.freeKey) return; S.flags.freeKey = true; S.bkeys = Math.min(2, keysHeld() + 1); save(); sfx('coin'); render(); toast('A key waits in the Temple. It is bound to you.'); } });
purseInit({ temple: () => { lookAt('hero'); go('chests'); }, met: k => k === 'raids' ? bl('gate') > 0 && placeOpen('gate') : k === 'town' ? !S.flags.staged || (S.hold?.runs ?? 0) >= 1 : !S.flags.staged || !!S.flags[`s-${k}`],
  build1: () => { const id = (S.builds?.length ? [] : ['keep', ...(['hall', 'furnace', 'tower', 'gate', 'sluice', ...landIds()] as BId[])] as BId[]).find(x => upgradeGate(x).ok); return id && { id, name: bDef(id).name, level: bl(id) + 1 }; }, train: () => { const h = leadHero(); if (!h || !isOpen('squad') || (h.lvl ?? 1) >= lvlCap()) return undefined; const c = lvlCost(h); return S.gold >= c.gold && (S.dust ?? 0) >= c.dust ? shortName(h.name) : undefined; }, call: () => canOpenKind('hero'),
  go: t => go(t as Tab), open: isOpen, has: t => t in TAB_NAME, run: () => { holdState().mode = 'delve'; go('rift'); }, raids: gateTap, build: id => { go('home'); setTimeout(() => buildingSheet(id), 300); },
  pyre: () => openPyre(), talents: () => upgradesSheet('talents'), steps: () => upgradesSheet('heroes'), gear: () => upgradesSheet('gear'), hot: () => !!hotItem(), temper: () => { const i = hotItem(); if (i) void import('./inventory').then(m => m.openItem(i.id)); }, clan: toClan, energy: () => energySheet(), packs: () => premiumSheet(), gifts: () => giftSheet(), tasks: () => tasksSheet(), wells: () => (S.taps ?? []).length, next: () => (S.builds ?? [])[0]?.id ?? (['keep', 'hall', 'furnace', 'tower', 'gate', 'sluice', ...landIds()] as BId[]).find(id => upgradeGate(id).ok) ?? 'keep' });
setTimeout(sayMoved, 2500);
setCtx({
  S: () => S, save, render, toast, modal, closeModal, img, bindArt, matImg, heroArt: h => heroArt(h as Hero), itemArt: icon => `item-${icon}-sm`,
  bl, level, heroPower: h => heroPower(h as Hero), go: t => go(t as Tab), dayKey, holdState, rollDay, dailyAllDone,
  tasksDone: () => { const d = rollDay(); const l = dayTasks(); return [l.filter(t => (d.done[t.k] ?? 0) >= t.n).length, l.length]; },
  taskGift: taskRest, didTask: doTask, keepWants: () => { const l = bl('keep') + 1, o = l <= B_MAX ? bOre(l, 'keep') : null, el = bDef('keep').el; return o && oreHave(el, o[0]) < o[1] ? el : ''; },
  claimTasks, tasksSheet, addMat, oreHave, takeOre, oreRarity, gainXp, squadPower,
  busy: id => onExped(id) || listed(id),
});
raidInit({ buzz, gainXp, building, stageOf, addChests, lead: leadHero });

const fx = import('./fx');
openRecord(); openCloud(); setTimeout(() => { if (codeDue() && S.flags.codeDay !== dayKey()) { S.flags.codeDay = dayKey(); toast('Write down the code of your base in case the phone is lost.', 'ok', { act: { label: 'Show the code', run: () => void codeSheet() } }); } }, 9000); postsInit({ settle: id => { if (id === 'sluice') takeSluice(true); } });
/** v53: hired blades whose day is over go home, once they are back from wherever they are. */
const homeTime = () => holdRunning ? [] : dayOver(onExped);
watchLine(render); homeTime(); cutRun(); render(); intro();
watchBack({ busy: () => tab !== 'home' || screenBusy() || placePending, take: collectAll, art: () => roomSrc('heroes', true), lead: () => { const h = leadHero(); return h ? img(heroCut(h, false), '', '') : ''; },
  got: () => { const c = collectables(), out: Got[] = [], ms = c.ms.map(id => { const [d, at] = id.split(':').map(Number); return MS(d).find(x => x.at === at); }), sum = (k: 'gold' | 'dust' | 'oreN' | 'glass') => ms.reduce((a, m) => a + (m?.[k] ?? 0), 0), add = (id: string, pic: string, n: number, name: string) => { if (n > 0) out.push({ id, pic, n, name }); };
    add('gold', '<i class="coin big"></i>', c.ph.gold + (c.sluice.ore ? c.sluice.gold : 0) + sum('gold'), 'gold'); add('dust', '<i class="dust big"></i>', c.ph.dust + (c.taps || 0) + sum('dust'), 'dust'); add('ore', matImg('iron'), c.sluice.ore + sum('oreN'), 'ore'); add('glass', glassIcon(34), sum('glass'), 'Minisol');
    for (const b of c.builds) out.push({ id: `b-${b.id}`, pic: `<img class="mimg" src="/img/v45/thumb-${b.id}.webp?v=2" alt="">`, n: 0, name: `${bDef(b.id).name} is ready` });
    if (c.qr) out.push({ id: 'raids', pic: '<img class="mimg" src="/img/v45/thumb-gate.webp?v=2" alt="">', n: 0, name: c.qr === 1 ? 'A raid is home' : `${c.qr} raids are home` });
    if (out.length && energy() >= energyCap()) out.push({ id: 'energy', pic: boltIcon(34), n: 0, name: `Energy ${energy()}/${energyCap()}` });
    return out; } });
 offerFirstAge(screenBusy);
window.setInterval(() => { const l = homeTime(); if (l.length) { toast(`${l.map(h => h.name.split(',')[0]).join(' and ')} went home: the day is over.`); if (!document.querySelector('.modal, .title, .story-play, .fg-duel')) render(); } }, 5000);
// v61: the link of a friend's clan, and how the shared clan stands (its work helps every run)
if (readInvite()) setTimeout(() => { if (inShared()) { toClan(); toast('You are in another clan already. Leave it first to join your friend.', 'warn'); } else if (isOpen('arena')) { toClan(); setTimeout(calledDoor, 600); } else toast('Your friend’s invitation is kept. The arena opens after three runs.', 'ok'); }, 1200);
if (inShared()) setTimeout(() => void askClan(), 2500);
window.setInterval(tick, 250);
window.setInterval(() => { if ((S.listings ?? []).length && settleSales() && !document.querySelector('.modal, .title, .story-play, .fg-duel')) render(); }, 2000);
initAnswers();
// v92: the finger's stops, in the order of a new player's first evening (hand91.ts)
points({ id: 'start', sel: '#rs-start' }, { id: 'chest', sel: '#open' }, { id: 'smelt', sel: '#smelt' }, { id: 'hit', sel: '#hit', max: 1 }, { id: 'level', sel: '[data-lv69].primary' }, { id: 'fight', sel: '#ar-go' }, { id: 'power', sel: '.b5-team .ready', in: '.b5' }, { id: 'raid', sel: '.r57-go .btn.primary' });
startHands(holdState().runs === 0 && !S.flags.howto);
fx.then(m => m.initSky()).catch(() => { /* WebGL unavailable */ });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// One event per visit, so D1/D7 retention counts players who only look at Home.
S.flags.firstDay ??= dayKey();
track('app_opened', { streak: rollDay().streak, days_since_first: Math.round((Date.parse(dayKey()) - Date.parse(String(S.flags.firstDay))) / 864e5), level: level() });
// Life tick: every few seconds one object in the Riftside does one small thing, so the town feels alive without everything moving at once.
(function lifeTick() {
  setTimeout(lifeTick, 4000 + Math.random() * 4000);
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.modal, .scene.dim, .holdrun')) return;
  const all = [...document.querySelectorAll<HTMLElement>('.riftside .qb, .riftside .bld:has(.pennant)')];
  const el = all[Math.floor(Math.random() * all.length)]; if (!el) return;
  el.classList.add('tick'); setTimeout(() => el.classList.remove('tick'), 1600);
})();

// The town breathes: motes rise from the rift, lanterns flicker, the Furnace smokes, fireflies drift, and the scene tilts a little with the pointer.
// eslint-disable-next-line no-var
var AMB = {
  w: { rift: [82, 19], lanterns: [[45, 30], [54, 30], [38, 40], [62, 40], [45, 56], [55, 56]] },
  t: { rift: [50, 17], lanterns: [[45, 40], [55, 40], [33, 46], [67, 46], [33, 51], [67, 51], [45, 56], [55, 56]] },
};
// eslint-disable-next-line no-var
var ambStop: (() => void) | null = null;
// eslint-disable-next-line no-var
var AMB_MOTES: { x: number; y: number; vy: number; vx: number; life: number; t: number; k: 'mote' | 'smoke' | 'fly' }[] | undefined;
function startAmbient() {
  ambStop?.(); ambStop = null;
  if (!AMB) { setTimeout(startAmbient, 0); return; }
  const scene = document.querySelector<HTMLElement>('.riftside .scene'); if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'amb'; cv.setAttribute('aria-hidden', 'true'); scene.appendChild(cv);
  const ctx = cv.getContext('2d')!; let raf = 0, alive = true;
  const mq = matchMedia('(orientation: landscape) and (min-width: 760px)'), wide = () => mq.matches;
  // Motes live across re-renders so the town doesn't visibly restart its smoke when the hub refreshes.
  const motes = (AMB_MOTES ??= []);
  let last = performance.now(), acc = 0;
  const frame = (now: number) => {
    if (!alive || !cv.isConnected) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden || document.querySelector('.modal, .holdrun')) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const r = cv.getBoundingClientRect(), dpr = crisp(3);
    if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    const W = cv.width, H = cv.height, L = wide() ? AMB.w : AMB.t, f = PLOTS.furnace[wide() ? 'w' : 't'];
    acc += dt;
    while (acc > 0.12) {
      acc -= 0.12;
      if (motes.length < 70) motes.push({ k: 'mote', x: (L.rift[0] + (Math.random() - 0.5) * 6) / 100 * W, y: L.rift[1] / 100 * H, vx: (Math.random() - 0.5) * 6, vy: -(14 + Math.random() * 18), life: 2.5 + Math.random() * 2, t: 0 });
      if (bl('furnace') && Math.random() < 0.45) motes.push({ k: 'smoke', x: (f[0] - 2) / 100 * W, y: (f[1] - 13) / 100 * H, vx: 4 + Math.random() * 4, vy: -(10 + Math.random() * 6), life: 3.2, t: 0 });
      if (Math.random() < 0.08) motes.push({ k: 'fly', x: Math.random() * W, y: (0.3 + Math.random() * 0.6) * H, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 8, life: 4 + Math.random() * 3, t: 0 });
    }
    ctx.clearRect(0, 0, W, H);
    const k = W / 1000;
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly] of L.lanterns) {
      const fl = 0.55 + 0.25 * Math.sin(now / 120 + lx) + 0.1 * Math.sin(now / 47 + ly);
      const g = ctx.createRadialGradient(lx / 100 * W, ly / 100 * H, 0, lx / 100 * W, ly / 100 * H, 34 * k + 10); g.addColorStop(0, `rgba(255,190,90,${0.45 * fl})`); g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g; ctx.fillRect(lx / 100 * W - 60 * k - 10, ly / 100 * H - 60 * k - 10, 120 * k + 20, 120 * k + 20);
    }
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.t += dt; m.x += m.vx * dt * k * 2; m.y += m.vy * dt * k * 2;
      if (m.k === 'fly') { m.vx += (Math.random() - 0.5) * 20 * dt; m.vy += (Math.random() - 0.5) * 20 * dt; }
      const a = Math.min(1, m.t * 2) * Math.max(0, 1 - m.t / m.life);
      if (m.k === 'smoke') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(70,60,80,${0.28 * a})`; ctx.beginPath(); ctx.arc(m.x, m.y, (5 + m.t * 7) * k + 2, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
      else { ctx.fillStyle = m.k === 'mote' ? `rgba(110,255,232,${0.85 * a})` : `rgba(255,230,140,${0.8 * a * (0.5 + 0.5 * Math.sin(m.t * 6))})`; ctx.beginPath(); ctx.arc(m.x, m.y, (m.k === 'mote' ? 2.2 : 1.8) * k + 0.8, 0, 7); ctx.fill(); }
      if (m.t >= m.life) motes.splice(i, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  raf = requestAnimationFrame(frame);
  // a slight tilt with the pointer gives the painted town some depth
  const rs = document.querySelector<HTMLElement>('.riftside')!;
  const onMove = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = rs.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; scene.style.setProperty('--tx', String(x)); scene.style.setProperty('--ty', String(y)); };
  rs.addEventListener('pointermove', onMove);
  ambStop = () => { alive = false; cancelAnimationFrame(raf); rs.removeEventListener('pointermove', onMove); };
}
