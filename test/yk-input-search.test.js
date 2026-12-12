// @ts-check
import { afterEach, expect, test } from 'vitest';
import { contrast } from './helpers/color.js';
import { runFieldBehaviorSuite } from './helpers/field-suite.js';
import '../src/components/yk-input-search.js';

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('data-theme');
});

test('self-registers in the custom element registry', () => {
  expect(customElements.get('yk-input-search')).toBeDefined();
});

runFieldBehaviorSuite('yk-input-search', {
  inputType: 'search',
  shortPrefill: 'ab',
  shortMinlength: '3',
  fillValue: 'web components',
  pattern: '[a-z ]+',
  invalidPatternValue: 'web components!',
  stylesheetCount: 2,
});

test('does not syntax-check the value because search has no native format', () => {
  const host = document.createElement('yk-input-search');
  host.value = 'not a search constraint';
  document.body.appendChild(host);

  expect(host.validity.typeMismatch).toBe(false);
  expect(host.checkValidity()).toBe(true);
});

test('reuses a declarative shadow root and keeps the mirrored attributes', () => {
  const container = document.createElement('div');
  container.setHTMLUnsafe(
    '<yk-input-search value="query" required><template shadowrootmode="open" shadowrootdelegatesfocus><style>:host{--dsd:1px}</style><input type="search" part="input"></template></yk-input-search>',
  );
  document.body.appendChild(container);
  const host = container.querySelector('yk-input-search');
  const input = host.shadowRoot.querySelector('input');

  expect(host.shadowRoot.querySelector('style')).not.toBeNull();
  expect(host.shadowRoot.querySelectorAll('input').length).toBe(1);
  expect(host.shadowRoot.querySelectorAll('[part="search-icon"]').length).toBe(
    1,
  );
  expect(host.shadowRoot.delegatesFocus).toBe(true);
  expect(host.shadowRoot.adoptedStyleSheets.length).toBe(2);
  expect(input.type).toBe('search');
  expect(input.required).toBe(true);
});

const inputOf = (host) =>
  /** @type {HTMLInputElement} */ (host.shadowRoot.querySelector('input'));

const iconOf = (host) =>
  /** @type {SVGElement} */ (
    host.shadowRoot.querySelector('[part="search-icon"]')
  );

const contentLeftOf = (input) => {
  const style = getComputedStyle(input);
  return (
    input.getBoundingClientRect().left +
    Number.parseFloat(style.borderLeftWidth) +
    Number.parseFloat(style.paddingLeft)
  );
};

test('renders one decorative search icon at the start of the field', async () => {
  const host = document.createElement('yk-input-search');
  document.body.appendChild(host);
  await frame();

  const icons = host.shadowRoot.querySelectorAll('[part="search-icon"]');
  expect(icons.length).toBe(1);

  const icon = icons[0];
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.getAttribute('role')).toBeNull();
  expect(icon.getAttribute('tabindex')).toBeNull();
  expect(icon.hasAttribute('aria-label')).toBe(false);
  expect(icon.querySelector('title')).toBeNull();

  const style = getComputedStyle(icon);
  expect(style.display).not.toBe('none');
  expect(style.visibility).toBe('visible');
  expect(Number(style.opacity)).toBe(1);

  const rect = icon.getBoundingClientRect();
  expect(rect.width).toBeCloseTo(16, 1);
  expect(rect.height).toBeCloseTo(16, 1);
});

test('reserves room for the icon so the value and placeholder stay clear', async () => {
  const host = document.createElement('yk-input-search');
  host.style.inlineSize = '12rem';
  host.setAttribute('value', 'magnifying glass');
  host.setAttribute(
    'placeholder',
    'a long placeholder that would otherwise run under the icon',
  );
  document.body.appendChild(host);
  await frame();

  const input = inputOf(host);
  const iconRect = iconOf(host).getBoundingClientRect();
  const inputRect = input.getBoundingClientRect();
  const style = getComputedStyle(input);

  expect(input.value).toBe('magnifying glass');
  expect(iconRect.left).toBeGreaterThanOrEqual(inputRect.left);
  expect(iconRect.right).toBeLessThanOrEqual(contentLeftOf(input) + 0.5);
  expect(Number.parseFloat(style.paddingLeft)).toBeGreaterThanOrEqual(16 + 8);
  expect(inputRect.right).toBeLessThanOrEqual(
    host.getBoundingClientRect().right + 0.5,
  );
});

test('keeps the end of the field free for the native search affordances', async () => {
  const host = document.createElement('yk-input-search');
  host.setAttribute('value', 'query');
  document.body.appendChild(host);
  await frame();

  const input = inputOf(host);
  const icon = iconOf(host);
  const iconRect = icon.getBoundingClientRect();
  const inputRect = input.getBoundingClientRect();

  expect(getComputedStyle(icon).pointerEvents).toBe('none');
  expect(iconRect.right).toBeLessThan(inputRect.left + inputRect.width / 2);
  expect(
    host.shadowRoot.elementFromPoint(
      inputRect.right - 8,
      inputRect.top + inputRect.height / 2,
    ),
  ).toBe(input);
});

const STATES = [
  ['normal', () => {}],
  ['focus', (input) => input.focus()],
  ['disabled', (_input, host) => host.setAttribute('disabled', '')],
  ['readonly', (_input, host) => host.setAttribute('readonly', '')],
  ['invalid', (_input, host) => host.setAttribute('required', '')],
];

for (const scheme of ['light', 'dark']) {
  for (const [state, apply] of STATES) {
    test(`keeps the icon placed and readable in the ${state} state (${scheme} theme)`, async () => {
      document.documentElement.dataset.theme = scheme;
      const host = document.createElement('yk-input-search');
      host.setAttribute('value', 'query');
      document.body.appendChild(host);
      await frame();

      apply(inputOf(host), host);
      await frame();

      const input = inputOf(host);
      const icon = iconOf(host);
      const iconRect = icon.getBoundingClientRect();
      const inputRect = input.getBoundingClientRect();
      const inputStyle = getComputedStyle(input);

      expect(iconRect.width).toBeCloseTo(16, 1);
      expect(iconRect.height).toBeCloseTo(16, 1);
      expect(iconRect.left - inputRect.left).toBeCloseTo(
        Number.parseFloat(inputStyle.paddingLeft) - 16 - 8,
        0,
      );
      expect((iconRect.top + iconRect.bottom) / 2).toBeCloseTo(
        (inputRect.top + inputRect.bottom) / 2,
        0,
      );
      expect(getComputedStyle(icon).visibility).toBe('visible');
      expect(
        contrast(getComputedStyle(icon).color, inputStyle.backgroundColor),
        `${state} (${scheme})`,
      ).toBeGreaterThanOrEqual(3);
    });
  }
}

test('keeps exactly one icon after the owner form resets', async () => {
  const form = document.createElement('form');
  const host = document.createElement('yk-input-search');
  host.setAttribute('name', 'q');
  host.setAttribute('value', 'default');
  form.append(host);
  document.body.appendChild(form);
  await frame();

  host.value = 'edited';
  form.reset();

  expect(host.value).toBe('default');
  expect(host.shadowRoot.querySelectorAll('input').length).toBe(1);
  expect(host.shadowRoot.querySelectorAll('[part="search-icon"]').length).toBe(
    1,
  );
});
