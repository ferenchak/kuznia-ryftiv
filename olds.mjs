/**
 * v139: a new version must not stop someone who is playing. A page that was opened before the release still asks for the parts of its own version,
 * and the new container does not have them. So every version leaves its parts on the lasting disk, and the server looks there when a part is missing.
 */
import { copyFile, mkdir, readdir, stat, unlink, utimes } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** How long a page may stay open and still find its parts, and how much room they may take. */
export const KEEP_MS = 36 * 3600e3, KEEP_BYTES = 200 * 1024 * 1024;

/** Copies the parts of this version and lets go of the ones nobody can still be asking for. */
export async function keepParts(from, to, now = Date.now(), room = KEEP_BYTES) {
  await mkdir(to, { recursive: true });
  const mine = new Set(await readdir(from)), t = new Date(now);
  for (const f of mine) { const at = join(to, f); if (existsSync(at)) await utimes(at, t, t); else { await copyFile(join(from, f), at); await utimes(at, t, t); } }
  const old = []; let sum = 0;
  for (const f of await readdir(to)) { const s = await stat(join(to, f)); if (mine.has(f)) sum += s.size; else old.push({ f, at: s.mtimeMs, size: s.size }); }
  for (const o of old.sort((a, b) => b.at - a.at)) { sum += o.size; if (now - o.at > KEEP_MS || sum > room) await unlink(join(to, o.f)); }
}
/** The path of an earlier version's part, or null. Only plain file names: nothing outside the folder can be asked for. */
export const oldPart = (dir, url) => { const m = /^\/assets\/([\w-][\w.-]*)$/.exec(url), f = m && join(dir, m[1]); return f && existsSync(f) ? f : null; };
