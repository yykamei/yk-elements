/**
 * Shared chrome for the yk-elements component catalog.
 *
 * Load it on every catalog page. It owns the single source of truth for the
 * component list and the design tokens, and renders the catalog's shared
 * chrome from them:
 *
 * - the sidebar navigation (brand + a hamburger toggle + Overview + one
 *   section per category, each holding one link per component), marking the
 *   current page as active based on the URL via the platform's own
 *   aria-current state; the toggle collapses the nav on mobile (CSS decides
 *   visibility, the listener only flips data-open and aria-expanded)
 * - the component cards on the landing page (catalog/index.html), which
 *   hosts a [data-landing] container and groups the cards into one section
 *   per category
 * - the header (title + description) on each component page, whose <body>
 *   carries data-component="yk-xxx"
 * - the Interface section on component pages for components that declare
 *   configurable attributes or CSS custom properties, listing them
 * - the Playground section on component pages that host a [data-playground]
 *   container, which is filled with attribute and CSS custom property
 *   controls, a live preview, and the generated markup
 * - the design-token table on the landing page, which hosts a [data-tokens]
 *   container linking back from each component's property defaults
 *
 * The component list is also the schema for the interactive playground: each
 * attribute declares a `control` kind (`boolean`, `select`, or `text`) and,
 * for selects, the `options` it offers, while each component declares the
 * initial `playground.content` it renders. `content` is trusted internal
 * markup used as the playground element's children (empty for childless
 * inputs such as the yk-input-* fields).
 *
 * Adding a component means adding one entry here plus one HTML page that
 * lists its variations. The variations are hand-written; everything else
 * comes from this module. A component with nothing to preview or configure,
 * such as yk-soft-nav, still declares an empty `playground.content` for
 * schema uniformity but omits the Playground and Interface sections from its
 * page.
 *
 * The catalog dogfoods the library: spacing between siblings is owned by
 * yk-vstack / yk-grid parents and demo insets by yk-pad. The sidebar nav
 * keeps its own flex CSS because neither yk-vstack nor yk-cluster can switch
 * between a vertical stack and a wrapping row in the mobile media query
 * (direction is encapsulated in Shadow DOM).
 *
 * ```html
 * <aside data-sidebar></aside>
 * <script type="module" src="./catalog.js"></script>
 * ```
 */
const buttonFaceProperties = [
  {
    name: '--yk-button-padding-block',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Vertical padding of the face.',
  },
  {
    name: '--yk-button-padding-inline',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Horizontal padding of the face.',
  },
  {
    name: '--yk-button-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the face.',
  },
  {
    name: '--yk-button-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the default light face.',
  },
  {
    name: '--yk-button-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the default light face.',
  },
  {
    name: '--yk-button-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of the default light face.',
  },
  {
    name: '--yk-button-on-tone',
    default: 'var(--yk-color-on-tone, #fff)',
    description: 'Text color on the solid tone faces.',
  },
];

const inputFaceProperties = [
  {
    name: '--yk-input-padding-block',
    default: '0.375rem',
    description: 'Vertical padding of the face.',
  },
  {
    name: '--yk-input-padding-inline',
    default: '0.75rem',
    description: 'Horizontal padding of the face.',
  },
  {
    name: '--yk-input-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the face.',
  },
  {
    name: '--yk-input-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the face.',
  },
  {
    name: '--yk-input-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the face.',
  },
  {
    name: '--yk-input-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of the face.',
  },
  {
    name: '--yk-input-placeholder-color',
    default:
      'var(--yk-color-text-muted, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 70%, var(--yk-color-surface, white)))',
    description: 'Text color of the placeholder.',
  },
  {
    name: '--yk-input-focus-border-color',
    default:
      'color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 55%, var(--yk-color-surface, white))',
    description: 'Border color while the field is focused.',
  },
  {
    name: '--yk-input-focus-ring-color',
    default:
      'var(--yk-color-focus-ring, color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 25%, transparent))',
    description: 'Focus ring color.',
  },
  {
    name: '--yk-input-disabled-bg',
    default:
      'color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 12%, var(--yk-color-surface, white))',
    description: 'Background of the disabled and readonly face.',
  },
  {
    name: '--yk-input-invalid-border-color',
    default: 'var(--yk-color-danger, oklch(57% 0.205 21.2))',
    description: 'Border color of the user-invalid face.',
  },
  {
    name: '--yk-input-invalid-ring-color',
    default:
      'color-mix(in oklch, var(--yk-color-danger, oklch(57% 0.205 21.2)) 25%, transparent)',
    description: 'Focus ring color of the user-invalid face.',
  },
];

/**
 * CSS custom properties used by the select face, layered on top of the shared
 * `inputFaceProperties`. The arrow is drawn with a mask so it follows the
 * scheme through a plain color token.
 */
const selectFaceProperties = [
  ...inputFaceProperties,
  {
    name: '--yk-select-arrow-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Color of the dropdown arrow.',
  },
  {
    name: '--yk-select-arrow-size',
    default: '1rem',
    description: 'Size of the dropdown arrow square.',
  },
  {
    name: '--yk-select-arrow-gap',
    default: '0.5rem',
    description: 'Gap between the dropdown arrow and the reserved padding.',
  },
];

/**
 * CSS custom properties used by the combobox face, layered on top of the shared
 * `inputFaceProperties`. The arrow is drawn with a mask so it follows the
 * scheme through a plain color token, and the option list reuses the surface
 * tokens for its own surface.
 */
const comboboxFaceProperties = [
  ...inputFaceProperties,
  {
    name: '--yk-combobox-arrow-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Color of the dropdown arrow.',
  },
  {
    name: '--yk-combobox-arrow-size',
    default: '1rem',
    description: 'Size of the dropdown arrow square.',
  },
  {
    name: '--yk-combobox-arrow-gap',
    default: '0.5rem',
    description: 'Gap between the dropdown arrow and the reserved padding.',
  },
  {
    name: '--yk-combobox-list-max-height',
    default: '15rem',
    description: 'Maximum height of the option list before it scrolls.',
  },
  {
    name: '--yk-combobox-option-padding-block',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Vertical padding of an option row.',
  },
  {
    name: '--yk-combobox-option-active-bg',
    default:
      'color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 12%, var(--yk-color-surface, white))',
    description: 'Background of the highlighted option row.',
  },
  {
    name: '--yk-combobox-chips-max-height',
    default: '4.5rem',
    description:
      'Maximum height of the selected-chip list before it scrolls, about three rows.',
  },
  {
    name: '--yk-combobox-chip-bg',
    default:
      'color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 15%, var(--yk-color-surface, white))',
    description: 'Background of a selected chip.',
  },
  {
    name: '--yk-combobox-chip-overflow-shadow',
    default: 'oklch(0% 0 0 / 25%)',
    description:
      'Shadow shown under the chip list while it overflows and can scroll.',
  },
  {
    name: '--yk-combobox-popup-shadow',
    default: '0 0.5rem 1rem oklch(0% 0 0 / 15%)',
    description: 'Shadow of the option list popup.',
  },
];

/**
 * CSS custom properties of the card surface.
 */
const cardFaceProperties = [
  {
    name: '--yk-card-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the surface.',
  },
  {
    name: '--yk-card-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the surface.',
  },
  {
    name: '--yk-card-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description:
      'Border color of the surface and of the header and footer separators.',
  },
  {
    name: '--yk-card-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the surface.',
  },
  {
    name: '--yk-card-padding',
    default: 'var(--yk-space-md, 1rem)',
    description:
      'Inset from the surface edges to the header, body, and footer content.',
  },
  {
    name: '--yk-card-shadow',
    default: 'none',
    description: 'Box shadow of the surface; none by default.',
  },
];

/**
 * CSS custom properties of the labeled statistic.
 */
const statFaceProperties = [
  {
    name: '--yk-stat-gap',
    default: '0.25rem',
    description: 'Spacing between the label and the value.',
  },
  {
    name: '--yk-stat-label-font-size',
    default: '0.875rem',
    description: 'Font size of the label.',
  },
  {
    name: '--yk-stat-label-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Text color of the label.',
  },
  {
    name: '--yk-stat-value-font-size',
    default: '1.75rem',
    description: 'Font size of the value.',
  },
  {
    name: '--yk-stat-value-font-weight',
    default: '700',
    description: 'Font weight of the value.',
  },
  {
    name: '--yk-stat-value-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the value.',
  },
];

/**
 * CSS custom properties shared by the footer link styles.
 */
const sharedFooterLinkProperties = [
  {
    name: '--yk-footer-link-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Color of a footer link.',
  },
  {
    name: '--yk-footer-link-hover-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Color of a footer link while hovered.',
  },
  {
    name: '--yk-footer-link-font-size',
    default: '0.875rem',
    description: 'Font size of a footer link.',
  },
];

/**
 * CSS custom properties of the footer link column.
 */
const footerLinksColumnProperties = [
  ...sharedFooterLinkProperties,
  {
    name: '--yk-footer-links-gap',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Gap between the links in a column.',
  },
  {
    name: '--yk-footer-links-heading-gap',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Gap between the heading and the link list.',
  },
  {
    name: '--yk-footer-links-heading-size',
    default: '0.875rem',
    description: 'Font size of the column heading.',
  },
  {
    name: '--yk-footer-links-heading-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Color of the column heading.',
  },
];

/**
 * CSS custom properties of the footer band and its content grid.
 */
const footerProperties = [
  ...sharedFooterLinkProperties,
  {
    name: '--yk-footer-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the footer band.',
  },
  {
    name: '--yk-footer-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the footer.',
  },
  {
    name: '--yk-footer-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Color of the top border and the legal-bar separator.',
  },
  {
    name: '--yk-footer-copyright-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Text color of the copyright slot.',
  },
  {
    name: '--yk-footer-max',
    default: '64rem',
    description: 'Maximum width of the centered footer content.',
  },
  {
    name: '--yk-footer-padding-block',
    default: 'var(--yk-space-lg, 1.5rem)',
    description: 'Vertical padding of the footer content.',
  },
  {
    name: '--yk-footer-padding-inline',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Horizontal padding of the footer content.',
  },
  {
    name: '--yk-footer-gap',
    default: 'var(--yk-space-lg, 1.5rem)',
    description:
      'Gap between the header, link grid, and legal bar, and between elements inside the header and link grid.',
  },
  {
    name: '--yk-footer-column-min',
    default: '16rem',
    description:
      'Minimum width of a link column before the grid drops to fewer columns.',
  },
];

