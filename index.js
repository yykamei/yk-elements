/**
 * Entry point that self-registers every yk-elements component on import.
 *
 * Import it once from a `<script type="module">` and all components become
 * available to the page with the yk-elements design tokens and page-level
 * normalization already installed. Components can also be imported
 * individually from their own modules for tree-shaken or selective usage;
 * each one installs the same base styles.
 *
 * ```html
 * <script type="module" src="./index.js"></script>
 * ```
 */
import './src/base.js';
import './src/layout/yk-vstack.js';
import './src/layout/yk-hstack.js';
import './src/layout/yk-cluster.js';
import './src/layout/yk-grid.js';
import './src/layout/yk-pad.js';
import './src/layout/yk-container.js';
import './src/components/yk-button.js';
import './src/components/yk-link.js';
import './src/components/yk-badge.js';
import './src/components/yk-card.js';
import './src/components/yk-stat.js';
import './src/components/yk-header.js';
import './src/components/yk-header-menu.js';
import './src/components/yk-footer.js';
import './src/components/yk-footer-links.js';
import './src/components/yk-field-list-item.js';
import './src/components/yk-field-list.js';
import './src/components/yk-alert.js';
import './src/components/yk-dialog.js';
import './src/components/yk-progress.js';
import './src/components/yk-pagination.js';
import './src/components/yk-tab-bar.js';
import './src/components/yk-audio.js';
import './src/components/yk-soft-nav.js';
import './src/components/yk-scroll-restore.js';
import './src/components/yk-input-email.js';
import './src/components/yk-input-text.js';
import './src/components/yk-input-tel.js';
import './src/components/yk-input-url.js';
import './src/components/yk-input-password.js';
import './src/components/yk-input-search.js';
import './src/components/yk-input-file.js';
import './src/components/yk-input-checkbox.js';
import './src/components/yk-textarea.js';
import './src/components/yk-select.js';
import './src/components/yk-combobox.js';
import './src/components/yk-theme-switcher.js';
