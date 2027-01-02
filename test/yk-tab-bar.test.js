// @ts-check
import { afterEach, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../src/components/yk-tab-bar.js';

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

const TOKENS = [
  '--yk-color-primary',
  '--yk-color-surface',
  '--yk-color-text',
  '--yk-color-border',
  '--yk-color-on-tone',
  '--yk-color-shade',
  '--yk-color-focus-ring',
];

afterEach(() => {
  document.body.replaceChildren();
  for (const name of TOKENS) {
    document.documentElement.style.removeProperty(name);
  }
  document.documentElement.removeAttribute('data-theme');
});

const LINKS = `
  <a href="#overview">Overview</a>
  <a href="#usage" aria-current="page">Usage</a>
  <a href="#api">API</a>
`;

function makeTabBar(innerHTML = LINKS) {
  const host = document.createElement('yk-tab-bar');
  host.innerHTML = innerHTML;
  document.body.appendChild(host);
  return host;
}

const navOf = (host) => host.shadowRoot.querySelector('nav[part="nav"]');

test('self-registers in the custom element registry', () => {
  expect(customElements.get('yk-tab-bar')).toBeDefined();
});

test('adopts its stylesheet as a constructable CSSStyleSheet', () => {
  const host = makeTabBar();

  expect(host.shadowRoot.adoptedStyleSheets.length).toBe(1);
  expect(host.shadowRoot.adoptedStyleSheets[0]).toBeInstanceOf(CSSStyleSheet);
});

test('renders a navigation landmark with a slot for the links', () => {
  const host = makeTabBar();
  const nav = navOf(host);
  const slot = nav?.querySelector('slot');

  expect(nav).not.toBeNull();
  expect(slot).not.toBeNull();
  for (const link of host.querySelectorAll('a')) {
    expect(link.assignedSlot).toBe(slot);
  }
  expect(host.querySelector('[aria-current="page"]')?.assignedSlot).toBe(slot);
});

test('names the navigation landmark with a default label', () => {
  const host = makeTabBar();

  expect(navOf(host)?.getAttribute('aria-label')).toBe('Tabs');
});

test('mirrors the host aria-label onto the navigation landmark', () => {
  const host = makeTabBar();
  const nav = navOf(host);

  host.setAttribute('aria-label', 'Main tabs');
  expect(nav?.getAttribute('aria-label')).toBe('Main tabs');

  host.setAttribute('aria-label', '  ');
  expect(nav?.getAttribute('aria-label')).toBe('Tabs');

  host.removeAttribute('aria-label');
  expect(nav?.getAttribute('aria-label')).toBe('Tabs');
});

test('lays direct links out as equal-width tabs and wraps long labels', async () => {
  const host = makeTabBar(`
    <a href="#home">Home</a>
    <a href="#docs" aria-current="page">A much longer label that wraps</a>
    <a href="#about">About</a>
  `);
  host.style.inlineSize = '480px';
  await frame();

  const nav = navOf(host);
  expect(getComputedStyle(nav).display).toBe('flex');

  const links = [...host.querySelectorAll('a')];
  const widths = links.map((link) => link.getBoundingClientRect().width);
  expect(widths.every((width) => width > 0)).toBe(true);
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);

  const longLabel = links[1];
  const text = longLabel.firstChild;
  const range = document.createRange();
  range.selectNodeContents(text);
  expect(range.getClientRects().length).toBeGreaterThan(1);
});

test('sticks to the top when the sticky attribute is present', async () => {
  const host = makeTabBar();
  await frame();

  expect(getComputedStyle(host).position).toBe('static');

  host.setAttribute('sticky', '');
  await frame();

  expect(getComputedStyle(host).position).toBe('sticky');
  expect(getComputedStyle(host).top).toBe('0px');
  expect(getComputedStyle(host).zIndex).toBe('10');
});

test('stays pinned to the top of a scroll container while scrolled', async () => {
  document.body.replaceChildren();
  const container = document.createElement('div');
  container.style.cssText =
    'block-size: 120px; overflow: auto; inline-size: 320px;';
  const host = document.createElement('yk-tab-bar');
  host.setAttribute('sticky', '');
  host.innerHTML = '<a href="#one">One</a><a href="#two">Two</a>';
  const filler = document.createElement('p');
  filler.style.cssText = 'block-size: 400px; margin: 0;';
  container.append(host, filler);
  document.body.appendChild(container);
  await frame();

  container.scrollTop = 120;
  await frame();

  expect(container.scrollTop).toBeGreaterThan(0);
  expect(host.getBoundingClientRect().top).toBeCloseTo(
    container.getBoundingClientRect().top,
    0,
  );
});

