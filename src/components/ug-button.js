import { upgradeProperty } from '../utils/upgrade-property.js';

const VARIANTS = ['primary', 'secondary'];

// Parsed once, then cloned for every instance.
const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    /* Also stops clicks on slotted children of a disabled button. */
    :host([disabled]) {
      pointer-events: none;
    }

    button {
      box-sizing: border-box;
      width: 100%;
      min-height: 2.75rem;
      padding: 0.5rem 1.125rem;
      border: 1px solid var(--ug-color-accent, #1d4ed8);
      border-radius: var(--ug-radius, 0.5rem);
      background: var(--ug-color-accent, #1d4ed8);
      color: var(--ug-color-on-accent, #ffffff);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    button:hover {
      filter: brightness(1.1);
    }

    button:focus-visible {
      outline: 3px solid var(--ug-color-accent, #1d4ed8);
      outline-offset: 2px;
    }

    button:disabled {
      opacity: 0.5;
    }

    :host([variant="secondary"]) button {
      background: transparent;
      color: var(--ug-color-accent, #1d4ed8);
    }
  </style>
  <button type="button" part="button"><slot></slot></button>
`;

/**
 * A button with two visual variants and a disabled state.
 *
 * It wraps a native `<button>`, so focus, Enter, Space and the button role
 * come from the browser. It is not form-associated: it will not submit a form.
 *
 * @element ug-button
 *
 * @attr {"primary"|"secondary"} [variant="primary"] - Visual style.
 * @attr {boolean} disabled - Blocks interaction and removes it from the tab order.
 *
 * @slot - The button label.
 *
 * @csspart button - The internal `<button>` element.
 *
 * @cssprop [--ug-color-accent=#1d4ed8] - Background, border and focus ring.
 * @cssprop [--ug-color-on-accent=#ffffff] - Label colour of the primary variant.
 * @cssprop [--ug-radius=0.5rem] - Corner radius.
 *
 * @fires {CustomEvent<{variant: string}>} ug-press - Fired when the button is
 *   activated by mouse, touch or keyboard. Bubbles and is composed.
 *
 * @example
 * <ug-button variant="secondary">Cancel</ug-button>
 */
export class UgButton extends HTMLElement {
  static observedAttributes = ['disabled'];

  /** @type {HTMLButtonElement} */
  #button;

  constructor() {
    super();
    // delegatesFocus lets host.focus() reach the inner button.
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.append(template.content.cloneNode(true));
    this.#button = root.querySelector('button');
  }

  /** Runs every time the element enters the document, including moves. */
  connectedCallback() {
    upgradeProperty(this, 'variant');
    upgradeProperty(this, 'disabled');
    this.#button.addEventListener('click', this.#onClick);
  }

  /** Mirrors connectedCallback so repeated moves never stack up listeners. */
  disconnectedCallback() {
    this.#button.removeEventListener('click', this.#onClick);
  }

  /**
   * Copies the host's disabled state to the native button.
   *
   * @param {string} name - Name of the changed attribute.
   */
  attributeChangedCallback(name) {
    if (name === 'disabled') {
      this.#button.disabled = this.disabled;
    }
  }

  /**
   * The visual style. Unknown values fall back to "primary".
   * @type {"primary"|"secondary"}
   */
  get variant() {
    const value = this.getAttribute('variant');
    return VARIANTS.includes(value) ? value : 'primary';
  }

  set variant(value) {
    this.setAttribute('variant', value);
  }

  /**
   * Whether the button is disabled. Reflects to the attribute.
   * @type {boolean}
   */
  get disabled() {
    return this.hasAttribute('disabled');
  }

  set disabled(value) {
    this.toggleAttribute('disabled', Boolean(value));
  }

  // An arrow function field keeps `this` and gives one stable reference,
  // which removeEventListener needs.
  #onClick = () => {
    this.dispatchEvent(
      new CustomEvent('ug-press', {
        detail: { variant: this.variant },
        bubbles: true, // travels up to ancestors
        composed: true, // may cross the shadow roots it is nested in
      })
    );
  };
}

customElements.define('ug-button', UgButton);
