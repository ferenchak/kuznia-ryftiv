// v106: the hundred strongest bases, as the server believes them (board106.mjs). Real bases only: none of the game's own squads stand here.
import { S } from './state';
import { shortName, HEROES } from './data';
import { faceImg } from './avatars';
import { closeBtn, esc, sheet } from './grid';
import { guildCode } from './ledger';
import { nameText } from './clanhost';
import { sfx } from './sound';
import { track } from './analytics';
import './block106.css';

interface Row { place: number; name: [number, number]; hid: string; score: number; n: number; you?: boolean }
interface Board { bases: number; top: Row[]; you?: Row; need?: number }
const num = (n: number) => n.toLocaleString('en');
const row = (r: Row) => { const h = HEROES.find(x => x.id === r.hid); return `<li class="${r.you ? 'me' : ''}${r.place < 4 ? ` p${r.place}` : ''}"><em>${r.place}</em><i>${faceImg({ cls: h?.cls ?? 'smith', hid: h?.id })}</i><b>${r.you ? 'Your base' : esc(nameText(r.name))}<small>${h ? shortName(h.name) : ''}</small></b><span>${num(r.score)}</span></li>`; };

export async function boardSheet() {
  sfx('tap'); track('board_opened'); let b: Board | null = null, bad = false;
  const body = () => `${closeBtn()}<div class="sh16-body b106"><h2>The strongest bases</h2><p class="sh16-line">The power of a base’s five strongest numbered heroes. A new base can show only so much, and more with each day it is played.</p>
    ${b ? `${b.you && b.you.place > b.top.length ? `<ol class="b106-l">${row(b.you)}</ol><p class="b106-need">${num(b.need ?? 0)} more power to stand among the hundred.</p>` : ''}${b.top.length ? `<ol class="b106-l">${b.top.map(row).join('')}</ol>` : '<p class="sh16-line">Nobody stands here yet.</p>'}
      <p class="sh16-from">${b.bases === 1 ? 'One base was played in the last thirty days.' : `${num(b.bases)} bases were played in the last thirty days.`} The names are made by the game. No prize is promised for a place.</p>`
      : bad ? '<p class="sh16-line">The list can not be reached. Try again in a moment.</p><button class="btn" data-again>Try again</button>' : '<p class="sh16-line" role="status">Counting the bases…</p>'}</div>`;
  const load = async () => { bad = false; try { const r = await fetch(`/api/board?g=${S.seal ? await guildCode() : ''}`, { cache: 'no-store', signal: AbortSignal.timeout(9000) }); if (!r.ok) throw 0; b = await r.json() as Board; } catch { bad = true; } draw(); };
  const { m, close } = sheet('board106', body, bind); function bind(root: HTMLElement) { root.querySelector<HTMLButtonElement>('[data-again]')?.addEventListener('click', () => void load()); }
  function draw() { const p = m.querySelector<HTMLElement>('.sh16'); if (!p) return; p.innerHTML = body(); p.querySelector<HTMLElement>('[data-close]')!.onclick = close; p.querySelector<HTMLElement>('[data-close]')!.focus({ preventScroll: true }); bind(p); }
  await load();
}