/**
 * CSS custom properties of the alert face. The tone comes from the variant;
 * these tokens override the tint, text, and dismiss affordances.
 */
const alertFaceProperties = [
  {
    name: '--yk-alert-bg',
    default:
      'light-dark(color-mix(in oklch, var(--yk-color-info, oklch(69% 0.22 220)) 20%, white), color-mix(in oklch, var(--yk-color-info, oklch(69% 0.22 220)) 36%, black))',
    description:
      'Background of the face. The value shown is the base (info) default; a variant replaces the tone it tints with.',
  },
  {
    name: '--yk-alert-color',
    default:
      'light-dark(color-mix(in oklch, var(--yk-color-info, oklch(69% 0.22 220)) 60%, black), color-mix(in oklch, var(--yk-color-info, oklch(69% 0.22 220)) 80%, white))',
    description:
      'Text color of the face. The value shown is the base (info) default; a variant replaces the tone it blends with.',
  },
  {
    name: '--yk-alert-border-color',
    default:
      'light-dark(color-mix(in oklch, var(--yk-color-info, oklch(69% 0.22 220)) 60%, white), color-mix(in oklch, var(--yk-color-info, oklch(69% 0.22 220)) 84%, black))',
    description:
      'Border color of the face. The value shown is the base (info) default; a variant replaces the tone it blends with.',
  },
  {
    name: '--yk-alert-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the face.',
  },
  {
    name: '--yk-alert-padding',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Inset from the face edges to its content.',
  },
  {
    name: '--yk-alert-dismiss-color',
    default: 'currentColor',
    description: 'Color of the dismiss button icon.',
  },
];

/**
 * CSS custom properties of the dialog surface.
 */
const dialogFaceProperties = [
  {
    name: '--yk-dialog-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the dialog surface.',
  },
  {
    name: '--yk-dialog-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the dialog surface.',
  },
  {
    name: '--yk-dialog-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description:
      'Border color of the surface and of the header and footer separators.',
  },
  {
    name: '--yk-dialog-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the dialog surface.',
  },
  {
    name: '--yk-dialog-padding',
    default: 'var(--yk-space-md, 1rem)',
    description:
      'Inset from the surface edges to the header, body, and footer content, and the offset of the close button from the corner.',
  },
  {
    name: '--yk-dialog-shadow',
    default: '0 0.5rem 1rem rgb(0 0 0 / 0.2)',
    description: 'Box shadow of the dialog surface.',
  },
  {
    name: '--yk-dialog-backdrop-bg',
    default: 'rgb(0 0 0 / 0.5)',
    description: 'Background of the backdrop behind a modal dialog.',
  },
  {
    name: '--yk-dialog-max-inline-size',
    default: 'min(32rem, calc(100vw - 2rem))',
    description: 'Maximum width of the dialog surface.',
  },
  {
    name: '--yk-dialog-max-block-size',
    default: 'calc(100dvh - 2rem)',
    description:
      'Maximum height of the dialog surface; taller content scrolls in the body while the close button stays in the corner.',
  },
  {
    name: '--yk-dialog-close-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Color of the close button icon.',
  },
];

/**
 * CSS custom properties of the progress bar.
 */
const progressFaceProperties = [
  {
    name: '--yk-progress-height',
    default: '0.5rem',
    description: 'Thickness of the bar.',
  },
  {
    name: '--yk-progress-radius',
    default: '999px',
    description: 'Corner radius of the track and the filled portion.',
  },
  {
    name: '--yk-progress-bg',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Background of the unfilled track.',
  },
  {
    name: '--yk-progress-fill-bg',
    default: 'var(--yk-color-primary, oklch(56% 0.228 260))',
    description: 'Background of the filled portion.',
  },
];

/**
 * CSS custom properties of the pagination navigation.
 */
const paginationFaceProperties = [
  {
    name: '--yk-pagination-gap',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Spacing between the page links.',
  },
  {
    name: '--yk-pagination-item-min-size',
    default: '2.5rem',
    description: 'Minimum inline size of a page link or gap marker.',
  },
  {
    name: '--yk-pagination-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the page links.',
  },
  {
    name: '--yk-pagination-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of a page link.',
  },
  {
    name: '--yk-pagination-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of a page link.',
  },
  {
    name: '--yk-pagination-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of a page link.',
  },
  {
    name: '--yk-pagination-current-bg',
    default: 'var(--yk-color-primary, oklch(56% 0.228 260))',
    description: 'Background of the current page.',
  },
  {
    name: '--yk-pagination-current-color',
    default: 'var(--yk-color-on-tone, #fff)',
    description: 'Text color of the current page.',
  },
  {
    name: '--yk-pagination-disabled-opacity',
    default: '0.55',
    description: 'Opacity of a disabled previous or next control.',
  },
];

/**
 * CSS custom properties of the tab bar navigation.
 */
const tabBarFaceProperties = [
  {
    name: '--yk-tab-bar-gap',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Spacing between the tabs.',
  },
  {
    name: '--yk-tab-bar-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the tab bar.',
  },
  {
    name: '--yk-tab-bar-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of a tab.',
  },
  {
    name: '--yk-tab-bar-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Color of the line along the bottom of the tab bar.',
  },
  {
    name: '--yk-tab-bar-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of a tab.',
  },
  {
    name: '--yk-tab-bar-current-bg',
    default: 'var(--yk-color-primary, oklch(56% 0.228 260))',
    description: 'Background of the current tab.',
  },
  {
    name: '--yk-tab-bar-current-color',
    default: 'var(--yk-color-on-tone, #fff)',
    description: 'Text color of the current tab.',
  },
  {
    name: '--yk-tab-bar-z-index',
    default: '10',
    description: 'Stacking level of the bar while sticky.',
  },
];

/**
 * CSS custom properties of the audio player.
 */
const audioFaceProperties = [
  {
    name: '--yk-audio-gap',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Spacing between the button, timeline, and time display.',
  },
  {
    name: '--yk-audio-button-size',
    default: '2rem',
    description: 'Diameter of the round play/pause button.',
  },
  {
    name: '--yk-audio-button-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the play/pause button.',
  },
  {
    name: '--yk-audio-button-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Color of the play and pause icons.',
  },
  {
    name: '--yk-audio-button-radius',
    default: '50%',
    description: 'Corner radius of the play/pause button.',
  },
  {
    name: '--yk-audio-accent-color',
    default: 'var(--yk-color-primary, oklch(56% 0.228 260))',
    description: 'Accent color of the seek timeline.',
  },
  {
    name: '--yk-audio-time-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Text color of the time display.',
  },
  {
    name: '--yk-audio-time-font-size',
    default: '0.875rem',
    description: 'Font size of the time display.',
  },
];

/**
 * Builds the attribute metadata for a form field component, optionally
 * inserting type-specific boolean attributes (e.g. `multiple` on
 * yk-input-email) before the shared `disabled` and `name` entries.
 * `sensitiveValue` marks the `value` attribute as sensitive so the playground
 * masks its control and the generated code never echoes the value back (see
 * `playgroundControl` and `codeFor`); `includePattern` is cleared for a field
 * whose native control has no pattern constraint, and `controlNoun` names the
 * native control in the descriptions, so both can be adjusted for a textarea.
 */
const inputFieldAttributes = (
  extra = [],
  { sensitiveValue = false, includePattern = true, controlNoun = 'input' } = {},
) => [
  {
    name: 'value',
    control: 'text',
    default: 'unset',
    ...(sensitiveValue && { sensitive: true }),
    description: `Default value shown initially and restored by form reset, mirrored onto the internal ${controlNoun}.`,
  },
  {
    name: 'placeholder',
    control: 'text',
    default: 'unset',
    description: `Hint text shown while the field is empty, mirrored onto the internal ${controlNoun}.`,
  },
  {
    name: 'maxlength',
    control: 'text',
    default: 'unset',
    description: `Maximum string length the user may enter, mirrored onto the internal ${controlNoun}.`,
  },
  {
    name: 'minlength',
    control: 'text',
    default: 'unset',
    description: `Minimum string length checked by constraint validation, mirrored onto the internal ${controlNoun}.`,
  },
  ...(includePattern
    ? [
        {
          name: 'pattern',
          control: 'text',
          default: 'unset',
          description: `Regular expression the value must match, mirrored onto the internal ${controlNoun}.`,
        },
      ]
    : []),
  {
    name: 'required',
    control: 'boolean',
    default: 'unset',
    description: `Boolean attribute that makes the field mandatory and blocks submission while it is empty, mirrored onto the internal ${controlNoun}.`,
  },
  {
    name: 'readonly',
    control: 'boolean',
    default: 'unset',
    description: `Boolean attribute that makes the field read-only, mirrored onto the internal ${controlNoun}.`,
  },
  ...extra,
  {
    name: 'disabled',
    control: 'boolean',
    default: 'unset',
    description: `Boolean attribute that disables the field and excludes its value from the form, like the native ${controlNoun} disabled attribute.`,
  },
  {
    name: 'name',
    control: 'text',
    default: 'unset',
    description: `Entry name used when the owner form submits the value, like the native ${controlNoun} name attribute.`,
  },
];

/**
 * Attribute metadata for the file picker, which mirrors only the picker and
 * validation attributes — file inputs have no string value, placeholder, or
 * length/pattern constraints.
 */
const fileFieldAttributes = [
  {
    name: 'accept',
    control: 'text',
    default: 'unset',
    description:
      'Comma-separated list of accepted file types, such as image/png or .pdf, mirrored onto the internal input.',
  },
  {
    name: 'multiple',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that allows selecting several files at once and contributes one form entry per file, mirrored onto the internal input.',
  },
  {
    name: 'required',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that blocks submission while no file is selected, mirrored onto the internal input.',
  },
  {
    name: 'disabled',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that disables the field and excludes its value from the form, like the native input disabled attribute.',
  },
  {
    name: 'name',
    control: 'text',
    default: 'unset',
    description:
      'Entry name used when the owner form submits the value, like the native input name attribute.',
  },
];

/**
 * Attribute metadata for the checkbox, which mirrors only the submitted
 * value, the default state, and validation attributes — checkboxes have no
 * placeholder, length, or pattern constraints.
 */
