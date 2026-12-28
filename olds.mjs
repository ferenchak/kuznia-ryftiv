/**
 * v140: a new version must not stop someone who is playing. A page that was opened before the release still asks for the parts of its own version,
 * and the new container does not have them. So every version leaves its parts on the lasting disk, and the server looks there when a part is missing.
 */
import { copyFile, mkdir, readdir, rename, stat, unlink, utimes } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** How long a page may stay open and still find its parts, and how much room they may take. */
export const KEEP_MS = 36 * 3600e3, KEEP_BYTES = 200 * 1024 * 1024;

const sizeOf = f => stat(f).then(s => s.isFile() ? s : null, () => null);
/**
 * Lets go of the parts nobody can still be asking for, then copies the ones of this version. The clean-up comes first, so a full disk makes its own room;
 * a part takes its name only when it is whole; and one file that fails (two containers may be at it together) does not stop the others.
 */
export async function keepParts(from, to, now = Date.now(), room = KEEP_BYTES) {
  await mkdir(to, { recursive: true });
  const mine = new Map(), t = new Date(now); let sum = 0;
  for (const f of await readdir(from)) { const s = await sizeOf(join(from, f)); if (s) { mine.set(f, s.size); sum += s.size; } }
  const old = [];
  for (const f of await readdir(to)) { const s = !mine.has(f) && await sizeOf(join(to, f)); if (s) old.push({ f, at: s.mtimeMs, size: s.size }); }
  for (const o of old.sort((a, b) => b.at - a.at)) { sum += o.size; if (now - o.at > KEEP_MS || sum > room) await unlink(join(to, o.f)).catch(() => {}); }
  let lost = 0;
  for (const [f, size] of mine) {
    const at = join(to, f), half = join(to, `.${process.pid}-${Math.random().toString(36).slice(2, 8)}-${f}`); // a name that starts with a dot is never served
    try { if ((await sizeOf(at))?.size !== size) { await copyFile(join(from, f), half); await rename(half, at); } await utimes(at, t, t); } catch { lost++; await unlink(half).catch(() => {}); }
  }
  if (lost) console.error('keepParts:', lost, 'parts were not kept');
}
/** The path of an earlier version's part, or null. Only plain file names: nothing outside the folder can be asked for. */
export const oldPart = (dir, url) => { const m = /^\/assets\/([\w-][\w.-]*)$/.exec(url), f = m && join(dir, m[1]); return f && existsSync(f) ? f : null; };
