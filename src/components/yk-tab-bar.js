/**
 * Tab bar navigation that lays direct links out as equal-width tabs under a
 * navigation landmark.
 *
 * Put the page or mode links as direct children. Mark the current page with
 * `aria-current="page"`; the component styles that tab as the current one.
 * Selecting a direct link with a click, tap, or keyboard activation moves
 * `aria-current="page"` to that tab without cancelling the link's navigation,
 * so an application can also cancel navigation and keep the highlight.
 * Modified clicks, non-primary buttons, links with `download`, links whose
 * `target` is not `_self`, and `aria-disabled="true"` links leave the current
 * tab unchanged. The host's `aria-label` names the landmark and falls back to
 * "Tabs". Set `sticky` to pin the bar to the top of the scroll container.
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
    this.addEventListener('click', (event) => this.#selectTab(event), true);
  }

  attributeChangedCallback() {
    this.#syncLabel();
  }

  #syncLabel() {
    const label = (this.getAttribute('aria-label') ?? '').trim();
    this.#nav.setAttribute('aria-label', label || 'Tabs');
  }

  #selectTab(event) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const link = event
      .composedPath()
      .find(
        (node) =>
          node instanceof HTMLAnchorElement &&
          node.parentElement === this &&
          node.hasAttribute('href'),
      );
    if (!link) {
      return;
    }
    const target = (link.getAttribute('target') ?? '').trim().toLowerCase();
    if (
      (target && target !== '_self') ||
      link.hasAttribute('download') ||
      link.getAttribute('aria-disabled')?.trim().toLowerCase() === 'true'
    ) {
      return;
    }
    for (const child of this.children) {
      if (child === link) {
        child.setAttribute('aria-current', 'page');
      } else if (child.getAttribute('aria-current') === 'page') {
        child.removeAttribute('aria-current');
      }
    }
  }
}

if (!customElements.get('yk-tab-bar')) {
  customElements.define('yk-tab-bar', YKTabBar);
}
