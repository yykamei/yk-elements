// @ts-check
import { afterEach, expect, test, vi } from 'vitest';
import {
  categories,
  components,
  playgroundControl,
  playgroundProperty,
  renderCatalog,
  tokens,
} from '../catalog/catalog.js';

const VARIATIONS = {
  'yk-vstack': 3,
  'yk-hstack': 2,
  'yk-cluster': 15,
  'yk-grid': 2,
  'yk-pad': 4,
  'yk-container': 3,
  'yk-button': 9,
  'yk-link': 6,
  'yk-badge': 7,
  'yk-card': 4,
  'yk-stat': 3,
  'yk-header': 5,
  'yk-header-menu': 4,
  'yk-footer-links': 3,
  'yk-footer': 3,
  'yk-field-list-item': 4,
  'yk-field-list': 4,
  'yk-alert': 6,
  'yk-dialog': 4,
  'yk-progress': 4,
  'yk-pagination': 3,
  'yk-tab-bar': 3,
  'yk-audio': 6,
  'yk-input-text': 9,
  'yk-input-email': 10,
  'yk-input-tel': 9,
  'yk-input-url': 9,
  'yk-input-password': 12,
  'yk-input-search': 9,
  'yk-input-file': 7,
  'yk-input-checkbox': 12,
  'yk-textarea': 9,
  'yk-select': 7,
  'yk-combobox': 7,
  'yk-theme-switcher': 3,
  'yk-soft-nav': 2,
  'yk-scroll-restore': 2,
};

afterEach(() => {
  document.querySelectorAll('iframe').forEach((frame) => {
    frame.remove();
  });
  // Catalog iframes share this document's origin, so a theme picked in one
  // would leak into the next test through localStorage.
  localStorage.removeItem('yk-theme');
  // The scroll-restore demo stores per-URL positions in the shared
  // sessionStorage; clear them so a later test starts from a clean tab.
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith('yk-scroll-restore:')) {
      sessionStorage.removeItem(key);
    }
  }
});

async function fetchHtml(path) {
  const res = await fetch(path);
  expect(res.ok, path).toBe(true);
  return new DOMParser().parseFromString(await res.text(), 'text/html');
}

// A `style` argument keeps the iframe laid out (e.g. for assertion on
// geometry); the default hides it, which is enough for DOM-only assertions.
function loadIframe(path, style = 'display: none') {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.src = path;
    iframe.style.cssText = style;
    iframe.addEventListener('load', () => resolve(iframe));
    iframe.addEventListener('error', () =>
      reject(new Error(`failed to load ${path}`)),
    );
    document.body.appendChild(iframe);
  });
}

// Wide enough to stay above the 56rem breakpoint where .playground
// collapses to one column, and laid out but invisible, so every page
// renders the two-column playground grid and geometry can be measured
// inside the iframe.
function loadLaidOutIframe(path) {
  return loadIframe(
    path,
    'position: absolute; visibility: hidden; width: 1000px; height: 800px;',
  );
}

// Narrow enough to stay below the 56rem breakpoint where the catalog
// collapses to one column, and laid out but invisible, so geometry can be
// measured inside the iframe.
function loadMobileIframe(path) {
  return loadIframe(
    path,
    'position: absolute; visibility: hidden; width: 480px; height: 800px;',
  );
}

const tags = components.map(({ tag }) => tag);

