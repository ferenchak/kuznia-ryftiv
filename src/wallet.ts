// Phantom connection without third-party libraries. Network: devnet.
interface PhantomProvider {
  isPhantom?: boolean;
  connect(): Promise<{ publicKey: { toString(): string } }>;
  disconnect(): Promise<void>;
}
declare global { interface Window { phantom?: { solana?: PhantomProvider }; solana?: PhantomProvider } }

export const RPC = (import.meta.env.VITE_SOLANA_RPC as string | undefined) || 'https://api.devnet.solana.com';

const provider = () => window.phantom?.solana ?? (window.solana?.isPhantom ? window.solana : undefined);

export async function connectWallet(): Promise<string | null> {
  const p = provider();
  if (!p) {
    // On mobile, reopen the game inside the Phantom in-app browser.
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
      location.href = `https://phantom.app/ul/browse/${encodeURIComponent(location.href)}?ref=${encodeURIComponent(location.origin)}`;
    }
    return null;
  }
  try { return (await p.connect()).publicKey.toString(); } catch { return null; }
}

export async function disconnectWallet() { try { await provider()?.disconnect(); } catch { /* ignore */ } }

export async function devnetBalance(addr: string): Promise<number | null> {
  try {
    const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [addr] }) });
    const j = await r.json();
    return typeof j?.result?.value === 'number' ? j.result.value / 1e9 : null;
  } catch { return null; }
}

export const shortAddr = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
