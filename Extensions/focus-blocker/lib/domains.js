// Helpers for turning user input into bare domains and matching hosts against them.

const DOMAIN_RE = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;

/**
 * Turns things like "https://www.YouTube.com/watch?v=x" into "youtube.com".
 * Returns null when the input is not a usable domain.
 */
export function normalizeDomain(input) {
  let text = String(input ?? '').trim().toLowerCase();
  if (!text) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//.test(text)) text = 'http://' + text;

  let host;
  try {
    host = new URL(text).hostname; // also converts unicode domains to punycode
  } catch {
    return null;
  }
  host = host.replace(/\.$/, '').replace(/^www\./, '');
  return DOMAIN_RE.test(host) ? host : null;
}

/** True when `host` is `domain` itself or any subdomain of it. */
export function hostMatches(host, domain) {
  return host === domain || host.endsWith('.' + domain);
}