test('every catalog page references the library entry point, stylesheets, and shared chrome', async () => {
  const pages = [
    '/catalog/index.html',
    ...tags.map((tag) => `/catalog/${tag}.html`),
  ];
  for (const path of pages) {
    const doc = await fetchHtml(path);
    expect(
      doc.querySelector('script[type="module"][src="../index.js"]'),
      path,
    ).not.toBeNull();
    expect(
      doc.querySelector('link[rel="stylesheet"][href="../tokens.css"]'),
      path,
    ).not.toBeNull();
    expect(
      doc.querySelector('link[rel="stylesheet"][href="../fouc.css"]'),
      path,
    ).not.toBeNull();
    expect(
      doc.querySelector('script[type="module"][src="./catalog.js"]'),
      path,
    ).not.toBeNull();
    expect(doc.querySelector('[data-sidebar]'), path).not.toBeNull();
    // Every page opts itself into cross-document view transitions by carrying
    // the component's placement, and the module scripts hold the first paint
    // until the JS-rendered chrome exists.
    expect(doc.querySelector('yk-soft-nav'), path).not.toBeNull();
    // The init entry restores the stored theme before the component modules
    // run, so it must come first among the render-blocking scripts.
    const initScript = doc.querySelector(
      'script[type="module"][src="../src/components/yk-theme-init.js"][blocking="render"]',
    );
    expect(initScript, path).not.toBeNull();
    expect(
      initScript.compareDocumentPosition(
        doc.querySelector('script[type="module"][src="../index.js"]'),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
      path,
    ).toBeTruthy();
    expect(
      doc.querySelectorAll('script[type="module"][blocking="render"]').length,
      path,
    ).toBe(3);
  }
});

test('a catalog page adopts the view transition opt-in into its own document', async () => {
  const iframe = await loadIframe('/catalog/yk-button.html');
  await vi.waitFor(() => {
    expect(
      [...iframe.contentDocument.adoptedStyleSheets].flatMap((sheet) =>
        [...sheet.cssRules].map((rule) => rule.cssText),
      ),
    ).toContain('@view-transition { navigation: auto; }');
  });
});

test('the sidebar theme switcher applies and persists the picked theme', async () => {
  const iframe = await loadIframe('/catalog/yk-button.html');
  const doc = iframe.contentDocument;
  const switcher = doc.querySelector('[data-sidebar] yk-theme-switcher');
  expect(switcher).not.toBeNull();

  const radios = [...switcher.shadowRoot.querySelectorAll('input')];
  expect(radios.map((radio) => radio.value)).toEqual([
    'system',
    'light',
    'dark',
  ]);
  radios.find((radio) => radio.value === 'dark').click();

  await vi.waitFor(() => {
    expect(doc.documentElement.dataset.theme).toBe('dark');
  });
  expect(iframe.contentWindow.localStorage.getItem('yk-theme')).toBe('dark');
});

test('navigating to the overview lands on one document with the transition opt-in', async () => {
  // The overview is the only page whose `.html` URL some static servers
  // rewrite with a redirect, which the in-page normalization would then
  // compound into a second, unpainted document load: the flicker. Clicking
  // the sidebar link must land on the directory URL in a single document.
  const iframe = await loadIframe('/catalog/yk-button.html');
  const doc = iframe.contentDocument;
  const overview = [...doc.querySelectorAll('nav a')].find(
    (link) => link.textContent.trim() === 'Overview',
  );
  expect(overview, 'sidebar Overview link').toBeDefined();
  expect(overview.getAttribute('href')).toBe('./');
  overview.click();

  // The URL flip proves the new document committed; the adopted-sheet check
  // then reads the destination document, not the originating one.
  await vi.waitFor(() => {
    expect(iframe.contentWindow.location.pathname).toBe('/catalog/');
  });
  await vi.waitFor(() => {
    expect(
      [...iframe.contentDocument.adoptedStyleSheets].flatMap((sheet) =>
        [...sheet.cssRules].map((rule) => rule.cssText),
      ),
    ).toContain('@view-transition { navigation: auto; }');
  });
  // Zero redirects pins the headline claim: the destination document was
  // fetched in the same navigation the click started.
  expect(
    iframe.contentWindow.performance.getEntriesByType('navigation')[0]
      .redirectCount,
  ).toBe(0);
  expect(iframe.contentDocument.querySelector('.brand')).not.toBeNull();
});

test('landing page declares the overview layout with a landing container', async () => {
  const doc = await fetchHtml('/catalog/index.html');
  expect(doc.querySelector('[data-landing]')).not.toBeNull();
  expect(doc.querySelector('[data-tokens]')).not.toBeNull();
});

test('bare /catalog URL is normalized to the trailing-slash form', async () => {
  const iframe = await loadIframe('/catalog');
  // The load event can fire before the redirect replaces the document and
  // the module scripts render the shared chrome, so wait for the chrome
  // itself instead of asserting right after the navigation settles.
  await vi.waitFor(() => {
    expect(
      iframe.contentDocument.querySelector('.brand')?.textContent.trim(),
    ).toBe('yk-elements');
  });
  expect(iframe.contentWindow.location.pathname.endsWith('/')).toBe(true);
  expect(
    iframe.contentDocument.querySelectorAll('nav a').length,
  ).toBeGreaterThan(0);
});

// The dev server answers a bare /catalog request with the site root (its SPA
// fallback), so the catalog page's own redirect script never runs for an
// iframe load there. Exercising the shipped script against a stubbed location
// tests the exact source that browsers run on a server without that fallback.
async function catalogRedirectTargets(location) {
  const doc = await fetchHtml('/catalog/index.html');
  const script = [...doc.querySelectorAll('head script')].find(
    (element) => !element.src,
  );
  expect(script?.textContent, 'inline redirect script').toContain(
    'location.replace',
  );
  const replaced = [];
  new Function('location', script.textContent)({
    ...location,
    replace: (target) => replaced.push(target),
  });
  return replaced;
}

test('the bare-URL redirect builds an origin-pinned trailing-slash target', async () => {
  const cases = [
    { pathname: '/catalog', search: '', hash: '', target: '/catalog/' },
    { pathname: 'catalog', search: '', hash: '', target: '/catalog/' },
    {
      pathname: '//evil.example/catalog',
      search: '?x=1',
      hash: '#frag',
      target: '/evil.example/catalog/?x=1#frag',
    },
    {
      pathname: '///evil.example/catalog',
      search: '',
      hash: '',
      target: '/evil.example/catalog/',
    },
  ];
  for (const { pathname, search, hash, target } of cases) {
    const replaced = await catalogRedirectTargets({
      origin: 'https://example.test',
      pathname,
      search,
      hash,
    });

    expect(replaced, pathname).toEqual([`https://example.test${target}`]);
  }
});

test('the bare-URL redirect leaves a trailing-slash or .html URL alone', async () => {
  const trailing = await catalogRedirectTargets({
    origin: 'https://example.test',
    pathname: '/catalog/',
    search: '?x=1',
    hash: '#frag',
  });
  const html = await catalogRedirectTargets({
    origin: 'https://example.test',
    pathname: '/catalog/index.html',
    search: '?x=1',
    hash: '#frag',
  });

  expect(trailing).toEqual([]);
  expect(html).toEqual([]);
});

test('each component page declares its component and lists its variations', async () => {
  for (const { tag } of components) {
    const variations = VARIATIONS[tag];
    expect(variations, tag).toBeDefined();
    const doc = await fetchHtml(`/catalog/${tag}.html`);
    expect(doc.body.dataset.component).toBe(tag);
    expect(doc.querySelector('[data-component-header]')).not.toBeNull();
    expect(doc.querySelectorAll('figure').length).toBe(variations);
  }
});

test('the yk-input-search catalog shows the decorative icon and describes it', async () => {
  const iframe = await loadIframe('/catalog/yk-input-search.html');
  const doc = iframe.contentDocument;
  const host = /** @type {HTMLElement} */ (
    doc.querySelector('figure yk-input-search')
  );

  await vi.waitFor(() => {
    expect(
      host.shadowRoot?.querySelector('[part="search-icon"]'),
    ).not.toBeNull();
  });

  const header = doc.querySelector('[data-component-header]');
  await vi.waitFor(() => {
    expect(header?.textContent).toContain('magnifying-glass icon');
  });
});

test('the yk-tab-bar catalog switches the current tab when a tab is selected', async () => {
  const iframe = await loadIframe('/catalog/yk-tab-bar.html');
  const doc = iframe.contentDocument;
  const host = doc.querySelector('figure yk-tab-bar');
  const tabs = [...host.querySelectorAll('a')];
  expect(host.querySelector('[aria-current="page"]')).toBeNull();

  tabs[2].click();

  expect(tabs[2].getAttribute('aria-current')).toBe('page');
  expect(host.querySelectorAll('[aria-current="page"]').length).toBe(1);
});

test('the yk-soft-nav page omits the playground and interface sections', async () => {
  const doc = await fetchHtml('/catalog/yk-soft-nav.html');
  expect(doc.querySelector('[data-playground]')).toBeNull();
  expect(doc.querySelector('[data-interface]')).toBeNull();
});

test('the yk-scroll-restore page links the pagination and detail demos', async () => {
  const doc = await fetchHtml('/catalog/yk-scroll-restore.html');
  expect(doc.querySelector('yk-scroll-restore')).not.toBeNull();
  expect(doc.querySelector('a[href="?page=2"]')).not.toBeNull();
  expect(doc.querySelector('#back-to-list')).not.toBeNull();
  expect(
    doc.querySelector('a[href="./yk-scroll-restore.html"]'),
  ).not.toBeNull();
  expect(doc.querySelector('[data-items]')).not.toBeNull();
});

test('the yk-scroll-restore page keeps the list position across page and detail visits', async () => {
  const frame = await loadLaidOutIframe('/catalog/yk-scroll-restore.html');
  const win = frame.contentWindow;
  const doc = () => frame.contentDocument;
  const page = () => doc().querySelector('[data-page]')?.textContent.trim();
  const listShown = () => doc().querySelector('[data-list]')?.hidden === false;

  await vi.waitFor(() => expect(page()).toBe('1'));

  const scrollTo = async (wanted) => {
    const limit = Math.max(
      0,
      doc().documentElement.scrollHeight - win.innerHeight,
    );
    const target = Math.min(wanted, limit);
    win.scrollTo(0, target);
    await vi.waitFor(() => expect(win.scrollY).toBe(target));
    // Let the component's rAF-throttled save record the position.
    await new Promise((resolve) =>
      win.requestAnimationFrame(() => win.requestAnimationFrame(resolve)),
    );
    return target;
  };

  const go = async (selector, marker) => {
    doc().querySelector(selector).click();
    await vi.waitFor(() => expect(marker()).toBe(true));
  };

  const listTop = await scrollTo(900);
  await go('#page-2', () => page() === '2');
  // Both pages share the demo's storage-key attribute, so page 2 restores the
  // position saved on page 1.
  await vi.waitFor(() => expect(win.scrollY).toBeCloseTo(listTop, 0));

  const secondTop = await scrollTo(700);
  await go('#page-1', () => page() === '1' && listShown());
  await vi.waitFor(() => expect(win.scrollY).toBeCloseTo(secondTop, 0));

  await go('#page-2', () => page() === '2');
  await vi.waitFor(() => expect(win.scrollY).toBeCloseTo(secondTop, 0));

  const detailTop = await scrollTo(600);
  await go(
    '#detail-1',
    () =>
      doc().querySelector('[data-detail-title]')?.textContent.trim() ===
      'Item 1',
  );
  await go('#back-to-list', listShown);
  await vi.waitFor(() => expect(win.scrollY).toBeCloseTo(detailTop, 0));
});

test('every component declares a known category', () => {
  const names = categories.map(({ name }) => name);
  expect(names).toEqual(['Layout', 'Components']);
  for (const { tag, category } of components) {
    expect(names, tag).toContain(category);
  }
  expect(categories.flatMap(({ components: group }) => group)).toEqual(
    components,
  );
});

const CONTROL_KINDS = ['boolean', 'select', 'text'];

test('every attribute declares a valid playground control', () => {
  for (const { tag, attributes } of components) {
    for (const { name, control, options, sensitive } of attributes) {
      const label = `${tag} ${name}`;
      expect(CONTROL_KINDS, label).toContain(control);
      if (control === 'select') {
        expect(Array.isArray(options) && options.length > 0, label).toBe(true);
      }
      if (sensitive) {
        expect(control, label).toBe('text');
      }
    }
  }
});

test('every component declares playground content', () => {
  for (const { tag, playground } of components) {
    expect(typeof playground?.content, tag).toBe('string');
  }
});

test('attribute and CSS custom property names are safe identifiers', () => {
  const attributeName = /^[a-z][a-z0-9-]*$/;
  const propertyName = /^--[a-z][a-z0-9-]*$/;
  for (const { tag, attributes, cssProperties } of components) {
    for (const { name } of attributes) {
      const label = `${tag} ${name}`;
      expect(attributeName.test(name), label).toBe(true);
      expect(/^on/i.test(name), label).toBe(false);
      expect(name, label).not.toBe('style');
    }
    for (const { name } of cssProperties) {
      expect(propertyName.test(name), `${tag} ${name}`).toBe(true);
    }
  }
});

test('metadata interpolated into HTML is plain text', () => {
  const plain = (value) => !/[<>"]/.test(value);
  for (const { tag, description, attributes, cssProperties } of components) {
    expect(plain(description), `${tag} description`).toBe(true);
    for (const {
      name,
      description: attributeDescription,
      default: fallback,
      options = [],
    } of attributes) {
      const label = `${tag} ${name}`;
      expect(typeof fallback, label).toBe('string');
      expect(plain(attributeDescription), label).toBe(true);
      if (fallback !== 'unset') {
        expect(plain(fallback), label).toBe(true);
      }
      for (const option of options) {
        expect(typeof option, label).toBe('string');
        expect(plain(option), `${label} ${option}`).toBe(true);
      }
    }
    for (const {
      name,
      description: propertyDescription,
      default: fallback,
    } of cssProperties) {
      expect(typeof fallback, `${tag} ${name}`).toBe('string');
      expect(plain(fallback), `${tag} ${name}`).toBe(true);
      expect(plain(propertyDescription), `${tag} ${name}`).toBe(true);
    }
  }
});

test('playground control templates escape metadata values', () => {
  const html = playgroundControl({
    name: 'x"y',
    control: 'text',
    default: '"><img src=x onerror=alert(1)>',
    description: '',
  });
  expect(html).not.toContain('<img');
  expect(html).toContain('data-playground-attribute="x&quot;y"');
  expect(html).toContain(
    'placeholder="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;"',
  );
});

test('playground select templates escape metadata options', () => {
  const html = playgroundControl({
    name: 'variant',
    control: 'select',
    default: '</option><img src=x onerror=alert(1)>',
    options: ['"><img src=x>'],
    description: '',
  });
  expect(html).not.toContain('<img');
  expect(html).toContain('value="&quot;&gt;&lt;img src=x&gt;"');
});

test('playground property templates escape metadata values', () => {
  const html = playgroundProperty({
    name: '--x"y',
    default: '"><img src=x>',
    description: '',
  });
  expect(html).not.toContain('<img');
  expect(html).toContain('data-playground-property="--x&quot;y"');
});

async function loadPlayground(tag) {
  const iframe = await loadIframe(`/catalog/${tag}.html`);
  const doc = iframe.contentDocument;
  return { iframe, doc, section: doc.querySelector('[data-playground]') };
}

function setInput(control, value) {
  if (control.type === 'checkbox') {
    control.checked = value;
  } else {
    control.value = value;
  }
  control.dispatchEvent(new Event('input', { bubbles: true }));
}

function setControl(section, name, value) {
  setInput(
    section.querySelector(`[data-playground-attribute="${name}"]`),
    value,
  );
}

function setProperty(section, name, value) {
  setInput(
    section.querySelector(`[data-playground-property="${name}"]`),
    value,
  );
}

const codeOf = (section) =>
  section.querySelector('[data-playground-code]').textContent;

function parseCode(code) {
  const template = document.createElement('template');
  template.innerHTML = code;
  return template.content.firstElementChild;
}

test('representative component pages render a playground with one control per attribute', async () => {
  // One page per control-kind branch of the shared template: yk-vstack has
  // no attributes at all, yk-button covers select and boolean controls, and
  // yk-input-password covers text, sensitive, and select controls.
  const sampleTags = ['yk-vstack', 'yk-button', 'yk-input-password'];
  for (const tag of sampleTags) {
    const { attributes } = components.find((known) => known.tag === tag);
    const { section } = await loadPlayground(tag);
    expect(section, tag).not.toBeNull();

    const preview = section.querySelector('[data-playground-preview] > *');
    expect(preview, tag).not.toBeNull();
    expect(preview.tagName, tag).toBe(tag.toUpperCase());

    const controls = section.querySelectorAll('[data-playground-attribute]');
    expect(controls.length, tag).toBe(attributes.length);
    for (const { name, control, sensitive } of attributes) {
      const label = `${tag} ${name}`;
      const element = section.querySelector(
        `[data-playground-attribute="${name}"]`,
      );
      expect(element, label).not.toBeNull();
      if (control === 'boolean') {
        expect(element.type, label).toBe('checkbox');
      } else if (control === 'select') {
        expect(element.tagName, label).toBe('SELECT');
      } else {
        expect(element.tagName, label).toBe('INPUT');
        expect(element.type, label).toBe(sensitive ? 'password' : 'text');
      }
    }
  }
});

test('the playground previews the initial generated code', async () => {
  const { section } = await loadPlayground('yk-button');
  expect(codeOf(section)).toBe('<yk-button>Button</yk-button>');
});

test('layout playground content renders as indented demo items', async () => {
  const { section } = await loadPlayground('yk-vstack');
  expect(codeOf(section)).toBe(
    '<yk-vstack>\n  <p class="demo-item">First item</p>\n  <p class="demo-item">Second item</p>\n  <p class="demo-item">Third item</p>\n</yk-vstack>',
  );
  expect(
    section.querySelectorAll('[data-playground-preview] .demo-item').length,
  ).toBe(3);
});

test('a select control sets its attribute and updates the generated code', async () => {
  const { section } = await loadPlayground('yk-button');
  const host = section.querySelector('[data-playground-preview] > *');
  setControl(section, 'variant', 'primary');
  expect(host.getAttribute('variant')).toBe('primary');
  expect(codeOf(section)).toBe(
    '<yk-button variant="primary">Button</yk-button>',
  );

  setControl(section, 'variant', '');
  expect(host.hasAttribute('variant')).toBe(false);
});

test('a boolean control toggles a bare attribute in the generated code', async () => {
  const { section } = await loadPlayground('yk-button');
  const host = section.querySelector('[data-playground-preview] > *');
  setControl(section, 'disabled', true);
  expect(host.hasAttribute('disabled')).toBe(true);
  expect(codeOf(section)).toBe('<yk-button disabled>Button</yk-button>');

  setControl(section, 'disabled', false);
  expect(host.hasAttribute('disabled')).toBe(false);
  expect(codeOf(section)).toBe('<yk-button>Button</yk-button>');
});

test('a text control sets its attribute and escapes the generated code', async () => {
  const { section } = await loadPlayground('yk-input-text');
  const host = section.querySelector('[data-playground-preview] > *');
  setControl(section, 'placeholder', 'a&b<c>d"e');
  expect(host.getAttribute('placeholder')).toBe('a&b<c>d"e');

  const code = codeOf(section);
  expect(code).toBe(
    '<yk-input-text placeholder="a&amp;b&lt;c&gt;d&quot;e"></yk-input-text>',
  );
  expect(code).not.toContain('a&b<c>d"e');
});

test('generated code lists attributes in metadata order', async () => {
  const { section } = await loadPlayground('yk-input-text');
  setControl(section, 'name', 'email');
  setControl(section, 'placeholder', 'you@example.com');
  expect(codeOf(section)).toBe(
    '<yk-input-text placeholder="you@example.com" name="email"></yk-input-text>',
  );
});

test('playground rebuilds a component that removes itself', async () => {
  const { iframe, section } = await loadPlayground('yk-alert');
  setControl(section, 'dismissible', true);

  const preview = section.querySelector('[data-playground-preview]');
  preview
    .querySelector('yk-alert')
    .shadowRoot.querySelector('[part="dismiss"]')
    .click();
  await new Promise((resolve) =>
    iframe.contentWindow.requestAnimationFrame(resolve),
  );

  const rebuilt = preview.querySelector('yk-alert');
  expect(rebuilt).not.toBeNull();
  expect(rebuilt.hasAttribute('dismissible')).toBe(true);
});

test('playground follows a dialog that closes itself', async () => {
  const { section } = await loadPlayground('yk-dialog');
  setControl(section, 'open', true);
  const dialog = section.querySelector('[data-playground-preview] yk-dialog');
  expect(dialog.open).toBe(true);

  const closed = new Promise((resolve) =>
    dialog.addEventListener('yk-dialog-close', resolve, { once: true }),
  );
  dialog.close();
  await closed;

  const openControl = section.querySelector(
    '[data-playground-attribute="open"]',
  );
  expect(openControl.checked).toBe(false);
  expect(parseCode(codeOf(section)).hasAttribute('open')).toBe(false);

  // The next control interaction must not reopen the dialog.
  setControl(section, 'closedby', 'none');
  expect(dialog.open).toBe(false);
});

test('playground follows a header toggle that changes open', async () => {
  const { iframe, section } = await loadPlayground('yk-header');
  const openControl = section.querySelector(
    '[data-playground-attribute="open"]',
  );
  const host = section.querySelector('[data-playground-preview] yk-header');
  expect(openControl.checked).toBe(false);

  host.shadowRoot.querySelector('[part="toggle"]').click();
  await new Promise((resolve) =>
    iframe.contentWindow.requestAnimationFrame(resolve),
  );

  expect(openControl.checked).toBe(true);
  expect(parseCode(codeOf(section)).hasAttribute('open')).toBe(true);

  // The next control interaction must keep the state the preview set.
  setControl(section, 'nav-label', 'Primary');
  expect(host.hasAttribute('open')).toBe(true);
});

test('mobile playground shows the preview first and keeps it sticky', async () => {
  // yk-input-file has the longest property list, the worst case for the
  // preview being pushed below the fold.
  const iframe = await loadMobileIframe('/catalog/yk-input-file.html');
  const doc = iframe.contentDocument;
  const preview = doc.querySelector('[data-playground-preview]');
  const stage = doc.querySelector('[data-playground-stage]');
  const panel = doc.querySelector('[data-playground-panel]');
  expect(getComputedStyle(preview).position).toBe('sticky');
  const previewTop = preview.getBoundingClientRect().top;
  const stageTop = stage.getBoundingClientRect().top;
  const panelTop = panel.getBoundingClientRect().top;
  expect(previewTop, 'preview above stage').toBeLessThan(stageTop);
  expect(stageTop, 'stage above controls panel').toBeLessThan(panelTop);

  // Sticky pinning: after scrolling past the header, the preview stays at
  // the viewport top while the controls panel keeps moving up.
  iframe.contentWindow.scrollTo(0, 800);
  expect(preview.getBoundingClientRect().top, 'preview pinned').toBeLessThan(1);
  expect(
    panel.getBoundingClientRect().top,
    'panel scrolled under the preview',
  ).toBeLessThan(previewTop);
});

test('desktop playground keeps the generated code next to its preview', async () => {
  // yk-input-file has the longest controls panel, the worst case for a
  // row-spanning panel inflating the preview and stage rows apart.
  const iframe = await loadLaidOutIframe('/catalog/yk-input-file.html');
  const doc = iframe.contentDocument;
  const preview = doc
    .querySelector('[data-playground-preview]')
    .getBoundingClientRect();
  const stage = doc
    .querySelector('[data-playground-stage]')
    .getBoundingClientRect();
  const panel = doc
    .querySelector('[data-playground-panel]')
    .getBoundingClientRect();

  // The gap assertion only means anything while the panel is taller than the
  // preview+code column: that is when a row-spanning panel would distribute
  // its excess height into both rows. Guard the precondition so the test
  // fails loudly if a shorter panel ever stops exercising the regression.
  const viewTop = Math.min(preview.top, stage.top);
  const viewBottom = Math.max(preview.bottom, stage.bottom);
  expect(
    panel.height,
    'panel taller than the preview and code column',
  ).toBeGreaterThan(viewBottom - viewTop);

  // The code lands in the preview's column (a different failure mode than the
  // gap check) and follows it closely, so the panel cannot open a gap.
  expect(stage.left, 'stage shares the preview column').toBeCloseTo(
    preview.left,
    0,
  );
  expect(
    stage.top - preview.bottom,
    'gap between preview and generated code',
  ).toBeLessThanOrEqual(24);
});

test('mobile keeps the nav at the top behind a hamburger toggle', async () => {
  const iframe = await loadMobileIframe('/catalog/yk-button.html');
  const doc = iframe.contentDocument;
  const toggle = doc.querySelector('[data-nav-toggle]');
  const nav = doc.querySelector('nav');

  // The nav stays at the top of the page, above the main content.
  const toggleTop = toggle.getBoundingClientRect().top;
  expect(toggleTop, 'toggle above main').toBeLessThan(
    doc.querySelector('main').getBoundingClientRect().top,
  );
  expect(
    toggle.compareDocumentPosition(doc.querySelector('main')),
    'toggle precedes main in DOM',
  ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

  // The toggle is a real button exposing expanded state to assistive tech.
  expect(toggle.tagName).toBe('BUTTON');
  expect(toggle.getAttribute('aria-controls')).toBe(nav.id);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');

  // The nav starts collapsed and expands on toggle, with aria-expanded
  // mirroring the same bit the CSS keys off.
  expect(getComputedStyle(nav).display).toBe('none');
  toggle.click();
  expect(getComputedStyle(nav).display).not.toBe('none');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  toggle.click();
  expect(getComputedStyle(nav).display).toBe('none');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');

  // The desktop layout keeps the nav permanently visible in its left column.
  const desktop = await loadLaidOutIframe('/catalog/yk-button.html');
  const desktopDoc = desktop.contentDocument;
  expect(getComputedStyle(desktopDoc.querySelector('nav')).display).not.toBe(
    'none',
  );
  expect(
    desktopDoc.querySelector('aside').getBoundingClientRect().right,
    'sidebar beside main',
  ).toBeLessThanOrEqual(
    desktopDoc.querySelector('main').getBoundingClientRect().left + 0.5,
  );
  expect(
    desktopDoc.querySelector('main').getBoundingClientRect().left -
      desktopDoc.querySelector('aside').getBoundingClientRect().right,
    'space between sidebar and main',
  ).toBeGreaterThan(0);
});

test('playground fieldsets never overflow the panel column into the stage', async () => {
  // The UA stylesheet gives fieldset min-width: min-content, which would
  // keep the Attributes fieldset wider than its grid column and let it
  // render under the stage column. yk-input-text is representative of the
  // pages whose fieldsets hold the wide text controls where the overflow
  // showed itself.
  const iframe = await loadLaidOutIframe('/catalog/yk-input-text.html');
  const doc = iframe.contentDocument;
  const panel = doc.querySelector('[data-playground-panel]');
  const panelRight = panel.getBoundingClientRect().right;
  for (const fieldset of panel.querySelectorAll('fieldset')) {
    expect(
      fieldset.getBoundingClientRect().right,
      'fieldset',
    ).toBeLessThanOrEqual(panelRight + 0.5);
  }
});

test('reset restores the initial playground state', async () => {
  for (const tag of ['yk-button', 'yk-input-text']) {
    const component = components.find((known) => known.tag === tag);
    const { section } = await loadPlayground(tag);
    const host = section.querySelector('[data-playground-preview] > *');
    const initial = codeOf(section);

    const inputs = section.querySelectorAll(
      '[data-playground-attribute], [data-playground-property]',
    );
    for (const control of inputs) {
      setInput(control, control.type === 'checkbox' ? true : 'x');
    }
    expect(codeOf(section), tag).not.toBe(initial);

    section.querySelector('[data-playground-reset]').click();

    for (const { name } of component.attributes) {
      expect(host.hasAttribute(name), `${tag} ${name}`).toBe(false);
    }
    // Clearing the last custom property leaves an empty style attribute in
    // Chromium; assert the declaration itself is empty, not the attribute.
    expect(host.style.cssText, tag).toBe('');
    expect(codeOf(section), tag).toBe(initial);
    for (const control of inputs) {
      if (control.type === 'checkbox') {
        expect(control.checked, tag).toBe(false);
      } else {
        expect(control.value, tag).toBe('');
      }
    }
  }
});

test('copy writes the generated code to the clipboard', async () => {
  const { iframe, section } = await loadPlayground('yk-button');
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(iframe.contentWindow.navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });

  section.querySelector('[data-playground-copy]').click();

  await vi.waitFor(() => {
    expect(writeText).toHaveBeenCalledWith('<yk-button>Button</yk-button>');
  });
});

test('representative component pages render one control per CSS custom property', async () => {
  // One page per property-family of the shared template: yk-vstack for the
  // layout components, yk-button for the buttonFace properties, yk-badge
  // for its own family, and yk-input-file as a superset of the inputFace
  // properties with its own additions on top.
  const sampleTags = ['yk-vstack', 'yk-button', 'yk-badge', 'yk-input-file'];
  for (const tag of sampleTags) {
    const { cssProperties } = components.find((known) => known.tag === tag);
    const { section } = await loadPlayground(tag);
    const controls = section.querySelectorAll('[data-playground-property]');
    expect(controls.length, tag).toBe(cssProperties.length);
    for (const { name } of cssProperties) {
      const control = section.querySelector(
        `[data-playground-property="${name}"]`,
      );
      expect(control, `${tag} ${name}`).not.toBeNull();
      expect(control.type, `${tag} ${name}`).toBe('text');
    }
  }
});

test('a CSS custom property control updates the preview style and code', async () => {
  const { section } = await loadPlayground('yk-vstack');
  const host = section.querySelector('[data-playground-preview] > *');

  setProperty(section, '--yk-vstack-gap', '2rem');
  expect(host.style.getPropertyValue('--yk-vstack-gap')).toBe('2rem');
  expect(codeOf(section)).toContain('style="--yk-vstack-gap: 2rem"');

  setProperty(section, '--yk-vstack-gap', '');
  expect(host.style.getPropertyValue('--yk-vstack-gap')).toBe('');
  expect(codeOf(section)).not.toContain('style=');
});

test('generated code joins the CSS custom properties in metadata order', async () => {
  const { section } = await loadPlayground('yk-hstack');
  setProperty(section, '--yk-hstack-gap', '2rem');
  setProperty(section, '--yk-hstack-align', 'center');
  expect(codeOf(section)).toContain(
    'style="--yk-hstack-align: center; --yk-hstack-gap: 2rem"',
  );
});

test('generated code escapes CSS custom property values', async () => {
  const { section } = await loadPlayground('yk-vstack');
  setProperty(section, '--yk-vstack-gap', 'a&b<c>d"e');
  expect(codeOf(section)).toContain(
    'style="--yk-vstack-gap: a&amp;b&lt;c&gt;d&quot;e"',
  );
});

test('generated code round-trips entity references without double-escaping', async () => {
  const { section } = await loadPlayground('yk-input-text');
  setControl(section, 'placeholder', '&quot;');
  const code = codeOf(section);
  expect(code).toContain('placeholder="&amp;quot;"');
  expect(parseCode(code).getAttribute('placeholder')).toBe('&quot;');
});

test('the password playground masks its value control and omits it from the generated code', async () => {
  const { section } = await loadPlayground('yk-input-password');
  const host = section.querySelector('[data-playground-preview] > *');
  const control = section.querySelector('[data-playground-attribute="value"]');
  expect(control.type).toBe('password');

  setInput(control, 'mistyped-secret');
  expect(host.hasAttribute('value')).toBe(true);
  expect(codeOf(section)).toBe('<yk-input-password></yk-input-password>');

  setInput(control, '');
  expect(host.hasAttribute('value')).toBe(false);
});

const INJECTION = '"><img src=x onerror=alert(1)>';

test('user values never inject markup into the preview or generated code', async () => {
  // One page per branch of the injection handling: yk-button skips its
  // checkbox and select controls, yk-input-text covers plain text
  // attributes, yk-input-password covers sensitive attributes, and
  // yk-vstack covers CSS custom properties.
  const sampleTags = [
    'yk-button',
    'yk-input-text',
    'yk-input-password',
    'yk-vstack',
  ];
  for (const tag of sampleTags) {
    const { section } = await loadPlayground(tag);
    const preview = section.querySelector('[data-playground-preview]');
    const controls = section.querySelectorAll(
      '[data-playground-attribute], [data-playground-property]',
    );
    for (const control of controls) {
      if (control.type === 'checkbox' || control.tagName === 'SELECT') {
        continue;
      }
      setInput(control, INJECTION);
      expect(preview.querySelectorAll('img').length, tag).toBe(0);

      const reparsed = parseCode(codeOf(section));
      expect(reparsed.querySelectorAll('img').length, tag).toBe(0);
      expect(
        reparsed.getAttributeNames().some((name) => /^on/i.test(name)),
        tag,
      ).toBe(false);

      const attribute = control.dataset.playgroundAttribute;
      if (attribute !== undefined) {
        const sensitive = components
          .find((known) => known.tag === tag)
          ?.attributes.find((meta) => meta.name === attribute)?.sensitive;
        if (sensitive) {
          expect(
            reparsed.getAttribute(attribute),
            `${tag} ${attribute}`,
          ).toBeNull();
        } else {
          expect(reparsed.getAttribute(attribute), `${tag} ${attribute}`).toBe(
            INJECTION,
          );
        }
      } else {
        const property = control.dataset.playgroundProperty;
        expect(
          reparsed.style.getPropertyValue(property),
          `${tag} ${property}`,
        ).toBe(INJECTION);
      }

      setInput(control, '');
    }
  }
});

test('metadata never injects markup into the rendered catalog chrome', () => {
  const container = document.createElement('div');
  container.innerHTML = `
    <aside data-sidebar></aside>
    <header data-component-header></header>
    <div data-landing></div>
    <section data-interface></section>
    <section data-tokens></section>
  `;
  document.body.append(container);

  const fakeComponent = {
    tag: 'yk-security-test',
    category: 'Security',
    description: INJECTION,
    playground: { content: '' },
    cssProperties: [
      {
        name: '--yk-security-test',
        default: INJECTION,
        description: INJECTION,
      },
    ],
    attributes: [
      {
        name: 'title',
        control: 'text',
        default: INJECTION,
        description: INJECTION,
      },
    ],
  };
  const fakeCategory = { name: INJECTION, components: [fakeComponent] };
  const fakeToken = {
    name: '--yk-security-test',
    value: INJECTION,
    description: INJECTION,
  };
  const previousComponent = document.body.dataset.component;
  components.push(fakeComponent);
  categories.push(fakeCategory);
  tokens.push(fakeToken);
  document.body.dataset.component = fakeComponent.tag;

  try {
    renderCatalog();

    expect(container.querySelectorAll('img').length).toBe(0);
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.innerHTML).not.toContain('<img');
    expect(container.textContent).toContain(INJECTION);
  } finally {
    if (previousComponent === undefined) {
      delete document.body.dataset.component;
    } else {
      document.body.dataset.component = previousComponent;
    }
    components.pop();
    categories.pop();
    tokens.pop();
    container.remove();
  }
});

test('landing page groups cards into one section per category', async () => {
  const iframe = await loadIframe('/catalog/index.html');
  const doc = iframe.contentDocument;
  const sections = [...doc.querySelectorAll('[data-landing] > section')];
  expect(
    sections.map((section) => section.querySelector('h2').textContent.trim()),
  ).toEqual(categories.map(({ name }) => name));

  for (const [index, { name, components: group }] of categories.entries()) {
    const cards = [...sections[index].querySelectorAll('a')];
    expect(cards.length, name).toBe(group.length);
    expect(
      cards.map((card) => card.getAttribute('href')),
      name,
    ).toEqual(group.map(({ tag }) => `./${tag}.html`));
  }
  expect(doc.querySelectorAll('[data-landing] h3').length).toBe(
    components.length,
  );
});

test('landing page renders the sidebar grouped by category and one card per component', async () => {
  const iframe = await loadIframe('/catalog/index.html');
  const doc = iframe.contentDocument;
  expect(doc.querySelector('.brand').textContent.trim()).toBe('yk-elements');
  // Overview and brand target the directory URL: navigating to an
  // `index.html` URL can trip a server-side rewrite and a second document
  // load, which is what the soft navigation must avoid.
  expect(doc.querySelector('.brand').getAttribute('href')).toBe('./');
  expect(
    doc.querySelector('nav a[aria-current="page"]').getAttribute('href'),
  ).toBe('./');

  const groups = [...doc.querySelectorAll('nav section')].map((section) => ({
    name: section.querySelector('h2').textContent.trim(),
    labels: [...section.querySelectorAll('a')].map((link) =>
      link.textContent.trim(),
    ),
  }));
  expect(groups).toEqual(
    categories.map(({ name, components: group }) => ({
      name,
      labels: group.map(({ tag }) => `<${tag}>`),
    })),
  );

  const labels = [...doc.querySelectorAll('nav a')].map((link) =>
    link.textContent.trim(),
  );
  expect(labels).toEqual(['Overview', ...tags.map((tag) => `<${tag}>`)]);
  expect(doc.querySelectorAll('[data-landing] a').length).toBe(
    components.length,
  );
  expect(
    doc.querySelector('nav a[aria-current="page"]').textContent.trim(),
  ).toBe('Overview');
});

test('landing and representative component pages dogfood the library components', async () => {
  const landing = await loadIframe('/catalog/index.html');
  const landingDoc = landing.contentDocument;
  expect(landingDoc.querySelector('[data-landing]').tagName).toBe('YK-VSTACK');
  expect(landingDoc.querySelectorAll('[data-landing] yk-grid').length).toBe(
    categories.length,
  );
  expect(landingDoc.querySelector('[data-sidebar] yk-vstack')).not.toBeNull();
  expect(landingDoc.querySelector('[data-landing] a yk-vstack')).not.toBeNull();
  expect(landingDoc.querySelector('[data-tokens] yk-vstack')).not.toBeNull();

  // The per-page chrome comes from one shared template; yk-button and
  // yk-input-file are representative pages.
  for (const tag of ['yk-button', 'yk-input-file']) {
    const iframe = await loadIframe(`/catalog/${tag}.html`);
    const doc = iframe.contentDocument;
    expect(
      doc.querySelector('[data-component-header] yk-vstack'),
    ).not.toBeNull();
    expect(doc.querySelector('[data-interface] yk-vstack')).not.toBeNull();
    const variations = [...doc.querySelectorAll('figure')];
    expect(variations.length).toBeGreaterThan(0);
    for (const variation of variations) {
      expect(variation.querySelector('yk-pad').tagName).toBe('YK-PAD');
    }
  }
});

test('representative component pages render the sidebar with their own entry active and a header', async () => {
  // aria-current and the header come from one shared template; a layout
  // page and an input page are representative.
  for (const tag of ['yk-vstack', 'yk-input-file']) {
    const iframe = await loadIframe(`/catalog/${tag}.html`);
    const doc = iframe.contentDocument;
    expect(
      doc.querySelector('nav a[aria-current="page"]').textContent.trim(),
      tag,
    ).toBe(`<${tag}>`);
    expect(
      doc.querySelector('[data-component-header] h1').textContent.trim(),
      tag,
    ).toBe(`<${tag}>`);
    expect(doc.querySelector('.description').textContent.trim(), tag).not.toBe(
      '',
    );
    expect(doc.querySelector('[data-landing]'), tag).toBeNull();
  }
});

test('overview page renders the design tokens section', async () => {
  const iframe = await loadIframe('/catalog/index.html');
  const doc = iframe.contentDocument;
  const section = doc.querySelector('[data-tokens]');
  expect(section).not.toBeNull();

  const rows = [...section.querySelectorAll('tbody tr')];
  expect(rows.length).toBe(tokens.length);

  const names = rows.map((row) =>
    row.querySelector('.property-name').textContent.trim(),
  );
  for (const { name } of tokens) {
    expect(names).toContain(name);
  }

  const ids = rows.map((row) => row.querySelector('.property-name').id);
  expect(ids).toEqual(tokens.map(({ name }) => name.slice(2)));
});

/**
 * The token anchors a default value should produce, matched the way the
 * catalog's linker matches: one left-to-right pass over the longest names
 * first, so a token whose name prefixes another (e.g. --yk-color-text inside
 * --yk-color-text-muted) is not counted twice. Deliberately independent of
 * linkTokens so the rendered interface is checked against the metadata.
 */
function linkedTokenAnchors(text) {
  const names = tokens
    .map(({ name }) => name)
    .sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
    'g',
  );
  return [...text.matchAll(pattern)].map((match) => `./#${match[0].slice(2)}`);
}

