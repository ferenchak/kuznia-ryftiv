import { defineConfig, type Plugin } from 'vite';
// The devnet record answers on the development server too (its files go to ./data).
const record = (): Plugin => ({ name: 'riftforge-record', async configureServer(s) {
  const { handleLedger } = await import('./ledger.mjs'), { handleRecord } = await import('./recordpage.mjs');
  s.middlewares.use((req, res, next) => { req.url = req.originalUrl ?? req.url; void (async () => { if (!(await handleLedger(req, res)) && !(await handleRecord(req, res))) next(); })().catch(next); });
} });
export default defineConfig({ base: './', plugins: [record()], server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**'] } } });
