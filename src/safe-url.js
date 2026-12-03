/**
 * Shared URL policy for components that mirror an author-supplied URL onto a
 * native element.
 *
 * The policy is a deny-list, because applications rely on `yk-link` for
 * custom deep-link schemes: only the schemes that must never be activated are
 * enumerated. `blob:`, `file:`, and custom schemes pass through, so an
 * application that binds untrusted URLs must still validate them against its
 * own allow-list.
 *
 * ```js
 * import { isSafeHref } from '../safe-url.js';
 *
 * if (isSafeHref(href)) {
 *   anchor.setAttribute('href', href);
 * }
 * ```
 */
const UNSAFE_SCHEMES = new Set(['javascript:', 'data:', 'vbscript:']);

/**
 * Returns whether `value` may be mirrored onto a native anchor as its href.
 *
 * Only the scheme matters, and a fixed base classifies relative hrefs without
 * depending on the embedding document (which may be opaque in a sandboxed
 * frame). The base host uses the reserved .invalid TLD, which is specified to
 * never resolve, marking the parsed URL as a never-used sentinel: only its
 * scheme is read, so no real host can ever be reached through it. Parsing also
 * normalizes case and embedded whitespace, so disguised javascript: URLs are
 * caught. A value the parser rejects is treated as unsafe.
 */
export function isSafeHref(value) {
  try {
    const { protocol } = new URL(value, 'https://yk.invalid/');
    return !UNSAFE_SCHEMES.has(protocol);
  } catch {
    return false;
  }
}
