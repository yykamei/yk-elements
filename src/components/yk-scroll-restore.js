/**
 * Remembers the scroll position of every visited URL and restores it before
 * the first paint when the same URL is opened again in this tab.
 *
 * Place it on the pages that should take part. The component renders nothing,
 * has no attributes, slots, parts, or events, and owns no Shadow DOM. It
 * stores `{ top, left }` in `sessionStorage`, keyed by the page's origin,
 * pathname, and search string (the hash is not part of the key, and a URL
 * carrying a hash is left to the browser's fragment scrolling). Browser
 * history traversals are deliberately left alone: the browser already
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

// Document-level state lives here: the module is evaluated once per document,
// and every instance on the page shares the same listeners and restore step.
let placements = 0;
let listening = false;
let restoreAttempted = false;
let saveFrame = 0;
let documentReady = document.readyState === 'complete';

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
 * Returns the sessionStorage key for the current URL.
 *
 * @returns {string}
 */
export function scrollStorageKey() {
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