const checkboxFieldAttributes = [
  {
    name: 'value',
    control: 'text',
    default: 'on',
    description:
      'Value submitted to the form while the checkbox is checked, mirrored onto the internal input. Without the attribute the value is on, like the native checkbox.',
  },
  {
    name: 'checked',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that sets the default checked state restored by form reset, like the native box checked attribute.',
  },
  {
    name: 'indeterminate',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that renders the dash face and reflects the live state, so a user toggle clears it and form reset preserves it; it does not change the submitted value, and the switch face suppresses it.',
  },
  {
    name: 'switch',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that renders the toggle switch face instead of the check box, mirrors itself as the native switch hint, and exposes the control as a switch to assistive technology. The form behavior is unchanged.',
  },
  {
    name: 'required',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that blocks submission while the checkbox is unchecked, mirrored onto the internal input.',
  },
  {
    name: 'disabled',
    control: 'boolean',
    default: 'unset',
    description:
      'Boolean attribute that disables the field, dims its face and label, and excludes its value from the form, like the native input disabled attribute.',
  },
  {
    name: 'name',
    control: 'text',
    default: 'unset',
    description:
      'Entry name used when the owner form submits the value, like the native input name attribute.',
  },
];

/**
 * CSS custom properties of the checkbox face. The mark glyphs (check and dash)
 * are drawn with borders, so the glyph color stays a plain color token instead
 * of a data URI that could not interpolate one. The switch face reuses the size
 * and checked tokens and derives its track and thumb geometry from them, so only
 * the track width and the off-state thumb color are switch-specific.
 */
const checkboxFaceProperties = [
  {
    name: '--yk-input-checkbox-size',
    default: '1em',
    description:
      'Height of the check box and of the switch track; the switch thumb and its travel scale from it.',
  },
  {
    name: '--yk-input-checkbox-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the unchecked face.',
  },
  {
    name: '--yk-input-checkbox-border-width',
    default: '1px',
    description: 'Border width of the check box and the switch track.',
  },
  {
    name: '--yk-input-checkbox-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of the unchecked face and the off switch track.',
  },
  {
    name: '--yk-input-checkbox-radius',
    default: '0.25em',
    description:
      'Corner radius of the check box; the switch track ignores it and rounds its ends from the size instead.',
  },
  {
    name: '--yk-input-checkbox-switch-width',
    default: 'calc(var(--yk-input-checkbox-size, 1em) * 2)',
    description:
      'Width of the switch track; the default keeps it twice as wide as it is tall, and the corner radius follows the size.',
  },
  {
    name: '--yk-input-checkbox-switch-thumb-color',
    default:
      'color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 70%, var(--yk-color-surface, white))',
    description:
      'Color of the switch thumb while the switch is off; it turns to the checked color while the switch is on.',
  },
  {
    name: '--yk-input-checkbox-checked-bg',
    default: 'var(--yk-color-primary, oklch(56% 0.228 260))',
    description:
      'Background of the checked and indeterminate faces and of the checked switch track, which also tints their border.',
  },
  {
    name: '--yk-input-checkbox-checked-border-color',
    default:
      'var(--yk-input-checkbox-checked-bg, var(--yk-color-primary, oklch(56% 0.228 260)))',
    description:
      'Border color of the checked and indeterminate faces and of the checked switch track.',
  },
  {
    name: '--yk-input-checkbox-checked-color',
    default: 'var(--yk-color-on-tone, #fff)',
    description:
      'Color of the check and dash glyphs drawn on the checked and indeterminate faces and of the switch thumb while the switch is on.',
  },
  {
    name: '--yk-input-checkbox-focus-border-color',
    default:
      'color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 55%, var(--yk-color-surface, white))',
    description: 'Border color while the field is focused.',
  },
  {
    name: '--yk-input-checkbox-focus-ring-color',
    default:
      'var(--yk-color-focus-ring, color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 25%, transparent))',
    description: 'Focus ring color.',
  },
  {
    name: '--yk-input-checkbox-active-filter',
    default: 'brightness(90%)',
    description: 'Filter applied to the face while the check box is pressed.',
  },
  {
    name: '--yk-input-checkbox-invalid-border-color',
    default: 'var(--yk-color-danger, oklch(57% 0.205 21.2))',
    description: 'Border color of the user-invalid face.',
  },
  {
    name: '--yk-input-checkbox-invalid-ring-color',
    default:
      'color-mix(in oklch, var(--yk-color-danger, oklch(57% 0.205 21.2)) 25%, transparent)',
    description: 'Focus ring color of the user-invalid face.',
  },
  {
    name: '--yk-input-checkbox-disabled-opacity',
    default: '0.5',
    description: 'Opacity of the face and label while disabled.',
  },
  {
    name: '--yk-input-checkbox-label-gap',
    default: '0.5em',
    description: 'Gap between the check box and the label text.',
  },
];

/**
 * CSS custom properties of the theme switcher. The track and its segments
 * borrow the semantic surface, border, and tone tokens, so the control follows
 * the active scheme like the rest of the library.
 */
const themeSwitcherProperties = [
  {
    name: '--yk-theme-switcher-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the track.',
  },
  {
    name: '--yk-theme-switcher-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of the track and of the segment dividers.',
  },
  {
    name: '--yk-theme-switcher-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Icon color of an unselected segment.',
  },
  {
    name: '--yk-theme-switcher-hover-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Icon color of an unselected segment while hovered.',
  },
  {
    name: '--yk-theme-switcher-hover-bg',
    default:
      'color-mix(in oklch, var(--yk-color-shade, black) 8%, transparent)',
    description: 'Background of an unselected segment while hovered.',
  },
  {
    name: '--yk-theme-switcher-selected-bg',
    default: 'var(--yk-color-primary, oklch(56% 0.228 260))',
    description: 'Background of the selected segment.',
  },
  {
    name: '--yk-theme-switcher-selected-color',
    default: 'var(--yk-color-on-tone, #fff)',
    description: 'Icon color of the selected segment.',
  },
  {
    name: '--yk-theme-switcher-focus-color',
    default: 'currentColor',
    description:
      'Focus ring color of a focused segment; the default follows the icon color, which contrasts with the segment in both states.',
  },
  {
    name: '--yk-theme-switcher-radius',
    default: '50rem',
    description: 'Corner radius of the track.',
  },
  {
    name: '--yk-theme-switcher-padding',
    default: '0.4rem',
    description: 'Padding inside each segment; it also sets the target size.',
  },
  {
    name: '--yk-theme-switcher-icon-size',
    default: '1rem',
    description: 'Size of the segment icons.',
  },
];

/**
 * Builds the indented `demo-item` paragraphs used as a layout primitive's
 * initial playground content, so the generated markup stays readable. Labels
 * are trusted internal strings; escape them if they ever become external.
 *
 * ```js
 * demoItems(['First item', 'Second item']);
 * // '  <p class="demo-item">First item</p>\n  <p class="demo-item">Second item</p>'
 * ```
 */
const demoItems = (labels) =>
  labels.map((label) => `  <p class="demo-item">${label}</p>`).join('\n');

/**
 * CSS custom properties used by the dropzone face of yk-input-file, layered
 * on top of the shared `inputFaceProperties` and button tokens.
 */
const dropzoneFaceProperties = [
  {
    name: '--yk-input-dropzone-bg',
    default: 'var(--yk-color-bg, #f8f9fa)',
    description: 'Background of the dropzone face.',
  },
  {
    name: '--yk-input-dropzone-border-color',
    default:
      'var(--yk-input-border-color, var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white))))',
    description: 'Border color of the dropzone face.',
  },
  {
    name: '--yk-input-dropzone-radius',
    default: 'var(--yk-input-radius, var(--yk-radius-md, 0.375rem))',
    description: 'Corner radius of the dropzone face.',
  },
  {
    name: '--yk-input-dropzone-padding',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Inset from the dropzone edges to its content.',
  },
  {
    name: '--yk-input-dropzone-dragover-bg',
    default:
      'color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 12%, var(--yk-color-surface, white))',
    description:
      'Background of the dropzone face while files are dragged over.',
  },
  {
    name: '--yk-input-dropzone-dragover-border-color',
    default:
      'color-mix(in oklch, var(--yk-color-primary, oklch(56% 0.228 260)) 55%, var(--yk-color-surface, white))',
    description:
      'Border color of the dropzone face while files are dragged over.',
  },
];

/**
 * CSS custom properties of the yk-field-list-item surface and remove button.
 */
const fieldListItemFaceProperties = [
  {
    name: '--yk-field-list-item-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the row surface.',
  },
  {
    name: '--yk-field-list-item-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the row surface.',
  },
  {
    name: '--yk-field-list-item-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of the row surface.',
  },
  {
    name: '--yk-field-list-item-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the row surface.',
  },
  {
    name: '--yk-field-list-item-padding',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Inset from the row edges to its content and remove button.',
  },
  {
    name: '--yk-field-list-item-remove-color',
    default: 'var(--yk-color-text-muted, oklch(48% 0.02 247))',
    description: 'Color of the remove button icon.',
  },
];

/**
 * CSS custom properties shared by the header bar and the menu, listed on both
 * catalog pages because both components adopt header-core.css.
 */
const sharedHeaderLinkProperties = [
  {
    name: '--yk-header-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description:
      'Color of the header bottom border, the mobile row separators, the toggle outlines, and the menu panel border.',
  },
  {
    name: '--yk-header-link-color',
    default:
      'var(--yk-header-color, var(--yk-color-text, oklch(26.2% 0.009 248.2)))',
    description:
      'Color of navigation links, panel links, and the menu summary button.',
  },
  {
    name: '--yk-header-link-hover-bg',
    default:
      'color-mix(in oklch, var(--yk-color-shade, black) 8%, transparent)',
    description: 'Background of a link or button while hovered.',
  },
  {
    name: '--yk-header-link-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of links, the menu button, and the hamburger.',
  },
];

/**
 * CSS custom properties of the yk-header bar, navigation links, brand, and
 * hamburger.
 */
