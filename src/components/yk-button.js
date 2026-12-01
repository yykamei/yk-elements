/**
 * Action button that renders its label inside a native `<button>` kept in
 * Shadow DOM.
 *
 * Without a variant the face is a light bordered button like Bootstrap's
 * plain .btn; `variant` selects the solid secondary, primary, or danger
 * tone, and design tokens restyle it without class names. Set `block` to
 * stretch the host to the available width and fill it with the face; without
 * it the face keeps its content width even when a parent stretches the host.
 * Set `align="start"` to keep the label and spinner at the start edge, as a
 * stack of full-width choices reads better; without it they stay centered.
 * Clicks on `type="submit"` submit the owning form through ElementInternals;
 * `disabled` — or a disabled form/fieldset ancestor — disables the internal
 * control natively.
 *
 * Set `loading` to mark the button busy: it shows a spinner after the label,
 * sets `aria-busy` on the internal button, and disables it until the attribute
 * is removed. `loading` is independent of `disabled`, so clearing it re-enables
 * the button only when `disabled` is absent and the form is not disabled. A
 * `type="submit"` button with an owning form also sets `loading` itself when
 * that form submits, unless a listener cancels the submission, and clears that
 * automatic state when the page is restored from the back-forward cache; a
 * manually set `loading` is left under the consumer's control.
 *
 * Unlike a native submit button, yk-button never becomes the form's
 * default button, so implicit Enter-key submission does not fire it in
 * multi-field forms.
 *
 * ```html
 * <script type="module" src="./index.js"></script>
 * <yk-button variant="primary" type="submit">Save</yk-button>
 * <yk-button variant="danger" disabled>Delete</yk-button>
 * <yk-button block type="submit">Sign out</yk-button>
 * <yk-button variant="primary" loading>Save</yk-button>
 * ```
 */
import '../base.js';
import { ensureShadow } from '../dsd.js';
import coreSheet from './button-core.css' with { type: 'css' };
import sheet from './yk-button.css' with { type: 'css' };

// Buttons the component put into the loading state itself. A manual `loading`
// stays under the consumer's control and survives a back-forward restore.
const autoLoading = new Set();

window.addEventListener('pageshow', () => {
  for (const button of autoLoading) {
    button.loading = false;
  }
  autoLoading.clear();
});

class YKButton extends HTMLElement {
  static formAssociated = true;

  static observedAttributes = ['type', 'disabled', 'loading'];

  #button;

  #internals;

  #formDisabled = false;

  #form;

  #onFormSubmit = (event) => {
    if (this.type !== 'submit') return;
    // A later submit listener may cancel the navigation, so decide after the
    // event finishes dispatching instead of at this listener's turn.
    queueMicrotask(() => {
      if (event.defaultPrevented || !this.isConnected) return;
      this.loading = true;
      autoLoading.add(this);
    });
  };

  constructor() {
    super();
    this.#internals = this.attachInternals();
    const shadowRoot = ensureShadow(this, {
      delegatesFocus: true,
      styles: [coreSheet, sheet],
      render: (root) => {
        root.innerHTML = `<button part="button" type="button"><slot></slot><span part="spinner" aria-hidden="true"></span></button>`;
      },
    });
    this.#button = shadowRoot.querySelector('button');
    this.#button.addEventListener('click', () => this.#submitOwningForm());
    this.#capturePreUpgradeWrite('type');
    this.#capturePreUpgradeWrite('disabled');
    this.#capturePreUpgradeWrite('loading');
    // Attribute reactions do not fire for attributes set while the
    // constructor runs, so apply the transferred writes directly.
    this.#syncType();
    this.#syncDisabled();
    this.#syncLoading();
  }

  attributeChangedCallback(name) {
    if (name === 'type') {
      this.#syncType();
    } else if (name === 'disabled') {
      this.#syncDisabled();
    } else if (name === 'loading') {
      this.#syncDisabled();
      this.#syncLoading();
      if (!this.hasAttribute('loading')) {
        autoLoading.delete(this);
      }
    }
  }

  formAssociatedCallback(form) {
    this.#form?.removeEventListener('submit', this.#onFormSubmit);
    this.#form = form;
    form?.addEventListener('submit', this.#onFormSubmit);
  }

  disconnectedCallback() {
    this.#form?.removeEventListener('submit', this.#onFormSubmit);
    this.#form = null;
    autoLoading.delete(this);
  }

  formDisabledCallback(disabled) {
    this.#formDisabled = disabled;
    this.#syncDisabled();
  }

  get type() {
    return this.#button.type;
  }

  set type(value) {
    this.setAttribute('type', value);
  }

  get disabled() {
    return this.hasAttribute('disabled');
  }

  set disabled(value) {
    this.toggleAttribute('disabled', value);
  }

  get loading() {
    return this.hasAttribute('loading');
  }

  set loading(value) {
    this.toggleAttribute('loading', value);
  }

  #syncDisabled() {
    this.#button.disabled =
      this.hasAttribute('disabled') ||
      this.hasAttribute('loading') ||
      this.#formDisabled;
  }

  #syncLoading() {
    if (this.hasAttribute('loading')) {
      this.#button.setAttribute('aria-busy', 'true');
    } else {
      this.#button.removeAttribute('aria-busy');
    }
  }

  #syncType() {
    this.#button.type =
      this.getAttribute('type') === 'submit' ? 'submit' : 'button';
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

  #submitOwningForm() {
    if (this.#button.type === 'submit') {
      this.#internals.form?.requestSubmit();
    }
  }
}

if (!customElements.get('yk-button')) {
  customElements.define('yk-button', YKButton);
}
