// v106: how this server runs. The game has one public server; the test with invited players gets a second one with a disk of its own
// (docs/test-server.md). There RF_TEST=1 is set, and with it:
//   - the pages say "Test server", are kept out of search engines, and /welcome, the page for the invited, answers;
//   - a base starts from nothing: a save brought from elsewhere is kept but not believed (saves.mjs, strict);
//   - the first Hero chest asks for a wallet, one base a wallet (gate106.mjs). RF_GATE=0 switches this off alone.
// On the public server nothing of this is on.
export const TEST = process.env.RF_TEST === '1', GATE = TEST && process.env.RF_GATE !== '0';
/** The page as this server sends it: a test server marks it, so the game and its analytics know where they are. */
export const marked = html => html.replace('<html ', `<html data-server="test"${GATE ? ' data-gate="1"' : ''} `).replace('</head>', '<meta name="robots" content="noindex"></head>');
