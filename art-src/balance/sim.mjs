// A guild's first 60 days on paper: node art-src/balance/sim.mjs [old|v49|v52|v53] [flow]. Numbers are copied from src (data.ts, skills.ts, main.ts holdResult,
// raids.ts, gifts.ts); change them in both places. It answers one question: when does each player reach the next Keep level, rarity and floor,
// and what were they waiting for. A run's depth comes from power against the floor's NEED, so it shows pace, not skill.
const OLD = process.argv[2] === 'old';
// v55 (econ55.ts, exchange55.ts): six runs a day pay in full, six more half, the rest a tenth; six raids in full, the later ones a quarter; dust grows slower
// with depth; talents cost 40 n^2 dust; ore feeds the works and the ember; gold turns into a little Minisol. `v53` runs the rules of before.
// Not in here: how long buildings take, the talents that raise gold and dust, what Minisol is spent on, and the new hero and item steps past the first ones.
// `flow` prints what comes in, goes out and lies in the purse on days 1, 7, 30 and 60 (a week's mean around the last three).
const NEW = !['old', 'v49', 'v52', 'v53'].includes(process.argv[2]), RF = i => NEW ? (i < 6 ? 1 : i < 12 ? .5 : .1) : 1;
// v50: thirty worlds in six star systems (worlds.ts); a system past the first opens at a Keep level. `v49` runs the ten floors of before.
const V49 = OLD || process.argv[2] === 'v49', NEED = [10, 20, 35, 52, 75, 100, 130, 165, 205, 250, ...(V49 ? [] : [275, 300, 326, 353, 382, 410, 438, 466, 494, 524, 552, 580, 608, 636, 668, 700, 732, 764, 796, 840])];
const LAST = NEED.length, GATE = V49 ? {} : { 6: 3, 11: 5, 16: 7, 21: 8, 26: 9 }, payMul = d => 1 + .25 * (Math.min(d, 10) - 1) + .08 * Math.max(0, d - 10);
// v51: the daily gold a guild can earn at the full rate grows past floor 10, tasks pay by guild level, a full Keep feeds its ember
const CAP = d => V49 ? 2500 : 2500 + 250 * Math.max(0, d - 10);
// v53: three answer a chest and calls get dearer, a hero rises by its own halls and days, keepers lift buildings, spare heroes burn for flames.
// `v52` runs the rules of before. Three habits: keeps every hero, burns the spare ones (not the three strongest, not keepers, not Mythic and up), burns all but the leader and keepers.
const V53 = !V49 && process.argv[2] !== 'v52', HABITS = V53 ? ['keeps all', 'burns spares', 'burns all'] : ['keeps all'];
const V57 = NEW && process.argv[2] !== 'v55', SEATS = [1, 3, 5, 7, 10]; // v57: one hero a chest, five seats opened by the Keep, 10 keys each, then 30
const price = n => V57 ? (n < 5 ? 10 : 30) : n < 3 ? 5 : n < 6 ? 10 : n < 9 ? 15 : 20, ROAD = [[60, 2], [500, 8], [1500, 18], [3500, 36]], FIRE = [1, 3, 9, 27, 81], FLAME_AT = [2, 6, 15, 35, 80], FLAME_POW = [8, 12, 20, 30, 50];
// Keys from what the runs do not show: duels a day, the week's Endless ladder, the Muster, ranks in the duels.
const EXTRA = { 5: { duel: .3, wave: 1, muster: 3 }, 12: { duel: .7, wave: 3, muster: 5 }, 24: { duel: 1, wave: 6, muster: 5 } };
const TIER_POW = [0, 6, 14, 26, 42], GROW = [2, 3, 4, 6, 8], POOL = [.6, .25, .12, .027, .003];
const RAISE = OLD ? [[150, 15], [500, 50], [1600, 150], [5000, 400]] : [[150, 30], [500, 120], [1500, 400], [4000, 1200]], lvDust = n => OLD ? 5 * n : 5 * n + Math.round(1.5 * Math.max(0, n - 10) ** 2);
const REFINE = OLD ? 0 : 4, B = ['keep', 'hall', 'furnace', 'gate', 'tower', 'sluice', 'armory', 'shrine', 'workshop', 'beacon'], EL = { keep: 0, furnace: 0, armory: 0, hall: 1, shrine: 1, tower: 2, gate: 3, workshop: 3, sluice: 4, beacon: 4 };
const OPEN = { keep: 1, hall: 2, furnace: 1, gate: 1, tower: 2, sluice: 4, armory: 3, shrine: 3, workshop: 5, beacon: 5 };
const bOre = l => l <= 1 ? null : l <= 3 ? [0, 3] : l <= 6 ? [1, 2] : l <= 9 ? [2, 2] : [3, 1];
function guild(runs, visits, seed, habit = 0) {
  let s = seed; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
  const g = { gold: 250, dust: 40, keys: 0, lvl: 1, xp: 0, bld: { keep: 1 }, mats: Array.from({ length: 8 }, () => [0, 0, 0, 0]), depth: 1, ms: new Set(), heroes: [{ r: 0, base: 11, l: 1 }, { r: 0, base: 11, l: 1 }], gear: 0, plus: 0, rel: 0, calls: 0, burnt: 0, post: {}, ex: EXTRA[runs] ?? EXTRA[12] }, log = {}, wait = {};
  const F={in:{},out:{}}, day_={d:1}; for(const k of ['gold','dust','keys']){let v=g[k]; Object.defineProperty(g,k,{get:()=>v,set:n=>{const x=n-v; const b=x>0?F.in:F.out; ((b[k]??=[])[day_.d]=(b[k][day_.d]??0)+Math.abs(x)); v=n;},enumerable:true});}
  const oreAll=()=>g.mats.reduce((a,m)=>a+m[0]+m[1]+m[2]+m[3],0), O=[]; const mark = (k, d) => { log[k] ??= d; }, flames = h => Math.min(h.r + 1, FLAME_AT.filter(n => (h.fire ?? 0) >= n).length), pow = h => h.base + TIER_POW[h.r] + GROW[h.r] * (h.l - 1) + (V53 ? FLAME_POW.slice(0, flames(h)).reduce((a, b) => a + b, 0) : 0), best = () => g.heroes.reduce((a, b) => pow(b) > pow(a) ? b : a), P = () => pow(best()) + g.gear + g.plus + g.rel;
  const ore = b => { const x = rnd(); g.mats[pick(8)][x < .74 - b * 4 ? 0 : x < .96 - b ? 1 : x < .997 - b / 10 ? 2 : 3]++; };
  const have = (el, r) => { let n = g.mats[el][r]; if (REFINE && r) n += Math.floor(have(el, r - 1) / REFINE); return n; };
  const take = (el, r, n) => { const d = Math.min(n, g.mats[el][r]); g.mats[el][r] -= d; n -= d; if (n) take(el, r - 1, n * REFINE); };
  const bl = b => g.bld[b] ?? 0, wk = (b, day) => { const l = bl(b), p = g.post[b]; return l && p ? l + 1 + (day - p >= 7) + (day - p >= 30) : l; }, xp = n => { g.xp += n; };
  const spend = day => {
    for (let again = 1; again;) { again = 0;
      for (const b of B) { const n = bl(b) + 1; if (n > 10 || bl('keep') < OPEN[b] || (b !== 'keep' && n > bl('keep'))) continue; const gold = (b === 'keep' ? 100 : 40) * n * n, dust = (b === 'keep' ? 20 : 10) * n, o = bOre(n), okOre = !o || have(EL[b], o[0]) >= o[1];
        if (b === 'keep') wait[okOre ? g.gold < gold ? 'gold' : g.dust < dust ? 'dust' : '-' : 'ore'] = (wait[okOre ? g.gold < gold ? 'gold' : g.dust < dust ? 'dust' : '-' : 'ore'] ?? 0) + 1;
        if (okOre && g.gold >= gold && g.dust >= dust) { g.gold -= gold; g.dust -= dust; if (o) take(EL[b], ...o); g.bld[b] = n; again = 1; if (b === 'keep') mark('keep' + n, day); } }
      const h = best(), n = h.l + 1; if (n <= 3 + 3 * bl('hall') && g.gold >= 20 * n && g.dust >= lvDust(n)) { g.gold -= 20 * n; g.dust -= lvDust(n); h.l = n; again = 1; }
      if (V53) { if (h.r < 4 && (h.halls ?? 0) >= ROAD[h.r][0] && (h.days ?? 0) >= ROAD[h.r][1] && g.gold >= RAISE[h.r][0] && g.dust >= RAISE[h.r][1]) { g.gold -= RAISE[h.r][0]; g.dust -= RAISE[h.r][1]; h.r++; h.base += 6; again = 1; mark('tier' + h.r, day); } continue; }
      if (h.r < 4 && g.gold >= RAISE[h.r][0] && g.dust >= RAISE[h.r][1]) { const m = g.heroes.filter(x => x !== h && x.r === h.r).slice(0, 2), spare = g.heroes.length - 2; if (m.length === 2 && spare >= 2) { g.gold -= RAISE[h.r][0]; g.dust -= RAISE[h.r][1]; g.heroes = g.heroes.filter(x => !m.includes(x)); h.r++; h.base += 6; again = 1; mark('tier' + h.r, day); } }
      // two spare heroes of one rarity make the next one, so fodder climbs too
      if (!again && h.r < 4) for (let r = h.r - 1; r >= 0; r--) { const m = g.heroes.filter(x => x !== h && x.r === r); if (m.length >= 3 && g.gold >= RAISE[r][0] * 2 && g.dust >= RAISE[r][1] * 2) { g.gold -= RAISE[r][0]; g.dust -= RAISE[r][1]; g.heroes = g.heroes.filter(x => x !== m[1] && x !== m[2]); m[0].r++; m[0].base += 6; again = 1; break; } } }
    const T=g.T??=Array(NEW?9:6).fill(0), ST=g.ST??=Array(5).fill(0); const spare=bl('keep')<10?.2:.8;
    for(let go=1;go;){go=0; const a=T.indexOf(Math.min(...T)), n=T[a]+1, cd=NEW?40*n*n:10*n; if(n<=10&&n<=g.lvl&&g.gold*spare>=100*n*n&&g.dust*.6>=cd){g.gold-=100*n*n;g.dust-=cd;T[a]++;go=1;}
      const b=ST.indexOf(Math.min(...ST)), k=ST[b]+1; if(k<=10&&k<=2+bl('hall')&&g.gold*spare>=30*k*k&&g.dust>=5*k){g.gold-=30*k*k;g.dust-=5*k;ST[b]++;g.plus+=1.4;go=1;}}
    const ov=()=>g.mats.reduce((a,m)=>a+m[0]+4*m[1]+16*m[2]+64*m[3],0), burnOre=v=>{for(let r=0;r<3&&v>0;r++)for(const m of g.mats){while(m[r]>6&&v>0){m[r]--;v-=4**r;}}return v<=0;};
    if(NEW&&bl('keep')>=2){ /* stoke the builders' fire: 20 ore value, five times a day */ if(g.stD!==day){g.stD=day;g.st=0;} while(g.st<5&&ov()>300&&burnOre(40))g.st++; }
    if(NEW){ const res=bl('keep')<10?.25:.4; if(g.exD!==day){g.exD=day;g.ex2=0;} while(g.ex2<20&&bl('keep')>=4){const c=(g.ex2<10?200:400); if(g.gold*res<c*10)break; g.gold-=c;g.ex2++;g.mini=(g.mini??0)+1;g.xg=(g.xg??0)+c;} }
    if (NEW) while (bl('keep') === 10) { const n = g.ember ?? 0, c = 5000 * 1.1 ** n; if (g.gold < c + 1500 || g.dust < c / 6 || ov() < 150+30*n) break; g.gold -= c; g.dust -= c / 6; burnOre(100+30*n); g.ember = n + 1; g.plus += 1; }
    else while (bl('keep') === 10) { const n = g.ember ?? 0, c = 5000 * 1.1 ** n; if (g.gold < c + 6000 || g.dust < c / 10 + 2000) break; g.gold -= c; g.dust -= c / 10; g.ember = n + 1; g.plus += 1; }
    const q = g.dust - 60, p = 6 + 6 * (g.pn = (g.pn ?? 0) + 1); if (q > p && g.pn <= 30) { g.dust -= p; g.plus += g.gear * .027; } else g.pn--; };
  const call = day => { let x = rnd(), r = 0; while (x > POOL[r] && r < 4) x -= POOL[r++]; g.heroes.push({ r, base: 14 + r * 6, l: 1, own: 1 }); mark('own' + r, day); };
  // Seven posts, each of its own trade: a new hero fits an empty one by chance. Then what is left over burns, by habit.
  const settle = day => { const top = [...g.heroes].sort((a, b) => pow(b) - pow(a)); for (const h of top.slice(2)) if (!h.post) for (const b of ['furnace', 'gate', 'sluice', 'beacon', 'shrine', 'armory', 'tower']) if (bl(b) && !g.post[b] && !h['no' + b]) { if (rnd() < 1 / 7) { g.post[b] = day; h.post = b; break; } h['no' + b] = 1; }
    const lead = top[0], out = !habit ? [] : g.heroes.filter(h => h.own && h !== lead && !h.post && (habit === 2 || (top.indexOf(h) > 2 && h.r < 3))); for (const h of out) { lead.fire = (lead.fire ?? 0) + FIRE[h.r] * (rnd() < .05 ? 2 : 1) * (1 + .03 * (NEW ? g.T?.[8] ?? 0 : 0)) + (h.fire ?? 0); g.burnt++; } if (out.length) g.heroes = g.heroes.filter(h => !out.includes(h)); };
  mark('tier' + best().r, 0); const at = {};
  for (let day = 1; day <= 60; day++) { if(day>1)(F.pile??=[])[day-1]=[g.gold,g.dust,g.keys,oreAll()]; day_.d=day; let gold = 0, rooms = 0; if (V53) best().days = (best().days ?? 0) + 1;
    const visit = Math.max(1, Math.round(runs / visits));
    for (let i = 0; i < runs; i++) { const d = g.depth, k = P() / NEED[d - 1], reach = Math.max(2, Math.min(20, Math.round(20 * Math.min(1.15, k) ** 1.3 * (.62 + .5 * rnd())))), m = payMul(d); rooms += reach; if (V53) { const b = best(); b.halls = (b.halls ?? 0) + reach; if (day === 1 && !i) call(1); }
      let gg = 0; for (let r = 1; r <= reach; r++) gg += (2 + Math.min(r, 10) + (r > 10)) * m * (1 + .04 * wk('beacon', day)) * .6 + 5 * .2 * (1 + r / 10) * m; if(NEW){g.gold+=gg*RF(i);g.dust+=(reach*2.7)*(1+(m-1)*.4)*RF(i);for(let j=0;j<(1+reach/5)*RF(i);j++)ore(.0025*(d-1));}else{const full = Math.max(0, Math.min(gg, CAP(d) - gold)); gold += gg; g.gold += full + (gg - full) * .25; g.dust += (reach * 2.5 + reach * .2) * m; for (let j = 0; j < 1 + reach / 5; j++) ore(.0025 * (d - 1));} xp(10 + 4 * reach);
      for (const [a, go, du, oo] of [[5, 60 + 20 * d, 10 + 3 * d, 0], [10, 0, 30 + 8 * d, 1], [15, 160 + 50 * d, 40 + 10 * d, 0], [20, 300 + 100 * d, 60 + 15 * d, 2]]) if (reach >= a && !g.ms.has(d + ':' + a)) { g.ms.add(d + ':' + a); g.gold += go; g.dust += du; g.mats[(d - 1) % 8][1] += oo; }
      if (rnd() < .5) g.rel += .6; if (reach >= 16) { g.c16 = (g.c16 ?? 0) + 1; } if ((reach >= 20 || g.c16 >= 3) && d < LAST && bl('keep') >= (GATE[d + 1] ?? 0)) { g.depth++; g.c16 = 0; g.gear += 1.5; mark('floor' + g.depth, day); if (d === 3 && !V53) g.keys += 5; }
      if ((i + 1) % visit === 0) { const n = bl('gate') ? Math.min(4, 1 + Math.floor(bl('gate') / 3)) : 0; for (let q = 0; q < n; q++) { const p = P() * 2, w = NEW && (g.rd=(g.rdD===day?g.rd:0)+1, g.rdD=day, g.rd)>6 ? .25 : 1; for (let j = 0; j < Math.min(10, 2 + p / 30)*w; j++) ore(p > 160 ? .06 : p > 80 ? .03 : 0); g.gold += w*(35 + Math.min(p / 2, 100 + p / 6)); g.dust += w*(5 + p / 15); xp(40); } const l = wk('sluice', day); g.gold += 25 * l; for (let j = 0; j < 5 * (l ? 1 + (l > 3) + (l > 6) : 0); j++) g.mats[pick(8)][rnd() < .05 + .02 * l ? 1 : 0]++; }
      spend(day); }
    if (rooms >= 30) g.keys++, g.gold += OLD || V49 ? 60 : 60 + 20 * g.lvl, g.dust += OLD || V49 ? 0 : 10 + 2 * g.lvl; g.gold += 80 + 40 * visits / 2; g.dust += 20 + 15; g.keys += 1 / 7 + (best().r >= 2 ? 1 : 0);
    while (g.xp >= 100 * g.lvl) { g.xp -= 100 * g.lvl; g.lvl++; g.keys++; } if (V53) { g.keys += g.ex.duel + (g.depth >= 3 ? g.ex.muster / 7 : 0) + (day > 14 ? g.ex.wave / 7 : 0); if (runs > 5) for (const [a, k] of [[10, 2], [25, 5], [45, 5]]) if (day === a) g.keys += k; if (day === 21 && runs > 5) call(day); if (day === 40 && runs > 12) call(day);
      const ask = () => NEW ? Math.max(4, Math.ceil(price(g.calls) * (1 - .02 * (g.T?.[7] ?? 0)))) : price(g.calls); const seat = () => !V57 || g.heroes.filter(h => h.own).length < SEATS.filter(l => bl('keep') >= l).length; while (g.keys >= ask() && seat()) { g.keys -= ask(); g.calls++; call(day); } settle(day); if (g.gold > 6000) g.gold -= 60 + 8 * best().l; /* one blade for hire a day once there is gold to spare */ }
    while (!V53 && g.keys >= 5) { g.keys -= 5; let x = rnd(), r = 0; while (x > POOL[r] && r < 4) x -= POOL[r++]; g.heroes.push({ r, base: 14 + r * 6, l: 1 }); mark('own' + r, day); }
    g.gear = Math.max(g.gear, 6 + 4 * Math.min(8, V53 ? wk('furnace', day) : bl('furnace')) + Math.min(day, 30) * .3); spend(day); if (day % 10 === 0 || day === 3) at[day] = [Math.round(P()), g.depth]; }
  const own = g.heroes.filter(h => h.own).length + g.burnt;
  (F.pile??=[])[60]=[g.gold,g.dust,g.keys,oreAll()]; return { F, mini:g.mini??0, em:g.ember??0, T:g.T, at, log, wait, own, size: g.heroes.length, burnt: g.burnt, lit: flames(best()), posts: Object.keys(g.post).length, gold: g.gold, next: 5000 * 1.1 ** (g.ember ?? 0), end: `floor ${g.depth} keep ${bl('keep')} lvl ${best().l} tier ${best().r} power ${Math.round(P())} gold ${Math.round(g.gold)} dust ${Math.round(g.dust)} heroes ${g.heroes.length}` };
}
if (process.argv.includes('flow')) flow(); else pace();
function pace() {
const mid = (all, k) => all.map(a => a[k]).sort((a, b) => a - b)[30];
for (const [name, r, v] of [['casual', 5, 2], ['regular', 12, 4], ['keen', 24, 8]]) for (const [hb, habit] of HABITS.entries()) { const all = Array.from({ length: 60 }, (_, i) => guild(r, v, 101 + i * 977, hb)), med = k => { const x = all.map(a => a.log[k] ?? 99).sort((a, b) => a - b)[30]; return x === 99 ? '-' : x; };
  const w = {}; for (const a of all) for (const k in a.wait) w[k] = (w[k] ?? 0) + a.wait[k]; const t = Object.values(w).reduce((a, b) => a + b);
  console.log(`${name}, ${habit}, ${r} runs a day (median day of 60 guilds)\n  keep  ${[3, 4, 5, 6, 7, 8, 9, 10].map(k => `${k}:${med('keep' + k)}`).join('  ')}\n  floor ${(V49 ? [2, 3, 4, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 8, 10, 11, 13, 16, 18, 21, 23, 26, 28, 30]).map(k => `${k}:${med('floor' + k)}`).join('  ')}\n  best hero ${['Uncommon', 'Rare', 'Mythic', 'Legendary'].map((n, i) => `${n}:${med('tier' + (i + 1))}`).join('  ')}\n  the Keep waits for ${Object.entries(w).filter(x => x[0] !== '-').map(([k, n]) => `${k} ${Math.round(n / t * 100)}%`).join(', ')}\n  power and floor by day ${[3, 10, 20, 30, 40, 50, 60].map(k => { const md = i => all.map(a => a.at[k][i]).sort((a, b) => a - b)[30]; return `${k}: ${md(0)}/${md(1)}`; }).join('  ')}${V53 ? `\n  heroes drawn ${mid(all, 'own')}, in the guild ${mid(all, 'size')}, burnt ${mid(all, 'burnt')}, flames on the leader ${mid(all, 'lit')}, posts kept ${mid(all, 'posts')}, gold in hand ${Math.round(mid(all, 'gold'))} while the next ember costs ${Math.round(mid(all, 'next'))}, ten thousand heroes last ${Math.round(1e4 / mid(all, 'own'))} such guilds` : ''}\n  e.g. ${all[0].end}`); }
}
function flow() {
const md=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)], R=Math.round;
for (const [name,r,v] of [['casual',5,2],['daily',12,4],['keen',24,8]]) { const all=Array.from({length:60},(_,i)=>guild(r,v,101+i*977,1));
 const L=k=>md(all.map(a=>a.log[k]??99)); console.log(`${name} ${r} runs | keep5 d${L('keep5')} keep10 d${L('keep10')} floor10 d${L('floor10')} floor20 d${L('floor21')} floor30 d${L('floor30')} Rare d${L('tier2')} Legendary d${L('tier4')} drawn ${md(all.map(a=>a.own))} embers ${md(all.map(a=>a.em))} exchanged ${md(all.map(a=>a.mini))} talents ${md(all.map(a=>a.T.reduce((x,y)=>x+y,0)))}`); const win=[[1,1],[5,9],[26,34],[52,60]];
 for(const [a,b] of win){ const av=(o,k,x)=>{let t=0;for(let d=a;d<=b;d++)t+=x.F[o][k]?.[d]??0;return t/(b-a+1)};
  const m=(o,k)=>md(all.map(x=>av(o,k,x))); const p=j=>md(all.map(x=>x.F.pile[b][j]));
  console.log(` day ${a}-${b}: gold +${R(m('in','gold'))} -${R(m('out','gold'))} hold ${R(p(0))} | dust +${R(m('in','dust'))} -${R(m('out','dust'))} hold ${R(p(1))} | keys +${m('in','keys').toFixed(1)} -${m('out','keys').toFixed(1)} hold ${p(2).toFixed(1)} | ore hold ${R(p(3))}`);} }
}
