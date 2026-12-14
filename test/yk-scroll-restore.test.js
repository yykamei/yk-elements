// @ts-check
/* global __YK_REDUCED_MOTION__ */
import { afterEach, expect, test, vi } from 'vitest';
import { scrollStorageKey } from '../src/components/yk-scroll-restore.js';

const STORAGE_PREFIX = 'yk-scroll-restore:';
const LONG = '/test/fixtures/scroll-restore/long.html';
const SHORT = '/test/fixtures/scroll-restore/short.html';
const NO_ELEMENT = '/test/fixtures/scroll-restore/no-element.html';
const REMOVED = '/test/fixtures/scroll-restore/removed.html';
const HISTORY_A = '/test/fixtures/scroll-restore/history-a.html';
const HISTORY_B = '/test/fixtures/scroll-restore/history-b.html';

afterEach(() => {
  for (const frame of document.querySelectorAll('iframe')) {
    frame.remove();
  }
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith(STORAGE_PREFIX)) {
      sessionStorage.removeItem(key);
    }
  }
});

/**
 * Mirrors the key format on the test side so a fixture can be seeded before
 * its document runs. A drift between this and the component fails the restore
 * tests rather than hiding behind the component's own helper.
 */
function keyFor(path) {
  const url = new URL(path, window.location.origin);
  return `${STORAGE_PREFIX}${url.origin}${url.pathname}${url.search}`;
}

function store(path, top, left = 0) {
  sessionStorage.setItem(keyFor(path), JSON.stringify({ top, left }));
}

const maxTop = (win) =>
  Math.max(0, win.document.documentElement.scrollHeight - win.innerHeight);

const frameTick = (win) =>
  new Promise((resolve) => win.requestAnimationFrame(resolve));

async function waitFrames(win, count = 2) {
  for (let index = 0; index < count; index += 1) {
    await frameTick(win);
  }
}

function loadFrame(path) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.src = path;
    frame.style.cssText =
      'position: absolute; visibility: hidden; width: 800px; height: 600px;';
    frame.addEventListener('load', () => resolve(frame), { once: true });
    frame.addEventListener('error', () => reject(new Error(`load ${path}`)), {
      once: true,
    });
    document.body.appendChild(frame);
  });
}

/** Waits for the fixture's first animation frame, where it records scrollY. */
async function firstFrame(frame) {
  await vi.waitFor(() => {
    expect(
      typeof frame.contentWindow.__firstFrameScrollY,
      'first-frame recorder',
    ).toBe('number');
  });
  return frame.contentWindow;
}

/**
 * Runs a cross-document navigation and resolves on the new document's first
 * load or pageshow, whichever the browser uses (pageshow covers a history
 * traversal served from the back/forward cache).
 */
function navigate(frame, action) {
  return new Promise((resolve) => {
    const finish = () => {
      frame.removeEventListener('load', finish);
      frame.removeEventListener('pageshow', finish);
      resolve(frame);
    };
    frame.addEventListener('load', finish);
    frame.addEventListener('pageshow', finish);
    action();
  });
}

function clickAndWait(frame, selector) {
  return navigate(frame, () => {
    const link = frame.contentDocument.querySelector(selector);
    expect(link, selector).not.toBeNull();
    link.click();
  });
}

const reducedMotionRun = typeof __YK_REDUCED_MOTION__ !== 'undefined';

test('self-registers in the custom element registry', () => {
  expect(customElements.get('yk-scroll-restore')).toBeDefined();
});

test('the reduced-motion run emulates the preference', () => {
  expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(
    reducedMotionRun,
  );
});

test('keys storage by origin, pathname, and search, ignoring the hash', () => {
  const original = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  history.replaceState(null, '', '/scroll-restore/key?page=2#section');
  try {
    expect(scrollStorageKey()).toBe(
      `${STORAGE_PREFIX}${window.location.origin}/scroll-restore/key?page=2`,
    );
  } finally {
    history.replaceState(null, '', original);
  }
});

test('saves a URL position and restores it before the first paint on revisit', async () => {
  const frame = await loadFrame(LONG);
  const win = await firstFrame(frame);

  win.scrollTo(0, 640);
  // pagehide must flush synchronously: the rAF-throttled save may not have
  // run yet, and a real navigation would drop the last few pixels otherwise.
  win.dispatchEvent(new Event('pagehide'));
  expect(JSON.parse(sessionStorage.getItem(keyFor(LONG)))).toEqual({
    top: 640,
    left: 0,
  });

  await clickAndWait(frame, '#to-short');
  expect(frame.contentWindow.location.pathname).toBe(SHORT);
  await firstFrame(frame);

  await clickAndWait(frame, '#to-long');
  expect(frame.contentWindow.location.pathname).toBe(LONG);
  const revisited = await firstFrame(frame);

  await vi.waitFor(() => {
    expect(revisited.__firstFrameScrollY).toBeCloseTo(640, 0);
  });
  expect(
    revisited.__scrollCalls.some(
      (args) => typeof args[0] === 'object' && args[0]?.behavior === 'instant',
    ),
  ).toBe(true);
});