const headerProperties = [
  {
    name: '--yk-header-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the header band.',
  },
  {
    name: '--yk-header-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text color of the header.',
  },
  {
    name: '--yk-header-max',
    default: '64rem',
    description: 'Maximum inline size of the centered header content.',
  },
  {
    name: '--yk-header-padding-block',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Vertical padding of the bar.',
  },
  {
    name: '--yk-header-padding-inline',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Horizontal padding of the bar.',
  },
  {
    name: '--yk-header-gap',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Spacing between the brand, the navigation, and the actions.',
  },
  {
    name: '--yk-header-brand-height',
    default: '2rem',
    description: 'Maximum block size of a slotted brand image or SVG.',
  },
  ...sharedHeaderLinkProperties,
  {
    name: '--yk-header-toggle-size',
    default: '2.5rem',
    description: 'Size of the hamburger button.',
  },
  {
    name: '--yk-header-z-index',
    default: '10',
    description: 'Stacking level of the bar while sticky.',
  },
];

/**
 * CSS custom properties of the yk-header-menu floating panel and its items.
 */
const headerMenuFaceProperties = [
  ...sharedHeaderLinkProperties,
  {
    name: '--yk-header-menu-panel-bg',
    default: 'var(--yk-color-surface, #fff)',
    description: 'Background of the floating panel.',
  },
  {
    name: '--yk-header-menu-panel-border-color',
    default:
      'var(--yk-header-border-color, var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white))))',
    description: 'Border color of the floating panel.',
  },
  {
    name: '--yk-header-menu-panel-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the floating panel.',
  },
  {
    name: '--yk-header-menu-panel-shadow',
    default: '0 0.5rem 1rem oklch(0% 0 0 / 15%)',
    description: 'Shadow of the floating panel.',
  },
  {
    name: '--yk-header-menu-panel-padding',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Padding inside the floating panel.',
  },
  {
    name: '--yk-header-menu-item-hover-bg',
    default:
      'var(--yk-header-link-hover-bg, color-mix(in oklch, var(--yk-color-shade, black) 8%, transparent))',
    description: 'Background of a panel link while hovered.',
  },
  {
    name: '--yk-header-menu-chevron-size',
    default: '1rem',
    description: 'Size of the chevron indicator.',
  },
];

/**
 * CSS custom properties of the yk-field-list add button and row spacing.
 */
const fieldListFaceProperties = [
  {
    name: '--yk-field-list-gap',
    default: 'var(--yk-space-md, 1rem)',
    description:
      'Spacing between rows and between the last row and the add button.',
  },
  {
    name: '--yk-field-list-add-color',
    default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
    description: 'Text and icon color of the add button.',
  },
  {
    name: '--yk-field-list-add-bg',
    default: 'transparent',
    description: 'Background of the add button.',
  },
  {
    name: '--yk-field-list-add-border-color',
    default:
      'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
    description: 'Border color of the dashed add button.',
  },
  {
    name: '--yk-field-list-add-radius',
    default: 'var(--yk-radius-md, 0.375rem)',
    description: 'Corner radius of the add button.',
  },
  {
    name: '--yk-field-list-add-padding-block',
    default: 'var(--yk-space-sm, 0.5rem)',
    description: 'Vertical padding of the add button.',
  },
  {
    name: '--yk-field-list-add-padding-inline',
    default: 'var(--yk-space-md, 1rem)',
    description: 'Horizontal padding of the add button.',
  },
];

