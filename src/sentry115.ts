// v115: mistakes of the code also go to Sentry, once the project has one. The address of the Sentry project comes from VITE_SENTRY_DSN (a Railway
// variable, baked in at build time, never in the repository); without it nothing is sent. No package: word72.ts already has the frames, without
// wallet addresses, base codes or anything a player wrote, and Sentry takes them in one small request.
import { VERSION } from './version';
const DSN = /^https:\/\/(\w+)@([\w.-]+)\/(\d+)$/.exec((import.meta.env.VITE_SENTRY_DSN as string | undefined) ?? '');
const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
interface Frame { function: string; filename: string; lineno: number; colno: number; in_app: boolean }
/** One mistake as Sentry's envelope: a head, the kind of the item, the item. */
export function envelope(x: { type: string; value: string; how: string; frames: Frame[]; place: string }, at = Date.now(), event = id()) {
  const item = { event_id: event, timestamp: at / 1000, platform: 'javascript', level: 'error', release: `riftforge@${VERSION}`, environment: location.hostname === 'localhost' ? 'local' : 'game', tags: { place: x.place, lang: document.documentElement.lang },
    exception: { values: [{ type: x.type, value: x.value, mechanism: { type: x.how, handled: false }, stacktrace: { frames: x.frames.map(({ function: f, filename, lineno, colno, in_app }) => ({ function: f, filename, lineno, colno, in_app })) } }] } };
  return [{ event_id: event, sent_at: new Date(at).toISOString() }, { type: 'event' }, item].map(l => JSON.stringify(l)).join('\n');
}
export function toSentry(x: Parameters<typeof envelope>[0]) {
  if (!DSN) return; const [, key, host, project] = DSN;
  void fetch(`https://${host}/api/${project}/envelope/?sentry_key=${key}&sentry_version=7`, { method: 'POST', body: envelope(x), keepalive: true, referrerPolicy: 'origin', credentials: 'omit' }).catch(() => { /* no line: the mistake is in PostHog's queue as before */ });
}