test('leaves history traversal scrolling to the browser', async () => {
  const frame = await loadFrame(HISTORY_A);
  const first = await firstFrame(frame);
  first.scrollTo(0, 700);
  await waitFrames(first);

  await clickAndWait(frame, '#other');
  expect(frame.contentWindow.location.pathname).toBe(HISTORY_B);
  await firstFrame(frame);

  // A restored value would be clamped to the document height and is far from
  // the browser's own remembered position, so any component restore shows up.
  store(HISTORY_A, 100000);
  await navigate(frame, () => frame.contentWindow.history.back());
  expect(frame.contentWindow.location.pathname).toBe(HISTORY_A);
  const back = await firstFrame(frame);
  expect(back.__scrollCalls, 'scrollTo calls after back').toHaveLength(0);
  expect(back.scrollY, 'back must not use the stored value').not.toBe(
    maxTop(back),
  );

  store(HISTORY_B, 100000);
  await navigate(frame, () => frame.contentWindow.history.forward());
  expect(frame.contentWindow.location.pathname).toBe(HISTORY_B);
  const forward = await firstFrame(frame);
  expect(forward.__scrollCalls, 'scrollTo calls after forward').toHaveLength(0);
  expect(forward.scrollY, 'forward must not use the stored value').not.toBe(
    maxTop(forward),
  );
});

test('does nothing in a document without the component', async () => {
  store(NO_ELEMENT, 600);
  const frame = await loadFrame(NO_ELEMENT);
  const win = await firstFrame(frame);

  expect(win.__firstFrameScrollY).toBe(0);
  expect(win.__scrollCalls).toHaveLength(0);
});

test('does not restore after the component is removed before the restore step', async () => {
  store(REMOVED, 600);
  const frame = await loadFrame(REMOVED);
  const win = await firstFrame(frame);

  expect(frame.contentDocument.querySelector('yk-scroll-restore')).toBeNull();
  expect(win.__firstFrameScrollY).toBe(0);
  expect(win.__scrollCalls).toHaveLength(0);
});

test('stops saving after the component is removed', async () => {
  const frame = await loadFrame(LONG);
  const win = await firstFrame(frame);
  sessionStorage.removeItem(keyFor(LONG));

  const host = frame.contentDocument.querySelector('yk-scroll-restore');
  expect(host).not.toBeNull();
  host.remove();

  win.scrollTo(0, 480);
  await waitFrames(win);
  expect(sessionStorage.getItem(keyFor(LONG))).toBeNull();
});

test('clamps a stored position that exceeds the document height', async () => {
  store(SHORT, 100000);
  const shortFrame = await loadFrame(SHORT);
  const shortWin = await firstFrame(shortFrame);
  expect(shortWin.__firstFrameScrollY).toBe(0);
  expect(shortWin.__scrollCalls).toHaveLength(0);
  expect(shortWin.scrollY + shortWin.innerHeight).toBeLessThanOrEqual(
    shortWin.document.documentElement.scrollHeight + 1,
  );

  store(LONG, 100000);
  const longFrame = await loadFrame(LONG);
  const longWin = await firstFrame(longFrame);
  await vi.waitFor(() => {
    expect(longWin.scrollY).toBeCloseTo(maxTop(longWin), 0);
  });
  expect(
    longWin.__scrollCalls.some(
      (args) => typeof args[0] === 'object' && args[0]?.top === maxTop(longWin),
    ),
  ).toBe(true);
  expect(longWin.scrollY + longWin.innerHeight).toBeLessThanOrEqual(
    longWin.document.documentElement.scrollHeight + 1,
  );
});

test('ignores malformed stored positions', async () => {
  const stored = [
    'not json',
    '{"top":1e999,"left":0}',
    '{"top":"12","left":0}',
    'null',
  ];
  for (const [index, value] of stored.entries()) {
    const path = `${LONG}?malformed=${index}`;
    sessionStorage.setItem(keyFor(path), value);
    const frame = await loadFrame(path);
    const win = await firstFrame(frame);
    expect(win.__firstFrameScrollY, value).toBe(0);
    expect(win.__scrollCalls, value).toHaveLength(0);
    frame.remove();
  }
});

test('restores instantly even when reduced motion is preferred', async () => {
  const path = `${LONG}?instant=1`;
  store(path, 720);
  const frame = await loadFrame(path);
  const win = await firstFrame(frame);

  if (reducedMotionRun) {
    expect(
      win.matchMedia('(prefers-reduced-motion: reduce)').matches,
      'emulated preference reaches the fixture',
    ).toBe(true);
  }

  expect(win.__firstFrameScrollY).toBeCloseTo(720, 0);
  expect(
    win.__scrollCalls.some(
      (args) => typeof args[0] === 'object' && args[0]?.behavior === 'instant',
    ),
  ).toBe(true);
  expect(
    win.__scrollCalls.some(
      (args) => typeof args[0] === 'object' && args[0]?.behavior === 'smooth',
    ),
  ).toBe(false);
});
