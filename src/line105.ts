// v105: a line that drops. The game itself runs in the browser, and what the server must hear waits for the line (save71.ts, ledger.ts,
// clannet.ts). What was missing: a word about it, and the pictures. One that did not come leaves its place empty instead of the
// browser's torn sign, and is asked for again.
import { toast } from './notices';

const AGAIN = [3000, 9000, 27000], tries = new WeakMap<HTMLImageElement, number>(), torn = new Set<HTMLImageElement>();
const ask = (i: HTMLImageElement) => { if (!i.isConnected) { torn.delete(i); return; } i.src = i.src; };

export function watchLine(render: () => void) {
  addEventListener('error', e => {
    const i = e.target; if (!(i instanceof HTMLImageElement) || !i.src) return; const n = tries.get(i) ?? 0;
    i.style.visibility = 'hidden'; torn.add(i); tries.set(i, n + 1);
    if (n < AGAIN.length && navigator.onLine) setTimeout(() => { if (torn.has(i)) ask(i); }, AGAIN[n]);
  }, true);
  addEventListener('load', e => { const i = e.target; if (i instanceof HTMLImageElement && torn.delete(i)) { i.style.visibility = ''; i.classList.remove('fail'); tries.delete(i); } }, true);
  let off = false;
  addEventListener('offline', () => { if (off) return; off = true; toast('No connection. You can play on, and your progress is sent when it comes back.', 'warn', { now: true }); });
  addEventListener('online', () => {
    if (off) toast('The connection is back.', 'ok'); off = false; for (const i of [...torn]) { tries.delete(i); ask(i); }
    if (!document.querySelector('.modal, .holdrun, .story-play, .title, dialog[open]') && !document.activeElement?.matches('input, textarea, select')) render(); // the pictures behind the page come with a fresh page
  });
}
