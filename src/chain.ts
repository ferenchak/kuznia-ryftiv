// Signed actions on Solana devnet. web3.js loads only when a player signs something.
// Safety: transactions are built with a devnet blockhash and sent by the game to a devnet RPC,
// so a signature can never move funds on mainnet, whatever network the wallet shows.
import { RPC } from './wallet';

interface SignerProvider {
  publicKey?: { toString(): string };
  signTransaction?<T>(tx: T): Promise<T>;
  signMessage?(msg: Uint8Array, enc?: string): Promise<{ signature: Uint8Array }>;
}
const provider = (): SignerProvider | undefined => (window as any).phantom?.solana ?? ((window as any).solana?.isPhantom ? (window as any).solana : undefined);

// Devnet key price. Paid to the incinerator address, which no one controls: devnet SOL is burned, not collected.
export const DEVNET_KEY_PRICE = 0.01;
const INCINERATOR = '1nc1nerator11111111111111111111111111111111';
export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;

export const buyKeyOnDevnet = (owner: string) => payOnDevnet(owner, DEVNET_KEY_PRICE);

// A signed devnet payment of `sol` to the incinerator (keys, Riftglass packs). Devnet only: refuses any other cluster.
export async function payOnDevnet(owner: string, sol: number): Promise<string> {
  if (!(sol > 0 && sol <= 1)) throw new Error('Invalid devnet price.');
  const p = provider();
  if (!p?.signTransaction) throw new Error('Open the game in Phantom to sign.');
  const { Connection, PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } = await import('@solana/web3.js');
  const conn = new Connection(RPC, 'confirmed');
  // Refuse to sign unless the RPC really is devnet.
  if (await conn.getGenesisHash() !== 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG') throw new Error('The game is not connected to devnet. Nothing was signed.');
  if (p.publicKey && p.publicKey.toString() !== owner) throw new Error('Your wallet switched accounts. Reconnect it and try again.');
  const from = new PublicKey(owner);
  const bal = await conn.getBalance(from);
  if (bal < sol * LAMPORTS_PER_SOL + 10_000) throw new Error('Not enough devnet SOL. Get free devnet SOL from the faucet, then try again.');
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
  const tx = new Transaction({ feePayer: from, blockhash, lastValidBlockHeight })
    .add(SystemProgram.transfer({ fromPubkey: from, toPubkey: new PublicKey(INCINERATOR), lamports: Math.round(sol * LAMPORTS_PER_SOL) }));
  const signed = await p.signTransaction(tx);
  const sig = await conn.sendRawTransaction(signed.serialize());
  // The payment is sent; a slow confirmation must not cost the player what they paid for.
  try { await conn.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed'); } catch { /* confirmed later on the explorer */ }
  return sig;
}

// A signed message proves the wallet owner agreed to a listing. It moves no funds.
export async function signText(text: string): Promise<string> {
  const p = provider();
  if (!p?.signMessage) throw new Error('This wallet cannot sign messages.');
  const { signature } = await p.signMessage(new TextEncoder().encode(text), 'utf8');
  const { default: bs58 } = await import('bs58');
  return bs58.encode(signature);
}
