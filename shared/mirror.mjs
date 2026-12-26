// v74: a hero's copy on Solana devnet. The browser builds the token with this file, the server judges it with this file.
// The copy is a Token-2022 token with a supply of one, no hand that could make more, and no way to send it: it stays in the wallet
// that signed. It proves nothing by itself, since anybody can write any words into a token. The server's list (mirror.mjs) says
// which copy of a number counts, and the devnet record says who holds the hero.
import { SUPPLY } from './places.mjs';

export const TIER_WORD = ['common', 'uncommon', 'rare', 'mythic', 'legendary'];
export const DEVNET = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG';
export const PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', ATA = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL';
export const SYMBOL = 'RIFT', NAME_MAX = 32;
/** `rare-12` to [2, 12], or null when there is no such number. */
export function seatOf(word) { const m = /^([a-z]{4,9})-([1-9]\d{0,3})$/.exec(String(word)), t = m ? TIER_WORD.indexOf(m[1]) : -1; return t >= 0 && +m[2] <= SUPPLY[t] ? [t, +m[2]] : null; }
export const seatWord = (t, n) => `${TIER_WORD[t]}-${n}`;
/** The words written into the token. The person's name comes from the story, so it is cut to what a wallet can show. */
export const nameOf = (t, n, who) => { const tail = ` ${TIER_WORD[t][0].toUpperCase()}${TIER_WORD[t].slice(1)} ${n}`; return `${who.slice(0, NAME_MAX - tail.length).trim()}${tail}`; };

// ---------- the token's instructions, written out by hand: the official package brings 200 KB for these eight ----------
const enc = new TextEncoder(), INIT = [210, 225, 30, 162, 88, 184, 77, 141], NO_AUTHORITY = [215, 228, 166, 228, 84, 100, 86, 123];
const u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255], str = s => { const b = enc.encode(s); return [...u32(b.length), ...b]; };
/** A mint with the two extensions it is born with, and how much its words add. */
export const MINT_SPACE = 238, wordSpace = ({ name, symbol, uri }) => 4 + 64 + 4 * 4 + [name, symbol, uri].reduce((a, s) => a + enc.encode(s).length, 0);
/** `web3`: the @solana/web3.js module. `rent`: lamports for MINT_SPACE + wordSpace(words) bytes. */
export function copyInstructions(web3, { owner, mint, words, rent }) {
  const { PublicKey, SystemProgram, TransactionInstruction } = web3, programId = new PublicKey(PROGRAM), ata = accountOf(web3, owner, mint);
  const key = (pubkey, isWritable = false, isSigner = false) => ({ pubkey, isWritable, isSigner }), to = (keys, data) => new TransactionInstruction({ programId, keys, data: Uint8Array.from(data) }), zero = Array(32).fill(0);
  return [
    SystemProgram.createAccount({ fromPubkey: owner, newAccountPubkey: mint, space: MINT_SPACE, lamports: rent, programId }),
    to([key(mint, true)], [32]), // can not be sent on
    to([key(mint, true)], [39, 0, ...zero, ...mint.toBytes()]), // its words live in the mint itself, and nobody may point elsewhere
    to([key(mint, true)], [20, 0, ...owner.toBytes(), 0]), // no decimals, nobody can freeze it
    to([key(mint, true), key(owner), key(mint), key(owner, false, true)], [...INIT, ...str(words.name), ...str(words.symbol), ...str(words.uri)]),
    to([key(mint, true), key(owner, false, true)], [...NO_AUTHORITY, ...zero]), // its words are final
    new TransactionInstruction({ programId: new PublicKey(ATA), keys: [key(owner, true, true), key(ata, true), key(owner), key(mint), key(SystemProgram.programId), key(programId)], data: Uint8Array.from([1]) }),
    to([key(mint, true), key(ata, true), key(owner, false, true)], [7, 1, 0, 0, 0, 0, 0, 0, 0]),
    to([key(mint, true), key(owner, false, true)], [6, 0, 0]), // no second one, ever
  ];
}
/** Where the wallet keeps its token. */
export const accountOf = ({ PublicKey }, owner, mint) => PublicKey.findProgramAddressSync([owner.toBytes(), new PublicKey(PROGRAM).toBytes(), mint.toBytes()], new PublicKey(ATA))[0];

const KNOWN = new Set(['nonTransferable', 'metadataPointer', 'tokenMetadata']);
/** Did this wallet itself make this token? `tx` is the transaction as the chain tells it (jsonParsed). Nobody can put a copy into a stranger's wallet. */
export function madeBy(tx, wallet, mint) { const k = tx?.transaction?.message?.accountKeys; return Array.isArray(k) && !tx.meta?.err && k[0]?.pubkey === wallet && k[0].signer && k.some(x => x.pubkey === mint && x.signer); }
/** Is this the copy we would have made? `mint` and `held` are what the chain says of them (jsonParsed). Answers '' or what is wrong. */
export function wrongCopy(mint, held, words, address) {
  const p = mint?.data?.parsed, i = p?.info, ext = Array.isArray(i?.extensions) ? i.extensions : [], of = k => ext.find(e => e.extension === k)?.state, meta = of('tokenMetadata'), at = of('metadataPointer'), has = k => ext.some(e => e.extension === k);
  if (mint?.owner !== PROGRAM || p?.type !== 'mint' || !i) return 'not a token';
  if (i.supply !== '1' || i.decimals !== 0 || i.mintAuthority || i.freezeAuthority) return 'not the only one';
  if (!has('nonTransferable') || ext.some(e => !KNOWN.has(e.extension))) return 'can be moved';
  if (at?.authority || at?.metadataAddress !== address) return 'words that may change';
  if (!meta || meta.updateAuthority || meta.name !== words.name || meta.symbol !== words.symbol || meta.uri !== words.uri || meta.additionalMetadata?.length) return 'other words';
  if (held?.data?.parsed?.info?.tokenAmount?.amount !== '1') return 'not in this wallet';
  return '';
}
