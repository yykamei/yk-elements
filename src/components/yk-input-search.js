/**
 * Single-line search field that renders a native `<input type="search">` kept
 * in Shadow DOM with Bootstrap's form-control face.
 *
 * A decorative magnifying-glass icon sits inside the start of the field so it
 * reads as a search box on every platform. The icon is hidden from assistive
 * technology, ignores pointer events, and the input reserves space for it, so
 * it neither overlaps the value or placeholder nor the browser's native clear
 * button at the end of the field.
 *
 * The host is form-associated: it contributes `name=value` to the owner form,
 * mirrors the internal input's constraint validation (maxlength, minlength,
 * pattern, required) through ElementInternals so invalid values block
 * submission and match `:invalid`, and supports form reset and disabled
 * form/fieldset ancestors. Like the native search input, CR/LF characters are
 * stripped from the value, the browser supplies the search affordances
 * (a clear button once the user types), and no syntax check constrains the
 * value (use `pattern` instead). The `value` attribute stays the default
 * restored by reset, while the `value` property holds the live value like a
 * native input. The host is labelable, so `<label for>` focuses it.
 *
 * ```html
 * <script type="module" src="./index.js"></script>
 * <label for="query">Search</label>
 * <yk-input-search id="query" name="q" placeholder="Search articles..."></yk-input-search>
 * ```
 */
import '../base.js';
import { YKInputElement } from './input-base.js';
import searchSheet from './yk-input-search.css' with { type: 'css' };

const SEARCH_ICON =
  '<svg part="search-icon" aria-hidden="true" viewBox="0 0 16 16" fill="none">' +
  '<circle cx="6.75" cy="6.75" r="4.25" stroke="currentColor" stroke-width="1.5" />' +
  '<path d="M10 10l3.25 3.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />' +
  '</svg>';

class YKInputSearch extends YKInputElement {
  static inputType = 'search';

  constructor() {
    super();
    const shadowRoot = this.shadowRoot;
    shadowRoot.adoptedStyleSheets.push(searchSheet);
    const icon = document.createElement('template');
    icon.innerHTML = SEARCH_ICON;
    // Keep the icon as a sibling of the input: the field base swaps the input
    // for a fresh one on form reset, so an icon nested inside it would be lost.
    shadowRoot.append(icon.content);
  }
}

if (!customElements.get('yk-input-search')) {
  customElements.define('yk-input-search', YKInputSearch);
}