export const components = [
  {
    tag: 'yk-vstack',
    category: 'Layout',
    description:
      'Layout primitive that stacks its children vertically with a consistent gap.',
    playground: {
      content: demoItems(['First item', 'Second item', 'Third item']),
    },
    cssProperties: [
      {
        name: '--yk-vstack-gap',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Spacing between adjacent children.',
      },
    ],
    attributes: [],
  },
  {
    tag: 'yk-hstack',
    category: 'Layout',
    description:
      'Layout primitive that stacks its children horizontally with a consistent gap.',
    playground: {
      content: demoItems(['First item', 'Second item', 'Third item']),
    },
    cssProperties: [
      {
        name: '--yk-hstack-align',
        default: 'stretch',
        description:
          'Cross-axis alignment of children (any CSS align-items value).',
      },
      {
        name: '--yk-hstack-gap',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Spacing between adjacent children.',
      },
    ],
    attributes: [],
  },
  {
    tag: 'yk-cluster',
    category: 'Layout',
    description:
      'Layout primitive that places children in a centered, wrapping horizontal flow.',
    playground: {
      content: demoItems(['First item', 'Second item', 'Third item']),
    },
    cssProperties: [
      {
        name: '--yk-cluster-justify',
        default: 'center',
        description:
          'Main-axis alignment of children (any CSS justify-content value).',
      },
      {
        name: '--yk-cluster-align',
        default: 'center',
        description:
          'Cross-axis alignment of children (any CSS align-items value).',
      },
      {
        name: '--yk-cluster-gap',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Spacing between adjacent children.',
      },
    ],
    attributes: [],
  },
  {
    tag: 'yk-grid',
    category: 'Layout',
    description:
      'Layout primitive that places children in an auto-equal-width grid.',
    playground: {
      content: demoItems(['First item', 'Second item', 'Third item']),
    },
    cssProperties: [
      {
        name: '--yk-grid-min',
        default: '20rem',
        description: 'Minimum column width; columns wrap below it.',
      },
      {
        name: '--yk-grid-gap',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Spacing between grid tracks.',
      },
    ],
    attributes: [],
  },
  {
    tag: 'yk-pad',
    category: 'Layout',
    description:
      'Layout primitive that pads its children with a consistent inset from the host edges.',
    playground: {
      content: demoItems(['Padded content']),
    },
    cssProperties: [
      {
        name: '--yk-pad-padding',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Uniform inset from the host edges to the children.',
      },
      {
        name: '--yk-pad-padding-block',
        default: 'var(--yk-pad-padding, var(--yk-space-md, 1rem))',
        description:
          'Vertical inset; overrides --yk-pad-padding on the block axis.',
      },
      {
        name: '--yk-pad-padding-inline',
        default: 'var(--yk-pad-padding, var(--yk-space-md, 1rem))',
        description:
          'Horizontal inset; overrides --yk-pad-padding on the inline axis.',
      },
    ],
    attributes: [],
  },
  {
    tag: 'yk-container',
    category: 'Layout',
    description:
      'Layout primitive that constrains content to a readable max width with horizontal centering and side gutters.',
    playground: {
      content: demoItems(['Contained content']),
    },
    cssProperties: [
      {
        name: '--yk-container-max',
        default: '64rem',
        description: 'Maximum inline size of the centered content.',
      },
      {
        name: '--yk-container-padding',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Minimum gutter kept from the viewport edges.',
      },
    ],
    attributes: [],
  },
  {
    tag: 'yk-button',
    category: 'Components',
    description:
      'Action button that renders its label inside a native button with a solid Bootstrap-style tone.',
    playground: {
      content: 'Button',
    },
    cssProperties: buttonFaceProperties,
    attributes: [
      {
        name: 'variant',
        control: 'select',
        options: ['primary', 'secondary', 'danger'],
        default: 'unset',
        description:
          'Tone of the button face: primary, secondary, or danger. Without the attribute the face is the default light style.',
      },
      {
        name: 'type',
        control: 'select',
        options: ['button', 'submit'],
        default: 'button',
        description:
          'Click behavior: button does nothing natively, submit submits the owning form. Enter-key implicit submission in multi-field forms does not trigger it.',
      },
      {
        name: 'disabled',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that disables the button, like the native button disabled attribute.',
      },
      {
        name: 'loading',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that marks the button busy: shows a spinner, sets aria-busy on the internal button, and disables the internal button until removed.',
      },
      {
        name: 'block',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that stretches the host to the available width and makes the face fill it.',
      },
      {
        name: 'align',
        control: 'select',
        options: ['start'],
        default: 'unset',
        description:
          'Content alignment of the face: start keeps the label and spinner at the start edge. Without it, or with an unknown value, the content stays centered.',
      },
    ],
  },
  {
    tag: 'yk-link',
    category: 'Components',
    description:
      'Link that renders like a yk-button, backed by a native anchor.',
    playground: {
      content: 'Link',
    },
    cssProperties: buttonFaceProperties,
    attributes: [
      {
        name: 'href',
        control: 'text',
        default: 'unset',
        description:
          'URL of the link target, mirrored onto the internal anchor. Unsafe schemes (javascript:, data:, vbscript:) are dropped from the mirror.',
      },
      {
        name: 'target',
        control: 'text',
        default: 'unset',
        description:
          'Browsing context for the navigation, mirrored onto the internal anchor.',
      },
      {
        name: 'rel',
        control: 'text',
        default: 'unset',
        description:
          'Relationship of the link target, mirrored onto the internal anchor.',
      },
      {
        name: 'download',
        control: 'text',
        default: 'unset',
        description:
          'Downloads the target instead of navigating, optionally suggesting a filename, mirrored onto the internal anchor.',
      },
      {
        name: 'variant',
        control: 'select',
        options: ['primary', 'secondary', 'danger'],
        default: 'unset',
        description:
          'Tone of the face: primary, secondary, or danger. Without the attribute the face is the default light style.',
      },
      {
        name: 'block',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that stretches the host to the available width and makes the face fill it.',
      },
    ],
  },
  {
    tag: 'yk-badge',
    category: 'Components',
    description:
      'Small status label that renders a solid tone and scales with the surrounding font size, like the Bootstrap badge.',
    playground: {
      content: 'Badge',
    },
    cssProperties: [
      {
        name: '--yk-badge-bg',
        default: 'var(--yk-color-secondary, oklch(55.8% 0.016 244.9))',
        description: 'Background of the default secondary face.',
      },
      {
        name: '--yk-badge-color',
        default: 'var(--yk-color-on-tone, #fff)',
        description:
          'Text color of the badge. Success and warning fall back to a dark tone when it is unset.',
      },
      {
        name: '--yk-badge-font-size',
        default: '0.75em',
        description: 'Font size; em units scale with the parent element.',
      },
      {
        name: '--yk-badge-font-weight',
        default: '700',
        description: 'Font weight of the label.',
      },
      {
        name: '--yk-badge-padding-block',
        default: '0.35em',
        description: 'Vertical padding of the badge.',
      },
      {
        name: '--yk-badge-padding-inline',
        default: '0.65em',
        description: 'Horizontal padding of the badge.',
      },
      {
        name: '--yk-badge-radius',
        default: 'var(--yk-radius-md, 0.375rem)',
        description: 'Corner radius of the badge.',
      },
      {
        name: '--yk-badge-pill-radius',
        default: '50rem',
        description: 'Corner radius when the pill attribute is set.',
      },
    ],
    attributes: [
      {
        name: 'variant',
        control: 'select',
        options: ['primary', 'danger', 'success', 'warning'],
        default: 'unset',
        description:
          'Tone of the badge: primary, danger, success, or warning. Without the attribute, or with an unknown value, the face is the solid secondary style.',
      },
      {
        name: 'pill',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that rounds the corners fully, like the Bootstrap rounded-pill utility.',
      },
    ],
  },
  {
    tag: 'yk-card',
    category: 'Components',
    description:
      'Surface that groups related content into an optional header, a body, and an optional footer, drawing a separator only when the header or footer has content.',
    playground: {
      content:
        '  <h2 slot="header">Header</h2>\n  <p>Body content</p>\n  <span slot="footer">Footer</span>',
    },
    cssProperties: cardFaceProperties,
    attributes: [],
  },
  {
    tag: 'yk-stat',
    category: 'Components',
    description:
      'Labeled statistic that pairs a small label with a prominent value for summary panels and dashboards.',
    playground: {
      content:
        '  <span slot="label">Learning targets</span>\n  <span slot="value">128</span>',
    },
    cssProperties: statFaceProperties,
    attributes: [],
  },
  {
    tag: 'yk-header',
    category: 'Components',
    description:
      'Page header landmark that wraps a slotted logo in the home link named by brand-href, shows primary links and trailing actions in one bar, and collapses the links and actions into an inline panel behind a hamburger below 48rem of its own width. Without navigation, actions stay in the bar and the toggle is hidden.',
    playground: {
      content:
        '  <svg slot="brand" viewBox="0 0 24 24" width="24" height="24"><title>Example</title><circle cx="12" cy="12" r="10" fill="currentColor" /></svg>\n  <a href="https://example.com/docs">Docs</a>\n  <a href="https://example.com/pricing">Pricing</a>\n  <yk-header-menu>\n    <span slot="summary">Products</span>\n    <a href="https://example.com/cloud">Cloud</a>\n    <a href="https://example.com/edge">Edge</a>\n  </yk-header-menu>\n  <yk-theme-switcher slot="actions"></yk-theme-switcher>',
    },
    cssProperties: headerProperties,
    attributes: [
      {
        name: 'sticky',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that pins the bar to the top of the scroll container.',
      },
      {
        name: 'nav-label',
        control: 'text',
        default: 'Main navigation',
        description:
          'Accessible name of the navigation landmark. An empty value falls back to the default.',
      },
      {
        name: 'brand-href',
        control: 'text',
        default: 'unset',
        description:
          'URL of the brand home link. Without it the brand is not a link; unsafe schemes are not applied.',
      },
      {
        name: 'open',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that opens the collapsed navigation and actions panel on narrow headers.',
      },
    ],
  },
  {
    tag: 'yk-header-menu',
    category: 'Components',
    description:
      'Disclosure for subnavigation that renders a summary button and a panel of native links; the panel floats under the button in a wide header and unfolds inline inside the collapsed mobile navigation.',
    playground: {
      content:
        '  <span slot="summary">Products</span>\n  <a href="https://example.com/cloud">Cloud</a>\n  <a href="https://example.com/edge">Edge</a>',
    },
    cssProperties: headerMenuFaceProperties,
    attributes: [
      {
        name: 'open',
        control: 'boolean',
        default: 'unset',
        description: 'Boolean attribute that expands the panel.',
      },
    ],
  },
  {
    tag: 'yk-footer-links',
    category: 'Components',
    description:
      'Named column of footer links that renders its heading as an h2 and lays out direct anchors in a vertical list.',
    playground: {
      content:
        '  <a href="https://example.com/docs">Documentation</a>\n  <a href="https://example.com/support">Support</a>\n  <a href="https://example.com/status">Status</a>',
    },
    cssProperties: footerLinksColumnProperties,
    attributes: [
      {
        name: 'heading',
        control: 'text',
        default: 'unset',
        description:
          'Visible heading and accessible name of the link column. Without it, no heading renders and the nav has no accessible name.',
      },
    ],
  },
  {
    tag: 'yk-footer',
    category: 'Components',
    description:
      "Page footer landmark with a header row for brand and secondary content, a responsive grid of link groups, and a legal bar; regions with no assigned content collapse. Brand anchors keep the footer's body typography, while legal links use the shared footer link tokens.",
    playground: {
      content:
        '  <a slot="brand" href="https://example.com">Example</a>\n  <span slot="secondary">Status: operational</span>\n  <yk-footer-links heading="Learn">\n    <a href="https://example.com/guide">Guide</a>\n    <a href="https://example.com/reference">Reference</a>\n  </yk-footer-links>\n  <yk-footer-links heading="Project">\n    <a href="https://example.com/source">Source</a>\n    <a href="https://example.com/issues">Issues</a>\n  </yk-footer-links>\n  <span slot="copyright">© 2026 Example</span>\n  <a slot="legal" href="https://example.com/terms">Terms</a>',
    },
    cssProperties: footerProperties,
    attributes: [],
  },
  {
    tag: 'yk-field-list-item',
    category: 'Components',
    description:
      'Bordered row for a repeatable form group, with a trash-can remove button on the right that centers on short rows and top-aligns on taller rows; activating it emits a cancelable yk-field-list-item-remove event and removes the row unless the event is canceled.',
    playground: {
      content:
        '  <label for="playground-field-list-item-text">Text</label>\n  <yk-input-text id="playground-field-list-item-text" name="text"></yk-input-text>\n  <label for="playground-field-list-item-translation">Translation</label>\n  <yk-input-text id="playground-field-list-item-translation" name="translation"></yk-input-text>',
    },
    cssProperties: fieldListItemFaceProperties,
    attributes: [
      {
        name: 'remove-label',
        control: 'text',
        default: 'Remove item',
        description:
          "Accessible name of the remove button. The item's own remove-label wins; otherwise the closest yk-field-list's remove-label is used; otherwise the name is Remove item.",
      },
    ],
  },
  {
    tag: 'yk-field-list',
    category: 'Components',
    description:
      'Repeatable form group that clones a template into bordered rows and renders a full-width dashed add button; clicking the button emits yk-field-list-add with the new row, and the button is disabled until a template exists.',
    playground: {
      content:
        '  <template><label>Text<yk-input-text name="text"></yk-input-text></label></template>\n  <yk-field-list-item><label>Text<yk-input-text name="text" value="Existing row"></yk-input-text></label></yk-field-list-item>',
    },
    cssProperties: fieldListFaceProperties,
    attributes: [
      {
        name: 'add-label',
        control: 'text',
        default: 'Add item',
        description: 'Visible label of the add button.',
      },
      {
        name: 'remove-label',
        control: 'text',
        default: 'Remove item',
        description:
          'Fallback accessible name for the remove buttons of items that do not declare their own remove-label. Changing it refreshes the existing items.',
      },
    ],
  },
  {
    tag: 'yk-alert',
    category: 'Components',
    description:
      'Inline message that tints its face and text with a variant tone and can be dismissed; it sets no ARIA role, so add role=alert on the host for messages that must be announced.',
    playground: {
      content: 'Something happened',
    },
    cssProperties: alertFaceProperties,
    attributes: [
      {
        name: 'variant',
        control: 'select',
        options: ['info', 'danger', 'warning', 'success'],
        default: 'unset',
        description:
          'Tone of the face: info, danger, warning, or success. Without the attribute the face uses the info tone.',
      },
      {
        name: 'dismissible',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that shows a close button; activating it emits a cancelable yk-alert-dismiss event and removes the element unless the event is canceled.',
      },
    ],
  },
  {
    tag: 'yk-dialog',
    category: 'Components',
    description:
      'Modal dialog built on the native dialog element, with a close button in the corner and optional header and footer slots; the open attribute opens it as a modal, commandfor and command let a trigger show, close, or toggle it, and a yk-dialog-close event carries the return value.',
    playground: {
      content:
        '  <h2 slot="header">Delete this target?</h2>\n  <p>This also deletes its example sentences.</p>\n  <yk-cluster slot="footer" style="--yk-cluster-justify: flex-end; --yk-cluster-gap: var(--yk-space-sm)">\n    <yk-button>Cancel</yk-button>\n    <yk-button variant="danger">Delete</yk-button>\n  </yk-cluster>',
    },
    cssProperties: dialogFaceProperties,
    attributes: [
      {
        name: 'open',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that opens the dialog as a modal and is reflected while it is open; close() and a dismissal clear it.',
      },
      {
        name: 'closedby',
        control: 'select',
        options: ['any', 'none'],
        default: 'unset',
        description:
          'What may dismiss the dialog besides its own controls: any allows a backdrop click and Escape, none disables both. Without the attribute, any applies; the built-in close button always closes the dialog.',
      },
    ],
  },
  {
    tag: 'yk-progress',
    category: 'Components',
    description:
      'Progress bar that renders a native progress element; without a value it is indeterminate, and it scales to the available width.',
    playground: {
      content: '',
    },
    cssProperties: progressFaceProperties,
    attributes: [
      {
        name: 'value',
        control: 'text',
        default: 'unset',
        description:
          'Current progress amount, mirrored onto the internal progress; without it the bar is indeterminate.',
      },
      {
        name: 'max',
        control: 'text',
        default: 'unset',
        description:
          'Amount that completes the bar, mirrored onto the internal progress; the native default is 1.',
      },
    ],
  },
  {
    tag: 'yk-pagination',
    category: 'Components',
    description:
      'Pagination navigation that groups slotted page links under a navigation landmark, styles the current page from aria-current, and dims a boundary control marked with aria-disabled.',
    playground: {
      content:
        '  <a href="#page-1">Previous</a>\n  <a href="#page-1">1</a>\n  <span aria-current="page">2</span>\n  <a href="#page-3">3</a>\n  <a href="#page-3">Next</a>',
    },
    cssProperties: paginationFaceProperties,
    attributes: [
      {
        name: 'aria-label',
        control: 'text',
        default: 'Pagination',
        description:
          'Accessible name of the navigation landmark; without it the landmark is named Pagination.',
      },
    ],
  },
  {
    tag: 'yk-tab-bar',
    category: 'Components',
    description:
      'Tab bar navigation that lays direct links out as equal-width tabs under a navigation landmark, highlights the current tab from aria-current, moves aria-current to the tab selected by click, tap, or keyboard without cancelling navigation, and pins to the top of the scroll container with sticky.',
    playground: {
      content:
        '  <a href="#overview" aria-current="page">Overview</a>\n  <a href="#usage">Usage</a>\n  <a href="#api">API</a>',
    },
    cssProperties: tabBarFaceProperties,
    attributes: [
      {
        name: 'aria-label',
        control: 'text',
        default: 'Tabs',
        description:
          'Accessible name of the navigation landmark; without it the landmark is named Tabs.',
      },
      {
        name: 'sticky',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that pins the bar to the top of the scroll container.',
      },
    ],
  },
  {
    tag: 'yk-audio',
    category: 'Components',
    description:
      'Audio player for a clip: a play/pause button, a seek timeline, and a time display by default, or just the button with the compact attribute; playback state is reflected and control names localize through label slots.',
    playground: {
      content: '',
    },
    cssProperties: audioFaceProperties,
    attributes: [
      {
        name: 'src',
        control: 'text',
        default: 'unset',
        description:
          'URL of the audio clip, mirrored onto the internal audio; without it the control is inert.',
      },
      {
        name: 'compact',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that hides the timeline and time display, leaving the play/pause button for a tap-to-play control.',
      },
      {
        name: 'preload',
        control: 'select',
        options: ['none', 'metadata', 'auto'],
        default: 'metadata',
        description:
          'Preload hint for the internal audio. Set none to defer the request until playback starts.',
      },
    ],
  },
  {
    tag: 'yk-input-text',
    category: 'Components',
    description:
      'Single-line text field that renders a native text input with a Bootstrap-style face and full form participation.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes(),
  },
  {
    tag: 'yk-input-email',
    category: 'Components',
    description:
      'Single-line email field that renders a native email input with a Bootstrap-style face, native email syntax validation, and full form participation.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes([
      {
        name: 'multiple',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that allows a comma-separated list of email addresses and validates each address, mirrored onto the internal input.',
      },
    ]),
  },
  {
    tag: 'yk-input-tel',
    category: 'Components',
    description:
      'Single-line telephone field that renders a native tel input with a Bootstrap-style face and full form participation; constraining the format is up to the pattern attribute since tel has no native syntax check.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes(),
  },
  {
    tag: 'yk-input-url',
    category: 'Components',
    description:
      'Single-line URL field that renders a native url input with a Bootstrap-style face, native URL syntax validation, and full form participation.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes(),
  },
  {
    tag: 'yk-input-password',
    category: 'Components',
    description:
      'Single-line password field that renders a native password input with a Bootstrap-style face, obscured values, password-manager interaction through autocomplete, and full form participation since password has no native syntax check.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes(
      [
        {
          name: 'autocomplete',
          control: 'select',
          options: [
            'current-password',
            'new-password',
            'one-time-code',
            'on',
            'off',
          ],
          default: 'unset',
          description:
            'What the browser may fill in, such as the current or a newly generated password, or one-time-code for a PIN, mirrored onto the internal input.',
        },
        {
          name: 'inputmode',
          control: 'select',
          options: [
            'none',
            'text',
            'decimal',
            'numeric',
            'tel',
            'search',
            'email',
            'url',
          ],
          default: 'unset',
          description:
            'Virtual keyboard layout to request on devices with one, such as numeric for a PIN, mirrored onto the internal input.',
        },
      ],
      { sensitiveValue: true },
    ),
  },
  {
    tag: 'yk-input-search',
    category: 'Components',
    description:
      'Single-line search field that renders a native search input with a Bootstrap-style face, a decorative magnifying-glass icon at the start of the field, the browser search affordances such as the clear button, and full form participation; constraining the format is up to the pattern attribute since search has no native syntax check.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes(),
  },
  {
    tag: 'yk-input-file',
    category: 'Components',
    description:
      'File picker rendered as a bordered drop area: clicking the zone (except its remove buttons) opens the picker, files can be dropped anywhere in the zone, selected files are listed with per-file remove buttons, and labels localize through the browse, hint, and remove-label slots. Submits the selected files as File entries with full form participation including required validation and multiple selection.',
    playground: {
      content: '',
    },
    cssProperties: [
      ...inputFaceProperties,
      {
        name: '--yk-button-bg',
        default: 'var(--yk-color-surface, #fff)',
        description: 'Background of the browse and remove buttons.',
      },
      {
        name: '--yk-button-color',
        default: 'var(--yk-color-text, oklch(26.2% 0.009 248.2))',
        description: 'Text color of the browse and remove buttons.',
      },
      {
        name: '--yk-button-border-color',
        default:
          'var(--yk-color-border, color-mix(in oklch, var(--yk-color-secondary, oklch(55.8% 0.016 244.9)) 40%, var(--yk-color-surface, white)))',
        description: 'Border color of the browse and remove buttons.',
      },
      {
        name: '--yk-button-radius',
        default: 'var(--yk-radius-md, 0.375rem)',
        description: 'Corner radius of the browse and remove buttons.',
      },
      {
        name: '--yk-button-padding-block',
        default: 'var(--yk-space-sm, 0.5rem)',
        description: 'Vertical padding of the browse button.',
      },
      {
        name: '--yk-button-padding-inline',
        default: 'var(--yk-space-md, 1rem)',
        description: 'Horizontal padding of the browse button.',
      },
      ...dropzoneFaceProperties,
    ],
    attributes: fileFieldAttributes,
  },
  {
    tag: 'yk-input-checkbox',
    category: 'Components',
    description:
      'Checkbox that renders a native checkbox in the Bootstrap form-check style with its label text inside the element, contributing name=value while checked and nothing while unchecked, with required validation, a reset-restoring checked attribute, an indeterminate attribute that renders the dash face, and a switch attribute for the toggle switch face.',
    playground: {
      content: 'Subscribe to the newsletter',
    },
    cssProperties: checkboxFaceProperties,
    attributes: checkboxFieldAttributes,
  },
  {
    tag: 'yk-textarea',
    category: 'Components',
    description:
      'Multi-line text field that renders a native textarea with a Bootstrap-style face and full form participation; it has no pattern attribute because a native textarea has no pattern constraint.',
    playground: {
      content: '',
    },
    cssProperties: inputFaceProperties,
    attributes: inputFieldAttributes(
      [
        {
          name: 'rows',
          control: 'text',
          default: 'unset',
          description:
            'Visible height in text lines, mirrored onto the internal textarea.',
        },
      ],
      { includePattern: false, controlNoun: 'textarea' },
    ),
  },
  {
    tag: 'yk-select',
    category: 'Components',
    description:
      'Single-choice selector that renders a native select with a Bootstrap-style face and an arrow; options come from its light-DOM option children, which it mirrors into the internal select.',
    playground: {
      content:
        '  <option value="noun" selected>noun</option>\n  <option value="verb">verb</option>\n  <option value="adjective">adjective</option>',
    },
    cssProperties: selectFaceProperties,
    attributes: [
      {
        name: 'required',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that blocks submission while the selected option has an empty value, mirrored onto the internal select.',
      },
      {
        name: 'disabled',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that disables the field and excludes its value from the form, like the native select disabled attribute.',
      },
      {
        name: 'name',
        control: 'text',
        default: 'unset',
        description:
          'Entry name used when the owner form submits the value, like the native select name attribute.',
      },
      {
        name: 'auto-submit',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that submits the owning form on the native change event. Programmatic value changes do not submit.',
      },
    ],
  },
  {
    tag: 'yk-combobox',
    category: 'Components',
    description:
      'Searchable selector that renders an editable combobox with an option list popup; options come from its light-DOM option children, which it filters by the typed text and mirrors into the popup, showing the data-description attribute as a second line when present. With multiple it selects several options as chips and submits one entry per option.',
    playground: {
      content:
        '  <option value="noun" data-description="A naming word">noun</option>\n  <option value="verb" data-description="An action word">verb</option>\n  <option value="adjective">adjective</option>',
    },
    cssProperties: comboboxFaceProperties,
    attributes: [
      {
        name: 'placeholder',
        control: 'text',
        default: 'unset',
        description:
          'Hint text shown while no option is selected, mirrored onto the internal input.',
      },
      {
        name: 'multiple',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that lets the user select several options, shown as chips, and submits one name=value entry per selected option.',
      },
      {
        name: 'required',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that blocks submission while no option is selected.',
      },
      {
        name: 'readonly',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that bars typing, turning the field into a selection-only combobox.',
      },
      {
        name: 'disabled',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that disables the field and excludes its value from the form, like the native select disabled attribute.',
      },
      {
        name: 'name',
        control: 'text',
        default: 'unset',
        description:
          'Entry name used when the owner form submits the value, like the native select name attribute.',
      },
    ],
  },
  {
    tag: 'yk-theme-switcher',
    category: 'Components',
    description:
      'Segmented control that switches the page between the System, Light, and Dark themes. The choice is stored in localStorage by default, applied as data-theme on the root element, and shared by every instance on the page.',
    playground: {
      content: '',
    },
    cssProperties: themeSwitcherProperties,
    attributes: [
      {
        name: 'theme',
        control: 'select',
        options: ['system', 'light', 'dark'],
        default: 'unset',
        description:
          'Theme to apply, taking precedence over the stored preference. Selecting an option updates this attribute, so a framework or a server can render the value and read it back. The value is stored unless ephemeral is set.',
      },
      {
        name: 'ephemeral',
        control: 'boolean',
        default: 'unset',
        description:
          'Boolean attribute that keeps the preference in memory for this page view only, without reading or writing the configured store. The page stays in memory while any connected switcher sets it; persistence returns when the last one disconnects.',
      },
    ],
  },
  {
    tag: 'yk-soft-nav',
    category: 'Components',
    description:
      'Declarative opt-in to cross-document view transitions: place it on every page so same-origin navigations fade instead of repainting; it renders nothing itself.',
    playground: {
      content: '',
    },
    cssProperties: [],
    attributes: [],
  },
  {
    tag: 'yk-scroll-restore',
    category: 'Components',
    description:
      "Remembers each URL's scroll position for the tab and restores it before the first paint, or shares one position across URLs with a storage-key attribute; browser history traversals are left to the browser.",
    playground: {
      content: '',
    },
    cssProperties: [],
    attributes: [
      {
        name: 'storage-key',
        control: 'text',
        default: 'unset',
        description:
          'Name of the saved scroll position shared across URLs. The value is trimmed; an empty or whitespace-only value falls back to the URL key, and different keys keep separate positions.',
      },
    ],
  },
];

