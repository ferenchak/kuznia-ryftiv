// Whose question it is, for the limits of the devnet record (ledger.mjs) and of the drawn pictures (share.mjs).
// Railway's edge names the caller in X-Real-IP (docs.railway.com, networking, specs and limits). Off Railway anybody could send
// that header, so only the socket counts there. On Railway without a usable header the socket is the proxy: everybody then shares
// one limit, which is strict but never open.
import { isIP } from 'node:net';

/** One household or line: an IPv4 address, or the first 64 bits of an IPv6 one, as a single customer owns all the rest. */
export function netOf(ip) {
  const a = String(ip ?? '').trim().split('%')[0]; if (isIP(a) !== 6) return a;
  const [l, r] = new URL(`http://[${a}]/`).hostname.slice(1, -1).split('::'), head = l ? l.split(':') : [], tail = r ? r.split(':') : [];
  const w = r === undefined ? head : [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail];
  if (w.slice(0, 5).every(x => x === '0') && w[5] === 'ffff') { const [x, y] = [parseInt(w[6], 16), parseInt(w[7], 16)]; return [x >> 8, x & 255, y >> 8, y & 255].join('.'); }
  return `${w.slice(0, 4).join(':')}::/64`;
}
/** The caller's address as the limits count it; '' for this very machine (tests, a developer), which has no daily limits. */
export function callerOf(req, railway = !!process.env.RAILWAY_ENVIRONMENT_NAME) {
  const sock = req.socket?.remoteAddress ?? '', real = String(req.headers['x-real-ip'] ?? '').trim();
  if (railway) return netOf(isIP(real) ? real : sock) || 'unknown';
  const n = netOf(sock); return n === '127.0.0.1' || sock === '::1' ? '' : n || 'unknown';
}
