/**
 * Tab bar navigation that lays direct links out as equal-width tabs under a
 * navigation landmark.
 *
 * Put the page or mode links as direct children. Mark the current page with
 * `aria-current="page"`; the component styles that tab as the current one.
 * The host's `aria-label` names the landmark and falls back to "Tabs". Set
 * `sticky` to pin the bar to the top of the scroll container.
 *
 * ```html
 * <script type="module" src="./index.js"></script>
 * <yk-tab-bar aria-label="Main tabs" sticky>
 *   <a href="/overview">Overview</a>
 *   <a href="/usage" aria-current="page">Usage</a>
 *   <a href="/api">API</a>
 * </yk-tab-bar>
 * ```
 */
import '../base.js';
import { ensureShadow } from '../dsd.js';
import sheet from './yk-tab-bar.css' with { type: 'css' };

class YKTabBar extends HTMLElement {
  static observedAttributes = ['aria-label'];

  #nav;

  constructor() {
    super();
    const shadowRoot = ensureShadow(this, {
      styles: [sheet],
      render: (root) => {
        root.innerHTML = `<nav part="nav"><slot></slot></nav>`;
      },
    });
    this.#nav = shadowRoot.querySelector('nav');
    this.#syncLabel();
  }

  attributeChangedCallback() {
    this.#syncLabel();
  }

  #syncLabel() {
    const label = (this.getAttribute('aria-label') ?? '').trim();
    this.#nav.setAttribute('aria-label', label || 'Tabs');
  }
}

if (!customElements.get('yk-tab-bar')) {
  customElements.define('yk-tab-bar', YKTabBar);
}