/**
 * Component groups derived from the flat list, in first-appearance order.
 *
 * Each entry references the same component objects as `components` so the
 * sidebar and landing renders can map over one structure; adding a component
 * still means adding one entry above.
 */
export const categories = [
  ...new Set(components.map(({ category }) => category)),
].map((name) => ({
  name,
  components: components.filter(({ category }) => category === name),
}));

export const tokens = [
  {
    name: '--yk-font-family',
    value: 'system-ui, sans-serif',
    description: 'Base page font family; inherited by components.',
  },
  {
    name: '--yk-font-size',
    value: '1rem',
    description: 'Base page font size; inherited by components.',
  },
  {
    name: '--yk-line-height',
    value: '1.5',
    description: 'Base page line height; inherited by components.',
  },
  {
    name: '--yk-space-sm',
    value: '0.5rem',
    description: 'Small spacing unit; used for tight gaps and insets.',
  },
  {
    name: '--yk-space-md',
    value: '1rem',
    description:
      'Default spacing unit; the fallback default for component gaps and insets.',
  },
  {
    name: '--yk-space-lg',
    value: '1.5rem',
    description: 'Large spacing unit; used for roomier paddings and gaps.',
  },
  {
    name: '--yk-color-bg',
    value: 'light-dark(oklch(98.4% 0.002 247.8), oklch(17.5% 0.012 250))',
    description: 'Page background; the base layer beneath surfaces.',
  },
  {
    name: '--yk-color-surface',
    value: 'light-dark(oklch(100% 0 0), oklch(23% 0.012 250))',
    description: 'Raised background for cards, fields, and control faces.',
  },
  {
    name: '--yk-color-text',
    value: 'light-dark(oklch(26.2% 0.009 248.2), oklch(92.5% 0.006 250))',
    description:
      'Default body text color; clears AA contrast on the background and surface in both schemes.',
  },
  {
    name: '--yk-color-text-muted',
    value: 'light-dark(oklch(48% 0.02 247), oklch(74% 0.015 250))',
    description: 'Secondary text color for descriptions and hints.',
  },
  {
    name: '--yk-color-on-tone',
    value: 'oklch(100% 0 0)',
    description:
      'Text color placed on the solid primary, secondary, and danger tones.',
  },
  {
    name: '--yk-color-primary',
    value: 'oklch(56% 0.228 260)',
    description:
      'Primary accent color; solid primary tones and their focus rings.',
  },
  {
    name: '--yk-color-secondary',
    value: 'oklch(55.8% 0.016 244.9)',
    description: 'Neutral secondary color; the default button tone.',
  },
  {
    name: '--yk-color-danger',
    value: 'oklch(57% 0.205 21.2)',
    description: 'Destructive accent color; danger tones.',
  },
  {
    name: '--yk-color-success',
    value: 'oklch(64% 0.19 160)',
    description: 'Positive accent color; success tones.',
  },
  {
    name: '--yk-color-warning',
    value: 'oklch(72% 0.16 75)',
    description: 'Cautionary accent color; warning tones.',
  },
  {
    name: '--yk-color-info',
    value: 'oklch(69% 0.22 220)',
    description: 'Informational accent color; info tones.',
  },
  {
    name: '--yk-color-border',
    value:
      'color-mix(in oklch, var(--yk-color-secondary) 40%, var(--yk-color-surface))',
    description: 'Default border color for faces and separators.',
  },
  {
    name: '--yk-color-focus-ring',
    value:
      'light-dark(color-mix(in oklch, var(--yk-color-primary) 25%, transparent), color-mix(in oklch, var(--yk-color-primary) 45%, transparent))',
    description:
      'Focus ring color; the dark scheme raises the alpha to stay visible.',
  },
  {
    name: '--yk-color-shade',
    value: 'light-dark(oklch(0% 0 0), oklch(100% 0 0))',
    description: 'Neutral mixed into a face for hover and pressed shades.',
  },
  {
    name: '--yk-radius-md',
    value: '0.375rem',
    description: 'Default corner radius; the fallback for component radii.',
  },
];

