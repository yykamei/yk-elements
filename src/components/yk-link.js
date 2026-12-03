/**
 * Link that renders like a yk-button.
 *
 * The host renders its children inside a native `<a>` kept in Shadow DOM and
 * shares yk-button's face styles through button-core.css; `variant` selects
 * the tone and design tokens restyle it without class names. Set `block` to
 * stretch the host to the available width and fill it with the face; without
 * it the face keeps its content width even when a parent stretches the host.
 * Link attributes (href, target, rel, download) are mirrored onto the
 * internal anchor, so navigation stays entirely native. An href using one of
 * the schemes that must never be activated (javascript:, data:, vbscript:) is
 * not mirrored, so a dynamically bound value cannot inject one of those
 * schemes; the host attribute keeps the raw value. `rel` is mirrored as given,
 * so set `noopener` or `noreferrer` yourself when an external destination
 * opens a new context. The scheme filter is a deny-list, so `blob:`, `file:`,
 * and custom schemes still pass through; validate untrusted values with an
 * allow-list in the application.
 *
 * ```html
 * <script type="module" src="./index.js"></script>
 * <yk-link href="/pricing" variant="primary">See pricing</yk-link>
 * <yk-link href="https://example.com" target="_blank" rel="noopener">Docs</yk-link>
 * <yk-link block href="/pricing">See pricing</yk-link>
 * ```
 */
import '../base.js';
import { ensureShadow } from '../dsd.js';
import coreSheet from './button-core.css' with { type: 'css' };
import sheet from './yk-link.css' with { type: 'css' };

// Schemes that can run script when a link is followed. It is a deny-list on
// purpose: apps rely on yk-link for custom deep-link schemes, so only the
// schemes the component must never activate are enumerated.
const UNSAFE_SCHEMES = new Set(['javascript:', 'data:', 'vbscript:']);

class YKLink extends HTMLElement {
  static observedAttributes = ['href', 'target', 'rel', 'download'];

  #anchor;

  constructor() {
    super();
    const shadowRoot = ensureShadow(this, {
      delegatesFocus: true,
      styles: [coreSheet, sheet],
      render: (root) => {
        root.innerHTML = `<a part="link"><slot></slot></a>`;
      },
    });
    this.#anchor = shadowRoot.querySelector('a');
    this.#capturePreUpgradeWrite('href');
    this.#capturePreUpgradeWrite('target');
    this.#capturePreUpgradeWrite('rel');
    this.#capturePreUpgradeWrite('download');
    // Attribute reactions do not fire for attributes set while the
    // constructor runs, so mirror the transferred writes directly.
    this.#mirror('href');
    this.#mirror('target');
    this.#mirror('rel');
    this.#mirror('download');
  }

  attributeChangedCallback(name) {
    this.#mirror(name);
  }

  #mirror(name) {
    const value = this.getAttribute(name);
    if (value === null || (name === 'href' && !this.#isSafeHref(value))) {
      this.#anchor.removeAttribute(name);
    } else {
      this.#anchor.setAttribute(name, value);
    }
  }

  // Only the scheme matters, and a fixed base classifies relative hrefs
  // without depending on the embedding document (which may be opaque in a
  // sandboxed frame). The base host uses the reserved .invalid TLD, which is
  // specified to never resolve, marking the parsed URL as a never-used
  // sentinel: only its scheme is read, so no real host can ever be reached
  // through it. Parsing also normalizes case and embedded whitespace, so
  // disguised javascript: URLs are caught. A value the parser rejects is
  // treated as unsafe.
  #isSafeHref(value) {
    try {
      const { protocol } = new URL(value, 'https://yk.invalid/');
      return !UNSAFE_SCHEMES.has(protocol);
    } catch {
      return false;
    }
  }

  // Routes property writes made before the module loaded through the
  // prototype setters: without this, such a write creates an own property
  // that permanently shadows the accessor and never reaches the attribute.
  // Standard custom element upgrade idiom; the string-keyed access is the
  // platform-recommended form.
  #capturePreUpgradeWrite(name) {
    if (Object.hasOwn(this, name)) {
      const value = this[name];
      delete this[name];
      this[name] = value;
    }
  }

  get href() {
    return this.getAttribute('href') ?? '';
  }

  set href(value) {
    this.setAttribute('href', value);
  }

  get target() {
    return this.getAttribute('target') ?? '';
  }

  set target(value) {
    this.setAttribute('target', value);
  }

  get rel() {
    return this.getAttribute('rel') ?? '';
  }

  set rel(value) {
    this.setAttribute('rel', value);
  }

  get download() {
    return this.getAttribute('download') ?? '';
  }

  set download(value) {
    this.setAttribute('download', value);
  }
}

if (!customElements.get('yk-link')) {
  customElements.define('yk-link', YKLink);
}
