import { TEST } from './server106';
import { VERSION } from './version';
// Product analytics for the core loop (PostHog capture API).
// VITE_POSTHOG_KEY overrides the built-in public key. No wallet addresses or personal data:
// the id is a random value made in this browser, and properties carry game facts only.
// Public project key (PostHog project 388134, EU). Safe to ship: it can only send events.
const KEY = (import.meta.env.VITE_POSTHOG_KEY as string | undefined) || 'phc_ufMjRBCSCYhCBgTJC78VQA8aPCjQ3cZib74c7BHnY8Md';
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://eu.i.posthog.com';

export function anonId(): string {
  let id = localStorage.getItem('riftforge-anon');
  if (!id) { id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('riftforge-anon', id); }
  return id;
}

export function track(event: string, properties: Record<string, unknown> = {}) {
  if (!KEY || new URLSearchParams(location.search).has('slot')) return; // test saves are not players
  try {
    const body = JSON.stringify({ api_key: KEY, event, distinct_id: anonId(), properties: { game: 'riftforge', server: TEST ? 'test' : 'main', version: VERSION, lang: document.documentElement.lang || 'en', phone: innerWidth < 700 || innerHeight < 500, ...properties, $current_url: location.origin + location.pathname } });
    if (!navigator.sendBeacon?.(`${HOST}/i/v0/e/`, new Blob([body], { type: 'text/plain' }))) {
      fetch(`${HOST}/i/v0/e/`, { method: 'POST', body, keepalive: true }).catch(() => {});
    }
  } catch { /* analytics never breaks the game */ }
}