const pageFor = (tag) => `./${tag}.html`;

function currentComponent() {
  const filename = location.pathname.split('/').pop() || 'index.html';
  if (filename === 'index.html') return null;
  const tag = filename.replace(/\.html$/, '');
  return components.some(({ tag: known }) => known === tag) ? tag : null;
}

/**
 * Escapes a metadata value for a double-quoted HTML attribute or text node in
 * the catalog's rendered markup. `&` is replaced first so an entity reference
 * such as `&quot;` becomes `&amp;quot;` instead of being decoded twice. Single
 * quotes are left alone because no generated context uses them.
 */
const escapeHtml = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function renderSidebar() {
  const sidebar = document.querySelector('[data-sidebar]');
  if (!sidebar) return;
  const current = currentComponent();
  // The platform's aria-current state carries "active" for styling (see
  // catalog.css) — no invented class needed.
  const isActive = (active) => (active ? ' aria-current="page"' : '');
  const sectionFor = ({ name, components: group }) => `
        <section>
          <h2>${escapeHtml(name)}</h2>
          ${group
            .map(
              ({ tag }) => `
          <a href="${escapeHtml(pageFor(tag))}"${isActive(current === tag)}>&lt;${escapeHtml(tag)}&gt;</a>`,
            )
            .join('')}
        </section>`;
  sidebar.innerHTML = `
    <yk-vstack style="--yk-vstack-gap: var(--yk-space-md)">
      <div class="sidebar-head">
        <a class="brand" href="./">yk-elements</a>
        <button
          type="button"
          class="nav-toggle"
          data-nav-toggle
          aria-label="Menu"
          aria-expanded="false"
          aria-controls="catalog-nav"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 5h14M3 10h14M3 15h14"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            ></path>
          </svg>
        </button>
      </div>
      <nav id="catalog-nav" aria-label="Catalog">
        <a href="./"${isActive(current === null)}>Overview</a>
        ${categories.map(sectionFor).join('')}
      </nav>
      <yk-theme-switcher></yk-theme-switcher>
    </yk-vstack>
  `;
  // The click only flips data-open on the aside; whether the nav is visible
  // stays a pure CSS decision (catalog.css), so a viewport resize can never
  // desync the visible nav from the layout. aria-expanded mirrors the same
  // bit for assistive tech.
  sidebar
    .querySelector('[data-nav-toggle]')
    .addEventListener('click', ({ currentTarget }) => {
      const open = sidebar.toggleAttribute('data-open');
      currentTarget.setAttribute('aria-expanded', String(open));
    });
}

function renderLanding() {
  const landing = document.querySelector('[data-landing]');
  if (!landing) return;
  landing.innerHTML = categories
    .map(
      ({ name, components: group }) => `
    <section>
      <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
        <h2>${escapeHtml(name)}</h2>
        <yk-grid style="--yk-grid-min: 15rem">
          ${group
            .map(
              ({ tag, description }) => `
          <a href="${escapeHtml(pageFor(tag))}">
            <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
              <h3>&lt;${escapeHtml(tag)}&gt;</h3>
              <p class="description">${escapeHtml(description)}</p>
            </yk-vstack>
          </a>`,
            )
            .join('')}
        </yk-grid>
      </yk-vstack>
    </section>`,
    )
    .join('');
}

function renderComponentHeader() {
  const header = document.querySelector('[data-component-header]');
  const tag = document.body.dataset.component;
  if (!header || !tag) return;
  const component = components.find(({ tag: known }) => known === tag);
  if (!component) return;
  header.innerHTML = `
    <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
      <h1>&lt;${escapeHtml(tag)}&gt;</h1>
      <p class="description">${escapeHtml(component.description)}</p>
    </yk-vstack>
  `;
}

/**
 * Replaces every occurrence of a known token name with a link to its row in
 * the landing-page token table.
 *
 * A single regex pass over the original text keeps overlapping token names
 * (e.g. `--yk-space` and `--yk-space-md`) from matching inside the `<a>` tag
 * inserted for a longer name. The alternation is ordered by descending length
 * so the longest name is always matched first.
 *
 * The text is escaped before the links are inserted, so a metadata value
 * cannot inject markup through the surrounding prose.
 *
 * Overview links use the directory URL (`./#anchor`), never `./index.html`:
 * some static servers rewrite `index.html` URLs with a redirect, which turns
 * one click into two document loads and skips the cross-document view
 * transition on the second hop.
 */
const linkTokens = (() => {
  const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const anchors = new Map(
    tokens.map(({ name }) => [name, `./#${name.slice(2)}`]),
  );
  const pattern = new RegExp(
    [...anchors.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegex)
      .join('|'),
    'g',
  );
  return (text) =>
    escapeHtml(text).replace(
      pattern,
      (name) =>
        `<a href="${escapeHtml(anchors.get(name))}">${escapeHtml(name)}</a>`,
    );
})();

const rowsFor = (items) =>
  items
    .map(
      ({ name, default: fallback, description }) => `
      <tr>
        <td class="property-name">${escapeHtml(name)}</td>
        <td class="property-default">${linkTokens(fallback)}</td>
        <td>${escapeHtml(description)}</td>
      </tr>`,
    )
    .join('');

function renderInterface() {
  const section = document.querySelector('[data-interface]');
  const tag = document.body.dataset.component;
  if (!section || !tag) return;
  const component = components.find(({ tag: known }) => known === tag);
  if (!component) return;

  const groups = [];
  if (component.cssProperties.length) {
    groups.push(`
      <div class="table-scroll">
        <table data-table="properties">
          <caption>CSS custom properties</caption>
          <thead>
            <tr><th>Property</th><th>Default</th><th>Description</th></tr>
          </thead>
          <tbody>${rowsFor(component.cssProperties)}</tbody>
        </table>
      </div>`);
  }
  if (component.attributes.length) {
    for (const attribute of component.attributes) {
      groups.push(`
      <div class="table-scroll">
        <table data-table="attributes">
          <caption>${escapeHtml(attribute.name)}</caption>
          <thead>
            <tr><th>Default</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr>
              <td class="property-default">${linkTokens(attribute.default)}</td>
              <td>${escapeHtml(attribute.description)}</td>
            </tr>
          </tbody>
        </table>
      </div>`);
    }
  }

  section.innerHTML = groups.length
    ? `<yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">` +
      `<h2>Interface</h2>${groups.join('')}</yk-vstack>`
    : '';
}

