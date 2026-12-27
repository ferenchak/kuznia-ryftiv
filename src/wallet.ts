// Phantom connection without third-party libraries. Network: devnet.
interface PhantomProvider {
  isPhantom?: boolean;
  connect(): Promise<{ publicKey: { toString(): string } }>;
  disconnect(): Promise<void>;
}
declare global { interface Window { phantom?: { solana?: PhantomProvider }; solana?: PhantomProvider } }

// Primary RPC: the QuickNode Solana devnet endpoint, set as VITE_SOLANA_RPC at build time (Railway variable).
// The public devnet RPC is the fallback when the variable is missing or QuickNode does not answer.
export const PUBLIC_DEVNET = 'https://api.devnet.solana.com';
export const RPC = (import.meta.env.VITE_SOLANA_RPC as string | undefined) || PUBLIC_DEVNET;

const provider = () => window.phantom?.solana ?? (window.solana?.isPhantom ? window.solana : undefined);
export const hasPhantom = () => !!provider();
/** A phone whose browser has no wallet inside: connecting there means opening the game in the Phantom app. */
export const viaApp = () => !provider() && /Android|iPhone|iPad/i.test(navigator.userAgent);

export async function connectWallet(): Promise<string | null> {
  const p = provider();
  if (!p) {
    // On mobile, reopen the game inside the Phantom in-app browser.
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
      // Inside the desktop stage the game runs in an iframe: navigate the top window, not the frame.
      const url = `https://phantom.app/ul/browse/${encodeURIComponent(location.href)}?ref=${encodeURIComponent(location.origin)}`;
      try { (window.top ?? window).location.href = url; } catch { location.href = url; }
    }
    return null;
  }
  try { return (await p.connect()).publicKey.toString(); } catch { return null; }
}

export async function disconnectWallet() { try { await provider()?.disconnect(); } catch { /* ignore */ } }

// AbortSignal.timeout is missing on Safari/iOS < 16 (older Phantom in-app browsers): fall back to an AbortController.
function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal;
}

async function rpcCall(url: string, method: string, params: unknown[]): Promise<any> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: timeoutSignal(6000) });
  if (!r.ok) throw new Error(`RPC ${r.status}`);
  const j = await r.json();
  if (j?.error) throw new Error(j.error.message);
  return j.result;
}

async function rpc(method: string, params: unknown[]): Promise<any> {
  try { return await rpcCall(RPC, method, params); }
  catch (e) { if (RPC === PUBLIC_DEVNET) throw e; return rpcCall(PUBLIC_DEVNET, method, params); }
}

export async function devnetBalance(addr: string): Promise<number | null> {
  try {
    const res = await rpc('getBalance', [addr]);
    return typeof res?.value === 'number' ? res.value / 1e9 : null;
  } catch { return null; }
}

export const shortAddr = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
