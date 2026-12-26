'use strict';
/**
 * Checks for values the app window passes to the main process. The window is locked down (CSP, sandbox), so
 * these only matter if that ever failed; they keep such a page from opening any site or reading network paths.
 */
const path = require('path');

// Sites the app may open in the browser.
const EXTERNAL_HOSTS = ['hoyolab.com', 'hoyoverse.com', 'github.com', 'prydwen.gg'];

/** https only, and only those sites (or their subdomains). */
function isAllowedExternal(url) {
  let u;
  try { u = new URL(String(url)); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  const host = u.hostname.toLowerCase();
  return EXTERNAL_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
}

/**
 * A picture on this computer: absolute path, local drive, image extension. Network paths (\\server\share,
 * //server) are refused: opening one would make Windows send the user's sign-in hash to that server.
 */
function isLocalImagePath(p, platform = process.platform) {
  if (typeof p !== 'string' || !p || p.length > 1024 || p.includes('\0')) return false;
  if (/^[\\/]{2}/.test(p) || /^file:/i.test(p)) return false;
  if (!/\.(png|jpe?g|bmp)$/i.test(p)) return false;
  if (platform === 'win32') return /^[A-Za-z]:[\\/]/.test(p) && !p.slice(2).includes(':');
  return path.posix.isAbsolute(p);
}

module.exports = { isAllowedExternal, isLocalImagePath, EXTERNAL_HOSTS };