/**
 * Builds the markup for one component attribute control. The result is
 * interpolated into the playground panel's `innerHTML`, so every metadata
 * value is escaped. It is exported so the escaping contract can be unit-tested
 * with synthetic metadata.
 *
 * ```js
 * playgroundControl({ name: 'variant', control: 'select', options: ['primary'] });
 * ```
 */
export function playgroundControl(attribute) {
  const name = escapeHtml(attribute.name);
  const id = escapeHtml(`playground-${attribute.name}`);
  const label = `<span>${name}</span>`;
  const field = `id="${id}" data-playground-attribute="${name}"`;

  if (attribute.control === 'boolean') {
    return `
      <label for="${id}">
        ${label}
        <input type="checkbox" ${field}>
      </label>`;
  }

  if (attribute.control === 'select') {
    const unset =
      attribute.default === 'unset'
        ? '(unset)'
        : `(unset · default: ${escapeHtml(attribute.default)})`;
    const options = [
      `<option value="">${unset}</option>`,
      ...attribute.options.map((option) => {
        const value = escapeHtml(option);
        return `<option value="${value}">${value}</option>`;
      }),
    ].join('');
    return `
      <label for="${id}">
        ${label}
        <select ${field}>${options}</select>
      </label>`;
  }

  const placeholder =
    attribute.default === 'unset'
      ? ''
      : ` placeholder="${escapeHtml(attribute.default)}"`;
  const type = attribute.sensitive ? 'password' : 'text';
  return `
      <label for="${id}">
        ${label}
        <input type="${type}" ${field}${placeholder}>
      </label>`;
}

/**
 * Builds the markup for one CSS custom property control. Like
 * `playgroundControl`, the result is assigned to `innerHTML` and every
 * metadata value is escaped; it is exported for the same unit tests.
 *
 * ```js
 * playgroundProperty({ name: '--yk-vstack-gap', default: 'var(--yk-space-md)' });
 * ```
 */
export function playgroundProperty(property) {
  const name = escapeHtml(property.name);
  const id = escapeHtml(`playground-${property.name.slice(2)}`);
  return `
      <label for="${id}">
        <span>${name}</span>
        <input
          type="text"
          id="${id}"
          data-playground-property="${name}"
          placeholder="${escapeHtml(property.default)}"
        >
      </label>`;
}

/**
 * Rebuilds the component's markup from the metadata, in metadata order, with
 * every value escaped. Reading the preview host keeps the code in step with
 * the live element without a separate state object.
 */
function codeFor(component, host) {
  // Sensitive values (e.g. a mistyped password) are never echoed into the
  // generated markup, so they cannot leak through the code block, its
  // aria-live announcement, or the Copy clipboard write.
  const attributes = component.attributes
    .filter(({ name, sensitive }) => !sensitive && host.hasAttribute(name))
    .map(({ name, control }) =>
      control === 'boolean'
        ? ` ${name}`
        : ` ${name}="${escapeHtml(host.getAttribute(name))}"`,
    )
    .join('');
  const style = component.cssProperties
    .flatMap(({ name }) => {
      const value = host.style.getPropertyValue(name);
      return value === '' ? [] : [`${name}: ${value}`];
    })
    .join('; ');
  const styleAttribute = style ? ` style="${escapeHtml(style)}"` : '';
  const content = component.playground.content;
  const body = content.includes('\n') ? `\n${content}\n` : content;
  return `<${component.tag}${attributes}${styleAttribute}>${body}</${component.tag}>`;
}

function renderPlayground() {
  const section = document.querySelector('[data-playground]');
  const tag = document.body.dataset.component;
  if (!section || !tag) return;
  const component = components.find(({ tag: known }) => known === tag);
  if (!component) return;

  const groups = [];
  if (component.attributes.length) {
    groups.push(`
      <fieldset>
        <legend>Attributes</legend>
        <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
          ${component.attributes.map(playgroundControl).join('')}
        </yk-vstack>
      </fieldset>`);
  }
  if (component.cssProperties.length) {
    groups.push(`
      <fieldset>
        <legend>CSS custom properties</legend>
        <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
          ${component.cssProperties.map(playgroundProperty).join('')}
        </yk-vstack>
      </fieldset>`);
  }
  const controls = groups.length
    ? groups.join('')
    : '<p class="description">This component has no configurable options.</p>';

  section.innerHTML = `
    <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
      <h2>Playground</h2>
      <div class="playground">
        <div data-playground-panel>${controls}</div>
        <yk-vstack
          data-playground-view
          style="--yk-vstack-gap: var(--yk-space-sm)"
        >
          <yk-pad
            data-playground-preview
            style="--yk-pad-padding: var(--yk-space-lg)"
          ></yk-pad>
          <div data-playground-stage>
            <pre><code data-playground-code aria-live="polite"></code></pre>
            <yk-cluster
              style="--yk-cluster-justify: flex-start; --yk-cluster-gap: var(--yk-space-sm)"
            >
              <yk-button type="button" data-playground-copy>Copy</yk-button>
              <yk-button type="button" data-playground-reset>Reset</yk-button>
            </yk-cluster>
          </div>
        </yk-vstack>
      </div>
    </yk-vstack>
  `;

  const panel = section.querySelector('[data-playground-panel]');
  const preview = section.querySelector('[data-playground-preview]');
  const code = section.querySelector('[data-playground-code]');

  const applyControls = (target) => {
    // The metadata guard test constrains attribute and property names to safe
    // identifiers, so they are interpolated into these selectors unescaped.
    for (const attribute of component.attributes) {
      const control = panel.querySelector(
        `[data-playground-attribute="${attribute.name}"]`,
      );
      if (attribute.control === 'boolean') {
        target.toggleAttribute(attribute.name, control.checked);
      } else if (control.value === '') {
        target.removeAttribute(attribute.name);
      } else {
        target.setAttribute(attribute.name, control.value);
      }
    }
    for (const property of component.cssProperties) {
      const control = panel.querySelector(
        `[data-playground-property="${property.name}"]`,
      );
      if (control.value.trim() === '') {
        target.style.removeProperty(property.name);
      } else {
        target.style.setProperty(property.name, control.value);
      }
    }
  };

  const buildHost = () => {
    const next = document.createElement(tag);
    next.innerHTML = component.playground.content;
    applyControls(next);
    return next;
  };

  const current = () => preview.querySelector(tag);

  const sync = () => {
    const target = current();
    if (!target) return;
    applyControls(target);
    // Clearing the last property leaves an empty style attribute behind;
    // generated code ignores it, so the leftover is harmless and left alone.
    code.textContent = codeFor(component, target);
  };

  // A component whose own interaction removes it (dismissing a yk-alert) would
  // leave the preview empty; rebuild from the current controls so it stays
  // usable.
  new MutationObserver(() => {
    if (current()) return;
    preview.append(buildHost());
    sync();
  }).observe(preview, { childList: true });

  preview.append(buildHost());
  sync();

  // A modal preview can be dismissed from inside itself (a backdrop click or
  // Escape); mirror that on the `open` control so the generated code stays
  // truthful and the next control interaction does not reopen the dialog.
  const openControl = panel.querySelector('[data-playground-attribute="open"]');
  if (openControl) {
    // A header hamburger or menu summary changes `open` from inside the
    // preview; mirror it so the generated code stays truthful and the next
    // control interaction does not undo it. The checkbox comparison also stops
    // the attribute writes made by sync() from looping back here.
    new MutationObserver((records) => {
      const target = current();
      if (!target) return;
      const changed = records.some(
        (record) => record.target === target && record.attributeName === 'open',
      );
      if (!changed) return;
      const open = target.hasAttribute('open');
      if (openControl.checked === open) return;
      openControl.checked = open;
      sync();
    }).observe(preview, {
      attributes: true,
      attributeFilter: ['open'],
      subtree: true,
    });
    preview.addEventListener('yk-dialog-close', (event) => {
      // A nested dialog's close must not clear this dialog's control.
      if (event.target !== current()) return;
      openControl.checked = false;
      sync();
    });
  }

  panel.addEventListener('input', sync);

  section
    .querySelector('[data-playground-reset]')
    .addEventListener('click', () => {
      for (const control of panel.querySelectorAll(
        '[data-playground-attribute], [data-playground-property]',
      )) {
        if (control.type === 'checkbox') {
          control.checked = false;
        } else {
          control.value = '';
        }
      }
      sync();
    });

  const copy = section.querySelector('[data-playground-copy]');
  let copyTimer;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Copy failed';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copy.textContent = 'Copy';
    }, 1500);
  });

  sync();
}

function renderTokens() {
  const section = document.querySelector('[data-tokens]');
  if (!section) return;
  section.innerHTML = `
    <yk-vstack style="--yk-vstack-gap: var(--yk-space-sm)">
    <h2>Design tokens</h2>
    <div class="table-scroll">
    <table data-table="tokens">
      <caption>Design tokens</caption>
      <thead>
        <tr><th>Token</th><th>Value</th><th>Description</th></tr>
      </thead>
      <tbody>${tokens
        .map(
          ({ name, value, description }) => `
        <tr>
          <td class="property-name" id="${escapeHtml(name.slice(2))}">${escapeHtml(name)}</td>
          <td class="property-default">${escapeHtml(value)}</td>
          <td>${escapeHtml(description)}</td>
        </tr>`,
        )
        .join('')}</tbody>
    </table>
    </div>
    </yk-vstack>
  `;
}

/**
 * Renders every catalog section from the current metadata. The module calls it
 * once at load; it is exported so the escaping contract can be rerun in tests
 * with synthetic metadata.
 *
 * ```js
 * renderCatalog();
 * ```
 */
function renderCatalog() {
  renderSidebar();
  renderLanding();
  renderComponentHeader();
  renderPlayground();
  renderInterface();
  renderTokens();
}

renderCatalog();

export { renderCatalog };
