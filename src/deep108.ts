// v108: the Deep run among the clan.
import { faceImg } from './avatars';
import { lastView, shared } from './clannet';
import { deepWeek } from './endless';

/** v108: how far the clan's people came this week, the farthest first. Only people: the game's commanders do not run. */
export function clanDeep() {
  const v = shared() ? lastView() : null; if (!v) return ''; const mine = deepWeek().top;
  const l = v.list.filter(x => x.who === v.me.who ? mine : x.deep).map(x => ({ ...x, n: x.who === v.me.who ? mine : x.deep!, me: x.who === v.me.who })).sort((a, b) => b.n - a.n).slice(0, 5); if (l.length < 2) return '';
  return `<section class="wl cd108" aria-label="Your clan this week"><h3>Your clan this week</h3><ol>${l.map(x => `<li class="${x.me ? 'me' : ''}">${faceImg(x)}<b>${x.n}</b><span>${x.me ? 'You' : x.name}</span></li>`).join('')}</ol></section>`;
}
