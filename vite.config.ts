import { defineConfig, type Plugin } from 'vite';
import { langs } from './src/lang/books.mjs';
// The devnet record answers on the development server too (its files go to ./data).
const record = (): Plugin => ({ name: 'riftforge-record', async configureServer(s) {
  const { handleLedger, ledger } = await import('./ledger.mjs'), { handleRecord } = await import('./recordpage.mjs'), { handleSaves } = await import('./saves.mjs'), { handleWords } = await import('./words.mjs'), { handleMirror } = await import('./mirror.mjs'); process.env.WORDS_QUIET = '1'; // a message written here stays here
  s.middlewares.use((req, res, next) => { req.url = req.originalUrl ?? req.url; void (async () => { if (!(await handleLedger(req, res)) && !(await handleSaves(req, res, ledger)) && !(await handleWords(req, res, ledger)) && !(await handleMirror(req, res, ledger)) && !(await handleRecord(req, res))) next(); })().catch(next); });
} });
export default defineConfig({ base: './', plugins: [record(), langs()], server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**'] } } });
