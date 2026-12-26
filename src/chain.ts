// Signed actions on Solana devnet. web3.js loads only when a player signs something.
// Safety: transactions are built with a devnet blockhash and sent by the game to a devnet RPC,
// so a signature can never move funds on mainnet, whatever network the wallet shows.
import { DEVNET, copyInstructions, MINT_SPACE, wordSpace, type Words } from '../shared/mirror.mjs';
import { PUBLIC_DEVNET, RPC } from './wallet';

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

export const explorerToken = (mint: string) => `https://explorer.solana.com/address/${mint}?cluster=devnet`;

/** A connection that surely is devnet: ours first, the public one when ours does not answer. Nothing is signed for any other chain. */
async function devnet() {
  const { Connection } = await import('@solana/web3.js'); let other = false;
  for (const url of new Set([RPC, PUBLIC_DEVNET])) try { const c = new Connection(url, 'confirmed'); if (await c.getGenesisHash() === DEVNET) return c; other = true; } catch { /* the next one */ }
  throw new Error(other ? 'The game is not connected to devnet. Nothing was signed.' : 'Solana devnet does not answer now. Nothing was signed, try again in a minute.');
}

export const buyKeyOnDevnet = (owner: string) => payOnDevnet(owner, DEVNET_KEY_PRICE);

// A signed devnet payment of `sol` to the incinerator (keys, Minisol packs). Devnet only: refuses any other cluster.
export async function payOnDevnet(owner: string, sol: number): Promise<string> {
  if (!(sol > 0 && sol <= 1)) throw new Error('Invalid devnet price.');
  const p = provider();
  if (!p?.signTransaction) throw new Error('Open the game in Phantom to sign.');
  const { PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } = await import('@solana/web3.js');
  const conn = await devnet();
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

/** What a wallet needs beside the token's own rent: the account it lies in, and the fees. */
const BESIDE = 2_130_000;
export const COPY_COST = 0.007;
export class NoSol extends Error {}
export const REFUSED = 'Devnet refused the token. Nothing was made.';
/** v74: makes a hero's copy: one token that can not be sent, in the wallet that signs. `keep` hears the token's address and the transaction's before it is sent,
 *  so a page that closes in between does not lose it. The wallet signs first and the token's own key after it. */
export async function makeCopy(owner: string, words: Words, keep: (mint: string, sig: string) => void): Promise<string> {
  const p = provider(); if (!p?.signTransaction) throw new Error('Open the game in Phantom to sign.');
  if (p.publicKey && p.publicKey.toString() !== owner) throw new Error('Your wallet switched accounts. Reconnect it and try again.');
  const web3 = await import('@solana/web3.js'), conn = await devnet(), from = new web3.PublicKey(owner), mint = web3.Keypair.generate();
  const [rent, bal, { blockhash, lastValidBlockHeight }] = await Promise.all([conn.getMinimumBalanceForRentExemption(MINT_SPACE + wordSpace(words)), conn.getBalance(from), conn.getLatestBlockhash()]);
  if (bal < rent + BESIDE) throw new NoSol('Your wallet has too little devnet SOL for this.');
  const tx = new web3.Transaction({ feePayer: from, blockhash, lastValidBlockHeight }).add(...copyInstructions(web3, { owner: from, mint: mint.publicKey, words, rent }));
  let signed; try { signed = web3.Transaction.from((await p.signTransaction(tx)).serialize({ requireAllSignatures: false })); } catch { throw new Error('The wallet did not sign. Nothing was made.'); }
  signed.partialSign(mint); const at = mint.publicKey.toBase58(), { default: bs58 } = await import('bs58'); keep(at, bs58.encode(signed.signature!));
  let sig: string; try { sig = await conn.sendRawTransaction(signed.serialize()); } catch (e) { if (/simulation failed/i.test((e as Error).message)) throw new Error(REFUSED); throw new Error('Devnet did not answer.'); }
  // Asked again and again over plain https: a socket that never opens would hold the page for a minute.
  for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 1200)); const x = (await conn.getSignatureStatuses([sig]).catch(() => null))?.value[0]; if (x?.err) throw new Error(REFUSED); if (x && x.confirmationStatus !== 'processed') break; }
  return at;
}

// A signed message proves the wallet owner agreed to a listing. It moves no funds.
export async function signText(text: string): Promise<string> {
  const p = provider();
  if (!p?.signMessage) throw new Error('This wallet cannot sign messages.');
  const { signature } = await p.signMessage(new TextEncoder().encode(text), 'utf8');
  const { default: bs58 } = await import('bs58');
  return bs58.encode(signature);
}
