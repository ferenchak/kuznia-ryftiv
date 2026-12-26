// Takes out of a text what opens somebody's base or names a wallet, before the text is written down or leaves the game (v72).
/** @param {string} s */
export const hush = s => String(s)
  .replace(/RF1\.[^\s"']*/gi, '[save]')
  .replace(/(https?:\/\/[^\s?#"']*)[?#][^\s"']*/gi, '$1')
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[mail]')
  .replace(/(?<![A-Za-z0-9])(?:[0-9A-Za-z]{4}([ \u2010-\u2015-])[0-9A-Za-z]{4}(?:\1[0-9A-Za-z]{4}){3,}|[0-9A-Za-z]{5}([ \u2010-\u2015-])[0-9A-Za-z]{5}(?:\2[0-9A-Za-z]{5}){2,})(?![A-Za-z0-9])/g, m => (/\d/.test(m) ? '[code]' : m))
  .replace(/[A-Za-z0-9_+/=-]{20,}/g, m => (/\d/.test(m) || m.length > 40 ? '[code]' : m));