test('highlights the current page with the current-page tokens', async () => {
  const host = makeTabBar();
  for (const link of host.querySelectorAll('a')) {
    // Tabs transition their colors; disable the transition so the tokens
    // resolve to their final values within the frame.
    link.style.transition = 'none';
  }
  host.style.setProperty('--yk-tab-bar-bg', 'rgb(10, 20, 30)');
  host.style.setProperty('--yk-tab-bar-color', 'rgb(7, 8, 9)');
  host.style.setProperty('--yk-tab-bar-current-bg', 'rgb(1, 2, 3)');
  host.style.setProperty('--yk-tab-bar-current-color', 'rgb(4, 5, 6)');
  await frame();

  const current = host.querySelector('[aria-current="page"]');
  const ordinary = host.querySelector('a:not([aria-current="page"])');
  const currentStyle = getComputedStyle(current);
  expect(currentStyle.backgroundColor).toBe('rgb(1, 2, 3)');
  expect(currentStyle.color).toBe('rgb(4, 5, 6)');
  expect(getComputedStyle(ordinary).backgroundColor).not.toBe('rgb(1, 2, 3)');
  expect(getComputedStyle(ordinary).color).toBe('rgb(7, 8, 9)');

  await userEvent.hover(current);
  const hovered = getComputedStyle(current);
  expect(hovered.backgroundColor).toBe('rgb(1, 2, 3)');
  expect(hovered.color).toBe('rgb(4, 5, 6)');
  await userEvent.unhover(current);

  current.removeAttribute('aria-current');
  await settle();
  const cleared = getComputedStyle(current);
  expect(cleared.backgroundColor).not.toBe('rgb(1, 2, 3)');
  expect(cleared.color).toBe('rgb(7, 8, 9)');
});

test('restyles the bar and tabs through component tokens', async () => {
  const host = makeTabBar();
  for (const link of host.querySelectorAll('a')) {
    // Tabs transition their colors; disable the transition so the tokens
    // resolve to their final values within the frame.
    link.style.transition = 'none';
  }
  host.style.setProperty('--yk-tab-bar-gap', '7px');
  host.style.setProperty('--yk-tab-bar-bg', 'rgb(1, 2, 3)');
  host.style.setProperty('--yk-tab-bar-color', 'rgb(4, 5, 6)');
  host.style.setProperty('--yk-tab-bar-border-color', 'rgb(7, 8, 9)');
  host.style.setProperty('--yk-tab-bar-radius', '5px');
  host.setAttribute('sticky', '');
  host.style.setProperty('--yk-tab-bar-z-index', '25');
  await frame();

  const hostStyle = getComputedStyle(host);
  expect(hostStyle.backgroundColor).toBe('rgb(1, 2, 3)');
  expect(hostStyle.color).toBe('rgb(4, 5, 6)');
  expect(hostStyle.borderBottomColor).toBe('rgb(7, 8, 9)');
  expect(hostStyle.zIndex).toBe('25');
  expect(getComputedStyle(navOf(host)).columnGap).toBe('7px');

  const linkStyle = getComputedStyle(host.querySelector('a'));
  expect(linkStyle.color).toBe('rgb(4, 5, 6)');
  expect(linkStyle.borderRadius).toBe('5px');
});

test('follows the light and dark theme through the global tokens', async () => {
  const host = makeTabBar();
  document.documentElement.dataset.theme = 'light';
  await settle();
  const lightLink = getComputedStyle(host.querySelector('a'));
  const light = {
    color: lightLink.color,
    background: getComputedStyle(host).backgroundColor,
  };

  document.documentElement.dataset.theme = 'dark';
  await settle();
  const darkLink = getComputedStyle(host.querySelector('a'));
  const dark = {
    color: darkLink.color,
    background: getComputedStyle(host).backgroundColor,
  };

  expect(dark.color).not.toBe(light.color);
  expect(dark.background).not.toBe(light.background);

  document.documentElement.style.setProperty(
    '--yk-color-text',
    'rgb(11, 22, 33)',
  );
  await settle();
  expect(getComputedStyle(host.querySelector('a')).color).toBe(
    'rgb(11, 22, 33)',
  );
});

test('shows a focus ring when a link receives keyboard focus', async () => {
  const host = makeTabBar(`
    <a href="#one">One</a>
    <a href="#two">Two</a>
  `);
  await frame();
  const first = host.querySelector('a');
  const second = host.querySelectorAll('a')[1];

  first.focus();
  await userEvent.tab();
  await frame();

  expect(document.activeElement).toBe(second);
  const style = getComputedStyle(second);
  expect(style.outlineStyle).not.toBe('none');
  expect(style.outlineWidth).toBe('2px');
});

test('switches the current tab when a tab is clicked', async () => {
  const host = makeTabBar();
  const [overview, usage, api] = host.querySelectorAll('a');

  await userEvent.click(api);

  expect(api.getAttribute('aria-current')).toBe('page');
  expect(usage.hasAttribute('aria-current')).toBe(false);
  expect(overview.hasAttribute('aria-current')).toBe(false);
  expect(host.querySelectorAll('[aria-current="page"]').length).toBe(1);
});

test('switches the current tab when a tab is activated with the keyboard', async () => {
  const host = makeTabBar();
  const [, usage, api] = host.querySelectorAll('a');

  api.focus();
  expect(document.activeElement).toBe(api);
  await userEvent.keyboard('{Enter}');

  expect(api.getAttribute('aria-current')).toBe('page');
  expect(usage.hasAttribute('aria-current')).toBe(false);
  expect(host.querySelectorAll('[aria-current="page"]').length).toBe(1);
});

