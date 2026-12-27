// v106: which server the page came from (mode106.mjs marks it). The test with invited players runs on a server of its own.
export const TEST = document.documentElement.dataset.server === 'test';
/** On the test server the first Hero chest asks for a wallet. */
export const GATE = document.documentElement.dataset.gate === '1';
