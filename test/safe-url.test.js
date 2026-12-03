// @ts-check
import { expect, test } from 'vitest';
import { isSafeHref } from '../src/safe-url.js';

test('accepts http(s), relative, fragment, mailto, tel, and custom schemes', () => {
  const safe = [
    'https://example.com/x',
    'http://example.com',
    '/docs',
    './docs',
    '../docs',
    '#section',
    '?page=2',
    'mailto:a@b.c',
    'tel:+1234567890',
    'myapp://open',
  ];
  for (const href of safe) {
    expect(isSafeHref(href), href).toBe(true);
  }
});

test('rejects javascript:, data:, and vbscript: hrefs', () => {
  const unsafe = [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
  ];
  for (const href of unsafe) {
    expect(isSafeHref(href), href).toBe(false);
  }
});

test('rejects unsafe schemes hidden by whitespace, tabs, newlines, or case', () => {
  const disguised = [
    ' JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    '\u0001javascript:alert(1)',
  ];
  for (const href of disguised) {
    expect(isSafeHref(href), href).toBe(false);
  }
});

test('rejects a value the URL parser cannot parse', () => {
  expect(isSafeHref('http://[')).toBe(false);
});

test('documents that blob: and custom schemes are outside the deny-list', () => {
  expect(isSafeHref('blob:https://example.com/uuid')).toBe(true);
});