test('does not cancel the link click when selecting a tab', async () => {
  const host = makeTabBar();
  const api = host.querySelectorAll('a')[2];
  let defaultPreventedAtLink = null;
  api.addEventListener('click', (event) => {
    defaultPreventedAtLink = event.defaultPrevented;
  });

  await userEvent.click(api);

  expect(defaultPreventedAtLink).toBe(false);
  expect(api.getAttribute('aria-current')).toBe('page');
});

test('switches the current tab even when the application cancels navigation', async () => {
  const host = makeTabBar();
  const overview = host.querySelector('a');
  let prevented = false;
  overview.addEventListener('click', (event) => {
    event.preventDefault();
    prevented = true;
  });

  await userEvent.click(overview);

  expect(prevented).toBe(true);
  expect(overview.getAttribute('aria-current')).toBe('page');
  expect(host.querySelectorAll('[aria-current="page"]').length).toBe(1);
});

test('leaves the current tab unchanged for modified clicks', () => {
  for (const init of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
  ]) {
    const host = makeTabBar();
    const api = host.querySelectorAll('a')[2];
    const event = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      ...init,
    });
    api.addEventListener('click', (click) => click.preventDefault(), {
      once: true,
    });

    api.dispatchEvent(event);

    expect(api.hasAttribute('aria-current'), JSON.stringify(init)).toBe(false);
    expect(host.querySelector('[aria-current="page"]')?.textContent).toBe(
      'Usage',
    );
  }
});

test('leaves the current tab unchanged for clicks that do not select the tab in place', () => {
  const cases = [
    {
      name: 'non-primary button',
      prepare: () => ({ button: 1 }),
    },
    {
      name: 'target _blank',
      prepare: (link) => {
        link.setAttribute('target', '_blank');
        return {};
      },
    },
    {
      name: 'download',
      prepare: (link) => {
        link.setAttribute('download', 'api.html');
        return {};
      },
    },
    {
      name: 'aria-disabled',
      prepare: (link) => {
        link.setAttribute('aria-disabled', 'true');
        return {};
      },
    },
    {
      name: 'missing href',
      prepare: (link) => {
        link.removeAttribute('href');
        return {};
      },
    },
  ];

  for (const { name, prepare } of cases) {
    const host = makeTabBar();
    const api = host.querySelectorAll('a')[2];
    const init = prepare(api);
    const event = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      ...init,
    });
    api.addEventListener('click', (click) => click.preventDefault(), {
      once: true,
    });

    api.dispatchEvent(event);

    expect(api.hasAttribute('aria-current'), name).toBe(false);
    expect(host.querySelector('[aria-current="page"]')?.textContent, name).toBe(
      'Usage',
    );
  }
});

test('ignores links that are not direct children of the tab bar', () => {
  const host = makeTabBar(`
    <a href="#overview">Overview</a>
    <a href="#usage" aria-current="page">Usage</a>
    <span><a href="#api">API</a></span>
  `);
  const nested = host.querySelector('span a');

  nested.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
    }),
  );

  expect(nested.hasAttribute('aria-current')).toBe(false);
  expect(host.querySelector('[aria-current="page"]')?.textContent).toBe(
    'Usage',
  );
});

test('disables transitions under reduced motion', async () => {
  const host = makeTabBar();

  const media = host.shadowRoot.adoptedStyleSheets
    .flatMap((sheet) => [...sheet.cssRules])
    .find(
      (rule) =>
        rule instanceof CSSMediaRule &&
        rule.conditionText.includes('prefers-reduced-motion'),
    );
  expect(media).toBeDefined();
  const rules = [...media.cssRules].map((rule) => rule.cssText).join('\n');
  expect(rules).toContain('::slotted(a)');
  expect(rules).toContain('transition: none');
});

test('collapses when hidden', async () => {
  const host = makeTabBar();
  host.setAttribute('hidden', '');
  await frame();

  expect(getComputedStyle(host).display).toBe('none');
});

test('reuses a declarative shadow root instead of replacing it', () => {
  const container = document.createElement('div');
  container.setHTMLUnsafe(
    '<yk-tab-bar aria-label="Main tabs"><template shadowrootmode="open"><style>:host{--dsd:1px}</style><nav part="nav"><slot></slot></nav></template><a href="#one">One</a><a href="#two" aria-current="page">Two</a></yk-tab-bar>',
  );
  document.body.appendChild(container);
  const host = container.querySelector('yk-tab-bar');
  const nav = navOf(host);

  expect(host.shadowRoot.querySelector('style')).not.toBeNull();
  expect(nav).not.toBeNull();
  expect(host.shadowRoot.adoptedStyleSheets.length).toBe(1);
  expect(host.querySelector('a')?.assignedSlot).not.toBeNull();
  expect(nav?.getAttribute('aria-label')).toBe('Main tabs');
});
