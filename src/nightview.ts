// v53: "The night the capital fell" on the Story page: the city from its gate down to the heart, ten floors in one shaft, ten
// lamps on each. A lamp burns when a hero of that moment stands in the guild; when that hero is burned, the lamp turns to ash
// but its line can still be read. No reward hangs on any of it: the text is the thing.
import { BEATS, NIGHT, PER_FLOOR, PER_MOMENT, timeAt } from '../shared/night.mjs';
import { G, type CHero } from './ctx';
import { closeBtn, esc, sheet } from './grid';
import { HEROES, shortName } from './data';
import { faceImg } from './avatars';
import { personOf } from './people';
import { sfx } from './sound';
import { track } from './analytics';
import { S } from './state';
import { BACK_ROOMS, foundBack, witnesses, worldNight, type Witness } from './night';

const num = (n: number) => n.toLocaleString('en');
const WORDS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const nameOf = (hid: string) => shortName(HEROES.find(h => h.id === hid)?.name ?? 'Someone');
const lamp = (w?: Witness[]) => !w ? 'off' : w.some(x => x.hero) ? 'on' : 'ash';
const banner = (f: number) => `/img/v53/night-${f}.webp?v=1`;

/** One sentence on the ten thousand: the world's if the record can be read, else only what this guild knows of itself. */
export function countLine() {
  const w = worldNight(), mine = (S.quiet ?? []).length;
  return w ? `<b>${num(w.left)} of ${num(BEATS)} still beat.</b> ${w.line}` : mine ? `Your guild has let ${mine === 1 ? 'one beat' : `${num(mine)} beats`} go quiet. The count of the whole world can not be read right now.` : '';
}
export function nightSection() {
  const W = witnesses(), known = W.size, went = [...W.values()].flat().filter(w => w.hero && S.back?.includes(w.beat)).length, any = S.heroes.some(h => h.born);
  return `<section class="nt53" aria-labelledby="nt53-h"><h2 id="nt53-h">The night the capital fell</h2>
    <p>It took one night. The Rift's heart beat ten thousand times, and every beat kept one person as they were at that moment. A hero with a number is one of those beats. Each has lived a life of their own since, with the beat asleep in them, until a Hero chest calls.</p>
    ${countLine() ? `<p class="nt-count">${countLine()}</p>` : ''}
    <p class="nt-mine">${known ? `Your guild remembers ${known} of a hundred moments.${went ? ` ${went === 1 ? 'One of your heroes has' : `${num(went)} of your heroes have`} gone back to the place.` : ''}` : any ? '' : 'Your heroes are Founders: they live now and have no number. The ones who answer a Hero chest remember the night.'}</p>
    <ol class="nt-shaft">${NIGHT.map((f, i) => { const on = f.lines.map((_, p) => lamp(W.get((i + 1) * 10 + p))), k = on.filter(x => x !== 'off').length;
      return `<li><button type="button" data-night="${i + 1}" class="${k ? 'lit' : ''}" style="--k:${k}" aria-label="${f.name}, from ${timeAt(i * PER_FLOOR + 1)}. ${k} of ten moments remembered"><img src="${banner(i + 1)}" alt="" width="900" height="300" loading="lazy" decoding="async"><span class="nt-n"><b>${f.name}</b><small>${timeAt(i * PER_FLOOR + 1)}</small></span><span class="nt-lamps" aria-hidden="true">${on.map(x => `<i class="${x}"></i>`).join('')}</span></button></li>`; }).join('')}</ol>
    ${known ? '' : '<button type="button" class="btn nt-go" data-tab="chests">Go to the Temple</button>'}</section>`;
}
/** Opens one floor of the night: its ten moments in order, and who in the guild remembers them. */
export function openNight(at: number) {
  let f = at; track('night_opened', { floor: f });
  const who = (w: Witness) => {
    if (!w.hero) { const [, hid, by] = w.quiet!; return `<p class="nf-ash"><img src="/img/v52/ash.webp?v=1" alt="" width="44" height="16">${esc(nameOf(hid))} remembered this.${by ? ` ${esc(nameOf(by))} carries it now.` : ''}</p>`; }
    const h = w.hero, p = personOf(h.born!.t, h.born!.n), same = p.hid === h.hid && !!p.byname;
    return `<button type="button" class="nf-who" data-open="${h.id}"><i>${faceImg(h as CHero)}</i><span><b>${esc(same ? `${p.name} ${p.byname}` : shortName(h.name))}</b><small>Beat ${num(w.beat)}</small></span></button>${foundBack(w.beat, esc(p.name)) ? `<p class="nf-back">${foundBack(w.beat, esc(p.name))}</p>` : ''}`;
  };
  const s = sheet('night', () => {
    const W = witnesses(), F = NIGHT[f - 1], got = F.lines.map((_, p) => W.get(f * 10 + p)), k = got.filter(Boolean).length, rows: string[] = [];
    const w0 = got.flatMap(x => x ?? []).find(w => w.hero && !S.back?.includes(w.beat)), ask = w0 ? shortName(w0.hero!.name) : '';
    for (let p = 0; p < 10; p++) {
      const t = (q: number) => timeAt((f - 1) * PER_FLOOR + q * PER_MOMENT + 1);
      if (got[p]) { const w = [...got[p]!].sort((a, b) => a.beat - b.beat), hot = w.some(x => x.hero); rows.push(`<li class="${hot ? 'on' : 'ash'}"><time>${t(p)}</time><div><p class="nf-line">${F.lines[p]}</p>${w.slice(0, 4).map(who).join('')}${w.length > 4 ? `<p class="nf-ash">And ${w.length - 4} more.</p>` : ''}</div></li>`); continue; }
      let e = p; while (e < 9 && !got[e + 1]) e++;
      rows.push(`<li class="off" style="--n:${e - p + 1}"><time>${t(p)}</time><p>${k ? `Nobody in your guild remembers ${e > p ? `the next ${WORDS[e - p + 1].toLowerCase()} moments` : 'this moment'}.` : 'Nobody in your guild was here. A hero drawn from the Temple may have been.'}</p></li>`); p = e;
    }
    return `${closeBtn()}<div class="nf-pic"><img src="${banner(f)}" alt="" width="900" height="300"></div><div class="sh16-body nf53"><h2>${F.name}</h2>
      <p class="nf-sum">${k === 10 ? `You know how the ${F.name} fell. All of it.` : `${WORDS[k]} of ten moments ${k === 1 ? 'is' : 'are'} remembered here.`}${ask ? ` Clear ${BACK_ROOMS} rooms of floor ${f} with ${esc(ask)}, and the place itself will be found.` : ''}</p><ol>${rows.join('')}</ol>
      <div class="nf-nav">${f > 1 ? `<button type="button" class="btn" data-act="up">Up to ${NIGHT[f - 2].name}</button>` : ''}${f < 10 ? `<button type="button" class="btn" data-act="down">Down to ${NIGHT[f].name}</button>` : ''}</div></div>`;
  }, m => {
    const go = (d: number) => { f += d; sfx('tap'); G.render(); const p = m.querySelector<HTMLElement>('.sh16'); if (p) p.scrollTop = 0; if (!m.contains(document.activeElement) || document.activeElement === document.body) m.querySelector<HTMLElement>('.nf-nav button')?.focus({ preventScroll: true }); };
    m.querySelector<HTMLButtonElement>('[data-act="up"]')?.addEventListener('click', () => go(-1)); m.querySelector<HTMLButtonElement>('[data-act="down"]')?.addEventListener('click', () => go(1));
    m.querySelectorAll<HTMLButtonElement>('[data-open]').forEach(b => { b.onclick = () => { sfx('tap'); const id = b.dataset.open; s.close(); setTimeout(() => dispatchEvent(new CustomEvent('rf-hero', { detail: id })), 240); }; });
  });
}
document.addEventListener('click', e => { const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-night]'); if (b) { sfx('tap'); openNight(+b.dataset.night!); } });
