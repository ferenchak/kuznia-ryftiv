// Product analytics for the core loop (PostHog capture API).
// Off unless VITE_POSTHOG_KEY is set at build time. No wallet addresses or personal data:
// the id is a random value made in this browser, and properties carry game facts only.
const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://eu.i.posthog.com';

function anonId(): string {
  let id = localStorage.getItem('riftforge-anon');
  if (!id) { id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('riftforge-anon', id); }
  return id;
}

export function track(event: string, properties: Record<string, string | number | boolean> = {}) {
  if (!KEY) return;
  try {
    const body = JSON.stringify({ api_key: KEY, event, distinct_id: anonId(), properties: { ...properties, $current_url: location.origin + location.pathname } });
    if (!navigator.sendBeacon?.(`${HOST}/i/v0/e/`, new Blob([body], { type: 'text/plain' }))) {
      fetch(`${HOST}/i/v0/e/`, { method: 'POST', body, keepalive: true }).catch(() => {});
    }
  } catch { /* analytics never breaks the game */ }
}