test('representative component pages render their declared interface', async () => {
  // Token-link counting depends on the default values: yk-vstack has a
  // single token reference, yk-button references several tokens, and
  // yk-input-file nests tokens inside color-mix for the worst case.
  const sampleTags = ['yk-vstack', 'yk-button', 'yk-input-file'];
  for (const tag of sampleTags) {
    const { cssProperties, attributes } = components.find(
      (known) => known.tag === tag,
    );
    const iframe = await loadIframe(`/catalog/${tag}.html`);
    const doc = iframe.contentDocument;
    const section = doc.querySelector('[data-interface]');
    expect(section, tag).not.toBeNull();

    const rows = [
      ...section.querySelectorAll('[data-table="properties"] tbody tr'),
    ];
    expect(rows.length, tag).toBe(cssProperties.length);

    const names = rows.map((row) =>
      row.querySelector('.property-name').textContent.trim(),
    );
    for (const { name } of cssProperties) {
      expect(names, tag).toContain(name);
    }

    const attributeTables = section.querySelectorAll(
      '[data-table="attributes"]',
    );
    expect(attributeTables.length, tag).toBe(attributes.length);

    for (const [
      index,
      { name, default: fallback },
    ] of cssProperties.entries()) {
      const row = rows[index];
      const hrefs = [...row.querySelectorAll('.property-default a')].map(
        (link) => link.getAttribute('href'),
      );
      const expected = linkedTokenAnchors(fallback);
      expect(hrefs.sort(), `${tag} ${name}`).toEqual(expected.sort());
    }
  }
});

