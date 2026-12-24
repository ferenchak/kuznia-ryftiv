// v53: showing a hero to other people (owner of this file: blogger). The game prepares a link, a text and a picture; the player
// sends them, or does not. Nothing is ever posted for them, and the text says only what the record or the save truly knows.
// Any button with data-show-hero="<hero id>" opens the plate; nothing else is needed at the call site.
import { G, type CHero } from './ctx';
import { HERO_POOL, shortName, TIER } from './data';
import { flamesOf } from './flames';
import { passportUrl, placeOf } from './ledger';
import { personOf } from './people';
import { track } from './analytics';

const num = (n: number) => n.toLocaleString('en');
/** The hero's own public page, or the game's front door for one without a number. */
export const heroLink = (h: CHero) => { const p = placeOf(h); return location.origin + (p ? passportUrl(p.t, p.n) : '/'); };
export function shareText(h: CHero) {
  const p = placeOf(h), name = shortName(h.name), gave = flamesOf(h) ? (h.kin ?? []).length : 0;
  const fire = gave ? ` ${gave === 1 ? 'One hero' : `${num(gave)} heroes`} burned so ${name} could carry this fire.` : '';
  if (!p) return `${name} stands in my guild in Riftforge, a game with 10,000 numbered heroes and not one more.${fire}`;
  const no = `${TIER[p.t]} ${num(p.n)} of ${num(HERO_POOL[p.t])}`;
  const one = personOf(p.t, p.n), full = one.byname ? `${name}${/^(the|of|from|with|who)\b/i.test(one.byname) ? ', ' : ' '}${one.byname}` : name;
  return p.t >= 3 ? `${full}, ${no}. In the whole world.${fire}` : `${full}, ${no}. There are 10,000 heroes in Riftforge, and this one is mine.${fire}`;
}
export const canShare = () => typeof navigator.share === 'function';
export async function copyLink(h: CHero) {
  const url = heroLink(h), ok = () => { G.toast(placeOf(h) ? `Link copied. Whoever opens it meets ${shortName(h.name)}.` : 'Link to the game copied.'); track('hero_shared', { way: 'link', numbered: !!placeOf(h) }); };
  try { await navigator.clipboard.writeText(url); ok(); } catch { // no clipboard here (an old browser, a frame): the old way, then the address itself
    const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('.modal:last-of-type') ?? document.body).append(t); t.select();
    let done = false; try { done = document.execCommand('copy'); } catch { /* not allowed either */ } t.remove(); if (done) ok(); else G.toast(url, 'warn');
  }
}
/** The phone's own share window. The picture must be ready before the tap, or the phone refuses it. */
export async function shareHero(h: CHero, pic: File | null) {
  const text = `${shareText(h)}\n${heroLink(h)}`, files = pic && navigator.canShare?.({ files: [pic] }) ? [pic] : undefined;
  try { await navigator.share(files ? { text, files } : { text: shareText(h), url: heroLink(h) }); track('hero_shared', { way: 'share', numbered: !!placeOf(h) }); }
  catch (e) { if ((e as Error).name !== 'AbortError') await copyLink(h); } // closing the window is an answer, not a fault
}
document.addEventListener('click', e => {
  const b = (e.target as Element | null)?.closest?.<HTMLElement>('[data-show-hero]'), h = b && (G.S.heroes as CHero[]).find(x => x.id === b.dataset.showHero); if (!h) return;
  e.stopPropagation(); void import('./plate53').then(m => m.savePlate(h));
}, true);
