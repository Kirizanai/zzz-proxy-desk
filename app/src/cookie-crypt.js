'use strict';
/**
 * Packaged builds encrypt cookies on disk (Electron's cookie-encryption fuse, see package.json). Cookies saved
 * before that stay readable but in plain text until they are written again, so they are rewritten once:
 * same name, value, domain, path, flags and expiry. Values are only passed back to the same session.
 */
async function rewriteCookies(ses) {
  const list = await ses.cookies.get({});
  let n = 0;
  for (const c of list) {
    const host = String(c.domain || '').replace(/^\./, '');
    if (!host) continue;
    const details = {
      url: `${c.secure ? 'https' : 'http'}://${host}${c.path || '/'}`,
      name: c.name,
      value: c.value,
      path: c.path || '/',
      secure: !!c.secure,
      httpOnly: !!c.httpOnly,
    };
    if (!c.hostOnly) details.domain = c.domain;
    if (!c.session && c.expirationDate) details.expirationDate = c.expirationDate;
    if (c.sameSite && c.sameSite !== 'unspecified') details.sameSite = c.sameSite;
    try { await ses.cookies.set(details); n++; } catch { /* one bad cookie does not stop the rest */ }
  }
  await ses.cookies.flushStore();
  return n;
}

module.exports = { rewriteCookies };
