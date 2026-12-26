export interface Words { name: string; symbol: string; uri: string }
export const TIER_WORD: string[], DEVNET: string, PROGRAM: string, ATA: string, SYMBOL: string, NAME_MAX: number, MINT_SPACE: number;
export function seatOf(word: string): [number, number] | null;
export function seatWord(t: number, n: number): string;
export function nameOf(t: number, n: number, who: string): string;
export function wordSpace(w: Words): number;
type Web3 = typeof import('@solana/web3.js'); type Key = import('@solana/web3.js').PublicKey;
export function copyInstructions(web3: Web3, o: { owner: Key; mint: Key; words: Words; rent: number }): import('@solana/web3.js').TransactionInstruction[];
export function accountOf(web3: Web3, owner: Key, mint: Key): Key;
export function wrongCopy(mint: unknown, held: unknown, words: Words, address: string): string;
export function madeBy(tx: unknown, wallet: string, mint: string): boolean;
