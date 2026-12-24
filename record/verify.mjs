// Checks the devnet record from a terminal, without the game's own page:
//   put verify.mjs, record.mjs and places.mjs in one folder, then: node verify.mjs https://<the game's address>
//   with a snapshot too: node verify.mjs https://<address> --snapshot 412
import { createPublicKey, verify } from 'node:crypto';
const rules = await import('./record.mjs').catch(() => import('../shared/record.mjs'));
const { replay, freshState, rowsOf } = rules, [base, flag, at] = process.argv.slice(2);
if (!base) { console.log('node verify.mjs <address> [--snapshot <event>]'); process.exit(2); }
const get = async p => { const r = await fetch(new URL(`/api/ledger${p}`, base)); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r; };
const head = await (await get('/head')).json(), st = freshState(), lines = []; let bad = '';
const signs = (key, text, sig) => verify(null, Buffer.from(text), createPublicKey({ key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' }), Buffer.from(sig, 'base64'));
for (;;) { const part = (await (await get(`/log?from=${lines.length}`)).text()).split('\n').filter(Boolean); if (!part.length) break; lines.push(...part); }
const r = replay(lines, st); if (!r.ok) bad = `event ${r.at}: ${r.why}`;
if (!bad && head.i <= st.i && JSON.parse(lines[head.i]).hash !== head.hash) bad = 'the signed head is not in the log';
if (!bad && head.i > st.i) bad = 'the log is shorter than the signed head';
if (!bad && !signs(st.open.key, `${head.id}|${head.i}|${head.hash}`, head.sig)) bad = 'the head is not signed by the key of the first line';
if (!bad && flag === '--snapshot') {
  const text = await (await get(`/snapshot.json?at=${at}`)).text(), m = /^(.*),"sig":"([^"]+)"\}$/s.exec(text), body = `${m[1]}}`, snap = JSON.parse(body), then = replay(lines, freshState(), +at).st;
  if (!signs(st.open.key, body, m[2])) bad = 'the snapshot is not signed by the record'; else if (snap.hash !== then.head || JSON.stringify(snap.holders) !== JSON.stringify(rowsOf(then))) bad = 'the snapshot does not follow from the record'; else console.log(`Snapshot at event ${at}: ${snap.count} heroes held, as the record says.`);
}
if (bad) { console.error('BROKEN', bad); process.exit(1); }
console.log(`Record ${st.id}, ${st.i + 1} events: every line, secret, draw and rule holds.`);
console.log(`Asleep ${st.asleep}, held ${st.held}, ash ${st.ash}. Last hash ${st.head}`);
console.log('Not shown by this: whether keys were earned, whether a draw was withheld, or whether the operator played knowing his secrets.');
