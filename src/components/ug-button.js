import { upgradeProperty } from '../utils/upgrade-property.js';

const VARIANTS = ['primary', 'secondary'];
const TYPES = ['button', 'submit', 'reset'];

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

    /*
     * :disabled also matches when a parent fieldset is disabled.
     * This also stops clicks on slotted children of a disabled button.
     */
    :host(:disabled) {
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
 * come from the browser. A native button inside a shadow root cannot reach a
 * form outside it, so the element is form-associated and uses ElementInternals
 * to submit or reset the form that owns it.
 *
 * @element ug-button
 *
 * @attr {"primary"|"secondary"} [variant="primary"] - Visual style.
 * @attr {"button"|"submit"|"reset"} [type="button"] - What it does in a form.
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
  static formAssociated = true;
  static observedAttributes = ['disabled'];

  /** @type {ElementInternals} */
  #internals;

  /** @type {HTMLButtonElement} */
  #button;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    // delegatesFocus lets host.focus() reach the inner button.
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    root.append(template.content.cloneNode(true));
    this.#button = root.querySelector('button');
  }

  /** Runs every time the element enters the document, including moves. */
  connectedCallback() {
    upgradeProperty(this, 'variant');
    upgradeProperty(this, 'type');
    upgradeProperty(this, 'disabled');
    this.#button.addEventListener('click', this.#onClick);
  }

  /** Mirrors connectedCallback so repeated moves never stack up listeners. */
  disconnectedCallback() {
    this.#button.removeEventListener('click', this.#onClick);
  }

  /**
   * @param {string} name - Name of the changed attribute.
   */
  attributeChangedCallback(name) {
    if (name === 'disabled') this.#syncDisabled();
  }

  /** Runs when a parent `<fieldset>` is disabled or enabled. */
  formDisabledCallback() {
    this.#syncDisabled();
  }

  /** Copies the effective disabled state to the native button. */
  #syncDisabled() {
    this.#button.disabled = this.matches(':disabled');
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
   * What the button does in a form. Unknown values fall back to "button".
   * @type {"button"|"submit"|"reset"}
   */
  get type() {
    const value = this.getAttribute('type');
    return TYPES.includes(value) ? value : 'button';
  }

  set type(value) {
    this.setAttribute('type', value);
  }

  /**
   * The form that owns this button, if any.
   * @type {HTMLFormElement|null}
   */
  get form() {
    return this.#internals.form;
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

    // requestSubmit() runs validation and fires "submit". submit() does neither.
    if (this.type === 'submit') this.form?.requestSubmit();
    if (this.type === 'reset') this.form?.reset();
  };
}

customElements.define('ug-button', UgButton);