test('library entry point and tokens load successfully', async () => {
  await import('/index.js');
  expect(customElements.get('yk-vstack')).toBeDefined();
  expect(customElements.get('yk-hstack')).toBeDefined();
  expect(customElements.get('yk-cluster')).toBeDefined();
  expect(customElements.get('yk-grid')).toBeDefined();
  expect(customElements.get('yk-pad')).toBeDefined();
  expect(customElements.get('yk-container')).toBeDefined();
  expect(customElements.get('yk-button')).toBeDefined();
  expect(customElements.get('yk-link')).toBeDefined();
  expect(customElements.get('yk-badge')).toBeDefined();
  expect(customElements.get('yk-header')).toBeDefined();
  expect(customElements.get('yk-header-menu')).toBeDefined();
  expect(customElements.get('yk-footer')).toBeDefined();
  expect(customElements.get('yk-footer-links')).toBeDefined();
  expect(customElements.get('yk-tab-bar')).toBeDefined();
  expect(customElements.get('yk-soft-nav')).toBeDefined();
  expect(customElements.get('yk-scroll-restore')).toBeDefined();
  expect(customElements.get('yk-input-text')).toBeDefined();
  expect(customElements.get('yk-input-email')).toBeDefined();
  expect(customElements.get('yk-input-tel')).toBeDefined();
  expect(customElements.get('yk-input-url')).toBeDefined();
  expect(customElements.get('yk-input-password')).toBeDefined();
  expect(customElements.get('yk-input-search')).toBeDefined();
  expect(customElements.get('yk-input-file')).toBeDefined();
  expect(customElements.get('yk-input-checkbox')).toBeDefined();
  expect(customElements.get('yk-theme-switcher')).toBeDefined();
  expect((await fetch('/tokens.css')).ok).toBe(true);
});
