// v106: one first chest a wallet. A new base costs nothing to make, so on the test server its first Hero chest asks for a wallet's
// signature, and a wallet answers for one base only. Later chests are opened with keys and ask for nothing.
//
// Storage: <record's directory>/gate.json. A wallet is kept only as a salted mark, never as an address, and nothing here is ever served.
import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import bs58 from 'bs58';

/** What the wallet signs; the game writes the same words (src/gate106.ts). */
export const gateText = (id, g, wallet) => `Riftforge test server\nOne first chest for base ${g}.\nWallet: ${wallet}\nRecord: ${id}\nIt moves no funds.`;
const sealed = (text, wallet, sig) => {
  try { const pk = bs58.decode(wallet), sg = bs58.decode(sig); return pk.length === 32 && sg.length === 64 && verify(null, Buffer.from(text), createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), pk]), format: 'der', type: 'spki' }), sg); } catch { return false; }
};

export function openGate({ dir, record }) {
  const FILE = join(dir, 'gate.json'), had = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null; // a damaged file closes the gate: an empty one in its place would open every wallet again
  const salt = had?.salt ?? randomBytes(16).toString('hex'), by = new Map(Object.entries(had?.by ?? {})), bases = new Set(by.values());
  const mark = wallet => createHash('sha256').update(salt).update(wallet).digest('base64url').slice(0, 24);
  const keep = () => { writeFileSync(`${FILE}.new`, JSON.stringify({ salt, by: Object.fromEntries(by) }), { mode: 0o600, flush: true }); renameSync(`${FILE}.new`, FILE); };
  return {
    has: g => bases.has(g),
    /** '' when the base may open its first chest now, else why not: 'wallet' the signature does not fit, 'used' the wallet answers for another base. */
    take(g, wallet, sig) {
      if (bases.has(g)) return ''; if (typeof wallet !== 'string' || typeof sig !== 'string' || !sealed(gateText(record(), g, wallet), wallet, sig)) return 'wallet';
      const m = mark(wallet), at = by.get(m); if (at && at !== g) return 'used';
      by.set(m, g); try { keep(); } catch (e) { by.delete(m); throw e; } bases.add(g); return '';
    },
    count: () => by.size,
  };
}
