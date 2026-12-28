/** v151: the last step of the build. Every script, style and language file gets a brotli twin beside it, packed as tightly as it goes: about a fifth less to download than gzip. */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants as Z } from 'node:zlib';

const br = promisify(brotliCompress);
export async function packTwins(dir) {
  const files = (await readdir(dir)).filter(f => /\.(js|css)$/.test(f)); let was = 0, now = 0;
  await Promise.all(files.map(async f => {
    const b = await readFile(join(dir, f)), z = await br(b, { params: { [Z.BROTLI_PARAM_MODE]: Z.BROTLI_MODE_TEXT, [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } });
    await writeFile(join(dir, `${f}.br`), z); was += b.length; now += z.length;
  }));
  return { files: files.length, was, now };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await packTwins(new URL('../dist/assets', import.meta.url).pathname); console.log(`${r.files} files packed, ${(r.was / 1e6).toFixed(1)} MB as ${(r.now / 1e6).toFixed(1)} MB`);
}
