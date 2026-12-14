/**
 * Remembers the scroll position of every visited URL and restores it before
 * the first paint when the same URL is opened again in this tab.
 *
 * Place it on the pages that should take part. It renders nothing, owns no
 * Shadow DOM, and has no slots, parts, or events. By default it stores
 * `{ top, left }` in `sessionStorage`, keyed by the page's origin, pathname,
 * and search string (the hash is not part of the key, and a URL carrying a
 * hash is left to the browser's fragment scrolling).
 *
 * Add a `storage-key` attribute to key the stored position by a name instead
 * of the URL, so pages with different URLs can share a position:
 *
 * ```html
 * <yk-scroll-restore storage-key="product-list"></yk-scroll-restore>
 * ```
 *
 * The key is trimmed; an empty or whitespace-only value is treated as
 * unspecified and falls back to the URL key. Pages with different keys do not
 * read each other's positions, and a key without a stored value starts at the
 * top. When several elements are placed in one document, the first element
 * connected supplies the key for the whole document. Keys are stored in
 * `sessionStorage` in plain text and are readable by any script on the same
 * origin, so do not use screen-specific identifiers or user input as a key.
 *
 * Browser history traversals are deliberately left alone: the browser already
 * remembers where the user was, so restoring a stored value would fight it.
 * Stored values are validated and clamped to the current document, so a page
 * that became shorter lands at its end instead of painting a blank area.
 *
 * Load it before the first paint, next to the entry point:
 *
 * ```html
 * <script type="module" src="./index.js" blocking="render"></script>
 * <yk-scroll-restore></yk-scroll-restore>
 * ```
 */
import '../base.js';

const STORAGE_PREFIX = 'yk-scroll-restore:';
const KEY_PREFIX = `${STORAGE_PREFIX}key:`;

// Document-level state lives here: the module is evaluated once per document,
// and every instance on the page shares the same listeners and restore step.
let placements = 0;
let listening = false;
let restoreAttempted = false;
let saveFrame = 0;
let documentReady = document.readyState === 'complete';
let keyResolved = false;
let storageKey = null;

if (!documentReady) {
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      documentReady = true;
      restoreOnce();
    },
    { once: true },
  );
}

/**
 * Returns the sessionStorage key for the current document. An explicit `key`
 * is trimmed and used under a key namespace; an empty or whitespace-only
 * value falls back to the URL key.
 *
 * @param {string | null} [key] defaults to the key from the first placed
 *   element's `storage-key` attribute
 * @returns {string}
 */
export function scrollStorageKey(key = storageKey) {
  const normalized = typeof key === 'string' ? key.trim() : '';
  if (normalized) return `${KEY_PREFIX}${normalized}`;

  const { origin, pathname, search } = window.location;
  return `${STORAGE_PREFIX}${origin}${pathname}${search}`;
}

/** @returns {{ top: number, left: number } | null} */
function readStoredPosition() {
  let raw;
  try {
    raw = sessionStorage.getItem(scrollStorageKey());
  } catch {
    return null;
  }
  if (!raw) return null;

  let stored;
  try {
    stored = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof stored !== 'object' || stored === null) return null;

  const { top, left } = stored;
  if (!Number.isFinite(top) || !Number.isFinite(left)) return null;
  return { top, left };
}

/**
 * Keeps a stored position inside the document. Clamping also covers a page
 * that shrank between visits: the largest reachable position is the document
 * height minus the viewport height, so no blank strip is exposed.
 *
 * @param {{ top: number, left: number }} position
 * @returns {{ top: number, left: number }}
 */
function clampToDocument({ top, left }) {
  const root = document.documentElement;
  const maxTop = Math.max(0, root.scrollHeight - window.innerHeight);
  const maxLeft = Math.max(0, root.scrollWidth - window.innerWidth);
  return {
    top: Math.min(Math.max(0, top), maxTop),
    left: Math.min(Math.max(0, left), maxLeft),
  };
}

function restorePosition() {
  if (placements === 0) return;
  if (window.location.hash) return;

  const [navigation] = performance.getEntriesByType('navigation');
  if (navigation?.type === 'back_forward') return;

  const stored = readStoredPosition();
  if (!stored) return;

  const { top, left } = clampToDocument(stored);
  if (top === 0 && left === 0) return;
  window.scrollTo({ top, left, behavior: 'instant' });
}

function restoreOnce() {
  if (restoreAttempted) return;
  restoreAttempted = true;
  restorePosition();
}

function savePosition() {
  if (placements === 0) return;
  try {
    sessionStorage.setItem(
      scrollStorageKey(),
      JSON.stringify({ top: window.scrollY, left: window.scrollX }),
    );
  } catch {
    // Storage can be unavailable (private modes, quota, blocked cookies).
    // Remembering positions is best effort, so the page keeps working.
  }
}

function scheduleSave() {
  if (saveFrame !== 0) return;
  saveFrame = requestAnimationFrame(() => {
    saveFrame = 0;
    savePosition();
  });
}

function flushSave() {
  if (saveFrame !== 0) {
    cancelAnimationFrame(saveFrame);
    saveFrame = 0;
  }
  savePosition();
}

function handleVisibilityChange() {
  if (document.visibilityState === 'hidden') {
    flushSave();
  }
}

function startListening() {
  window.addEventListener('scroll', scheduleSave, { passive: true });
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', handleVisibilityChange);
}

function stopListening() {
  window.removeEventListener('scroll', scheduleSave);
  window.removeEventListener('pagehide', flushSave);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  if (saveFrame !== 0) {
    cancelAnimationFrame(saveFrame);
    saveFrame = 0;
  }
}

class YKScrollRestore extends HTMLElement {
  connectedCallback() {
    if (!keyResolved) {
      keyResolved = true;
      storageKey = this.getAttribute('storage-key');
    }
    placements += 1;
    if (!listening) {
      startListening();
      listening = true;
    }

    // Restore only for the first placement in this document. Reconnecting an
    // element after it was removed must not move the reader again.
    if (documentReady) restoreOnce();
  }

  disconnectedCallback() {
    placements = Math.max(0, placements - 1);
    if (placements > 0) return;
    listening = false;
    stopListening();
  }
}

if (!customElements.get('yk-scroll-restore')) {
  customElements.define('yk-scroll-restore', YKScrollRestore);
}
